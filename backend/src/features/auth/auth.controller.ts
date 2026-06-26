import { Request, Response, NextFunction } from 'express';
import { authService } from './auth.service';
import { IUser } from '../users/user.model';
import { env } from '../../config/env';
import { UnauthorizedError } from '../../shared/errors';
import { setAuthCookies, clearAuthCookies, getTokenIssueContext } from './auth.cookies';
import { REFRESH_TOKEN_COOKIE } from './auth.constants';

export class AuthController {
  public signup = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { user, tokens } = await authService.signup(req.body, getTokenIssueContext(req));

      setAuthCookies(res, tokens);

      res.status(201).json({
        success: true,
        user: {
          _id: user._id,
          username: user.username,
          email: user.email,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  public login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { user, tokens } = await authService.login(req.body, getTokenIssueContext(req));

      setAuthCookies(res, tokens);

      res.status(200).json({
        success: true,
        user: {
          _id: user._id,
          username: user.username,
          email: user.email,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  public logout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const refreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE];
      if (refreshToken) {
        await authService.revokeRefreshToken(refreshToken);
      }

      clearAuthCookies(res);
      res.status(200).json({ success: true, message: 'Logged out successfully' });
    } catch (error) {
      next(error);
    }
  };

  public getMe = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      res.status(200).json({
        success: true,
        user: req.user,
      });
    } catch (error) {
      next(error);
    }
  };

  public refresh = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const refreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE];
      if (!refreshToken) {
        throw new UnauthorizedError('Refresh token required');
      }

      const { user, tokens } = await authService.refreshTokens(
        refreshToken,
        getTokenIssueContext(req)
      );

      setAuthCookies(res, tokens);

      res.status(200).json({
        success: true,
        user: {
          _id: user._id,
          username: user.username,
          email: user.email,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  public oauthCallback = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        res.redirect(`${env.FRONTEND_URL}/login?error=OAuthFailed`);
        return;
      }

      const tokens = await authService.generateTokenPair(
        req.user as unknown as IUser,
        getTokenIssueContext(req)
      );

      setAuthCookies(res, tokens);

      res.redirect(env.FRONTEND_URL);
    } catch (error) {
      next(error);
    }
  };
}

export const authController = new AuthController();
