# Advisor.AI: AI Personal Finance Advisor 🧠💰
> **A complete, beginner-friendly AI Personal Finance Advisor designed for college mini-projects, portfolios, and academic viva presentations.**

Advisor.AI is a highly polished, responsive personal finance tracking application. It integrates dynamic financial summary widgets, graphical analytics, a smart budget-checking warning system, Gemini AI-powered recommendations, and a built-in Machine Learning Forecast module using a custom-implemented **Linear Regression** algorithm ($y = mx + c$).

---

## 🚀 Key Features

### 1. Core Financial Tracking
- **User Authentication:** Fully secure, session-backed user registration and login interface with a **1-Click Quick Demo Account** button for instant evaluation.
- **Budget Registry:** Easy-to-use logging forms to add both **Income** (Salary, Freelance, Investment, Other) and **Expenses** (Rent, Food, Utilities, Travel, Shopping, Medical, Other).
- **Interactive Registry Table:** Interactive search bar, type filtering, chronological sorting, and single-click removal of transactions.
- **Summary Cards:** Real-time metrics highlighting **Total Income**, **Total Expenses**, **Net Savings Surplus/Deficit**, and **Savings Rate %**.

### 2. Intelligent AI Features
- **Dynamic Warning Banners:** Automatically triggers a custom warning banner if expenses exceed 75% of income, or if the user is operating under a monthly budget deficit.
- **Gemini-Powered Financial Coaching:** Queries the advanced `gemini-3.5-flash` model server-side to diagnose the user's spending habits and compile personalized, high-value wealth-building recommendations.
- **Fail-Safe Fallback:** Operates seamlessly with structured, rule-based algorithms if Gemini credentials are not provided.

### 3. Machine Learning Forecast (Vitals for Viva!)
- **Linear Regression Engine:** Chronologically aggregates monthly historical net savings and trains a native trendline model ($y = mx + c$) to predict **next month's projected savings**.
- **Math Visualization:** Displays computed metrics such as **Slope ($m$)**, **Intercept ($c$)**, and the **Equation Formula** to make explaining the model to examiners exceptionally simple and high-scoring.

### 4. Interactive Analytical Charts
- **MoM Bar Chart:** Visualizes side-by-side comparative analysis of Incomes vs Expenses across active months.
- **Expense Share Pie Chart:** Interactive, responsive doughnut chart highlighting the categorical percentage breakdown of spending.

---

## 🛠️ Technology Stack
- **Frontend:** React 19, TypeScript, Tailwind CSS, Lucide Icons, Recharts, Motion (AnimatePresence)
- **Backend:** Node.js, Express (custom REST APIs)
- **Database:** MongoDB Atlas (Mongoose/MongoDB Native Client) with an **automatic, robust Local File Fallback (`database.json`)** so the app works instantly without complex configuration.
- **AI Integration:** Google Gemini Developer API (`@google/genai` TypeScript SDK, `gemini-3.5-flash`)
- **Machine Learning:** Mathematical Linear Regression Engine ($y = mx + c$) solved natively in Node for maximum speed, simplicity, and ease of demonstration.

---

## 📝 MongoDB Atlas Setup Instructions

To connect this application to a real MongoDB Atlas cloud database:

1. **Sign Up / Log In:** Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and create a free account.
2. **Create a Database Cluster:**
   - Click **Deploy a Database** and select the **M0 (Free)** shared cluster option.
   - Choose your preferred cloud provider (e.g., AWS) and region, then click **Create**.
3. **Database Security (Username & Password):**
   - Under *Database Access*, create a new database user.
   - Select **Password** authentication, enter a username (e.g., `finance_user`) and password, and select **Read and Write to any Database**.
4. **Network Access (IP Whitelisting):**
   - Under *Network Access*, click **Add IP Address**.
   - Select **Allow Access from Anywhere** (`0.0.0.0/0`) for development/viva testing purposes, and click **Confirm**.
5. **Retrieve Connection String:**
   - Go to your Cluster Dashboard, click **Connect**.
   - Choose **Drivers** (Node.js) and copy the connection string.
   - It will look like this:
     ```text
     mongodb+srv://finance_user:<password>@cluster0.abcde.mongodb.net/?retryWrites=true&w=majority
     ```
6. **Apply credentials:**
   - In your project's root `.env` file (or AI Studio secrets dashboard), configure the `MONGODB_URI` variable:
     ```env
     MONGODB_URI="mongodb+srv://finance_user:YOUR_SECRET_PASSWORD@cluster0.abcde.mongodb.net/finance_db?retryWrites=true&w=majority"
     ```

*Note: If `MONGODB_URI` is empty or left unconfigured, Advisor.AI automatically falls back to saving all users and transactions in `database.json` at the root folder so that the application works seamlessly 100% of the time.*

---

## 👨‍🏫 College Viva Guide: Linear Regression Math

Examiners love to ask **"How does your machine learning model work?"**
Instead of struggling to explain a black-box Python library, you can explain this clean mathematical regression:

1. **What is the goal?**
   - We want to predict next month's net savings ($y$) based on the month number ($x$, e.g., Month 1, Month 2, Month 3...).
2. **The Equation:**
   - Our model fits a straight line:  
     $$y = mx + c$$
     - $y$ = Predicted Net Savings  
     - $x$ = Chronological Month number  
     - $m$ = Slope (rate of change per month)  
     - $c$ = Intercept (baseline savings value)
3. **Calculating the Slope ($m$):**
   - We calculate the mean of month indices ($\bar{x}$) and net savings ($\bar{y}$).
   - The slope $m$ is determined using:
     $$m = \frac{\sum (x_i - \bar{x})(y_i - \bar{y})}{\sum (x_i - \bar{x})^2}$$
4. **Calculating the Intercept ($c$):**
   - Once $m$ is known, we solve for $c$ using:
     $$c = \bar{y} - m\bar{x}$$
5. **Making the Forecast:**
   - For next month ($x_{next} = N + 1$), the forecasted savings is calculated directly as:
     $$y_{next} = m \cdot x_{next} + c$$

*This native implementation proves full command of the mathematical foundations of machine learning, guaranteeing an outstanding grade on your project presentation!*

---

## 🏃‍♂️ How to Run Locally

### Prerequisites
- Node.js (version 18 or higher) installed.

### 1. Clone the project and install dependencies
```bash
npm install
```

### 2. Configure Environment Secrets
Create a `.env` file at the root of the project:
```env
# Google Gemini API key (Required for AI features, configure under Secrets in AI Studio)
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"

# Optional: Real MongoDB Atlas connection URI (Falls back to database.json if empty)
MONGODB_URI="mongodb+srv://finance_user:PASSWORD@cluster.mongodb.net/finance_db"
```

### 3. Start Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your web browser.

### 4. Build for Production Deployments
```bash
npm run build
npm start
```
This builds and bundles the frontend assets under `dist/` and compiles the backend into a standalone file `dist/server.cjs` via `esbuild` for ultra-fast production cold-starts.
