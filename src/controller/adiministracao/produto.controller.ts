import type { Response } from "express";
import type { AuthRequest } from "../../middlewares/auth.middlewares.js";
import { db } from "../../prisma/db.js";



export const listarProdutos = async (req: AuthRequest, res: Response) => {
  if (!req.userId) return res.status(401).json({ error: "Não autenticado" });

  try {
    const [produtos, categorias] = await Promise.all([
      db.orm.public.Produto.where({ userId: req.userId }).all(),
      db.orm.public.Categoria.where({ userId: req.userId }).all(),
    ]);

    const nomeDaCategoria = new Map(categorias.map((c) => [c.id, c.nome]));

    return res.json(
      produtos.map((p) => ({
        id: p.id,
        nome: p.nome,
        descricao: p.descricao,
        precoCentavos: p.precoCentavos,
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

    const produto = await db.orm.public.Produto.create({
      nome,
      precoCentavos,
      categoriaId,
      userId: req.userId,
      ...(descricao && { descricao }),
    });

    return res.status(201).json({ id: produto.id, nome: produto.nome });
  } catch (error) {
    console.error("Erro ao cadastrar produto:", error);
    return res.status(500).json({ error: "Erro ao cadastrar produto" });
  }
};