import Product from '../models/productModel.js'
import Category from '../models/categoryModel.js'
import catchAsync from '../utils/catchAsync.js'
import AppError from '../utils/appError.js'




export const createProduct = catchAsync(async (req, res, next) => {
    const category = await Category.findById(req.body.category);
  
    if (!category) {
      return next(new AppError('Category not found. Please provide a valid category ID.', 404))
    }
  
    const newProduct = await Product.create({
      name: req.body.name,
      description: req.body.description,
      price: req.body.price,
      category: req.body.category,
      quantity: req.body.quantity,
      images: req.body.images
    })
  
    res.status(201).json({
      status: 'success',
      data: {
        product: newProduct
      }
    })
})
  


export const getAllProduct = catchAsync(async (req, res, next) => {

  // APPLYING FILTERING METHOD HERE FOR FILTERING PRODUCTS BY CATEGORY
  const filter = {};

  if (req.query.category) {
      filter.category = req.query.category;
  }


  // APPLYING FILTERING METHOD HERE BY PRICE
  if (req.query.minPrice || req.query.maxPrice) {
      filter.price = {};

      if (req.query.minPrice) {
          filter.price.$gte = Number(req.query.minPrice);
      }

      if (req.query.maxPrice) {
          filter.price.$lte = Number(req.query.maxPrice);
      }
  }


  // APPLYING FILTERING METHOD BY PRODUCT NAME
  if (req.query.search) {
      filter.name = {
          $regex: req.query.search,
          $options: 'i'
      }
  }


  // PAGINATION
  const page = Number(req.query.page) || 1
  const limit = Number(req.query.limit) || 10

  if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 100
  ) {
      return next(new AppError(
          'Page must be a positive integer and limit must be between 1 and 100.',
          400
      ))
  }

  const skip = (page - 1) * limit


  // GET PRODUCTS AND COUNT TOTAL PRODUCTS
  const [product, totalProducts] = await Promise.all([
      Product.find(filter)
          .populate('category')
          .skip(skip)
          .limit(limit),

      Product.countDocuments(filter)
  ])


  // CALCULATE TOTAL PAGES
  const totalPages = Math.ceil(totalProducts / limit)


  res.status(200).json({
      status: 'success',
      results: product.length,

      pagination: {
          currentPage: page,
          limit: limit,
          totalProducts: totalProducts,
          totalPages: totalPages,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1
      },

      data: {
          product: product
      }
  })
})


export const getProduct = catchAsync(async (req, res, next) => {
    const product = await Product.findById(req.params.id).populate('category')
  
    if (!product) {
      return next(new AppError('Product not found with that ID.', 404))
    }
  
    res.status(200).json({
      status: 'success',
      data: {
        product
      }
    })
})
  

export const updateProduct = catchAsync(async (req, res, next) => {
    const allowedFields = [
      'name',
      'description',
      'price',
      'category',
      'quantity',
      'images'
    ]
  
    const filteredBody = {}
  
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        filteredBody[field] = req.body[field]
      }
    })
  
    if (filteredBody.category) {
      const category = await Category.findById(filteredBody.category)
  
      if (!category) {
        return next(new AppError('Category not found.', 404));
      }
    }
  
    const updatedProduct = await Product.findByIdAndUpdate(
      req.params.id,
      filteredBody,
      {
        new: true,
        runValidators: true
      }
    ).populate('category')
  
    if (!updatedProduct) {
      return next(new AppError('Product not found with that ID.', 404))
    }
  
    res.status(200).json({
      status: 'success',
      data: {
        product: updatedProduct
      }
    })
})
  

export const deleteProduct = catchAsync(async (req, res, next) => {
    const product = await Product.findByIdAndDelete(req.params.id)
  
    if (!product) {
      return next(new AppError("ain't no product found with that ID", 404))
    }
  
    res.status(204).json({
      status: 'success',
      data: null
    })
  })
  
