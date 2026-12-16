import type { Response } from "express";
import { db } from "../../prisma/db.js";
import type { AuthRequest } from "../../middlewares/auth.middlewares.js";
import { pool } from "../../prisma/pool.js";
import { exigirConfirmacaoDependencias } from "../../utils/exclusao.utils.js";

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

    await db.orm.public.Categoria.where({ id, userId: req.userId }).update({
      nome,
    });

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

  let client;
  try {
    client = await pool.connect();
    await client.query("BEGIN");

    const categoria = await client.query(
      `SELECT id FROM public."Categoria" WHERE id = $1 AND "userId" = $2 FOR UPDATE`,
      [id, req.userId],
    );
    if (categoria.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Categoria não encontrada" });
    }

    await client.query(
      `SELECT id FROM public."Produto" WHERE "categoriaId" = $1 AND "userId" = $2 FOR UPDATE`,
      [id, req.userId],
    );
    const produtos = await client.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM public."Produto" WHERE "categoriaId" = $1 AND "userId" = $2`,
      [id, req.userId],
    );
    const pedidos = await client.query<{ id: number }>(
      `SELECT DISTINCT p.id
       FROM public."Pedido" p
       JOIN public."ItemPedido" i ON i."pedidoId" = p.id
       JOIN public."Produto" pr ON pr.id = i."produtoId"
       WHERE p."userId" = $2 AND pr."userId" = $2 AND pr."categoriaId" = $1`,
      [id, req.userId],
    );
    const idsPedidos = pedidos.rows.map((pedido) => pedido.id);
    const itens = idsPedidos.length
      ? await client.query<{ count: string }>(
          `SELECT COUNT(*)::text AS count FROM public."ItemPedido" WHERE "pedidoId" = ANY($1::int[])`,
          [idsPedidos],
        )
      : { rows: [{ count: "0" }] };
    const dependencias = {
      produtos: Number(produtos.rows[0]?.count ?? 0),
      pedidos: idsPedidos.length,
      itens: Number(itens.rows[0]?.count ?? 0),
    };

    if (!exigirConfirmacaoDependencias(req, res, dependencias)) {
      await client.query("ROLLBACK");
      return;
    }

    if (idsPedidos.length) {
      await client.query(
        `DELETE FROM public."ItemPedido" WHERE "pedidoId" = ANY($1::int[])`,
        [idsPedidos],
      );
      await client.query(
        `DELETE FROM public."Pedido" WHERE "id" = ANY($1::int[]) AND "userId" = $2`,
        [idsPedidos, req.userId],
      );
    }
    await client.query(
      `DELETE FROM public."Produto" WHERE "categoriaId" = $1 AND "userId" = $2`,
      [id, req.userId],
    );
    await client.query(
      `DELETE FROM public."Categoria" WHERE id = $1 AND "userId" = $2`,
      [id, req.userId],
    );
    await client.query("COMMIT");
    return res.status(204).send();
  } catch (error) {
    if (client) await client.query("ROLLBACK");
    console.error("Erro ao excluir categoria:", error);
    return res.status(500).json({ error: "Erro ao excluir categoria" });
  } finally {
    client?.release();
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
