import { Router } from "express";
import { invoiceController } from "@/controllers/invoiceController";
import { authenticate } from "@/middleware/auth";
import { validateRequest } from "@/middleware/validation";
import { createInvoiceSchema, updateInvoiceSchema } from "@/utils/validation";

const router = Router();

// All invoice routes require authentication
router.use(authenticate);

// @route   GET /api/invoices
// @desc    Get all invoices for a user
// @access  Private
router.get("/", invoiceController.getInvoices);

// @route   GET /api/invoices/:id
// @desc    Get single invoice
// @access  Private
router.get("/:id", invoiceController.getInvoice);

// @route   POST /api/invoices
// @desc    Create new invoice
// @access  Private
router.post(
	"/",
	validateRequest(createInvoiceSchema),
	invoiceController.createInvoice,
);

// @route   PUT /api/invoices/:id
// @desc    Update invoice
// @access  Private
router.put(
	"/:id",
	validateRequest(updateInvoiceSchema),
	invoiceController.updateInvoice,
);

// @route   DELETE /api/invoices/:id
// @desc    Delete invoice
// @access  Private
router.delete("/:id", invoiceController.deleteInvoice);

// @route   GET /api/invoices/tax/calculations
// @desc    Get tax calculations
// @access  Private
router.get("/tax/calculations", invoiceController.getTaxCalculations);

// @route   POST /api/invoices/tax/calculate
// @desc    Calculate DAS tax
// @access  Private
router.post("/tax/calculate", invoiceController.calculateTax);

export { router as invoiceRoutes };
