export type Theme = "light" | "dark" | "system";

export type User = {
  id: string;
  username: string;
  email?: string;
  fullName?: string | null;
  bio?: string | null;
  company?: string | null;
  location?: string | null;
  websiteUrl?: string | null;
  twitterUsername?: string | null;
  avatarUrl?: string | null;
  emailVerified?: boolean;
  isActive?: boolean;
  isAdmin?: boolean;
  theme?: Theme;
  emailNotifications?: boolean;
  publicReposCount?: number;
  privateReposCount?: number;
  followersCount?: number;
  followingCount?: number;
  createdAt?: string;
  updatedAt?: string;
  lastLoginAt?: string | null;
};

export type ApiSuccess<T> = {
  success: true;
  data: T;
};

export type ApiError = {
  success: false;
  error: {
    message: string;
  };
};

export type ApiResponse<T> = ApiSuccess<T> | ApiError;
