import { Router } from "express";
import { invoiceController } from "@/controllers/invoiceController";
import { authenticate } from "@/middleware/auth";
import { validateRequest } from "@/middleware/validation";
import { 
	createInvoiceSchema, 
	updateInvoiceSchema,
	nfeRecipientValidationSchema,
	nfeCancelSchema,
	nfeEmailSchema
} from "@/utils/validation";

const router: ReturnType<typeof Router> = Router();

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

// @route   POST /api/invoices/:id/generate-nfe
// @desc    Generate NF-e for invoice
// @access  Private
router.post("/:id/generate-nfe", invoiceController.generateNFE);

// @route   POST /api/invoices/:id/cancel-nfe
// @desc    Cancel NF-e
// @access  Private
router.post("/:id/cancel-nfe", invoiceController.cancelNFE);

// @route   GET /api/invoices/:id/nfe-status
// @desc    Get NF-e status
// @access  Private
router.get("/:id/nfe-status", invoiceController.getNFEStatus);

// @route   GET /api/invoices/nfe-stats
// @desc    Get NF-e statistics
// @access  Private
router.get("/nfe-stats", invoiceController.getNFEStats);

// @route   POST /api/invoices/validate-recipient
// @desc    Validate NF-e recipient
// @access  Private
router.post(
	"/validate-recipient",
	validateRequest(nfeRecipientValidationSchema),
	invoiceController.validateRecipient,
);

// @route   POST /api/invoices/:id/generate-pdf
// @desc    Generate NF-e PDF
// @access  Private
router.post("/:id/generate-pdf", invoiceController.generatePDF);

// @route   POST /api/invoices/:id/send-email
// @desc    Send NF-e by email
// @access  Private
router.post(
	"/:id/send-email",
	validateRequest(nfeEmailSchema),
	invoiceController.sendByEmail,
);

// @route   GET /api/invoices/nfe-templates
// @desc    Get NF-e templates
// @access  Private
router.get("/nfe-templates", invoiceController.getNFETemplates);

export { router as invoiceRoutes };
