import { Router } from "express";
import { auth } from "../middlewares/auth.middlewares.js";
import { login, logout, register } from "../controller/adiministracao/user.controller.js";

export const authRoutes = Router();

authRoutes.post("/register", register);
authRoutes.post("/login", login);
authRoutes.post("/logout", auth, logout);