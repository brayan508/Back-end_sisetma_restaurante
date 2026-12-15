import { Router } from "express";
import { auth } from "../middlewares/auth.middlewares.js";
import {
  adicionarProduto,
  atualizarProduto,
  excluirProduto,
  listarProdutos,
} from "../controller/adiministracao/produto.controller.js";

export const produtosRoutes = Router();

produtosRoutes.use(auth);

produtosRoutes.get("/", listarProdutos);
produtosRoutes.post("/", adicionarProduto);
produtosRoutes.put("/:id", atualizarProduto);
produtosRoutes.delete("/:id", excluirProduto);