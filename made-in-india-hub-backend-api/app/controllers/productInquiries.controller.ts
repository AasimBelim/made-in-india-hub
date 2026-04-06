import { Request, Response } from "express";
import { eq, and, desc } from "drizzle-orm";
import db from "@/db/db";
import { productInquiries } from "@/db/schema";

// Create a new product inquiry
export async function createProductInquiry(req: Request, res: Response) {
  try {
    const { productId, storeId, userId, guestName, guestEmail, guestPhone, message } = req.body;



    if (!message || typeof message !== "string" || message.trim().length === 0) {
      return res.status(400).json({ error: "Message is required" });
    }

    // Validate user or guest information
    let finalUserId = null;
    if (userId !== undefined && userId !== null ) {
      finalUserId = userId;
    } else {
      // Guest user - validate guest fields
      if (!guestName || typeof guestName !== "string" || guestName.trim().length === 0) {
        return res.status(400).json({ error: "Guest name is required for anonymous inquiries" });
      }
      if (!guestEmail ) {
        return res.status(400).json({ error: "Valid guest email is required for anonymous inquiries" });
      }
      if (guestPhone && !/^\+?[0-9\s\-()]{7,}$/.test(guestPhone)) {
        return res.status(400).json({ error: "Invalid guest phone number" });
      }
    }

    // Insert inquiry
    const [inquiry] = await db.insert(productInquiries).values({
      productId,
      storeId,
      userId: finalUserId,
      guestName: finalUserId ? null : guestName,
      guestEmail: finalUserId ? null : guestEmail,
      guestPhone: finalUserId ? null : guestPhone,
      message: message.trim(),
      status: "pending",
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();

    return res.status(201).json({ message: "Inquiry submitted successfully", inquiry });
  } catch (err) {
    console.error("Error creating inquiry:", err);
    return res.status(500).json({ error: "Server error", details: err });
  }
}

// Get all inquiries for a product (with optional filtering)
export async function getProductInquiries(req: Request, res: Response) {
  try {
    const { productId, storeId, status } = req.query;

    if (!productId ) {
      return res.status(400).json({ error: "Valid productId is required" });
    }

    const conditions = [eq(productInquiries.productId, Number(productId))];

    if (storeId ) {
      conditions.push(eq(productInquiries.storeId, Number(storeId)));
    }

    if (status && ["pending", "answered", "closed"].includes(status as string)) {
      conditions.push(eq(productInquiries.status, status as any));
    }

    const inquiries = await db
      .select()
      .from(productInquiries)
      .where(and(...conditions))
      .orderBy(desc(productInquiries.createdAt));

    return res.status(200).json({ inquiries });
  } catch (err) {
    console.error("Error fetching inquiries:", err);
    return res.status(500).json({ error: "Server error", details: err });
  }
}

// Get a single inquiry by ID
export async function getProductInquiryById(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const { userId, guestName, guestEmail } = req.query;


    let inquiry;
    if (userId !== undefined && userId !== null && userId !== "") {
      // Find by id and userId
      const userIdNum = Number(userId);
      const result = await db
        .select()
        .from(productInquiries)
        .where(
          and(
            eq(productInquiries.id, Number(id)),
            eq(productInquiries.userId, userIdNum)
          )
        );
      [inquiry] = result;
    } else if (guestName && guestEmail) {
      // Ensure guestName and guestEmail are strings
      const guestNameStr = Array.isArray(guestName) ? guestName[0] : guestName;
      const guestEmailStr = Array.isArray(guestEmail) ? guestEmail[0] : guestEmail;
      const result = await db
        .select()
        .from(productInquiries)
        .where(
          and(
            eq(productInquiries.id, Number(id)),
            eq(productInquiries.guestName, String(guestNameStr)),
            eq(productInquiries.guestEmail, String(guestEmailStr))
          )
        );

        [inquiry] = result;
    } else {
      return res.status(400).json({ error: "Must provide userId or guestName and guestEmail" });
    }

    if (!inquiry) {
      return res.status(404).json({ error: "Inquiry not found" });
    }

    return res.status(200).json({ inquiry });
  } catch (err) {
    console.error("Error fetching inquiry:", err);
    return res.status(500).json({ error: "Server error", details: err });
  }
}

// Update inquiry status (for store owners/admins)
export async function updateInquiryStatus(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!id ) {
      return res.status(400).json({ error: "Valid inquiry ID is required" });
    }

    if (!status || !["pending", "answered", "closed"].includes(status)) {
      return res.status(400).json({ error: "Invalid status. Must be pending, answered, or closed" });
    }

    const [updatedInquiry] = await db
      .update(productInquiries)
      .set({ status, updatedAt: new Date() })
      .where(eq(productInquiries.id, Number(id)))
      .returning();

    if (!updatedInquiry) {
      return res.status(404).json({ error: "Inquiry not found" });
    }

    return res.status(200).json({ message: "Inquiry status updated", inquiry: updatedInquiry });
  } catch (err) {
    console.error("Error updating inquiry:", err);
    return res.status(500).json({ error: "Server error", details: err });
  }
}

// Delete an inquiry
export async function deleteProductInquiry(req: Request, res: Response) {
  try {
    const { id } = req.params;

    if (!id ) {
      return res.status(400).json({ error: "Valid inquiry ID is required" });
    }

    const [deletedInquiry] = await db
      .delete(productInquiries)
      .where(eq(productInquiries.id, Number(id)))
      .returning();

    if (!deletedInquiry) {
      return res.status(404).json({ error: "Inquiry not found" });
    }

    return res.status(200).json({ message: "Inquiry deleted successfully" });
  } catch (err) {
    console.error("Error deleting inquiry:", err);
    return res.status(500).json({ error: "Server error", details: err });
  }
}
