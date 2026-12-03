import express, { type Express } from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./config/auth.ts";
import { env } from "./config/env.ts";
import router from "./routes/index.ts";
import { notFound } from "./middlewares/notFound.ts";
import { errorHandler } from "./middlewares/errorHandler.ts";

const app: Express = express();

app.use(
  cors({
    origin: env.FRONTEND_URL,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  }),
);

// Better Auth needs to be mounted before the other routes, so that it can handle the auth routes.
// Better Auth routes are mounted at /api/auth.
// Better auth generates its own routes for login, logout, register, etc. and handles the session management.
// /api/auth/sign-up/email
// /api/auth/sign-in/email
// /api/auth/sign-out
// /api/auth/get-session
app.all("/api/auth/*splat", toNodeHandler(auth));

app.use(express.json({ limit: "1mb" }));

// Business routes keep /health and use /api for resources.
app.use(router);

app.use(notFound);
app.use(errorHandler);

export default app;
