import { Router } from "express";
import { auth } from "../middlewares/auth.middlewares.js";
import { encerrarConta, listarContas } from "../controller/adiministracao/caixa.controller.js";

export const caixaRoutes = Router();

caixaRoutes.use(auth);

caixaRoutes.get("/", listarContas);
caixaRoutes.post("/:id/encerrar", encerrarConta);