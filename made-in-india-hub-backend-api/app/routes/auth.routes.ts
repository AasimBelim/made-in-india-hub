import express, { Router } from 'express';
import { forgotPassword, signIn, signUp } from '../controllers/auth.controller';

const router: Router = express.Router();

router.post('/sign-in', signIn);
router.post('/sign-up', signUp);
router.post('/forgot-password', forgotPassword);

export default router;
