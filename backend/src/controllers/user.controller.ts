import type { NextFunction, Request, Response } from "express";
import path from "path";
import { z } from "zod";
import { prisma } from "../config/database";
import { successResponse } from "../utils/response";
import { ForbiddenError, NotFoundError, ValidationError } from "../utils/validator";

const updateProfileSchema = z.object({
  full_name: z.string().max(255).optional().nullable(),
  bio: z.string().max(2000).optional().nullable(),
  company: z.string().max(255).optional().nullable(),
  location: z.string().max(255).optional().nullable(),
  website_url: z.string().url().max(2048).optional().nullable(),
  twitter_username: z.string().max(255).optional().nullable(),
  email_notifications: z.boolean().optional(),
  theme: z.enum(["light", "dark", "system"]).optional()
});

const usernameParamSchema = z.object({
  username: z.string().min(3).max(39)
});

function publicUserSelect() {
  return {
    id: true,
    username: true,
    fullName: true,
    bio: true,
    company: true,
    location: true,
    websiteUrl: true,
    twitterUsername: true,
    avatarUrl: true,
    publicReposCount: true,
    privateReposCount: true,
    followersCount: true,
    followingCount: true,
    createdAt: true,
    updatedAt: true
  } as const;
}

export const userController = {
  async getUserProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = usernameParamSchema.safeParse(req.params);
      if (!parsed.success) {
        throw new ValidationError("Validation failed", parsed.error.flatten());
      }

      const { username } = parsed.data;

      const user = await prisma.user.findUnique({
        where: { username },
        select: publicUserSelect()
      });

      if (!user) {
        throw new NotFoundError("User not found");
      }

      return successResponse(res, { user });
    } catch (err) {
      return next(err);
    }
  },

  async updateUserProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const parsedParams = usernameParamSchema.safeParse(req.params);
      if (!parsedParams.success) {
        throw new ValidationError("Validation failed", parsedParams.error.flatten());
      }

      const parsedBody = updateProfileSchema.safeParse(req.body);
      if (!parsedBody.success) {
        throw new ValidationError("Validation failed", parsedBody.error.flatten());
      }

      const { username } = parsedParams.data;
      const me = req.user;

      if (!me || me.username !== username) {
        throw new ForbiddenError("You can only update your own profile");
      }

      const data = parsedBody.data;

      const updated = await prisma.user.update({
        where: { username },
        data: {
          fullName: data.full_name ?? undefined,
          bio: data.bio ?? undefined,
          company: data.company ?? undefined,
          location: data.location ?? undefined,
          websiteUrl: data.website_url ?? undefined,
          twitterUsername: data.twitter_username ?? undefined,
          emailNotifications: data.email_notifications ?? undefined,
          theme: data.theme ?? undefined
        },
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
          emailNotifications: true,
          theme: true,
          updatedAt: true
        }
      });

      return successResponse(res, { user: updated });
    } catch (err) {
      return next(err);
    }
  },

  async uploadAvatar(req: Request, res: Response, next: NextFunction) {
    try {
      const parsedParams = usernameParamSchema.safeParse(req.params);
      if (!parsedParams.success) {
        throw new ValidationError("Validation failed", parsedParams.error.flatten());
      }

      const { username } = parsedParams.data;
      const me = req.user;

      if (!me || me.username !== username) {
        throw new ForbiddenError("You can only update your own avatar");
      }

      const file = (req as Request & { file?: Express.Multer.File }).file;
      if (!file) {
        throw new ValidationError("Avatar file is required");
      }

      const relativePath = path
        .join("uploads", "avatars", me.id, file.filename)
        .split(path.sep)
        .join("/");

      const avatarUrl = `/${relativePath}`;

      await prisma.user.update({
        where: { id: me.id },
        data: { avatarUrl }
      });

      return successResponse(res, { avatar_url: avatarUrl });
    } catch (err) {
      return next(err);
    }
  },

  async followUser(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = usernameParamSchema.safeParse(req.params);
      if (!parsed.success) {
        throw new ValidationError("Validation failed", parsed.error.flatten());
      }

      const targetUsername = parsed.data.username;
      const me = req.user;
      if (!me) {
        throw new ForbiddenError("Unauthorized");
      }
      if (me.username === targetUsername) {
        throw new ValidationError("You cannot follow yourself");
      }

      const target = await prisma.user.findUnique({ where: { username: targetUsername }, select: { id: true } });
      if (!target) {
        throw new NotFoundError("User not found");
      }

      const existing = await prisma.follow.findUnique({
        where: { followerId_followingId: { followerId: me.id, followingId: target.id } }
      });

      if (existing) {
        return successResponse(res, { message: "Already following" });
      }

      await prisma.$transaction([
        prisma.follow.create({
          data: { followerId: me.id, followingId: target.id }
        }),
        prisma.user.update({
          where: { id: me.id },
          data: { followingCount: { increment: 1 } }
        }),
        prisma.user.update({
          where: { id: target.id },
          data: { followersCount: { increment: 1 } }
        })
      ]);

      return successResponse(res, { message: "Followed" });
    } catch (err) {
      return next(err);
    }
  },

  async unfollowUser(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = usernameParamSchema.safeParse(req.params);
      if (!parsed.success) {
        throw new ValidationError("Validation failed", parsed.error.flatten());
      }

      const targetUsername = parsed.data.username;
      const me = req.user;
      if (!me) {
        throw new ForbiddenError("Unauthorized");
      }

      const target = await prisma.user.findUnique({ where: { username: targetUsername }, select: { id: true } });
      if (!target) {
        throw new NotFoundError("User not found");
      }

      const existing = await prisma.follow.findUnique({
        where: { followerId_followingId: { followerId: me.id, followingId: target.id } }
      });

      if (!existing) {
        return successResponse(res, { message: "Not following" });
      }

      await prisma.$transaction([
        prisma.follow.delete({
          where: { followerId_followingId: { followerId: me.id, followingId: target.id } }
        }),
        prisma.user.update({
          where: { id: me.id },
          data: { followingCount: { decrement: 1 } }
        }),
        prisma.user.update({
          where: { id: target.id },
          data: { followersCount: { decrement: 1 } }
        })
      ]);

      return successResponse(res, { message: "Unfollowed" });
    } catch (err) {
      return next(err);
    }
  },

  async getFollowers(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = usernameParamSchema.safeParse(req.params);
      if (!parsed.success) {
        throw new ValidationError("Validation failed", parsed.error.flatten());
      }

      const { username } = parsed.data;
      const user = await prisma.user.findUnique({ where: { username }, select: { id: true } });
      if (!user) {
        throw new NotFoundError("User not found");
      }

      const followers = await prisma.follow.findMany({
        where: { followingId: user.id },
        include: {
          follower: { select: publicUserSelect() }
        },
        orderBy: { createdAt: "desc" }
      });

      return successResponse(res, { users: followers.map((f) => f.follower) });
    } catch (err) {
      return next(err);
    }
  },

  async getFollowing(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = usernameParamSchema.safeParse(req.params);
      if (!parsed.success) {
        throw new ValidationError("Validation failed", parsed.error.flatten());
      }

      const { username } = parsed.data;
      const user = await prisma.user.findUnique({ where: { username }, select: { id: true } });
      if (!user) {
        throw new NotFoundError("User not found");
      }

      const following = await prisma.follow.findMany({
        where: { followerId: user.id },
        include: {
          following: { select: publicUserSelect() }
        },
        orderBy: { createdAt: "desc" }
      });

      return successResponse(res, { users: following.map((f) => f.following) });
    } catch (err) {
      return next(err);
    }
  }
};
