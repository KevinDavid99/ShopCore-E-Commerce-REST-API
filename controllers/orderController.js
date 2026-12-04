
import Order from '../models/orderModel.js'
import Cart from '../models/cartModel.js'
import Product from '../models/productModel.js'
import User from '../models/userModel.js'
import catchAsync from '../utils/catchAsync.js'
import AppError from '../utils/appError.js'
import mongoose from 'mongoose'
import sendEmail from '../utils/email.js'


export const checkout = catchAsync(async (req, res, next) => {
    const session = await mongoose.startSession();

    let createdOrder;

    try {
        await session.withTransaction(async () => {

            // Find the customer's cart
            const cart = await Cart.findOne({
                user: req.user.id
            }).session(session)

            if (!cart || cart.items.length === 0) {
                throw new AppError('Your cart is empty.', 400);
            }

            await cart.populate('items.product');

            const orderItems = []
            let total = 0

            // Validate products and prepare order items
            for (const item of cart.items) {
                const product = item.product

                if (!product) {
                    throw new AppError(
                        'A product in your cart no longer exists.',
                        400
                    )
                }

                // Deduct stock only if enough stock exists
                const updatedProduct = await Product.findOneAndUpdate(
                    {
                        _id: product._id,
                        quantity: { $gte: item.quantity }
                    },
                    {
                        $inc: { quantity: -item.quantity }
                    },
                    {
                        new: true,
                        session
                    }
                );

                if (!updatedProduct) {
                    throw new AppError(
                        `Insufficient stock for ${product.name}.`,
                        400
                    )
                }

                // Store a snapshot of the purchased product
                orderItems.push({
                    product: product._id,
                    name: product.name,
                    price: product.price,
                    quantity: item.quantity
                });

                total += product.price * item.quantity;
            }

            // Create the order inside the transaction
            const orders = await Order.create(
                [{
                    user: req.user.id,
                    items: orderItems,
                    total
                }],
                { session }
            )

            createdOrder = orders[0];

            // Clear the cart inside the transaction
            cart.items = [];
            await cart.save({ session });
        })



        res.status(201).json({
            status: 'success',
            data: {
                order: createdOrder
            }
        })

    } finally {
        await session.endSession();
    }
})


export const getMyOrders = catchAsync(async (req, res, next) => {
    const orders = await Order.find({ user: req.user.id });

    res.status(200).json({
        status: 'success',
        results: orders.length,
        data: {
            orders
        }
    })
})


export const getOrder = catchAsync(async (req, res, next) => {
    const order = await Order.findById(req.params.id)

    if (!order) {
        return next(new AppError('Order not found.', 404))
    }

    // Check whether the logged-in user owns this order
    const isOwner = order.user.toString() === req.user.id

    // Check whether the logged-in user is an admin
    const isAdmin = req.user.role === 'admin'

    if (!isOwner && !isAdmin) {
        return next(new AppError('You are not allowed to access this order.', 403))
    }

    await order.populate('items.product')

    res.status(200).json({
        status: 'success',
        data: {
            order
        }
    })
})


export const getAllOrders = catchAsync(async (req, res, next) => {
    const orders = await Order.find();

    res.status(200).json({
        status: 'success',
        results: orders.length,
        data: {
            orders
        }
    })
})



export const updateOrderStatus = catchAsync(async (req, res, next) => {
    const order = await Order.findById(req.params.id);

    if (!order) {
        return next(new AppError('Order not found.', 404));
    }

    const allowedStatuses = [
        'Pending',
        'Processing',
        'Shipped',
        'Delivered',
        'Cancelled'
    ]

    if (!allowedStatuses.includes(req.body.status)) {
        return next(new AppError('Invalid order status.', 400));
    }

    // Save the new order status
    order.status = req.body.status;

    await order.save();

    // Send status update email
    try {
        const user = await User.findById(order.user);

        if (user) {
            await sendEmail({
                to: user.email,
                subject: 'ShopCore - Order Status Update',
                text: `Hello ${user.name}, your order ${order._id} is now ${order.status}.`,
                html: `
                    <h1>Order Status Update</h1>
                    <p>Hello ${user.name},</p>
                    <p>Your order status has been updated.</p>
                    <h3>Order Details</h3>
                    <p>Order ID: ${order._id}</p>
                    <p>New Status: <strong>${order.status}</strong></p>
                    <p>Thank you for shopping with ShopCore!</p>
                `
            })
        }

    } catch (err) {
        console.error('Order status email failed:', err.message);
    }

    res.status(200).json({
        status: 'success',
        data: {
            order
        }
    });
});




export const cancelOrder = catchAsync(async (req, res, next) => {
    const session = await mongoose.startSession()

    let cancelledOrder;

    try {
        await session.withTransaction(async () => {
            const order = await Order.findById(req.params.id).session(session)

            if (!order) {
                throw new AppError('Order not found.', 404)
            }

            const isOwner = order.user.toString() === req.user.id
            const isAdmin = req.user.role === 'admin';

            if (!isOwner && !isAdmin) {
                throw new AppError('You are not allowed to cancel this order.', 403)
            }

            if (!['Pending', 'Processing'].includes(order.status)) {
                throw new AppError('This order cannot be cancelled.', 400)
            }

            for (const item of order.items) {
                const product = await Product.findByIdAndUpdate(
                    item.product,
                    { $inc: { quantity: item.quantity } },
                    { session, new: true }
                )

                if (!product) {
                    throw new AppError(
                        'A product in this order no longer exists.',
                        400
                    )
                }
            }

            order.status = 'Cancelled'

            await order.save({ session })

            // Keep the cancelled order for use after the transaction
            cancelledOrder = order;
        })

        // The transaction succeeded
        // Send cancellation email
        try {
            const user = await User.findById(cancelledOrder.user)

            if (user) {
                await sendEmail({
                    to: user.email,
                    subject: 'ShopCore - Order Cancelled',
                    text: `Hello ${user.name}, your order ${cancelledOrder._id} has been cancelled successfully.`,
                    html: `
                        <h1>Order Cancelled</h1>
                        <p>Hello ${user.name},</p>
                        <p>Your order has been successfully cancelled.</p>
                        <h3>Order Details</h3>
                        <p>Order ID: ${cancelledOrder._id}</p>
                        <p>Status: <strong>Cancelled</strong></p>
                        <p>Thank you for shopping with ShopCore!</p>
                    `
                })
            }

        } catch (err) {
            console.error('Order cancellation email failed:', err.message)
        }

        res.status(200).json({
            status: 'success',
            message: 'Order cancelled successfully.',
        });

    } finally {
        await session.endSession()
    }
})

