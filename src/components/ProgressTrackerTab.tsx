import React, { useState, useMemo } from "react";
import { Project, Course, ProgressLog } from "../types";
import {
  BookOpen,
  Plus,
  Flame,
  Clock,
  Sparkles,
  Star,
  Trash2,
  Calendar,
  GraduationCap,
  TrendingUp,
  CheckCircle2,
  Target,
  Award,
  ChevronRight,
  Filter,
  Check,
  AlertCircle
} from "lucide-react";

interface ProgressTrackerTabProps {
  projects: Project[];
  courses: Course[];
  logs: ProgressLog[];
  onAddCourse: (newCourse: Course) => void;
  onUpdateCourseHours: (courseId: string, hours: number) => void;
  onToggleCourseStatus: (courseId: string, status: Course["status"]) => void;
  onDeleteCourse: (courseId: string) => void;
  onAddLog: (newLog: ProgressLog) => void;
  onDeleteLog: (logId: string) => void;
  isDark: boolean;
}

export default function ProgressTrackerTab({
  projects,
  courses,
  logs,
  onAddCourse,
  onUpdateCourseHours,
  onToggleCourseStatus,
  onDeleteCourse,
  onAddLog,
  onDeleteLog,
  isDark
}: ProgressTrackerTabProps) {
  // Navigation / UI states
  const [showCourseForm, setShowCourseForm] = useState(false);
  const [showLogForm, setShowLogForm] = useState(false);
  const [logFilter, setLogFilter] = useState<"all" | "project" | "course">("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Course Form Fields
  const [courseName, setCourseName] = useState("");
  const [courseProvider, setCourseProvider] = useState("");
  const [courseTargetHours, setCourseTargetHours] = useState(25);

  // Log Form Fields
  const [logTargetType, setLogTargetType] = useState<"project" | "course">("project");
  const [logTargetId, setLogTargetId] = useState("");
  const [logDate, setLogDate] = useState("2026-06-12"); // Defaulting to current local time metadata
  const [logHours, setLogHours] = useState(2);
  const [logProductivity, setLogProductivity] = useState(4);
  const [logSummary, setLogSummary] = useState("");
  const [bulletText, setBulletText] = useState("");
  const [logBullets, setLogBullets] = useState<string[]>([]);

  // Local helper for adding a bullet point to the active log form
  const handleAddBullet = (e: React.FormEvent) => {
    e.preventDefault();
    if (bulletText.trim()) {
      setLogBullets(prev => [...prev, bulletText.trim()]);
      setBulletText("");
    }
  };

  const handleRemoveBullet = (index: number) => {
    setLogBullets(prev => prev.filter((_, i) => i !== index));
  };

  // Submit course
  const handleSubmitCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseName.trim()) return;

    const newCourse: Course = {
      id: `course-${Date.now()}`,
      name: courseName.trim(),
      provider: courseProvider.trim() || "Self-Study",
      targetHours: Math.max(1, courseTargetHours),
      completedHours: 0,
      status: "active",
      createdAt: new Date().toISOString().split("T")[0]
    };

    onAddCourse(newCourse);
    setCourseName("");
    setCourseProvider("");
    setCourseTargetHours(25);
    setShowCourseForm(false);
  };

  // Submit Progress Log
  const handleSubmitLog = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Determine the target ID
    let finalTargetId = logTargetId;
    if (!finalTargetId) {
      if (logTargetType === "project" && projects.length > 0) {
        finalTargetId = projects[0].id;
      } else if (logTargetType === "course" && courses.length > 0) {
        finalTargetId = courses[0].id;
      } else {
        return; // No target available
      }
    }

    // Capture target name
    let targetName = "Unknown Target";
    if (logTargetType === "project") {
      const match = projects.find(p => p.id === finalTargetId);
      if (match) targetName = match.name;
    } else {
      const match = courses.find(c => c.id === finalTargetId);
      if (match) targetName = match.name;
    }

    const newLog: ProgressLog = {
      id: `log-${Date.now()}`,
      date: logDate,
      targetId: finalTargetId,
      targetType: logTargetType,
      targetName,
      hoursSpent: Number(logHours) || 1,
      summary: logSummary.trim() || "Worked on deliverables and logged progression parameters",
      accomplishments: logBullets.length > 0 ? logBullets : ["Incremental progression milestones updated"],
      productivityRating: logProductivity
    };

    onAddLog(newLog);

    // If it was logged against a Course, auto-increment the course's completed hours!
    if (logTargetType === "course") {
      onUpdateCourseHours(finalTargetId, Number(logHours) || 1);
    }

    // Reset Form
    setLogSummary("");
    setLogBullets([]);
    setShowLogForm(false);
  };

  // Switch log target type in form resets selected target ID
  const handleTargetTypeChange = (type: "project" | "course") => {
    setLogTargetType(type);
    if (type === "project" && projects.length > 0) {
      setLogTargetId(projects[0].id);
    } else if (type === "course" && courses.length > 0) {
      setLogTargetId(courses[0].id);
    } else {
      setLogTargetId("");
    }
  };

  // CONSECUTIVE STREAK CALCULATION (DYNAMIC)
  const currentStreak = useMemo(() => {
    // Collect all unique log dates in descending order
    const logDates = Array.from(new Set(logs.map(log => log.date))).sort().reverse();
    if (logDates.length === 0) return 0;

    let streak = 0;
    const todayStr = "2026-06-12"; // Standard target anchor
    const today = new Date(todayStr);

    // Dynamic date subtraction builder
    const getPastDateStr = (daysAgo: number) => {
      const d = new Date(today);
      d.setDate(d.getDate() - daysAgo);
      return d.toISOString().split("T")[0];
    };

    // Calculate streak from either today or yesterday
    let checkDayIndex = 0;
    const dateToday = getPastDateStr(0);
    const dateYesterday = getPastDateStr(1);

    const hasLogToday = logDates.includes(dateToday);
    const hasLogYesterday = logDates.includes(dateYesterday);

    if (!hasLogToday && !hasLogYesterday) {
      return 0; // Streak broken
    }

    // Start evaluation daysAgo
    let daysAgo = hasLogToday ? 0 : 1;
    while (true) {
      const dayToCheck = getPastDateStr(daysAgo);
      if (logDates.includes(dayToCheck)) {
        streak++;
        daysAgo++;
      } else {
        break; // Streak terminates
      }
    }

    return streak;
  }, [logs]);

  // Aggregate stats
  const totalHoursLogged = useMemo(() => {
    return logs.reduce((acc, l) => acc + l.hoursSpent, 0);
  }, [logs]);

  const hoursLoggedToday = useMemo(() => {
    return logs
      .filter(l => l.date === "2026-06-12")
      .reduce((acc, l) => acc + l.hoursSpent, 0);
  }, [logs]);

  // Filtered lists
  const filteredLogs = useMemo(() => {
    return logs
      .filter(log => {
        if (logFilter === "project" && log.targetType !== "project") return false;
        if (logFilter === "course" && log.targetType !== "course") return false;
        
        if (searchQuery.trim()) {
          const query = searchQuery.toLowerCase();
          return (
            log.targetName.toLowerCase().includes(query) ||
            log.summary.toLowerCase().includes(query) ||
            log.accomplishments.some(acc => acc.toLowerCase().includes(query))
          );
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date)); // Sort chronologically descending
  }, [logs, logFilter, searchQuery]);

  // Commit heatmap grid data (last 14 days)
  const heatmapData = useMemo(() => {
    const today = new Date("2026-06-12");
    const gridDays = [];
    for (let i = 13; i >= 0; i--) {
      const temp = new Date(today);
      temp.setDate(temp.getDate() - i);
      const dateString = temp.toISOString().split("T")[0];
      const hours = logs
        .filter(l => l.date === dateString)
        .reduce((sum, l) => sum + l.hoursSpent, 0);
      
      const dayName = temp.toLocaleDateString("en-US", { weekday: "narrow" });
      gridDays.push({ date: dateString, hours, dayName });
    }
    return gridDays;
  }, [logs]);

  // Daily tracker chart data (past 7 days index)
  const last7DaysChartData = useMemo(() => {
    const today = new Date("2026-06-12");
    const chartDays = [];
    for (let i = 6; i >= 0; i--) {
      const temp = new Date(today);
      temp.setDate(temp.getDate() - i);
      const dateString = temp.toISOString().split("T")[0];
      const projectHours = logs
        .filter(l => l.date === dateString && l.targetType === "project")
        .reduce((sum, l) => sum + l.hoursSpent, 0);
      const courseHours = logs
        .filter(l => l.date === dateString && l.targetType === "course")
        .reduce((sum, l) => sum + l.hoursSpent, 0);
      const totalHours = projectHours + courseHours;

      const label = temp.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      chartDays.push({ label, projectHours, courseHours, totalHours });
    }
    return chartDays;
  }, [logs]);

  // Maximum hours for scaling custom bar chart
  const maxDayHours = useMemo(() => {
    const maxVal = Math.max(...last7DaysChartData.map(d => d.totalHours), 1);
    return Math.max(maxVal, 4); // Scale up to at least 4 hours
  }, [last7DaysChartData]);

  return (
    <div className="space-y-6" id="progress-tracker-tab-root">
      
      {/* 1. Header Information Panel */}
      <div className={`p-6 border rounded-2xl ${
        isDark ? "bg-slate-900 border-slate-800 text-slate-100" : "bg-white border-gray-100 text-gray-900"
      }`} id="tracker-overview-panel">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-display font-extrabold flex items-center gap-2">
              <span className="p-2 h-9 w-9 bg-orange-550/15 text-orange-500 rounded-lg flex items-center justify-center">
                <Flame className="w-5 h-5" />
              </span>
              Daily Progress & Learning Tracker
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Incorporate daily scheduling rhythm. Log progression counters on client project boards or educational learning material.
            </p>
          </div>
          
          <div className="flex flex-wrap items-center gap-3.5">
            <button
              onClick={() => {
                setShowLogForm(!showLogForm);
                // Set default target
                if (logTargetType === "project" && projects.length > 0) {
                  setLogTargetId(projects[0].id);
                } else if (logTargetType === "course" && courses.length > 0) {
                  setLogTargetId(courses[0].id);
                }
              }}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold shadow-sm transition-all cursor-pointer ${
                isDark 
                  ? "bg-indigo-650 hover:bg-indigo-600 text-white" 
                  : "bg-indigo-600 hover:bg-indigo-550 text-white"
              }`}
            >
              <Plus className="w-4 h-4" />
              Log Daily Progress
            </button>
            <button
              onClick={() => setShowCourseForm(!showCourseForm)}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                isDark
                  ? "bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-750"
                  : "bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100"
              }`}
            >
              <GraduationCap className="w-4 h-4 text-indigo-505" />
              Add Learn Course
            </button>
          </div>
        </div>

        {/* Dynamic Gamification Ribbon Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-100 dark:border-slate-800/80">
          
          <div className={`p-4 rounded-xl flex items-center gap-3.5 border ${isDark ? "bg-slate-950/60 border-slate-800/40" : "bg-slate-50/50 border-gray-105"}`}>
            <div className={`p-2.5 rounded-xl flex items-center justify-center ${isDark ? "bg-orange-500/10 text-orange-400" : "bg-orange-50 text-orange-600"}`}>
              <Flame className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <span className="text-[9px] font-mono font-bold uppercase block text-slate-400 dark:text-slate-500">Consecutive Streak</span>
              <p className="text-lg font-display font-extrabold flex items-baseline gap-1">
                {currentStreak}
                <span className="text-xs font-sans font-medium text-slate-400">days</span>
              </p>
            </div>
          </div>

          <div className={`p-4 rounded-xl flex items-center gap-3.5 border ${isDark ? "bg-slate-950/60 border-slate-800/40" : "bg-slate-50/50 border-gray-105"}`}>
            <div className={`p-2.5 rounded-xl flex items-center justify-center ${isDark ? "bg-indigo-500/10 text-indigo-400" : "bg-indigo-55 text-indigo-600"} `}>
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[9px] font-mono font-bold uppercase block text-slate-400 dark:text-slate-500">Cumulative Work Logged</span>
              <p className="text-lg font-display font-extrabold flex items-baseline gap-1">
                {totalHoursLogged.toFixed(1)}
                <span className="text-xs font-sans font-medium text-slate-400">hours</span>
              </p>
            </div>
          </div>

          <div className={`p-4 rounded-xl flex items-center gap-3.5 border ${isDark ? "bg-slate-950/60 border-slate-800/40" : "bg-slate-50/50 border-gray-105"}`}>
            <div className={`p-2.5 rounded-xl flex items-center justify-center ${isDark ? "bg-emerald-500/10 text-emerald-450" : "bg-emerald-50 text-emerald-600"}`}>
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[9px] font-mono font-bold uppercase block text-slate-400 dark:text-slate-500">Invested Work Today</span>
              <p className="text-lg font-display font-extrabold flex items-baseline gap-1">
                {hoursLoggedToday.toFixed(1)}
                <span className="text-xs font-sans font-medium text-slate-400">hours</span>
              </p>
            </div>
          </div>

          <div className={`p-4 rounded-xl flex items-center gap-3.5 border ${isDark ? "bg-slate-950/60 border-slate-800/40" : "bg-slate-50/50 border-gray-105"}`}>
            <div className={`p-2.5 rounded-xl flex items-center justify-center ${isDark ? "bg-teal-500/10 text-teal-400" : "bg-teal-50 text-teal-605"}`}>
              <Target className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[9px] font-mono font-bold uppercase block text-slate-400 dark:text-slate-500">Tracked Units</span>
              <p className="text-lg font-display font-extrabold flex items-baseline gap-1">
                {projects.length + courses.filter(c => c.status === "active").length}
                <span className="text-xs font-sans font-medium text-slate-400">active</span>
              </p>
            </div>
          </div>

        </div>

        {/* Learning Commitment Calendar Heatmap */}
        <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800/60">
          <div className="flex items-center justify-between mb-3 text-xs">
            <span className="font-mono text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500">14-Day Commitment Pulse</span>
            <div className="flex items-center gap-1.5 text-[9px] font-mono text-slate-500 dark:text-slate-400">
              <span>Less</span>
              <span className="w-2.5 h-2.5 bg-slate-100 dark:bg-slate-800 rounded"></span>
              <span className="w-2.5 h-2.5 bg-indigo-500/30 rounded"></span>
              <span className="w-2.5 h-2.5 bg-indigo-505 rounded"></span>
              <span className="w-2.5 h-2.5 bg-orange-500 rounded"></span>
              <span>More Active</span>
            </div>
          </div>
          
          <div className="grid gap-2 text-center" style={{ gridTemplateColumns: "repeat(14, minmax(0, 1fr))" }} id="heatmap-calendar-grid">
            {heatmapData.map((day, idx) => {
              // Color mapping based on hours
              let colorClass = "bg-slate-100 dark:bg-slate-800/80";
              if (day.hours > 0 && day.hours <= 1.5) {
                colorClass = "bg-indigo-500/35 text-indigo-805 dark:text-indigo-200 border border-indigo-500/25";
              } else if (day.hours > 1.5 && day.hours <= 3) {
                colorClass = "bg-indigo-500 text-white border border-indigo-600";
              } else if (day.hours > 3) {
                colorClass = "bg-orange-500 text-white border border-orange-600 font-bold";
              }

              const isToday = day.date === "2026-06-12";

              return (
                <div 
                  key={day.date} 
                  className="space-y-1 group relative"
                  title={`${day.date}: ${day.hours} hr logged`}
                >
                  <div className={`h-8 rounded-lg flex items-center justify-center text-[10px] font-mono transition-all ${colorClass} ${
                    isToday ? "ring-2 ring-indigo-600 dark:ring-indigo-400 ring-offset-2 ring-offset-slate-950" : ""
                  }`}>
                    {day.hours > 0 ? `${day.hours.toFixed(0)}h` : "0"}
                  </div>
                  <span className="text-[9px] font-mono text-slate-400 uppercase tracking-widest block select-none">
                    {day.dayName}
                  </span>
                  
                  {/* Tooltip on hover */}
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 bg-slate-900 border border-slate-800 text-white text-[9px] font-mono py-1 px-2 rounded hidden group-hover:block whitespace-nowrap z-50 shadow-md">
                    {day.date} &bull; {day.hours} hours work
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* 2. Slide Open Creation Cabinets */}
      {showCourseForm && (
        <form onSubmit={handleSubmitCourse} className={`p-6 border rounded-2xl animate-fade-in ${
          isDark ? "bg-slate-900 border-slate-800 text-slate-100" : "bg-white border-gray-100 text-gray-900"
        }`} id="course-addition-form">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-display font-extrabold text-sm flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-orange-500" />
              Enroll Course Undertaking
            </h3>
            <button 
              type="button" 
              onClick={() => setShowCourseForm(false)} 
              className="text-xs font-mono text-slate-500 hover:text-slate-350 cursor-pointer"
            >
              Cancel Archive
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5 col-span-1">
              <label className="text-[10px] font-mono font-bold text-slate-400 block uppercase">Course Title Name</label>
              <input
                type="text"
                required
                placeholder="e.g. LLMs Deep Learning Foundations"
                value={courseName}
                onChange={e => setCourseName(e.target.value)}
                className={`w-full text-xs p-3 rounded-xl border font-sans focus:outline-none focus:ring-1 focus:ring-indigo-500 ${
                  isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-gray-200 text-gray-900"
                }`}
              />
            </div>

            <div className="space-y-1.5 col-span-1">
              <label className="text-[10px] font-mono font-bold text-slate-400 block uppercase">Instructor/Platform Provider</label>
              <input
                type="text"
                placeholder="e.g. Coursera / Andrew Ng"
                value={courseProvider}
                onChange={e => setCourseProvider(e.target.value)}
                className={`w-full text-xs p-3 rounded-xl border font-sans focus:outline-none focus:ring-1 focus:ring-indigo-500 ${
                  isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-gray-200 text-gray-900"
                }`}
              />
            </div>

            <div className="space-y-1.5 col-span-1">
              <label className="text-[10px] font-mono font-bold text-slate-400 block uppercase">Target Commitment Hours</label>
              <input
                type="number"
                min={1}
                max={500}
                required
                value={courseTargetHours}
                onChange={e => setCourseTargetHours(Number(e.target.value))}
                className={`w-full text-xs p-3 rounded-xl border font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500 ${
                  isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-gray-200 text-gray-900"
                }`}
              />
            </div>
          </div>

          <div className="mt-5 flex justify-end">
            <button
              type="submit"
              className="bg-indigo-600 text-white font-semibold text-xs px-5 py-2.5 rounded-xl hover:bg-indigo-550 transition-all cursor-pointer"
            >
              Enroll Undertaking
            </button>
          </div>
        </form>
      )}

      {showLogForm && (
        <form onSubmit={handleSubmitLog} className={`p-6 border rounded-2xl animate-fade-in ${
          isDark ? "bg-slate-900 border-slate-800 text-slate-100" : "bg-white border-gray-100 text-gray-900"
        }`} id="progress-log-form">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-display font-extrabold text-sm flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-indigo-500" />
              File progression ledger log
            </h3>
            <button 
              type="button" 
              onClick={() => setShowLogForm(false)} 
              className="text-xs font-mono text-slate-500 hover:text-slate-350 cursor-pointer"
            >
              Cancel Log
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Target Pickers */}
            <div className="md:col-span-3 space-y-3">
              <div>
                <label className="text-[10px] font-mono font-bold text-slate-400 block uppercase mb-1.5">Focus Medium</label>
                <div className="flex gap-2 p-1 bg-slate-950 rounded-xl border border-slate-800">
                  <button
                    type="button"
                    onClick={() => handleTargetTypeChange("project")}
                    className={`flex-1 text-center py-2 text-[10px] font-bold rounded-lg uppercase tracking-wide cursor-pointer transition-all ${
                      logTargetType === "project" 
                        ? "bg-slate-800 text-indigo-400" 
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    Projects
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTargetTypeChange("course")}
                    className={`flex-1 text-center py-2 text-[10px] font-bold rounded-lg uppercase tracking-wide cursor-pointer transition-all ${
                      logTargetType === "course" 
                        ? "bg-slate-800 text-orange-400" 
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    Courses
                  </button>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-mono font-bold text-slate-400 block uppercase mb-1.5">Assign Target</label>
                <select
                  value={logTargetId}
                  onChange={e => setLogTargetId(e.target.value)}
                  className={`w-full text-xs p-2.5 rounded-xl border font-sans focus:outline-none ${
                    isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-gray-200 text-gray-900"
                  }`}
                >
                  {logTargetType === "project" ? (
                    projects.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))
                  ) : (
                    courses.map(c => (
                      <option key={c.id} value={c.id}>{c.name} ({c.provider})</option>
                    ))
                  )}
                  {logTargetType === "project" && projects.length === 0 && (
                    <option value="">No Active Projects Found</option>
                  )}
                  {logTargetType === "course" && courses.length === 0 && (
                    <option value="">No Active Courses Found</option>
                  )}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-mono font-bold text-slate-400 block uppercase mb-1.5">Lock Date</label>
                <input
                  type="date"
                  required
                  value={logDate}
                  onChange={e => setLogDate(e.target.value)}
                  className={`w-full text-xs p-2.5 rounded-xl border font-mono focus:outline-none ${
                    isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-gray-200 text-gray-900"
                  }`}
                />
              </div>
            </div>

            {/* Metrics Configuration */}
            <div className="md:col-span-3 space-y-4">
              <div>
                <label className="text-[10px] font-mono font-bold text-slate-400 block uppercase mb-1.5">Hours Expended</label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="24"
                  value={logHours}
                  required
                  onChange={e => setLogHours(Number(e.target.value))}
                  className={`w-full text-xs p-3 rounded-xl border font-mono focus:outline-none ${
                    isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-gray-200 text-gray-900"
                  }`}
                />
              </div>

              <div>
                <label className="text-[10px] font-mono font-bold text-slate-400 block uppercase mb-1.5">Productivity Rating</label>
                <div className="flex items-center gap-2.5 py-1">
                  {[1, 2, 3, 4, 5].map(starNum => (
                    <button
                      key={starNum}
                      type="button"
                      onClick={() => setLogProductivity(starNum)}
                      className="p-1 hover:scale-125 transition-transform cursor-pointer"
                    >
                      <Star className={`w-5 h-5 ${
                        logProductivity >= starNum 
                          ? "fill-amber-400 text-amber-400" 
                          : "text-slate-600 dark:text-slate-700"
                      }`} />
                    </button>
                  ))}
                  <span className="text-[10px] font-mono font-black pl-1.5 text-slate-400">{logProductivity}/5</span>
                </div>
              </div>
            </div>

            {/* Content Specifications */}
            <div className="md:col-span-6 space-y-4">
              <div>
                <label className="text-[10px] font-mono font-bold text-slate-400 block uppercase mb-1.5">Accomplishments Summary</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Summarize your main session accomplishments..."
                  value={logSummary}
                  onChange={e => setLogSummary(e.target.value)}
                  className={`w-full text-xs p-3 rounded-xl border font-sans focus:outline-none ${
                    isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-gray-200 text-gray-900"
                  }`}
                />
              </div>

              {/* Dynamic Bullets Creator */}
              <div>
                <label className="text-[10px] font-mono font-bold text-slate-400 block uppercase mb-1.5">Sub-Deliverables / Targets Hit</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Enter explicit milestone and press '+'"
                    value={bulletText}
                    onChange={e => setBulletText(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && handleAddBullet(e)}
                    className={`flex-1 text-xs p-2 rounded-xl border font-sans focus:outline-none ${
                      isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-gray-200 text-gray-900"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={handleAddBullet}
                    className="p-2 bg-slate-800 dark:bg-indigo-600 text-white rounded-xl hover:bg-indigo-500 hover:scale-105 transition-all text-sm font-bold flex items-center justify-center w-10 cursor-pointer"
                  >
                    +
                  </button>
                </div>

                {/* Bullets Preview List */}
                {logBullets.length > 0 && (
                  <div className="mt-2.5 space-y-1.5 max-h-24 overflow-y-auto p-2 bg-slate-950/40 rounded-xl border border-slate-900">
                    {logBullets.map((bullet, index) => (
                      <div key={index} className="flex items-center justify-between text-[11px] font-sans px-2 py-1 bg-slate-900/50 rounded-lg text-slate-300">
                        <span className="truncate pr-4">&bull; {bullet}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveBullet(index)}
                          className="text-[9px] font-mono text-red-550 hover:text-red-400 uppercase font-bold cursor-pointer"
                        >
                          remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex justify-end gap-3">
            <button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-550 text-white font-semibold text-xs px-6 py-3 rounded-xl transition-all shadow-sm cursor-pointer"
            >
              Commit Progress Log
            </button>
          </div>
        </form>
      )}

      {/* 3. Grid split: Courses list vs Weekly Analytical graph */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="learning-ancillary-center">
        
        {/* Course Progress Cards Matrix */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-indigo-500" />
              <h3 className="font-display font-extrabold text-sm uppercase tracking-wider">Active Learning Courses</h3>
            </div>
            <span className="font-mono text-[10px] text-slate-500 bg-slate-800/20 dark:bg-slate-900 py-1 px-2.5 rounded-full border border-slate-800/20 dark:border-slate-800 font-bold">
              {courses.length} courses enrolled
            </span>
          </div>

          {courses.length === 0 ? (
            <div className={`p-8 border rounded-2xl text-center space-y-3 ${
              isDark ? "bg-slate-900/50 border-slate-800/80" : "bg-white border-gray-100"
            }`}>
              <GraduationCap className="w-8 h-8 text-slate-500 mx-auto" />
              <p className="text-xs text-slate-500">No active educational courses enrolled. Use the course enrolling button to begin planning study regimens.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4" id="courses-render-ledger">
              {courses.map(course => {
                const completionPercentage = Math.min(
                  100,
                  Math.round((course.completedHours / course.targetHours) * 100)
                );

                return (
                  <div
                    key={course.id}
                    className={`border rounded-2xl p-5 shadow-sm transition-all hover:scale-[1.01] ${
                      isDark 
                        ? "bg-slate-900 border-slate-800/80 text-slate-200 hover:bg-slate-900" 
                        : "bg-white border-gray-100 text-gray-900 hover:border-gray-200"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className={`text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-full ${
                            course.status === "completed" 
                              ? "bg-emerald-500/15 text-emerald-500 dark:text-emerald-450 border border-emerald-500/20" 
                              : "bg-orange-500/15 text-orange-500 dark:text-orange-400 border border-orange-500/20"
                          }`}>
                            {course.status}
                          </span>
                          <span className="text-xs text-slate-500 font-mono">
                            {course.provider}
                          </span>
                        </div>
                        <h4 className="font-sans font-bold text-sm line-clamp-1">{course.name}</h4>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {/* Quick hour log adjusters */}
                        {course.status !== "completed" && (
                          <>
                            <button
                              onClick={() => onUpdateCourseHours(course.id, 1)}
                              className={`p-1.5 rounded-lg text-[10px] font-mono leading-none border transition-all cursor-pointer ${
                                isDark ? "hover:bg-indigo-600 bg-slate-800 border-slate-700" : "hover:bg-indigo-50 bg-gray-100 border-gray-200"
                              }`}
                              title="Quick Log 1 hour"
                            >
                              +1 hr
                            </button>
                            <button
                              onClick={() => {
                                // Transition status
                                onToggleCourseStatus(course.id, "completed");
                              }}
                              className={`p-1.5 rounded-lg text-[10px] font-mono leading-none border transition-all cursor-pointer ${
                                isDark ? "hover:bg-emerald-600 bg-slate-800 border-slate-700" : "hover:bg-emerald-50 bg-gray-100 border-gray-200"
                              }`}
                              title="Mark course complete"
                            >
                              Pass
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => onDeleteCourse(course.id)}
                          className="p-1.5 text-slate-500 hover:text-red-400 rounded-lg cursor-pointer transition-colors"
                          title="Delete course"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Progress tracking bars */}
                    <div className="mt-4 space-y-1.5">
                      <div className="flex justify-between text-[11px] font-mono">
                        <span className="text-slate-400">Progression Completeness</span>
                        <span className="font-extrabold">{course.completedHours.toFixed(1)} / {course.targetHours} hr ({completionPercentage}%)</span>
                      </div>
                      
                      <div className="h-2 w-full bg-slate-200 dark:bg-slate-850 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-indigo-500 to-orange-500 rounded-full transition-all duration-500"
                          style={{ width: `${completionPercentage}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 7-Day Performance Custom Analytical Graph */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-orange-500" />
              <h3 className="font-display font-extrabold text-sm uppercase tracking-wider">7-Day Study & Build Pulse</h3>
            </div>
            <span className="text-[10px] font-mono text-slate-550 pl-1 font-bold">Hours Spent per Day</span>
          </div>

          <div className={`p-5 border rounded-2xl flex flex-col justify-between h-[312px] ${
            isDark ? "bg-slate-900 border-slate-800" : "bg-white border-gray-100"
          }`} id="learning-pulse-recharts-mock">
            
            {/* Visual Bar Graph */}
            <div className="flex-1 flex items-end justify-between gap-2.5 pt-5 pb-3">
              {last7DaysChartData.map((data, index) => {
                const totalPct = (data.totalHours / maxDayHours) * 100;
                const projectPct = data.totalHours > 0 ? (data.projectHours / data.totalHours) * 100 : 0;
                const coursePct = data.totalHours > 0 ? (data.courseHours / data.totalHours) * 100 : 0;

                return (
                  <div key={index} className="flex-1 flex flex-col items-center gap-1.5 group relative">
                    {/* Tooltip on Hover */}
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 bg-slate-900 border border-slate-800 text-white text-[9px] font-mono p-2.5 rounded-xl hidden group-hover:block whitespace-nowrap z-50 text-left space-y-1 shadow-lg">
                      <p className="font-bold border-b border-slate-850 pb-1 mb-1 text-indigo-400">{data.label}</p>
                      <p className="flex justify-between gap-4"><span>Projects:</span> <span className="font-bold">{data.projectHours}h</span></p>
                      <p className="flex justify-between gap-4"><span>Courses:</span> <span className="font-bold">{data.courseHours}h</span></p>
                      <p className="flex justify-between gap-4 border-t border-slate-855 pt-1 mt-1 text-orange-400 font-extrabold"><span>Total:</span> <span>{data.totalHours}h</span></p>
                    </div>

                    {/* Stacked Vertical Bar */}
                    <div className="w-5.5 sm:w-7 bg-slate-200 dark:bg-slate-850 rounded-lg h-36 flex flex-col justify-end overflow-hidden transition-all group-hover:scale-105">
                      {data.totalHours > 0 ? (
                        <>
                          <div 
                            className="bg-orange-500 transition-all duration-300" 
                            style={{ height: `${coursePct}%` }}
                            title={`Course work: ${data.courseHours}h`}
                          />
                          <div 
                            className="bg-indigo-650 transition-all duration-300" 
                            style={{ height: `${projectPct}%` }}
                            title={`Project work: ${data.projectHours}h`}
                          />
                        </>
                      ) : null}
                    </div>

                    {/* Numeric Hour Tag */}
                    <span className="text-[10px] font-mono font-bold">
                      {data.totalHours > 0 ? `${data.totalHours.toFixed(1)}h` : "0h"}
                    </span>

                    {/* Responsive Month-Day Label */}
                    <span className="text-[9px] font-mono text-slate-500 whitespace-nowrap text-center">
                      {data.label.split(" ")[1]}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Sub-Legend */}
            <div className="flex items-center justify-center gap-4 pt-3.5 border-t border-slate-100 dark:border-slate-850 text-[10px] font-mono text-slate-450">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-indigo-650 rounded-md"></span>
                <span>Client Projects</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-orange-500 rounded-md"></span>
                <span>Courses Learning</span>
              </div>
            </div>

          </div>
        </div>

      </div>

      {/* 4. Filterable Ledger Timeline Feed */}
      <div className="space-y-4" id="timeline-chronological-feed">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-500" />
            <h3 className="font-display font-extrabold text-sm uppercase tracking-wider">Progression Activity Ledger</h3>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            {/* Search Input */}
            <input
              type="text"
              placeholder="Search progression logs..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className={`text-xs px-3.5 py-1.5 rounded-xl border focus:outline-none focus:ring-1 focus:ring-indigo-500 ${
                isDark ? "bg-slate-900 border-slate-800 text-slate-200" : "bg-white border-gray-150 text-gray-900"
              }`}
            />

            {/* Quick Filters */}
            <div className={`flex items-center p-1 rounded-xl border text-[10px] font-mono font-bold uppercase tracking-wide ${
              isDark ? "bg-slate-900 border-slate-800/80" : "bg-white border-gray-150"
            }`}>
              <button
                onClick={() => setLogFilter("all")}
                className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                  logFilter === "all" ? "bg-indigo-600 text-white" : "text-slate-400"
                }`}
              >
                All
              </button>
              <button
                onClick={() => setLogFilter("project")}
                className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                  logFilter === "project" ? "bg-indigo-600 text-white" : "text-slate-400"
                }`}
              >
                Projects
              </button>
              <button
                onClick={() => setLogFilter("course")}
                className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                  logFilter === "course" ? "bg-indigo-600 text-white" : "text-slate-400"
                }`}
              >
                Courses
              </button>
            </div>
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <div className={`p-12 border rounded-2xl text-center space-y-3 ${
            isDark ? "bg-slate-900/40 border-slate-800" : "bg-white border-gray-100"
          }`}>
            <AlertCircle className="w-8 h-8 text-slate-500 mx-auto" />
            <p className="text-xs text-slate-500">No progressive accomplishments directory logged. Use high-fidelity logs coordinates above.</p>
          </div>
        ) : (
          <div className="space-y-4 relative" id="ledger-timeline-container">
            {filteredLogs.map(log => (
              <div
                key={log.id}
                className={`relative border rounded-2xl p-5 shadow-sm transition-all ${
                  isDark 
                    ? "bg-slate-900/70 border-slate-800/80 text-slate-200" 
                    : "bg-white border-gray-100 text-gray-900"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-850/80 mb-3.5">
                  <div className="flex items-center flex-wrap gap-2.5">
                    <span className="text-xs font-mono font-bold text-indigo-500 dark:text-indigo-400">
                      {log.date}
                    </span>
                    <span className="text-slate-500">&bull;</span>
                    
                    <span className={`text-[9px] font-mono px-2 py-0.5 rounded-full uppercase tracking-wide font-extrabold ${
                      log.targetType === "project" 
                        ? "bg-indigo-500/10 text-indigo-500 dark:text-indigo-400" 
                        : "bg-orange-500/10 text-orange-550 dark:text-orange-400"
                    }`}>
                      {log.targetType}
                    </span>
                    
                    <span className="text-slate-500">&bull;</span>
                    <h4 className="font-sans font-extrabold text-xs">{log.targetName}</h4>
                  </div>

                  <div className="flex items-center justify-between sm:justify-start gap-4">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            className={`w-3 h-3 ${
                              log.productivityRating > idx 
                                ? "fill-amber-400 text-amber-400" 
                                : "text-slate-600 dark:text-slate-800"
                            }`}
                          />
                        ))}
                      </div>
                      
                      <div className="text-[11px] font-mono font-black px-2.5 py-0.5 rounded-full bg-slate-950/60 border border-slate-800/20 text-slate-300">
                        {log.hoursSpent.toFixed(1)} hrs
                      </div>
                    </div>

                    <button
                      onClick={() => onDeleteLog(log.id)}
                      className="p-1.5 text-slate-550 hover:text-red-400 rounded-lg cursor-pointer transition-colors"
                      title="Purge session log"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  <p className="text-xs text-slate-650 dark:text-slate-300 leading-relaxed font-sans">{log.summary}</p>
                  
                  {log.accomplishments && log.accomplishments.length > 0 && (
                    <div className="pt-2">
                      <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-450 dark:text-slate-500 mb-1.5">Deliverables Completed</p>
                      <ul className="space-y-1 pl-1">
                        {log.accomplishments.map((bullet, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <span className="text-indigo-500 dark:text-indigo-400 font-bold font-mono">&bull;</span>
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
