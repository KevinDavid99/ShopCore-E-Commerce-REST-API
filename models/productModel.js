
import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Provide a product name'],
    trim: true
  },

  description: {
    type: String,
    required: [true, 'Provide a product description'],
    trim: true
  },

  price: {
    type: Number,
    required: [true, 'Provide a product price'],
    min: [0.01, 'Price must be greater than zero']
  },

  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: [true, 'A product must belong to a category']
  },

  quantity: {
    type: Number,
    required: [true, 'Please provide product quantity'],
    min: [0, 'Quantity cannot be negative'],
    default: 0
  },
  
  images: {
    type: [String],
    default: []
  },
  
  ratingsAverage: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },
})

const Product = mongoose.model('Product', productSchema)

export default Product
