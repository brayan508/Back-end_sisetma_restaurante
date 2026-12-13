import type { Response } from "express";
import { db } from "../../prisma/db.js";
import type { MesaRequest } from "../../middlewares/auth.middlewares.js";
import { agoraSeg, EXTENSAO_S, MAX_SESSAO_S } from "../../config/sessao.js";
import { atualizarSessao } from "../../config/sessao.repo.js";


async function totalDaSessao(sessaoId: number) {
  const pedidos = await db.orm.public.Pedido.where({ sessaoId }).all();
  return pedidos
    .filter((p) => p.status !== "cancelado")
    .reduce((soma, p) => soma + p.totalCentavos, 0);
}

export const estadoSessao = async (req: MesaRequest, res: Response) => {
  const s = req.sessao!;
  const agora = agoraSeg();

  try {
    if (s.status !== "aberta") {
      return res.json({ estado: "finalizada", totalCentavos: await totalDaSessao(s.id) });
    }
    if (s.expiraEmSeg <= agora) return res.json({ estado: "expirada" });

    // Devolve o tempo restante (e não a hora): evita erro por relógio do celular errado
    return res.json({ estado: "ativa", restanteSeg: s.expiraEmSeg - agora });
  } catch (error) {
    console.error("Erro ao ler sessão:", error);
    return res.status(500).json({ error: "Erro ao ler sessão" });
  }
};

export const estenderSessao = async (req: MesaRequest, res: Response) => {
  const s = req.sessao!;
  if (s.status !== "aberta") {
    return res.status(403).json({ error: "Conta já finalizada", code: "SESSAO_FINALIZADA" });
  }

  try {
    const agora = agoraSeg();
    const base = Math.max(s.expiraEmSeg, agora);
    const novo = Math.min(base + EXTENSAO_S, agora + MAX_SESSAO_S);

    await atualizarSessao(s.id, { expiraEmSeg: novo });
    return res.json({ restanteSeg: novo - agora });
  } catch (error) {
    console.error("Erro ao estender sessão:", error);
    return res.status(500).json({ error: "Erro ao estender sessão" });
  }
};

export const finalizarSessao = async (req: MesaRequest, res: Response) => {
  const s = req.sessao!;
  if (s.status !== "aberta") {
    return res.status(403).json({ error: "Conta já finalizada", code: "SESSAO_FINALIZADA" });
  }

  try {
    await atualizarSessao(s.id, { status: "finalizada" });
    return res.json({ totalCentavos: await totalDaSessao(s.id) });
  } catch (error) {
    console.error("Erro ao finalizar sessão:", error);
    return res.status(500).json({ error: "Erro ao finalizar" });
  }
};