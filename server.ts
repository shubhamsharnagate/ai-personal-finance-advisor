/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import dotenv from 'dotenv';

dotenv.config();
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { 
  initDatabase, 
  findUserByEmail, 
  findUserById, 
  createUser, 
  getTransactions, 
  addTransaction, 
  deleteTransaction,
  hashPassword
} from './src/db';
import { generateAIAdvice, predictSavings } from './src/ai_advisor';

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());

// Simple Auth Middleware using custom Authorization headers for robustness under iframe proxy
const authMiddleware = async (req: any, res: express.Response, next: express.NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized access. Please login first.' });
  }
  
  const token = authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'Unauthorized access. Please login first.' });
  }

  try {
    const user = await findUserById(token);
    if (!user) {
      return res.status(401).json({ error: 'Session expired or invalid user.' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Authentication failed.' });
  }
};

// --- AUTH API ROUTES ---

// Registration
app.post('/api/auth/register', async (req: express.Request, res: express.Response) => {
  const { email, fullName, password } = req.body;
  if (!email || !fullName || !password) {
    return res.status(400).json({ error: 'All fields (email, fullName, password) are required.' });
  }

  try {
    const existing = await findUserByEmail(email);
    if (existing) {
      return res.status(400).json({ error: 'Email already registered. Please login.' });
    }

    const newUser = await createUser({ email, fullName, password });
    return res.json({ 
      success: true, 
      token: newUser.id, 
      user: newUser,
      message: 'Registration successful!' 
    });
  } catch (err: any) {
    console.error('Registration API error:', err);
    return res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

// Login
app.post('/api/auth/login', async (req: express.Request, res: express.Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    const user = await findUserByEmail(email);
    const hashedInput = hashPassword(password);
    if (!user || (user.password !== hashedInput && user.password !== password)) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }

    return res.json({
      success: true,
      token: user.id,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName
      },
      message: 'Login successful!'
    });
  } catch (err: any) {
    console.error('Login API error:', err);
    return res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

// Me (Verify token & get user profile)
app.get('/api/auth/me', authMiddleware, (req: any, res: express.Response) => {
  return res.json({ user: req.user });
});

// --- TRANSACTIONS API ROUTES ---

// Get all transactions
app.get('/api/transactions', authMiddleware, async (req: any, res: express.Response) => {
  try {
    const transactions = await getTransactions(req.user.id);
    return res.json({ transactions });
  } catch (err) {
    console.error('Fetch transactions error:', err);
    return res.status(500).json({ error: 'Failed to retrieve transactions.' });
  }
});

// Add a transaction
app.post('/api/transactions', authMiddleware, async (req: any, res: express.Response) => {
  const { type, amount, category, date, description } = req.body;
  if (!type || !amount || !category || !date) {
    return res.status(400).json({ error: 'Type, amount, category and date are required.' });
  }

  if (type !== 'income' && type !== 'expense') {
    return res.status(400).json({ error: 'Type must be either "income" or "expense".' });
  }

  const numericAmount = Number(amount);
  if (isNaN(numericAmount) || numericAmount <= 0) {
    return res.status(400).json({ error: 'Amount must be a positive number.' });
  }

  try {
    const newTx = await addTransaction({
      userId: req.user.id,
      type,
      amount: numericAmount,
      category,
      date,
      description: description || ''
    });
    return res.json({ success: true, transaction: newTx });
  } catch (err) {
    console.error('Add transaction error:', err);
    return res.status(500).json({ error: 'Failed to save transaction.' });
  }
});

// Delete a transaction
app.delete('/api/transactions/:id', authMiddleware, async (req: any, res: express.Response) => {
  const { id } = req.params;
  if (!id) {
    return res.status(400).json({ error: 'Transaction ID is required.' });
  }

  try {
    const deleted = await deleteTransaction(id, req.user.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Transaction not found or unauthorized.' });
    }
    return res.json({ success: true, message: 'Transaction deleted successfully.' });
  } catch (err) {
    console.error('Delete transaction error:', err);
    return res.status(500).json({ error: 'Failed to delete transaction.' });
  }
});

// --- AI & PREDICTION ROUTES ---

// Generate AI Personal Finance Advice
app.get('/api/ai/advice', authMiddleware, async (req: any, res: express.Response) => {
  try {
    const transactions = await getTransactions(req.user.id);
    const advice = await generateAIAdvice(transactions);
    return res.json(advice);
  } catch (err) {
    console.error('AI Advisor error:', err);
    return res.status(500).json({ error: 'Failed to compile AI insights.' });
  }
});

// Predict savings trends using linear regression
app.get('/api/ai/predict', authMiddleware, async (req: any, res: express.Response) => {
  try {
    const transactions = await getTransactions(req.user.id);
    const prediction = predictSavings(transactions);
    return res.json(prediction);
  } catch (err) {
    console.error('AI Prediction error:', err);
    return res.status(500).json({ error: 'Failed to process trend predictions.' });
  }
});

// Initialize database and start the server
async function startServer() {
  // Connect to DB (real MongoDB Atlas or fallback to local disk)
  await initDatabase();

  // Vite Integration
  if (process.env.NODE_ENV !== 'production') {
    console.log('[Dev Server] Mounting Vite dev middleware...');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    console.log('[Production Server] Serving compiled front-end static files...');
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server Status] Server is up and running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Startup Failure] Express server failed to initialize:', err);
});
