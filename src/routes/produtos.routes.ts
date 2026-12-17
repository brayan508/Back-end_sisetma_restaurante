import { Router } from "express";
import { auth } from "../middlewares/auth.middlewares.js";
import { uploadImagem } from "../middlewares/upload.middlewares.js";
import {
  adicionarProduto,
  atualizarProduto,
  excluirProduto,
  listarProdutos,
} from "../controller/adiministracao/produto.controller.js";

export const produtosRoutes = Router();

produtosRoutes.use(auth);

produtosRoutes.get("/", listarProdutos);
produtosRoutes.post("/", uploadImagem, adicionarProduto);
produtosRoutes.put("/:id", uploadImagem, atualizarProduto);
produtosRoutes.delete("/:id", excluirProduto);
