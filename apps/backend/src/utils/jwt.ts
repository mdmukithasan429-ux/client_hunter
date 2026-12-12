import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';

/** Claims embedded in every auth token. */
export interface AuthTokenPayload {
  sub: string;
  email: string;
  plan: string;
  subStatus: string;
  iat?: number;
  exp?: number;
}

/** Issue a signed bearer token. JWT_EXPIRES_IN defaults to '7d'. */
export function signToken(payload: AuthTokenPayload): string {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, env.JWT_SECRET, options);
}

/** Verify signature + expiry and return the decoded claims. Throws on failure. */
export function verifyToken(token: string): AuthTokenPayload {
  return jwt.verify(token, env.JWT_SECRET) as AuthTokenPayload;
}
