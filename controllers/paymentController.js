import Order from '../models/orderModel.js'
import User from '../models/userModel.js'
import catchAsync from '../utils/catchAsync.js'
import AppError from '../utils/appError.js'
import crypto from 'crypto'
import sendEmail from '../utils/email.js'

export const initializePayment = catchAsync(async (req, res, next) => {

    // find the order
    const order = await Order.findById(req.params.orderId)

    if (!order) {
        return next(new AppError('Order not found.', 404))
    }

    // Check order ownership
    if (order.user.toString() !== req.user.id) {
        return next(new AppError('You are not allowed to pay for this order.', 403))
    }

    // check payment status
    if (order.paymentStatus !== 'Pending') {
        return next(new AppError('This order cannot be paid for.', 400))
    }

    // Find the customer
    const user = await User.findById(req.user.id)

    // Generate a unique payment reference
    const reference = `shopcore-${crypto.randomBytes(16).toString('hex')}`;

    // Calculate amount in kobo
    const amount = Math.round(order.total * 100)

    // Send payment request to Paystack
    const response = await fetch(
        'https://api.paystack.co/transaction/initialize',
        {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email: user.email,
                amount,
                reference,
                currency: 'NGN',
                metadata: {
                    orderId: order._id.toString()
                }
            })
        }
    )

    const result = await response.json()

    // Check Paystack's response
    if (!response.ok || !result.status) {
        return next(new AppError('Unable to initialize payment.', 502))
    }

    // Save the payment reference
    order.paymentReference = result.data.reference

    await order.save()

    // Return the payment URL
    res.status(200).json({
        status: 'success',
        data: {
            authorizationUrl: result.data.authorization_url,
            reference: result.data.reference
        }
    })
})





export const verifyPayment = catchAsync(async (req, res, next) => {

    // get the payment reference from the URL
    const { reference } = req.params;

    // Find the order that is associated with this reference
    const order = await Order.findOne({
        paymentReference: reference
    });

    if (!order) {
        return next(new AppError('Order not found for this payment.', 404));
    }

    // prevent processing an already-paid order again
    if (order.paymentStatus === 'Paid') {
        return res.status(200).json({
            status: 'success',
            message: 'This order has already been paid.',
            data: { order }
        });
    }

    // ask Paystack to verify the transaction
    const response = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
        {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`
            }
        }
    );

    const result = await response.json();

    // Check Paystack's API response
    if (!response.ok || !result.status) {
        return next(new AppError('Unable to verify payment.', 502));
    }

    const payment = result.data;

    // Confirm the transaction details
    if (
        payment.status !== 'success' ||
        payment.reference !== order.paymentReference ||
        payment.amount !== Math.round(order.total * 100) ||
        payment.currency !== 'NGN'
    ) {
        return next(new AppError(
            'Payment verification failed. Payment details do not match.',
            400
        ));
    }

    // Update the order's payment status
    order.paymentStatus = 'Paid';
    order.paidAt = payment.paid_at
        ? new Date(payment.paid_at)
        : new Date();

    await order.save();

    // send payment confirmation email
    try {
        const user = await User.findById(order.user);

        if (user) {
            await sendEmail({
                to: user.email,
                subject: 'ShopCore - Payment Successful',
                text: `Your payment for order ${order._id} was successful. Total: ₦${order.total.toLocaleString()}.`,
                html: `
                    <h1>Payment Successful!</h1>
                    <p>Hello ${user.name},</p>
                    <p>We have successfully received your payment.</p>
                    <p>Order ID: ${order._id}</p>
                    <p>Amount Paid: ₦${order.total.toLocaleString()}</p>
                    <p>Thank you for shopping with ShopCore!</p>
                `
            })
        }

    } catch (err) {
        console.error('Payment confirmation email failed:', err.message);
    }

    // 9. Return the updated order
    res.status(200).json({
        status: 'success',
        message: 'Payment verified successfully.',
        data: {
            order
        }
    })
})
