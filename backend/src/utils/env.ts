import { z } from "zod";

const envSchema = z.object({
	JWT_REFRESH_SECRET: z.string(),
	JWT_SECRET: z.string(),
});

export const ENV = envSchema.parse(process.env);
