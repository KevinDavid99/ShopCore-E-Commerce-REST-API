import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import User from "../models/userModel.js"
import catchAsync from "../utils/catchAsync.js"
import AppError from "../utils/appError.js"
import sendEmail from '../utils/email.js'
import crypto from 'crypto'


export const signup = catchAsync(async (req, res, next) => {
  const newUser = await User.create({
    name: req.body.name,
    email: req.body.email,
    password: req.body.password,
    passwordConfirm: req.body.passwordConfirm,
  });

  const token = jwt.sign(
    {
      id: newUser._id,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN,
    }
  )

  try {
    await sendEmail({
      to: newUser.email,
      subject: 'Welcome to ShopCore!',
      text: `Hi ${newUser.name}, welcome to ShopCore! Your account has been successfully created.`,
      html: `
        <h1>Welcome to ShopCore, ${newUser.name}!</h1>
        <p>Your account has been successfully created.</p>
        <p>We're glad to have you with us.</p>
      `
    })
  } catch (err) {
    console.error('Welcome email failed:', err.message)
  }


  res.status(201).json({
    status: 'success',
    token,
    data: {
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role
      }
    },
  })
})


// LOGIN


export const login = catchAsync(async (req, res, next) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return next(
            new AppError('Please provide email and password', 400)
        );
    }

    const user = await User.findOne({ email }).select('+password');

    if (!user) {
        return next(
            new AppError('Incorrect email or password', 401)
        );
    }

    const correct = await bcrypt.compare(password, user.password);

    if (!correct) {
        return next(
            new AppError('Incorrect email or password', 401)
        );
    }

    const token = jwt.sign(
        {
            id: user._id,
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN,
        }
    );

    res.status(200).json({
        status: 'success',
        token
    })
})




export const forgotPassword = catchAsync(async (req, res, next) => {

  // find the user using the email provided
  const user = await User.findOne({ email: req.body.email });

  if (!user) {
      return next(new AppError('There is no user with that email address.', 404));
  }

  // Generate a random reset token
  const resetToken = crypto.randomBytes(32).toString('hex');

  // Hash the token before storing it
  user.resetPasswordToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');

  // we set token expiry to 10 minutes
  user.resetPasswordExpires = Date.now() + 10 * 60 * 1000;

  // then save the token and expiry date
  await user.save({ validateBeforeSave: false });

  // then create the password reset URL
  const resetURL = `http://localhost:3000/resetPassword/${resetToken}`;

  // Send the reset email
  try {
      await sendEmail({
          to: user.email,
          subject: 'ShopCore - Password Reset',
          text: `To reset your password, visit: ${resetURL}. This link expires in 10 minutes.`,
          html: `
              <h1>Password Reset Request</h1>
              <p>Hello ${user.name},</p>
              <p>We received a request to reset your password.</p>
              <p>Click the link below to reset your password:</p>
              <a href="${resetURL}">Reset My Password</a>
              <p>This link expires in 10 minutes.</p>
              <p>If you did not request this, please ignore this email.</p>
          `
      });

  } catch (err) {
      // Remove the reset token if sending the email fails
      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;

      await user.save({ validateBeforeSave: false });

      return next(new AppError('There was an error sending the email. Try again later.', 500));
  }

  res.status(200).json({
      status: 'success',
      message: 'Password reset link sent to your email.'
  })
})




export const resetPassword = catchAsync(async (req, res, next) => {

  //  Hash the token received from the URL
  const hashedToken = crypto
      .createHash('sha256')
      .update(req.params.token)
      .digest('hex');

  // this find the user with a matching token that hasn't expired
  const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: Date.now() }
  }).select('+resetPasswordToken +resetPasswordExpires')

  // this check whether the token is valid
  if (!user) {
      return next(new AppError('Token is invalid or has expired.', 400))
  }

  // Update the user's password
  user.password = req.body.password
  user.passwordConfirm = req.body.passwordConfirm

  // Clear the reset token so it cannot be reused
  user.resetPasswordToken = undefined
  user.resetPasswordExpires = undefined

  // Save the user
  // the pre-save middleware will hash the new password
  await user.save()

  // generate a new JWT
  const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
  )

  res.status(200).json({
      status: 'success',
      token,
      message: 'Password reset successful.'
  })
})
