import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { agoraSeg } from "../config/sessao.js";
import { db } from "../prisma/db.js"

export interface AuthRequest extends Request {
  userId?: number;
}

export const auth = (req: AuthRequest, res: Response, next: NextFunction) => {
  const JWT_SECRET = env.JWT_SECRET;
  if (!JWT_SECRET) {
    console.error("JWT_SECRET não definido no .env");
    return res.status(500).json({ error: "Erro de configuração do servidor" });
  }

  const token = req.cookies.token;
  if (!token) {
    return res.status(401).json({ error: "Não autenticado" });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET) as unknown as {
      sub: string;
    };
    req.userId = Number(payload.sub);
    next();
  } catch (error) {
    console.error("Erro ao verificar token:", error);
    return res.status(401).json({ error: "Token inválido ou expirado" });
  }
};


export interface MesaRequest extends Request {
  cookies: any;
  mesaId?: number;
  userId?: number;
}


export interface SessaoDaMesa {
  id: number;
  status: string;
  expiraEmSeg: number;
  mesaId: number;
  userId: number;
}

export interface MesaRequest extends Request {
  mesaId?: number;
  userId?: number;
  sessaoId?: number;
  sessao?: SessaoDaMesa;
}

// Identifica a sessão pelo cookie, mesmo se expirada ou finalizada
export const carregarSessaoMesa = async (
  req: MesaRequest,
  res: Response,
  next: NextFunction,
) => {
  const secret = env.JWT_SECRET;
  const cookie = req.cookies.mesa_session;
  if (!cookie) {
    return res.status(401).json({ error: "Escaneie o QR code da mesa", code: "SEM_SESSAO" });
  }

  let sessao: SessaoDaMesa | null = null;
  try {
    const p = jwt.verify(cookie, secret) as unknown as { sessaoId: number; tipo: string };
    if (p.tipo !== "mesa") throw new Error("tipo inválido");
    sessao = await db.orm.public.SessaoMesa.where({ id: p.sessaoId }).first();
  } catch {
    sessao = null;
  }

  if (!sessao) {
    return res.status(401).json({ error: "Escaneie o QR code da mesa", code: "SEM_SESSAO" });
  }

  // A sessão encerrada pelo caixa não pode continuar autenticando o cliente.
  // A próxima leitura do QR criará uma nova sessão e substituirá este cookie.
  if (sessao.status === "encerrada") {
    res.clearCookie("mesa_session", {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: env.NODE_ENV === "production" ? "none" : "lax",
      path: "/",
    });
    return res.status(401).json({ error: "Escaneie o QR code da mesa", code: "SEM_SESSAO" });
  }

  req.sessao = sessao;
  req.sessaoId = sessao.id;
  req.mesaId = sessao.mesaId;
  req.userId = sessao.userId;
  next();
};

// Para ações (pedidos): exige sessão aberta e dentro do prazo
export const exigirSessaoAtiva = (req: MesaRequest, res: Response, next: NextFunction) => {
  const s = req.sessao;
  if (!s) return res.status(401).json({ error: "Escaneie o QR code", code: "SEM_SESSAO" });

  if (s.status !== "aberta") {
    return res.status(403).json({
      error: "A conta desta mesa já foi enviada ao caixa.",
      code: "SESSAO_FINALIZADA",
    });
  }
  if (s.expiraEmSeg <= agoraSeg()) {
    return res.status(401).json({ error: "Sessão expirada.", code: "SESSAO_EXPIRADA" });
  }
  next();
};

export const authMesa = [carregarSessaoMesa, exigirSessaoAtiva];
