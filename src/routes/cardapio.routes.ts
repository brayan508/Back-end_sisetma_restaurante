import { Router } from "express";
import { carregarSessaoMesa } from "../middlewares/auth.middlewares.js";
import { abrirSessaoMesa, cardapioDaSessao } from "../controller/clientes/cardapio.controller.js";

export const cardapioRoutes = Router();

cardapioRoutes.post("/mesa/:token/sessao", abrirSessaoMesa); // pública
cardapioRoutes.get("/", carregarSessaoMesa, cardapioDaSessao);