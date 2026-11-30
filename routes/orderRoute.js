import express from 'express'
import { checkout, getMyOrders, getOrder, getAllOrders, updateOrderStatus, cancelOrder } from '../controllers/orderController.js'
import { protect, restrictTo } from '../middleware/authMiddleware.js'

const router = express.Router()

router.post('/', protect, restrictTo('customer'), checkout)
router.get('/my-orders', protect, restrictTo('customer'), getMyOrders)
router.get('/:id', protect, getOrder)
router.get(
    '/',
    protect,
    restrictTo('admin'),
    getAllOrders
)
router.patch(
    '/:id/status',
    protect,
    restrictTo('admin'),
    updateOrderStatus
)

router.patch('/:id/cancel', protect, cancelOrder)

export default router