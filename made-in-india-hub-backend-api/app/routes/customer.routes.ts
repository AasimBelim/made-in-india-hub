import { Router } from "express";
import { getAllCategories, getProducts, getProductDetailbyId } from "../controllers/customer.controller";

const router = Router();

// Public route to get all categories
router.get("/categories", getAllCategories);

// Public route to get products (filter by categoryId via query param)
router.get("/products", getProducts);

// Public route to get product detail
router.get("/products/:productId", getProductDetailbyId);

export default router;
