import { Router } from "express";
import { createProductReviewView } from "@/app/controllers/productReviewViews.controller";

const router = Router();

// POST /api/product-review-views
router.post("/", createProductReviewView);

export default router;
