import express from 'express';
import cors from 'cors';
import { registerRoutes } from './routes';
import { initDb } from './db/db';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());

// Initialize database on startup
await initDb();
console.log('Database initialized');

// Routes
registerRoutes(app);

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

export default app;
