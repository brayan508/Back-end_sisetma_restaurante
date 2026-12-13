import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { UserRoutes } from "./src/routes/RoutesUser.js";

export const app = express();
app.use(express.json());

const origensConfiguradas = new Set(
  (process.env.CORS_ORIGINS ?? "")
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

app.use(
  cors({
    origin(origin, callback) {
      const permitida =
        !origin ||
        origensConfiguradas.has(origin.replace(/\/$/, "")) ||
        (process.env.NODE_ENV !== "production" && origemLocalDeDesenvolvimento(origin));

      callback(null, permitida);
    },
    credentials: true,
  }),
);
//dasdasda
app.use(cookieParser());
app.use(UserRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
