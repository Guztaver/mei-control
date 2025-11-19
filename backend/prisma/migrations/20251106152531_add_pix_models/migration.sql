-- CreateTable
CREATE TABLE "pix_keys" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "pix_keys_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "pix_transactions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "pix_key_id" TEXT,
    "amount" DECIMAL NOT NULL,
    "description" TEXT,
    "recipient_name" TEXT NOT NULL,
    "recipient_bank" TEXT NOT NULL,
    "end_to_end_id" TEXT NOT NULL,
    "transaction_id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "type" TEXT NOT NULL,
    "scheduled_for" DATETIME,
    "completed_at" DATETIME,
    "fee" DECIMAL NOT NULL DEFAULT 0,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "pix_transactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "pix_transactions_pix_key_id_fkey" FOREIGN KEY ("pix_key_id") REFERENCES "pix_keys" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "pix_qr_codes" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "pix_key_id" TEXT NOT NULL,
    "amount" DECIMAL NOT NULL,
    "description" TEXT,
    "merchant_name" TEXT NOT NULL,
    "merchant_city" TEXT NOT NULL,
    "txid" TEXT NOT NULL,
    "qr_code_data" TEXT NOT NULL,
    "qr_code_image" TEXT,
    "expires_at" DATETIME NOT NULL,
    "is_used" BOOLEAN NOT NULL DEFAULT false,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "pix_qr_codes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "pix_qr_codes_pix_key_id_fkey" FOREIGN KEY ("pix_key_id") REFERENCES "pix_keys" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "pix_settings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "default_pix_key" TEXT,
    "auto_confirm_payments" BOOLEAN NOT NULL DEFAULT false,
    "generate_qr_codes" BOOLEAN NOT NULL DEFAULT true,
    "daily_limit" DECIMAL NOT NULL DEFAULT 1000,
    "monthly_limit" DECIMAL NOT NULL DEFAULT 5000,
    "notification_enabled" BOOLEAN NOT NULL DEFAULT true,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "pix_settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "pix_qr_codes_txid_key" ON "pix_qr_codes"("txid");

-- CreateIndex
CREATE UNIQUE INDEX "pix_settings_user_id_key" ON "pix_settings"("user_id");
