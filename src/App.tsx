/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  PlusCircle, 
  Trash2, 
  LogOut, 
  PieChart as PieIcon, 
  Activity, 
  BrainCircuit, 
  AlertTriangle, 
  Calendar, 
  FileText, 
  CheckCircle,
  Database,
  RefreshCw,
  Search,
  User as UserIcon,
  HelpCircle,
  Smartphone,
  Wallet,
  Globe,
  Languages
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  PieChart, 
  Pie, 
  Cell,
  LineChart,
  Line,
  CartesianGrid
} from 'recharts';
import { translations, Language, getCategoryTranslation } from './translations';
import { User, Transaction, AIAdviceResponse, PredictionResponse } from './types';

export default function App() {
  // Localization state
  const [lang, setLang] = useState<Language>('en');
  const t = translations[lang];

  // Authentication States
  const [isLoginView, setIsLoginView] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  
  // Auth Form Fields
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Password Strength State
  const [pwdStrength, setPwdStrength] = useState<{ score: number; label: string; color: string }>({
    score: 0,
    label: '',
    color: 'bg-slate-200'
  });

  // Dashboard Data States
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [aiAdvice, setAiAdvice] = useState<AIAdviceResponse | null>(null);
  const [prediction, setPrediction] = useState<PredictionResponse | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [predictLoading, setPredictLoading] = useState(false);

  // New Transaction Form Fields
  const [txType, setTxType] = useState<'income' | 'expense'>('expense');
  const [txAmount, setTxAmount] = useState('');
  const [txCategory, setTxCategory] = useState('Food & Chai');
  const [txDate, setTxDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [txDescription, setTxDescription] = useState('');
  const [txFormError, setTxFormError] = useState<string | null>(null);
  const [txFormSuccess, setTxFormSuccess] = useState<string | null>(null);
  const [txAdding, setTxAdding] = useState(false);

  // Search & Filter
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');

  // Real-time password strength analyzer (for strong user authentication)
  useEffect(() => {
    if (!password) {
      setPwdStrength({ score: 0, label: '', color: 'bg-slate-200' });
      return;
    }

    let score = 0;
    if (password.length >= 6) score += 1;
    if (password.length >= 10) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;

    let label = t.pwdStrengthWeak;
    let color = 'bg-rose-500';

    if (score >= 4) {
      label = t.pwdStrengthStrong;
      color = 'bg-emerald-500';
    } else if (score >= 2) {
      label = t.pwdStrengthMedium;
      color = 'bg-amber-500';
    }

    setPwdStrength({ score, label, color });
  }, [password, lang]);

  // Load user from local storage on mount
  useEffect(() => {
    const savedToken = localStorage.getItem('advisor_token');
    const savedUser = localStorage.getItem('advisor_user');
    const savedLang = localStorage.getItem('advisor_lang') as Language;
    
    if (savedLang) {
      setLang(savedLang);
    }
    
    if (savedToken && savedUser) {
      setToken(savedToken);
      try {
        setCurrentUser(JSON.parse(savedUser));
      } catch {
        // Clear corrupt profile
        localStorage.removeItem('advisor_token');
        localStorage.removeItem('advisor_user');
      }
    }
  }, []);

  // Update saved language
  const handleLanguageChange = (newLang: Language) => {
    setLang(newLang);
    localStorage.setItem('advisor_lang', newLang);
  };

  // Fetch dashboard data when currentUser changes
  useEffect(() => {
    if (currentUser && token) {
      fetchTransactions();
    }
  }, [currentUser, token]);

  // Handle Fetch Transactions
  const fetchTransactions = async () => {
    if (!token) return;
    setDataLoading(true);
    try {
      const res = await fetch('/api/transactions', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok) {
        setTransactions(data.transactions || []);
        // Trigger background advice and prediction fetches
        fetchAIAdvice(data.transactions || []);
        fetchPrediction(data.transactions || []);
      } else {
        console.error('Failed to load transactions:', data.error);
        if (res.status === 401) {
          handleLogout();
          alert(t.unauthorizedMsg);
        }
      }
    } catch (err) {
      console.error('Error fetching transactions:', err);
    } finally {
      setDataLoading(false);
    }
  };

  // Fetch AI Advice
  const fetchAIAdvice = async (currentTxList?: Transaction[]) => {
    if (!token) return;
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/advice', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok) {
        setAiAdvice(data);
      } else {
        console.error('AI Advice failed:', data.error);
      }
    } catch (err) {
      console.error('Error fetching AI advice:', err);
    } finally {
      setAiLoading(false);
    }
  };

  // Fetch Forecast Prediction
  const fetchPrediction = async (currentTxList?: Transaction[]) => {
    if (!token) return;
    setPredictLoading(true);
    try {
      const res = await fetch('/api/ai/predict', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok) {
        setPrediction(data);
      } else {
        console.error('Prediction failed:', data.error);
      }
    } catch (err) {
      console.error('Error fetching prediction:', err);
    } finally {
      setPredictLoading(false);
    }
  };

  // Email format validation helper
  const isValidEmail = (inputEmail: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(inputEmail);
  };

  // Handle Login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);

    if (!email || !password) {
      setAuthError(t.validationErrorAllFields);
      return;
    }

    if (!isValidEmail(email)) {
      setAuthError(t.validationErrorEmail);
      return;
    }

    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (res.ok) {
        setToken(data.token);
        setCurrentUser(data.user);
        localStorage.setItem('advisor_token', data.token);
        localStorage.setItem('advisor_user', JSON.stringify(data.user));
      } else {
        setAuthError(data.error || 'Login failed. Please verify credentials.');
      }
    } catch (err) {
      setAuthError('Server connection failed. Try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Handle Registration
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);

    if (!email || !fullName || !password) {
      setAuthError(t.validationErrorAllFields);
      return;
    }

    if (!isValidEmail(email)) {
      setAuthError(t.validationErrorEmail);
      return;
    }

    if (password.length < 6) {
      setAuthError(t.validationErrorPwdLength);
      return;
    }

    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, fullName, password })
      });
      const data = await res.json();
      if (res.ok) {
        setToken(data.token);
        setCurrentUser(data.user);
        localStorage.setItem('advisor_token', data.token);
        localStorage.setItem('advisor_user', JSON.stringify(data.user));
      } else {
        setAuthError(data.error || 'Registration failed.');
      }
    } catch (err) {
      setAuthError('Server connection failed. Try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Quick Demo Account Seeder
  const handleDemoLogin = async () => {
    setAuthLoading(true);
    setAuthError(null);
    
    const demoEmail = 'student_demo@advisor.ai';
    const demoPass = 'secure_viva_pwd_101';
    const demoName = 'Shubham Sharnagate';

    try {
      let loginRes = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: demoEmail, password: demoPass })
      });

      let loginData = await loginRes.json();

      if (!loginRes.ok) {
        const registerRes = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: demoEmail, fullName: demoName, password: demoPass })
        });
        const registerData = await registerRes.json();

        if (registerRes.ok) {
          loginRes = registerRes;
          loginData = registerData;

          const seededTransactions = [
            // March 2026
            { type: 'income', amount: 50000, category: 'Salary', date: '2026-03-01', description: 'Tech Internship Stipend' },
            { type: 'expense', amount: 12000, category: 'Rent', date: '2026-03-02', description: 'Hostel PG Rent / Electricity' },
            { type: 'expense', amount: 6500, category: 'Food & Chai', date: '2026-03-05', description: 'Daily Chai, Hostel Mess & Swiggy' },
            { type: 'expense', amount: 1500, category: 'Utilities & Recharge', date: '2026-03-10', description: 'Jio Fiber & Mobile Recharge' },
            { type: 'expense', amount: 3500, category: 'Shopping & Myntra', date: '2026-03-15', description: 'Jeans & Shirts from Myntra' },
            { type: 'expense', amount: 2000, category: 'Auto & Commute', date: '2026-03-20', description: 'Metro Smartcard & Auto-rickshaw' },

            // April 2026
            { type: 'income', amount: 50000, category: 'Salary', date: '2026-04-01', description: 'Tech Internship Stipend' },
            { type: 'expense', amount: 12000, category: 'Rent', date: '2026-04-02', description: 'Hostel PG Rent / Electricity' },
            { type: 'expense', amount: 5800, category: 'Food & Chai', date: '2026-04-06', description: 'Mess fees & evening tea/samosa' },
            { type: 'expense', amount: 1500, category: 'Utilities & Recharge', date: '2026-04-12', description: 'Recharges & OTT subscription' },
            { type: 'expense', amount: 1800, category: 'Auto & Commute', date: '2026-04-18', description: 'Uber Moto & local transport' },
            { type: 'expense', amount: 1200, category: 'Medical', date: '2026-04-22', description: 'Cough syrup & doctor consult' },

            // May 2026
            { type: 'income', amount: 50000, category: 'Salary', date: '2026-05-01', description: 'Tech Internship Stipend' },
            { type: 'income', amount: 12000, category: 'Freelance', date: '2026-05-15', description: 'WordPress website UI Gig' },
            { type: 'expense', amount: 12000, category: 'Rent', date: '2026-05-02', description: 'Hostel PG Rent / Electricity' },
            { type: 'expense', amount: 7200, category: 'Food & Chai', date: '2026-05-07', description: 'Dhaba dinners & Zomato orders' },
            { type: 'expense', amount: 1500, category: 'Utilities & Recharge', date: '2026-05-11', description: 'WiFi Bill' },
            { type: 'expense', amount: 8500, category: 'Shopping & Myntra', date: '2026-05-20', description: 'Birthday shopping & gift' },

            // June 2026
            { type: 'income', amount: 55000, category: 'Salary', date: '2026-06-01', description: 'Stipend Hiked for Performance' },
            { type: 'expense', amount: 12000, category: 'Rent', date: '2026-06-02', description: 'Hostel PG Rent' },
            { type: 'expense', amount: 6200, category: 'Food & Chai', date: '2026-06-08', description: 'Hostel canteen & daily tapri chai' },
            { type: 'expense', amount: 1500, category: 'Utilities & Recharge', date: '2026-06-11', description: 'Broadband Bill' },
            { type: 'expense', amount: 2200, category: 'Entertainment', date: '2026-06-15', description: 'Spider-man movie at PVR & snacks' },
            { type: 'expense', amount: 4500, category: 'Shopping & Myntra', date: '2026-06-21', description: 'Ajio casual shoes' },
          ];

          for (const tx of seededTransactions) {
            await fetch('/api/transactions', {
              method: 'POST',
              headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${registerData.token}`
              },
              body: JSON.stringify(tx)
            });
          }
        } else {
          setAuthError('Demo account setup failed: ' + registerData.error);
          setAuthLoading(false);
          return;
        }
      }

      setToken(loginData.token);
      setCurrentUser(loginData.user);
      localStorage.setItem('advisor_token', loginData.token);
      localStorage.setItem('advisor_user', JSON.stringify(loginData.user));
    } catch (err) {
      console.error(err);
      setAuthError('Failed to initialize demo data.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Handle Logout
  const handleLogout = () => {
    setToken(null);
    setCurrentUser(null);
    setTransactions([]);
    setAiAdvice(null);
    setPrediction(null);
    localStorage.removeItem('advisor_token');
    localStorage.removeItem('advisor_user');
  };

  // Add Transaction Form Submit
  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    setTxFormError(null);
    setTxFormSuccess(null);

    if (!txAmount || isNaN(Number(txAmount)) || Number(txAmount) <= 0) {
      setTxFormError('कृपया वैध रक्कम प्रविष्ट करा / Please enter a valid amount.');
      return;
    }
    if (!txCategory) {
      setTxFormError('कृपया वर्गवारी निवडा / Please select a category.');
      return;
    }
    if (!txDate) {
      setTxFormError('कृपया तारीख निवडा / Please select a date.');
      return;
    }

    setTxAdding(true);
    try {
      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          type: txType,
          amount: Number(txAmount),
          category: txCategory,
          date: txDate,
          description: txDescription
        })
      });
      const data = await res.json();
      if (res.ok) {
        setTxFormSuccess('लेनदेन यशस्वीरित्या नोंदवला गेला! / Transaction recorded!');
        setTxAmount('');
        setTxDescription('');
        fetchTransactions();
      } else {
        setTxFormError(data.error || 'Failed to record transaction.');
      }
    } catch (err) {
      setTxFormError('Server connection error.');
    } finally {
      setTxAdding(false);
    }
  };

  // Delete Transaction
  const handleDeleteTransaction = async (id: string) => {
    if (!confirm(t.deleteConfirm)) return;
    try {
      const res = await fetch(`/api/transactions/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        fetchTransactions();
      } else {
        alert('Could not delete transaction.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Sync category selection when toggle type shifts
  useEffect(() => {
    if (txType === 'income') {
      setTxCategory('Salary');
    } else {
      setTxCategory('Food & Chai');
    }
  }, [txType]);

  // Financial calculations
  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, val) => sum + Number(val.amount), 0);

  const totalExpense = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, val) => sum + Number(val.amount), 0);

  const netSavings = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? (netSavings / totalIncome) * 100 : 0;

  // Filter transactions
  const filteredTransactions = transactions.filter((t) => {
    const matchesSearch = 
      t.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.description.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesType = 
      filterType === 'all' || 
      t.type === filterType;

    return matchesSearch && matchesType;
  });

  // Recharts: category summaries
  const categorySummary: Record<string, number> = {};
  transactions
    .filter(t => t.type === 'expense')
    .forEach((t) => {
      categorySummary[t.category] = (categorySummary[t.category] || 0) + Number(t.amount);
    });

  const pieData = Object.entries(categorySummary).map(([name, value]) => ({
    name: getCategoryTranslation(name, lang),
    value
  }));

  const COLORS = [
    '#1e293b', // Deep Slate
    '#0d9488', // Teal
    '#2563eb', // Royal Blue
    '#ea580c', // Orange
    '#7c3aed', // Purple
    '#db2777', // Pink
    '#059669', // Emerald
    '#b45309', // Amber
    '#475569'  // Steel Gray
  ];

  // Recharts: MoM Side-by-Side Incomes vs Expenses
  const monthlyAggregates: Record<string, { month: string; Income: number; Expenses: number }> = {};
  transactions.forEach((t) => {
    const dateObj = new Date(t.date);
    const monthLabel = dateObj.toLocaleDateString(lang === 'en' ? 'en-US' : lang === 'hi' ? 'hi-IN' : 'mr-IN', { month: 'short', year: 'numeric' });
    if (!monthlyAggregates[monthLabel]) {
      monthlyAggregates[monthLabel] = { month: monthLabel, Income: 0, Expenses: 0 };
    }
    const amt = Number(t.amount);
    if (t.type === 'income') {
      monthlyAggregates[monthLabel].Income += amt;
    } else {
      monthlyAggregates[monthLabel].Expenses += amt;
    }
  });

  const barData = Object.values(monthlyAggregates).reverse();

  // Indian Rupee currency format helper
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', { 
      style: 'currency', 
      currency: 'INR', 
      maximumFractionDigits: 0 
    }).format(val);
  };

  // Indian Category Emojis
  const getCategoryEmoji = (cat: string) => {
    switch (cat) {
      case 'Salary': return '💼';
      case 'Freelance': return '💻';
      case 'Pocket Money': return '🪙';
      case 'Food & Chai': return '☕';
      case 'Rent': return '🏠';
      case 'Utilities & Recharge': return '⚡';
      case 'Entertainment': return '🎬';
      case 'Auto & Commute': return '🚗';
      case 'Shopping & Myntra': return '🛍️';
      case 'College Fees': return '🎓';
      case 'Medical': return '🏥';
      default: return '💵';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans antialiased selection:bg-teal-100 selection:text-teal-900">
      
      {/* GLOBAL HIGH-CONTRAST TOP BAR FOR LANGUAGE SELECTOR */}
      <div className="bg-slate-900 text-slate-300 px-4 py-2 border-b border-slate-800 text-xs flex justify-between items-center z-50">
        <div className="flex items-center gap-1.5 font-medium tracking-tight">
          <Globe className="w-3.5 h-3.5 text-teal-400" />
          <span>{t.vivaBanner}</span>
        </div>
        <div className="flex items-center gap-2">
          <Languages className="w-3.5 h-3.5 text-teal-400" />
          <span className="font-semibold hidden sm:inline mr-1">भाषा (Language):</span>
          <div className="flex bg-slate-800 p-0.5 rounded-lg border border-slate-700">
            <button 
              id="lang-en"
              onClick={() => handleLanguageChange('en')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${lang === 'en' ? 'bg-slate-100 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              English
            </button>
            <button 
              id="lang-hi"
              onClick={() => handleLanguageChange('hi')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${lang === 'hi' ? 'bg-slate-100 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              हिंदी
            </button>
            <button 
              id="lang-mr"
              onClick={() => handleLanguageChange('mr')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${lang === 'mr' ? 'bg-slate-100 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              मराठी
            </button>
          </div>
        </div>
      </div>

      {!currentUser ? (
        // --- PREMIUM SOLID AUTHENTICATION INTERFACE (No AI-generative sparkles/glows) ---
        <div id="auth-screen" className="flex-1 flex flex-col justify-center items-center px-4 py-12 bg-slate-100">
          <div className="w-full max-w-md">
            
            {/* Plain professional corporate brand */}
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center p-3 bg-white rounded-2xl mb-4 border border-slate-200 shadow-sm">
                <BrainCircuit className="w-8 h-8 text-slate-900" />
              </div>
              <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                {t.title}
              </h1>
              <p className="text-slate-500 mt-2 text-sm max-w-sm mx-auto font-normal leading-relaxed">
                {t.subtitle}
              </p>
            </div>

            {/* Solid light-gray high-contrast Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 shadow-md">
              <div className="flex border-b border-slate-100 mb-6 pb-1">
                <button 
                  id="tab-login"
                  onClick={() => { setIsLoginView(true); setAuthError(null); }}
                  className={`flex-1 text-center pb-3 text-xs font-bold uppercase tracking-wider transition ${isLoginView ? 'text-slate-950 border-b-2 border-slate-950' : 'text-slate-400 hover:text-slate-600'}`}
                >
                  {t.loginTab}
                </button>
                <button 
                  id="tab-register"
                  onClick={() => { setIsLoginView(false); setAuthError(null); }}
                  className={`flex-1 text-center pb-3 text-xs font-bold uppercase tracking-wider transition ${!isLoginView ? 'text-slate-950 border-b-2 border-slate-950' : 'text-slate-400 hover:text-slate-600'}`}
                >
                  {t.signupTab}
                </button>
              </div>

              {authError && (
                <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-lg flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-rose-500" />
                  <span className="font-medium">{authError}</span>
                </div>
              )}

              <form onSubmit={isLoginView ? handleLogin : handleRegister} className="space-y-4">
                {!isLoginView && (
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">{t.nameLabel}</label>
                    <input 
                      id="reg-fullname"
                      type="text" 
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={t.namePlholder}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-slate-800 focus:bg-white rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition"
                      required
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">{t.emailLabel}</label>
                  <input 
                    id="auth-email"
                    type="email" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.emailPlholder}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-slate-800 focus:bg-white rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition"
                    required
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">{t.passwordLabel}</label>
                    {password && (
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        {pwdStrength.label}
                      </span>
                    )}
                  </div>
                  <input 
                    id="auth-password"
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t.passwordPlholder}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-slate-800 focus:bg-white rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition"
                    required
                  />
                  {/* Dynamic Password Strength Visualizer */}
                  {password && (
                    <div className="mt-2 flex gap-1 h-1.5 w-full rounded bg-slate-100 overflow-hidden">
                      <div className={`h-full transition-all duration-300 ${pwdStrength.color}`} style={{ width: `${(pwdStrength.score / 5) * 100}%` }}></div>
                    </div>
                  )}
                </div>

                <button
                  id="auth-submit"
                  type="submit"
                  disabled={authLoading}
                  className="w-full bg-slate-900 hover:bg-slate-850 active:bg-slate-950 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm rounded-xl py-3 mt-2 cursor-pointer transition flex items-center justify-center gap-2"
                >
                  {authLoading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      {t.processing}
                    </>
                  ) : (
                    isLoginView ? t.signInBtn : t.signUpBtn
                  )}
                </button>
              </form>

              {/* Secure Quick login button */}
              <div className="relative my-6 text-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200"></div>
                </div>
                <span className="relative bg-white px-3 text-[10px] text-slate-400 font-bold uppercase tracking-wider">Secure Assessment</span>
              </div>

              <button
                id="btn-demo"
                onClick={handleDemoLogin}
                disabled={authLoading}
                className="w-full bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200 font-semibold text-sm rounded-xl py-3 cursor-pointer transition flex items-center justify-center gap-2"
              >
                <Activity className="w-4 h-4 text-teal-600" />
                {t.demoBtn}
              </button>
            </div>

            {/* Academic Credentials Section */}
            <div className="text-center mt-6 text-[11px] text-slate-400 max-w-sm mx-auto font-medium">
              <span>{t.desc}</span>
            </div>
          </div>
        </div>
      ) : (
        // --- PRIMARY SYSTEM DASHBOARD VIEW ---
        <div id="dashboard-container" className="flex-1 flex flex-col bg-slate-100">
          
          {/* Main Professional Sticky Header */}
          <header className="sticky top-0 z-45 bg-white border-b border-slate-200 px-4 py-3.5 shadow-sm">
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
              
              {/* Clean Human-like Brand Label */}
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-slate-900 text-white rounded-xl">
                  <BrainCircuit className="w-5.5 h-5.5" />
                </div>
                <div>
                  <h1 className="text-base font-extrabold text-slate-900 tracking-tight font-display">{t.title}</h1>
                  <p className="text-[10px] text-slate-500 font-semibold tracking-normal hidden md:block">
                    {t.subtitle}
                  </p>
                </div>
              </div>

              {/* Status and Action bar */}
              <div className="flex items-center gap-3">
                {/* Micro clean logged-in profile bar */}
                <div className="flex items-center gap-2 px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="w-6.5 h-6.5 rounded-lg bg-slate-200 text-slate-700 flex items-center justify-center text-xs font-bold uppercase border border-slate-300">
                    {currentUser.fullName ? currentUser.fullName.charAt(0) : 'U'}
                  </div>
                  <span id="user-display" className="text-xs font-bold text-slate-800">
                    {currentUser.fullName}
                  </span>
                </div>

                <div className="h-5 w-[1px] bg-slate-200"></div>

                <button 
                  id="btn-logout"
                  onClick={handleLogout}
                  className="p-2 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition cursor-pointer border border-slate-200 bg-white"
                  title={t.logoutTooltip}
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>

            </div>
          </header>

          {/* Core Content Layout Area */}
          <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 space-y-6">

            {/* Budget Alert Bar */}
            {(aiAdvice?.warning || totalExpense > totalIncome * 0.75) && (
              <div id="alert-banner" className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex gap-3.5 shadow-sm">
                <div className="p-2 bg-amber-100 text-amber-800 rounded-xl shrink-0 h-fit border border-amber-200">
                  <AlertTriangle className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-800">{t.budgetWarningTitle}</h3>
                  <p className="text-xs text-slate-700 mt-1 font-medium leading-relaxed">
                    {aiAdvice?.warning || t.highOutflowText.replace('{ratio}', ((totalExpense / (totalIncome || 1)) * 100).toFixed(1))}
                  </p>
                </div>
              </div>
            )}

            {/* REGULAR STATIC METRIC PANELS (No unrequested stats or telemetry lines) */}
            <section className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              {/* Total Income */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">{t.incomeLabel}</span>
                  <h3 id="metric-income" className="text-2xl font-black text-slate-900 mt-1 tracking-tight">{formatCurrency(totalIncome)}</h3>
                  <span className="text-[10px] text-slate-500 font-semibold block mt-1.5">{t.incomeSub}</span>
                </div>
                <div className="p-3 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-200">
                  <Wallet className="w-5.5 h-5.5" />
                </div>
              </div>

              {/* Total Expenses */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">{t.expensesLabel}</span>
                  <h3 id="metric-expense" className="text-2xl font-black text-slate-900 mt-1 tracking-tight">{formatCurrency(totalExpense)}</h3>
                  <span className="text-[10px] text-slate-500 font-semibold block mt-1.5">{t.expensesSub}</span>
                </div>
                <div className="p-3 bg-rose-50 text-rose-700 rounded-xl border border-rose-200">
                  <TrendingDown className="w-5.5 h-5.5" />
                </div>
              </div>

              {/* Net Savings Card */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">{t.savingsLabel}</span>
                  <h3 id="metric-savings" className={`text-2xl font-black mt-1 tracking-tight ${netSavings >= 0 ? 'text-teal-600' : 'text-rose-600'}`}>
                    {formatCurrency(netSavings)}
                  </h3>
                  <span className={`text-[10px] font-bold block mt-1.5 ${netSavings >= 0 ? 'text-teal-600' : 'text-rose-600'}`}>
                    {netSavings >= 0 ? `✓ ${t.savingsSurplus}` : `✗ ${t.savingsDeficit}`}
                  </span>
                </div>
                <div className={`p-3 rounded-xl border ${netSavings >= 0 ? 'bg-teal-50 text-teal-700 border-teal-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                  <Activity className="w-5.5 h-5.5" />
                </div>
              </div>

              {/* Savings Rate Card */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">{t.savingsRateLabel}</span>
                  <h3 id="metric-rate" className="text-2xl font-black text-slate-900 mt-1 tracking-tight">{savingsRate.toFixed(1)}%</h3>
                  <span className="text-[10px] text-slate-500 font-semibold block mt-1.5">{t.savingsRateSub}</span>
                </div>
                <div className="p-3 bg-blue-50 text-blue-700 rounded-xl border border-blue-200">
                  <CheckCircle className="w-5.5 h-5.5" />
                </div>
              </div>
            </section>

            {/* DYNAMIC TWO-COLUMN WORKSPACE */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

              {/* LEFT COLUMN: Record Form (spans 4) */}
              <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                  <PlusCircle className="w-5 h-5 text-slate-900" />
                  <h2 className="text-sm font-bold text-slate-900 tracking-tight">{t.formTitle}</h2>
                </div>

                {txFormError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold rounded-lg">
                    {txFormError}
                  </div>
                )}
                {txFormSuccess && (
                  <div className="p-3 bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold rounded-lg">
                    {txFormSuccess}
                  </div>
                )}

                <form onSubmit={handleAddTransaction} className="space-y-4 text-xs font-medium">
                  {/* Ledger selection category */}
                  <div>
                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">{t.txTypeLabel}</span>
                    <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-200">
                      <button
                        id="tx-type-expense"
                        type="button"
                        onClick={() => setTxType('expense')}
                        className={`flex-1 text-center py-1.5 rounded-lg font-bold transition cursor-pointer text-xs ${txType === 'expense' ? 'bg-white text-slate-900 shadow-sm border border-slate-200' : 'text-slate-400 hover:text-slate-700'}`}
                      >
                        {t.expenseOption}
                      </button>
                      <button
                        id="tx-type-income"
                        type="button"
                        onClick={() => setTxType('income')}
                        className={`flex-1 text-center py-1.5 rounded-lg font-bold transition cursor-pointer text-xs ${txType === 'income' ? 'bg-white text-slate-900 shadow-sm border border-slate-200' : 'text-slate-400 hover:text-slate-700'}`}
                      >
                        {t.incomeOption}
                      </button>
                    </div>
                  </div>

                  {/* Transaction Inflows/Outflows amount */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">{t.amountLabel}</label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400 font-bold">₹</span>
                      <input
                        id="tx-amount"
                        type="number"
                        step="1"
                        value={txAmount}
                        onChange={(e) => setTxAmount(e.target.value)}
                        placeholder={t.amountPlholder}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-slate-800 focus:bg-white rounded-xl pl-8 pr-3 py-2 text-sm text-slate-900 outline-none transition"
                        required
                      />
                    </div>
                  </div>

                  {/* Multi-language Category mapping selector */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">{t.categoryLabel}</label>
                    <select
                      id="tx-category"
                      value={txCategory}
                      onChange={(e) => setTxCategory(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-slate-800 focus:bg-white rounded-xl px-3 py-2 text-sm text-slate-900 outline-none transition cursor-pointer"
                    >
                      {txType === 'income' ? (
                        <>
                          <option value="Salary">{getCategoryTranslation('Salary', lang)}</option>
                          <option value="Freelance">{getCategoryTranslation('Freelance', lang)}</option>
                          <option value="Pocket Money">{getCategoryTranslation('Pocket Money', lang)}</option>
                          <option value="UPI Cashback/Other">{getCategoryTranslation('UPI Cashback/Other', lang)}</option>
                        </>
                      ) : (
                        <>
                          <option value="Food & Chai">{getCategoryTranslation('Food & Chai', lang)}</option>
                          <option value="Rent">{getCategoryTranslation('Rent', lang)}</option>
                          <option value="Utilities & Recharge">{getCategoryTranslation('Utilities & Recharge', lang)}</option>
                          <option value="Entertainment">{getCategoryTranslation('Entertainment', lang)}</option>
                          <option value="Auto & Commute">{getCategoryTranslation('Auto & Commute', lang)}</option>
                          <option value="Shopping & Myntra">{getCategoryTranslation('Shopping & Myntra', lang)}</option>
                          <option value="College Fees">{getCategoryTranslation('College Fees', lang)}</option>
                          <option value="Medical">{getCategoryTranslation('Medical', lang)}</option>
                          <option value="Other">{getCategoryTranslation('Other', lang)}</option>
                        </>
                      )}
                    </select>
                  </div>

                  {/* Transaction Date picker */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">{t.dateLabel}</label>
                    <input
                      id="tx-date"
                      type="date"
                      value={txDate}
                      onChange={(e) => setTxDate(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-slate-800 focus:bg-white rounded-xl px-3 py-2 text-sm text-slate-900 outline-none transition cursor-pointer"
                      required
                    />
                  </div>

                  {/* Transaction Description */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">{t.descLabel}</label>
                    <input
                      id="tx-description"
                      type="text"
                      value={txDescription}
                      onChange={(e) => setTxDescription(e.target.value)}
                      placeholder={t.descPlholder}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-slate-800 focus:bg-white rounded-xl px-3 py-2 text-sm text-slate-900 placeholder-slate-400 outline-none transition"
                    />
                  </div>

                  <button
                    id="tx-submit"
                    type="submit"
                    disabled={txAdding}
                    className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl py-3 cursor-pointer transition flex items-center justify-center gap-1.5 mt-2"
                  >
                    {txAdding ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        {t.addingTxBtn}
                      </>
                    ) : (
                      <>
                        <PlusCircle className="w-4 h-4" />
                        {t.addTxBtn}
                      </>
                    )}
                  </button>
                </form>
              </div>

              {/* RIGHT COLUMN: charts breakdown (spans 8) */}
              <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <PieIcon className="w-5 h-5 text-slate-900" />
                    <h2 className="text-sm font-bold text-slate-900 tracking-tight">{t.analyticsTitle}</h2>
                  </div>
                  <span className="text-[10px] bg-slate-100 text-slate-800 px-3 py-1 border border-slate-200 rounded-full font-bold uppercase tracking-wider">
                    {t.liveStats}
                  </span>
                </div>

                {transactions.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center py-12 text-slate-400 bg-slate-50 rounded-xl mt-4">
                    <PieIcon className="w-12 h-12 stroke-[1.2] text-slate-300 mb-2.5" />
                    <p className="text-sm font-bold text-slate-700">{t.noTxTitle}</p>
                    <p className="text-xs text-slate-500 mt-1 max-w-xs text-center leading-relaxed">
                      {t.noTxDesc}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1 pt-4">
                    {/* Side-by-side MoM bar chart */}
                    <div className="space-y-3">
                      <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">{t.chartMoMTitle}</h4>
                      <div className="h-[210px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={barData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                            <XAxis dataKey="month" tick={{ fontSize: 9, fill: '#64748b', fontWeight: 600 }} />
                            <YAxis tick={{ fontSize: 9, fill: '#64748b', fontWeight: 600 }} />
                            <Tooltip 
                              formatter={(val) => [`₹${Number(val).toLocaleString('en-IN')}`, '']}
                              contentStyle={{ fontSize: '11px', borderRadius: '10px', backgroundColor: '#fff', border: '1px solid #cbd5e1', color: '#1e293b' }} 
                            />
                            <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '5px' }} />
                            <Bar dataKey="Income" fill="#0d9488" name={t.incomeLabel} radius={[3, 3, 0, 0]} />
                            <Bar dataKey="Expenses" fill="#94a3b8" name={t.expensesLabel} radius={[3, 3, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Proportional pie chart */}
                    <div className="space-y-3">
                      <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">{t.chartPieTitle}</h4>
                      {pieData.length === 0 ? (
                        <div className="h-[210px] flex items-center justify-center text-xs text-slate-400">
                          {t.noTxTitle}
                        </div>
                      ) : (
                        <div className="h-[210px] w-full relative">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={pieData}
                                cx="50%"
                                cy="50%"
                                innerRadius={55}
                                outerRadius={75}
                                paddingAngle={3}
                                dataKey="value"
                              >
                                {pieData.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                              </Pie>
                              <Tooltip 
                                formatter={(val) => [`₹${Number(val).toLocaleString('en-IN')}`, '']}
                                contentStyle={{ fontSize: '11px', borderRadius: '10px', backgroundColor: '#fff', border: '1px solid #cbd5e1', color: '#1e293b' }} 
                              />
                            </PieChart>
                          </ResponsiveContainer>
                          
                          {/* Floating numerical list instead of cluttering pie chart */}
                          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Outflow</span>
                            <span className="text-sm font-black text-slate-800">{formatCurrency(totalExpense)}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
                
                {/* Micro clean legend indicator panel for pie chart */}
                {pieData.length > 0 && (
                  <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 mt-3 pt-2.5 border-t border-slate-100 text-[10px] font-bold text-slate-500">
                    {pieData.slice(0, 5).map((entry, idx) => (
                      <div key={entry.name} className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></span>
                        <span>{entry.name}: {((entry.value / (totalExpense || 1)) * 100).toFixed(0)}%</span>
                      </div>
                    ))}
                    {pieData.length > 5 && (
                      <span className="text-[10px] text-slate-400 font-medium">+{pieData.length - 5} more</span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* SECTION: MATHEMATICAL TREND FORECAST MODULE (Solid, standard regression calculations) */}
            <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-slate-900" />
                  <h2 className="text-sm font-bold text-slate-900 tracking-tight">{t.forecastTitle}</h2>
                </div>
                <span className="text-[10px] bg-slate-900 text-white px-2.5 py-1 rounded-lg font-bold uppercase tracking-wider">
                  {t.forecastBetaBadge}
                </span>
              </div>

              <p className="text-xs text-slate-500 leading-relaxed font-normal">
                {t.forcastDesc}
              </p>

              {predictLoading ? (
                <div className="h-44 flex items-center justify-center text-xs text-slate-400 font-bold">
                  <RefreshCw className="w-4.5 h-4.5 animate-spin mr-2" />
                  Updating regression trend weights...
                </div>
              ) : prediction ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Regression math statistics */}
                  <div className="lg:col-span-5 space-y-4">
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                      <div className="flex justify-between items-center text-xs border-b border-slate-200/60 pb-2">
                        <span className="font-bold text-slate-500">{t.slopeLabel}</span>
                        <div className="text-right">
                          <span className="font-mono font-black text-slate-800">{prediction.slope.toFixed(2)}</span>
                          <span className="text-[9px] text-slate-400 block font-semibold">{t.slopeDesc}</span>
                        </div>
                      </div>

                      <div className="flex justify-between items-center text-xs border-b border-slate-200/60 pb-2">
                        <span className="font-bold text-slate-500">{t.interceptLabel}</span>
                        <div className="text-right">
                          <span className="font-mono font-black text-slate-800">₹{prediction.intercept.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                          <span className="text-[9px] text-slate-400 block font-semibold">{t.interceptDesc}</span>
                        </div>
                      </div>

                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-slate-500">{t.equationLabel}</span>
                        <div className="text-right">
                          <span className="font-mono font-bold text-teal-700 bg-teal-50 px-2 py-0.5 border border-teal-100 rounded">{prediction.equation}</span>
                          <span className="text-[9px] text-slate-400 block font-semibold mt-1">{t.equationDesc}</span>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 bg-slate-900 text-white rounded-xl">
                      <span className="text-[9px] font-bold text-teal-400 uppercase tracking-widest">{t.predictedSavingsLabel}</span>
                      <h4 id="forecast-output" className="text-xl font-black text-white mt-1">
                        ₹{prediction.predictedSavings.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                      </h4>
                      <p className="text-[10px] text-slate-400 mt-1 font-semibold">{t.predictedSavingsDesc}</p>
                    </div>
                  </div>

                  {/* Trend chart visualization */}
                  <div className="lg:col-span-7 flex flex-col justify-between">
                    <div className="h-[180px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={prediction.dataPoints} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                          <XAxis dataKey="month" tick={{ fontSize: 9, fill: '#64748b', fontWeight: 600 }} />
                          <YAxis tick={{ fontSize: 9, fill: '#64748b', fontWeight: 600 }} />
                          <Tooltip 
                            formatter={(val) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Savings']}
                            contentStyle={{ fontSize: '11px', borderRadius: '10px', backgroundColor: '#020617', color: '#fff' }} 
                          />
                          <Line type="monotone" dataKey="savings" stroke="#0f172a" strokeWidth={2.5} activeDot={{ r: 6 }} dot={{ r: 4 }} name="Net Savings" />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                    <span className="text-[10px] text-slate-500 font-semibold block text-center mt-2">
                      {prediction.message || t.predictionSuccess}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-slate-50 border border-slate-200 text-slate-500 text-xs rounded-xl text-center">
                  {t.noModelDesc}
                </div>
              )}
            </section>

            {/* DYNAMIC REGISTER TABLE GRID */}
            <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 tracking-tight">{t.txHistoryTitle}</h2>
                  <p className="text-[11px] text-slate-500 font-medium">{t.txHistorySub}</p>
                </div>

                {/* Highly efficient Search & Type Filter group */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                    <input
                      id="search-input"
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder={t.searchPlholder}
                      className="bg-slate-50 border border-slate-200 focus:border-slate-800 rounded-xl pl-8 pr-3.5 py-1.5 text-xs text-slate-900 outline-none w-52 md:w-64 transition"
                    />
                  </div>

                  <select
                    id="filter-select"
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value as any)}
                    className="bg-slate-50 border border-slate-200 focus:border-slate-800 text-xs font-bold rounded-xl px-2.5 py-1.5 outline-none cursor-pointer text-slate-700"
                  >
                    <option value="all">{t.filterAll}</option>
                    <option value="income">{t.filterIncomesOnly}</option>
                    <option value="expense">{t.filterExpensesOnly}</option>
                  </select>
                </div>
              </div>

              {/* Secure Table records list */}
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs border-collapse font-sans">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase text-[9px] tracking-wider">
                      <th className="p-3.5">{t.colDate}</th>
                      <th className="p-3.5">{t.colCategory}</th>
                      <th className="p-3.5">{t.colDescription}</th>
                      <th className="p-3.5">{t.colType}</th>
                      <th className="p-3.5 text-right">{t.colAmount}</th>
                      <th className="p-3.5 text-center">{t.colAction}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTransactions.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center py-8 text-slate-400 font-semibold bg-slate-50">
                          {t.noTxTitle}
                        </td>
                      </tr>
                    ) : (
                      filteredTransactions.map((tx) => (
                        <tr key={tx.id} className="border-b border-slate-200/60 hover:bg-slate-50/60 transition">
                          <td className="p-3.5 whitespace-nowrap text-slate-500 font-semibold font-mono">
                            {new Date(tx.date).toLocaleDateString(lang === 'en' ? 'en-US' : lang === 'hi' ? 'hi-IN' : 'mr-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </td>
                          <td className="p-3.5 whitespace-nowrap font-bold text-slate-800">
                            <span className="mr-1.5">{getCategoryEmoji(tx.category)}</span>
                            {getCategoryTranslation(tx.category, lang)}
                          </td>
                          <td className="p-3.5 text-slate-600 max-w-xs truncate font-medium">
                            {tx.description || '-'}
                          </td>
                          <td className="p-3.5 whitespace-nowrap">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${tx.type === 'income' ? 'bg-teal-50 text-teal-700 border border-teal-100' : 'bg-slate-100 text-slate-700 border border-slate-200'}`}>
                              {tx.type === 'income' ? t.incomeOption.split(' ')[0] : t.expenseOption.split(' ')[0]}
                            </span>
                          </td>
                          <td className={`p-3.5 whitespace-nowrap text-right font-black font-mono text-sm ${tx.type === 'income' ? 'text-teal-600' : 'text-slate-950'}`}>
                            {tx.type === 'income' ? '+' : '-'}&nbsp;₹{Number(tx.amount).toLocaleString('en-IN')}
                          </td>
                          <td className="p-3.5 whitespace-nowrap text-center">
                            <button
                              onClick={() => handleDeleteTransaction(tx.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-100 rounded-lg transition cursor-pointer bg-white"
                              title="Delete Transaction"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>

          </main>
        </div>
      )}

    </div>
  );
}
