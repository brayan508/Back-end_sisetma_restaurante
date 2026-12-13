import type { Response } from "express";
import { db } from "../../prisma/db.js";
import type { AuthRequest } from "../../middlewares/auth.middlewares.js";
import { atualizarSessao } from "../../config/sessao.repo.js";


export const listarContas = async (req: AuthRequest, res: Response) => {
  if (!req.userId) return res.status(401).json({ error: "Não autenticado" });

  try {
    const [sessoes, pedidos, mesas] = await Promise.all([
      db.orm.public.SessaoMesa.where({ userId: req.userId }).all(),
      db.orm.public.Pedido.where({ userId: req.userId }).all(),
      db.orm.public.Mesa.where({ userId: req.userId }).all(),
    ]);

    const numeroDaMesa = new Map(mesas.map((m) => [m.id, m.numero]));

    return res.json(
      sessoes
        .filter((s) => s.status === "finalizada")
        .map((s) => {
          const doPedido = pedidos.filter(
            (p) => p.sessaoId === s.id && p.status !== "cancelado",
          );
          return {
            sessaoId: s.id,
            mesa: numeroDaMesa.get(s.mesaId) ?? null,
            pedidos: doPedido.length,
            totalCentavos: doPedido.reduce((soma, p) => soma + p.totalCentavos, 0),
          };
        }),
    );
  } catch (error) {
    console.error("Erro ao listar contas:", error);
    return res.status(500).json({ error: "Erro ao listar contas" });
  }
};

export const encerrarConta = async (req: AuthRequest, res: Response) => {
  const sessaoId = Number(req.params.id);
  if (!req.userId) return res.status(401).json({ error: "Não autenticado" });
  if (!Number.isInteger(sessaoId)) return res.status(400).json({ error: "Conta inválida" });

  try {
    const sessao = await db.orm.public.SessaoMesa.where({
      id: sessaoId,
      userId: req.userId, // só contas do próprio restaurante
    }).first();
    if (!sessao || sessao.status !== "finalizada") {
      return res.status(404).json({ error: "Conta não encontrada" });
    }

    await atualizarSessao(sessao.id, { status: "encerrada" });
    return res.status(204).end();
  } catch (error) {
    console.error("Erro ao encerrar conta:", error);
    return res.status(500).json({ error: "Erro ao encerrar conta" });
  }
};