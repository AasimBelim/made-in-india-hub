import { Router } from "express";
import {
  createProductInquiry,
  getProductInquiries,
  getProductInquiryById,
  updateInquiryStatus,
  deleteProductInquiry
} from "../controllers/productInquiries.controller";

const router = Router();

// Create a new inquiry
router.post("/", createProductInquiry);

// Get all inquiries for a product (with optional filtering)
router.get("/", getProductInquiries);

// Get a single inquiry by ID (with userId or guestName+guestEmail)
router.get("/:id", getProductInquiryById);

// Update inquiry status
router.patch("/:id/status", updateInquiryStatus);

// Delete an inquiry
router.delete("/:id", deleteProductInquiry);

export default router;
