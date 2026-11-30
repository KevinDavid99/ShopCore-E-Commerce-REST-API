import mongoose from "mongoose";

const categorySchema =
  new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Name of category'],
        unique: true,
        trim: true
    },
    description: {
        type: String,
        trim: true
      }
})
const Category = mongoose.model('Category', categorySchema);
export default Category