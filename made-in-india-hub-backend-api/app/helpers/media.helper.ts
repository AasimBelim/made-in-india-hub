import db from "@/db/db";
import { mediaLibrary } from "@/db/schema";
import { eq } from "drizzle-orm";

/**
 * Handles media upload by checking if the media already exists in the database.
 * If it exists, returns the existing record. Otherwise, inserts a new record.
 *
 * @param mediaData - The media data object containing file details.
 * @param uploadedBy - Optional user ID of the uploader.
 * @returns The media record from the database.
 */
export const handleMediaUpload = async (mediaData: any, uploadedBy?: number): Promise<any> => {
    const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`;
    const fileUrl = `${baseUrl}/uploads/${mediaData.fileName}`;

    // Check if the media already exists
    const existingMedia = await db
        .select()
        .from(mediaLibrary)
        .where(eq(mediaLibrary.fileUrl, fileUrl))
        .limit(1);

    if (existingMedia.length > 0) {
        return existingMedia[0];
    }

    // Insert new media record
    const newMedia = await db
        .insert(mediaLibrary)
        .values({
            fileName: mediaData.fileName,
            fileUrl: fileUrl,
            mimeType: mediaData.mimeType,
            fileSize: Math.round(mediaData.fileSize),
            width: mediaData.width ? Math.round(mediaData.width) : null,
            height: mediaData.height ? Math.round(mediaData.height) : null,
            altText: mediaData.altText || mediaData.fileName,
            title: mediaData.title || mediaData.fileName,
            uploadedBy: uploadedBy,
        })
        .returning();

    return newMedia[0];
};