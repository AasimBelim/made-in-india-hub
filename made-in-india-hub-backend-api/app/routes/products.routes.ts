import { Router } from "express";
import { createProduct, getAllProducts, getProductById, updateProduct, deleteProduct, upload } from "../controllers/products.controller";

const router = Router();

    
// Route for product creation with image upload (multipart/form-data)
router.get("/:id", getProductById);
router.put("/:id", upload.single("featuredImage"), updateProduct);
router.delete("/:id", deleteProduct);
router.post("/", upload.single("featuredImage"), createProduct);
router.get("/", getAllProducts);

export default router;