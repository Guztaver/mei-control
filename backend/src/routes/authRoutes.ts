import { Router } from "express";
import { authController } from "@/controllers/authController";
import { validateRequest } from "@/middleware/validation";
import {
	forgotPasswordSchema,
	loginSchema,
	registerSchema,
	resetPasswordSchema,
} from "@/utils/validation";

const router: ReturnType<typeof Router> = Router();

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post(
	"/register",
	validateRequest(registerSchema),
	authController.register,
);

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post("/login", validateRequest(loginSchema), authController.login);

// @route   POST /api/auth/refresh
// @desc    Refresh access token
// @access  Public
router.post("/refresh", authController.refreshToken);

// @route   POST /api/auth/logout
// @desc    Logout user
// @access  Private
router.post("/logout", authController.logout);

// @route   POST /api/auth/forgot-password
// @desc    Forgot password
// @access  Public
router.post(
	"/forgot-password",
	validateRequest(forgotPasswordSchema),
	authController.forgotPassword,
);

// @route   POST /api/auth/reset-password
// @desc    Reset password
// @access  Public
router.post(
	"/reset-password",
	validateRequest(resetPasswordSchema),
	authController.resetPassword,
);

export { router as authRoutes };
