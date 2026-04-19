/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence, Reorder } from "motion/react";
import { 
  X, 
  Minus, 
  Square, 
  Plus, 
  Clock, 
  Calendar as CalendarIcon, 
  Loader2,
  Trash2,
  Search,
  Filter,
  CheckCircle2,
  ListTodo,
  CheckCircle
} from "lucide-react";
import { parseTask } from "./services/taskParser";
import { Task } from "./types";

export default function App() {
  const [tasks, setTasks] = useState<Task[]>(() => {
    const saved = localStorage.getItem("taskit_tasks");
    return saved ? JSON.parse(saved) : [];
  });
  const [input, setInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentTime, setCurrentTime] = useState(new Date());
  const [filter, setFilter] = useState<"all" | "active" | "completed">("all");
  const [manualPriority, setManualPriority] = useState<"Low" | "Medium" | "High">("Medium");
  const [manualTime, setManualTime] = useState("");
  const [manualDuration, setManualDuration] = useState("");
  const [selectedDateFilter, setSelectedDateFilter] = useState<string | null>(null);

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const selectedTask = useMemo(() => tasks.find(t => t.id === selectedTaskId), [tasks, selectedTaskId]);

  // Generate current week dates
  const weekDates = useMemo(() => {
    const dates = [];
    const today = new Date();
    for (let i = -2; i < 5; i++) {
      const d = new Date();
      d.setDate(today.getDate() + i);
      dates.push({
        dateStr: d.toISOString().split('T')[0],
        day: d.toLocaleDateString([], { weekday: 'short' }),
        num: d.getDate(),
        full: d
      });
    }
    return dates;
  }, []);

  // Save tasks to localStorage
  useEffect(() => {
    localStorage.setItem("taskit_tasks", JSON.stringify(tasks));
  }, [tasks]);

  // Update clock every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    // Simple local parsing
    const parsingTime = selectedDateFilter ? `${selectedDateFilter}T12:00:00` : currentTime.toISOString();
    const parsed = await parseTask(input, parsingTime);

    if (parsed) {
      const newTask: Task = {
        id: Math.random().toString(36).substring(7),
        title: parsed.title,
        date: selectedDateFilter && input.toLowerCase().indexOf("tomorrow") === -1 && input.toLowerCase().indexOf("next") === -1
          ? selectedDateFilter 
          : parsed.date,
        day: selectedDateFilter && input.toLowerCase().indexOf("tomorrow") === -1 && input.toLowerCase().indexOf("next") === -1
          ? weekDates.find(d => d.dateStr === selectedDateFilter)?.day || parsed.day
          : parsed.day,
        time: manualTime || parsed.time,
        duration: manualDuration || parsed.duration_estimate,
        priority: manualPriority !== "Medium" ? manualPriority : parsed.priority,
        completed: false,
        createdAt: Date.now(),
      };
      setTasks([newTask, ...tasks]);
      setInput("");
      setManualPriority("Medium");
      setManualTime("");
      setManualDuration("");
    }
  };

  const toggleTask = (id: string) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const deleteTask = (id: string) => {
    setTasks(tasks.filter(t => t.id !== id));
  };

  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      const matchesSearch = task.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesFilter = 
        filter === "all" ? true :
        filter === "active" ? !task.completed :
        task.completed;
      const matchesDate = selectedDateFilter ? task.date === selectedDateFilter : true;
      return matchesSearch && matchesFilter && matchesDate;
    });
  }, [tasks, searchQuery, filter, selectedDateFilter]);

  const upcomingTasks = useMemo(() => {
    const list = selectedDateFilter 
      ? tasks.filter(t => t.date === selectedDateFilter && !t.completed)
      : tasks.filter(t => !t.completed);
    return list.slice(0, 4);
  }, [tasks, selectedDateFilter]);

  const completionPercentage = tasks.length > 0 
    ? Math.round((tasks.filter(t => t.completed).length / tasks.length) * 100) 
    : 0;

  return (
    <div className="min-h-screen flex items-center justify-center relative p-4">
      <div className="desktop-overlay"></div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="aero-window z-10"
      >
        {/* Title Bar */}
        <div className="title-bar select-none">
          <div className="title-text">
            <CheckCircle className="w-4 h-4 text-blue-100" />
            <span>Taskit</span>
          </div>
          <div className="ml-auto flex h-full">
            <div className="control-btn">_</div>
            <div className="control-btn">▢</div>
            <div className="control-btn close">✕</div>
          </div>
        </div>

        {/* Main Side-by-Side Container */}
        <div className="main-container">
          {/* Left Side: Task List */}
          <div className="flex flex-col overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-light text-slate-800">My Stuff</h1>
                <div className="flex items-center gap-2 mt-1">
                   <div className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Done: {completionPercentage}%</div>
                   <div className="w-24 h-1 bg-gray-100 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${completionPercentage}%` }}
                        className="h-full bg-blue-400"
                      />
                   </div>
                </div>
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={() => setTasks([])} 
                  className="aero-btn flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> Reset
                </button>
              </div>
            </div>

            {/* Weekly Calendar Strip */}
            <div className="px-6 py-4 bg-white border-b border-gray-100">
               <div className="flex justify-between items-center mb-3">
                  <h3 className="text-[10px] font-bold uppercase tracking-[2px] text-gray-400">
                    {selectedDateFilter ? `For ${weekDates.find(d => d.dateStr === selectedDateFilter)?.num} ${weekDates.find(d => d.dateStr === selectedDateFilter)?.day}` : 'Calendar'}
                  </h3>
                  {selectedDateFilter && (
                    <button 
                      onClick={() => setSelectedDateFilter(null)}
                      className="text-[10px] text-blue-500 font-bold hover:underline"
                    >
                      Clear Focus
                    </button>
                  )}
               </div>
               <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                  {weekDates.map((d) => {
                    const isSelected = selectedDateFilter === d.dateStr;
                    const hasTasks = tasks.some(t => t.date === d.dateStr);
                    return (
                      <button
                        key={d.dateStr}
                        onClick={() => setSelectedDateFilter(isSelected ? null : d.dateStr)}
                        className={`flex flex-col items-center min-w-[50px] p-2 rounded transition-all border relative group/day ${
                          isSelected 
                            ? 'bg-blue-600 border-blue-700 text-white shadow-md' 
                            : 'bg-gray-50 border-gray-200 text-gray-500 hover:border-gray-300'
                        }`}
                      >
                        <span className="text-[9px] uppercase font-bold opacity-70">{d.day}</span>
                        <span className="text-lg font-light leading-none my-1">{d.num}</span>
                        {hasTasks && (
                          <div className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-blue-400'}`}></div>
                        )}
                        {!isSelected && (
                          <Plus className="w-3 h-3 absolute -top-1 -right-1 opacity-0 group-hover/day:opacity-100 bg-blue-500 text-white rounded-full p-0.5 shadow-sm transition-opacity" />
                        )}
                      </button>
                    );
                  })}
               </div>
            </div>

            {/* Controls Bar */}
            <div className="px-6 py-4 bg-gray-50/50 border-b border-gray-100 flex gap-4">
               <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                  <input 
                    type="text"
                    placeholder="Search tasks..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-1.5 bg-white border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-300"
                  />
               </div>
               <div className="flex bg-white border border-gray-300 rounded p-0.5">
                  {(["all", "active", "completed"] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => setFilter(f)}
                      className={`px-3 py-1 text-[10px] uppercase font-bold tracking-tighter rounded transition-all ${filter === f ? 'bg-blue-100 text-blue-700' : 'text-gray-400 hover:text-gray-600'}`}
                    >
                      {f}
                    </button>
                  ))}
               </div>
            </div>

            <div className="p-6 bg-gray-50/50">
              <form onSubmit={handleAddTask} className="flex flex-col gap-3">
                <div className="flex gap-2">
                  <input 
                    type="text"
                    placeholder="What's on your mind?"
                    className="flex-1 px-4 py-2 bg-white border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-[#A2CBEB] transition-all text-sm font-medium"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                  />
                  <button 
                    type="submit"
                    disabled={!input.trim()}
                    className="aero-btn min-w-[100px] flex items-center justify-center font-bold"
                  >
                    Add
                  </button>
                </div>
                
                <div className="flex items-center gap-4">
                   <div className="flex flex-col gap-1">
                      <label className="text-[9px] font-bold uppercase text-gray-400">Priority</label>
                      <div className="flex bg-white border border-gray-200 rounded p-0.5">
                         {(["Low", "Medium", "High"] as const).map((p) => (
                           <button
                             key={p}
                             type="button"
                             onClick={() => setManualPriority(p)}
                             className={`px-3 py-1 text-[9px] uppercase font-bold tracking-tighter rounded transition-all ${
                               manualPriority === p 
                                 ? p === 'High' ? 'bg-red-500 text-white' : p === 'Medium' ? 'bg-blue-500 text-white' : 'bg-gray-500 text-white'
                                 : 'text-gray-400 hover:text-gray-600'
                             }`}
                           >
                             {p}
                           </button>
                         ))}
                      </div>
                   </div>

                   <div className="flex flex-col gap-1">
                      <label className="text-[9px] font-bold uppercase text-gray-400">Time</label>
                      <input 
                        type="text"
                        placeholder="e.g. 2pm"
                        className="px-2 py-1 bg-white border border-gray-200 rounded text-[10px] focus:outline-none focus:ring-1 focus:ring-blue-300 w-20"
                        value={manualTime}
                        onChange={(e) => setManualTime(e.target.value)}
                      />
                   </div>

                   <div className="flex flex-col gap-1">
                      <label className="text-[9px] font-bold uppercase text-gray-400">Duration</label>
                      <input 
                        type="text"
                        placeholder="e.g. 1h"
                        className="px-2 py-1 bg-white border border-gray-200 rounded text-[10px] focus:outline-none focus:ring-1 focus:ring-blue-300 w-20"
                        value={manualDuration}
                        onChange={(e) => setManualDuration(e.target.value)}
                      />
                   </div>
                </div>
              </form>
            </div>

            <div className="flex-1 overflow-y-auto p-6 scrollbar-hide">
              <Reorder.Group axis="y" values={filteredTasks} onReorder={setTasks} className="space-y-3">
                <AnimatePresence mode="popLayout">
                  {filteredTasks.map((task) => (
                    <Reorder.Item
                      key={task.id}
                      value={task}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      className={`task-card group cursor-pointer ${task.completed ? 'opacity-50 grayscale-[0.5]' : ''}`}
                      onClick={() => setSelectedTaskId(task.id)}
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className={`${task.completed ? 'line-through text-gray-400' : 'text-gray-800 font-medium'}`}>
                            {task.title}
                          </h3>
                          <span className={`text-[9px] px-1.5 py-0.5 rounded uppercase font-bold tracking-tighter ${
                            task.priority === 'High' ? 'bg-red-500 text-white shadow-sm' : 
                            task.priority === 'Medium' ? 'bg-blue-500 text-white shadow-sm' : 
                            'bg-gray-100 text-gray-500'
                          }`}>
                            {task.priority}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-500 mt-1 flex items-center gap-2">
                          {task.completed ? (
                            <span className="flex items-center gap-1 text-green-600 font-bold"><CheckCircle2 className="w-3 h-3" /> Finished</span>
                          ) : (
                            <>
                              <span className="font-bold text-gray-400">{task.day}</span>
                              <span className="opacity-40">•</span>
                              <span>{task.time}</span>
                              <span className="opacity-40">•</span>
                              <span>{task.duration}</span>
                            </>
                          )}
                        </p>
                      </div>

                      <div className="flex items-center gap-4">
                        {/* Glass Slider */}
                        <div className="relative">
                          <div 
                            className="glass-slider-track" 
                            style={{ background: task.completed ? '#a2cbeb' : '#e1e1e1' }}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleTask(task.id);
                            }}
                          >
                            <motion.div 
                              className="glass-slider-orb"
                              animate={{ left: task.completed ? 37 : 1 }}
                              transition={{ type: "spring", stiffness: 400, damping: 25 }}
                            />
                          </div>
                          <div className="absolute -top-6 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-black text-white text-[8px] px-1 rounded pointer-events-none uppercase font-bold tracking-tighter">
                            {task.completed ? 'Undo' : 'Complete'}
                          </div>
                        </div>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteTask(task.id);
                          }}
                          className="p-1.5 hover:bg-red-50 rounded transition-colors text-gray-300 hover:text-red-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </Reorder.Item>
                  ))}
                </AnimatePresence>
              </Reorder.Group>
              
              {filteredTasks.length === 0 && (
                <div className="flex flex-col items-center justify-center h-48 text-gray-200">
                  <ListTodo className="w-12 h-12 mb-2 opacity-5" />
                  <p className="text-sm font-light italic">
                    {searchQuery ? "No matching results" : "Nothing to do today"}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Right Side: Sidebar */}
          <div className="sidebar shadow-inner">
            <div className="gadget-clock mb-2">
              <div className="time">
                {currentTime.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit' })}
              </div>
              <div className="date">
                {currentTime.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
              </div>
            </div>

            <div className="timeline-section">
              <h2 className="text-[11px] uppercase text-[#888] mb-3 tracking-[1px] font-bold flex items-center gap-2">
                <Filter className="w-3 h-3" /> Focus List
              </h2>
              <div className="space-y-4">
                {upcomingTasks.map((t, idx) => (
                  <motion.div 
                    layout
                    key={t.id} 
                    className="flex gap-3 group/item cursor-default"
                  >
                    <div className="timeline-dot" style={{ 
                      background: idx === 0 ? '#3d7bad' : '#ccc',
                      boxShadow: idx === 0 ? '0 0 8px #3d7bad88' : 'none'
                    }}></div>
                    <div className="flex-1">
                      <h4 className="text-[12px] text-[#444] font-bold leading-tight group-hover/item:text-blue-600 transition-colors uppercase tracking-tight">{t.title}</h4>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] text-[#888]">{t.time}</span>
                        <span className={`text-[8px] px-1 rounded font-bold uppercase ${t.priority === 'High' ? 'text-red-500 bg-red-50' : 'text-gray-400 bg-gray-100'}`}>
                          {t.priority}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                ))}
                {upcomingTasks.length === 0 && (
                  <p className="text-xs text-gray-400 italic">No upcoming tasks</p>
                )}
              </div>
            </div>

            <div className="mt-auto space-y-4">
               {/* Activity Summary Gadget */}
               <div className="bg-white/50 border border-white/50 p-4 rounded shadow-sm">
                  <div className="text-[10px] text-gray-400 uppercase font-bold tracking-widest mb-2 italic">Quick Stats</div>
                  <div className="grid grid-cols-2 gap-2">
                     <div className="bg-white p-2 rounded border border-gray-100 text-center">
                        <div className="text-lg font-light text-blue-500">{tasks.length}</div>
                        <div className="text-[8px] uppercase font-bold text-gray-400">Total</div>
                     </div>
                     <div className="bg-white p-2 rounded border border-gray-100 text-center">
                        <div className="text-lg font-light text-green-500">{tasks.filter(t => t.completed).length}</div>
                        <div className="text-[8px] uppercase font-bold text-gray-400">Done</div>
                     </div>
                  </div>
               </div>
            </div>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {selectedTask && (
          <div className="aero-modal-overlay">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="aero-dialog"
            >
              <div className="title-bar select-none">
                <div className="title-text">
                  <span className="text-sm">📝</span>
                  <span>Task Properties</span>
                </div>
                <div className="ml-auto flex h-full">
                  <button onClick={() => setSelectedTaskId(null)} className="control-btn close">✕</button>
                </div>
              </div>

              <div className="dialog-content">
                <div className="flex items-center gap-3 mb-2">
                   <div className={`p-2 rounded rounded-br-2xl ${
                      selectedTask.priority === 'High' ? 'bg-red-50' : 
                      selectedTask.priority === 'Medium' ? 'bg-blue-50' : 'bg-gray-50'
                   }`}>
                      <CalendarIcon className={`w-5 h-5 ${
                        selectedTask.priority === 'High' ? 'text-red-500' : 
                        selectedTask.priority === 'Medium' ? 'text-blue-500' : 'text-gray-400'
                      }`} />
                   </div>
                   <div>
                      <h2 className="text-lg font-bold text-gray-800 leading-tight">
                        {selectedTask.title}
                      </h2>
                      <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                        Task Reference: #{selectedTask.id}
                      </p>
                   </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mt-2">
                   <div className="space-y-1">
                      <label className="text-[9px] uppercase font-bold text-gray-400 tracking-tighter">Scheduled Day</label>
                      <div className="text-xs text-gray-700 bg-white/50 p-2 rounded border border-gray-200">{selectedTask.day}, {selectedTask.date}</div>
                   </div>
                   <div className="space-y-1">
                      <label className="text-[9px] uppercase font-bold text-gray-400 tracking-tighter">Planned Time</label>
                      <div className="text-xs text-gray-700 bg-white/50 p-2 rounded border border-gray-200">{selectedTask.time}</div>
                   </div>
                   <div className="space-y-1">
                      <label className="text-[9px] uppercase font-bold text-gray-400 tracking-tighter">Estimated Duration</label>
                      <div className="text-xs text-gray-700 bg-white/50 p-2 rounded border border-gray-200">{selectedTask.duration}</div>
                   </div>
                   <div className="space-y-1">
                      <label className="text-[9px] uppercase font-bold text-gray-400 tracking-tighter">Current Status</label>
                      <div className={`text-xs p-2 rounded border font-bold ${
                        selectedTask.completed ? 'bg-green-50 border-green-200 text-green-600' : 'bg-blue-50 border-blue-200 text-blue-600'
                      }`}>
                        {selectedTask.completed ? 'COMPLETED' : 'IN PROGRESS'}
                      </div>
                   </div>
                </div>

                <div className="mt-4 p-3 bg-blue-50/50 rounded border border-blue-100 italic text-[11px] text-blue-600 leading-relaxed">
                  "This assignment was automatically indexed based on your input. You can clear or update it anytime from the main pane."
                </div>
              </div>

              <div className="dialog-footer">
                <button 
                  onClick={() => {
                    toggleTask(selectedTask.id);
                  }}
                  className="aero-btn px-6 py-1 text-xs font-bold"
                >
                  {selectedTask.completed ? 'Re-open' : 'Finish'}
                </button>
                <button 
                  onClick={() => setSelectedTaskId(null)}
                  className="aero-btn px-6 py-1 text-xs font-bold"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <style dangerouslySetInnerHTML={{ __html: `
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}} />
    </div>
  );
}

