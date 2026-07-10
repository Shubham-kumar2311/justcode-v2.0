import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { User, IUser } from '../users/user.model';
import { RefreshToken, IRefreshToken } from './refresh-token.model';
import { env } from '../../config/env';
import { JwtUserPayload } from '../../shared/types/express';
import { ConflictError, UnauthorizedError, BadRequestError } from '../../shared/errors';
import { SignupInput, LoginInput, ForgotPasswordInput, ResetPasswordInput } from './auth.validation';
import { REFRESH_TOKEN_TTL_DAYS } from './auth.constants';
import { Cache } from '../../utils/cache';
import { emailService } from '../../utils/email';

const BCRYPT_SALT_ROUNDS = 12;

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface TokenIssueContext {
  userAgent?: string;
  ip?: string;
}

export class AuthService {
  /**
   * Issues a short-lived access JWT and a persisted refresh token.
   */
  public async generateTokenPair(user: IUser, context: TokenIssueContext = {}): Promise<TokenPair> {
    const accessToken = this.generateAccessToken(user);
    const { token: refreshToken } = await this.createRefreshToken(user._id, context);
    return { accessToken, refreshToken };
  }

  /**
   * Generates a short-lived access JWT (default 15 minutes).
   */
  public generateAccessToken(user: IUser): string {
    const payload: JwtUserPayload = {
      _id: user._id.toString(),
      email: user.email,
      username: user.username,
      role: user.role as any, // Role from model matches Role type
    };

    return jwt.sign(payload, env.JWT_SECRET, {
      expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions['expiresIn'],
    });
  }

  /**
   * Creates an opaque refresh token and stores its hash in the database.
   */
  public async createRefreshToken(
    userId: IUser['_id'],
    context: TokenIssueContext = {}
  ): Promise<{ token: string; record: IRefreshToken }> {
    const refreshToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_TTL_DAYS);

    const record = await RefreshToken.create({
      userId,
      tokenHash: this.hashRefreshToken(refreshToken),
      expiresAt,
      userAgent: context.userAgent,
      ip: context.ip,
    });

    return { token: refreshToken, record };
  }

  public hashRefreshToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  /**
   * Hashes a password using bcrypt.
   */
  public async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
  }

  /**
   * Signs up a new user.
   */
  public async signup(
    data: SignupInput,
    context: TokenIssueContext = {}
  ): Promise<{ user: IUser; tokens: TokenPair }> {
    const { username, email, password } = data;

    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      throw new ConflictError('Email is already registered');
    }

    const existingUsername = await User.findOne({ username });
    if (existingUsername) {
      throw new ConflictError('Username is already taken');
    }

    const hashedPassword = await this.hashPassword(password);

    const user = new User({
      username,
      email,
      password: hashedPassword,
      lastLoginAt: new Date(),
    });

    await user.save();

    const tokens = await this.generateTokenPair(user, context);
    return { user, tokens };
  }

  /**
   * Authenticates a user with dual-hash migration support.
   */
  public async login(
    data: LoginInput,
    context: TokenIssueContext = {}
  ): Promise<{ user: IUser; tokens: TokenPair }> {
    const { email, password } = data;
    const user = await User.findOne({ email }).select('+password +salt');

    if (!user || !user.password) {
      throw new UnauthorizedError('Invalid email or password');
    }

    let isValid = false;
    const isBcryptHash = user.password.startsWith('$2');

    if (isBcryptHash) {
      isValid = await bcrypt.compare(password, user.password);
    } else if (user.salt) {
      const legacyHash = crypto
        .createHmac('sha256', user.salt)
        .update(password)
        .digest('hex');

      isValid = legacyHash === user.password;

      if (isValid) {
        user.password = await this.hashPassword(password);
        user.salt = undefined;
        await user.save();
      }
    }

    if (!isValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    user.lastLoginAt = new Date();
    await user.save();

    const tokens = await this.generateTokenPair(user, context);
    return { user, tokens };
  }
  public async refreshTokens(
    refreshToken: string,
    context: TokenIssueContext = {}
  ): Promise<{ user: IUser; tokens: TokenPair }> {
    const tokenHash = this.hashRefreshToken(refreshToken);
    const storedToken = await RefreshToken.findOne({ tokenHash });

    if (!storedToken) {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }

    if (storedToken.revokedAt) {
      await RefreshToken.updateMany(
        { userId: storedToken.userId, revokedAt: { $exists: false } },
        { revokedAt: new Date() }
      );
      throw new UnauthorizedError('Invalid or expired refresh token');
    }

    if (storedToken.expiresAt < new Date()) {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }

    const user = await User.findById(storedToken.userId);
    if (!user) {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }

    const accessToken = this.generateAccessToken(user);
    const { token: newRefreshToken, record: newRecord } = await this.createRefreshToken(
      user._id,
      context
    );

    storedToken.revokedAt = new Date();
    storedToken.replacedByToken = newRecord._id;
    await storedToken.save();

    return {
      user,
      tokens: { accessToken, refreshToken: newRefreshToken },
    };
  }

  /**
   * Revokes a refresh token by its raw value.
   */
  public async revokeRefreshToken(refreshToken: string): Promise<void> {
    const tokenHash = this.hashRefreshToken(refreshToken);
    await RefreshToken.updateOne(
      { tokenHash, revokedAt: { $exists: false } },
      { revokedAt: new Date() }
    );
  }

  /**
   * Generates a 6-digit OTP, stores it in Redis, and sends an email.
   * Silently returns if user not found to prevent email enumeration.
   */
  public async forgotPassword(data: ForgotPasswordInput): Promise<void> {
    const { email } = data;
    const user = await User.findOne({ email });
    
    if (!user) {
      return; // Return silently
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');

    const otpData = {
      otpHash,
      attempts: 0,
      createdAt: Date.now()
    };

    const redisKey = `reset_otp:${email}`;
    await Cache.set(redisKey, otpData, 15 * 60); // 15 minutes TTL

    const html = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
        <h2>Password Reset</h2>
        <p>Your JUSTCODE password reset code is:</p>
        <h1 style="background: #f4f4f4; padding: 10px 20px; border-radius: 5px; display: inline-block; letter-spacing: 5px;">${otp}</h1>
        <p>This code expires in 15 minutes.</p>
        <p style="color: #666; font-size: 0.9em;">If you didn't request this password reset, you can safely ignore this email.</p>
      </div>
    `;

    const text = `Your JUSTCODE password reset code is: ${otp}\n\nThis code expires in 15 minutes.\nIf you didn't request this password reset, you can safely ignore this email.`;

    await emailService.sendEmail({
      to: email,
      subject: 'JUSTCODE Password Reset',
      html,
      text
    });
  }

  /**
   * Validates the OTP and resets the password.
   */
  public async resetPassword(data: ResetPasswordInput): Promise<void> {
    const { email, otp, newPassword } = data;
    const redisKey = `reset_otp:${email}`;
    const otpData = await Cache.get<any>(redisKey);

    if (!otpData) {
      throw new BadRequestError('OTP is invalid or has expired');
    }

    const inputHash = crypto.createHash('sha256').update(otp).digest('hex');

    if (inputHash !== otpData.otpHash) {
      otpData.attempts += 1;
      
      if (otpData.attempts >= 5) {
        await Cache.del(redisKey);
        throw new BadRequestError('Too many invalid attempts. Please request a new OTP.');
      }
      
      const timeLeft = 15 * 60 - Math.floor((Date.now() - otpData.createdAt) / 1000);
      await Cache.set(redisKey, otpData, timeLeft);
      
      throw new BadRequestError('Invalid OTP');
    }

    const user = await User.findOne({ email });
    if (!user) {
      throw new BadRequestError('User not found');
    }

    user.password = await this.hashPassword(newPassword);
    user.salt = undefined;
    await user.save();

    await Cache.del(redisKey);
    await RefreshToken.deleteMany({ userId: user._id }); // Invalidate all sessions
  }
}

export const authService = new AuthService();
