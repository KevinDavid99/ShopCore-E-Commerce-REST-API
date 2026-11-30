import User from "../models/userModel.js"
import AppError from "../utils/appError.js"
import catchAsync from "../utils/catchAsync.js"
import bcrypt from "bcryptjs"
import jwt from 'jsonwebtoken'



export const getUser = catchAsync(async (req, res, next) => {
  res.status(200).json({
    status: 'success',
    data: {
      user: req.user
    }
  })
})


export const updateUser = catchAsync(async (req, res, next) => {
  // this prevent users from updating their password here
  if (req.body.password || req.body.passwordConfirm) {
    return next(new AppError('cant change password bro', 400)
    )
  }

  // this allows only name and email to be updated
  const filteredBody = {}

  if (req.body.name !== undefined) {
    filteredBody.name = req.body.name
  }

  if (req.body.email !== undefined) {
    filteredBody.email = req.body.email
  }

  // then update the authenticated user
  const updatedUser = await User.findByIdAndUpdate(
    req.user.id,
    filteredBody,
    {
      new: true,
      runValidators: true
    }
  )

  res.status(200).json({
    status: 'success',
    data: {
      user: updatedUser
    }
  })
})




export const changePassword = catchAsync(async (req, res, next) => {
  // this gets the current user and passwords
  const { currentPassword, newPassword, passwordConfirm } = req.body;

  // checks if all password fields were provided
  if (!currentPassword || !newPassword || !passwordConfirm) {
    return next(
      new AppError('Please provide your current password, new password and confirmation.', 400)
    )
  }

  // this gets the user and their stored password
  const user = await User.findById(req.user._id).select('+password');

  // check whether the current password is correct
  const isCorrect = await bcrypt.compare(currentPassword, user.password);

  if (!isCorrect) {
    return next(
      new AppError('Your current password is incorrect.', 401)
    )
  }

  // check whether the new passwords match
  if (newPassword !== passwordConfirm) {
    return next(
      new AppError('New password and confirmation do not match.', 400)
    );
  }

  // assign the new password
  user.password = newPassword;
  user.passwordConfirm = passwordConfirm;

  // aave the user 
  await user.save();

  // geenerate a new JWT
  const token = jwt.sign(
    { id: user._id },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN }
  )

  res.status(200).json({
    status: 'success',
    token
  })
})
