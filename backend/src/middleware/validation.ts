import type { NextFunction, Request, Response } from "express";
import { ZodError, type ZodSchema } from "zod";

export const validateRequest = (schema: ZodSchema) => {
	return (req: Request, res: Response, next: NextFunction) => {
		try {
			schema.parse(req.body);
			next();
		} catch (error) {
			if (error instanceof ZodError) {
				const errorMessage = error.issues.map((err) => err.message).join(", ");
				return res.status(400).json({
					success: false,
					error: "Validation Error",
					details: errorMessage,
				});
			}

			return res.status(400).json({
				success: false,
				error: "Validation Error",
				details: "An unexpected error occurred during validation",
			});
		}
	};
};
