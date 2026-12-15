import type { Response } from "express";
import { db } from "../../prisma/db.js";
import type { AuthRequest } from "../../middlewares/auth.middlewares.js";


export const atualizarCategoria = async (req: AuthRequest, res: Response) => {
  if (!req.userId) return res.status(401).json({ error: "Não autenticado" });

  const id = Number(req.params.id);
  const nome = String(req.body.nome ?? "").trim();

  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "Categoria inválida" });
  }
  if (nome.length < 2 || nome.length > 50) {
    return res.status(400).json({ error: "Nome inválido" });
  }

  try {
    const categoria = await db.orm.public.Categoria.where({
      id,
      userId: req.userId,
    }).first();
    if (!categoria) {
      return res.status(404).json({ error: "Categoria não encontrada" });
    }

    await db.orm.public.Categoria.where({ id, userId: req.userId }).update({ nome });

    return res.json({ id, nome });
  } catch (error) {
    console.error("Erro ao atualizar categoria:", error);
    return res.status(500).json({ error: "Erro ao atualizar categoria" });
  }
};

export const excluirCategoria = async (req: AuthRequest, res: Response) => {
  if (!req.userId) return res.status(401).json({ error: "Não autenticado" });

  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "Categoria inválida" });
  }

  try {
    const categoria = await db.orm.public.Categoria.where({
      id,
      userId: req.userId,
    }).first();
    if (!categoria) {
      return res.status(404).json({ error: "Categoria não encontrada" });
    }

    const emUso = await db.orm.public.Produto.where({
      categoriaId: id,
      userId: req.userId,
    }).first();
    if (emUso) {
      return res.status(409).json({
        error:
          "Esta categoria possui produtos. Mova ou remova os produtos antes de excluí-la.",
      });
    }

    await db.orm.public.Categoria.where({ id, userId: req.userId }).delete();

    return res.status(204).send();
  } catch (error) {
    console.error("Erro ao excluir categoria:", error);
    return res.status(500).json({ error: "Erro ao excluir categoria" });
  }
};






export const listarCategorias = async (req: AuthRequest, res: Response) => {
  if (!req.userId) return res.status(401).json({ error: "Não autenticado" });

  try {
    const categorias = await db.orm.public.Categoria.where({
      userId: req.userId,
    }).all();

    return res.json(
      categorias
        .map((c) => ({ id: c.id, nome: c.nome }))
        .sort((a, b) => a.nome.localeCompare(b.nome)),
    );
  } catch (error) {
    console.error("Erro ao listar categorias:", error);
    return res.status(500).json({ error: "Erro ao listar categorias" });
  }
};

export const adicionarCategoria = async (req: AuthRequest, res: Response) => {
  const nome = String(req.body.nome ?? "").trim();

  if (nome.length < 2 || nome.length > 50) {
    return res
      .status(400)
      .json({ error: "O nome deve ter entre 2 e 50 caracteres" });
  }
  if (!req.userId) return res.status(401).json({ error: "Não autenticado" });

  try {
    const existing = await db.orm.public.Categoria.where({
      userId: req.userId,
      nome,
    }).first();
    if (existing) {
      return res.status(409).json({ error: "Categoria já cadastrada" });
    }

    const categoria = await db.orm.public.Categoria.create({
      nome,
      userId: req.userId,
    });

    return res.status(201).json({ id: categoria.id, nome: categoria.nome });
  } catch (error) {
    console.error("Erro ao cadastrar categoria:", error);
    return res.status(500).json({ error: "Erro ao cadastrar categoria" });
  }
};
