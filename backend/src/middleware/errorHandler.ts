import type { Request, Response, NextFunction } from 'express';
import type { MongooseValidationError } from '@/types/prisma.types';

export interface AppError extends Error {
  statusCode?: number;
  isOperational?: boolean;
}

interface MongoError extends Error {
  code?: number;
}

export const errorHandler = (
	err: AppError,
	req: Request,
	res: Response,
	next: NextFunction,
) => {
	let error = { ...err };
	error.message = err.message;

	// Log error
	console.error(err);

	// Mongoose bad ObjectId
	if (err.name === "CastError") {
		const message = "Resource not found";
		error = { name: "CastError", message, statusCode: 404 };
	}

	// Mongoose duplicate key
	if (err.name === "MongoError" && (err as MongoError).code === 11000) {
		const message = "Duplicate field value entered";
		error = { name: "MongoError", message, statusCode: 400 };
	}

	// Mongoose validation error
	if (err.name === "ValidationError") {
		const validationErr = err as MongooseValidationError;
		const message = Object.values(validationErr.errors)
			.map((val) => val.message)
			.join(", ");
		error = { name: "ValidationError", message, statusCode: 400 };
	}

	// JWT error
	if (err.name === "JsonWebTokenError") {
		const message = "Invalid token";
		error = { name: "JsonWebTokenError", message, statusCode: 401 };
	}

	// JWT expired error
	if (err.name === "TokenExpiredError") {
		const message = "Token expired";
		error = { name: "TokenExpiredError", message, statusCode: 401 };
	}

	res.status(error.statusCode || 500).json({
		success: false,
		error: error.message || "Server Error",
		...(process.env.NODE_ENV === "development" && { stack: err.stack }),
	});
};

export const asyncHandler =
	(fn: Function) => (req: Request, res: Response, next: NextFunction) =>
		Promise.resolve(fn(req, res, next)).catch(next);
