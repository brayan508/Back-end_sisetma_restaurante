import { Router } from "express";
import { auth, authMesa, carregarSessaoMesa } from "../middlewares/auth.middlewares.js";
import { adiconarFuncionario, listarFuncionarios } from "../controller/adiministracao/funcionarios.controller.js";
import { adicionarCategoria, atualizarCategoria, excluirCategoria, listarCategorias } from "../controller/adiministracao/categoria.controller.js";
import { abrirSessaoMesa, cardapioDaSessao} from "../controller/clientes/cardapio.controller.js";
import { adicionarProduto, atualizarProduto, excluirProduto, listarProdutos } from "../controller/adiministracao/produto.controller.js";
import { adicionarMesa, listarMesas } from "../controller/adiministracao/mesas.controller.js";
import { login, logout, register } from "../controller/adiministracao/user.controller.js";
import { criarPedido, encerrarPedido, listarPedidos } from "../controller/clientes/pedido.controller.js";
import { estadoSessao, estenderSessao, finalizarSessao } from "../controller/clientes/sessao.controller.js";
import { encerrarConta, listarContas } from "../controller/adiministracao/caixa.controller.js";



export const UserRoutes = Router();

UserRoutes.post("/api/register", register);
UserRoutes.post("/api/login", login);
UserRoutes.post("/api/logout",auth, logout);

UserRoutes.post("/api/funcionarios", auth , adiconarFuncionario);
UserRoutes.get("/api/funcionarios", auth, listarFuncionarios);
    
UserRoutes.post("/api/mesas", auth, adicionarMesa);
UserRoutes.get("/api/mesas", auth, listarMesas);

UserRoutes.get("/api/categorias", auth, listarCategorias);
UserRoutes.post("/api/categorias", auth, adicionarCategoria);
UserRoutes.get("/api/produtos", auth, listarProdutos);
UserRoutes.post("/api/produtos", auth, adicionarProduto);
UserRoutes.put("/api/produtos/:id", auth, atualizarProduto);
UserRoutes.delete("/api/produtos/:id", auth, excluirProduto);

UserRoutes.put("/api/categorias/:id", auth, atualizarCategoria);
UserRoutes.delete("/api/categorias/:id", auth, excluirCategoria);

UserRoutes.post("/api/cardapio/mesa/:token/sessao", abrirSessaoMesa);



UserRoutes.post("/api/pedidos", authMesa, criarPedido);   // cliente
UserRoutes.get("/api/pedidos", auth, listarPedidos);      // admin
UserRoutes.post("/api/pedidos/:id/encerrar", auth, encerrarPedido);


UserRoutes.get("/api/sessao", carregarSessaoMesa, estadoSessao);
UserRoutes.post("/api/sessao/estender", carregarSessaoMesa, estenderSessao);
UserRoutes.post("/api/sessao/finalizar", carregarSessaoMesa, finalizarSessao);

UserRoutes.get("/api/cardapio", carregarSessaoMesa, cardapioDaSessao); // antes: authMesa


UserRoutes.get("/api/caixa", auth, listarContas);
UserRoutes.post("/api/caixa/:id/encerrar", auth, encerrarConta);
