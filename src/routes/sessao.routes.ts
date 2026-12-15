import { Router } from "express";
import { carregarSessaoMesa } from "../middlewares/auth.middlewares.js";
import { estadoSessao, estenderSessao, finalizarSessao } from "../controller/clientes/sessao.controller.js";

export const sessaoRoutes = Router();

sessaoRoutes.use(carregarSessaoMesa);

sessaoRoutes.get("/", estadoSessao);
sessaoRoutes.post("/estender", estenderSessao);
sessaoRoutes.post("/finalizar", finalizarSessao);