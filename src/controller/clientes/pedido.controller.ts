import type { Response } from "express";
import { db } from "../../prisma/db.js";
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