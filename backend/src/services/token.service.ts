import {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken as verifyAccessJwt,
  verifyRefreshToken as verifyRefreshJwt,
  type AccessTokenPayload,
  type RefreshTokenPayload
} from "../config/jwt";
import type { JwtPayload } from "jsonwebtoken";

export function generateAccessToken(userId: string, username: string) {
  return signAccessToken({ sub: userId, username });
}

export function generateRefreshToken(userId: string, username: string, expiresIn: string) {
  return signRefreshToken({ sub: userId, username }, expiresIn);
}

export function verifyAccessToken(token: string): AccessTokenPayload & JwtPayload {
  return verifyAccessJwt(token);
}

export function verifyRefreshToken(token: string): RefreshTokenPayload & JwtPayload {
  return verifyRefreshJwt(token);
}

export const verifyAccess = verifyAccessToken;
export const verifyRefresh = verifyRefreshToken;
