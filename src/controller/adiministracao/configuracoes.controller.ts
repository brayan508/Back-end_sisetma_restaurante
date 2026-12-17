
import crypto from "node:crypto";
import { supabase, BUCKET } from "../../config/supabase.js";
import { EXTENSOES } from "../../middlewares/upload.middlewares.js";
import type { AuthRequest } from "../../middlewares/auth.middlewares.js";
import type { Response } from "express";
import bcrypt from "bcrypt";
import { db } from "../../prisma/db.js";

const CAMPOS_FOTO = {
  perfil: "fotoPerfilUrl",
  capa: "fotoCapaUrl",
} as const;

// Busca usuário pelo ID
const buscarUsuario = (id: number) =>
  db.orm.public.User.where({ id }).first();

// Converte URL pública em caminho dentro do bucket
function caminhoNoBucket(url?: string | null) {
  if (!url) return null;

  const marcador = `/${BUCKET}/`;
  const i = url.indexOf(marcador);

  return i === -1 ? null : url.slice(i + marcador.length);
}

// Remove foto do Supabase Storage
async function apagarDoStorage(url?: string | null) {
  const caminho = caminhoNoBucket(url);

  if (!caminho) return;

  const { error } = await supabase.storage
    .from(BUCKET)
    .remove([caminho]);

  if (error) {
    console.error("Erro ao apagar do Storage:", error.message);
  }
}

// ==========================================
// OBTER CONFIGURAÇÕES
// ==========================================

export const obterConfiguracoes = async (
  req: AuthRequest,
  res: Response
) => {
  if (!req.userId) {
    return res.status(401).json({ error: "Não autenticado" });
  }

  try {
    const u = await buscarUsuario(req.userId);

    if (!u) {
      return res.status(404).json({ error: "Usuário não encontrado" });
    }

    return res.json({
      nome: u.name,
      email: u.email,
      telefone: u.phone ?? "",
      fotoPerfilUrl: u.fotoPerfilUrl ?? null,
      fotoCapaUrl: u.fotoCapaUrl ?? null,
    });

  } catch (error) {
    console.error("Erro ao obter configurações:", error);

    return res.status(500).json({
      error: "Erro ao obter configurações",
    });
  }
};

// ==========================================
// ATUALIZAR PERFIL
// ==========================================

export const atualizarPerfil = async (
  req: AuthRequest,
  res: Response
) => {
  if (!req.userId) {
    return res.status(401).json({ error: "Não autenticado" });
  }

  const nome = String(req.body.nome ?? "").trim();
  const telefone = String(req.body.telefone ?? "").replace(/\D/g, "");

  if (nome.length < 2 || nome.length > 100) {
    return res.status(400).json({ error: "Nome inválido" });
  }

  if (telefone && (telefone.length < 10 || telefone.length > 11)) {
    return res.status(400).json({
      error: "Telefone inválido. Use DDD + número.",
    });
  }

  try {
    await db.orm.public.User.where({ id: req.userId }).update({
      name: nome,
      phone: telefone,
    });

    return res.json({ nome, telefone });

  } catch (error) {
    console.error("Erro ao atualizar perfil:", error);

    return res.status(500).json({
      error: "Erro ao atualizar perfil",
    });
  }
};

// ==========================================
// ATUALIZAR E-MAIL
// ==========================================

export const atualizarEmail = async (
  req: AuthRequest,
  res: Response
) => {
  if (!req.userId) {
    return res.status(401).json({ error: "Não autenticado" });
  }

  const email = String(req.body.email ?? "").trim().toLowerCase();
  const senhaAtual = String(req.body.senhaAtual ?? "");

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 150) {
    return res.status(400).json({ error: "E-mail inválido" });
  }

  try {
    const u = await buscarUsuario(req.userId);

    if (!u || !(await bcrypt.compare(senhaAtual, u.passwordHash))) {
      return res.status(401).json({
        error: "Senha atual incorreta",
      });
    }

    const existente = await db.orm.public.User.where({ email }).first();

    if (existente && existente.id !== req.userId) {
      return res.status(409).json({
        error: "Este e-mail já está em uso",
      });
    }

    await db.orm.public.User.where({ id: req.userId }).update({
      email,
    });

    return res.json({ email });

  } catch (error) {
    console.error("Erro ao atualizar e-mail:", error);

    return res.status(500).json({
      error: "Erro ao atualizar e-mail",
    });
  }
};

// ==========================================
// ATUALIZAR SENHA
// ==========================================

export const atualizarSenha = async (
  req: AuthRequest,
  res: Response
) => {
  if (!req.userId) {
    return res.status(401).json({ error: "Não autenticado" });
  }

  const senhaAtual = String(req.body.senhaAtual ?? "");
  const novaSenha = String(req.body.novaSenha ?? "");

  if (novaSenha.length < 8 || novaSenha.length > 72) {
    return res.status(400).json({
      error: "A nova senha deve ter de 8 a 72 caracteres",
    });
  }

  if (novaSenha === senhaAtual) {
    return res.status(400).json({
      error: "A nova senha deve ser diferente da atual",
    });
  }

  try {
    const u = await buscarUsuario(req.userId);

    if (!u || !(await bcrypt.compare(senhaAtual, u.passwordHash))) {
      return res.status(401).json({
        error: "Senha atual incorreta",
      });
    }

    const hash = await bcrypt.hash(novaSenha, 10);

    await db.orm.public.User.where({ id: req.userId }).update({
      passwordHash: hash,
    });

    return res.status(204).send();

  } catch (error) {
    console.error("Erro ao atualizar senha:", error);

    return res.status(500).json({
      error: "Erro ao atualizar senha",
    });
  }
};

// ==========================================
// SALVAR FOTO DE PERFIL OU CAPA
// ==========================================

export const salvarFoto = async (
  req: AuthRequest,
  res: Response
) => {
  const arquivo = req.file;

  const campo =
    CAMPOS_FOTO[req.params.tipo as keyof typeof CAMPOS_FOTO];

  if (!req.userId) {
    return res.status(401).json({ error: "Não autenticado" });
  }

  if (!campo) {
    return res.status(400).json({
      error: "Tipo de foto inválido",
    });
  }

  if (!arquivo) {
    return res.status(400).json({
      error: "Envie uma imagem JPG, PNG ou WebP de até 2 MB.",
    });
  }

  const extensao = EXTENSOES[arquivo.mimetype];

  if (!extensao) {
    return res.status(400).json({
      error: "Formato de imagem não permitido.",
    });
  }

  const caminho = `${req.userId}/${crypto.randomUUID()}${extensao}`;

  try {
    const u = await buscarUsuario(req.userId);

    if (!u) {
      return res.status(404).json({
        error: "Usuário não encontrado",
      });
    }

    // Envia imagem para o Supabase Storage
    const { error: erroUpload } = await supabase.storage
      .from(BUCKET)
      .upload(caminho, arquivo.buffer, {
        contentType: arquivo.mimetype,
        upsert: false,
      });

    if (erroUpload) {
      throw erroUpload;
    }

    // Gera URL pública da imagem
    const novaUrl = supabase.storage
      .from(BUCKET)
      .getPublicUrl(caminho).data.publicUrl;

    try {
      // Atualiza URL no banco de dados
      await db.orm.public.User.where({ id: req.userId }).update({
        [campo]: novaUrl,
      });

    } catch (erroBanco) {
      // Se falhar no banco, remove a imagem recém-enviada
      await apagarDoStorage(novaUrl);
      throw erroBanco;
    }

    // Remove imagem anterior somente após atualizar o banco
    await apagarDoStorage(u[campo]);

    return res.json({
      [campo]: novaUrl,
    });

  } catch (error) {
    console.error("Erro ao salvar foto:", error);

    return res.status(500).json({
      error: "Erro ao salvar foto",
    });
  }
};

// ==========================================
// REMOVER FOTO DE PERFIL OU CAPA
// ==========================================

export const removerFoto = async (
  req: AuthRequest,
  res: Response
) => {
  if (!req.userId) {
    return res.status(401).json({ error: "Não autenticado" });
  }

  const campo =
    CAMPOS_FOTO[req.params.tipo as keyof typeof CAMPOS_FOTO];

  if (!campo) {
    return res.status(400).json({
      error: "Tipo de foto inválido",
    });
  }

  try {
    const u = await buscarUsuario(req.userId);

    if (!u) {
      return res.status(404).json({
        error: "Usuário não encontrado",
      });
    }

    const fotoAntiga = u[campo];

    // Primeiro remove a referência do banco
    await db.orm.public.User.where({ id: req.userId }).update({
      [campo]: null,
    });

    // Depois remove o arquivo do Storage
    await apagarDoStorage(fotoAntiga);

    return res.status(204).send();

  } catch (error) {
    console.error("Erro ao remover foto:", error);

    return res.status(500).json({
      error: "Erro ao remover foto",
    });
  }
};
