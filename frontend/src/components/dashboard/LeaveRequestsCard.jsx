import React from "react";
import { differenceInDays, format } from "date-fns";
import { ArrowRight, Calendar } from "lucide-react";

const formatShortDate = (value) => {
  const parsed = value ? new Date(value) : null;
  if (!parsed || Number.isNaN(parsed.getTime())) return "—";
  return format(parsed, "dd MMM yyyy");
};

const getInitial = (name) => (name ? String(name).trim().charAt(0).toUpperCase() : "?");

const LeaveRequestsCard = ({
  leaves = [],
  filterStatus = "All",
  onFilterStatusChange,
  onViewAll,
}) => {
  const filteredLeaves = leaves.filter(
    (leave) => filterStatus === "All" || leave.status === filterStatus
  );

  return (
    <div className="lg:col-span-7 bg-surface border border-border rounded-2xl p-6 shadow-sm flex flex-col lg:min-h-[370px]">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg admin-teal-badge flex items-center justify-center shrink-0">
            <Calendar size={15} />
          </div>
          <h3 className="text-[15px] font-extrabold text-text tracking-tight">Leave Requests</h3>
        </div>
        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <select
            value={filterStatus}
            onChange={(e) => onFilterStatusChange?.(e.target.value)}
            aria-label="Filter leave requests by status"
            className="flex-1 sm:flex-initial px-2.5 py-1.5 border border-border rounded-lg bg-background text-text text-xs font-bold focus:border-primary outline-none cursor-pointer"
          >
            <option value="All">All Requests</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
          {onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline whitespace-nowrap cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight size={13} />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-hidden rounded-xl border border-border">
        <div className="overflow-x-auto overflow-y-auto max-h-[310px] no-scrollbar">
          <table className="w-full text-sm text-left">
            <thead className="bg-background/90 sticky top-0 border-b border-border backdrop-blur-sm">
              <tr>
                <th className="px-4 py-2.5 font-bold text-[11px] text-text-secondary uppercase tracking-wider">Employee Name</th>
                <th className="px-4 py-2.5 font-bold text-[11px] text-text-secondary uppercase tracking-wider">Leave Type</th>
                <th className="px-4 py-2.5 font-bold text-[11px] text-text-secondary uppercase tracking-wider text-center">Days</th>
                <th className="px-4 py-2.5 font-bold text-[11px] text-text-secondary uppercase tracking-wider text-center">Status</th>
                <th className="px-4 py-2.5 font-bold text-[11px] text-text-secondary uppercase tracking-wider text-right">Applied On</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredLeaves.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-4 py-10 text-center text-sm font-medium text-text-secondary">
                    No matching leave requests found.
                  </td>
                </tr>
              ) : (
                filteredLeaves.map((leave) => {
                  const daysCount = Number.isFinite(leave.totalDays)
                    ? leave.totalDays
                    : Math.max(1, differenceInDays(new Date(leave.toDate), new Date(leave.fromDate)) + 1);
                  const statusStyle = {
                    Approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
                    Pending: "bg-amber-50 text-amber-700 border-amber-200",
                    Rejected: "bg-red-50 text-red-600 border-red-200",
                  }[leave.status] || "bg-gray-50 text-gray-600 border-gray-200";
                  const employeeName = leave.user?.name || "N/A";

                  return (
                    <tr key={leave._id} className="hover:bg-elevated/50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-full admin-teal-badge text-[11px] font-extrabold flex items-center justify-center shrink-0">
                            {getInitial(employeeName)}
                          </span>
                          <div className="min-w-0">
                            <div className="font-semibold text-text text-xs sm:text-sm truncate">{employeeName}</div>
                            <div className="text-[10px] font-medium capitalize text-text-secondary">{leave.user?.role || "employee"}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-text-secondary whitespace-nowrap">
                        {leave.leaveType ? `${leave.leaveType} Leave` : "Other"}
                      </td>
                      <td className="px-4 py-3 text-center text-xs font-bold text-text tabular-nums">{daysCount}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusStyle}`}>
                          {leave.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-xs font-medium text-text-secondary whitespace-nowrap">
                        {formatShortDate(leave.appliedAt || leave.fromDate)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default LeaveRequestsCard;
