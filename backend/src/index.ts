import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import 'express-async-errors';
import dotenv from 'dotenv';

import authRoutes from './routes/auth';
import matterRoutes from './routes/matters';
import documentRoutes from './routes/documents';
import userRoutes from './routes/users';
import taskRoutes from './routes/tasks';
import timeEntryRoutes from './routes/timeEntries';

import { authenticateToken } from './middleware/auth';
import { errorHandler } from './middleware/errorHandler';

dotenv.config();

const app: Express = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Public routes
app.use('/api/auth', authRoutes);

// Protected routes
app.use('/api/users', authenticateToken, userRoutes);
app.use('/api/matters', authenticateToken, matterRoutes);
app.use('/api/documents', authenticateToken, documentRoutes);
app.use('/api/tasks', authenticateToken, taskRoutes);
app.use('/api/time-entries', authenticateToken, timeEntryRoutes);

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({ error: 'Not Found' });
});

// Error handler
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`✓ Server running on http://localhost:${PORT}`);
});

export default app;
