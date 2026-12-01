import { validationResult } from 'express-validator';
import { AppError } from './errorHandler.js';

export const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map((e) => ({ field: e.path, message: e.msg }));
    return next(new AppError(formatted[0].message, 400, formatted));
  }
  next();
};
