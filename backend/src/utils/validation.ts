import { z } from "zod";

export const loginSchema = z.object({
	email: z.string().email("Please provide a valid email"),
	password: z.string().min(6, "Password must be at least 6 characters long"),
});

export const registerSchema = z.object({
	name: z
		.string()
		.min(3, "Name must be at least 3 characters long")
		.max(100, "Name cannot exceed 100 characters"),
	email: z.string().email("Please provide a valid email"),
	password: z
		.string()
		.min(6, "Password must be at least 6 characters long")
		.regex(
			/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
			"Password must contain at least one lowercase letter, one uppercase letter, and one number",
		),
	phone: z.string().optional(),
	cnpj: z.string().optional(),
});

export const forgotPasswordSchema = z.object({
	email: z.string().email("Please provide a valid email"),
});

export const resetPasswordSchema = z.object({
	token: z.string().min(1, "Reset token is required"),
	password: z
		.string()
		.min(6, "Password must be at least 6 characters long")
		.regex(
			/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
			"Password must contain at least one lowercase letter, one uppercase letter, and one number",
		),
});

export const createTransactionSchema = z.object({
	type: z.enum(["income", "expense"], {
		message: "Type must be either income or expense",
	}),
	amount: z
		.number()
		.positive("Amount must be a positive number")
		.max(999999.99, "Amount cannot exceed 999999.99"),
	category: z.string().optional(),
	description: z.string().optional(),
	date: z.coerce.date({
		message: "Date must be a valid date",
	}),
	paymentMethod: z.string().optional(),
	invoiceId: z.string().optional(),
});

export const updateTransactionSchema = z.object({
	type: z
		.enum(["income", "expense"], {
			message: "Type must be either income or expense",
		})
		.optional(),
	amount: z
		.number()
		.positive("Amount must be a positive number")
		.max(999999.99, "Amount cannot exceed 999999.99")
		.optional(),
	category: z.string().optional(),
	description: z.string().optional(),
	date: z.coerce
		.date({
			message: "Date must be a valid date",
		})
		.optional(),
	paymentMethod: z.string().optional(),
});

export const createInvoiceSchema = z.object({
	number: z.string().min(1, "Invoice number is required"),
	amount: z
		.number()
		.positive("Amount must be a positive number")
		.max(999999.99, "Amount cannot exceed 999999.99"),
	clientName: z.string().optional(),
	clientCnpj: z.string().optional(),
	issueDate: z.coerce.date({
		message: "Issue date must be a valid date",
	}),
	dueDate: z.coerce
		.date({
			message: "Due date must be a valid date",
		})
		.optional(),
});

// PIX Validation Schemas
export const pixKeySchema = z.object({
	type: z.enum(['cpf', 'cnpj', 'email', 'phone', 'random'], {
		message: "Type must be one of: cpf, cnpj, email, phone, random",
	}),
	value: z.string().min(1, "PIX key value is required"),
	isDefault: z.boolean().optional(),
});

export const pixTransactionSchema = z.object({
	amount: z
		.number()
		.positive("Amount must be a positive number")
		.max(999999.99, "Amount cannot exceed 999999.99"),
	description: z.string().optional(),
	recipientName: z.string().min(1, "Recipient name is required"),
	recipientBank: z.string().min(1, "Recipient bank is required"),
	type: z.enum(['sent', 'received'], {
		message: "Type must be either sent or received",
	}),
	pixKeyId: z.string().optional(),
	scheduledFor: z.coerce.date({
		message: "Scheduled date must be a valid date",
	}).optional(),
});

export const pixQRCodeSchema = z.object({
	amount: z
		.number()
		.positive("Amount must be a positive number")
		.max(999999.99, "Amount cannot exceed 999999.99"),
	description: z.string().optional(),
	pixKeyId: z.string().min(1, "PIX key ID is required"),
	merchantName: z.string().min(1, "Merchant name is required"),
	merchantCity: z.string().min(1, "Merchant city is required"),
	expiresHours: z.number().positive().optional(),
});

export const pixSettingsSchema = z.object({
	isEnabled: z.boolean().optional(),
	defaultPixKey: z.string().optional(),
	autoConfirmPayments: z.boolean().optional(),
	generateQrCodes: z.boolean().optional(),
	dailyLimit: z.number().positive().optional(),
	monthlyLimit: z.number().positive().optional(),
	notificationEnabled: z.boolean().optional(),
});

// NF-e Validation Schemas
export const nfeRecipientValidationSchema = z.object({
	cnpj: z.string().min(14, "CNPJ must have at least 14 characters"),
	name: z.string().min(3, "Recipient name must have at least 3 characters"),
});

export const nfeCancelSchema = z.object({
	justification: z.string().min(10, "Justification must have at least 10 characters"),
});

export const nfeEmailSchema = z.object({
	recipientEmail: z.string().email("Please provide a valid email address"),
});

export const updateInvoiceSchema = z.object({
	number: z.string().optional(),
	amount: z
		.number()
		.positive("Amount must be a positive number")
		.max(999999.99, "Amount cannot exceed 999999.99")
		.optional(),
	status: z
		.enum(["pending", "paid", "cancelled", "overdue"], {
			message: "Status must be one of: pending, paid, cancelled, overdue",
		})
		.optional(),
	clientName: z.string().optional(),
	clientCnpj: z.string().optional(),
	issueDate: z.coerce
		.date({
			message: "Issue date must be a valid date",
		})
		.optional(),
	dueDate: z.coerce
		.date({
			message: "Due date must be a valid date",
		})
		.optional(),
});

export const cancelNFESchema = z.object({
	justification: z
		.string()
		.min(15, "Justification must be at least 15 characters long")
		.max(255, "Justification cannot exceed 255 characters"),
});

export const generateNFESchema = z.object({
	clientName: z
		.string()
		.min(3, "Client name must be at least 3 characters long")
		.max(100, "Client name cannot exceed 100 characters"),
	clientCnpj: z
		.string()
		.regex(/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/, "Invalid CNPJ format. Use XX.XXX.XXX/XXXX-XX"),
	description: z
		.string()
		.max(500, "Description cannot exceed 500 characters")
		.optional(),
});
