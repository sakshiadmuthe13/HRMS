import React from "react";
import { Users } from "lucide-react";
import { PieChart, Pie, Cell, LabelList, ResponsiveContainer, Tooltip } from "recharts";

const PositionDistributionCard = ({
  slices = [],
  totalCount = 0,
  colors = ["#12637E", "#1A9DC2", "#22A06B", "#F59E0B", "#8B5CF6", "#EF4444", "#0EA5E9", "#64748B"],
  title = "Employee Distribution by Position",
  labelFill = "#111827",
  headerAction = null,
  emptyMessage = "No active personnel with a position were found.",
  className = "order-2 w-full rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6 lg:w-[60%]",
  onItemClick,
  headerActionClassName = "",
  showSegmentLabels = true,
  compact = false,
}) => {
  return (
    <section className={className}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className={`flex items-center gap-2.5 ${headerAction ? "pr-36" : ""}`}>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg admin-teal-badge">
            <Users size={15} />
          </div>
          <h3 className="text-[15px] font-extrabold tracking-tight text-text">{title}</h3>
        </div>
        {headerAction ? (
          <div className={headerActionClassName}>{headerAction}</div>
        ) : (
          <span className="rounded-full bg-background px-3 py-1 text-xs font-semibold text-text-secondary">
            {totalCount} active personnel
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 items-center gap-3 xl:grid-cols-2">
        <div className={`relative min-w-0 ${compact ? "h-[180px]" : "h-[210px]"}`}>
          {slices.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={slices}
                    dataKey="count"
                    nameKey="position"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={2}
                    stroke="none"
                    isAnimationActive={false}
                  >
                    {slices.map((item, index) => (
                      <Cell key={item.position} fill={colors[index % colors.length]} />
                    ))}
                    {showSegmentLabels && (
                      <LabelList
                        dataKey="count"
                        position="inside"
                        fill={labelFill}
                        style={{ fontSize: 14, fontWeight: 800 }}
                      />
                    )}
                  </Pie>
                  <Tooltip
                    formatter={(value, _name, item) => [`${value} employees (${item.payload.percentage}%)`, item.payload.position]}
                    contentStyle={{
                      borderRadius: "10px",
                      border: "1px solid var(--color-border)",
                      backgroundColor: "var(--color-bg-card)",
                      color: "var(--color-text-primary)",
                      fontSize: "12px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xl font-extrabold text-text tabular-nums leading-none">
                  {totalCount}
                </span>
                <span className="mt-1 text-[10px] font-semibold text-text-secondary">
                  Employees
                </span>
              </div>
            </>
          ) : (
            <div className="flex h-full items-center justify-center text-sm font-medium text-text-secondary">
              {emptyMessage}
            </div>
          )}
        </div>

        <ul className={`grid grid-cols-1 gap-2 overflow-y-auto pr-1 ${compact ? "max-h-[180px]" : "max-h-[210px]"}`}>
          {slices.map((item, index) => (
            <li key={item.position} className="flex min-w-0 items-center gap-2 rounded-xl bg-background px-3 py-2.5">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: colors[index % colors.length] }} />
              <button
                type="button"
                onClick={() => onItemClick?.(item)}
                className="min-w-0 truncate text-left text-xs font-semibold text-text hover:text-primary"
              >
                {item.position}
              </button>
              <span className="ml-auto shrink-0 whitespace-nowrap text-xs font-bold tabular-nums text-text-secondary">
                <span>{item.count} · {item.percentage}%</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default PositionDistributionCard;
