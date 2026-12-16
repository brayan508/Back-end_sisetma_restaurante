import type { Response } from "express";
import type { AuthRequest } from "../../middlewares/auth.middlewares.js";
import { db } from "../../prisma/db.js";
import { pool } from "../../prisma/pool.js";
import { exigirConfirmacaoDependencias } from "../../utils/exclusao.utils.js";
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

export const excluirMesa = async (req: AuthRequest, res: Response) => {
  if (!req.userId) return res.status(401).json({ error: "Não autenticado" });

  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "Mesa inválida" });
  }

  let client;
  try {
    client = await pool.connect();
    await client.query("BEGIN");

    const mesa = await client.query(
      `SELECT id FROM public."Mesa" WHERE id = $1 AND "userId" = $2 FOR UPDATE`,
      [id, req.userId],
    );
    if (mesa.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Mesa não encontrada" });
    }

    const pedidos = await client.query<{ id: number }>(
      `SELECT p.id
       FROM public."Pedido" p
       WHERE p."userId" = $2
         AND (
           p."mesaId" = $1
           OR p."sessaoId" IN (
             SELECT s.id FROM public."SessaoMesa" s
             WHERE s."mesaId" = $1 AND s."userId" = $2
           )
         )`,
      [id, req.userId],
    );
    const itens = pedidos.rows.length
      ? await client.query<{ count: string }>(
          `SELECT COUNT(*)::text AS count FROM public."ItemPedido" WHERE "pedidoId" = ANY($1::int[])`,
          [pedidos.rows.map((pedido) => pedido.id)],
        )
      : { rows: [{ count: "0" }] };
    const sessoes = await client.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM public."SessaoMesa" WHERE "mesaId" = $1 AND "userId" = $2`,
      [id, req.userId],
    );
    const dependencias = {
      sessoes: Number(sessoes.rows[0]?.count ?? 0),
      pedidos: pedidos.rows.length,
      itens: Number(itens.rows[0]?.count ?? 0),
    };

    if (!exigirConfirmacaoDependencias(req, res, dependencias)) {
      await client.query("ROLLBACK");
      return;
    }

    const idsPedidos = pedidos.rows.map((pedido) => pedido.id);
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
      `DELETE FROM public."SessaoMesa" WHERE "mesaId" = $1 AND "userId" = $2`,
      [id, req.userId],
    );
    await client.query(
      `DELETE FROM public."Mesa" WHERE id = $1 AND "userId" = $2`,
      [id, req.userId],
    );
    await client.query("COMMIT");
    return res.status(204).send();
  } catch (error) {
    if (client) await client.query("ROLLBACK");
    console.error("Erro ao excluir mesa:", error);
    return res.status(500).json({ error: "Erro ao excluir mesa" });
  } finally {
    client?.release();
  }
};
