import { type Request, type Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { PrismaClient } from "@prisma/client";
import { asyncHandler } from "@/middleware/errorHandler";
import { ENV } from "@/utils/env";

const prisma = new PrismaClient();

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const register = asyncHandler(async (req: Request, res: Response) => {
	const { name, email, password, phone, cnpj } = req.body;

	// Check if user already exists
	const existingUser = await prisma.user.findUnique({
		where: { email },
	});

	if (existingUser) {
		return res.status(400).json({
			success: false,
			error: "User already exists with this email",
		});
	}

	// Hash password
	const saltRounds = 12;
	const passwordHash = await bcrypt.hash(password, saltRounds);

	// Create user
	const user = await prisma.user.create({
		data: {
			name,
			email,
			passwordHash,
			phone,
			cnpj,
		},
		select: {
			id: true,
			email: true,
			name: true,
			phone: true,
			cnpj: true,
			subscriptionStatus: true,
			createdAt: true,
		},
	});

	// Create user preferences
	await prisma.userPreferences.create({
		data: {
			userId: user.id,
		},
	});

	// Generate tokens
	const token = generateToken(user.id);
	const refreshToken = generateRefreshToken(user.id);

	res.status(201).json({
		success: true,
		data: {
			user,
			token,
			refreshToken,
		},
	});
});

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const login = asyncHandler(async (req: Request, res: Response) => {
	const { email, password } = req.body;

	// Check if user exists
	const user = await prisma.user.findUnique({
		where: { email },
	});

	if (!user) {
		return res.status(401).json({
			success: false,
			error: "Invalid credentials",
		});
	}

	// Check if password matches
	const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

	if (!isPasswordValid) {
		return res.status(401).json({
			success: false,
			error: "Invalid credentials",
		});
	}

	// Generate tokens
	const token = generateToken(user.id);
	const refreshToken = generateRefreshToken(user.id);

	// Return user without password
	const userResponse = {
		id: user.id,
		email: user.email,
		name: user.name,
		phone: user.phone,
		cnpj: user.cnpj,
		subscriptionStatus: user.subscriptionStatus,
		createdAt: user.createdAt,
	};

	res.json({
		success: true,
		data: {
			user: userResponse,
			token,
			refreshToken,
		},
	});
});

// @desc    Refresh access token
// @route   POST /api/auth/refresh
// @access  Public
export const refreshToken = asyncHandler(
	async (req: Request, res: Response) => {
		const { refreshToken } = req.body;

		if (!refreshToken) {
			return res.status(401).json({
				success: false,
				error: "Refresh token is required",
			});
		}

		try {
			const decoded = jwt.verify(refreshToken, ENV.JWT_REFRESH_SECRET) as any;

			const user = await prisma.user.findUnique({
				where: { id: decoded.id },
				select: {
					id: true,
					email: true,
					name: true,
					phone: true,
					cnpj: true,
					subscriptionStatus: true,
					createdAt: true,
				},
			});

			if (!user) {
				return res.status(401).json({
					success: false,
					error: "Invalid refresh token",
				});
			}

			const newToken = generateToken(user.id);

			res.json({
				success: true,
				data: {
					token: newToken,
				},
			});
		} catch (error) {
			return res.status(401).json({
				success: false,
				error: "Invalid refresh token",
			});
		}
	},
);

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
export const logout = asyncHandler(async (req: Request, res: Response) => {
	// In a real implementation, you might want to blacklist the token
	// For now, we'll just return a success response
	res.json({
		success: true,
		message: "Logged out successfully",
	});
});

// @desc    Forgot password
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = asyncHandler(
	async (req: Request, res: Response) => {
		const { email } = req.body;

		const user = await prisma.user.findUnique({
			where: { email },
		});

		if (!user) {
			return res.status(404).json({
				success: false,
				error: "User not found",
			});
		}

		// TODO: Implement email sending logic
		// For now, we'll just return a success message
		res.json({
			success: true,
			message: "Password reset email sent",
		});
	},
);

// @desc    Reset password
// @route   POST /api/auth/reset-password
// @access  Public
export const resetPassword = asyncHandler(
	async (req: Request, res: Response) => {
		const { token, password } = req.body;

		try {
			const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;

			const user = await prisma.user.findUnique({
				where: { id: decoded.id },
			});

			if (!user) {
				return res.status(400).json({
					success: false,
					error: "Invalid or expired reset token",
				});
			}

			// Hash new password
			const saltRounds = 12;
			const passwordHash = await bcrypt.hash(password, saltRounds);

			// Update password
			await prisma.user.update({
				where: { id: user.id },
				data: { passwordHash },
			});

			res.json({
				success: true,
				message: "Password reset successful",
			});
		} catch (error) {
			return res.status(400).json({
				success: false,
				error: "Invalid or expired reset token",
			});
		}
	},
);

// Helper functions
const generateToken = (userId: string): string => {
	return jwt.sign({ id: userId }, ENV.JWT_REFRESH_SECRET!, {
		expiresIn: process.env.JWT_EXPIRES_IN || "7d",
	});
};

const generateRefreshToken = (userId: string): string => {
	return jwt.sign({ id: userId }, ENV.JWT_REFRESH_SECRET, {
		expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "30d",
	});
};

export const authController = {
	register,
	login,
	refreshToken,
	logout,
	forgotPassword,
	resetPassword,
};
