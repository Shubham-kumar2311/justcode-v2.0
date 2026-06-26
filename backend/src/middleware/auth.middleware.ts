import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { JwtUserPayload } from '../shared/types/express';
import { authService } from '../features/auth/auth.service';
import { setAuthCookies, getTokenIssueContext } from '../features/auth/auth.cookies';
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  LEGACY_TOKEN_COOKIE,
} from '../features/auth/auth.constants';

/**
 * Parses the access token on every request and sets req.user when valid.
 * Falls back to silent refresh when the access token is expired.
 */
export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const accessToken =
      req.cookies?.[ACCESS_TOKEN_COOKIE] ?? req.cookies?.[LEGACY_TOKEN_COOKIE];

    if (accessToken) {
      try {
        const payload = jwt.verify(accessToken, env.JWT_SECRET) as JwtUserPayload;
        req.user = payload;
        return next();
      } catch (error) {
        if (!(error instanceof jwt.TokenExpiredError)) {
          req.user = null;
          return next();
        }
      }
    }

    const refreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE];
    if (!refreshToken) {
      req.user = null;
      return next();
    }

    const { user, tokens } = await authService.refreshTokens(
      refreshToken,
      getTokenIssueContext(req)
    );

    setAuthCookies(res, tokens);
    req.user = {
      _id: user._id.toString(),
      email: user.email,
      username: user.username,
      role: user.role as any,
    };
    next();
  } catch {
    req.user = null;
    next();
  }
}
