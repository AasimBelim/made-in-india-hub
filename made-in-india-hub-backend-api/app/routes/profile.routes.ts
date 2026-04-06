
import express, { Router } from 'express';
import { getProfile, updateProfile } from '../controllers/profile.controller';
import { verifyToken } from '../middlewares/auth.middleware';

const router: Router = express.Router();

// Get profile (authenticated user only)
router.get('/', verifyToken, getProfile);

// Update profile (authenticated user only)
router.put('/', verifyToken, updateProfile);

export default router;
