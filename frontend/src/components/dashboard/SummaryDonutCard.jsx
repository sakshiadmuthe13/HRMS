import React from "react";
import { ArrowRight } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

const SummaryDonutCard = ({
  title,
  icon,
  actionLabel = "View All",
  onAction,
  slices = [],
  totalCount = 0,
  centerLabel = "Total",
  onSliceClick,
}) => {
  const activeSlices = slices.filter((item) => item.value > 0);

  return (
    <div className="lg:col-span-5 bg-surface border border-border rounded-2xl p-6 shadow-sm flex flex-col justify-between lg:min-h-[370px]">
      <div className="flex items-center justify-between gap-2 mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg admin-teal-badge flex items-center justify-center shrink-0">
            {icon}
          </div>
          <h3 className="text-[15px] font-extrabold text-text tracking-tight">{title}</h3>
        </div>
        {onAction && (
          <button
            type="button"
            onClick={onAction}
            className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline cursor-pointer"
          >
            <span>{actionLabel}</span>
            <ArrowRight size={13} />
          </button>
        )}
      </div>

      <div className="relative z-10 flex flex-col sm:flex-row items-center gap-6 my-auto py-2">
        <div className="relative w-44 h-44 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={activeSlices.length > 0 ? activeSlices : [{ name: "None", value: 1, color: "var(--color-border)" }]}
                cx="50%"
                cy="50%"
                innerRadius={54}
                outerRadius={80}
                paddingAngle={activeSlices.length > 1 ? 3 : 0}
                dataKey="value"
                stroke="none"
                onClick={(entry) => onSliceClick?.(entry)}
              >
                {(activeSlices.length > 0 ? activeSlices : [{ name: "None", color: "var(--color-border)" }]).map((entry) => (
                  <Cell
                    key={`summary-${entry.name}`}
                    fill={entry.color}
                    className="outline-none"
                  />
                ))}
              </Pie>
              {activeSlices.length > 0 && (
                <Tooltip
                  contentStyle={{
                    borderRadius: "10px",
                    border: "1px solid var(--color-border)",
                    backgroundColor: "var(--color-bg-card)",
                    color: "var(--color-text-primary)",
                    fontSize: "12px",
                  }}
                />
              )}
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-2xl font-extrabold text-text tabular-nums leading-none">
              {totalCount}
            </span>
            <span className="text-[11px] font-semibold text-text-secondary mt-1">
              {centerLabel}
            </span>
          </div>
        </div>

        <ul className="flex-1 w-full space-y-3">
          {slices.map((item) => {
            const pct = totalCount > 0 ? ((item.value / totalCount) * 100).toFixed(1) : "0.0";
            return (
              <li key={item.name} className="flex items-center justify-between text-xs gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <button
                    type="button"
                    disabled={!onSliceClick || item.value === 0}
                    onClick={() => onSliceClick?.(item)}
                    className={`font-semibold truncate text-left ${item.value === 0 ? "text-text-secondary" : "text-text hover:text-primary disabled:cursor-default"}`}
                  >
                    {item.name}
                  </button>
                </div>
                <span className="font-bold text-text tabular-nums whitespace-nowrap">
                  {item.value} <span className="text-text-secondary font-medium">({pct}%)</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};

export default SummaryDonutCard;
