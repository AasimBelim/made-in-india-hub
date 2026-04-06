import { Router } from "express";
import {
	createAttribute,
	updateAttribute,
	getAllAttributes,
	deleteAttribute
} from "../controllers/attributes.controller";

const router = Router();

// Attribute CRUD
router.post("/", createAttribute);
router.put("/:id", updateAttribute);
router.get("/", getAllAttributes);
router.delete("/:id", deleteAttribute);


export default router;
