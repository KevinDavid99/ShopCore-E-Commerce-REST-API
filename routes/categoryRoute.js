import express from 'express'
import { createCategory, getAllCategory, getCategory, updateCategory, deleteCategory } from '../controllers/categoryController.js'

import { protect, restrictTo } from '../middleware/authMiddleware.js'

const router = express.Router()

router.post('/', protect, restrictTo('admin'), createCategory)

router.get('/', getAllCategory)

router.get('/:id', getCategory)

router.patch('/:id', protect, restrictTo('admin'), updateCategory)

router.delete('/:id', protect, restrictTo('admin'), deleteCategory)

export default router