import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import type { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { asyncHandler } from "@/middleware/errorHandler";
import { ENV } from "@/utils/env";

const prisma = new PrismaClient();

// @desc    Register a new user (FAKE - accepts any data)
// @route   POST /api/auth/register
// @access  Public
export const register = asyncHandler(async (req: Request, res: Response) => {
	const { name, email, password, phone, cnpj } = req.body;

	// FAKE REGISTRATION - Accept any data without database validation
	const mockUser = {
		id: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
		email: email.toLowerCase(),
		name: name || email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()).trim() || 'Usuário',
		phone: phone || '',
		cnpj: cnpj || '',
		subscriptionStatus: 'trial',
		createdAt: new Date(),
	};

	// Generate fake tokens
	const token = generateFakeToken(mockUser.id);
	const refreshToken = generateFakeToken(mockUser.id);

	res.status(201).json({
		success: true,
		data: {
			user: mockUser,
			token,
			refreshToken,
		},
	});
});

// @desc    Login user (FAKE - accepts any credentials)
// @route   POST /api/auth/login
// @access  Public
export const login = asyncHandler(async (req: Request, res: Response) => {
	const { email, password } = req.body;

	// FAKE AUTHENTICATION - Accept any email/password combination
	// Generate a mock user based on the email
	const mockUser = {
		id: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
		email: email.toLowerCase(),
		name: email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()).trim() || 'Usuário',
		phone: '',
		cnpj: '',
		subscriptionStatus: 'trial',
		createdAt: new Date(),
	};

	// Generate fake tokens
	const token = generateFakeToken(mockUser.id);
	const refreshToken = generateFakeToken(mockUser.id);

	res.json({
		success: true,
		data: {
			user: mockUser,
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
		} catch (_error) {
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
export const logout = asyncHandler(async (_req: Request, res: Response) => {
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
		} catch (_error) {
			return res.status(400).json({
				success: false,
				error: "Invalid or expired reset token",
			});
		}
	},
);

// Helper functions
const generateToken = (userId: string): string => {
	return jwt.sign({ id: userId }, ENV.JWT_SECRET, {
		expiresIn: process.env.JWT_EXPIRES_IN || "7d",
	} as jwt.SignOptions);
};

const generateRefreshToken = (userId: string): string => {
	return jwt.sign({ id: userId }, ENV.JWT_REFRESH_SECRET, {
		expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "30d",
	} as jwt.SignOptions);
};

// Generate fake token for local auth
const generateFakeToken = (userId: string): string => {
	const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64');
	const payload = Buffer.from(JSON.stringify({
		id: userId,
		iat: Math.floor(Date.now() / 1000),
		exp: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60), // 7 days
	})).toString('base64');
	const signature = Buffer.from('fake_signature').toString('base64');
	return `${header}.${payload}.${signature}`;
};

export const authController = {
	register,
	login,
	refreshToken,
	logout,
	forgotPassword,
	resetPassword,
};
