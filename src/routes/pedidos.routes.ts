import { Router } from "express";
import { auth, authMesa } from "../middlewares/auth.middlewares.js";
import { criarPedido, encerrarPedido, excluirPedido, listarPedidos } from "../controller/clientes/pedido.controller.js";

export const pedidosRoutes = Router();

pedidosRoutes.post("/", authMesa, criarPedido);              // cliente
pedidosRoutes.get("/", auth, listarPedidos);                 // admin
pedidosRoutes.post("/:id/encerrar", auth, encerrarPedido);   // admin
pedidosRoutes.delete("/:id", auth, excluirPedido);           // admin
