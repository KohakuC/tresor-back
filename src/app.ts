import express, { type Express, type Request, type Response } from 'express';
import { DatabaseConnection } from './DatabaseConnection.ts';

const app: Express = express();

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