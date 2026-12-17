import { Router } from "express";
import { authRoutes } from "./auth.routes.js";
import { funcionariosRoutes } from "./funcionarios.routes.js";
import { mesasRoutes } from "./mesas.routes.js";
import { categoriasRoutes } from "./categorias.routes.js";
import { produtosRoutes } from "./produtos.routes.js";
import { cardapioRoutes } from "./cardapio.routes.js";
import { pedidosRoutes } from "./pedidos.routes.js";
import { sessaoRoutes } from "./sessao.routes.js";
import { caixaRoutes } from "./caixa.routes.js";
import { configuracoesRoutes } from "./configuracoes.routes.js";

export const UserRoutes = Router();

UserRoutes.use("/api", authRoutes); // /api/register, /api/login, /api/logout

UserRoutes.use("/api/funcionarios", funcionariosRoutes);
UserRoutes.use("/api/mesas", mesasRoutes);
UserRoutes.use("/api/categorias", categoriasRoutes);
UserRoutes.use("/api/produtos", produtosRoutes);
UserRoutes.use("/api/cardapio", cardapioRoutes);
UserRoutes.use("/api/pedidos", pedidosRoutes);
UserRoutes.use("/api/sessao", sessaoRoutes);
UserRoutes.use("/api/caixa", caixaRoutes);
UserRoutes.use("/api/configuracoes", configuracoesRoutes);
