import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email("E-mail inválido"),
  nomeEstabelecimento : z
    .string()
    .trim()
    .min(2, "O nome deve ter pelo menos 2 caracteres")
    .max(100, "O nome deve ter no máximo 100 caracteres"),
  // Aceita com ou sem máscara: guarda só os dígitos
  cnpj: z
    .string()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v.length === 14, "CNPJ deve ter 14 dígitos"),
  password: z
    .string()
    .min(8, "A senha deve ter pelo menos 8 caracteres")
    .max(72, "A senha deve ter no máximo 72 caracteres") // limite do bcrypt
    .regex(/[A-Za-z]/, "A senha deve ter pelo menos uma letra")
    .regex(/\d/, "A senha deve ter pelo menos um número"),
  // Aceita com ou sem máscara: guarda só os dígitos
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v === "" || /^\d{10,11}$/.test(v), "Celular inválido")
    .optional(),
});

export const loginSchema = z.object({
  emailoucnpj: z.string().trim().min(1, "Informe e-mail ou CNPJ"),
  password: z.string().min(1, "A senha é obrigatória"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

// Transforma os erros do Zod em um formato fácil de usar no front
export function formatZodError(error: z.ZodError) {
  return {
    error: error.issues[0]?.message ?? "Dados inválidos",
    fields: error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    })),
  };
}