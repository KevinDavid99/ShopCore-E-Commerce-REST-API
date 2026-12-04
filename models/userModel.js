import mongoose from 'mongoose'
import validator from 'validator'
import bcrypt from 'bcryptjs'

const userSchema =
  new mongoose.Schema({
    name: {
      type: String,
      required: [true, 'Please tell us your name'],
    },

    email: {
      type: String,
      required: [true, 'Please provide your email'],
      unique: true,
      lowercase: true,
      validate: [validator.isEmail, 'Please provide a valid email'],
    },

    password: {
      type: String,
      required: [ true, 'Please provide a password'],
      minlength: [8, 'A password must have at least 8 characters'],
      select : false
    },

    passwordConfirm: {
      type: String,
      required: [true, 'Please confirm your password'],
      
    },

    resetPasswordToken: {
      type: String,
      select: false
    },
    
    resetPasswordExpires: {
      type: Date,
      select: false
    },

    role: {
    type: String,
    enum: ["customer", "admin"],
    default: "customer",
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },

  });


// this part is to hash the password before saving the User document.
userSchema.pre('save', async function () {

  // Only hash the password if it was created or modified.
  if (!this.isModified('password')) {
    return
  }

  if (this.password !== this.passwordConfirm){
    throw new Error("Passwords do not match")
  }

  // Replace the plain password with its bcrypt hash.
  this.password = await bcrypt.hash(this.password, 12);
  this.passwordConfirm = undefined;

});

const User = mongoose.model('User', userSchema);

export default User;