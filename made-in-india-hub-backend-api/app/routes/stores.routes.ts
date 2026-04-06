import express from "express";
import {
    getAllStores,
    getStoreById,
    createStore,
    updateStore,
    deleteStore,
    getAllStoreUsers,
    getStoreUserById,
    storeUpload
} from "../controllers/stores.controller";

const router = express.Router();


// Store users routes
router.get("/store-users/:id", getStoreUserById);
router.get("/store-users", getAllStoreUsers);

// Store routes
router.get("/:id", getStoreById);
router.delete("/:id", deleteStore);
router.put("/:id", storeUpload.fields([
    { name: "logoImage", maxCount: 1 },
    { name: "bannerImage", maxCount: 1 }
]), updateStore);
router.get("/", getAllStores);

// Route for store creation with image upload (multipart/form-data)
router.post("/", storeUpload.fields([
    { name: "logoImage", maxCount: 1 },
    { name: "bannerImage", maxCount: 1 }
]), createStore);




export default router;