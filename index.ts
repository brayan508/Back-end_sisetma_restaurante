import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { env } from "./src/config/env.js";
import { UserRoutes } from "./src/routes/indexRoutes.js";
import { iniciarLimpezaPedidos } from "./src/jobs/limpeza.job.js";

export const app = express();
if (env.NODE_ENV === "production") app.set("trust proxy", 1);

const origensConfiguradas = new Set(
  env.CORS_ORIGINS
    .split(",")
    .map((origem) => origem.trim().replace(/\/$/, ""))
    .filter(Boolean),
);

function origemLocalDeDesenvolvimento(origem: string) {
  try {
    const url = new URL(origem);
    if (url.protocol !== "http:") return false;

    const host = url.hostname.toLowerCase();
    return (
      host === "localhost" ||
      host.endsWith(".localhost") ||
      host === "127.0.0.1" ||
      host === "::1" ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    );
  } catch {
    return false;
  }
}

const corsOptions: cors.CorsOptions = {
    origin(origin, callback) {
      const permitida =
        !origin ||
        origensConfiguradas.has(origin.replace(/\/$/, "")) ||
        (env.NODE_ENV !== "production" && origemLocalDeDesenvolvimento(origin));

      if (!permitida) console.warn(`CORS bloqueou a origem: ${origin}`);
      callback(null, permitida);
    },
    credentials: true,
    methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    optionsSuccessStatus: 204,
  };

console.info(`Origens CORS configuradas: ${[...origensConfiguradas].join(", ") || "nenhuma"}`);
app.options("/{*splat}", cors(corsOptions));
app.use(cors(corsOptions));
app.use(express.json());
app.use(cookieParser());
app.get("/health", (_req, res) => res.status(200).json({ status: "ok" }));
app.use(UserRoutes);

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("Erro não tratado na requisição:", error);
  res.status(500).json({ error: "Erro interno do servidor" });
});

process.on("uncaughtException", (error) => {
  console.error("Exceção não tratada:", error);
  process.exit(1);
});
process.on("unhandledRejection", (reason) => {
  console.error("Promise rejeitada sem tratamento:", reason);
  process.exit(1);
});

app.listen(env.PORT, "0.0.0.0", () => {
  console.log(`Servidor iniciado na porta ${env.PORT}`);
  iniciarLimpezaPedidos();
});

