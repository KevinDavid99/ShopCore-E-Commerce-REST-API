import Category from '../models/categoryModel.js'
import catchAsync from '../utils/catchAsync.js'
import AppError from '../utils/appError.js'


export const createCategory = catchAsync(async (req, res, next) => {
    const newCategory = await Category.create({
      name: req.body.name,
      description: req.body.description
    });
  
    res.status(201).json({
      status: 'success',
      data: {
        category: newCategory
      }
    })
  })




  

  export const getAllCategory = catchAsync(async (req, res, next) => {
    const categories = await Category.find()

    res.status(200).json({
        status: 'success',
        results: categories.length,
        data: {
            categories
        }
    })
})


export const getCategory = catchAsync(async (req, res, next) => {
    const category = await Category.findById(req.params.id)

    if (!category) {
        return next(new AppError("No category found with that ID", 404));
    }

    res.status(200).json({
        status: 'success',
        data: {
            category
        }
    })
})


export const updateCategory = catchAsync(async (req, res, next) => {
    const filteredBody = {};
  
    if (req.body.name !== undefined) {
      filteredBody.name = req.body.name;
    }
  
    if (req.body.description !== undefined) {
      filteredBody.description = req.body.description;
    }
  
    const updatedCategory = await Category.findByIdAndUpdate(
      req.params.id,
      filteredBody,
      {
        new: true,
        runValidators: true
      }
    );
  
    if (!updatedCategory) {
      return next(new AppError('aint no category found with that ID', 404));
    }
  
    res.status(200).json({
      status: 'success',
      data: {
        category: updatedCategory
      }
    })
})
  



export const deleteCategory = catchAsync(async (req, res, next) => {
    const category = await Category.findByIdAndDelete(req.params.id)
  
    if (!category) {
      return next(new AppError("ain't no category found with that ID", 404))
    }
  
    res.status(204).json({
      status: 'success',
      data: null
    })
  })
  