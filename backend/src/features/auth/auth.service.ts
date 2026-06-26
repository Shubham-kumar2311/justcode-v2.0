import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { User, IUser } from '../users/user.model';
import { RefreshToken } from './refresh-token.model';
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
    const refreshToken = await this.createRefreshToken(user._id, context);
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
  ): Promise<string> {
    const refreshToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_TTL_DAYS);

    await RefreshToken.create({
      userId,
      tokenHash: this.hashRefreshToken(refreshToken),
      expiresAt,
      userAgent: context.userAgent,
      ip: context.ip,
    });

    return refreshToken;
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
  public async signup(data: SignupInput): Promise<{ user: IUser; token: string }> {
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
    });

    await user.save();

    const token = this.generateAccessToken(user);
    return { user, token };
  }

  /**
   * Authenticates a user with dual-hash migration support.
   */
  public async login(data: LoginInput): Promise<{ user: IUser; token: string }> {
    const { email, password } = data;
    const user = await User.findOne({ email });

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

    const token = this.generateAccessToken(user);
    return { user, token };
  }
}

export const authService = new AuthService();
