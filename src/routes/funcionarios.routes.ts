import { Router } from "express";
import { auth } from "../middlewares/auth.middlewares.js";
import { adiconarFuncionario, listarFuncionarios } from "../controller/adiministracao/funcionarios.controller.js";

export const funcionariosRoutes = Router();

funcionariosRoutes.use(auth);

funcionariosRoutes.get("/", listarFuncionarios);
funcionariosRoutes.post("/", adiconarFuncionario);