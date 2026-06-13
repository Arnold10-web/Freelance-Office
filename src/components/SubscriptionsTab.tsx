import React, { useState } from "react";
import { Project, Subscription, SubscriptionCategory } from "../types";
import { Plus, Trash2, Calendar, Link2, DollarSign, AlertCircle, Sparkles, Ban } from "lucide-react";
import { formatCurrency } from "../utils/currency";

interface SubscriptionsTabProps {
  subscriptions: Subscription[];
  projects: Project[];
  onAddSubscription: (sub: Omit<Subscription, "id" | "projectName">) => void;
  onDeleteSubscription: (subId: string) => void;
  onToggleSubStatus: (subId: string) => void;
  isDark?: boolean;
  currencyCode?: string;
}

export default function SubscriptionsTab({
  subscriptions,
  projects,
  onAddSubscription,
  onDeleteSubscription,
  onToggleSubStatus,
  isDark = false,
  currencyCode = "USD"
}: SubscriptionsTabProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState("");
  const [projectId, setProjectId] = useState("");
  const [cost, setCost] = useState("");
  const [billingCycle, setBillingCycle] = useState<Subscription["billingCycle"]>("monthly");
  const [nextPaymentDate, setNextPaymentDate] = useState("");
  const [category, setCategory] = useState<SubscriptionCategory>("hosting");
  const [url, setUrl] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !projectId || !cost || !nextPaymentDate) return;

    onAddSubscription({
      projectId,
      name,
      cost: Number(cost) || 0,
      billingCycle,
      nextPaymentDate,
      category,
      url: url || undefined,
      status: "active"
    });

    // Reset Form
    setName("");
    setProjectId("");
    setCost("");
    setBillingCycle("monthly");
    setNextPaymentDate("");
    setCategory("hosting");
    setUrl("");
    setIsAdding(false);
  };

  const getDaysUntilRenewal = (dateStr: string) => {
    const payment = new Date(dateStr);
    const today = new Date();
    // Zero out times
    payment.setHours(0,0,0,0);
    today.setHours(0,0,0,0);
    const diffTime = payment.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const getCategoryTheme = (cat: SubscriptionCategory) => {
    return {
      hosting: isDark 
        ? "bg-indigo-500/10 border-indigo-500/20 text-indigo-400" 
        : "bg-indigo-50 border-indigo-100 text-indigo-700",
      database: isDark 
        ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" 
        : "bg-emerald-50 border-emerald-100 text-emerald-700",
      api: isDark 
        ? "bg-amber-500/10 border-amber-500/20 text-amber-400" 
        : "bg-amber-50 border-amber-100 text-amber-700",
      domain: isDark 
        ? "bg-rose-500/10 border-rose-500/20 text-rose-400" 
        : "bg-rose-50 border-rose-100 text-rose-700",
      email: isDark 
        ? "bg-sky-500/10 border-sky-500/20 text-sky-400" 
        : "bg-sky-50 border-sky-100 text-sky-700",
      other: isDark 
        ? "bg-slate-800 border-slate-700 text-slate-300" 
        : "bg-gray-50 border-gray-150 text-gray-700"
    }[cat];
  };

  // Pre-calculate billing metrics
  const activeSubs = subscriptions.filter(s => s.status === "active");
  const monthlyCost = activeSubs.reduce((acc, sub) => {
    const amount = sub.cost || 0;
    return acc + (sub.billingCycle === "yearly" ? amount / 12 : amount);
  }, 0);

  return (
    <div className="space-y-6" id="subscriptions-tab-container">
      {/* Overview Block */}
      <div className="flex items-center justify-between" id="subscriptions-header-controls">
        <div className="space-y-0.5">
          <h2 className={`text-lg font-display font-bold ${isDark ? "text-slate-100" : "text-gray-900"}`}>Subscription Ledger</h2>
          <p className={`text-xs ${isDark ? "text-slate-400" : "text-gray-500"}`}>Audit recurring service expenses, domains, and cloud resources</p>
        </div>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-sans text-xs px-3.5 py-2.5 rounded-xl shadow-sm transition-all font-medium cursor-pointer"
          id="btn-trigger-add-subscription"
        >
          <Plus className="w-4 h-4" />
          Log Service Fee
        </button>
      </div>

      {/* Add Subscription Form Drawer/Block */}
      {isAdding && (
        <div className={`border rounded-2xl p-6 shadow-sm space-y-4 transition-all ${
          isDark ? "bg-slate-900 border-indigo-900/40" : "bg-white border-indigo-100"
        }`} id="form-container-subscription">
          <h3 className={`font-sans font-bold text-sm ${isDark ? "text-slate-100" : "text-gray-905"}`}>Register Cloud Service Charge</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className={`text-xs font-mono font-medium ${isDark ? "text-slate-400" : "text-gray-500"}`}>Service Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g., Supabase Postgres Pro"
                className={`w-full text-xs rounded-xl px-3 py-2.5 outline-none transition-all placeholder:text-gray-400 ${
                  isDark 
                    ? "bg-slate-800 border border-slate-700 text-slate-100 focus:border-indigo-500 focus:bg-slate-850" 
                    : "bg-gray-50/60 border border-gray-150 focus:border-indigo-400 focus:bg-white"
                }`}
              />
            </div>

            <div className="space-y-1">
              <label className={`text-xs font-mono font-medium ${isDark ? "text-slate-400" : "text-gray-500"}`}>Associated Project</label>
              <select
                required
                value={projectId}
                onChange={e => setProjectId(e.target.value)}
                className={`w-full text-xs rounded-xl px-3 py-2.5 outline-none transition-all cursor-pointer ${
                  isDark 
                    ? "bg-slate-800 border border-slate-700 text-slate-100 focus:border-indigo-500" 
                    : "bg-gray-50/60 border border-gray-150 focus:border-indigo-400 focus:bg-white"
                }`}
              >
                <option value="">-- Connect to project --</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className={`text-xs font-mono font-medium ${isDark ? "text-slate-400" : "text-gray-500"}`}>Cost ($)</label>
                <input
                  type="number"
                  required
                  step="0.01"
                  value={cost}
                  onChange={e => setCost(e.target.value)}
                  placeholder="e.g. 29.00"
                  className={`w-full text-xs rounded-xl px-3 py-2.5 outline-none transition-all placeholder:text-gray-400 ${
                    isDark 
                      ? "bg-slate-800 border border-slate-700 text-slate-100 focus:border-indigo-500 focus:bg-slate-850" 
                      : "bg-gray-50/60 border border-gray-150 focus:border-indigo-400 focus:bg-white"
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label className={`text-xs font-mono font-medium ${isDark ? "text-slate-400" : "text-gray-500"}`}>Billing Loop</label>
                <select
                  value={billingCycle}
                  onChange={e => setBillingCycle(e.target.value as Subscription["billingCycle"])}
                  className={`w-full text-xs rounded-xl px-3 py-2.5 outline-none transition-all cursor-pointer ${
                    isDark 
                      ? "bg-slate-800 border border-slate-700 text-slate-100 focus:border-indigo-500" 
                      : "bg-gray-50/60 border border-gray-150 focus:border-indigo-400"
                  }`}
                >
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className={`text-xs font-mono font-medium ${isDark ? "text-slate-400" : "text-gray-500"}`}>Category</label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value as SubscriptionCategory)}
                className={`w-full text-xs rounded-xl px-3 py-2.5 outline-none transition-all cursor-pointer ${
                  isDark 
                    ? "bg-slate-800 border border-slate-700 text-slate-100 focus:border-indigo-500" 
                    : "bg-gray-50/60 border border-gray-150 focus:border-indigo-400"
                }`}
              >
                <option value="hosting">Hosting & Compute</option>
                <option value="database">Database Services</option>
                <option value="api">SaaS & Third-Party APIs</option>
                <option value="domain">Domains & DNS Registry</option>
                <option value="email">Transactional Email Services</option>
                <option value="other">Other Expenses</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className={`text-xs font-mono font-medium ${isDark ? "text-slate-400" : "text-gray-500"}`}>Next Payment Date</label>
              <input
                type="date"
                required
                value={nextPaymentDate}
                onChange={e => setNextPaymentDate(e.target.value)}
                className={`w-full text-xs rounded-xl px-3 py-2.5 outline-none transition-all cursor-pointer ${
                  isDark 
                    ? "bg-slate-800 border border-slate-700 text-slate-100 focus:border-indigo-500" 
                    : "bg-gray-50/60 border border-gray-150 focus:border-indigo-450 focus:bg-white"
                }`}
              />
            </div>

            <div className="space-y-1 md:col-span-2">
              <label className={`text-xs font-mono font-medium ${isDark ? "text-slate-400" : "text-gray-500"}`}>Provider Console URL (Optional)</label>
              <input
                type="url"
                value={url}
                onChange={e => setUrl(e.target.value)}
                placeholder="https://console.supabase.com"
                className={`w-full text-xs rounded-xl px-3 py-2.5 outline-none transition-all placeholder:text-gray-400 ${
                  isDark 
                    ? "bg-slate-800 border border-slate-700 text-slate-100 focus:border-indigo-500 focus:bg-slate-850" 
                    : "bg-gray-50/60 border border-gray-150 focus:border-indigo-455 focus:bg-white"
                }`}
              />
            </div>

            <div className="flex items-center gap-3 md:col-span-2 pt-2">
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-sans font-medium px-4 py-2.5 rounded-xl shadow-sm transition-all cursor-pointer"
              >
                Log Subscription
              </button>
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className={`text-xs font-sans font-medium px-4 py-2.5 rounded-xl transition-all cursor-pointer ${
                  isDark 
                    ? "border border-slate-700 text-slate-350 hover:bg-slate-800" 
                    : "border border-gray-200 text-gray-650 hover:bg-gray-50"
                }`}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Subscription Ledger Board */}
      <div className={`border rounded-2xl shadow-sm overflow-hidden transition-all ${
        isDark ? "bg-slate-900 border-slate-800" : "bg-white border-gray-100"
      }`} id="subscriptions-list-container">
        
        <div className={`p-4 flex items-center justify-between border-b ${
          isDark ? "bg-slate-950/40 border-slate-800/80" : "bg-gray-50 border-b-gray-100"
        }`} id="ledger-summary-strip">
          <span className={`text-xs font-mono font-bold uppercase tracking-wide ${isDark ? "text-slate-400" : "text-gray-500"}`}>Registered Cloud Charges</span>
          <span className={`text-xs font-mono font-extrabold px-3 py-1 rounded-full border ${
            isDark ? "text-slate-200 bg-slate-850 border-slate-700" : "text-gray-905 bg-white border-gray-100"
          }`}>
            Total Monthly Cost: {formatCurrency(monthlyCost, currencyCode)}/mo
          </span>
        </div>

        {subscriptions.length === 0 ? (
          <div className="p-12 text-center text-gray-400 text-xs font-mono">
            No software subscriptions registered yet. Click &apos;Log Service Fee&apos; to add one.
          </div>
        ) : (
          <div className={`divide-y ${isDark ? "divide-slate-800" : "divide-gray-50"}`} id="subscription-items-ledger">
            {subscriptions.map(sub => {
              const daysLeft = getDaysUntilRenewal(sub.nextPaymentDate);
              const isExpiringSoon = sub.status === "active" && daysLeft >= 0 && daysLeft <= 7;
              const isUrgent = sub.status === "active" && daysLeft > 7 && daysLeft <= 10;
              const isOverdue = sub.status === "active" && daysLeft < 0;

              return (
                <div
                  key={sub.id}
                  className={`p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all ${
                    isDark ? "hover:bg-slate-800/20" : "hover:bg-gray-50/50"
                  } ${sub.status === 'canceled' ? 'opacity-55' : ''}`}
                  id={`sub-item-${sub.id}`}
                >
                  {/* Left block Info */}
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`font-sans font-bold text-sm tracking-tight truncate ${isDark ? "text-slate-100" : "text-gray-905"}`}>{sub.name}</span>
                      
                      <span className={`text-[9px] font-mono border font-semibold px-2 py-0.5 rounded-full ${getCategoryTheme(sub.category)}`}>
                        {sub.category}
                      </span>
                      
                      {sub.status === "canceled" && (
                        <span className={`text-[9px] font-mono border px-2 py-0.5 rounded-full flex items-center gap-1 font-semibold ${
                          isDark ? "border-slate-800 bg-slate-950 text-slate-500" : "border-gray-200 bg-gray-100 text-gray-550"
                        }`}>
                          <Ban className="w-2.5 h-2.5" />
                          Deactivated
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                      <span>Project: <strong className={`font-sans ${isDark ? "text-slate-300" : "text-gray-600"}`}>{sub.projectName}</strong></span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        Next Renewal: {sub.nextPaymentDate}
                      </span>
                    </div>
                  </div>

                  {/* Right block Actions/Alerts */}
                  <div className="flex items-center gap-5 justify-between md:justify-end">
                    {/* Urgency indicators or countdowns */}
                    {sub.status === "active" && (
                      <div className="text-right mx-1" id={`counter-status-${sub.id}`}>
                        {isExpiringSoon && (
                          <span className="inline-flex items-center gap-1 bg-orange-500/10 border border-orange-500/20 text-orange-500 dark:text-orange-400 text-[10px] font-mono font-bold px-2.5 py-1 rounded-full animate-pulse">
                            <AlertCircle className="w-3 h-3 text-orange-500 dark:text-orange-400" />
                            expires in {daysLeft} days
                          </span>
                        )}
                        {isUrgent && (
                          <span className="inline-flex items-center gap-1 bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[10px] font-mono font-medium px-2.5 py-1 rounded-full">
                            <AlertCircle className="w-3 h-3 text-amber-400" />
                            due in {daysLeft} days
                          </span>
                        )}
                        {isOverdue && (
                          <span className="inline-flex items-center gap-0.5 bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] font-mono font-medium px-2.5 py-1 rounded-full font-bold">
                            Overdue by {Math.abs(daysLeft)}d
                          </span>
                        )}
                        {!isExpiringSoon && !isUrgent && !isOverdue && (
                          <span className="text-[10px] font-mono text-slate-400 uppercase">
                            Renewal in {daysLeft} days
                          </span>
                        )}
                      </div>
                    )}

                    {/* Subscription costs */}
                    <div className="space-y-0.5 text-right font-semibold">
                      <p className={`font-sans font-extrabold text-sm flex items-center justify-end ${isDark ? "text-slate-100" : "text-gray-850"}`}>
                        {formatCurrency(sub.cost, currencyCode)}
                      </p>
                      <span className="text-[10px] font-mono text-gray-400 uppercase tracking-wider font-semibold">
                        {sub.billingCycle}
                      </span>
                    </div>

                    {/* Controls buttons */}
                    <div className="flex items-center gap-1.5" id={`actions-${sub.id}`}>
                      {sub.url && (
                        <a
                          href={sub.url}
                          target="_blank"
                          referrerPolicy="no-referrer"
                          className={`p-2 rounded-lg transition-all cursor-pointer ${
                            isDark ? "text-slate-500 hover:text-indigo-400 hover:bg-slate-800" : "text-gray-400 hover:text-indigo-650 hover:bg-indigo-50"
                          }`}
                          title="Open Console Console / Upgrade"
                        >
                          <Link2 className="w-4 h-4" />
                        </a>
                      )}
                      
                      {/* Toggle status check */}
                      <button
                        onClick={() => onToggleSubStatus(sub.id)}
                        className={`p-1.5 text-xs font-mono font-bold rounded-lg border transition-all cursor-pointer ${
                          sub.status === "active"
                            ? isDark 
                              ? "border-red-900/40 bg-red-900/10 text-red-400 hover:bg-red-900/25" 
                              : "border-red-100 hover:border-red-200 hover:bg-red-50 text-red-650"
                            : isDark 
                              ? "border-emerald-900/40 bg-emerald-900/10 text-emerald-400 hover:bg-emerald-900/25" 
                              : "border-emerald-100 hover:border-emerald-200 hover:bg-emerald-50 text-emerald-650"
                        }`}
                        title={sub.status === "active" ? "Set as Deactivated" : "Restore subscription"}
                      >
                        {sub.status === "active" ? "Deactivate" : "Activate"}
                      </button>

                      <button
                        onClick={() => onDeleteSubscription(sub.id)}
                        className={`p-2 rounded-lg transition-all cursor-pointer ${
                          isDark ? "text-slate-500 hover:text-red-400 hover:bg-red-500/10" : "text-gray-400 hover:text-red-500 hover:bg-red-50"
                        }`}
                        title="Delete record entirely"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
