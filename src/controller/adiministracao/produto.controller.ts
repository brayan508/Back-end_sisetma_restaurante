import type { Response } from "express";
import crypto from "node:crypto";
import type { AuthRequest } from "../../middlewares/auth.middlewares.js";
import { EXTENSOES } from "../../middlewares/upload.middlewares.js";
import { db } from "../../prisma/db.js";
import { pool } from "../../prisma/pool.js";
import { exigirConfirmacaoDependencias } from "../../utils/exclusao.utils.js";
import { BUCKET, supabase } from "../../config/supabase.js";

async function enviarImagemProduto(userId: number, arquivo: Express.Multer.File) {
  const extensao = EXTENSOES[arquivo.mimetype];
  if (!extensao) throw new Error("Formato de imagem não permitido");

  const caminho = `produtos/${userId}/${crypto.randomUUID()}${extensao}`;
  const { error } = await supabase.storage.from(BUCKET).upload(caminho, arquivo.buffer, {
    contentType: arquivo.mimetype,
    upsert: false,
  });
  if (error) throw error;

  return supabase.storage.from(BUCKET).getPublicUrl(caminho).data.publicUrl;
}

async function apagarImagemProduto(url?: string | null) {
  if (!url) return;
  const marcador = `/${BUCKET}/`;
  const inicio = url.indexOf(marcador);
  if (inicio < 0) return;

  const caminho = url.slice(inicio + marcador.length);
  const { error } = await supabase.storage.from(BUCKET).remove([caminho]);
  if (error) console.error("Erro ao apagar imagem do produto no Storage:", error.message);
}

export const listarProdutos = async (req: AuthRequest, res: Response) => {
  if (!req.userId) return res.status(401).json({ error: "Não autenticado" });

  try {
    const [produtos, categorias] = await Promise.all([
      db.orm.public.Produto.where({ userId: req.userId, ativo: true }).all(),
      db.orm.public.Categoria.where({ userId: req.userId }).all(),
    ]);

    const nomeDaCategoria = new Map(categorias.map((c) => [c.id, c.nome]));

    return res.json(
      produtos.map((p) => ({
        id: p.id,
        nome: p.nome,
        descricao: p.descricao,
        precoCentavos: p.precoCentavos,
        imagemUrl: p.imagemUrl ?? null,
        ativo: p.ativo,
        categoriaId: p.categoriaId,
        categoriaNome: nomeDaCategoria.get(p.categoriaId) ?? "",
      })),
    );
  } catch (error) {
    console.error("Erro ao listar produtos:", error);
    return res.status(500).json({ error: "Erro ao listar produtos" });
  }
};

export const adicionarProduto = async (req: AuthRequest, res: Response) => {
  const nome = String(req.body.nome ?? "").trim();
  const descricao = String(req.body.descricao ?? "").trim();
  const precoCentavos = Number(req.body.precoCentavos);
  const categoriaId = Number(req.body.categoriaId);
  let imagemEnviada: string | null = null;

  if (nome.length < 2 || nome.length > 100) {
    return res.status(400).json({ error: "Nome inválido" });
  }
  if (!Number.isInteger(precoCentavos) || precoCentavos <= 0) {
    return res.status(400).json({ error: "Preço inválido" });
  }
  if (!Number.isInteger(categoriaId)) {
    return res.status(400).json({ error: "Categoria inválida" });
  }
  if (!req.userId) return res.status(401).json({ error: "Não autenticado" });

  try {
    // A categoria precisa ser do mesmo estabelecimento
    const categoria = await db.orm.public.Categoria.where({
      id: categoriaId,
      userId: req.userId,
    }).first();
    if (!categoria) {
      return res.status(400).json({ error: "Categoria não encontrada" });
    }

    imagemEnviada = req.file ? await enviarImagemProduto(req.userId, req.file) : null;

    const produto = await db.orm.public.Produto.create({
      nome,
      precoCentavos,
      categoriaId,
      userId: req.userId,
      imagemUrl: imagemEnviada,
      ...(descricao && { descricao }),
    });

    return res.status(201).json({ id: produto.id, nome: produto.nome, imagemUrl: produto.imagemUrl });
  } catch (error) {
    if (imagemEnviada) await apagarImagemProduto(imagemEnviada);
    console.error("Erro ao cadastrar produto:", error);
    return res.status(500).json({ error: "Erro ao cadastrar produto" });
  }
};

export const atualizarProduto = async (req: AuthRequest, res: Response) => {
  if (!req.userId) return res.status(401).json({ error: "Não autenticado" });

  const id = Number(req.params.id);
  const nome = String(req.body.nome ?? "").trim();
  const descricao = String(req.body.descricao ?? "").trim();
  const precoCentavos = Number(req.body.precoCentavos);
  const categoriaId = Number(req.body.categoriaId);

  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "Produto inválido" });
  }
  if (nome.length < 2 || nome.length > 100) {
    return res.status(400).json({ error: "Nome inválido" });
  }
  if (!Number.isInteger(precoCentavos) || precoCentavos <= 0) {
    return res.status(400).json({ error: "Preço inválido" });
  }
  if (!Number.isInteger(categoriaId)) {
    return res.status(400).json({ error: "Categoria inválida" });
  }

  let imagemEnviada: string | null = null;
  try {
    const produto = await db.orm.public.Produto.where({
      id,
      userId: req.userId,
    }).first();
    if (!produto) {
      return res.status(404).json({ error: "Produto não encontrado" });
    }

    const categoria = await db.orm.public.Categoria.where({
      id: categoriaId,
      userId: req.userId,
    }).first();
    if (!categoria) {
      return res.status(400).json({ error: "Categoria não encontrada" });
    }

    imagemEnviada = req.file ? await enviarImagemProduto(req.userId, req.file) : null;
    const imagemUrl = imagemEnviada ?? produto.imagemUrl;

    await db.orm.public.Produto.where({ id, userId: req.userId }).update({
      nome,
      descricao,
      precoCentavos,
      categoriaId,
      imagemUrl,
    });

    if (req.file && produto.imagemUrl) await apagarImagemProduto(produto.imagemUrl);

    return res.json({ id, nome, imagemUrl });
  } catch (error) {
    if (imagemEnviada) await apagarImagemProduto(imagemEnviada);
    console.error("Erro ao atualizar produto:", error);
    return res.status(500).json({ error: "Erro ao atualizar produto" });
  }
};

export const excluirProduto = async (req: AuthRequest, res: Response) => {
  if (!req.userId) return res.status(401).json({ error: "Não autenticado" });

  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "Produto inválido" });
  }

  let client;
  try {
    client = await pool.connect();
    await client.query("BEGIN");

    const produto = await client.query(
      `SELECT id FROM public."Produto" WHERE id = $1 AND "userId" = $2 FOR UPDATE`,
      [id, req.userId],
    );
    if (produto.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Produto não encontrado" });
    }

    const pedidos = await client.query<{ id: number }>(
      `SELECT DISTINCT p.id
       FROM public."Pedido" p
       JOIN public."ItemPedido" i ON i."pedidoId" = p.id
       WHERE p."userId" = $2 AND i."produtoId" = $1`,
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
      `DELETE FROM public."Produto" WHERE id = $1 AND "userId" = $2`,
      [id, req.userId],
    );
    await client.query("COMMIT");
    return res.status(204).send();
  } catch (error) {
    if (client) await client.query("ROLLBACK");
    console.error("Erro ao excluir produto:", error);
    return res.status(500).json({ error: "Erro ao excluir produto" });
  } finally {
    client?.release();
  }
};
