import React, { useState } from "react";
import { Project, Task } from "../types";
import { Plus, Trash2, Calendar, CheckCircle2, Circle, ArrowRight, ArrowLeft } from "lucide-react";

interface RoadmapTabProps {
  tasks: Task[];
  projects: Project[];
  onAddTask: (task: Omit<Task, "id" | "projectName">) => void;
  onUpdateTaskStatus: (taskId: string, newStatus: Task["status"]) => void;
  onDeleteTask: (taskId: string) => void;
  isDark?: boolean;
}

export default function RoadmapTab({
  tasks,
  projects,
  onAddTask,
  onUpdateTaskStatus,
  onDeleteTask,
  isDark = false
}: RoadmapTabProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [projectId, setProjectId] = useState("");
  const [priority, setPriority] = useState<Task["priority"]>("medium");
  const [dueDate, setDueDate] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !projectId || !dueDate) return;

    onAddTask({
      projectId,
      title,
      priority,
      status: "todo",
      dueDate
    });

    // Reset Form
    setTitle("");
    setProjectId("");
    setPriority("medium");
    setDueDate("");
    setIsAdding(false);
  };

  const getPriorityTheme = (p: Task["priority"]) => {
    return {
      high: isDark 
        ? "text-red-400 bg-red-950/30 border-red-900/30" 
        : "text-red-700 bg-red-50 border-red-100",
      medium: isDark 
        ? "text-amber-400 bg-amber-950/30 border-amber-900/30" 
        : "text-amber-755 bg-amber-50 border-amber-100",
      low: isDark 
        ? "text-indigo-400 bg-indigo-950/30 border-indigo-900/30" 
        : "text-indigo-700 bg-indigo-50 border-indigo-100"
    }[p];
  };

  const filterTasksByStatus = (status: Task["status"]) => {
    return tasks.filter(t => t.status === status);
  };

  return (
    <div className="space-y-6" id="roadmap-tab-container">
      {/* Header controls layout */}
      <div className="flex items-center justify-between" id="roadmap-header-controls">
        <div className="space-y-0.5">
          <h2 className={`text-lg font-display font-bold ${isDark ? "text-slate-100" : "text-gray-900"}`}>Future Works & Roadmap</h2>
          <p className={`text-xs ${isDark ? "text-slate-400" : "text-gray-500"}`}>Coordinate and plan scheduled maintenance updates, feature releases, and optimizations</p>
        </div>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-sans text-xs px-3.5 py-2.5 rounded-xl shadow-sm transition-all font-medium cursor-pointer"
          id="btn-trigger-add-task"
        >
          <Plus className="w-4 h-4" />
          Schedule Task
        </button>
      </div>

      {/* Add Task Form Drawer/Block */}
      {isAdding && (
        <div className={`border rounded-2xl p-6 shadow-sm space-y-4 transition-all ${
          isDark ? "bg-slate-900 border-indigo-900/40" : "bg-white border-indigo-100"
        }`} id="form-container-task">
          <h3 className={`font-sans font-bold text-sm ${isDark ? "text-slate-100" : "text-gray-900"}`}>Schedule Roadmap Project Milestone</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1 md:col-span-2">
              <label className={`text-xs font-mono font-medium ${isDark ? "text-slate-400" : "text-gray-500"}`}>Task Title / Milestone Goal</label>
              <input
                type="text"
                required
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g., Integrate Auth0 single sign-on security..."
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
                    ? "bg-slate-800 border border-slate-700 text-slate-100" 
                    : "bg-gray-50/60 border border-gray-150"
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
                <label className={`text-xs font-mono font-medium ${isDark ? "text-slate-400" : "text-gray-500"}`}>Priority Level</label>
                <select
                  value={priority}
                  onChange={e => setPriority(e.target.value as Task["priority"])}
                  className={`w-full text-xs rounded-xl px-3 py-2.5 outline-none transition-all cursor-pointer ${
                    isDark 
                      ? "bg-slate-800 border border-slate-700 text-slate-100" 
                      : "bg-gray-50/60 border border-gray-150"
                  }`}
                >
                  <option value="low">Low Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="high">High Priority</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className={`text-xs font-mono font-medium ${isDark ? "text-slate-400" : "text-gray-500"}`}>Suggested Target Date</label>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={e => setDueDate(e.target.value)}
                  className={`w-full text-xs rounded-xl px-3 py-2.5 outline-none transition-all cursor-pointer ${
                    isDark 
                      ? "bg-slate-800 border border-slate-700 text-slate-100 focus:border-indigo-500" 
                      : "bg-gray-50/60 border border-gray-155"
                  }`}
                />
              </div>
            </div>

            <div className="flex items-center gap-3 md:col-span-2 pt-2">
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-sans font-medium px-4 py-2.5 rounded-xl shadow-sm transition-all cursor-pointer"
              >
                Schedule Task
              </button>
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className={`text-xs font-sans font-medium px-4 py-2.5 rounded-xl transition-all cursor-pointer ${
                  isDark 
                    ? "border border-slate-700 text-slate-350 hover:bg-slate-800" 
                    : "border border-gray-200 text-gray-600 hover:bg-gray-50"
                }`}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Agile lanes layout grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="kanban-agile-lanes">
        {(["todo", "in_progress", "completed"] as const).map(lane => {
          const laneTitle = {
            todo: "Scheduled / To Do",
            in_progress: "In Progress / Active Development",
            completed: "Completed / Handed Over"
          }[lane];

          const laneHeaderColor = {
            todo: isDark 
              ? "border-slate-800 text-slate-350 bg-slate-900/60" 
              : "border-slate-300 text-slate-700 bg-slate-100/60",
            in_progress: isDark 
              ? "border-indigo-950/40 text-indigo-400 bg-indigo-950/15" 
              : "border-indigo-200 text-indigo-700 bg-indigo-50/50",
            completed: isDark 
              ? "border-emerald-950/40 text-emerald-400 bg-emerald-950/15" 
              : "border-emerald-200 text-emerald-700 bg-emerald-50/50"
          }[lane];

          const laneTasks = filterTasksByStatus(lane);

          return (
            <div key={lane} className="space-y-4" id={`kanban-lane-${lane}`}>
              {/* Lane Header Banner */}
              <div className={`p-3.5 border border-dashed rounded-2xl flex items-center justify-between text-xs font-sans font-semibold shadow-sm ${laneHeaderColor}`}>
                <span>{laneTitle}</span>
                <span className={`font-mono text-[10px] w-5 h-5 flex items-center justify-center rounded-md border ${
                  isDark ? "bg-slate-800 border-slate-700 text-slate-300" : "bg-white/70 border-gray-150 text-gray-800"
                }`}>
                  {laneTasks.length}
                </span>
              </div>

              {/* Items Card List within the lane */}
              <div className={`space-y-3 min-h-[350px] p-3.5 border border-dashed rounded-2xl transition-colors ${
                isDark ? "bg-slate-900/10 border-slate-850" : "bg-gray-50/45 border-gray-150"
              }`} id={`kanban-cards-lane-container-${lane}`}>
                {laneTasks.length === 0 ? (
                  <p className="text-[11px] text-gray-400 text-center font-mono py-12">No tasks in this segment.</p>
                ) : (
                  laneTasks.map(task => (
                    <div
                      key={task.id}
                      className={`border rounded-xl p-4 shadow-sm space-y-3 hover:shadow-md transition-all flex flex-col justify-between ${
                        isDark ? "bg-slate-900 border-slate-800" : "bg-white border-gray-100"
                      }`}
                      id={`kanban-task-${task.id}`}
                    >
                      <div className="space-y-2">
                        {/* Tags list row */}
                        <div className="flex items-center justify-between">
                          <span className={`text-[10px] font-mono font-bold tracking-wide uppercase truncate max-w-[120px] ${isDark ? "text-slate-450" : "text-gray-405"}`}>
                            {task.projectName}
                          </span>
                          <span className={`text-[9px] font-mono border px-1.5 py-0.5 rounded-md font-semibold ${getPriorityTheme(task.priority)}`}>
                            {task.priority}
                          </span>
                        </div>

                        {/* Title text */}
                        <p className={`text-xs font-sans font-medium leading-relaxed ${isDark ? "text-slate-200" : "text-gray-800"}`}>
                          {task.title}
                        </p>
                      </div>

                      {/* Bottom info section */}
                      <div className={`pt-3 border-t flex items-center justify-between text-[10px] font-mono ${
                        isDark ? "border-slate-850 text-slate-500" : "border-gray-50 text-gray-400"
                      }`}>
                        <span className="flex items-center gap-1 font-semibold">
                          <Calendar className="w-3.5 h-3.5 text-slate-500" />
                          {task.dueDate}
                        </span>

                        {/* Movements buttons workflow */}
                        <div className="flex items-center gap-1.5" id={`workflow-triggers-${task.id}`}>
                          {lane !== "todo" && (
                            <button
                              onClick={() => {
                                const prevStatus = lane === "completed" ? "in_progress" : "todo";
                                onUpdateTaskStatus(task.id, prevStatus);
                              }}
                              className={`p-1 rounded-md transition-all cursor-pointer ${
                                isDark ? "text-slate-500 hover:text-indigo-400 hover:bg-slate-800" : "text-gray-400 hover:text-indigo-650 hover:bg-indigo-50"
                              }`}
                              title="Move step backward"
                            >
                              <ArrowLeft className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {lane !== "completed" && (
                            <button
                              onClick={() => {
                                const nextStatus = lane === "todo" ? "in_progress" : "completed";
                                onUpdateTaskStatus(task.id, nextStatus);
                              }}
                              className={`p-1 rounded-md transition-all cursor-pointer ${
                                isDark ? "text-slate-500 hover:text-emerald-400 hover:bg-slate-800" : "text-gray-400 hover:text-emerald-650 hover:bg-emerald-50"
                              }`}
                              title="Advance target status"
                            >
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            onClick={() => onDeleteTask(task.id)}
                            className={`p-1 rounded-md transition-all ml-1.5 cursor-pointer ${
                              isDark ? "text-slate-500 hover:text-red-400 hover:bg-red-500/10" : "text-gray-450 hover:text-red-500 hover:bg-red-50"
                            }`}
                            title="Delete Milestone"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
