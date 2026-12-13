"use client";

import React, { useState } from "react";
import {
  Home,
  User,
  Calendar,
  CalendarDays,
  FileText,
  LogOut,
  Menu,
  X,
  Mail,
  Banknote,
  Users,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Folder,
} from "lucide-react";

const tabIcons = {
  Dashboard: <Home size={18} />,
  Profile: <User size={18} />,
  Attendance: <Calendar size={18} />,
  "Leave Management": <FileText size={18} />,
  "Employee Attendance": <CalendarDays size={18} />,
  "Salary Management": <Banknote size={18} />,
  "Work Activity Logs": <Clock size={18} />,
  "Generate Letter": <Mail size={18} />,
  "Hiring": <Users size={18} />,
  "Profile Verification": <CheckCircle size={18} />,
  "Employee Management": <Users size={18} />,
  Projects: <Folder size={18} />,
};

const HRSidebar = ({ tabs = [], active, onChange, isCollapsed = false, onToggleCollapse }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [hoveredTab, setHoveredTab] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ top: 0, left: 0 });

  const handleMouseEnter = (e, tab) => {
    if (!isCollapsed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltipPos({
      top: rect.top + rect.height / 2,
      left: rect.right + 12,
    });
    setHoveredTab(tab);
  };

  const handleMouseLeave = () => {
    setHoveredTab(null);
  };

  const doLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } catch (e) {
      console.error("Logout error:", e);
    }
    try { localStorage.removeItem("token"); } catch (e) { console.error("localStorage error:", e); }
    try { sessionStorage.removeItem("token"); } catch (e) { console.error("sessionStorage error:", e); }
    window.location.href = "/login";
  };

  const handleTabChange = (tab) => {
    onChange(tab);
    setIsOpen(false);
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-2.5 left-3.5 z-50 md:hidden p-2 text-primary bg-surface border border-border rounded-xl shadow-sm hover:bg-elevated transition"
        aria-label="Open navigation menu"
      >
        {!isOpen && <Menu size={20} />}
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden backdrop-blur-[1px]"
          onClick={() => setIsOpen(false)}
        />
      )}

      <aside
        className={`fixed left-0 top-0 h-screen bg-surface text-text shadow-sm border-r border-border overflow-visible transition-all duration-300 ease-in-out ${
          isCollapsed ? "w-20" : "w-56"
        } ${isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}
        style={{ zIndex: 40 }}
      >
        <button
          onClick={onToggleCollapse}
          className="hidden md:flex absolute -right-3 top-6 w-6 h-6 bg-surface border border-border rounded-full items-center justify-center shadow-sm hover:bg-elevated transition-all z-50 text-primary cursor-pointer"
          aria-label={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>

        <button
          onClick={() => setIsOpen(false)}
          className="absolute top-3.5 right-3.5 z-50 md:hidden p-2 text-text-secondary hover:text-primary hover:bg-elevated rounded-xl transition-all"
          aria-label="Close navigation menu"
        >
          <X size={20} />
        </button>

        <div className="flex h-full w-full flex-col overflow-hidden">
          <div
            className={`shrink-0 w-full overflow-hidden flex flex-col items-center justify-center transition-all duration-300 ${
              isCollapsed ? "h-[68px] px-2" : "h-[78px] px-2"
            }`}
          >
            <img
              src={isCollapsed ? "/qiro-logo.png" : "/qirotech-full-logo.png"}
              alt={isCollapsed ? "QiroTech logo" : "QiroTech Innovation Pvt. Ltd."}
              className={
                isCollapsed
                  ? "w-10 h-10 object-contain"
                  : "w-full max-w-[196px] h-[74px] object-contain scale-[1.12] translate-y-0.5"
              }
            />
            {!isCollapsed && (
              <div className="whitespace-nowrap -mt-1 text-center">
                <p className="text-[10px] font-bold text-primary uppercase tracking-[0.22em] opacity-80">
                  HR Panel
                </p>
              </div>
            )}
          </div>

          <nav className="flex-1 min-h-0 px-2.5 pt-3.5 pb-2.5 w-full overflow-y-auto overflow-x-hidden no-scrollbar">
            <ul className="space-y-1">
              {tabs.map((t) => {
                const isActive = active === t;
                return (
                  <li key={t}>
                    <button
                      onClick={() => handleTabChange(t)}
                      onMouseEnter={(e) => handleMouseEnter(e, t)}
                      onMouseLeave={handleMouseLeave}
                      className={`flex items-center w-full h-11 rounded-xl text-[13.5px] font-semibold transition-colors duration-200 group relative cursor-pointer ${
                        isCollapsed ? "justify-center px-0" : "gap-2.5 px-2.5"
                      } ${isActive
                        ? "bg-primary text-white shadow-sm"
                        : "text-text-secondary hover:text-primary hover:bg-primary/10"
                      }`}
                    >
                      <span
                        className={`w-5 h-5 flex items-center justify-center transition-transform duration-200 group-hover:scale-105 shrink-0 ${
                          isActive ? "text-white" : "text-primary/80"
                        }`}
                      >
                        {tabIcons[t] || null}
                      </span>
                      {!isCollapsed && (
                        <span className="truncate tracking-tight whitespace-nowrap text-left leading-none">
                          {t}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="relative shrink-0 h-12 overflow-hidden bg-surface w-full">
            <svg
              className="pointer-events-none select-none absolute inset-0 w-full h-full z-0"
              viewBox="0 0 240 48"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M0,18 C58,4 122,34 182,16 C206,8 224,14 240,20 L240,48 L0,48 Z"
                fill="#1A9DC2"
                fillOpacity="0.11"
              />
              <path
                d="M0,28 C68,42 136,12 198,28 C216,33 229,30 240,26 L240,48 L0,48 Z"
                fill="#12637E"
                fillOpacity="0.15"
              />
            </svg>
            <button
              onClick={doLogout}
              className="absolute inset-0 flex items-center justify-center text-red-500 hover:bg-red-50/60 transition-colors z-10"
              aria-label="Logout"
            >
              {!isCollapsed && <span className="text-xs font-bold">Logout</span>}
              {isCollapsed && <LogOut size={16} />}
            </button>
          </div>
        </div>
      </aside>
      {isCollapsed && hoveredTab && (
        <div 
          className="fixed px-3 py-1.5 bg-[#1e293b] text-white text-xs font-bold rounded-lg shadow-xl whitespace-nowrap z-[100] pointer-events-none transition-opacity duration-200"
          style={{ 
            top: `${tooltipPos.top}px`, 
            left: `${tooltipPos.left}px`,
            transform: 'translateY(-50%)'
          }}
        >
          <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 w-2 h-2 bg-[#1e293b] rotate-45" />
          <span className="relative z-10">{hoveredTab}</span>
        </div>
      )}
    </>
  );
};

export default HRSidebar;
