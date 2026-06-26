import { Role } from '../constants/roles';

export interface JwtUserPayload {
  _id: string;
  email: string;
  username: string;
  role: Role;
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtUserPayload | null;
    }
  }
}

export {};
