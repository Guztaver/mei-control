import type { Response } from "express";
import { PrismaClient } from "@prisma/client";
import { asyncHandler } from "@/middleware/errorHandler";
import type { AuthRequest } from "@/middleware/auth";
import {
	buildInvoiceWhereClause,
	InvoiceQueryParamsSchema,
} from "@/types/prisma.types";

const prisma = new PrismaClient();

// @desc    Get all invoices for a user
// @route   GET /api/invoices
// @access  Private
export const getInvoices = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const userId = req.user!.id;

		// Validate and parse query parameters
		const queryParams = InvoiceQueryParamsSchema.parse(req.query);

		// Build type-safe where clause
		const where = buildInvoiceWhereClause(userId, queryParams);

		const invoices = await prisma.invoice.findMany({
			where,
			orderBy: { issueDate: "desc" },
		});

		res.json({
			success: true,
			data: invoices,
		});
	},
);

// @desc    Get single invoice
// @route   GET /api/invoices/:id
// @access  Private
export const getInvoice = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const { id } = req.params;
		const userId = req.user!.id;

		const invoice = await prisma.invoice.findFirst({
			where: { id, userId },
			include: {
				transactions: true,
			},
		});

		if (!invoice) {
			return res.status(404).json({
				success: false,
				error: "Invoice not found",
			});
		}

		res.json({
			success: true,
			data: invoice,
		});
	},
);

// @desc    Create new invoice
// @route   POST /api/invoices
// @access  Private
export const createInvoice = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const userId = req.user!.id;
		const invoiceData = req.body;

		const invoice = await prisma.invoice.create({
			data: {
				...invoiceData,
				userId,
				issueDate: new Date(invoiceData.issueDate),
				amount: parseFloat(invoiceData.amount),
				...(invoiceData.dueDate && { dueDate: new Date(invoiceData.dueDate) }),
			},
		});

		res.status(201).json({
			success: true,
			data: invoice,
		});
	},
);

// @desc    Update invoice
// @route   PUT /api/invoices/:id
// @access  Private
export const updateInvoice = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const { id } = req.params;
		const userId = req.user!.id;
		const updateData = req.body;

		// Check if invoice exists and belongs to user
		const existingInvoice = await prisma.invoice.findFirst({
			where: { id, userId },
		});

		if (!existingInvoice) {
			return res.status(404).json({
				success: false,
				error: "Invoice not found",
			});
		}

		const invoice = await prisma.invoice.update({
			where: { id },
			data: {
				...updateData,
				...(updateData.issueDate && {
					issueDate: new Date(updateData.issueDate),
				}),
				...(updateData.dueDate && { dueDate: new Date(updateData.dueDate) }),
				...(updateData.amount && { amount: parseFloat(updateData.amount) }),
			},
		});

		res.json({
			success: true,
			data: invoice,
		});
	},
);

// @desc    Delete invoice
// @route   DELETE /api/invoices/:id
// @access  Private
export const deleteInvoice = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const { id } = req.params;
		const userId = req.user!.id;

		// Check if invoice exists and belongs to user
		const existingInvoice = await prisma.invoice.findFirst({
			where: { id, userId },
		});

		if (!existingInvoice) {
			return res.status(404).json({
				success: false,
				error: "Invoice not found",
			});
		}

		await prisma.invoice.delete({
			where: { id },
		});

		res.json({
			success: true,
			message: "Invoice deleted successfully",
		});
	},
);

// @desc    Get tax calculations
// @route   GET /api/invoices/tax/calculations
// @access  Private
export const getTaxCalculations = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const userId = req.user!.id;

		const taxCalculations = await prisma.taxCalculation.findMany({
			where: { userId },
			orderBy: { period: "desc" },
		});

		res.json({
			success: true,
			data: taxCalculations,
		});
	},
);

// @desc    Calculate DAS tax
// @route   POST /api/invoices/tax/calculate
// @access  Private
export const calculateTax = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const userId = req.user!.id;
		const { period } = req.body; // Format: 'YYYY-MM'

		// Calculate total revenue for the period
		const startDate = new Date(period + "-01");
		const endDate = new Date(period + "-31");

		const revenueResult = await prisma.transaction.aggregate({
			where: {
				userId,
				type: "income",
				date: {
					gte: startDate,
					lte: endDate,
				},
			},
			_sum: { amount: true },
		});

		const totalRevenue = Number(revenueResult._sum.amount || 0);

		// MEI tax rates (simplified calculation)
		// These rates should be updated based on current Brazilian legislation
		const commerceRate = 0.06; // 6% for commerce
		const industryRate = 0.045; // 4.5% for industry
		const servicesRate = 0.15; // 15% for services (except some specific categories)

		// For simplicity, we'll use an average rate
		const averageRate = 0.06;
		const dasAmount = totalRevenue * averageRate;

		// Check if calculation already exists
		const existingCalculation = await prisma.taxCalculation.findFirst({
			where: { userId, period },
		});

		let taxCalculation;
		if (existingCalculation) {
			taxCalculation = await prisma.taxCalculation.update({
				where: { id: existingCalculation.id },
				data: {
					dasAmount,
					status: "pending",
				},
			});
		} else {
			// Calculate due date (20th of the following month)
			const dueDate = new Date(period + "-20");
			dueDate.setMonth(dueDate.getMonth() + 1);

			taxCalculation = await prisma.taxCalculation.create({
				data: {
					userId,
					period,
					dasAmount,
					dueDate,
					status: "pending",
				},
			});
		}

		res.json({
			success: true,
			data: {
				taxCalculation,
				totalRevenue,
				effectiveRate: averageRate,
			},
		});
	},
);

export const invoiceController = {
	getInvoices,
	getInvoice,
	createInvoice,
	updateInvoice,
	deleteInvoice,
	getTaxCalculations,
	calculateTax,
};
