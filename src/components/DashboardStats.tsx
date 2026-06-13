import React, { useState } from "react";
import { Project, Subscription } from "../types";
import { 
  DollarSign, 
  ShieldAlert, 
  BadgePercent, 
  Landmark, 
  Server, 
  CheckSquare, 
  TrendingUp, 
  Calculator, 
  Hourglass,
  Coins,
  ArrowUpRight
} from "lucide-react";
import { formatCurrency } from "../utils/currency";
import AnimatedCounter from "./AnimatedCounter";

interface DashboardStatsProps {
  projects: Project[];
  subscriptions: Subscription[];
  taskCount: number;
  isDark?: boolean;
  currencyCode?: string;
}

export default function DashboardStats({ projects, subscriptions, taskCount, isDark = false, currencyCode = "USD" }: DashboardStatsProps) {
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);

  // Financial calculations
  const totalRevenue = projects.reduce((acc, p) => acc + (p.paidAmount || 0), 0);
  
  const activeSubs = subscriptions.filter(s => s.status === "active");
  const monthlyExpenses = activeSubs.reduce((acc, s) => {
    const cost = s.cost || 0;
    return acc + (s.billingCycle === "yearly" ? cost / 12 : cost);
  }, 0);

  const annualExpenses = monthlyExpenses * 12;
  const netEarnings = totalRevenue - annualExpenses;
  const profitMargin = totalRevenue > 0 ? (netEarnings / totalRevenue) * 100 : 0;

  // Advanced financial analytical extensions
  const annualRunRate = annualExpenses;
  const costToGrossRatio = totalRevenue > 0 ? (annualExpenses / totalRevenue) * 100 : 0;
  const activeProjectsCount = projects.filter(p => p.status === "active").length;
  const avgOverheadPerProject = activeProjectsCount > 0 ? monthlyExpenses / activeProjectsCount : 0;
  const hostRunwayMonths = monthlyExpenses > 0 ? totalRevenue / monthlyExpenses : 0;

  // Group subscriptions by category
  const categories = activeSubs.reduce((acc, s) => {
    const cost = s.cost || 0;
    const normCost = s.billingCycle === "yearly" ? cost / 12 : cost;
    acc[s.category] = (acc[s.category] || 0) + normCost;
    return acc;
  }, {} as Record<string, number>);

  const hasPoorUptimeOrSpeed = projects.some(
    p => p.status === "active" && (p.performance.uptime < 99.0 || p.performance.loadingSpeed > 600)
  );

  // SVG Donut Chart configuration
  // Circumference of 100 translates to a radius of 15.91549430918954
  const radius = 15.91549430918954;
  let accumulatedPercent = 0;
  
  const donutSegments = (['hosting', 'database', 'api', 'domain', 'email', 'other'] as const).map(cat => {
    const cost = categories[cat] || 0;
    const percent = monthlyExpenses > 0 ? (cost / monthlyExpenses) * 100 : 0;
    const offset = 100 - accumulatedPercent;
    accumulatedPercent += percent;
    return {
      category: cat,
      cost,
      percent,
      strokeDasharray: `${percent} ${100 - percent}`,
      strokeDashoffset: offset,
      color: {
        hosting: '#6366f1',   // Indigo 500
        database: '#10b981',  // Emerald 500
        api: '#f59e0b',       // Amber 500
        domain: '#f43f5e',    // Rose 500
        email: '#0ea5e9',     // Sky 500
        other: '#64748b'      // Slate 500
      }[cat],
      bgText: {
        hosting: 'text-indigo-500',
        database: 'text-emerald-500',
        api: 'text-amber-500',
        domain: 'text-rose-500',
        email: 'text-sky-500',
        other: 'text-slate-500'
      }[cat]
    };
  });

  return (
    <div className="space-y-6" id="dashboard-stats-card">
      {/* 4 Dashboard Metric Boxes */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className={`border rounded-2xl p-5 shadow-sm flex items-center justify-between transition-all ${isDark ? "bg-slate-900 border-slate-800 text-slate-100" : "bg-white border-gray-100 text-gray-900"}`} id="stat-revenue">
          <div className="space-y-1">
            <span className={`text-[10px] font-mono font-bold uppercase tracking-wider ${isDark ? "text-slate-400" : "text-gray-500"}`}>Gross Client Billings</span>
            <h3 className="text-2xl font-display font-extrabold">
              <AnimatedCounter usdValue={totalRevenue} currencyCode={currencyCode} decimals={0} />
            </h3>
          </div>
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${isDark ? "bg-emerald-500/10 text-emerald-400" : "bg-emerald-50 text-emerald-600"}`}>
            <Landmark className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 2 */}
        <div className={`border rounded-2xl p-5 shadow-sm flex items-center justify-between transition-all ${isDark ? "bg-slate-900 border-slate-800 text-slate-100" : "bg-white border-gray-100 text-gray-900"}`} id="stat-expenses">
          <div className="space-y-1">
            <span className={`text-[10px] font-mono font-bold uppercase tracking-wider ${isDark ? "text-slate-400" : "text-gray-500"}`}>Active Monthly Costs</span>
            <h3 className="text-2xl font-display font-extrabold">
              <AnimatedCounter usdValue={monthlyExpenses} currencyCode={currencyCode} />
            </h3>
          </div>
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${isDark ? "bg-rose-500/10 text-rose-400" : "bg-rose-50 text-rose-600"}`}>
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 3 */}
        <div className={`border rounded-2xl p-5 shadow-sm flex items-center justify-between transition-all ${isDark ? "bg-slate-900 border-slate-800 text-slate-100" : "bg-white border-gray-100 text-gray-900"}`} id="stat-profit">
          <div className="space-y-1">
            <span className={`text-[10px] font-mono font-bold uppercase tracking-wider ${isDark ? "text-slate-400" : "text-gray-500"}`}>Net Profit Margin</span>
            <h3 className="text-2xl font-display font-extrabold">{profitMargin.toFixed(1)}%</h3>
          </div>
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${isDark ? "bg-indigo-500/10 text-indigo-400" : "bg-indigo-50 text-indigo-600"}`}>
            <BadgePercent className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 4 */}
        <div className={`border rounded-2xl p-5 shadow-sm flex items-center justify-between transition-all ${isDark ? "bg-slate-900 border-slate-800 text-slate-100" : "bg-white border-gray-100 text-gray-900"}`} id="stat-health">
          <div className="space-y-1">
            <span className={`text-[10px] font-mono font-bold uppercase tracking-wider ${isDark ? "text-slate-400" : "text-gray-500"}`}>Operational Health</span>
            <h3 className="text-2xl font-display font-extrabold">
              {hasPoorUptimeOrSpeed ? "Needs Attention" : "Healthy"}
            </h3>
          </div>
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${hasPoorUptimeOrSpeed ? 'bg-amber-500/10 text-amber-500' : 'bg-emerald-500/10 text-emerald-450'}`}>
            <ShieldAlert className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Advanced Secondary Analytics Bento Box */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4" id="stat-secondary-analytical-metrics">
        <div className={`border rounded-2xl p-4 flex gap-3.5 items-center transition-all ${isDark ? "bg-slate-900/60 border-slate-800/80" : "bg-white border-gray-100"}`}>
          <div className={`p-2 rounded-xl ${isDark ? "bg-slate-800 text-indigo-400" : "bg-indigo-50 text-indigo-655"}`}>
            <TrendingUp className="w-4 h-4" />
          </div>
          <div className="space-y-0.5">
            <span className={`text-[9px] font-mono uppercase font-bold ${isDark ? "text-slate-500" : "text-gray-400"}`}>Yearly Spending Rate</span>
            <p className={`text-sm font-semibold ${isDark ? "text-slate-200" : "text-gray-900"}`}>{formatCurrency(annualRunRate, currencyCode)}/yr</p>
          </div>
        </div>

        <div className={`border rounded-2xl p-4 flex gap-3.5 items-center transition-all ${isDark ? "bg-slate-900/60 border-slate-800/80" : "bg-white border-gray-100"}`}>
          <div className={`p-2 rounded-xl ${isDark ? "bg-slate-800 text-emerald-400" : "bg-emerald-50 text-emerald-650"}`}>
            <Calculator className="w-4 h-4" />
          </div>
          <div className="space-y-0.5">
            <span className={`text-[9px] font-mono uppercase font-bold ${isDark ? "text-slate-500" : "text-gray-400"}`}>Cost to Earnings Ratio</span>
            <p className={`text-sm font-semibold ${isDark ? "text-slate-200" : "text-gray-900"}`}>{costToGrossRatio.toFixed(2)}% of earnings</p>
          </div>
        </div>

        <div className={`border rounded-2xl p-4 flex gap-3.5 items-center transition-all ${isDark ? "bg-slate-900/60 border-slate-800/80" : "bg-white border-gray-100"}`}>
          <div className={`p-2 rounded-xl ${isDark ? "bg-slate-800 text-amber-400" : "bg-amber-50 text-amber-655"}`}>
            <Hourglass className="w-4 h-4" />
          </div>
          <div className="space-y-0.5">
            <span className={`text-[9px] font-mono uppercase font-bold ${isDark ? "text-slate-500" : "text-gray-400"}`}>Months Expenses Covered</span>
            <p className={`text-sm font-semibold ${isDark ? "text-slate-200" : "text-gray-900"}`}>{hostRunwayMonths > 120 ? "Fully Covered" : `${hostRunwayMonths.toFixed(0)} Months`}</p>
          </div>
        </div>

        <div className={`border rounded-2xl p-4 flex gap-3.5 items-center transition-all ${isDark ? "bg-slate-900/60 border-slate-800/80" : "bg-white border-gray-100"}`}>
          <div className={`p-2 rounded-xl ${isDark ? "bg-slate-800 text-rose-400" : "bg-rose-50 text-rose-650"}`}>
            <Coins className="w-4 h-4" />
          </div>
          <div className="space-y-0.5">
            <span className={`text-[9px] font-mono uppercase font-bold ${isDark ? "text-slate-500" : "text-gray-400"}`}>Avg Cost / Project</span>
            <p className={`text-sm font-semibold ${isDark ? "text-slate-200" : "text-gray-900"}`}>{formatCurrency(avgOverheadPerProject, currencyCode)}/mo</p>
          </div>
        </div>
      </div>

      {/* Expense Allocation Matrix, High-fidelity Donut Chart & Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Interactive SVG Donut Chart Widget */}
        <div className={`border rounded-2xl p-6 shadow-sm transition-all flex flex-col justify-between ${isDark ? "bg-slate-900 border-slate-800" : "bg-white border-gray-100"}`} id="stat-allocation-chart-card">
          <div className="space-y-1">
            <h4 className={`font-sans font-bold text-sm ${isDark ? "text-slate-100" : "text-gray-900"}`}>Spend Allocation</h4>
            <p className="text-xs text-gray-500 dark:text-slate-400">Recurring tools distributed by category</p>
          </div>

          <div className="flex items-center justify-center p-4 relative">
            {/* Custom Responsive SVG Donut */}
            <svg viewBox="0 0 36 36" className="w-36 h-36">
              {/* Background circular track */}
              <circle
                cx="18"
                cy="18"
                r={radius}
                fill="transparent"
                stroke={isDark ? "#1e293b" : "#f1f5f9"}
                strokeWidth="3.2"
              />
              
              {/* Overlay sectors */}
              {donutSegments.map((seg, idx) => (
                <circle
                  key={idx}
                  cx="18"
                  cy="18"
                  r={radius}
                  fill="transparent"
                  stroke={seg.color}
                  strokeWidth={hoveredCategory === seg.category ? "4.2" : "3.2"}
                  strokeDasharray={seg.strokeDasharray}
                  strokeDashoffset={seg.strokeDashoffset}
                  className="transition-all duration-300 cursor-pointer"
                  style={{ transform: 'rotate(-90deg)', transformOrigin: '50% 50%' }}
                  onMouseEnter={() => setHoveredCategory(seg.category)}
                  onMouseLeave={() => setHoveredCategory(null)}
                />
              ))}
            </svg>

            {/* Total Cost inside donut core */}
            <div className="absolute text-center flex flex-col items-center justify-center">
              <span className={`text-[9px] font-mono font-bold uppercase tracking-wider ${isDark ? "text-slate-500" : "text-gray-400"}`}>EXPENSES</span>
              <span className="text-sm font-display font-extrabold">{formatCurrency(monthlyExpenses, currencyCode, 0)}</span>
              <span className={`text-[8px] font-mono ${isDark ? "text-slate-400" : "text-gray-500"}`}>/mo</span>
            </div>
          </div>

          {/* Current hovered tooltip indicator */}
          <div className={`h-8 text-center text-[10px] font-mono flex items-center justify-center rounded-xl bg-gray-50 dark:bg-slate-800/50`}>
            {hoveredCategory ? (
              <span className="animate-fade-in flex items-center gap-1.5 justify-center">
                <span className={`w-2 h-2 rounded-full`} style={{ backgroundColor: donutSegments.find(s => s.category === hoveredCategory)?.color }}></span>
                <span className="font-bold text-gray-800 dark:text-slate-200 capitalize">{hoveredCategory}:</span>
                <span className="text-indigo-600 dark:text-indigo-400 font-semibold">{formatCurrency(categories[hoveredCategory] || 0, currencyCode)}/mo</span>
              </span>
            ) : (
              <span className="text-gray-450 dark:text-slate-500">Hover sectors for detailed pricing view</span>
            )}
          </div>
        </div>

        {/* Expense Progress Bars Matrix */}
        <div className={`border rounded-2xl p-6 shadow-sm lg:col-span-2 space-y-4 transition-all ${isDark ? "bg-slate-900 border-slate-800" : "bg-white border-gray-100"}`} id="stat-expense-chart">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h4 className={`font-sans font-bold text-sm ${isDark ? "text-slate-100" : "text-gray-900"}`}>Monthly Spend Allocation Matrix</h4>
              <p className="text-xs text-gray-500 dark:text-slate-400">Breakdown of active cloud services by platform categories</p>
            </div>
            <span className={`font-mono text-xs ${isDark ? "text-slate-400" : "text-gray-500"}`}>Total Yearly Cost: {formatCurrency(annualRunRate, currencyCode)}/yr</span>
          </div>

          <div className="space-y-3.5 pt-1.5">
            {(['hosting', 'database', 'api', 'domain', 'email', 'other'] as const).map(cat => {
              const capCategory = cat.charAt(0).toUpperCase() + cat.slice(1);
              const cost = categories[cat] || 0;
              const percent = monthlyExpenses > 0 ? (cost / monthlyExpenses) * 100 : 0;
              
              // Custom colors matching SVGs
              const themeBgColor = {
                hosting: 'bg-indigo-500',
                database: 'bg-emerald-500',
                api: 'bg-amber-500',
                domain: 'bg-rose-500',
                email: 'bg-sky-500',
                other: 'bg-slate-500'
              }[cat];

              return (
                <div 
                  key={cat} 
                  className={`space-y-1.5 p-1 rounded-xl transition-all ${hoveredCategory === cat ? 'bg-gray-50 dark:bg-slate-800/30 ring-1 ring-gray-100/50 dark:ring-slate-800' : ''}`} 
                  id={`category-alloc-${cat}`}
                  onMouseEnter={() => setHoveredCategory(cat)}
                  onMouseLeave={() => setHoveredCategory(null)}
                >
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${themeBgColor}`}></span>
                      <span className={isDark ? "text-slate-350" : "text-gray-700"}>{capCategory}</span>
                    </span>
                    <span className={isDark ? "text-slate-200" : "text-gray-805"}>
                      {formatCurrency(cost, currencyCode)}/mo <span className="text-gray-400 dark:text-slate-500 font-mono text-[10px] ml-1">({percent.toFixed(0)}%)</span>
                    </span>
                  </div>
                  <div className={`h-2 w-full rounded-full overflow-hidden ${isDark ? "bg-slate-800" : "bg-gray-50"}`}>
                    <div className={`h-full rounded-full transition-all duration-500 ${themeBgColor}`} style={{ width: `${percent}%` }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
