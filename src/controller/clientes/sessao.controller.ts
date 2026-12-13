import type { Response } from "express";
import { db } from "../../prisma/db.js";
import type { MesaRequest } from "../../middlewares/auth.middlewares.js";
import { agoraSeg, EXTENSAO_S, MAX_SESSAO_S } from "../../config/sessao.js";
import { atualizarSessao } from "../../config/sessao.repo.js";

async function detalhesDaSessao(sessaoId: number) {
  const pedidosDaSessao = (await db.orm.public.Pedido.where({ sessaoId }).all())
    .filter((pedido) => pedido.status !== "cancelado")
    .sort((a, b) => a.id - b.id);
  const itens = await db.orm.public.ItemPedido.all();

  const pedidos = pedidosDaSessao.map((pedido) => ({
    id: pedido.id,
    nomeCliente: pedido.nomeCliente,
    status: pedido.status,
    totalCentavos: pedido.totalCentavos,
    criadoEm: pedido.createdAt,
    itens: itens
      .filter((item) => item.pedidoId === pedido.id)
      .map((item) => ({
        nome: item.nome,
        precoCentavos: item.precoCentavos,
        quantidade: item.quantidade,
      })),
  }));

  return {
    pedidos,
    totalCentavos: pedidosDaSessao.reduce(
      (total, pedido) => total + pedido.totalCentavos,
      0,
    ),
  };
}

export const estadoSessao = async (req: MesaRequest, res: Response) => {
  const sessao = req.sessao!;
  const agora = agoraSeg();

  try {
    const detalhes = await detalhesDaSessao(sessao.id);

    if (sessao.status !== "aberta") {
      return res.json({ estado: "finalizada", ...detalhes });
    }
    if (sessao.expiraEmSeg <= agora) {
      return res.json({ estado: "expirada", ...detalhes });
    }

    return res.json({
      estado: "ativa",
      restanteSeg: sessao.expiraEmSeg - agora,
      ...detalhes,
    });
  } catch (error) {
    console.error("Erro ao ler sessão:", error);
    return res.status(500).json({ error: "Erro ao ler sessão" });
  }
};

export const estenderSessao = async (req: MesaRequest, res: Response) => {
  const sessao = req.sessao!;
  if (sessao.status !== "aberta") {
    return res.status(403).json({ error: "Conta já finalizada", code: "SESSAO_FINALIZADA" });
  }

  try {
    const agora = agoraSeg();
    const base = Math.max(sessao.expiraEmSeg, agora);
    const novo = Math.min(base + EXTENSAO_S, agora + MAX_SESSAO_S);

    await atualizarSessao(sessao.id, { expiraEmSeg: novo });
    return res.json({ restanteSeg: novo - agora });
  } catch (error) {
    console.error("Erro ao estender sessão:", error);
    return res.status(500).json({ error: "Erro ao estender sessão" });
  }
};

export const finalizarSessao = async (req: MesaRequest, res: Response) => {
  const sessao = req.sessao!;

  if (sessao.status !== "aberta") {
    return res.status(403).json({
      error: "Conta já finalizada",
      code: "SESSAO_FINALIZADA",
    });
  }

  try {
    await atualizarSessao(sessao.id, { status: "finalizada" });
    return res.json(await detalhesDaSessao(sessao.id));
  } catch (error) {
    console.error("Erro ao finalizar sessão:", error);
    return res.status(500).json({ error: "Erro ao finalizar" });
  }
};
