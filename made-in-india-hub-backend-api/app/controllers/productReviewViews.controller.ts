import { Request, Response } from "express";
import { eq, and } from "drizzle-orm";
import db from "@/db/db";
import { productReviewViews } from "@/db/schema";

// Validation helpers (use a library like joi or zod for production)
function isValidId(id: any): boolean {
  return typeof id === "number" && Number.isInteger(id) && id > 0;
}

function isValidIp(ip: any): boolean {
  // Simple IPv4/IPv6 regex, for production use a library
  return typeof ip === "string" && /^([0-9]{1,3}\.){3}[0-9]{1,3}$|^[a-fA-F0-9:]+$/.test(ip);
}

// Create a new product review view record
export async function createProductReviewView(req: Request, res: Response) {
  try {
    const { productId, storeId, userId, ipAddress } = req.body;
    if (!isValidId(productId) || !isValidId(storeId)) {
      return res.status(400).json({ error: "Invalid productId or storeId" });
    }
    let finalUserId = null;
    if (userId !== undefined && userId !== null && isValidId(userId)) {
      finalUserId = userId;
    }
    if (!ipAddress || !isValidIp(ipAddress)) {
      return res.status(400).json({ error: "Invalid IP address" });
    }

    // Use drizzle-orm's sql for IS NULL check
    const { sql } = await import("drizzle-orm");
    const userIdCondition =
      finalUserId === null
        ? sql`${productReviewViews.userId} IS NULL`
        : eq(productReviewViews.userId, finalUserId);
    const existing = await db.select().from(productReviewViews).where(
      and(
        eq(productReviewViews.productId, productId),
        eq(productReviewViews.storeId, storeId),
        eq(productReviewViews.ipAddress, ipAddress),
        userIdCondition
      )
    );
    if (existing.length > 0) {
      // 1-hour rate limit logic
      const lastView = existing[0];
      const lastViewTime = new Date(lastView.createdAt);
      const now = new Date();
      const oneHour = 60 * 60 * 1000;
      if (now.getTime() - lastViewTime.getTime() < oneHour) {
        return res.status(200).json({ message: "View already counted within the last hour." });
      }
      // Update view count for existing record and set new createdAt
      await db.update(productReviewViews)
        .set({ viewCount: lastView.viewCount + 1, createdAt: now })
        .where(
          and(
            eq(productReviewViews.productId, productId),
            eq(productReviewViews.storeId, storeId),
            eq(productReviewViews.ipAddress, ipAddress),
            userIdCondition
          )
        );
      return res.status(200).json({ message: "View count updated" });
    } else {
      // Insert new record for new ip/store/product/user combination
      await db.insert(productReviewViews).values({
        productId,
        storeId,
        userId: finalUserId,
        ipAddress,
        viewCount: 1,
        createdAt: new Date(),
      });
      return res.status(201).json({ message: "View recorded" });
    }
  } catch (err) {
    return res.status(500).json({ error: "Server error", details: err });
  }
}

// Optionally: Add read/list endpoints with pagination and security checks
