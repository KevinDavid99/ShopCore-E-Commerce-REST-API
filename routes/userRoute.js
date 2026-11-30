import express from 'express';
import { getUser, updateUser, changePassword } from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/me', protect, getUser)
router.patch('/me', protect, updateUser)
router.patch('/change-password', protect, changePassword)


export default router
