import type { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { db } from "../../prisma/db.js";
import type { MesaRequest } from "../../middlewares/auth.middlewares.js";

import { agoraSeg, DURACAO_SESSAO_S, COOKIE_MAX_AGE_MS } from "../../config/sessao.js";
import { atualizarSessao } from "../../config/sessao.repo.js";
import { env } from "../../config/env.js";


const cookieOptions = { httpOnly: true, secure: env.NODE_ENV === "production", sameSite: env.NODE_ENV === "production" ? "none" : "lax", path: "/" } as const;

export const abrirSessaoMesa = async (req: Request, res: Response) => {
  const token = String(req.params.token ?? "");
  if (token.length < 6 || token.length > 32) {
    return res.status(400).json({ error: "Mesa inválida" });
  }

  try {
    const mesa = await db.orm.public.Mesa.where({ token }).first();
    if (!mesa) return res.status(404).json({ error: "Mesa não encontrada" });

    const secret = env.JWT_SECRET;
    if (!secret) return res.status(500).json({ error: "Erro de configuração" });

    const sessoes = await db.orm.public.SessaoMesa.where({ mesaId: mesa.id }).all();

    // Só bloqueia se a sessão mais recente ainda estiver aguardando o caixa.
    // Sessões finalizadas antigas não devem impedir uma nova leitura do QR.
    const sessaoMaisRecente = sessoes.reduce<typeof sessoes[number] | null>(
      (maisRecente, sessao) =>
        !maisRecente || sessao.id > maisRecente.id ? sessao : maisRecente,
      null,
    );
    if (sessaoMaisRecente?.status === "finalizada") {
      return res.status(409).json({
        error: "A conta desta mesa já foi enviada ao caixa.",
        code: "SESSAO_FINALIZADA",
      });
    }

    const novaExpiracao = agoraSeg() + DURACAO_SESSAO_S;
    let sessao = sessoes.find((s) => s.status === "aberta");
    const novaComanda = !sessao;

    if (!sessao) {
      sessao = await db.orm.public.SessaoMesa.create({
        mesaId: mesa.id,
        userId: mesa.userId,
        expiraEmSeg: novaExpiracao,
      });
    } else if (sessao.expiraEmSeg < novaExpiracao) {
      await atualizarSessao(sessao.id, { expiraEmSeg: novaExpiracao });
    }

    // O prazo real fica no banco. O JWT só identifica a sessão.
    const jwtSessao = jwt.sign({ sessaoId: sessao.id, tipo: "mesa" }, secret, {
      expiresIn: "12h",
    });

    res.cookie("mesa_session", jwtSessao, {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: COOKIE_MAX_AGE_MS,
    });

    return res.status(novaComanda ? 201 : 204).end();
  } catch (error) {
    console.error("Erro ao abrir sessão da mesa:", error);
    return res.status(500).json({ error: "Erro ao abrir sessão" });
  }
};

// Rota protegida por authMesa: a mesa vem do cookie, não da URL
export const cardapioDaSessao = async (req: MesaRequest, res: Response) => {
  if (!req.mesaId) {
    return res.status(401).json({ error: "Escaneie o QR code da mesa" });
  }

  try {
    const mesa = await db.orm.public.Mesa.where({ id: req.mesaId }).first();
    if (!mesa) {
      return res.status(404).json({ error: "Mesa não encontrada" });
    }

    // Tudo filtrado pelo dono da mesa
    const [categorias, produtos, dono] = await Promise.all([
      db.orm.public.Categoria.where({ userId: mesa.userId }).all(),
      db.orm.public.Produto.where({ userId: mesa.userId, ativo: true }).all(),
      db.orm.public.User.where({ id: mesa.userId }).first(),
    ]);

    const ativos = produtos.filter((p) => p.ativo);

    const resultado = categorias
      .map((c) => ({
        id: c.id,
        nome: c.nome,
        produtos: ativos
          .filter((p) => p.categoriaId === c.id)
          .map((p) => ({
            id: p.id,
            nome: p.nome,
            descricao: p.descricao,
            precoCentavos: p.precoCentavos,
            imagemUrl: p.imagemUrl ?? null,
          })),
      }))
      .filter((c) => c.produtos.length > 0) // esconde categorias vazias
      .sort((a, b) => a.nome.localeCompare(b.nome));

    return res.json({
      estabelecimento: {
        nome: dono?.name ?? "",
        cidade: dono?.cidade ?? "",
        estado: dono?.estado ?? "",
        horarioAbertura: dono?.horarioAbertura ?? "",
        horarioFechamento: dono?.horarioFechamento ?? "",
        fotoPerfilUrl: dono?.fotoPerfilUrl ?? null,
        fotoCapaUrl: dono?.fotoCapaUrl ?? null,
      },
      mesa: { numero: mesa.numero }, // não expõe o id interno
      categorias: resultado,
    });
  } catch (error) {
    console.error("Erro ao carregar cardápio:", error);
    return res.status(500).json({ error: "Erro ao carregar cardápio" });
  }
};
