import express from 'express'
import { createProduct, getAllProduct, getProduct, updateProduct, deleteProduct } from '../controllers/productController.js'
import { restrictTo, protect } from '../middleware/authMiddleware.js'

const router = express.Router()

router.post('/', protect, restrictTo('admin'), createProduct)
router.get('/', getAllProduct)
router.get('/:id', getProduct)
router.patch('/:id', protect, restrictTo('admin'), updateProduct)
router.delete('/:id', protect, restrictTo('admin'), deleteProduct)




export default router