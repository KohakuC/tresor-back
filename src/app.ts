import express, { type Express, type Request, type Response } from 'express';
import { toNodeHandler } from "better-auth/node";
import { auth } from "./utils/auth.ts";

const app: Express = express();

app.all("/api/auth/*splat", toNodeHandler(auth));

app.use(express.json());

app.get('/', (req: Request, res: Response) => {
  res.send('Hello World.');
});

app.listen(3000);