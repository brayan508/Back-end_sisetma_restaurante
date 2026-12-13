import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { UserRoutes } from "./src/routes/RoutesUser.js";

export const app = express();
app.use(express.json());
app.use(
  cors({
    origin: ["http://localhost:5173", "http://192.168.1.3:5173"],
    credentials: true,
  }),
);
app.use(cookieParser());
app.use(UserRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
