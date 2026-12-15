import { Router } from "express";
import { auth } from "../middlewares/auth.middlewares.js";
import {
  adicionarCategoria,
  atualizarCategoria,
  excluirCategoria,
  listarCategorias,
} from "../controller/adiministracao/categoria.controller.js";

export const categoriasRoutes = Router();

categoriasRoutes.use(auth);

categoriasRoutes.get("/", listarCategorias);
categoriasRoutes.post("/", adicionarCategoria);
categoriasRoutes.put("/:id", atualizarCategoria);
categoriasRoutes.delete("/:id", excluirCategoria);