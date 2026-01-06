import type { NextFunction, Request, Response } from "express";
import crypto from "crypto";
import bcrypt from "bcrypt";
import { z } from "zod";
import { prisma } from "../config/database";
import { ENV } from "../config/constants";
import { successResponse } from "../utils/response";
import { AuthError, ValidationError } from "../utils/validator";
import { sendEmail } from "../services/email.service";
import { generateAccessToken, generateRefreshToken, verifyRefresh } from "../services/token.service";

const usernameSchema = z
  .string()
  .min(3)
  .max(39)
  .regex(/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{1,37}[a-zA-Z0-9])?$/, "Invalid username");

const passwordSchema = z
  .string()
  .min(8)
  .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/, "Password must include upper, lower, and number");

const registerSchema = z.object({
  username: usernameSchema,
  email: z.string().email(),
  password: passwordSchema
});

const verifyEmailSchema = z.object({
  token: z.string().min(10)
});

const loginSchema = z.object({
  login: z.string().min(1),
  password: z.string().min(1),
  remember_me: z.boolean().optional().default(false)
});

const refreshSchema = z.object({
  refresh_token: z.string().min(10)
});

const logoutSchema = z.object({
  refresh_token: z.string().min(10)
});

const forgotPasswordSchema = z.object({
  email: z.string().email()
});

const resetPasswordSchema = z.object({
  token: z.string().min(10),
  new_password: passwordSchema
});

function sanitizeUser(user: {
  id: string;
  username: string;
  email: string;
  fullName: string | null;
  bio: string | null;
  company: string | null;
  location: string | null;
  websiteUrl: string | null;
  twitterUsername: string | null;
  avatarUrl: string | null;
  emailVerified: boolean;
  isActive: boolean;
  isAdmin: boolean;
  theme: unknown;
  emailNotifications: boolean;
  publicReposCount: number;
  privateReposCount: number;
  followersCount: number;
  followingCount: number;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt: Date | null;
}) {
  return user;
}

export const authController = {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = registerSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ValidationError("Validation failed", parsed.error.flatten());
      }

      const { username, email, password } = parsed.data;

      const existing = await prisma.user.findFirst({
        where: {
          OR: [{ username }, { email }]
        },
        select: { id: true }
      });

      if (existing) {
        throw new ValidationError("Username or email already exists");
      }

      const passwordHash = await bcrypt.hash(password, 12);

      const user = await prisma.user.create({
        data: {
          username,
          email,
          passwordHash
        },
        select: {
          id: true,
          username: true,
          email: true
        }
      });

      const token = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

      await prisma.emailVerificationToken.create({
        data: {
          userId: user.id,
          token,
          expiresAt
        }
      });

      const link = `${ENV.FRONTEND_URL}/verify-email?token=${token}`;
      await sendEmail(user.email, "Verify your email", "email-verification", { username: user.username, link });

      return successResponse(res, { message: "Registration successful. Please verify your email." }, 201);
    } catch (err) {
      return next(err);
    }
  },

  async verifyEmail(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = verifyEmailSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ValidationError("Validation failed", parsed.error.flatten());
      }

      const { token } = parsed.data;
      const now = new Date();

      const record = await prisma.emailVerificationToken.findUnique({
        where: { token },
        include: { user: true }
      });

      if (!record || record.used || record.expiresAt <= now) {
        throw new ValidationError("Invalid or expired token");
      }

      await prisma.$transaction([
        prisma.user.update({
          where: { id: record.userId },
          data: { emailVerified: true }
        }),
        prisma.emailVerificationToken.update({
          where: { id: record.id },
          data: { used: true }
        })
      ]);

      return successResponse(res, { message: "Email successfully verified" });
    } catch (err) {
      return next(err);
    }
  },

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ValidationError("Validation failed", parsed.error.flatten());
      }

      const { login, password, remember_me } = parsed.data;

      const user = await prisma.user.findFirst({
        where: {
          OR: [{ username: login }, { email: login }]
        }
      });

      if (!user) {
        throw new AuthError("Invalid credentials");
      }

      const ok = await bcrypt.compare(password, user.passwordHash);
      if (!ok) {
        throw new AuthError("Invalid credentials");
      }

      if (!user.isActive) {
        throw new AuthError("Account is disabled");
      }

      if (!user.emailVerified) {
        throw new AuthError("Email not verified");
      }

      const accessToken = generateAccessToken(user.id, user.username);
      const refreshExpiresIn = remember_me ? "30d" : "7d";
      const refreshToken = generateRefreshToken(user.id, user.username, refreshExpiresIn);

      const expiresAt = new Date(Date.now() + (remember_me ? 30 : 7) * 24 * 60 * 60 * 1000);

      await prisma.refreshToken.create({
        data: {
          userId: user.id,
          token: refreshToken,
          expiresAt,
          ipAddress: req.ip,
          userAgent: req.headers["user-agent"] ?? null
        }
      });

      const updated = await prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
        select: {
          id: true,
          username: true,
          email: true,
          fullName: true,
          bio: true,
          company: true,
          location: true,
          websiteUrl: true,
          twitterUsername: true,
          avatarUrl: true,
          emailVerified: true,
          isActive: true,
          isAdmin: true,
          theme: true,
          emailNotifications: true,
          publicReposCount: true,
          privateReposCount: true,
          followersCount: true,
          followingCount: true,
          createdAt: true,
          updatedAt: true,
          lastLoginAt: true
        }
      });

      return successResponse(res, {
        user: sanitizeUser(updated),
        tokens: {
          access_token: accessToken,
          refresh_token: refreshToken
        }
      });
    } catch (err) {
      return next(err);
    }
  },

  async refreshToken(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = refreshSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ValidationError("Validation failed", parsed.error.flatten());
      }

      const { refresh_token } = parsed.data;
      const payload = verifyRefresh(refresh_token);

      const dbToken = await prisma.refreshToken.findUnique({
        where: { token: refresh_token }
      });

      if (!dbToken || dbToken.userId !== payload.sub) {
        throw new AuthError("Invalid refresh token");
      }

      if (dbToken.expiresAt <= new Date()) {
        throw new AuthError("Refresh token expired");
      }

      const newAccessToken = generateAccessToken(payload.sub, payload.username);
      const newRefreshToken = generateRefreshToken(payload.sub, payload.username, "7d");
      const newExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      await prisma.$transaction([
        prisma.refreshToken.delete({ where: { id: dbToken.id } }),
        prisma.refreshToken.create({
          data: {
            userId: payload.sub,
            token: newRefreshToken,
            expiresAt: newExpiresAt,
            ipAddress: req.ip,
            userAgent: req.headers["user-agent"] ?? null
          }
        })
      ]);

      return successResponse(res, {
        tokens: {
          access_token: newAccessToken,
          refresh_token: newRefreshToken
        }
      });
    } catch (err) {
      return next(err);
    }
  },

  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = logoutSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ValidationError("Validation failed", parsed.error.flatten());
      }

      const { refresh_token } = parsed.data;

      await prisma.refreshToken.deleteMany({
        where: { token: refresh_token }
      });

      return successResponse(res, { message: "Logged out" });
    } catch (err) {
      return next(err);
    }
  },

  async forgotPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = forgotPasswordSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ValidationError("Validation failed", parsed.error.flatten());
      }

      const { email } = parsed.data;
      const user = await prisma.user.findUnique({ where: { email } });

      if (user) {
        const token = crypto.randomBytes(32).toString("hex");
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

        await prisma.passwordResetToken.create({
          data: {
            userId: user.id,
            token,
            expiresAt
          }
        });

        const link = `${ENV.FRONTEND_URL}/reset-password?token=${token}`;
        await sendEmail(user.email, "Reset your password", "password-reset", { link });
      }

      return successResponse(res, { message: "If the email exists, a reset link has been sent." });
    } catch (err) {
      return next(err);
    }
  },

  async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = resetPasswordSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ValidationError("Validation failed", parsed.error.flatten());
      }

      const { token, new_password } = parsed.data;
      const now = new Date();

      const record = await prisma.passwordResetToken.findUnique({
        where: { token }
      });

      if (!record || record.used || record.expiresAt <= now) {
        throw new ValidationError("Invalid or expired token");
      }

      const passwordHash = await bcrypt.hash(new_password, 12);

      await prisma.$transaction([
        prisma.user.update({
          where: { id: record.userId },
          data: { passwordHash }
        }),
        prisma.passwordResetToken.update({
          where: { id: record.id },
          data: { used: true }
        }),
        prisma.refreshToken.deleteMany({ where: { userId: record.userId } })
      ]);

      return successResponse(res, { message: "Password successfully reset" });
    } catch (err) {
      return next(err);
    }
  },

  async getCurrentUser(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        throw new AuthError("Unauthorized");
      }

      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          username: true,
          email: true,
          fullName: true,
          bio: true,
          company: true,
          location: true,
          websiteUrl: true,
          twitterUsername: true,
          avatarUrl: true,
          emailVerified: true,
          isActive: true,
          isAdmin: true,
          theme: true,
          emailNotifications: true,
          publicReposCount: true,
          privateReposCount: true,
          followersCount: true,
          followingCount: true,
          createdAt: true,
          updatedAt: true,
          lastLoginAt: true
        }
      });

      if (!user) {
        throw new AuthError("Unauthorized");
      }

      return successResponse(res, { user });
    } catch (err) {
      return next(err);
    }
  }
};
