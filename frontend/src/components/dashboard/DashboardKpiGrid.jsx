import React from "react";
import { motion } from "framer-motion";
import { ArrowRight, MoreVertical } from "lucide-react";

const MotionDiv = motion.div;

const DashboardKpiGrid = ({
  cards = [],
  onSelectTab,
  onNavigate,
  columnsClassName = "grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5",
  showActions = true,
}) => {
  return (
    <div className={`grid ${columnsClassName}`}>
      {cards.map((stat, i) => {
        const handleOpen = () => {
          if (stat.onClick) {
            stat.onClick();
          } else if (stat.targetTab && onNavigate) {
            onNavigate(stat.targetTab, stat.filter);
          } else if (stat.targetTab && onSelectTab) {
            onSelectTab(stat.targetTab);
          }
        };

        return (
          <MotionDiv
            key={stat.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03 }}
            className="relative min-h-[150px] overflow-hidden h-full bg-surface border border-border rounded-2xl px-4 py-4 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between gap-2.5"
          >
            <svg
              className="pointer-events-none select-none absolute bottom-0 right-0 w-24 h-12 z-0"
              viewBox="0 0 120 60"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M18,60 C55,54 78,24 120,8 L120,60 Z"
                fill="#1A9DC2"
                fillOpacity="0.15"
              />
            </svg>

            <div className="relative z-10 flex items-center justify-between w-full gap-2">
              <div className="w-9 h-9 rounded-xl admin-teal-badge flex items-center justify-center shrink-0">
                {stat.icon}
              </div>
              {showActions && (
                <button
                  type="button"
                  onClick={handleOpen}
                  className="p-1 -mr-1 text-text-secondary/70 hover:text-primary hover:bg-elevated rounded-lg transition-colors cursor-pointer"
                  aria-label={`Open ${stat.label}`}
                >
                  <MoreVertical size={15} />
                </button>
              )}
            </div>

            <div className="relative z-10 w-full space-y-1">
              <div className="text-2xl sm:text-[26px] font-extrabold text-text tabular-nums tracking-tight leading-none">
                {stat.val}
              </div>
              <div className="text-[13px] font-semibold text-text-secondary truncate" title={stat.label}>
                {stat.label}
              </div>
            </div>

            {showActions && (
              <button
                type="button"
                onClick={handleOpen}
                className="relative z-10 inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline w-fit cursor-pointer pt-0.5"
              >
                <span>View Details</span>
                <ArrowRight size={12} />
              </button>
            )}
          </MotionDiv>
        );
      })}
    </div>
  );
};

export default DashboardKpiGrid;
