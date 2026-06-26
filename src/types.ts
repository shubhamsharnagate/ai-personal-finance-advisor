/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface User {
  id: string;
  email: string;
  fullName: string;
}

export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  category: string;
  date: string; // ISO string or YYYY-MM-DD
  description: string;
}

export interface AIAdviceResponse {
  warning: string | null;
  savingsStatus: string;
  recommendations: string[];
}

export interface PredictionDataPoint {
  month: string;
  savings: number;
}

export interface PredictionResponse {
  dataPoints: PredictionDataPoint[];
  predictedSavings: number;
  slope: number;
  intercept: number;
  equation: string;
  message: string;
}
