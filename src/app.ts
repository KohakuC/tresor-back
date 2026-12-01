import express, { type Express } from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./config/auth.ts";
import router from "./routes/index.ts";
import { notFound } from "./middlewares/notFound.ts";
import { errorHandler } from "./middlewares/errorHandler.ts";

const app: Express = express();

// 1. CORS : autorise le front à appeler l'API avec ses cookies.
//    (Origine en dur : corrigée dans le ticket « Better Auth : inscription et connexion depuis le front ».)
app.use(
  cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  })
);

// 2. Better Auth AVANT express.json : il lit lui-même le corps des requêtes /api/auth/*.
app.all("/api/auth/*splat", toNodeHandler(auth));

// 3. Lecture du JSON pour toutes les autres routes.
app.use(express.json());

// 4. Nos routes (voir src/routes/index.ts).
app.use(router);

// 5. Filets de sécurité, toujours en dernier : 404, puis erreurs.
app.use(notFound);
app.use(errorHandler);

export default app;
