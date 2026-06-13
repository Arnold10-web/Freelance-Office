import React, { useState } from "react";
import { Project } from "../types";
import { Plus, Trash2, Globe, Cpu, Hourglass, Sliders, Play, RotateCcw, Search } from "lucide-react";
import { formatCurrency } from "../utils/currency";

interface ProjectsTabProps {
  projects: Project[];
  getProjectActiveSubsCost: (projectId: string) => number;
  onAddProject: (project: Omit<Project, "id" | "performance">) => void;
  onDeleteProject: (projectId: string) => void;
  onCheckPerformance: (projectId: string) => void; 
  isDark?: boolean;
  currencyCode?: string;
}

export default function ProjectsTab({
  projects,
  getProjectActiveSubsCost,
  onAddProject,
  onDeleteProject,
  onCheckPerformance,
  isDark = false,
  currencyCode = "USD"
}: ProjectsTabProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState("");
  const [clientName, setClientName] = useState("");
  const [paidAmount, setPaidAmount] = useState("");
  const [description, setDescription] = useState("");
  const [techStackInput, setTechStackInput] = useState("");
  const [status, setStatus] = useState<Project["status"]>("active");

  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredProjects = projects.filter(proj =>
    proj.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !clientName) return;

    // Split tech stack input by comma
    const techStack = techStackInput
      .split(",")
      .map(t => t.trim())
      .filter(t => t.length > 0);

    onAddProject({
      name,
      clientName,
      paidAmount: Number(paidAmount) || 0,
      description,
      techStack: techStack.length > 0 ? techStack : ["React"],
      status,
      createdAt: new Date().toISOString().split("T")[0]
    });

    // Reset Form
    setName("");
    setClientName("");
    setPaidAmount("");
    setDescription("");
    setTechStackInput("");
    setStatus("active");
    setIsAdding(false);
  };

  const handleRunPingerSim = (projectId: string) => {
    setCheckingId(projectId);
    setTimeout(() => {
      onCheckPerformance(projectId);
      setCheckingId(null);
    }, 1200);
  };

  // Stack tag colors library (supports dark mode now!)
  const getTagColor = (tech: string) => {
    const t = tech.toLowerCase();
    if (t.includes("react") || t.includes("vite")) {
      return isDark 
        ? "bg-sky-500/10 text-sky-400 border-sky-500/20" 
        : "bg-sky-50 text-sky-700 border-sky-100";
    }
    if (t.includes("firebase") || t.includes("supabase")) {
      return isDark 
        ? "bg-amber-500/10 text-amber-400 border-amber-500/20" 
        : "bg-amber-50 text-amber-700 border-amber-100";
    }
    if (t.includes("node") || t.includes("express")) {
      return isDark 
        ? "bg-green-500/10 text-green-400 border-green-500/20" 
        : "bg-green-50 text-green-700 border-green-100";
    }
    if (t.includes("sql") || t.includes("postgres")) {
      return isDark 
        ? "bg-indigo-500/10 text-indigo-400 border-indigo-500/20" 
        : "bg-indigo-50 text-indigo-700 border-indigo-100";
    }
    if (t.includes("redis")) {
      return isDark 
        ? "bg-rose-500/10 text-rose-400 border-rose-500/20" 
        : "bg-rose-50 text-rose-700 border-rose-100";
    }
    if (t.includes("tailwind")) {
      return isDark 
        ? "bg-teal-500/10 text-teal-400 border-teal-500/20" 
        : "bg-teal-50 text-teal-700 border-teal-100";
    }
    return isDark 
      ? "bg-slate-800 text-slate-300 border-slate-700" 
      : "bg-gray-50 text-gray-600 border-gray-100";
  };

  return (
    <div className="space-y-6" id="projects-tab-container">
      {/* Title & Action Strip */}
      <div className="flex items-center justify-between" id="projects-header-controls">
        <div className="space-y-0.5">
          <h2 className={`text-lg font-display font-bold ${isDark ? "text-slate-100" : "text-gray-900"}`}>Project Directory</h2>
          <p className={`text-xs ${isDark ? "text-slate-400" : "text-gray-500"}`}>Track architecture stack details, earnings, and engine metrics</p>
        </div>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-sans text-xs px-3.5 py-2.5 rounded-xl shadow-sm transition-all font-medium cursor-pointer"
          id="btn-trigger-add-project"
        >
          <Plus className="w-4 h-4" />
          Register Project
        </button>
      </div>

      {/* Add Project Form Drawer/Block */}
      {isAdding && (
        <div className={`border rounded-2xl p-6 shadow-sm space-y-4 transition-all ${isDark ? "bg-slate-900 border-indigo-900/40" : "bg-white border-indigo-100"}`} id="form-container-project">
          <h3 className={`font-sans font-bold text-sm ${isDark ? "text-slate-100" : "text-gray-900"}`}>Register New Project Profile</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className={`text-xs font-mono font-medium ${isDark ? "text-slate-400" : "text-gray-500"}`}>Project Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g., Arcade Battlegrounds"
                className={`w-full text-xs rounded-xl px-3 py-2.5 outline-none transition-all placeholder:text-gray-400 ${
                  isDark 
                    ? "bg-slate-800 border border-slate-700 text-slate-100 focus:border-indigo-500 focus:bg-slate-850" 
                    : "bg-gray-50/60 border border-gray-150 focus:border-indigo-400 focus:bg-white"
                }`}
              />
            </div>

            <div className="space-y-1">
              <label className={`text-xs font-mono font-medium ${isDark ? "text-slate-400" : "text-gray-500"}`}>Client / Corp Name</label>
              <input
                type="text"
                required
                value={clientName}
                onChange={e => setClientName(e.target.value)}
                placeholder="e.g., Safari Learning LLC"
                className={`w-full text-xs rounded-xl px-3 py-2.5 outline-none transition-all placeholder:text-gray-400 ${
                  isDark 
                    ? "bg-slate-800 border border-slate-700 text-slate-100 focus:border-indigo-500 focus:bg-slate-850" 
                    : "bg-gray-50/60 border border-gray-150 focus:border-indigo-400 focus:bg-white"
                }`}
              />
            </div>

            <div className="space-y-1">
              <label className={`text-xs font-mono font-medium ${isDark ? "text-slate-400" : "text-gray-500"}`}>Gross Contract Billings ($)</label>
              <input
                type="number"
                value={paidAmount}
                onChange={e => setPaidAmount(e.target.value)}
                placeholder="e.g., 4200"
                className={`w-full text-xs rounded-xl px-3 py-2.5 outline-none transition-all placeholder:text-gray-400 ${
                  isDark 
                    ? "bg-slate-800 border border-slate-700 text-slate-100 focus:border-indigo-500 focus:bg-slate-850" 
                    : "bg-gray-50/60 border border-gray-150 focus:border-indigo-400 focus:bg-white"
                }`}
              />
            </div>

            <div className="space-y-1">
              <label className={`text-xs font-mono font-medium ${isDark ? "text-slate-400" : "text-gray-500"}`}>Current Phase</label>
              <select
                value={status}
                onChange={e => setStatus(e.target.value as Project["status"])}
                className={`w-full text-xs rounded-xl px-3 py-2.5 outline-none transition-all cursor-pointer ${
                  isDark 
                    ? "bg-slate-800 border border-slate-700 text-slate-100 focus:border-indigo-500" 
                    : "bg-gray-50/60 border border-gray-150 focus:border-indigo-400"
                }`}
              >
                <option value="active">Active Execution</option>
                <option value="completed">Completed & Handed Over</option>
                <option value="maintenance">Active Maintenance</option>
                <option value="paused">Operation Paused</option>
              </select>
            </div>

            <div className="space-y-1 md:col-span-2">
              <label className={`text-xs font-mono font-medium ${isDark ? "text-slate-400" : "text-gray-500"}`}>Technology Stack (Comma separated values)</label>
              <input
                type="text"
                value={techStackInput}
                onChange={e => setTechStackInput(e.target.value)}
                placeholder="React, Express, Tailwind CSS, Supabase"
                className={`w-full text-xs rounded-xl px-3 py-2.5 outline-none transition-all placeholder:text-gray-400 ${
                  isDark 
                    ? "bg-slate-800 border border-slate-700 text-slate-100 focus:border-indigo-500 focus:bg-slate-850" 
                    : "bg-gray-50/60 border border-gray-150 focus:border-indigo-400 focus:bg-white"
                }`}
              />
            </div>

            <div className="space-y-1 md:col-span-2">
              <label className={`text-xs font-mono font-medium ${isDark ? "text-slate-400" : "text-gray-500"}`}>Architectural Description</label>
              <textarea
                value={description}
                onChange={e => setDescription(e.target.value)}
                rows={3}
                placeholder="State the core function of the system, deployment environments, and client hand-off rules..."
                className={`w-full text-xs rounded-xl px-3 py-2.5 outline-none transition-all placeholder:text-gray-400 ${
                  isDark 
                    ? "bg-slate-800 border border-slate-700 text-slate-100 focus:border-indigo-500 focus:bg-slate-850" 
                    : "bg-gray-50/60 border border-gray-150 focus:border-indigo-400 focus:bg-white"
                }`}
              />
            </div>

            <div className="flex items-center gap-3 md:col-span-2 pt-2">
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-sans font-medium px-4 py-2.5 rounded-xl shadow-sm transition-all cursor-pointer"
              >
                Save Project Profile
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

      {/* Search Input Filter */}
      <div className="relative" id="projects-search-wrapper font-sans">
        <Search className={`absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 ${isDark ? "text-slate-500" : "text-gray-400"}`} />
        <input
          type="text"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Search projects by name..."
          className={`w-full text-xs pl-10 pr-20 py-2.5 rounded-xl outline-none transition-all font-sans shadow-sm ${
            isDark 
              ? "bg-slate-900 border border-slate-800 text-slate-100 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 placeholder:text-slate-500" 
              : "bg-white border border-gray-150 focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400/20 placeholder:text-gray-405"
          }`}
          id="projects-search-input"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery("")}
            className={`absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md transition-all cursor-pointer ${
              isDark 
                ? "text-slate-400 bg-slate-800 border border-slate-700 hover:bg-slate-750" 
                : "text-gray-450 bg-gray-50 border border-gray-150 hover:bg-gray-100"
            }`}
            id="projects-search-clear-btn"
          >
            Clear
          </button>
        )}
      </div>

      {/* Grid of Projects */}
      {filteredProjects.length === 0 ? (
        <div className={`border rounded-2xl p-12 text-center text-xs font-mono shadow-sm ${
          isDark ? "bg-slate-900 border-slate-850 text-slate-500" : "bg-white border-gray-100 text-gray-400"
        }`} id="projects-empty-state">
          {projects.length === 0 
            ? "No projects registered yet. Click 'Register Project' to add one."
            : `No projects match "${searchQuery}"`}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="projects-cards-grid">
          {filteredProjects.map(proj => {
          const subCost = getProjectActiveSubsCost(proj.id);
          
          // Color code performance health indicators
          const isHighLatency = proj.performance.loadingSpeed > 600;
          const isLowUptime = proj.performance.uptime < 99.0;
          const isPoorHealth = proj.performance.healthScore < 80;

          return (
            <div
              key={proj.id}
              className={`border rounded-2xl p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between ${
                isDark ? "bg-slate-900 border-slate-800" : "bg-white border-gray-105"
              }`}
              id={`project-card-${proj.id}`}
            >
              {/* Card Header information */}
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <span className={`inline-flex items-center gap-1.5 text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full font-semibold ${
                      isDark 
                        ? "bg-slate-800 text-slate-400" 
                        : "bg-gray-105/75 text-gray-500"
                    }`}>
                      {proj.status}
                    </span>
                    <h3 className={`text-base font-sans font-bold tracking-tight ${isDark ? "text-white" : "text-gray-900"}`}>{proj.name}</h3>
                  </div>
                  <button
                    onClick={() => onDeleteProject(proj.id)}
                    className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                      isDark 
                        ? "text-slate-500 hover:text-red-400 hover:bg-red-500/10" 
                        : "text-gray-400 hover:text-red-500 hover:bg-red-50"
                    }`}
                    title="Retire Project Profile"
                  >
                    <Trash2 className="w-4.5 h-4.5" />
                  </button>
                </div>

                <p className={`text-xs leading-relaxed font-sans ${isDark ? "text-slate-350" : "text-gray-650"}`}>{proj.description}</p>

                {/* Tech Badges */}
                <div className="flex flex-wrap gap-1.5 pt-1" id={`tech-stack-container-${proj.id}`}>
                  {proj.techStack.map((tech, i) => (
                    <span
                      key={i}
                      className={`text-[10px] font-mono border font-medium px-2 py-0.5 rounded-md ${getTagColor(tech)}`}
                    >
                      {tech}
                    </span>
                  ))}
                </div>

                {/* Sub Project Health Meter */}
                <div className={`p-4 rounded-xl space-y-2.5 border transition-all ${
                  isDark ? "bg-slate-950/40 border-slate-800/80" : "bg-gray-50/60 border-gray-50"
                }`} id={`performance-dial-${proj.id}`}>
                  <div className="flex items-center justify-between text-xs">
                    <span className={`font-medium flex items-center gap-1.5 font-sans ${isDark ? "text-slate-350" : "text-gray-700"}`}>
                      <Globe className={`w-3.5 h-3.5 ${isDark ? "text-slate-500" : "text-slate-400"}`} />
                      Live Audits
                    </span>
                    <button
                      onClick={() => handleRunPingerSim(proj.id)}
                      disabled={checkingId === proj.id}
                      className={`text-[10px] transition-all font-mono font-semibold inline-flex items-center gap-1 cursor-pointer ${
                        isDark ? "text-indigo-400 hover:text-indigo-300" : "text-indigo-650 hover:text-indigo-850"
                      }`}
                    >
                      {checkingId === proj.id ? (
                        <>
                          <Hourglass className="w-3 h-3 animate-spin" />
                          diagnosing...
                        </>
                      ) : (
                        <>
                          <RotateCcw className="w-3 h-3" />
                          refresh metrics
                        </>
                      )}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3" id={`pinger-results-${proj.id}`}>
                    <div className="space-y-0.5">
                      <span className={`text-[10px] font-mono uppercase font-semibold ${isDark ? "text-slate-500" : "text-gray-400"}`}>Uptime percentage</span>
                      <p className={`text-xs font-semibold font-mono ${isLowUptime ? 'text-red-500' : 'text-emerald-500 font-extrabold'}`}>
                        {proj.performance.uptime}%
                      </p>
                    </div>

                    <div className="space-y-0.5">
                      <span className={`text-[10px] font-mono uppercase font-semibold ${isDark ? "text-slate-500" : "text-gray-400"}`}>Speed Paint Index</span>
                      <p className={`text-xs font-semibold font-mono ${
                        isHighLatency 
                          ? 'text-amber-500 font-extrabold' 
                          : isDark 
                            ? 'text-slate-200' 
                            : 'text-slate-800'
                      }`}>
                        {proj.performance.loadingSpeed} ms
                      </p>
                    </div>
                  </div>

                  {/* Health-indicator slider */}
                  <div className="space-y-1 pt-1">
                    <div className={`flex items-center justify-between text-[10px] font-mono uppercase ${isDark ? "text-slate-500" : "text-gray-400"}`}>
                      <span>Server Quality Score</span>
                      <span className={isPoorHealth ? 'text-amber-500 font-extrabold' : 'text-emerald-500 font-extrabold'}>
                        {proj.performance.healthScore}/100
                      </span>
                    </div>
                    <div className={`h-1.5 w-full rounded-full overflow-hidden ${isDark ? "bg-slate-800" : "bg-gray-100"}`}>
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${isPoorHealth ? 'bg-amber-500' : 'bg-emerald-500'}`}
                        style={{ width: `${proj.performance.healthScore}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card Footer Contract Billing & Sub Details */}
              <div className={`mt-5 pt-4 border-t flex items-center justify-between text-xs ${isDark ? "border-slate-800" : "border-gray-100"}`} id={`project-footer-${proj.id}`}>
                <div className="space-y-0.5">
                  <span className={`text-[10px] font-mono uppercase tracking-wide ${isDark ? "text-slate-500" : "text-gray-400"}`}>Client Billings</span>
                  <p className={`font-sans font-bold ${isDark ? "text-slate-100" : "text-gray-800"}`}>{formatCurrency(proj.paidAmount, currencyCode)}</p>
                </div>
                
                <div className="text-right space-y-0.5">
                  <span className={`text-[10px] font-mono uppercase tracking-wide ${isDark ? "text-slate-500" : "text-gray-400"}`}>Hosting Cost</span>
                  <p className={`font-semibold font-sans ${isDark ? "text-indigo-400" : "text-gray-700"}`}>{formatCurrency(subCost, currencyCode)}/mo</p>
                </div>
              </div>
            </div>
          );
          })}
        </div>
      )}
    </div>
  );
}
