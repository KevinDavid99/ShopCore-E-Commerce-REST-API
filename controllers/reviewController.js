import Review from '../models/reviewModel.js'
import Product from '../models/productModel.js'
import Order from '../models/orderModel.js'
import catchAsync from '../utils/catchAsync.js'
import AppError from '../utils/appError.js'


export const createReview = catchAsync(async (req, res, next) => {
    const { rating, review } = req.body
    const productId = req.params.productId

    // this checks if the product exiist
    const product = await Product.findById(productId)

    if (!product) {
        return next(new AppError('Product not found.', 404))
    }

    // checking if the customer has a delivered order containing this product
    const order = await Order.findOne({
        user: req.user.id,
        status: 'Delivered',
        'items.product': productId
    })

    if (!order) {
        return next(
            new AppError(
                'You can only review products you have purchased and received.',
                403
            )
        )
    }

    // check if the customer has already reviewed this product
    const existingReview = await Review.findOne({
        user: req.user.id,
        product: productId
    })

    if (existingReview) {
        return next(
            new AppError('You have already reviewed this product.', 400)
        )
    }

    // This is where we create the review
    const newReview = await Review.create({
        user: req.user.id,
        product: productId,
        rating,
        review
    })

    // calculate the product new average rating
    const ratings = await Review.aggregate([
        {
            $match: {
                product: product._id
            }
        },
        {
            $group: {
                _id: null,
                averageRating: { $avg: '$rating' }
            }
        }
    ])

    const averageRating = Number(ratings[0].averageRating.toFixed(1));

    // update the product's average rating
    await Product.findByIdAndUpdate(productId, {
        ratingsAverage: averageRating
    })

    res.status(201).json({
        status: 'success',
        data: {
            review: newReview,
            averageRating
        }
    })
})



export const getProductReviews = catchAsync(async (req, res, next) => {
    const productId = req.params.productId

    const product = await Product.findById(productId)

    if (!product) {
        return next(new AppError('Product not found.', 404))
    }

    const reviews = await Review.find({ product: productId })
        .populate('user', 'name')
        .sort('-createdAt')

    res.status(200).json({
        status: 'success',
        results: reviews.length,
        data: {
            reviews
        }
    })
})


export const updateReview = catchAsync(async (req, res, next) => {
    const review = await Review.findById(req.params.id)

    if (!review) {
        return next(new AppError('Review not found.', 404))
    }

    if (review.user.toString() !== req.user.id) {
        return next(
            new AppError('You are not allowed to update this review.', 403)
        )
    }

    if (req.body.rating !== undefined) {
        review.rating = req.body.rating
    }

    if (req.body.review !== undefined) {
        review.review = req.body.review
    }

    await review.save()

    //Recalculate the product's average rating
    const ratings = await Review.aggregate([
        {
            $match: {
                product: review.product
            }
        },
        {
            $group: {
                _id: null,
                averageRating: { $avg: '$rating' }
            }
        }
    ])
    
    const averageRating = Number(ratings[0].averageRating.toFixed(1))
    
    await Product.findByIdAndUpdate(review.product, {
        ratingsAverage: averageRating
    })

    res.status(200).json({
        status: 'success',
        data: {
            review
        }
    })
})



export const deleteReview = catchAsync(async (req, res, next) => {
    const review = await Review.findById(req.params.id)

    if (!review) {
        return next(new AppError('Review not found.', 404))
    }

    // Check if the user owns the review or is an admin
    if (
        review.user.toString() !== req.user.id &&
        req.user.role !== 'admin'
    ) {
        return next(
            new AppError('You are not allowed to delete this review.', 403)
        )
    }

    // Save the product ID before deleting the review
    const productId = review.product

    // Delete the review
    await Review.findByIdAndDelete(req.params.id)

    // Recalculate the product's average rating
    const ratings = await Review.aggregate([
        {
            $match: { product: productId }
        },
        {
            $group: {
                _id: null,
                averageRating: { $avg: '$rating' }
            }
        }
    ])

    // If no reviews remain, set average to 0
    const averageRating = ratings.length
        ? Number(ratings[0].averageRating.toFixed(1))
        : 0;

    await Product.findByIdAndUpdate(productId, {
        ratingsAverage: averageRating
    })

    res.status(200).json({
        status: 'success',
        message: 'Review deleted successfully.'
    })
})