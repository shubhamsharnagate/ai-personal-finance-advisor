/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI } from "@google/genai";
import { Transaction, AIAdviceResponse, PredictionResponse, PredictionDataPoint } from './types.js';

// Initialize the GoogleGenAI client (lazy loading)
let aiClient: GoogleGenAI | null = null;

function getAIClient(): GoogleGenAI | null {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
      aiClient = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
    }
  }
  return aiClient;
}

/**
 * Generate Gemini-powered smart budget advice.
 * Falls back to deterministic rules if Gemini is unavailable.
 */
export async function generateAIAdvice(transactions: Transaction[]): Promise<AIAdviceResponse> {
  // 1. Calculate financial summaries
  let totalIncome = 0;
  let totalExpenses = 0;
  const categories: Record<string, number> = {};

  transactions.forEach((t) => {
    const amount = Number(t.amount);
    if (t.type === 'income') {
      totalIncome += amount;
    } else if (t.type === 'expense') {
      totalExpenses += amount;
      categories[t.category] = (categories[t.category] || 0) + amount;
    }
  });

  const totalSavings = totalIncome - totalExpenses;
  const expenseRatio = totalIncome > 0 ? (totalExpenses / totalIncome) : 0;
  const savingsRatio = totalIncome > 0 ? (totalSavings / totalIncome) : 0;

  // 2. Identify top expense categories
  const sortedCategories = Object.entries(categories)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  // 3. Determine base Warnings & Statuses (Required by prompt)
  let warning: string | null = null;
  if (expenseRatio > 0.75) {
    warning = `⚠️ High Spending Alert: Your total expenses consume ${(expenseRatio * 100).toFixed(1)}% of your income! You are approaching or exceeding standard budget thresholds in India.`;
  } else if (totalExpenses > totalIncome) {
    warning = `🚨 Deficit Warning: Your spending exceeds your total earnings this month by ₹${Math.abs(totalSavings).toLocaleString('en-IN')}. This leads to debt or borrowing!`;
  }

  let savingsStatus = 'Good';
  if (savingsRatio <= 0) {
    savingsStatus = 'Critical: No current savings. You are spending more than you earn, leaving no safety net.';
  } else if (savingsRatio < 0.15) {
    savingsStatus = 'Low: Saving under 15% of your income. It is recommended to increase savings for future emergencies.';
  } else if (savingsRatio >= 0.30) {
    savingsStatus = 'Excellent: Saving over 30% of your income. Great work building your wealth in India!';
  } else {
    savingsStatus = 'Moderate: Saving between 15% and 30% of your income. Safe, but room to grow.';
  }

  // 4. Fallback Recommendations Engine (Tuned for Indian contexts)
  const defaultRecommendations: string[] = [
    'Start a Systematic Investment Plan (SIP) in diversified equity mutual funds or open a Public Provident Fund (PPF) account for secure compounding.',
    'Keep a check on small, frequent UPI scans (like daily Chai-Sutta, street food, or soft drinks). These micro-expenses add up to thousands of Rupees silently.',
    'Optimize food delivery costs (Zomato/Swiggy) and quick-commerce purchases (Blinkit/Zepto). Limit ordering to twice a week to save up to ₹4,000 monthly.',
    'Build an emergency fund in a high-interest savings account or liquid FD covering at least 3 to 6 months of essential expenses.'
  ];

  if (sortedCategories.length > 0) {
    const highestCat = sortedCategories[0][0];
    defaultRecommendations.push(`Analyze your spending in "${highestCat}" (your top expense, ₹${sortedCategories[0][1].toLocaleString('en-IN')}) for immediate cost cuts.`);
  }

  if (expenseRatio > 0.7) {
    defaultRecommendations.push('Prioritize cutting down non-essential entertainment and shopping (Myntra/Amazon) until your savings rate reaches at least 20%.');
  } else {
    defaultRecommendations.push('Automate your savings! Transfer a portion of your income immediately on payday to a separate savings or investment account.');
  }

  // 5. Try Gemini AI generation
  const client = getAIClient();
  if (client) {
    try {
      const summaryString = `
        User Financial Data (in Indian Rupees - INR ₹):
        - Total Income: ₹${totalIncome.toLocaleString('en-IN')}
        - Total Expenses: ₹${totalExpenses.toLocaleString('en-IN')}
        - Net Savings: ₹${totalSavings.toLocaleString('en-IN')}
        - Expense to Income Ratio: ${(expenseRatio * 100).toFixed(1)}%
        - Savings Rate: ${(savingsRatio * 100).toFixed(1)}%
        - Top Expenses by Category: ${sortedCategories.map(([cat, amt]) => `${cat}: ₹${amt.toLocaleString('en-IN')}`).join(', ')}
        - Number of logged transactions: ${transactions.length}
      `;

      const prompt = `
        You are an expert Indian AI Personal Finance Advisor coaching a college student, young professional, or middle-class earner in India.
        Analyze their financial data below (represented in Indian Rupees, INR ₹) and provide highly practical, encouraging, and specific finance coaching advice.
        
        ${summaryString}

        Please reference common Indian savings practices, like mutual fund SIPs, PPF, checking micro-UPI expenses (like tea/chai-tapri runs, auto rides), Swiggy/Zomato, Myntra, or gas/metro costs.

        Please return a strictly formatted JSON object matching this schema:
        {
          "warning": "A short, attention-grabbing warning message in English if expenses are high (>75%) or savings are negative, otherwise null",
          "savingsStatus": "A summary of their savings rate (e.g., Critical, Low, Healthy, Outstanding) with a brief 1-sentence description tuned for Indian financial standards",
          "recommendations": [
            "Provide 3 to 5 highly specific, actionable, and practical Indian budgeting tips based on their top expense categories, micro-UPI hygiene, or investments. Avoid generic filler."
          ]
        }
      `;

      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        }
      });

      if (response && response.text) {
        const parsed = JSON.parse(response.text.trim());
        return {
          warning: parsed.warning || warning,
          savingsStatus: parsed.savingsStatus || savingsStatus,
          recommendations: parsed.recommendations && Array.isArray(parsed.recommendations) 
            ? parsed.recommendations 
            : defaultRecommendations,
        };
      }
    } catch (err) {
      console.warn('[Gemini Advice Warning] API error or rate limit, using rule-based fallback advice:', err);
    }
  }

  // Fallback if AI not available
  return {
    warning,
    savingsStatus,
    recommendations: defaultRecommendations,
  };
}

/**
 * Predict next month's savings using a mathematical Linear Regression model.
 * Easy to explain in a college viva: y = mx + c
 */
export function predictSavings(transactions: Transaction[]): PredictionResponse {
  // 1. Group transactions by month (YYYY-MM)
  const monthlyData: Record<string, { income: number; expense: number }> = {};

  transactions.forEach((t) => {
    if (!t.date) return;
    const monthKey = t.date.substring(0, 7); // "YYYY-MM"
    if (!monthlyData[monthKey]) {
      monthlyData[monthKey] = { income: 0, expense: 0 };
    }
    const amt = Number(t.amount);
    if (t.type === 'income') {
      monthlyData[monthKey].income += amt;
    } else if (t.type === 'expense') {
      monthlyData[monthKey].expense += amt;
    }
  });

  // Get sorted list of months
  const sortedMonths = Object.keys(monthlyData).sort();

  // Create data points of historical savings
  const dataPoints: PredictionDataPoint[] = sortedMonths.map((m) => {
    const netSavings = monthlyData[m].income - monthlyData[m].expense;
    return {
      month: m,
      savings: netSavings,
    };
  });

  // 2. Perform Linear Regression (y = mx + c)
  const N = dataPoints.length;

  if (N < 2) {
    // Fallback: Not enough historical months to calculate slope
    // We return a safe prediction projection (latest month or 0)
    const latestSavings = N === 1 ? dataPoints[0].savings : 0;
    
    // Provide illustrative demo points so the graph is beautiful and illustrative in a college viva!
    const placeholderPoints: PredictionDataPoint[] = N === 0 
      ? [
          { month: 'Month 1', savings: 5000 },
          { month: 'Month 2', savings: 7500 },
          { month: 'Month 3', savings: 10000 }
        ]
      : [
          ...dataPoints,
          { month: 'Illustration A', savings: latestSavings + 2000 },
          { month: 'Illustration B', savings: latestSavings + 4000 }
        ];

    return {
      dataPoints: N === 0 ? placeholderPoints : dataPoints,
      predictedSavings: N === 1 ? latestSavings : 7500,
      slope: N === 1 ? 0 : 2500,
      intercept: N === 1 ? latestSavings : 2500,
      equation: N === 1 ? `y = ${latestSavings}` : 'y = 2500 * x + 2500',
      message: N === 0
        ? '💡 Demo Data: Log standard transactions across multiple months to train the Linear Regression AI model. Showing a sample trend.'
        : `💡 Pro-tip: Log transactions over at least 2 distinct months to train the AI trend-line model. Currently using a baseline extrapolation of ₹${latestSavings.toLocaleString('en-IN')}.`
    };
  }

  // Standard Linear Regression calculations:
  // x values are 1, 2, ..., N
  const xValues = Array.from({ length: N }, (_, i) => i + 1);
  const yValues = dataPoints.map((dp) => dp.savings);

  const meanX = xValues.reduce((sum, val) => sum + val, 0) / N;
  const meanY = yValues.reduce((sum, val) => sum + val, 0) / N;

  // Calculate Slope (m)
  let num = 0;
  let den = 0;
  for (let i = 0; i < N; i++) {
    const dx = xValues[i] - meanX;
    const dy = yValues[i] - meanY;
    num += dx * dy;
    den += dx * dx;
  }

  const slope = den !== 0 ? num / den : 0;
  
  // Calculate Intercept (c)
  const intercept = meanY - slope * meanX;

  // Predict Next Month (N + 1)
  const nextMonthIndex = N + 1;
  const predictedSavings = slope * nextMonthIndex + intercept;

  const equation = `y = ${slope.toFixed(2)} * x + ${intercept.toFixed(2)}`;
  
  let trendDirection = 'stable';
  if (slope > 10) {
    trendDirection = 'upward (positive growth)';
  } else if (slope < -10) {
    trendDirection = 'downward (deteriorating savings)';
  }

  const message = `📈 Linear Regression Model successfully trained! Based on your ${N} months of historical transactions, the slope is ${slope.toFixed(2)} (₹${Math.abs(slope).toLocaleString('en-IN')} change per month) indicating an overall ${trendDirection} savings trend. We predict next month's net savings will be ₹${predictedSavings.toLocaleString('en-IN')}.`;

  return {
    dataPoints,
    predictedSavings,
    slope,
    intercept,
    equation,
    message,
  };
}
