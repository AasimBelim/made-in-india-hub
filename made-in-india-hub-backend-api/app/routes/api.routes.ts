import express, { Router } from 'express';
import customerRoutes from './customer.routes';
import authRoutes from './auth.routes';
import usersRoutes from './users.routes';
import profileRoutes from './profile.routes';
import optionsRoutes from './options.routes';
import categoriesRoutes from './categories.routes';
import mediaRoutes from './media.routes';
import storesRoutes from './stores.routes';
import productsRoutes from './products.routes';


import productInquiriesRoutes from './productInquiries.routes';
import productReviewViewsRoutes from './productReviewViews.routes';
import adminRoutes from './admin.routes';

import { isAdmin, verifyToken } from '../middlewares/auth.middleware';
import attributesRoutes from './attributes.routes';

const router: Router = express.Router();

router.use('/auth', authRoutes);
router.use('/stores', verifyToken , storesRoutes);
router.use('/customer', customerRoutes);
router.use('/users', verifyToken, usersRoutes);
router.use('/profile', verifyToken, profileRoutes);
router.use('/options', optionsRoutes);
router.use('/categories', verifyToken, categoriesRoutes);
router.use('/media', verifyToken, mediaRoutes);
router.use('/products', verifyToken, productsRoutes);
router.use('/attributes', verifyToken, attributesRoutes);


router.use('/admin', verifyToken, isAdmin, adminRoutes);
router.use('/product-inquiries', productInquiriesRoutes);
router.use('/product-views', productReviewViewsRoutes);

export default router;