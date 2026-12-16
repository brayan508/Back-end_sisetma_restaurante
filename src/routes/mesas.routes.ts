import { Router } from "express";
import { auth } from "../middlewares/auth.middlewares.js";
import { adicionarMesa, excluirMesa, listarMesas } from "../controller/adiministracao/mesas.controller.js";

export const mesasRoutes = Router();

mesasRoutes.use(auth);

mesasRoutes.get("/", listarMesas);
mesasRoutes.post("/", adicionarMesa);
mesasRoutes.delete("/:id", excluirMesa);