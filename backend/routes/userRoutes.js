import express from 'express';
import {
  createUser,
  deleteUser,
  getAllUsers,
  getUserById,
  updateUser,
} from '../controllers/userController.js';

import { protect, requirePermission } from '../middleware/authMiddleware.js';

const userRouter = express.Router();

userRouter.use(protect);

userRouter.get('/', requirePermission('users:read'), getAllUsers);
userRouter.get('/:id', requirePermission('users:read'), getUserById);
userRouter.post('/', requirePermission('users:manage'), createUser);
userRouter.put('/:id', requirePermission('users:manage'), updateUser);
userRouter.delete('/:id', requirePermission('users:manage'), deleteUser);

export default userRouter;
