import express from 'express'
import { addToCart , getCart, updateCartItem, clearCart, removeCartItem} from '../controllers/cartController.js'
import { protect, restrictTo } from '../middleware/authMiddleware.js'

const router = express.Router()

router.post('/items', protect, restrictTo('customer'), addToCart)
router.get('/', protect, restrictTo('customer'), getCart)
router.patch('/items/:productId', protect, restrictTo('customer'), updateCartItem)
router.delete('/', protect, restrictTo('customer'), clearCart)
router.delete(
    '/items/:productId',
    protect,
    restrictTo('customer'),
    removeCartItem
)
export default router