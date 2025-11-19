import { PrismaClient } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { JwtPayload } from "@/types/prisma.types";

const prisma = new PrismaClient();

export interface AuthRequest extends Request {
	user?: {
		id: string;
		email: string;
		name: string;
		subscriptionStatus: string;
	};
}

export const authenticate = async (
	req: AuthRequest,
	res: Response,
	next: NextFunction,
) => {
	try {
		let token: string | undefined;

		if (req.headers.authorization?.startsWith("Bearer")) {
			token = req.headers.authorization.split(" ")[1];
		}

		if (!token) {
			return res.status(401).json({
				success: false,
				error: "Access denied. No token provided.",
			});
		}

		try {
			const decoded = jwt.verify(
				token,
				process.env.JWT_SECRET || "",
			) as JwtPayload;

			const user = await prisma.user.findUnique({
				where: { id: decoded.id },
				select: {
					id: true,
					email: true,
					name: true,
					subscriptionStatus: true,
				},
			});

			if (!user) {
				return res.status(401).json({
					success: false,
					error: "Invalid token. User not found.",
				});
			}

			req.user = user;
			next();
		} catch (_jwtError) {
			return res.status(401).json({
				success: false,
				error: "Invalid token.",
			});
		}
	} catch (error) {
		next(error);
	}
};

export const authorize = (...roles: string[]) => {
	return (req: AuthRequest, res: Response, next: NextFunction) => {
		if (!req.user) {
			return res.status(401).json({
				success: false,
				error: "Access denied. User not authenticated.",
			});
		}

		if (roles.length && !roles.includes(req.user.subscriptionStatus)) {
			return res.status(403).json({
				success: false,
				error: "Access denied. Insufficient permissions.",
			});
		}

		next();
	};
};
