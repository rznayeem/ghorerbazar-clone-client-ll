import { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import AppError from '../errors/AppError.js';
import config from '../config/index.js';

const globalErrorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let statusCode = 500;
  let message = 'Something went wrong';
  let errorSources: { path: string | number; message: string }[] = [];

  if (err instanceof ZodError) {
    statusCode = 400;
    message = 'Validation error';
    errorSources = err.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));
  } else if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errorSources = [{ path: '', message: err.message }];
  } else if (err?.name === 'ValidationError') {
    statusCode = 400;
    message = 'Database validation error';
    errorSources = Object.values(err.errors || {}).map((val: any) => ({
      path: val?.path || '',
      message: val?.message || 'Invalid value',
    }));
  } else if (err?.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier: ${err.value}`;
    errorSources = [{ path: err.path || '', message: err.message }];
  } else if (err?.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    message = `Duplicate value for ${field}`;
    errorSources = [{ path: field, message }];
  } else if (err instanceof Error) {
    message = err.message;
    errorSources = [{ path: '', message: err.message }];
  }

  res.status(statusCode).json({
    success: false,
    message,
    errorSources,
    stack: config.NODE_ENV === 'development' ? err?.stack : undefined,
  });
};

export default globalErrorHandler;
