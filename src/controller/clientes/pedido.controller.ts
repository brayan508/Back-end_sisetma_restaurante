import type { Response } from "express";
import { db } from "../../prisma/db.js";
import { pool } from "../../prisma/pool.js";
import { exigirConfirmacaoDependencias } from "../../utils/exclusao.utils.js";
import type {
  AuthRequest,
  MesaRequest,
} from "../../middlewares/auth.middlewares.js";

// Cliente (sessão da mesa): cria o pedido
export const criarPedido = async (req: MesaRequest, res: Response) => {
  if (!req.mesaId || !req.userId) {
    return res.status(401).json({ error: "Escaneie o QR code da mesa" });
  }

  const bruto = req.body.itens;
  const nomeCliente =
    typeof req.body.nomeCliente === "string" ? req.body.nomeCliente.trim() : "";
  if (!nomeCliente || nomeCliente.length > 80) {
    return res
      .status(400)
      .json({ error: "Informe seu nome (até 80 caracteres)" });
  }

  if (!Array.isArray(bruto) || bruto.length === 0 || bruto.length > 50) {
    return res.status(400).json({ error: "Pedido inválido" });
  }

  // Junta repetidos e valida cada item
  const quantidades = new Map<number, number>();
  for (const item of bruto) {
    const produtoId = Number(item?.produtoId);
    const quantidade = Number(item?.quantidade);
    if (
      !Number.isInteger(produtoId) ||
      !Number.isInteger(quantidade) ||
      quantidade < 1 ||
      quantidade > 20
    ) {
      return res.status(400).json({ error: "Item inválido" });
    }
    quantidades.set(produtoId, (quantidades.get(produtoId) ?? 0) + quantidade);
  }

  try {
    // Só produtos ATIVOS do restaurante da mesa
    const produtos = await db.orm.public.Produto.where({
      userId: req.userId,
    }).all();
    const disponiveis = new Map(
      produtos.filter((p) => p.ativo).map((p) => [p.id, p]),
    );

    const linhas: {
      produtoId: number;
      nome: string;
      precoCentavos: number;
      quantidade: number;
    }[] = [];

    for (const [produtoId, quantidade] of quantidades) {
      const produto = disponiveis.get(produtoId);
      if (!produto) {
        return res
          .status(400)
          .json({ error: "Um dos produtos não está disponível" });
      }
      linhas.push({
        produtoId,
        nome: produto.nome,
        precoCentavos: produto.precoCentavos, // preço vem do banco
        quantidade,
      });
    }

    const totalCentavos = linhas.reduce(
      (soma, l) => soma + l.precoCentavos * l.quantidade,
      0,
    );

    const pedido = await db.orm.public.Pedido.create({
      mesaId: req.mesaId,
      userId: req.userId,
      sessaoId: req.sessaoId!,
      nomeCliente,
      totalCentavos,
    });

    for (const linha of linhas) {
      await db.orm.public.ItemPedido.create({
        pedidoId: pedido.id,
        ...linha,
      });
    }

    return res.status(201).json({ id: pedido.id, totalCentavos });
  } catch (error) {
    console.error("Erro ao criar pedido:", error);
    return res.status(500).json({ error: "Erro ao criar pedido" });
  }
};

// Admin: lista os pedidos do restaurante
export const listarPedidos = async (req: AuthRequest, res: Response) => {
  if (!req.userId) return res.status(401).json({ error: "Não autenticado" });

  try {
    const [pedidos, itens, mesas] = await Promise.all([
      db.orm.public.Pedido.where({ userId: req.userId }).all(),
      db.orm.public.ItemPedido.all(),
      db.orm.public.Mesa.where({ userId: req.userId }).all(),
    ]);

    const numeroDaMesa = new Map(mesas.map((m) => [m.id, m.numero]));

    return res.json(
      pedidos
        .map((p) => ({
          id: p.id,
          nomeCliente: p.nomeCliente,
          sessaoId: p.sessaoId,
          status: p.status,
          totalCentavos: p.totalCentavos,
          mesa: numeroDaMesa.get(p.mesaId) ?? null,
          criadoEm: p.createdAt,
          itens: itens
            .filter((i) => i.pedidoId === p.id)
            .map((i) => ({
              nome: i.nome,
              precoCentavos: i.precoCentavos,
              quantidade: i.quantidade,
            })),
        }))
        .sort((a, b) => b.id - a.id),
    );
  } catch (error) {
    console.error("Erro ao listar pedidos:", error);
    return res.status(500).json({ error: "Erro ao listar pedidos" });
  }
};

export const encerrarPedido = async (req: AuthRequest, res: Response) => {
  const pedidoId = Number(req.params.id);
  if (!req.userId) return res.status(401).json({ error: "Não autenticado" });
  if (!Number.isInteger(pedidoId)) {
    return res.status(400).json({ error: "Pedido inválido" });
  }

  try {
    const pedido = await db.orm.public.Pedido.where({
      id: pedidoId,
      userId: req.userId,
    }).first();

    if (!pedido)
      return res.status(404).json({ error: "Pedido não encontrado" });
    if (pedido.status === "cancelado") {
      return res
        .status(409)
        .json({ error: "Não é possível encerrar um pedido cancelado" });
    }

    await db.orm.public.Pedido.where({
      id: pedidoId,
      userId: req.userId,
    }).update({ status: "entregue" });

    return res.json({ id: pedidoId, status: "entregue" });
  } catch (error) {
    console.error("Erro ao encerrar pedido:", error);
    return res.status(500).json({ error: "Erro ao encerrar pedido" });
  }
};

export const excluirPedido = async (req: AuthRequest, res: Response) => {
  const pedidoId = Number(req.params.id);
  if (!req.userId) return res.status(401).json({ error: "Não autenticado" });
  if (!Number.isInteger(pedidoId)) {
    return res.status(400).json({ error: "Pedido inválido" });
  }

  let client;
  try {
    client = await pool.connect();
    await client.query("BEGIN");

    const pedido = await client.query(
      `SELECT id FROM public."Pedido" WHERE id = $1 AND "userId" = $2 FOR UPDATE`,
      [pedidoId, req.userId],
    );
    if (pedido.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Pedido não encontrado" });
    }

    const itens = await client.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM public."ItemPedido" WHERE "pedidoId" = $1`,
      [pedidoId],
    );
    const dependencias = { itens: Number(itens.rows[0]?.count ?? 0) };
    if (!exigirConfirmacaoDependencias(req, res, dependencias)) {
      await client.query("ROLLBACK");
      return;
    }

    await client.query(
      `DELETE FROM public."ItemPedido" WHERE "pedidoId" = $1`,
      [pedidoId],
    );
    await client.query(
      `DELETE FROM public."Pedido" WHERE id = $1 AND "userId" = $2`,
      [pedidoId, req.userId],
    );
    await client.query("COMMIT");
    return res.status(204).send();
  } catch (error) {
    if (client) await client.query("ROLLBACK");
    console.error("Erro ao excluir pedido:", error);
    return res.status(500).json({ error: "Erro ao excluir pedido" });
  } finally {
    client?.release();
  }
};
