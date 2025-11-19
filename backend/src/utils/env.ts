import { z } from "zod";

const envSchema = z.object({
  // Database
  DATABASE_URL: z.string().default("file:./dev.db"),

  // JWT
  JWT_SECRET: z.string().default("default-secret-dev"),
  JWT_REFRESH_SECRET: z.string().default("default-refresh-secret-dev"),
  JWT_EXPIRES_IN: z.string().default("7d"),
  JWT_REFRESH_EXPIRES_IN: z.string().default("30d"),

  // Server
  PORT: z.string().transform(Number).default("3001"),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),

  // Email
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.string().transform(Number).optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),

  // Mercado Pago
  MERCADO_PAGO_ACCESS_TOKEN: z.string().optional(),
  MERCADO_PAGO_PUBLIC_KEY: z.string().optional(),

  // AWS
  AWS_ACCESS_KEY_ID: z.string().optional(),
  AWS_SECRET_ACCESS_KEY: z.string().optional(),
  AWS_REGION: z.string().default("us-east-1"),
  AWS_S3_BUCKET: z.string().optional(),

  // Frontend
  FRONTEND_URL: z.string().default("http://localhost:19006"),

  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: z.string().transform(Number).default("900000"),
  RATE_LIMIT_MAX_REQUESTS: z.string().transform(Number).default("100"),

  // PIX Configuration
  PIX_PROVIDER: z.enum(["starkbank", "mock"]).default("mock"),
  PIX_ENVIRONMENT: z.enum(["sandbox", "production"]).default("sandbox"),
  STARKBANK_PROJECT_ID: z.string().optional(),
  STARKBANK_PRIVATE_KEY: z.string().optional(),
  STARKBANK_WEBHOOK_URL: z.string().optional(),
  PIX_WEBHOOK_SECRET: z.string().default("default-webhook-secret"),

  // Security
  CREDENTIAL_MASTER_KEY: z.string().default("default-master-key-dev"),
});

export const env = envSchema.parse(process.env);

// Legacy export for backward compatibility
export const ENV = env;
