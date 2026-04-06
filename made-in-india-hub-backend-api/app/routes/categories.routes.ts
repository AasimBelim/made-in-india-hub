import express, { Router } from 'express';
import { verifyToken, isAdmin } from '../middlewares/auth.middleware';
import {
  getAllCategories,
  updateCategory,
  deleteCategory,
  createCategory,
} from '../controllers/categories.controller';

const router: Router = express.Router();

// Public routes
router.get('/', getAllCategories);
router.post('/', verifyToken, createCategory);
router.put('/:id', verifyToken, updateCategory);
router.delete('/:id', verifyToken, deleteCategory);

export default router;
