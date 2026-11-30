import jwt from 'jsonwebtoken'
import {promisify} from 'util'

import User from '../models/userModel.js'
import catchAsync from '../utils/catchAsync.js'
import AppError from '../utils/appError.js'

export const protect = catchAsync(async (req, res, next) => {

    // This checks if the token exists in the request header
    let token

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1]
    }

    if (!token) {
        return next(
            new AppError('You are not logged in. Please log in to get access.', 401)
        )
    }

    // Verify the token
    const decoded = await promisify(jwt.verify)(
        token,
        process.env.JWT_SECRET
    )
    

    // check if user still exists
    const currentUser = await User.findById(decoded.id)

    if (!currentUser) {
        return next(
            new AppError('The user belonging to this token no longer exists.', 401)
        )
    }

    // add user to request
    req.user = currentUser

    next()
})


export const restrictTo = (...roles) => {
    return (req, res, next) => {
  
      // Check whether the users role is allowed
      if (!roles.includes(req.user.role)) {
        return next(
          new AppError(
            'You do not have permission to perform this action.', 403)
        )
      }
  
      // this allow the request to continue
      next();
    };
  };
  