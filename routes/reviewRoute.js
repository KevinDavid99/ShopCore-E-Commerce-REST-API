import express from 'express'
import { getProductReviews, updateReview, createReview, deleteReview } from "../controllers/reviewController.js"
import { protect, restrictTo } from '../middleware/authMiddleware.js'


const router = express.Router()

router.post(
    '/:productId/reviews',
    protect,
    restrictTo('customer'),
    createReview
)

router.get( '/:productId/reviews',getProductReviews)

router.patch('/reviews/:id',
    protect,
    restrictTo('customer'),
    updateReview
)

router.delete('/reviews/:id',
    protect,
    deleteReview
)

export default router