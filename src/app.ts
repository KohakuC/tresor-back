import express, { type Express, type Request, type Response } from 'express';
import cors from "cors";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./utils/auth.ts";
import { DatabaseConnection } from './DatabaseConnection.ts';

const app: Express = express();

app.all("/api/auth/*splat", toNodeHandler(auth));

app.use(express.json());

app.use(
  cors({
    origin: "http://your-frontend-domain.com", // Replace with your frontend's origin
    methods: ["GET", "POST", "PUT", "DELETE"], // Specify allowed HTTP methods
    credentials: true, // Allow credentials (cookies, authorization headers, etc.)
  })
);

app.get('/', (req: Request, res: Response) => {
  res.send('Hello World.');
});

// mongoDB connexion
app.get('/health', async (req: Request, res: Response) => {
  try {
    const db = await DatabaseConnection.getInstance().getDb();
    await db.command({ ping: 1 });
    res.json({ status: 'ok', mongo: 'connected' });
  } catch (err) {
    console.error(err);
    res.status(503).json({ status: 'error', mongo: 'disconnected' });
  }
});

app.listen(3000, () => console.log('Backend started on port 3000.')); 