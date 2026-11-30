import Cart from '../models/cartModel.js'
import Product from '../models/productModel.js'
import catchAsync from '../utils/catchAsync.js'
import AppError from '../utils/appError.js'



export const addToCart = catchAsync(async (req, res, next) => {
    const { product, quantity } = req.body


    if (!Number.isInteger(quantity) || quantity < 1) {
        return next(new AppError('Quantity must be a positive integer.', 400))
    }

    //check whether the product the customer wants to add actually exists in our database
    const productExists = await Product.findById(product)
    if (!productExists) {
        return next(new AppError('Product not found.', 404))
    }
    //make sure the customer aint trying to add more products than we have in stock
    if (quantity > productExists.quantity) {
        return next(new AppError('Not enough stock available.', 400))
    }

    let cart = await Cart.findOne({ user: req.user.id })

    if (!cart) {
        cart = await Cart.create({
            user: req.user.id,
            items: []
        })
    }

    //checking whether the product is already in the cart
    const existingItem = cart.items.find(
        item => item.product.toString() === product
    )
    if (existingItem) {
        if (existingItem.quantity + quantity > productExists.quantity) {
            return next(new AppError('Not enough stock available.', 400))
        }
    
        existingItem.quantity += quantity;
    } else {
        cart.items.push({ product, quantity })
    }
    await cart.save()
    await cart.populate('items.product')

    res.status(200).json({
        status: 'success',
        data: {
            cart
        }
    })
})

export const getCart = catchAsync(async(req, res, next)=>{
    const cart = await Cart.findOne({user: req.user.id})

    if (!cart){
        return res.status(200).json({
            status: 'success',
            data:{
                cart:{
                    items:[],
                    total: 0
                }
            }
        })
    }
    await cart.populate('items.product')
    const total = cart.items.reduce((sum, item) => {
        return sum + (item.quantity * item.product.price)
    }, 0)
    res.status(200).json({
        status: 'success',
        data: {
            cart,
            total
        }
    })
})



export const updateCartItem = catchAsync(async (req, res, next) => {
    const { quantity } = req.body
    const { productId } = req.params

    // validate quantity
    if (!Number.isInteger(quantity) || quantity < 1) {
        return next(new AppError('Quantity must be a positive integer.', 400))
    }

    // find the product
    const productExists = await Product.findById(productId)

    if (!productExists) {
        return next(new AppError('Product not found.', 404))
    }

    // check stock availability
    if (quantity > productExists.quantity) {
        return next(new AppError('Not enough stock available.', 400))
    }

    // find the customer's cart
    const cart = await Cart.findOne({ user: req.user.id })

    if (!cart) {
        return next(new AppError('Cart not found.', 404))
    }

    // find the product inside the cart
    const cartItem = cart.items.find(
        item => item.product.toString() === productId
    )

    if (!cartItem) {
        return next(new AppError('Product not found in your cart.', 404))
    }

    // update the quantity
    cartItem.quantity = quantity

    // Save the updated cart
    await cart.save()

    await cart.populate('items.product')

    // Calculate cart total
    const total = cart.items.reduce((sum, item) => {
        return sum + (item.quantity * item.product.price);
    }, 0)

    res.status(200).json({
        status: 'success',
        data: {
            cart,
            total
        }
    })
})


export const clearCart = catchAsync(async (req, res, next) => {
    const cart = await Cart.findOne({ user: req.user.id })

    if (!cart) {
        return next(new AppError('Cart not found.', 404))
    }

    cart.items = []

    await cart.save();

    res.status(200).json({
        status: 'success',
        data: {
            cart,
            total: 0
        }
    })
})


export const removeCartItem = catchAsync(async (req, res, next) => {
    const { productId } = req.params

    // this finds the authenticated user's cart
    const cart = await Cart.findOne({ user: req.user.id })

    if (!cart) {
        return next(new AppError('Cart not found.', 404))
    }

    // this checks if the product exists in the cart
    const cartItem = cart.items.find(
        item => item.product.toString() === productId
    );

    if (!cartItem) {
        return next(new AppError('Product not found in your cart.', 404))
    }

    // this removes the product from the cart
    cart.items.pull({ product: productId })

    await cart.save();

    // Populate product details
    await cart.populate('items.product')

    // then we recalculate the cart total
    const total = cart.items.reduce((sum, item) => {
        return sum + (item.quantity * item.product.price)
    }, 0);

    res.status(200).json({
        status: 'success',
        data: {
            cart,
            total
        }
    })
})
  