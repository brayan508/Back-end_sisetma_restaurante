import { Router } from "express";
import { auth } from "../middlewares/auth.middlewares.js";
import { uploadImagem } from "../middlewares/upload.middlewares.js";
import {
  atualizarEmail, atualizarPerfil, atualizarSenha, excluirConta,
  obterConfiguracoes, removerFoto, salvarFoto,
} from "../controller/adiministracao/configuracoes.controller.js";

export const configuracoesRoutes = Router();

configuracoesRoutes.use(auth);

configuracoesRoutes.get("/", obterConfiguracoes);
configuracoesRoutes.put("/perfil", atualizarPerfil);
configuracoesRoutes.put("/email", atualizarEmail);
configuracoesRoutes.put("/senha", atualizarSenha);
configuracoesRoutes.post("/foto/:tipo", uploadImagem, salvarFoto);   // tipo: perfil | capa
configuracoesRoutes.delete("/foto/:tipo", removerFoto);
configuracoesRoutes.delete("/conta", excluirConta);
