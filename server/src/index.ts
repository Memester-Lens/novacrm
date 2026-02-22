import express from 'express';
import cors from 'cors';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'fs';
import { initializeDatabase } from './db/connection.js';
import { authRouter } from './routes/auth.js';
import { accountsRouter } from './routes/accounts.js';
import { contactsRouter } from './routes/contacts.js';
import { opportunitiesRouter } from './routes/opportunities.js';
import { dashboardRouter } from './routes/dashboard.js';
import { errorHandler } from './middleware/errorHandler.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = parseInt(process.env.PORT || '3001', 10);
const isProduction = process.env.NODE_ENV === 'production';

// Middleware
app.use(cors({ origin: isProduction ? false : 'http://localhost:5173', credentials: true }));
app.use(express.json());

// Routes
app.use('/api/auth', authRouter);
app.use('/api/accounts', accountsRouter);
app.use('/api/contacts', contactsRouter);
app.use('/api/opportunities', opportunitiesRouter);
app.use('/api/dashboard', dashboardRouter);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handler for API routes
app.use(errorHandler);

// In production, serve the built client files
const clientDistPath = resolve(__dirname, '../../client/dist');
if (isProduction && existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  // SPA fallback — serve index.html for any non-API route
  app.get('*', (_req, res) => {
    res.sendFile(resolve(clientDistPath, 'index.html'));
  });
  console.log(`Serving client from ${clientDistPath}`);
}

// Initialize database and start server
initializeDatabase();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`NovaCRM server running on http://localhost:${PORT}`);
});

export { app };
