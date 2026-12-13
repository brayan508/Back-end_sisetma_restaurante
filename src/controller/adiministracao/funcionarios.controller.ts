import type { Response } from "express";
import bcrypt from "bcrypt";
import { db } from "../../prisma/db.js";
import type { AuthRequest } from "../../middlewares/auth.middlewares.js";

// Funções para gerenciar funcionários do estabelecimento
export const adiconarFuncionario = async (req: AuthRequest, res: Response) => {
  const { nome, email, password, cargo } = req.body;

  if (!nome || !email || !password || !cargo) {
    return res.status(400).json({ error: "Todos os campos são obrigatórios" });
  }

  if (!req.userId) {
    return res.status(401).json({ error: "Não autenticado" });
  }

  try {
    const existingFuncionario = await db.orm.public.Funcionario.where({
      email,
    }).first();
    if (existingFuncionario) {
      return res.status(409).json({ error: "Funcionário já cadastrado" });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const funcionario = await db.orm.public.Funcionario.create({
      nome,
      email,
      passwordHash,
      cargo,
      userId: req.userId, // <- agora no create
    });

    return res.status(201).json({
      message: "Funcionário cadastrado com sucesso",
      funcionario: {
        id: funcionario.id,
        nome: funcionario.nome,
        email: funcionario.email,
        cargo: funcionario.cargo,
      },
    });
  } catch (error) {
    console.error("Erro ao cadastrar funcionário:", error);
    return res.status(500).json({ error: "Erro ao cadastrar funcionário" });
  }
};
export const listarFuncionarios = async (req: AuthRequest, res: Response) => {
  if (!req.userId) {
    return res.status(401).json({ error: "Não autenticado" });
  }

  try {
    // Só os funcionários do estabelecimento logado
    const funcionarios = await db.orm.public.Funcionario.where({
      userId: req.userId,
    }).all();

    return res.json(
      funcionarios.map((f) => ({
        id: f.id,
        nome: f.nome,
        email: f.email,
        cargo: f.cargo,
      })),
    );
  } catch (error) {
    console.error("Erro ao listar funcionários:", error);
    return res.status(500).json({ error: "Erro ao listar funcionários" });
  }
};
