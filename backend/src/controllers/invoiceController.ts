import { PrismaClient } from "@prisma/client";
import type { Response } from "express";
import type { AuthRequest } from "@/middleware/auth";
import { asyncHandler } from "@/middleware/errorHandler";
import {
	buildInvoiceWhereClause,
	InvoiceQueryParamsSchema,
} from "@/types/prisma.types";
import { NFEService } from "@/services/nfeService";
import { InvoiceStatusService } from "@/services/invoiceStatusService";

const prisma = new PrismaClient();
const nfeService = new NFEService();
const invoiceStatusService = new InvoiceStatusService();

// @desc    Get all invoices for a user
// @route   GET /api/invoices
// @access  Private
export const getInvoices = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const userId = req.user?.id;
		if (!userId) {
			return res.status(401).json({ error: "User not authenticated" });
		}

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
		const userId = req.user?.id;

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
		const userId = req.user?.id;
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
		const userId = req.user?.id;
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

		// Use status service for status updates
		if (updateData.status) {
			const statusResult = await invoiceStatusService.updateInvoiceStatus(
				{ invoiceId: id, status: updateData.status },
				userId || 'system'
			);

			if (!statusResult.success) {
				return res.status(400).json({
					success: false,
					error: statusResult.error,
				});
			}

			return res.json({
				success: true,
				data: statusResult.invoice,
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
		const userId = req.user?.id;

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
		const userId = req.user?.id;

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

// @desc    Generate NF-e for an invoice
// @route   POST /api/invoices/:id/generate-nfe
// @access  Private
export const generateNFE = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const { id } = req.params;
		const userId = req.user?.id;

		if (!userId) {
			return res.status(401).json({ error: "User not authenticated" });
		}

		// Get invoice with user validation
		const invoice = await prisma.invoice.findFirst({
			where: { id, userId },
		});

		if (!invoice) {
			return res.status(404).json({
				success: false,
				error: "Invoice not found",
			});
		}

		if (invoice.status === 'paid') {
			return res.status(400).json({
				success: false,
				error: "NF-e already generated for this invoice",
			});
		}

		// Generate NF-e
		const nfeResult = await nfeService.generateNFE({
			id: invoice.id,
			number: invoice.number,
			amount: Number(invoice.amount),
			clientName: invoice.clientName || undefined,
			clientCnpj: invoice.clientCnpj || undefined,
			issueDate: invoice.issueDate,
			dueDate: invoice.dueDate || undefined,
			userId,
		});

		if (nfeResult.success) {
			res.json({
				success: true,
				data: {
					invoice,
					nfe: {
						number: nfeResult.nfeNumber,
						verificationCode: nfeResult.verificationCode,
						xmlUrl: nfeResult.xmlUrl,
						pdfUrl: nfeResult.pdfUrl,
					},
				},
			});
		} else {
			res.status(400).json({
				success: false,
				error: nfeResult.error,
			});
		}
	},
);

// @desc    Cancel NF-e
// @route   POST /api/invoices/:id/cancel-nfe
// @access  Private
export const cancelNFE = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const { id } = req.params;
		const { justification } = req.body;
		const userId = req.user?.id;

		if (!userId) {
			return res.status(401).json({ error: "User not authenticated" });
		}

		// Validate invoice ownership
		const invoice = await prisma.invoice.findFirst({
			where: { id, userId },
		});

		if (!invoice) {
			return res.status(404).json({
				success: false,
				error: "Invoice not found",
			});
		}

		// Cancel NF-e
		const cancelResult = await nfeService.cancelNFE(id, justification);

		if (cancelResult.success) {
			res.json({
				success: true,
				message: "NF-e cancelled successfully",
			});
		} else {
			res.status(400).json({
				success: false,
				error: cancelResult.error,
			});
		}
	},
);

// @desc    Get NF-e status
// @route   GET /api/invoices/:id/nfe-status
// @access  Private
export const getNFEStatus = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const { id } = req.params;
		const userId = req.user?.id;

		if (!userId) {
			return res.status(401).json({ error: "User not authenticated" });
		}

		// Validate invoice ownership
		const invoice = await prisma.invoice.findFirst({
			where: { id, userId },
		});

		if (!invoice) {
			return res.status(404).json({
				success: false,
				error: "Invoice not found",
			});
		}

		// Get NF-e status
		const status = await nfeService.getNFEStatus(id);

		res.json({
			success: true,
			data: {
				invoice,
				nfeStatus: status,
			},
		});
	},
);

// @desc    Get NF-e statistics
// @route   GET /api/invoices/nfe-stats
// @access  Private
export const getNFEStats = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const userId = req.user?.id;
		const { period } = req.query;

		if (!userId) {
			return res.status(401).json({ error: "User not authenticated" });
		}

		// Get NF-e statistics
		const stats = await nfeService.getNFEStats(userId, period as string);

		res.json({
			success: true,
			data: stats,
		});
	},
);

// @desc    Validate NF-e recipient
// @route   POST /api/invoices/validate-recipient
// @access  Private
export const validateRecipient = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const { cnpj, name } = req.body;

		if (!cnpj || !name) {
			return res.status(400).json({
				success: false,
				error: "CNPJ and name are required",
			});
		}

		// Validate recipient
		const validation = await nfeService.validateRecipient(cnpj, name);

		res.json({
			success: validation.valid,
			data: validation.data,
			error: validation.error,
		});
	},
);

// @desc    Generate NF-e PDF
// @route   POST /api/invoices/:id/generate-pdf
// @access  Private
export const generatePDF = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const { id } = req.params;
		const userId = req.user?.id;

		if (!userId) {
			return res.status(401).json({ error: "User not authenticated" });
		}

		// Validate invoice ownership
		const invoice = await prisma.invoice.findFirst({
			where: { id, userId },
		});

		if (!invoice) {
			return res.status(404).json({
				success: false,
				error: "Invoice not found",
			});
		}

		// Generate PDF
		const pdfResult = await nfeService.generatePDF(id);

		if (pdfResult.success) {
			res.json({
				success: true,
				data: {
					pdfUrl: pdfResult.pdfUrl,
				},
			});
		} else {
			res.status(400).json({
				success: false,
				error: pdfResult.error,
			});
		}
	},
);

// @desc    Send NF-e by email
// @route   POST /api/invoices/:id/send-email
// @access  Private
export const sendByEmail = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const { id } = req.params;
		const { recipientEmail } = req.body;
		const userId = req.user?.id;

		if (!userId) {
			return res.status(401).json({ error: "User not authenticated" });
		}

		if (!recipientEmail) {
			return res.status(400).json({
				success: false,
				error: "Recipient email is required",
			});
		}

		// Validate invoice ownership
		const invoice = await prisma.invoice.findFirst({
			where: { id, userId },
		});

		if (!invoice) {
			return res.status(404).json({
				success: false,
				error: "Invoice not found",
			});
		}

		// Send NF-e by email
		const emailResult = await nfeService.sendByEmail(id, recipientEmail);

		if (emailResult.success) {
			res.json({
				success: true,
				message: "NF-e sent successfully",
			});
		} else {
			res.status(400).json({
				success: false,
				error: emailResult.error,
			});
		}
	},
);

// @desc    Get NF-e templates
// @route   GET /api/invoices/nfe-templates
// @access  Private
export const getNFETemplates = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const userId = req.user?.id;

		if (!userId) {
			return res.status(401).json({ error: "User not authenticated" });
		}

		// Get NF-e templates
		const templates = await nfeService.getTemplates(userId);

		res.json({
			success: true,
			data: templates,
		});
	},
);

// @desc    Calculate DAS tax
// @route   POST /api/invoices/tax/calculate
// @access  Private
export const calculateTax = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const userId = req.user?.id;
		if (!userId) {
			return res.status(401).json({ error: "User not authenticated" });
		}
		const { period } = req.body; // Format: 'YYYY-MM'

		// Calculate total revenue for the period
		const startDate = new Date(`${period}-01`);
		const endDate = new Date(`${period}-31`);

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
			const dueDate = new Date(`${period}-20`);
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
				commerceRate,
				industryRate,
				servicesRate,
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
	generateNFE,
	cancelNFE,
	getNFEStatus,
	getNFEStats,
	validateRecipient,
	generatePDF,
	sendByEmail,
	getNFETemplates,
	getTaxCalculations,
	calculateTax,
};
