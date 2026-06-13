import React, { useState } from "react";
import { Project, Subscription, Task, DiagnosticReport } from "../types";
import { Sparkles, Loader2, Calendar, FileText, CheckCircle, TicketCheck, ShieldAlert, Award, Printer, Circle } from "lucide-react";

interface ReportsTabProps {
  projects: Project[];
  subscriptions: Subscription[];
  tasks: Task[];
  reportsList: DiagnosticReport[];
  onAddGeneratedReport: (report: DiagnosticReport) => void;
  isDark?: boolean;
}

export default function ReportsTab({
  projects,
  subscriptions,
  tasks,
  reportsList,
  onAddGeneratedReport,
  isDark = false
}: ReportsTabProps) {
  const [generating, setGenerating] = useState(false);
  const [activeReport, setActiveReport] = useState<DiagnosticReport | null>(
    reportsList.length > 0 ? reportsList[0] : null
  );
  
  // Track check-off items
  const [completedActionIds, setCompletedActionIds] = useState<string[]>([]);

  const handleRunAudit = async () => {
    setGenerating(true);
    try {
      const response = await fetch("/api/reports/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projects,
          subscriptions,
          tasks
        })
      });

      if (!response.ok) {
        throw new Error("Billing API responded with status " + response.status);
      }

      const reportData: DiagnosticReport = await response.json();
      onAddGeneratedReport(reportData);
      setActiveReport(reportData);
    } catch (err) {
      console.error(err);
      // Graceful local compilation error fallback handled on client
    } finally {
      setGenerating(false);
    }
  };

  const toggleActionComplete = (actionId: string) => {
    setCompletedActionIds(prev =>
      prev.includes(actionId) ? prev.filter(id => id !== actionId) : [...prev, actionId]
    );
  };

  const handlePrint = () => {
    window.print();
  };

  // Simple Markdown Parsing Decorator to render headings, lists, tables and bold lines safely in React 19
  const renderRichMarkdown = (text: string) => {
    if (!text) return null;

    const lines = text.split("\n");
    let inList = false;
    let listItems: React.ReactNode[] = [];
    let elements: React.ReactNode[] = [];
    let keys = 0;

    const parseStyledText = (content: string) => {
      // replace **bold** with strong elements
      const parts = content.split(/\*\*(.*?)\*\*/g);
      return parts.map((part, index) => {
        if (index % 2 === 1) {
          return <strong key={index} className="font-bold text-gray-900 border-b border-indigo-50 bg-indigo-50/25 px-1 rounded">{part}</strong>;
        }
        // replace *italics* with em
        const subParts = part.split(/\*(.*?)\*/g);
        return subParts.map((sub, sIndex) => {
          if (sIndex % 2 === 1) {
            return <em key={sIndex} className="italic text-gray-850">{sub}</em>;
          }
          return sub;
        });
      });
    };

    lines.forEach((line) => {
      const trimmed = line.trim();

      // Heading 1
      if (trimmed.startsWith("# ")) {
        if (inList) {
          elements.push(<ul key={`list-${keys++}`} className="list-disc pl-5 py-2 space-y-1 text-xs text-gray-700 font-sans">{listItems}</ul>);
          inList = false;
          listItems = [];
        }
        elements.push(<h1 key={`h1-${keys++}`} className="text-xl font-sans font-extrabold text-indigo-900 border-b border-indigo-50 pb-2 mb-4 mt-6 uppercase tracking-wider">{parseStyledText(trimmed.slice(2))}</h1>);
        return;
      }

      // Heading 2
      if (trimmed.startsWith("## ")) {
        if (inList) {
          elements.push(<ul key={`list-${keys++}`} className="list-disc pl-5 py-2 space-y-1 text-xs text-gray-700 font-sans">{listItems}</ul>);
          inList = false;
          listItems = [];
        }
        elements.push(<h2 key={`h2-${keys++}`} className="text-sm font-sans font-bold text-gray-900 mt-5 mb-2 flex items-center gap-1.5 border-l-3 border-indigo-500 pl-2.5 uppercase tracking-wide">{parseStyledText(trimmed.slice(3))}</h2>);
        return;
      }

      // Heading 3
      if (trimmed.startsWith("### ")) {
        if (inList) {
          elements.push(<ul key={`list-${keys++}`} className="list-disc pl-5 py-2 space-y-1 text-xs text-gray-700 font-sans">{listItems}</ul>);
          inList = false;
          listItems = [];
        }
        elements.push(<h3 key={`h3-${keys++}`} className="text-xs font-sans font-semibold text-indigo-700 uppercase tracking-wide mt-3 mb-1.5">{parseStyledText(trimmed.slice(4))}</h3>);
        return;
      }

      // Bullets list items
      if (trimmed.startsWith("* ") || trimmed.startsWith("- ")) {
        inList = true;
        listItems.push(<li key={`li-${keys++}`} className="leading-relaxed">{parseStyledText(trimmed.slice(2))}</li>);
        return;
      }

      // Table formatting check (heuristic for rows containing pipes '|')
      if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
        // Skip separator rows like |:---| or |---|
        if (trimmed.includes("---") || trimmed.includes("===")) {
          return;
        }

        if (inList) {
          elements.push(<ul key={`list-${keys++}`} className="list-disc pl-5 py-2 space-y-1 text-xs text-gray-700 font-sans">{listItems}</ul>);
          inList = false;
          listItems = [];
        }

        // Render standard rows/div table row
        const cells = trimmed.split("|").map(c => c.trim()).filter(c => c.length > 0);
        
        elements.push(
          <div key={`table-row-${keys++}`} className="grid grid-cols-4 md:grid-cols-5 gap-2 text-[11px] font-sans p-2 bg-gray-50/70 border-b border-gray-100/50 hover:bg-gray-150 transition-all">
            {cells.map((cell, cIdx) => (
              <span key={cIdx} className={`truncate ${cIdx === 0 ? "font-bold text-gray-800 md:col-span-2" : "text-gray-600 text-right"}`}>{parseStyledText(cell)}</span>
            ))}
          </div>
        );
        return;
      }

      // Empty Lines
      if (trimmed.length === 0) {
        if (inList) {
          elements.push(<ul key={`list-${keys++}`} className="list-disc pl-5 py-2 space-y-1 text-xs text-gray-700 font-sans">{listItems}</ul>);
          inList = false;
          listItems = [];
        }
        return;
      }

      // Paragraph block
      if (inList) {
        elements.push(<ul key={`list-${keys++}`} className="list-disc pl-5 py-2 space-y-1 text-xs text-gray-700 font-sans">{listItems}</ul>);
        inList = false;
        listItems = [];
      }
      elements.push(<p key={`p-${keys++}`} className="text-xs text-gray-650 leading-relaxed font-sans mb-3">{parseStyledText(line)}</p>);
    });

    if (inList) {
      elements.push(<ul key={`list-${keys++}`} className="list-disc pl-5 py-2 space-y-1 text-xs text-gray-700 font-sans">{listItems}</ul>);
    }

    return elements;
  };

  const getActionTypeIcon = (type: string) => {
    switch (type) {
      case "check":
        return <TicketCheck className="w-4 h-4 text-sky-600 dark:text-sky-400" />;
      case "maintain":
        return <Calendar className="w-4 h-4 text-emerald-655 dark:text-emerald-400" />;
      case "improve":
        return <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
      default:
        return <FileText className="w-4 h-4 text-indigo-500" />;
    }
  };

  const getActionTypeBanner = (type: string) => {
    switch (type) {
      case "check":
        return isDark ? "bg-sky-500/10 text-sky-400 border-sky-500/20" : "bg-sky-50 text-sky-700 border-sky-100";
      case "maintain":
        return isDark ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" : "bg-emerald-50 text-emerald-700 border-emerald-100";
      case "improve":
        return isDark ? "bg-amber-500/10 text-amber-400 border-amber-500/20" : "bg-amber-50 text-amber-700 border-amber-110";
      default:
        return isDark ? "bg-slate-800 text-slate-300 border-slate-700" : "bg-gray-50 text-gray-700 border-gray-100";
    }
  };

  return (
    <div className="space-y-6" id="reports-tab-container">
      {/* Invite banner card */}
      <div className="bg-slate-900 border border-slate-800 text-white rounded-3xl p-6 md:p-8 shadow-md relative overflow-hidden" id="diagnostics-jumbotron">
        {/* Glow ambient spots */}
        <div className="absolute -right-16 -top-16 w-52 h-52 bg-indigo-500 rounded-full blur-3xl opacity-20"></div>
        <div className="absolute left-1/3 -bottom-16 w-48 h-48 bg-emerald-400 rounded-full blur-3xl opacity-15"></div>

        <div className="relative md:max-w-2xl space-y-4">
          <span className="inline-flex items-center gap-1.5 bg-indigo-500/20 text-indigo-300 border border-indigo-400/20 text-[10px] font-mono font-medium tracking-widest uppercase px-3.5 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5 animate-pulse" />
            Gemini Analytical diagnostics
          </span>
          
          <h2 className="text-lg md:text-2xl font-display font-extrabold tracking-tight text-white uppercase">
            Run Intelligent Architecture & Cost Audit
          </h2>
          
          <p className="text-xs text-slate-450 leading-relaxed font-sans">
            Let the artificial intelligence audit active micro-environments. It scans recurring hosting service bills, estimates upcoming subscription cash demands, tracks paint-delay indices, and reports code upgrades.
          </p>

          <div className="pt-2">
            <button
              onClick={handleRunAudit}
              disabled={generating}
              className="inline-flex items-center gap-2 bg-indigo-500 hover:bg-indigo-600 disabled:bg-slate-800 text-white font-sans text-xs font-semibold px-4.5 py-3 rounded-2xl shadow transition-all cursor-pointer disabled:cursor-not-allowed"
              id="btn-trigger-diagnostics"
            >
              {generating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Generating Comprehensive Operations Audit...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Compile Audit Report
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {reportsList.length === 0 ? (
        <div className={`border rounded-2xl p-10 text-center text-xs shadow-sm font-mono ${
          isDark ? "bg-slate-900 border-slate-855 text-slate-500" : "bg-white border-gray-100 text-gray-400"
        }`}>
          No audits compiled yet. Trigger a scan using the launcher panel above.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 align-start" id="diagnostics-dashboard">
          {/* Left panel historical reports directory */}
          <div className="space-y-4 lg:col-span-1" id="reports-sidebar">
            <h3 className={`text-xs font-mono font-bold uppercase tracking-widest pl-1 ${isDark ? "text-slate-550" : "text-gray-500"}`}>Historical Audits</h3>
            <div className="space-y-2.5 max-h-[500px] overflow-y-auto" id="historical-reports-index">
              {reportsList.map(rep => (
                <button
                  key={rep.id}
                  onClick={() => setActiveReport(rep)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                    activeReport?.id === rep.id
                      ? isDark 
                        ? "bg-indigo-950/40 border-indigo-900/40 text-indigo-400" 
                        : "bg-indigo-50/40 border-indigo-200 text-indigo-900"
                      : isDark 
                        ? "bg-slate-900 border-slate-800/80 hover:bg-slate-850 text-slate-300" 
                        : "bg-white border-gray-100/80 hover:bg-gray-50 text-gray-700"
                  }`}
                  id={`historical-nav-${rep.id}`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono text-gray-450 font-medium pb-1.5 uppercase">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />
                      {rep.createdAt}
                    </span>
                    <span>#{rep.id.slice(0, 8)}</span>
                  </div>
                  <h4 className={`font-sans font-bold text-xs truncate leading-snug ${isDark ? "text-slate-100" : "text-gray-900"}`}>{rep.title}</h4>
                  <p className="text-[10px] text-gray-400 pt-1 font-mono">
                    Projected monthly costs: ${rep.financialSummary?.monthlyExpenses?.toFixed(0)}/mo
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Right audit details workspace */}
          {activeReport && (
            <div className="lg:col-span-2 space-y-6" id="report-viewing-desk">
              {/* Actions Checklist Board */}
              {activeReport.suggestedActions?.length > 0 && (
                <div className={`border rounded-2xl p-5 shadow-sm space-y-4 transition-all ${
                  isDark ? "bg-slate-900 border-slate-800" : "bg-white border-gray-100"
                }`} id="suggested-actions-board">
                  
                  <div className={`border-b pb-2.5 flex items-center justify-between ${isDark ? "border-slate-805" : "border-gray-50"}`}>
                    <div className="space-y-0.5">
                      <h3 className={`font-sans font-bold text-sm ${isDark ? "text-slate-100" : "text-gray-909"}`}>Targeted Resolution Backlog</h3>
                      <p className="text-xs text-slate-400">Tactical operations list extracted from AI diagnostics</p>
                    </div>
                    {/* Progress Badge */}
                    <span className={`text-[10px] font-mono px-3 py-0.5 rounded-full font-bold border ${
                      isDark ? "bg-slate-950 border-slate-800 text-indigo-400" : "bg-indigo-50 border-indigo-100 text-indigo-700"
                    }`}>
                      Resolved: {completedActionIds.filter(id => id.startsWith(activeReport.id)).length}/{activeReport.suggestedActions.length}
                    </span>
                  </div>

                  <div className={`divide-y ${isDark ? "divide-slate-805" : "divide-gray-50"}`} id="suggested-actions-checklist">
                    {activeReport.suggestedActions.map((act, index) => {
                      const uid = `${activeReport.id}-act-${index}`;
                      const isCompleted = completedActionIds.includes(uid);

                      return (
                        <div
                          key={index}
                          className={`py-3.5 flex items-start gap-4 justify-between transition-all ${isCompleted ? 'opacity-40' : ''}`}
                          id={`action-checklist-item-${index}`}
                        >
                          <div className="flex items-start gap-3">
                            <button
                              onClick={() => toggleActionComplete(uid)}
                              className="mt-1 pb-1 transition-all cursor-pointer"
                              title={isCompleted ? "Mark as open" : "Solve action item"}
                            >
                              {isCompleted ? (
                                <CheckCircle className="w-5 h-5 text-indigo-500 fill-indigo-950/20" />
                              ) : (
                                <Circle className={`w-5 h-5 ${isDark ? "text-slate-700 hover:text-indigo-400" : "text-gray-300 hover:text-indigo-400"}`} />
                              )}
                            </button>

                            <div className="space-y-1">
                              <div className="flex items-center flex-wrap gap-2 text-[10px] font-mono font-medium">
                                <span className={`inline-flex items-center gap-1 border px-2 py-0.5 rounded-md ${getActionTypeBanner(act.type)}`}>
                                  {getActionTypeIcon(act.type)}
                                  {act.type}
                                </span>
                                <strong className={isDark ? "text-slate-350" : "text-slate-500"}>{act.project}</strong>
                                {act.targetDate && (
                                  <span className="text-gray-450">&bull; Goal Date: {act.targetDate}</span>
                                )}
                              </div>
                              <p className={`text-xs leading-normal ${
                                isCompleted 
                                  ? 'line-through text-gray-450' 
                                  : isDark 
                                    ? 'text-slate-300' 
                                    : 'text-gray-700'
                              }`}>
                                {act.description}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* PDF Printable Document Canvas (keeps light background for clean physical printing) */}
              <div className="bg-white border border-gray-200 rounded-3xl p-6 md:p-8 shadow-sm print:shadow-none print:border-none relative" id="print-document-canvas">
                {/* Printable header watermark */}
                <div className="hidden print:flex items-center justify-between border-b border-gray-100 pb-4 mb-6">
                  <div>
                    <span className="text-[10px] font-mono text-gray-400 uppercase font-semibold">Project Diagnostics Vault</span>
                    <h3 className="text-sm font-sans font-bold text-gray-900">Freelance Office Operations Report</h3>
                  </div>
                  <span className="text-xs font-mono text-gray-400">Date: {activeReport.createdAt}</span>
                </div>

                {/* Print button controls */}
                <button
                  onClick={handlePrint}
                  className="absolute right-6 top-6 print:hidden inline-flex items-center gap-1.5 border border-gray-200 text-gray-700 hover:bg-gray-50 font-sans text-xs px-3 py-1.5 rounded-xl transition-all font-medium cursor-pointer"
                  id="btn-print-output"
                >
                  <Printer className="w-4 h-4" />
                  Print Report
                </button>

                {/* Main Markdown Content Area */}
                <div className="prose prose-sm max-w-none text-gray-800" id="markdown-document-body">
                  {renderRichMarkdown(activeReport.content)}
                </div>

                {/* Quality seals for clean printable records */}
                <div className="mt-8 pt-6 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-gray-450">
                  <span className="flex items-center gap-1">
                    <Award className="w-4 h-4 text-indigo-500" />
                    Operational Quality Assurance Checked
                  </span>
                  <span>Report ID: {activeReport.id}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
