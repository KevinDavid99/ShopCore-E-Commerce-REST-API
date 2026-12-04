import express from 'express'
import { initializePayment, verifyPayment } from '../controllers/paymentController.js'
import { protect, restrictTo } from '../middleware/authMiddleware.js'

const router = express.Router()

router.post(
    '/initialize/:orderId',
    protect,
    restrictTo('customer'),
    initializePayment
)

router.get(
    '/verify/:reference',
    protect,
    restrictTo('customer'),
    verifyPayment
)
export default router