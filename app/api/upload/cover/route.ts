export const dynamic = "force-dynamic";

import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { cloudinaryClient, cloudinaryFolders } from "@/lib/cloudinary";

const maxFileSize = 2 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    await requireRole("ADMIN");
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      throw apiError("VALIDATION_ERROR", "File is required");
    }
    if (!file.type.startsWith("image/")) {
      throw apiError("VALIDATION_ERROR", "Only image files are allowed");
    }
    if (file.size > maxFileSize) {
      throw apiError("VALIDATION_ERROR", "Image must not exceed 2MB");
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const result = await new Promise<{ secure_url: string }>((resolve, reject) => {
      const stream = cloudinaryClient.uploader.upload_stream(
        { folder: cloudinaryFolders.covers, resource_type: "image" },
        (error, uploadResult) => {
          if (error || !uploadResult) reject(error);
          else resolve({ secure_url: uploadResult.secure_url });
        },
      );
      stream.end(bytes);
    });

    return Response.json({ url: result.secure_url });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
