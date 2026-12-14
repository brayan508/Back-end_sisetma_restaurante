import type { Response, Request } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { formatZodError, loginSchema, registerSchema } from "../../schemas/auth.schemas.js";
import { db } from "../../prisma/db.js";
import { env } from "../../config/env.js";



const JWT_SECRET = env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error("JWT_SECRET não definido no .env");
}


//Login e registro e logout de usuário

export const login = async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json(formatZodError(parsed.error));
  }

  const { emailoucnpj, password } = parsed.data;

  try {
    // Se tem "@", é e-mail; senão, tratamos como CNPJ (só dígitos)
    const user = emailoucnpj.includes("@")
      ? await db.orm.public.User.where({
          email: emailoucnpj.toLowerCase(),
        }).first()
      : await db.orm.public.User.where({
          cnpj: emailoucnpj.replace(/\D/g, ""),
        }).first();

    // Mesma mensagem para usuário inexistente e senha errada
    if (!user) {
      return res.status(401).json({ error: "Credenciais inválidas" });
    }

    const senhaConfere = await bcrypt.compare(password, user.passwordHash);
    if (!senhaConfere) {
      return res.status(401).json({ error: "Credenciais inválidas" });
    }

    const token = jwt.sign({ sub: user.id }, JWT_SECRET, { expiresIn: "7d" });

    res.cookie("token", token, {
  httpOnly: true,
  secure: env.NODE_ENV === "production", // só HTTPS em produção
  sameSite: env.NODE_ENV === "production" ? "none" : "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 dias, igual ao JWT
});

    return res.json({
  message: "Login realizado com sucesso",
  user: { id: user.id, email: user.email, name: user.name },
});
  } catch (error) {
    console.error("Erro ao realizar login:", error);
    return res.status(500).json({ error: "Erro ao realizar login" });
  }
};
export const register = async (req: Request, res: Response) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json(formatZodError(parsed.error));
  }

  const { email, nomeEstabelecimento, password, cnpj } = parsed.data;
  const phone = parsed.data.phone || undefined;

  try {
    const existingEmail = await db.orm.public.User.where({ email }).first();
    if (existingEmail) {
      return res.status(409).json({ error: "E-mail já cadastrado" });
    }

    const existingCnpj = await db.orm.public.User.where({ cnpj }).first();
    if (existingCnpj) {
      return res.status(409).json({ error: "CNPJ já cadastrado" });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // Confira na referência do ORM client do Prisma 8 o formato exato do create
    const user = await db.orm.public.User.create({
      email,
      name: nomeEstabelecimento,
      passwordHash,
      cnpj,
      ...(phone && { phone }),
    });

    // Nunca devolva o hash da senha
    return res
      .status(201)
      .json({ id: user.id, email: user.email, name: user.name });
  } catch (error) {
    console.error("Erro ao registrar usuário:", error);
    return res.status(500).json({ error: "Erro ao registrar usuário" });
  }
};
export const logout = (_req: Request, res: Response) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: env.NODE_ENV === "production" ? "none" : "lax",
  });
  return res.json({ message: "Logout realizado" });
};


