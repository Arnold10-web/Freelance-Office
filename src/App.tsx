import React, { useState, useEffect } from "react";
import { Project, Subscription, Task, DiagnosticReport, Course, ProgressLog } from "./types";
import DashboardStats from "./components/DashboardStats";
import ProjectsTab from "./components/ProjectsTab";
import SubscriptionsTab from "./components/SubscriptionsTab";
import RoadmapTab from "./components/RoadmapTab";
import ReportsTab from "./components/ReportsTab";
import ProgressTrackerTab from "./components/ProgressTrackerTab";
import { LayoutDashboard, FolderCode, CreditCard, ClipboardList, Sparkles, Server, Sun, Moon, Flame, LogOut } from "lucide-react";
import { formatCurrency, CURRENCIES } from "./utils/currency";

export default function App() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [logs, setLogs] = useState<ProgressLog[]>([]);
  const [reports, setReports] = useState<DiagnosticReport[]>([]);
  const [user, setUser] = useState<{ uid: string; displayName: string; email: string } | null>(() => {
    const saved = localStorage.getItem("fo_user");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (err) {
        return null;
      }
    }
    return null;
  });
  const [authLoading, setAuthLoading] = useState(true);
  const [isPg, setIsPg] = useState<boolean>(false);
  const [currencyCode, setCurrencyCode] = useState<string>(() => localStorage.getItem("fo_currency") || "USD");

  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    if (!authEmail || !authPassword) {
      setAuthError("Please fill in both email and password fields.");
      return;
    }
    if (authMode === "register" && !authName) {
      setAuthError("Please provide your full name to register.");
      return;
    }

    setAuthSubmitting(true);
    try {
      const endpoint = authMode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload = authMode === "login" 
        ? { email: authEmail, password: authPassword }
        : { name: authName, email: authEmail, password: authPassword };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Authentication failed.");
      }

      // Store in LocalStorage and set active session user
      localStorage.setItem("fo_user", JSON.stringify(data));
      setUser(data);
    } catch (err: any) {
      setAuthError(err.message || "An error occurred during authentication.");
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleGuestSession = () => {
    const guestUser = {
      uid: "guest-user",
      displayName: "Guest Auditor",
      email: "guest@example.com"
    };
    localStorage.setItem("fo_user", JSON.stringify(guestUser));
    setUser(guestUser);
  };

  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem("pl_theme");
    return saved === "dark";
  });

  useEffect(() => {
    fetch("/api/db-status")
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => setIsPg(!!data.isPg))
      .catch((err) => console.warn("Failed to retrieve dynamic database status flag. Defaulting to SQLite indicator.", err));
  }, []);

  const [activeTab, setActiveTab] = useState<"dashboard" | "projects" | "subscriptions" | "roadmap" | "reports" | "progress">("dashboard");

  // Load initial dataset from local SQLite database back-end
  useEffect(() => {
    if (!user) {
      setProjects([]);
      setSubscriptions([]);
      setTasks([]);
      setCourses([]);
      setLogs([]);
      setReports([]);
      setAuthLoading(false);
      return;
    }

    setAuthLoading(true);
    const loadAllLocalData = async () => {
      try {
        const [projectsData, subscriptionsData, tasksData, coursesData, logsData, reportsData] = await Promise.all([
          fetch("/api/projects").then((res) => { if (!res.ok) throw new Error(); return res.json(); }).catch(() => []),
          fetch("/api/subscriptions").then((res) => { if (!res.ok) throw new Error(); return res.json(); }).catch(() => []),
          fetch("/api/tasks").then((res) => { if (!res.ok) throw new Error(); return res.json(); }).catch(() => []),
          fetch("/api/courses").then((res) => { if (!res.ok) throw new Error(); return res.json(); }).catch(() => []),
          fetch("/api/logs").then((res) => { if (!res.ok) throw new Error(); return res.json(); }).catch(() => []),
          fetch("/api/reports").then((res) => { if (!res.ok) throw new Error(); return res.json(); }).catch(() => [])
        ]);

        setProjects(projectsData.sort((a: any, b: any) => b.createdAt.localeCompare(a.createdAt)));
        setSubscriptions(subscriptionsData);
        setTasks(tasksData);
        setCourses(coursesData);
        setLogs(logsData.sort((a: any, b: any) => b.date.localeCompare(a.date)));
        setReports(reportsData.sort((a: any, b: any) => b.createdAt.localeCompare(a.createdAt)));
      } catch (err) {
        console.error("Local SQLite synchronization failure:", err);
      } finally {
        setAuthLoading(false);
      }
    };

    loadAllLocalData();
  }, [user]);

  useEffect(() => {
    localStorage.setItem("pl_theme", isDark ? "dark" : "light");
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDark]);

  // Course Utility Actions
  const handleAddCourse = async (newCourse: Course) => {
    if (!user) return;
    try {
      setCourses((prev) => [...prev, newCourse]);
      await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newCourse)
      });
    } catch (err) {
      console.error("Error adding course to SQLite:", err);
    }
  };

  const handleUpdateCourseHours = async (courseId: string, hours: number) => {
    if (!user) return;
    try {
      const c = courses.find((item) => item.id === courseId);
      if (c) {
        const updatedHours = Number((c.completedHours + hours).toFixed(1));
        const status = updatedHours >= c.targetHours ? "completed" : c.status;
        setCourses((prev) => prev.map((item) => item.id === courseId ? { ...item, completedHours: updatedHours, status } : item));
        await fetch(`/api/courses/${courseId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ completedHours: updatedHours, status })
        });
      }
    } catch (err) {
      console.error("Error updating course hours in SQLite:", err);
    }
  };

  const handleToggleCourseStatus = async (courseId: string, status: Course["status"]) => {
    if (!user) return;
    try {
      const c = courses.find((item) => item.id === courseId);
      if (c) {
        const updatedHours = status === "completed" ? c.targetHours : c.completedHours;
        setCourses((prev) => prev.map((item) => item.id === courseId ? { ...item, status, completedHours: updatedHours } : item));
        await fetch(`/api/courses/${courseId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ completedHours: updatedHours, status })
        });
      }
    } catch (err) {
      console.error("Error toggling course status in SQLite:", err);
    }
  };

  const handleDeleteCourse = async (courseId: string) => {
    if (!user) return;
    try {
      setCourses((prev) => prev.filter((c) => c.id !== courseId));
      setLogs((prev) => prev.filter((l) => !(l.targetId === courseId && l.targetType === "course")));
      await fetch(`/api/courses/${courseId}`, {
        method: "DELETE"
      });
    } catch (err) {
      console.error("Error deleting course in SQLite:", err);
    }
  };

  const handleAddLog = async (newLog: ProgressLog) => {
    if (!user) return;
    try {
      setLogs((prev) => [newLog, ...prev]);
      await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newLog)
      });
    } catch (err) {
      console.error("Error logging activity to SQLite:", err);
    }
  };

  const handleDeleteLog = async (logId: string) => {
    if (!user) return;
    try {
      setLogs((prev) => prev.filter((l) => l.id !== logId));
      await fetch(`/api/logs/${logId}`, {
        method: "DELETE"
      });
    } catch (err) {
      console.error("Error deleting log in SQLite:", err);
    }
  };

  // Project utilities
  const handleAddProject = async (newProj: Omit<Project, "id" | "performance">) => {
    if (!user) return;
    try {
      const id = `proj-${Date.now()}`;
      const loadingSpeed = Math.floor(180 + Math.random() * 320); 
      const uptime = Number((98.9 + Math.random() * 1.1).toFixed(2));
      const healthScore = Math.floor(82 + Math.random() * 17);

      const project: Project = {
        ...newProj,
        id,
        performance: {
          uptime,
          loadingSpeed,
          healthScore,
          lastChecked: new Date().toISOString()
        }
      };
      setProjects((prev) => [project, ...prev]);
      await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(project)
      });
    } catch (err) {
      console.error("Error adding project to SQLite:", err);
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    if (!user) return;
    try {
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      setSubscriptions((prev) => prev.filter((s) => s.projectId !== projectId));
      setTasks((prev) => prev.filter((t) => t.projectId !== projectId));
      await fetch(`/api/projects/${projectId}`, {
        method: "DELETE"
      });
    } catch (err) {
      console.error("Error deleting project in SQLite:", err);
    }
  };

  const handleCheckPerformance = async (projectId: string) => {
    if (!user) return;
    try {
      const p = projects.find(item => item.id === projectId);
      if (p) {
        const updatedSpeed = Math.floor(120 + Math.random() * 380);
        const updatedUptime = Number((99.2 + Math.random() * 0.8).toFixed(2));
        const updatedHealth = Math.min(
          100,
          Math.floor(
            100 - (updatedSpeed > 400 ? (updatedSpeed - 400) / 10 : 0) - (100 - updatedUptime) * 30
          )
        );
        const performance = {
          uptime: updatedUptime,
          loadingSpeed: updatedSpeed,
          healthScore: updatedHealth,
          lastChecked: new Date().toISOString()
        };
        setProjects((prev) => prev.map((item) => item.id === projectId ? { ...item, performance } : item));
        await fetch(`/api/projects/${projectId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ performance })
        });
      }
    } catch (err) {
      console.error("Error checking diagnostic performance:", err);
    }
  };

  // Subscription utilities
  const handleAddSubscription = async (newSub: Omit<Subscription, "id" | "projectName">) => {
    if (!user) return;
    try {
      const id = `sub-${Date.now()}`;
      const linkedProject = projects.find(p => p.id === newSub.projectId);
      const projectName = linkedProject ? linkedProject.name : "Unlinked Operations";

      const subscription: Subscription = {
        ...newSub,
        id,
        projectName
      };
      setSubscriptions((prev) => [...prev, subscription]);
      await fetch("/api/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription)
      });
    } catch (err) {
      console.error("Error adding subscription:", err);
    }
  };

  const handleDeleteSubscription = async (subId: string) => {
    if (!user) return;
    try {
      setSubscriptions((prev) => prev.filter((s) => s.id !== subId));
      await fetch(`/api/subscriptions/${subId}`, {
        method: "DELETE"
      });
    } catch (err) {
      console.error("Error deleting subscription:", err);
    }
  };

  const handleToggleSubStatus = async (subId: string) => {
    if (!user) return;
    try {
      const s = subscriptions.find(item => item.id === subId);
      if (s) {
        const newStatus = s.status === "active" ? "canceled" : "active";
        setSubscriptions((prev) => prev.map((item) => item.id === subId ? { ...item, status: newStatus } : item));
        await fetch(`/api/subscriptions/${subId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: newStatus })
        });
      }
    } catch (err) {
      console.error("Error toggling subscription status:", err);
    }
  };

  // Task / Backlog utilities
  const handleAddTask = async (newTask: Omit<Task, "id" | "projectName">) => {
    if (!user) return;
    try {
      const id = `task-${Date.now()}`;
      const linkedProj = projects.find(p => p.id === newTask.projectId);
      const projectName = linkedProj ? linkedProj.name : "Unassigned Milestone";

      const task: Task = {
        ...newTask,
        id,
        projectName
      };
      setTasks((prev) => [...prev, task]);
      await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(task)
      });
    } catch (err) {
      console.error("Error creating backlog task:", err);
    }
  };

  const handleUpdateTaskStatus = async (taskId: string, newStatus: Task["status"]) => {
    if (!user) return;
    try {
      setTasks((prev) => prev.map((item) => item.id === taskId ? { ...item, status: newStatus } : item));
      await fetch(`/api/tasks/${taskId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
    } catch (err) {
      console.error("Error updating task status:", err);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!user) return;
    try {
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      await fetch(`/api/tasks/${taskId}`, {
        method: "DELETE"
      });
    } catch (err) {
      console.error("Error deleting backlog task:", err);
    }
  };

  const handleAddGeneratedReport = async (newReport: DiagnosticReport) => {
    if (!user) return;
    try {
      setReports((prev) => [newReport, ...prev]);
      await fetch("/api/reports/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newReport)
      });
    } catch (err) {
      console.error("Error saving compiled report:", err);
    }
  };

  // Helper metric jointer
  const getProjectActiveSubsCost = (projectId: string) => {
    return subscriptions
      .filter(s => s.projectId === projectId && s.status === "active")
      .reduce((acc, cur) => {
        const cost = cur.cost || 0;
        return acc + (cur.billingCycle === "yearly" ? cost / 12 : cost);
      }, 0);
  };

  if (authLoading) {
    return (
      <div className={`min-h-screen flex flex-col items-center justify-center transition-colors duration-300 ${isDark ? "bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-900"}`} id="loader-screen">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-sm shadow-indigo-500/10 animate-bounce" id="loader-emblem">
            <Server className="w-6 h-6" />
          </div>
          <p className="text-xs font-mono tracking-widest text-indigo-500 animate-pulse font-bold" id="loader-tagline">ESTABLISHING SECURE CONNECTION...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className={`min-h-screen flex flex-col items-center justify-center p-6 transition-colors duration-300 ${isDark ? "bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-900"}`} id="auth-gate-screen">
        <div className={`w-full max-w-md p-8 rounded-3xl border shadow-xl flex flex-col items-center text-center transition-all ${isDark ? "bg-slate-900 border-slate-800" : "bg-white border-gray-150"}`} id="auth-gate-card">
          <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-md shadow-indigo-500/10 mb-6" id="auth-gate-emblem">
            <Server className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-display font-black uppercase tracking-wider text-gray-900 dark:text-white" id="auth-gate-title">Freelance Office</h1>
          <span className={`text-xs font-mono font-semibold mb-6 ${isDark ? "text-indigo-400" : "text-indigo-600"}`} id="auth-gate-subtitle">Operations & Billing Auditor</span>
          
          <div className="flex w-full p-1 rounded-2xl bg-slate-100 dark:bg-slate-805 bg-slate-100/80 dark:bg-slate-950/50 border dark:border-slate-800 p-1 mb-6" id="auth-tab-group">
            <button
              onClick={() => { setAuthMode("login"); setAuthError(""); }}
              className={`flex-1 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${authMode === "login" ? "bg-white dark:bg-slate-900 shadow-sm text-indigo-600 dark:text-indigo-400" : "text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200"}`}
              id="tab-login"
            >
              Sign In
            </button>
            <button
              onClick={() => { setAuthMode("register"); setAuthError(""); }}
              className={`flex-1 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${authMode === "register" ? "bg-white dark:bg-slate-900 shadow-sm text-indigo-600 dark:text-indigo-400" : "text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200"}`}
              id="tab-register"
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="w-full text-left space-y-4" id="auth-form-body">
            {authMode === "register" && (
              <div className="space-y-1.5" id="group-name">
                <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="Arnold Akandinda"
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  className={`w-full px-4 py-2.5 rounded-xl border text-xs font-sans focus:outline-none focus:ring-2 focus:ring-indigo-550/20 transition-all ${isDark ? "bg-slate-950 border-slate-800 text-white placeholder-slate-700" : "bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400"}`}
                  id="input-name"
                />
              </div>
            )}

            <div className="space-y-1.5" id="group-email">
              <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">Email Address</label>
              <input
                type="email"
                required
                placeholder="arnold@domain.com"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                className={`w-full px-4 py-2.5 rounded-xl border text-xs font-sans focus:outline-none focus:ring-2 focus:ring-indigo-550/20 transition-all ${isDark ? "bg-slate-950 border-slate-800 text-white placeholder-slate-700" : "bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400"}`}
                id="input-email"
              />
            </div>

            <div className="space-y-1.5" id="group-password">
              <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">Password</label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                className={`w-full px-4 py-2.5 rounded-xl border text-xs font-sans focus:outline-none focus:ring-2 focus:ring-indigo-550/20 transition-all ${isDark ? "bg-slate-950 border-slate-800 text-white placeholder-slate-705" : "bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400"}`}
                id="input-password"
              />
            </div>

            {authError && (
              <div className="p-3 text-xs rounded-xl bg-red-500/15 border border-red-500/20 text-red-650 dark:text-red-400 text-center font-sans" id="auth-error-alert">
                ⚠️ {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full flex items-center justify-center gap-3 px-6 py-3.5 bg-indigo-650 hover:bg-indigo-600 disabled:opacity-50 text-white rounded-2xl font-sans font-semibold text-sm transition-all shadow-md active:scale-98 cursor-pointer mt-2"
              id="auth-submit-btn"
            >
              {authSubmitting ? "Syncing operational node..." : (authMode === "login" ? "Verify Credentials & Enter" : "Register Credentials & Enter")}
            </button>
          </form>

          <div className="w-full relative flex py-4 items-center justify-center text-[10px] font-mono font-black uppercase tracking-widest text-gray-450 dark:text-slate-600" id="divider-or">
            <span className="w-full border-t border-slate-850/10 dark:border-slate-800 absolute" />
            <span className="bg-white dark:bg-slate-900 px-3.5 relative">OR</span>
          </div>

          <button
            type="button"
            onClick={handleGuestSession}
            className={`w-full flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border text-xs font-mono transition-all cursor-pointer ${isDark ? "bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200" : "bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100 hover:text-gray-700"}`}
            id="auth-guest-bypass-btn"
          >
            Launch Standalone Demo Session
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex flex-col font-sans antialiased pb-12 transition-colors duration-350 ${isDark ? "bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-900"}`} id="applet-viewport-frame">
      {/* Pristine Modern Header Bar */}
      <header className={`border-b sticky top-0 z-40 print:hidden transition-colors duration-300 ${isDark ? "bg-slate-900 border-slate-800" : "bg-white border-gray-150"}`} id="navigation-topbar">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-sm shadow-indigo-500/10" id="brand-emblem">
              <Server className="w-5 h-5 leading-none" />
            </div>
            <div>
              <h1 className="text-sm font-display font-black uppercase tracking-wider text-gray-900 dark:text-white">Freelance Office</h1>
              <span className={`text-[10px] font-mono font-semibold ${isDark ? "text-indigo-400" : "text-indigo-600"}`}>Operations & Billing Auditor</span>
            </div>
          </div>

          <div className="flex items-center gap-5">
            {/* Real-time secure local active badge */}
            <div className={`hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-mono border ${isDark ? "border-slate-800 bg-slate-900/50 text-emerald-400" : "border-gray-150 bg-gray-50 text-emerald-650"}`} id="sync-indicator">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
              <span>{isPg ? "POSTGRESQL ACTIVE" : "SQLITE ACTIVE"}</span>
            </div>

            {/* Quick Metrics Badge right-aligned */}
            <div className="hidden sm:flex items-center gap-6 text-xs font-mono mr-1">
              <div className="space-y-0.5">
                <span className={isDark ? "text-slate-400" : "text-gray-500"}>Gross Earnings:</span>
                <p className={`font-bold ${isDark ? "text-slate-100" : "text-gray-900"}`}>{formatCurrency(projects.reduce((acc, p) => acc + p.paidAmount, 0), currencyCode)}</p>
              </div>
              <div className={`space-y-0.5 border-l pl-6 ${isDark ? "border-slate-800" : "border-gray-150"}`}>
                <span className={isDark ? "text-slate-400" : "text-gray-500"}>Hosting Cost:</span>
                <p className="font-bold text-red-500 dark:text-red-400">
                  {formatCurrency(
                    subscriptions
                      .filter(s => s.status === "active")
                      .reduce((acc, s) => acc + (s.billingCycle === "yearly" ? s.cost / 12 : s.cost), 0),
                    currencyCode
                  )}/mo
                </p>
              </div>
            </div>

            {/* Global Currency selector */}
            <div className="flex items-center gap-1.5" id="currency-select-container">
              <select
                value={currencyCode}
                onChange={(e) => {
                  const val = e.target.value;
                  setCurrencyCode(val);
                  localStorage.setItem("fo_currency", val);
                }}
                className={`text-xs font-mono font-bold rounded-xl px-2.5 py-2 border transition-all cursor-pointer ${
                  isDark
                    ? "bg-slate-800 border-slate-705 text-slate-200 focus:border-indigo-500 focus:bg-slate-900"
                    : "bg-gray-50 border-gray-150 text-indigo-600 focus:border-indigo-400 focus:bg-white"
                }`}
                title="Select Currency"
                id="global-currency-selector"
              >
                {CURRENCIES.map(curr => (
                  <option key={curr.code} value={curr.code}>
                    {curr.code} ({curr.symbol})
                  </option>
                ))}
              </select>
            </div>

            {/* Premium Dark Mode Toggler */}
            <button
              onClick={() => setIsDark(!isDark)}
              className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                isDark
                  ? "bg-slate-800 border-slate-700 text-amber-400 hover:text-amber-300 hover:bg-slate-750"
                  : "bg-gray-50 border-gray-150 text-indigo-600 hover:bg-gray-100"
              }`}
              title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              id="theme-toggler"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Offline Lock Console Button */}
            <button
              onClick={() => {
                localStorage.removeItem("fo_user");
                setUser(null);
              }}
              className={`flex items-center gap-2 text-xs font-mono px-3.5 py-2.5 rounded-xl border transition-all cursor-pointer ${
                isDark
                  ? "bg-slate-800 border-slate-700 text-slate-350 hover:text-white hover:bg-slate-750"
                  : "bg-gray-50 border-gray-150 text-gray-550 hover:bg-gray-100 hover:text-gray-905"
              }`}
              title="Lock Console"
              id="signout-button"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Lock Session</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Scaffold Content Wrapper */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 flex-1 w-full grid grid-cols-1 lg:grid-cols-4 gap-8" id="scaffold-layout">
        {/* Navigation Sidebar Panel */}
        <nav className="space-y-1.5 lg:col-span-1 print:hidden" id="scaffold-sidebar">
          <span className={`text-[10px] font-mono font-bold pl-3 uppercase tracking-widest ${isDark ? "text-slate-500" : "text-gray-400"}`}>Main Modules</span>
          
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-sans font-medium transition-all cursor-pointer ${
              activeTab === "dashboard"
                ? "bg-indigo-600 font-semibold text-white shadow-sm"
                : isDark
                  ? "bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white border border-slate-800 hover:border-slate-700"
                  : "bg-white hover:bg-gray-100 text-gray-700 hover:text-gray-900 border border-transparent hover:border-gray-150"
            }`}
            id="nav-trigger-dashboard"
          >
            <LayoutDashboard className="w-4 h-4" />
            Control Dashboard
          </button>

          <button
            onClick={() => setActiveTab("projects")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-sans font-medium transition-all cursor-pointer ${
              activeTab === "projects"
                ? "bg-indigo-600 font-semibold text-white shadow-sm"
                : isDark
                  ? "bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white border border-slate-800 hover:border-slate-700"
                  : "bg-white hover:bg-gray-100 text-gray-700 hover:text-gray-900 border border-transparent hover:border-gray-150"
            }`}
            id="nav-trigger-projects"
          >
            <FolderCode className="w-4 h-4" />
            Project Directory
          </button>

          <button
            onClick={() => setActiveTab("subscriptions")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-sans font-medium transition-all cursor-pointer ${
              activeTab === "subscriptions"
                ? "bg-indigo-600 font-semibold text-white shadow-sm"
                : isDark
                  ? "bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white border border-slate-800 hover:border-slate-700"
                  : "bg-white hover:bg-gray-100 text-gray-700 hover:text-gray-900 border border-transparent hover:border-gray-150"
            }`}
            id="nav-trigger-subscriptions"
          >
            <CreditCard className="w-4 h-4" />
            Subscription Ledger
          </button>

          <button
            onClick={() => setActiveTab("roadmap")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-sans font-medium transition-all cursor-pointer ${
              activeTab === "roadmap"
                ? "bg-indigo-600 font-semibold text-white shadow-sm"
                : isDark
                  ? "bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white border border-slate-800 hover:border-slate-700"
                  : "bg-white hover:bg-gray-100 text-gray-700 hover:text-gray-900 border border-transparent hover:border-gray-150"
            }`}
            id="nav-trigger-roadmap"
          >
            <ClipboardList className="w-4 h-4" />
            Future Backlog
          </button>

          <button
            onClick={() => setActiveTab("progress")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-sans font-medium transition-all cursor-pointer ${
              activeTab === "progress"
                ? "bg-indigo-600 font-semibold text-white shadow-sm"
                : isDark
                  ? "bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white border border-slate-800 hover:border-slate-700"
                  : "bg-white hover:bg-gray-100 text-gray-700 hover:text-gray-900 border border-transparent hover:border-gray-150"
            }`}
            id="nav-trigger-progress"
          >
            <Flame className="w-4 h-4 text-orange-500" />
            Daily Progress
          </button>

          <div className={`pt-4 border-t mt-4 space-y-1.5 flex flex-col ${isDark ? "border-slate-800" : "border-gray-200"}`}>
            <span className={`text-[10px] font-mono font-bold pl-3 uppercase tracking-widest ${isDark ? "text-slate-500" : "text-gray-400"}`}>Auditing System</span>
            <button
              onClick={() => setActiveTab("reports")}
              className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl text-xs font-sans font-semibold transition-all relative cursor-pointer ${
                activeTab === "reports"
                  ? "bg-emerald-650 text-white shadow-sm"
                  : isDark
                    ? "bg-slate-900 hover:bg-slate-850 text-slate-250 hover:text-white border border-slate-800 hover:border-slate-700"
                    : "bg-white hover:bg-gray-100 text-gray-800 hover:text-gray-950 border border-transparent hover:border-gray-150"
              }`}
              id="nav-trigger-reports"
            >
              <Sparkles className="w-4 h-4 animate-pulse text-amber-400" />
              Diagnostics Office
              {reports.length > 0 && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 bg-red-500 text-white text-[9px] font-mono font-semibold rounded-full flex items-center justify-center animate-bounce">
                  {reports[0].suggestedActions?.length || 0}
                </span>
              )}
            </button>
          </div>
        </nav>

        {/* Primary View Frame */}
        <div className="lg:col-span-3 min-w-0 animate-fade-in" id="scaffold-viewframe">
          {activeTab === "dashboard" && (
            <div className="space-y-6 animate-fade-in" id="view-dashboard">
              <DashboardStats
                projects={projects}
                subscriptions={subscriptions}
                taskCount={tasks.filter(t => t.status !== "completed").length}
                isDark={isDark}
                currencyCode={currencyCode}
              />
              <ProjectsTab
                projects={projects}
                getProjectActiveSubsCost={getProjectActiveSubsCost}
                onAddProject={handleAddProject}
                onDeleteProject={handleDeleteProject}
                onCheckPerformance={handleCheckPerformance}
                isDark={isDark}
                currencyCode={currencyCode}
              />
            </div>
          )}

          {activeTab === "projects" && (
            <div className="animate-fade-in" id="view-projects">
              <ProjectsTab
                projects={projects}
                getProjectActiveSubsCost={getProjectActiveSubsCost}
                onAddProject={handleAddProject}
                onDeleteProject={handleDeleteProject}
                onCheckPerformance={handleCheckPerformance}
                isDark={isDark}
                currencyCode={currencyCode}
              />
            </div>
          )}

          {activeTab === "subscriptions" && (
            <div className="animate-fade-in" id="view-subscriptions">
              <SubscriptionsTab
                subscriptions={subscriptions}
                projects={projects}
                onAddSubscription={handleAddSubscription}
                onDeleteSubscription={handleDeleteSubscription}
                onToggleSubStatus={handleToggleSubStatus}
                isDark={isDark}
                currencyCode={currencyCode}
              />
            </div>
          )}

          {activeTab === "roadmap" && (
            <div className="animate-fade-in" id="view-roadmap">
              <RoadmapTab
                tasks={tasks}
                projects={projects}
                onAddTask={handleAddTask}
                onUpdateTaskStatus={handleUpdateTaskStatus}
                onDeleteTask={handleDeleteTask}
                isDark={isDark}
              />
            </div>
          )}

          {activeTab === "reports" && (
            <div className="animate-fade-in" id="view-reports">
              <ReportsTab
                projects={projects}
                subscriptions={subscriptions}
                tasks={tasks}
                reportsList={reports}
                onAddGeneratedReport={handleAddGeneratedReport}
                isDark={isDark}
              />
            </div>
          )}

          {activeTab === "progress" && (
            <div className="animate-fade-in" id="view-progress">
              <ProgressTrackerTab
                projects={projects}
                courses={courses}
                logs={logs}
                onAddCourse={handleAddCourse}
                onUpdateCourseHours={handleUpdateCourseHours}
                onToggleCourseStatus={handleToggleCourseStatus}
                onDeleteCourse={handleDeleteCourse}
                onAddLog={handleAddLog}
                onDeleteLog={handleDeleteLog}
                isDark={isDark}
              />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
