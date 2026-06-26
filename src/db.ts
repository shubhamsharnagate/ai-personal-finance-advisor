/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MongoClient, Db } from 'mongodb';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { User, Transaction } from './types.js';

// Password Hash Helper
export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

// Fallback JSON Database Path
const FALLBACK_DB_PATH = path.join(process.cwd(), 'database.json');

// MongoDB Connection State
let mongoClient: MongoClient | null = null;
let db: Db | null = null;

// Ensure local JSON DB file exists with valid initial structure
function ensureFallbackDb() {
  if (!fs.existsSync(FALLBACK_DB_PATH)) {
    fs.writeFileSync(
      FALLBACK_DB_PATH,
      JSON.stringify({ users: [], transactions: [] }, null, 2)
    );
  }
}

// Read from Fallback JSON DB
function readFallbackDb() {
  ensureFallbackDb();
  try {
    const data = fs.readFileSync(FALLBACK_DB_PATH, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error reading fallback database, resetting:', err);
    return { users: [], transactions: [] };
  }
}

// Write to Fallback JSON DB
function writeFallbackDb(data: any) {
  try {
    fs.writeFileSync(FALLBACK_DB_PATH, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error('Error writing to fallback database:', err);
  }
}

// Initialize Database connection
export async function initDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.log('[DB Status] MONGODB_URI not provided. Running in Local Mode with file database (database.json).');
    ensureFallbackDb();
    return false;
  }

  try {
    console.log('[DB Status] Attempting connection to MongoDB Atlas...');
    mongoClient = new MongoClient(uri);
    await mongoClient.connect();
    db = mongoClient.db('finance_db');
    console.log('[DB Status] Successfully connected to MongoDB Atlas (database: finance_db).');
    return true;
  } catch (err) {
    console.error('[DB Status] Failed to connect to MongoDB Atlas. Falling back to Local Mode.', err);
    ensureFallbackDb();
    return false;
  }
}

// User helper methods
export async function findUserByEmail(email: string): Promise<any | null> {
  const cleanEmail = email.toLowerCase().trim();
  if (db) {
    try {
      const user = await db.collection('users').findOne({ email: cleanEmail });
      if (user) {
        return {
          id: user._id.toString(),
          email: user.email,
          fullName: user.fullName,
          password: user.password,
        };
      }
      return null;
    } catch (e) {
      console.error('MongoDB findUserByEmail error:', e);
    }
  }

  // Local JSON Fallback
  const localDb = readFallbackDb();
  const found = localDb.users.find((u: any) => u.email === cleanEmail);
  return found || null;
}

export async function findUserById(id: string): Promise<any | null> {
  if (db) {
    try {
      // Find by MongoDB string id or ObjectId
      const { ObjectId } = await import('mongodb');
      let query: any;
      try {
        query = { _id: new ObjectId(id) };
      } catch {
        query = { _id: id as any };
      }
      const user = await db.collection('users').findOne(query);
      if (user) {
        return {
          id: user._id.toString(),
          email: user.email,
          fullName: user.fullName,
        };
      }
      return null;
    } catch (e) {
      console.error('MongoDB findUserById error:', e);
    }
  }

  // Local JSON Fallback
  const localDb = readFallbackDb();
  const found = localDb.users.find((u: any) => u.id === id);
  if (found) {
    const { password, ...userWithoutPassword } = found;
    return userWithoutPassword;
  }
  return null;
}

export async function createUser(userData: any): Promise<any> {
  const cleanUser = {
    email: userData.email.toLowerCase().trim(),
    fullName: userData.fullName,
    password: hashPassword(userData.password), // Safe SHA-256 Hashed Password
  };

  if (db) {
    try {
      const result = await db.collection('users').insertOne(cleanUser);
      return {
        id: result.insertedId.toString(),
        email: cleanUser.email,
        fullName: cleanUser.fullName,
      };
    } catch (e) {
      console.error('MongoDB createUser error:', e);
    }
  }

  // Local JSON Fallback
  const localDb = readFallbackDb();
  const newUser = {
    id: 'user_' + Date.now() + Math.random().toString(36).substr(2, 5),
    ...cleanUser,
  };
  localDb.users.push(newUser);
  writeFallbackDb(localDb);

  const { password, ...userWithoutPassword } = newUser;
  return userWithoutPassword;
}

// Transaction helper methods
export async function getTransactions(userId: string): Promise<Transaction[]> {
  if (db) {
    try {
      const items = await db.collection('transactions').find({ userId }).sort({ date: -1 }).toArray();
      return items.map((item) => ({
        id: item._id.toString(),
        userId: item.userId,
        type: item.type as 'income' | 'expense',
        amount: Number(item.amount),
        category: item.category,
        date: item.date,
        description: item.description || '',
      }));
    } catch (e) {
      console.error('MongoDB getTransactions error:', e);
    }
  }

  // Local JSON Fallback
  const localDb = readFallbackDb();
  const filtered = localDb.transactions.filter((t: any) => t.userId === userId);
  // Sort descending by date
  return filtered.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export async function addTransaction(data: Omit<Transaction, 'id'>): Promise<Transaction> {
  const transactionToSave = {
    userId: data.userId,
    type: data.type,
    amount: Number(data.amount),
    category: data.category,
    date: data.date,
    description: data.description || '',
  };

  if (db) {
    try {
      const result = await db.collection('transactions').insertOne(transactionToSave);
      return {
        id: result.insertedId.toString(),
        ...transactionToSave,
      };
    } catch (e) {
      console.error('MongoDB addTransaction error:', e);
    }
  }

  // Local JSON Fallback
  const localDb = readFallbackDb();
  const newTransaction = {
    id: 'tx_' + Date.now() + Math.random().toString(36).substr(2, 5),
    ...transactionToSave,
  };
  localDb.transactions.push(newTransaction);
  writeFallbackDb(localDb);
  return newTransaction;
}

export async function deleteTransaction(id: string, userId: string): Promise<boolean> {
  if (db) {
    try {
      const { ObjectId } = await import('mongodb');
      let query: any;
      try {
        query = { _id: new ObjectId(id), userId };
      } catch {
        query = { _id: id as any, userId };
      }
      const result = await db.collection('transactions').deleteOne(query);
      return result.deletedCount > 0;
    } catch (e) {
      console.error('MongoDB deleteTransaction error:', e);
    }
  }

  // Local JSON Fallback
  const localDb = readFallbackDb();
  const initialLength = localDb.transactions.length;
  localDb.transactions = localDb.transactions.filter(
    (t: any) => !(t.id === id && t.userId === userId)
  );
  writeFallbackDb(localDb);
  return localDb.transactions.length < initialLength;
}
