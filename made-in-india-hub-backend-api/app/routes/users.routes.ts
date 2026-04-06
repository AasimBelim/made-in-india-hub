import express, { Router } from 'express';
import { getAllUsers, addUser, deleteUser, updateUser, getUserById } from '../controllers/users.controller';
import { isAdmin } from '../middlewares/auth.middleware';

const router: Router = express.Router();

router.get('/', getAllUsers);
router.get('/:id', getUserById); 
router.post('/', isAdmin, addUser);
router.put('/:id', isAdmin, updateUser);
router.delete('/:id', isAdmin, deleteUser);

export default router;


