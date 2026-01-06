import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";
import { ENV } from "./constants";

export type AccessTokenPayload = {
  sub: string;
  username: string;
  type: "access";
};

export type RefreshTokenPayload = {
  sub: string;
  username: string;
  type: "refresh";
};

export const jwtConfig = {
  accessTokenExpiresIn: "15m",
  refreshTokenExpiresIn: "7d"
} as const;

export function signAccessToken(payload: Omit<AccessTokenPayload, "type">, options?: SignOptions) {
  return jwt.sign(
    { ...payload, type: "access" } satisfies AccessTokenPayload,
    ENV.JWT_SECRET,
    { expiresIn: jwtConfig.accessTokenExpiresIn, ...options }
  );
}

export function signRefreshToken(payload: Omit<RefreshTokenPayload, "type">, expiresIn: string, options?: SignOptions) {
  return jwt.sign(
    { ...payload, type: "refresh" } satisfies RefreshTokenPayload,
    ENV.JWT_REFRESH_SECRET,
    { expiresIn, ...options }
  );
}

export function verifyAccessToken(token: string): AccessTokenPayload & JwtPayload {
  return jwt.verify(token, ENV.JWT_SECRET) as AccessTokenPayload & JwtPayload;
}

export function verifyRefreshToken(token: string): RefreshTokenPayload & JwtPayload {
  return jwt.verify(token, ENV.JWT_REFRESH_SECRET) as RefreshTokenPayload & JwtPayload;
}
