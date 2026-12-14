import type { Response } from "express";
import type { AuthRequest } from "../../middlewares/auth.middlewares.js";
import { db } from "../../prisma/db.js";
import { randomBytes } from "node:crypto";



// Funções para gerenciar mesas do estabelecimento
export const adicionarMesa = async (req: AuthRequest, res: Response) => {
  const numero = Number(req.body.numero);

  if (!Number.isInteger(numero) || numero <= 0) {
    return res.status(400).json({ error: "Número de mesa inválido" });
  }

  if (!req.userId) {
    return res.status(401).json({ error: "Não autenticado" });
  }

  try {
    const existingMesa = await db.orm.public.Mesa.where({
      userId: req.userId,
      numero,
    }).first();
    if (existingMesa) {
      return res.status(409).json({ error: "Mesa já cadastrada" });
    }

    const token = randomBytes(9).toString("base64url");

    const mesa = await db.orm.public.Mesa.create({
      numero,
      userId: req.userId,
      token,
    });

    return res.status(201).json({
      message: "Mesa cadastrada com sucesso",
      mesa: { id: mesa.id, numero: mesa.numero, token: mesa.token },
    });
  } catch (error) {
    console.error("Erro ao cadastrar mesa:", error);
    return res.status(500).json({ error: "Erro ao cadastrar mesa" });
  }
};

export const listarMesas = async (req: AuthRequest, res: Response) => {
  if (!req.userId) {
    return res.status(401).json({ error: "Não autenticado" });
  }

  try {
    // Só as mesas do estabelecimento logado
    const mesas = await db.orm.public.Mesa.where({
      userId: req.userId,
    }).all();

    return res.json(
      mesas
        .map((m) => ({
          id: m.id,
          numero: m.numero,
          token: m.token,
        }))
        .sort((a, b) => a.numero - b.numero),
    );
  } catch (error) {
    console.error("Erro ao listar mesas:", error);
    return res.status(500).json({ error: "Erro ao listar mesas" });
  }
};


