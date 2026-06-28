import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { User, IUser } from '../users/user.model';
import { RefreshToken, IRefreshToken } from './refresh-token.model';
import { env } from '../../config/env';
import { JwtUserPayload } from '../../shared/types/express';
import { ConflictError, UnauthorizedError } from '../../shared/errors';
import { SignupInput, LoginInput } from './auth.validation';
import { REFRESH_TOKEN_TTL_DAYS } from './auth.constants';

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
}

export const authService = new AuthService();
