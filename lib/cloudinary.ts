import "server-only";

import { v2 as cloudinary } from "cloudinary";

import { getEnv } from "@/lib/env";

const env = getEnv();

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure: true,
});

export const cloudinaryClient = cloudinary;

export const cloudinaryFolders = {
  covers: "bangla-library/covers",
  avatars: "bangla-library/avatars",
  archives: "bangla-library/archives",
} as const;
