import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import User from "../models/userModel.js";
import catchAsync from "../utils/catchAsync.js";
import AppError from "../utils/appError.js";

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
