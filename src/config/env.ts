import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().trim().min(1),
  JWT_SECRET: z.string().min(1),
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().trim().min(1),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  CORS_ORIGINS: z.string().default(""),
}).superRefine((value, ctx) => {
  if (value.NODE_ENV === "production" && !value.CORS_ORIGINS.trim()) {
    ctx.addIssue({ code: "custom", path: ["CORS_ORIGINS"], message: "obrigatório em produção" });
  }
});

const result = envSchema.safeParse(process.env);
if (!result.success) {
  const invalid = [...new Set(result.error.issues.map((issue) => String(issue.path[0])))];
  console.error(`Configuração inválida. Verifique as variáveis: ${invalid.join(", ")}`);
  process.exit(1);
}

export const env = result.data;
