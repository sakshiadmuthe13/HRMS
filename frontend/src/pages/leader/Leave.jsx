import React, { useState, useEffect } from "react";
import { motion as Motion, AnimatePresence } from "framer-motion";
import { parseISO, differenceInCalendarDays, startOfYear, endOfYear, max as dateMax, min as dateMin, format } from "date-fns";
import { Info, Calendar, Plus, FileText, CheckCircle2, XCircle, AlertTriangle, ArrowRight, History, Search } from "lucide-react";
import DatePicker from "../../components/DatePicker";
import AdminSelect from "../../components/AdminSelect";
import { LEAVE_TYPES } from "../../utils/leaveTypes";
import { clearCurrentDashboardFilter } from "../../utils/dashboardNavigation";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000/api";
const DEFAULT_DEPARTMENTS = ["Technical", "Sales", "HR"];

const fetchJson = async (path, opts = {}) => {
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");
  const headers = { ...(opts.headers || {}) };
  if (token && !headers.Authorization && !headers.authorization) headers.Authorization = `Bearer ${token}`;
  if (opts.body && !headers["Content-Type"] && !headers["content-type"]) {
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    ...opts,
    headers,
  });
  if (!res.ok) {
    let text = await res.text();
    try { text = JSON.parse(text); } catch {
      // Use the raw response body as the error message when it is not JSON.
    }
    throw new Error(text?.message || res.statusText || "API error");
  }
  const t = await res.text();
  return t ? JSON.parse(t) : null;
};

const apiGet = (p) => fetchJson(p);

const convertDMYToYMD = (dmy) => {
  if (!dmy) return "";
  const parts = dmy.split("/");
  if (parts.length !== 3) return "";
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
};

const formatDateDMY = (date) => {
  if (!date) return "";
  const d = new Date(date);
  if (isNaN(d)) return "";
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
};

const calcTotalDays = (start, end) => {
  if (!start || !end) return 0;
  const s = new Date(start);
  const e = new Date(end);
  if (isNaN(s) || isNaN(e)) return 0;
  return differenceInCalendarDays(e, s) + 1;
};

const calcApprovedDaysThisYear = (leaves) => {
  const now = new Date();
  const yearStart = startOfYear(now);
  const yearEnd = endOfYear(now);
  let total = 0;
  (leaves || []).forEach(l => {
    if (l.status !== "Approved") return;
    const from = parseISO(l.fromDate);
    const to = parseISO(l.toDate);
    const actualStart = dateMax([from, yearStart]);
    const actualEnd = dateMin([to, yearEnd]);
    if (actualStart <= actualEnd) {
      total += differenceInCalendarDays(actualEnd, actualStart) + 1;
    }
  });
  return total;
};

const LeaderLeaves = ({ initialPeriod = "current" }) => {
  const [activeSection, setActiveSection] = useState("personal");
  const [leaves, setLeaves] = useState([]);
  const [teamLeaves, setTeamLeaves] = useState([]);
  const [leaveAllowance, setLeaveAllowance] = useState(12);
  const [remainingPaid, setRemainingPaid] = useState(12);
  const [approvedUsedDays, setApprovedUsedDays] = useState(null);
  const [unpaidUsedDays, setUnpaidUsedDays] = useState(null);
  const [loading, setLoading] = useState(false);
  const [teamLeavesLoading, setTeamLeavesLoading] = useState(false);
  const [teamLeavesError, setTeamLeavesError] = useState("");
  const [teamLeaveSearch, setTeamLeaveSearch] = useState("");
  const [teamLeaveStatus, setTeamLeaveStatus] = useState("All");
  const [teamLeavePeriod, setTeamLeavePeriod] = useState(initialPeriod);
  const [teamLeaveDepartment, setTeamLeaveDepartment] = useState("All");
  const [teamLeaveType, setTeamLeaveType] = useState("All");
  const [teamLeaveDateFrom, setTeamLeaveDateFrom] = useState("");
  const [teamLeaveDateTo, setTeamLeaveDateTo] = useState("");
  const [form, setForm] = useState({ fromDate: "", toDate: "", reason: "", halfDay: false, halfDayType: "first_half" });
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({ fromDate: "", toDate: "", reason: "", id: "", halfDay: false, halfDayType: "first_half" });
  const [savingEdit, setSavingEdit] = useState(false);
  const [modal, setModal] = useState({ show: false, type: "", message: "", onConfirm: null });

  useEffect(() => { fetchMyLeaves(); }, []);
  useEffect(() => {
    if (activeSection === "team") fetchTeamLeaves();
  }, [activeSection]);

  useEffect(() => {
    setTeamLeavePeriod(initialPeriod || "current");
  }, [initialPeriod]);

  const fetchMyLeaves = async () => {
    try {
      setLoading(true);
      const res = await fetchJson("/leader/leave/my");
      const { leaves: list = [], leaveAllowance: allowance = 12, approvedUsedDays: srvApprovedUsed = null, unpaidUsedDays: srvUnpaidUsed = null } = res || {};
      setLeaves(list);
      setLeaveAllowance(allowance);
      if (srvApprovedUsed !== null) setApprovedUsedDays(srvApprovedUsed);
      if (srvUnpaidUsed !== null) setUnpaidUsedDays(srvUnpaidUsed);
      const used = srvApprovedUsed !== null ? srvApprovedUsed : calcApprovedDaysThisYear(list);
      setRemainingPaid(Math.max(0, allowance - used));
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const fetchTeamLeaves = async () => {
    try {
      setTeamLeavesLoading(true);
      setTeamLeavesError("");
      const result = await apiGet("/leader/leave/team");
      setTeamLeaves(Array.isArray(result) ? result : []);
    } catch (err) {
      console.error("Failed to fetch team leave requests:", err);
      setTeamLeavesError(err.message || "Failed to fetch team leave requests");
    } finally {
      setTeamLeavesLoading(false);
    }
  };

  const apply = async () => {
    const { fromDate, toDate, reason, halfDay, halfDayType } = form;
    if (!fromDate || (!halfDay && !toDate) || !reason) return setModal({ show: true, type: "error", message: "Please complete all fields." });

    const fromDateYMD = convertDMYToYMD(fromDate);
    const toDateYMD = halfDay ? fromDateYMD : convertDMYToYMD(toDate);
    if (!halfDay && new Date(toDateYMD) < new Date(fromDateYMD)) return setModal({ show: true, type: "error", message: "Invalid date range." });

    const requestedDays = halfDay ? 0.5 : calcTotalDays(fromDateYMD, toDateYMD);

    const submit = async () => {
      try {
        await fetchJson("/leader/leave/apply", { 
          method: "POST", 
          body: JSON.stringify({ 
            fromDate: fromDateYMD, 
            toDate: toDateYMD, 
            reason,
            halfDay,
            halfDayType: halfDay ? halfDayType : null
          }) 
        });
        setForm({ fromDate: "", toDate: "", reason: "", halfDay: false, halfDayType: "first_half" });
        await fetchMyLeaves();
        setModal({ show: true, type: "success", message: "Application submitted successfully." });
      } catch (err) { setModal({ show: true, type: "error", message: err.message }); }
    };

    if (remainingPaid < requestedDays) {
      setModal({
        show: true,
        type: "info",
        message: `Requested: ${requestedDays} days\nAvailable: ${remainingPaid} paid days\n\n${requestedDays - remainingPaid} days will be UNPAID.`,
        onConfirm: submit
      });
    } else {
      await submit();
    }
  };

  const openEdit = (l) => {
    setEditing(l);
    setEditForm({
      fromDate: formatDateDMY(l.fromDate),
      toDate: formatDateDMY(l.toDate),
      reason: l.reason || "",
      id: l._id,
      halfDay: !!l.halfDay,
      halfDayType: l.halfDayType || "first_half"
    });
  };

  const saveEdit = async () => {
    try {
      setSavingEdit(true);
      const fromDateYMD = convertDMYToYMD(editForm.fromDate);
      const toDateYMD = editForm.halfDay ? fromDateYMD : convertDMYToYMD(editForm.toDate);
      await fetchJson(`/leader/leave/${editForm.id}`, {
        method: "PATCH",
        body: JSON.stringify({ 
          fromDate: fromDateYMD, 
          toDate: toDateYMD, 
          reason: editForm.reason,
          halfDay: editForm.halfDay,
          halfDayType: editForm.halfDay ? editForm.halfDayType : null
        })
      });
      await fetchMyLeaves();
      setEditing(null);
      setModal({ show: true, type: "success", message: "Application updated." });
    } catch (err) { setModal({ show: true, type: "error", message: err.message }); }
    finally { setSavingEdit(false); }
  };

  const approvedUsed = approvedUsedDays ?? calcApprovedDaysThisYear(leaves);
  const paidUsed = Math.min(approvedUsed, leaveAllowance);
  const unpaidUsed = unpaidUsedDays ?? Math.max(0, approvedUsed - leaveAllowance);
  const todayKey = format(new Date(), "yyyy-MM-dd");
  const teamLeaveDepartments = [
    ...new Set([
      ...DEFAULT_DEPARTMENTS,
      ...teamLeaves.map((leave) => leave.user?.department).filter(Boolean),
    ]),
  ].sort();
  const teamLeaveTypes = [
    ...new Set([
      ...LEAVE_TYPES,
      ...teamLeaves.map((leave) => leave.leaveType).filter(Boolean),
    ]),
  ].sort();
  const filteredTeamLeaves = teamLeaves.filter((leave) => {
    const employee = leave.user || {};
    const search = teamLeaveSearch.trim().toLowerCase();
    const matchesSearch = !search || [
      employee.name,
      employee.employeeId,
      employee.department,
      employee.position,
      leave.leaveType,
      leave.reason,
    ].some((value) => String(value || "").toLowerCase().includes(search));
    const fromDate = String(leave.fromDate || "").slice(0, 10);
    const toDate = String(leave.toDate || "").slice(0, 10);
    const isApproved = leave.status === "Approved";
    const matchesPeriod = teamLeavePeriod === "current"
      ? isApproved && fromDate <= todayKey && toDate >= todayKey
      : teamLeavePeriod === "upcoming"
        ? isApproved && fromDate > todayKey
        : teamLeavePeriod === "approved"
          ? isApproved
          : true;
    const matchesDates = (!teamLeaveDateFrom || toDate >= teamLeaveDateFrom)
      && (!teamLeaveDateTo || fromDate <= teamLeaveDateTo);
    const matchesDepartment = teamLeaveDepartment === "All" || employee.department === teamLeaveDepartment;
    const matchesType = teamLeaveType === "All" || leave.leaveType === teamLeaveType;
    return matchesSearch
      && matchesPeriod
      && matchesDates
      && matchesDepartment
      && matchesType
      && (teamLeaveStatus === "All" || leave.status === teamLeaveStatus);
  });

  return (
    <div className="animate-fadeIn space-y-6 max-w-6xl mx-auto">

      {/* Page Header */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 animate-slideUp">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center text-primary shrink-0">
            <FileText size={28} />
          </div>
          <div>
            <h2 className="text-4xl sm:text-5xl font-black text-primary tracking-tighter mb-2 leading-tight">Leave Management</h2>
            <div className="inline-flex items-center gap-2.5 text-secondary/80 font-bold text-sm bg-white px-4 py-2 rounded-2xl shadow-sm border border-gray-100">
              <Calendar size={17} className="text-primary" />
              {format(new Date(), 'EEEE, do MMMM yyyy')}
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-start">
        <div className="grid w-full max-w-xl grid-cols-1 gap-2 rounded-2xl border border-gray-200 bg-white p-1.5 shadow-sm sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setActiveSection("personal")}
            className={`whitespace-nowrap rounded-xl px-5 py-2.5 text-sm font-black transition-colors ${activeSection === "personal" ? "bg-primary text-white shadow-lg shadow-primary/20" : "text-secondary hover:bg-gray-50"}`}
          >
            My Leave Applications
          </button>
          <button
            type="button"
            onClick={() => setActiveSection("team")}
            className={`whitespace-nowrap rounded-xl px-5 py-2.5 text-sm font-black transition-colors ${activeSection === "team" ? "bg-primary text-white shadow-lg shadow-primary/20" : "text-secondary hover:bg-gray-50"}`}
          >
            Employee Leave
          </button>
        </div>
      </div>

      {activeSection === "personal" ? (
      <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Annual Allowance", val: leaveAllowance, icon: <Calendar size={18} />, desc: "Total paid days per year" },
          { label: "Utilized Days", val: paidUsed, icon: <CheckCircle2 size={18} />, desc: "Approved paid leave" },
          { label: "Remaining Balance", val: remainingPaid, icon: <Calendar size={18} />, desc: "Paid days available" },
          { label: "Unpaid Days", val: unpaidUsed, icon: <AlertTriangle size={18} />, desc: "Exceeded allowance" },
        ].map((stat, i) => (
          <Motion.div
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
            </div>

            <div className="relative z-10 w-full space-y-1">
              <div className="text-2xl sm:text-[26px] font-extrabold text-text tabular-nums tracking-tight leading-none">
                {stat.val}
              </div>
              <div className="text-[13px] font-semibold text-text-secondary truncate" title={stat.label}>
                {stat.label}
              </div>
            </div>

            <div className="relative z-10 text-xs font-semibold text-primary/80 pt-0.5">
              {stat.desc}
            </div>
          </Motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-lg sm:p-6 lg:sticky lg:top-6">
            <div className="mb-4 flex items-center gap-2.5">
              <div className="p-2 bg-primary/10 rounded-xl text-primary">
                <Plus size={18} />
              </div>
              <h3 className="text-lg font-black text-primary tracking-tight">Apply for Leave</h3>
            </div>

            <div className="space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="block px-1 text-[10px] font-black uppercase tracking-widest text-secondary">Start Date</label>
                  <DatePicker
                    value={form.fromDate}
                    onChange={(val) => setForm(f => ({ ...f, fromDate: val, toDate: f.halfDay ? val : f.toDate }))}
                    placeholder="DD/MM/YYYY"
                    inputClassName="rounded-xl border-gray-200 bg-gray-50/50 px-3 py-2 text-sm font-semibold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block px-1 text-[10px] font-black uppercase tracking-widest text-secondary">End Date</label>
                  <DatePicker
                    value={form.halfDay ? form.fromDate : form.toDate}
                    onChange={(val) => setForm(f => ({ ...f, toDate: val }))}
                    placeholder="DD/MM/YYYY"
                    disabled={form.halfDay}
                    inputClassName="rounded-xl border-gray-200 bg-gray-50/50 px-3 py-2 text-sm font-semibold"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-xl border border-gray-200 bg-gray-50/50 px-3.5 py-2">
                <input
                  type="checkbox"
                  id="halfDay"
                  checked={form.halfDay}
                  onChange={(e) => {
                    const isChecked = e.target.checked;
                    setForm(f => ({ ...f, halfDay: isChecked, toDate: isChecked ? f.fromDate : "" }));
                  }}
                  className="rounded text-primary focus:ring-primary w-4 h-4 border-slate-350 cursor-pointer"
                />
                <label htmlFor="halfDay" className="cursor-pointer select-none text-xs font-black uppercase tracking-tight text-secondary">
                  Apply for Half Day
                </label>
              </div>

              {form.halfDay && (
                <div className="flex justify-around gap-4 rounded-xl border border-gray-200 bg-gray-50/50 px-3.5 py-2">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-705 cursor-pointer select-none">
                    <input
                      type="radio"
                      name="halfDayType"
                      value="first_half"
                      checked={form.halfDayType === "first_half"}
                      onChange={(e) => setForm(f => ({ ...f, halfDayType: e.target.value }))}
                      className="text-primary focus:ring-primary cursor-pointer w-4 h-4"
                    />
                    First Half
                  </label>
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-705 cursor-pointer select-none">
                    <input
                      type="radio"
                      name="halfDayType"
                      value="second_half"
                      checked={form.halfDayType === "second_half"}
                      onChange={(e) => setForm(f => ({ ...f, halfDayType: e.target.value }))}
                      className="text-primary focus:ring-primary cursor-pointer w-4 h-4"
                    />
                    Second Half
                  </label>
                </div>
              )}

              <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-gray-50/50 px-3.5 py-2">
                <div className="flex items-center gap-2 text-secondary font-bold text-xs uppercase tracking-tight">
                  <Info size={14} /> Total Duration
                </div>
                <div className="text-base font-black text-primary">
                  {form.halfDay ? "0.5" : (calcTotalDays(convertDMYToYMD(form.fromDate), convertDMYToYMD(form.toDate)) || "0")} <span className="text-[10px] uppercase font-black opacity-40">Days</span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block px-1 text-[10px] font-black uppercase tracking-widest text-secondary">Purpose of Leave</label>
                <textarea
                  rows={3}
                  value={form.reason}
                  onChange={(e) => setForm(f => ({ ...f, reason: e.target.value }))}
                  className="min-h-[72px] w-full resize-none rounded-xl border border-gray-200 bg-gray-50/50 px-3.5 py-2.5 text-sm font-bold text-primary outline-none transition-all focus:ring-4 focus:ring-primary/10"
                  placeholder="Tell us why you need this time..."
                />
              </div>

              <div className="flex gap-3 pt-1">
                <button
                  onClick={apply}
                  className="flex-1 rounded-xl bg-primary px-4 py-2.5 text-xs font-black text-white shadow-lg shadow-primary/20 transition-all hover:bg-primary/90 active:scale-95"
                >
                  SUBMIT APPLICATION
                </button>
                <button
                  onClick={() => setForm({ fromDate: "", toDate: "", reason: "" })}
                  className="rounded-xl border border-gray-200 bg-gray-50 px-5 py-2.5 text-xs font-black text-secondary transition-all hover:bg-gray-100"
                >
                  RESET
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="flex h-full w-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-lg">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 sm:px-6">
              <div className="flex items-center gap-2.5">
                <div className="rounded-xl bg-secondary/10 p-2 text-secondary">
                  <History size={18} />
                </div>
                <h3 className="text-lg font-black tracking-tight text-primary">My Leave History</h3>
              </div>
              <span className="text-[10px] font-black text-secondary uppercase tracking-widest">{leaves.length} Applications</span>
            </div>

            <div className="flex flex-1 flex-col overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50/50">
                  <tr>
                    <th className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-secondary">Duration</th>
                    <th className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-secondary">Type / Reason</th>
                    <th className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-secondary">Status</th>
                    <th className="px-4 py-3 text-right text-[10px] font-black uppercase tracking-widest text-secondary">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    <tr><td colSpan="4" className="p-10 text-center text-secondary font-bold">Loading leave applications...</td></tr>
                  ) : leaves.length === 0 ? (
                    <tr><td colSpan="4" className="p-10 text-center text-secondary font-bold italic opacity-40">No leave applications found</td></tr>
                  ) : (
                    leaves.map((l) => (
                      <tr key={l._id} className="hover:bg-gray-50 transition-colors group">
                        <td className="p-5">
                          <div className="text-xs font-black text-primary">{formatDateDMY(l.fromDate)}</div>
                          <div className="text-[9px] font-bold text-secondary flex items-center gap-1 mt-1 opacity-60">
                            <ArrowRight size={10} /> {formatDateDMY(l.toDate)}
                          </div>
                        </td>
                        <td className="p-5">
                          <div className="text-[10px] font-black text-primary truncate max-w-[150px] uppercase tracking-tighter">{l.reason || "Casual Leave"}</div>
                          <div className="text-[9px] font-bold text-secondary mt-1 flex items-center flex-wrap gap-2">
                            <span>{l.totalDays || 0} Days Requested</span>
                            {l.halfDay && (
                              <span className="text-[8px] font-black bg-blue-50 text-blue-600 border border-blue-150 px-1.5 py-0.5 rounded uppercase leading-none">
                                {l.halfDayType === "first_half" ? "First Half" : "Second Half"}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-5">
                          <span className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-tighter ${l.status === "Approved" ? "bg-green-50 text-green-600 border border-green-200" :
                              l.status === "Pending" ? "bg-amber-50 text-amber-600 border border-amber-200" : "bg-red-50 text-red-500 border border-red-200"
                            }`}>
                            {l.status}
                          </span>
                        </td>
                        <td className="p-5 text-right">
                          {l.status === "Pending" ? (
                            <button
                              onClick={() => openEdit(l)}
                              className="p-2 text-primary hover:bg-primary/5 rounded-xl transition-all active:scale-95"
                            >
                              <FileText size={16} />
                            </button>
                          ) : <span className="text-[9px] font-bold text-secondary/30 italic">Locked</span>}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
      </>
      ) : (
        <section className="space-y-6">
          <div className="rounded-3xl border border-gray-200 bg-white p-5 shadow-sm md:p-7">
            <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h3 className="text-2xl font-black tracking-tight text-primary">Employee Leave Requests</h3>
                <p className="mt-1 text-sm font-medium text-secondary">Review leave requests from your team.</p>
              </div>
              <span className="text-xs font-black uppercase tracking-widest text-secondary">
                {filteredTeamLeaves.length} leave records
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <label className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary/50" />
                <input
                  type="search"
                  value={teamLeaveSearch}
                  onChange={(event) => setTeamLeaveSearch(event.target.value)}
                  placeholder="Search employee or leave"
                  aria-label="Search employee leave requests"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-9 pr-3 text-sm font-semibold text-primary outline-none focus:border-primary"
                />
              </label>
              <AdminSelect
                value={teamLeavePeriod}
                onChange={(event) => setTeamLeavePeriod(event.target.value)}
                aria-label="Filter employee leave records by period"
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-sm font-semibold text-primary outline-none focus:border-primary"
              >
                <option value="current">Currently on leave</option>
                <option value="upcoming">Upcoming approved leave</option>
                <option value="approved">All approved leaves</option>
                <option value="all">All leave requests</option>
              </AdminSelect>
              <AdminSelect
                value={teamLeaveDepartment}
                onChange={(event) => setTeamLeaveDepartment(event.target.value)}
                aria-label="Filter employee leave records by department"
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-sm font-semibold text-primary outline-none focus:border-primary"
              >
                <option value="All">All departments</option>
                {teamLeaveDepartments.map((department) => (
                  <option key={department} value={department}>{department}</option>
                ))}
              </AdminSelect>
              <AdminSelect
                value={teamLeaveType}
                onChange={(event) => setTeamLeaveType(event.target.value)}
                aria-label="Filter employee leave records by leave type"
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-sm font-semibold text-primary outline-none focus:border-primary"
              >
                <option value="All">All leave types</option>
                {teamLeaveTypes.map((leaveType) => (
                  <option key={leaveType} value={leaveType}>{leaveType}</option>
                ))}
              </AdminSelect>
              <AdminSelect
                value={teamLeaveStatus}
                onChange={(event) => {
                  setTeamLeaveStatus(event.target.value);
                  if (event.target.value !== "All") setTeamLeavePeriod("all");
                }}
                aria-label="Filter employee leave requests by status"
                className="mt-[1.375rem] w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-sm font-semibold text-primary outline-none focus:border-primary"
              >
                <option value="All">All statuses</option>
                {["Pending", "Approved", "Rejected", "Cancelled"].map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </AdminSelect>
              <label className="space-y-1">
                <span className="block text-[10px] font-black uppercase tracking-widest text-secondary">From date</span>
                <input
                  type="date"
                  value={teamLeaveDateFrom}
                  onChange={(event) => setTeamLeaveDateFrom(event.target.value)}
                  aria-label="Filter leave records from date"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm font-semibold text-primary outline-none focus:border-primary"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-[10px] font-black uppercase tracking-widest text-secondary">To date</span>
                <input
                  type="date"
                  value={teamLeaveDateTo}
                  onChange={(event) => setTeamLeaveDateTo(event.target.value)}
                  aria-label="Filter leave records through date"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm font-semibold text-primary outline-none focus:border-primary"
                />
              </label>
            </div>
            {teamLeavePeriod !== "all" && (
              <div className="mt-3 flex justify-end">
                <button type="button" onClick={() => { setTeamLeavePeriod("all"); clearCurrentDashboardFilter(); }} className="text-xs font-bold text-primary hover:underline">
                  Clear filter
                </button>
              </div>
            )}
          </div>

          {teamLeavesError && (
            <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3 text-sm font-semibold text-red-600">
              {teamLeavesError}
            </div>
          )}

          <div className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm">
            {teamLeavesLoading ? (
              <div className="p-12 text-center text-sm font-semibold text-secondary">Loading team leave requests...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1280px] text-left">
                  <thead className="bg-gray-50">
                    <tr>
                      {["Employee", "Employee ID", "Department", "Designation", "Leave Type", "Start Date", "End Date", "Total Days", "Leave Reason", "Status"].map((heading) => (
                        <th key={heading} className="px-4 py-4 text-[10px] font-black uppercase tracking-widest text-secondary">{heading}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredTeamLeaves.length === 0 ? (
                      <tr>
                        <td colSpan="10" className="px-4 py-12 text-center text-sm font-semibold text-secondary">
                          {teamLeaves.length === 0
                            ? "No employee leave requests found."
                            : teamLeavePeriod === "current"
                              ? "No employees are currently on approved leave."
                              : teamLeavePeriod === "upcoming"
                                ? "No upcoming approved leaves found."
                                : "No leave records match these filters."}
                        </td>
                      </tr>
                    ) : filteredTeamLeaves.map((leave) => (
                      <tr key={leave._id} className="align-top transition-colors hover:bg-gray-50/70">
                        <td className="px-4 py-4">
                          <div className="font-black text-primary">{leave.user?.name || "Employee"}</div>
                        </td>
                        <td className="px-4 py-4 text-sm font-semibold text-secondary">{leave.user?.employeeId || "—"}</td>
                        <td className="px-4 py-4 text-sm font-semibold text-secondary">{leave.user?.department || "—"}</td>
                        <td className="px-4 py-4 text-sm font-semibold text-secondary">{leave.user?.position || "—"}</td>
                        <td className="px-4 py-4 text-sm font-bold text-primary">{leave.leaveType || "Other"}</td>
                        <td className="px-4 py-4 text-sm font-semibold text-secondary">{formatDateDMY(leave.fromDate)}</td>
                        <td className="px-4 py-4 text-sm font-semibold text-secondary">{formatDateDMY(leave.toDate)}</td>
                        <td className="px-4 py-4 text-sm font-bold text-primary">
                          {leave.totalDays ?? (leave.halfDay ? 0.5 : calcTotalDays(String(leave.fromDate || "").slice(0, 10), String(leave.toDate || "").slice(0, 10)))} days
                        </td>
                        <td className="max-w-xs px-4 py-4 text-sm font-medium text-secondary">{leave.reason || "—"}</td>
                        <td className="px-4 py-4">
                          <span className={`rounded-lg border px-3 py-1 text-[9px] font-black uppercase tracking-tighter ${
                            leave.status === "Approved" ? "border-green-200 bg-green-50 text-green-600" :
                            leave.status === "Pending" ? "border-amber-200 bg-amber-50 text-amber-600" :
                            leave.status === "Cancelled" ? "border-gray-200 bg-gray-50 text-gray-500" :
                            "border-red-200 bg-red-50 text-red-500"
                          }`}>{leave.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}

      <AnimatePresence>
        {editing && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <Motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setEditing(null)}
              className="absolute inset-0 bg-primary/20 backdrop-blur-sm"
            />
            <Motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-white w-full max-w-lg p-8 rounded-[2.5rem] shadow-2xl border border-gray-200 overflow-hidden"
            >
              <h3 className="text-2xl font-black text-primary tracking-tight mb-8">Refine Application</h3>
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-secondary uppercase tracking-widest px-1">Start Date</label>
                    <DatePicker value={editForm.fromDate} onChange={(val) => setEditForm(f => ({ ...f, fromDate: val, toDate: f.halfDay ? val : f.toDate }))} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-secondary uppercase tracking-widest px-1">End Date</label>
                    <DatePicker value={editForm.halfDay ? editForm.fromDate : editForm.toDate} onChange={(val) => setEditForm(f => ({ ...f, toDate: val }))} disabled={editForm.halfDay} />
                  </div>
                </div>
                
                <div className="flex items-center gap-3 bg-gray-50/50 p-4 rounded-2xl border border-gray-200">
                  <input
                    type="checkbox"
                    id="editHalfDay"
                    checked={editForm.halfDay}
                    onChange={(e) => {
                      const isChecked = e.target.checked;
                      setEditForm(f => ({ ...f, halfDay: isChecked, toDate: isChecked ? f.fromDate : "" }));
                    }}
                    className="rounded text-primary focus:ring-primary w-4 h-4 border-slate-350 cursor-pointer"
                  />
                  <label htmlFor="editHalfDay" className="text-xs font-black text-secondary uppercase tracking-tight cursor-pointer selection:bg-transparent">
                    Apply for Half Day
                  </label>
                </div>

                {editForm.halfDay && (
                  <div className="flex gap-4 p-4 bg-gray-50/50 rounded-2xl border border-gray-200 justify-around">
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-705 cursor-pointer select-none">
                      <input
                        type="radio"
                        name="editHalfDayType"
                        value="first_half"
                        checked={editForm.halfDayType === "first_half"}
                        onChange={(e) => setEditForm(f => ({ ...f, halfDayType: e.target.value }))}
                        className="text-primary focus:ring-primary cursor-pointer w-4 h-4"
                      />
                      First Half
                    </label>
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-705 cursor-pointer select-none">
                      <input
                        type="radio"
                        name="editHalfDayType"
                        value="second_half"
                        checked={editForm.halfDayType === "second_half"}
                        onChange={(e) => setEditForm(f => ({ ...f, halfDayType: e.target.value }))}
                        className="text-primary focus:ring-primary cursor-pointer w-4 h-4"
                      />
                      Second Half
                    </label>
                  </div>
                )}

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-secondary uppercase tracking-widest px-1">Reason</label>
                  <textarea
                    value={editForm.reason}
                    onChange={(e) => setEditForm(f => ({ ...f, reason: e.target.value }))}
                    className="w-full bg-gray-50/50 border border-gray-200 text-primary font-bold text-sm p-4 rounded-2xl outline-none focus:ring-4 focus:ring-primary/10 transition-all min-h-[100px]"
                  />
                </div>
                <div className="flex gap-4 pt-4">
                  <button onClick={saveEdit} disabled={savingEdit} className="flex-1 py-4 bg-primary text-white font-black rounded-2xl shadow-xl shadow-primary/20 active:scale-95 disabled:opacity-50">
                    {savingEdit ? "SAVING..." : "UPDATE APPLICATION"}
                  </button>
                  <button onClick={() => setEditing(null)} className="px-6 bg-gray-50 text-secondary font-black rounded-2xl border border-gray-200 hover:bg-gray-50 transition-all">CANCEL</button>
                </div>
              </div>
            </Motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {modal.show && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <Motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-primary/40 backdrop-blur-md" />
            <Motion.div
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="relative bg-white w-full max-w-sm p-10 rounded-[3rem] shadow-2xl text-center border border-gray-200"
            >
              <div className={`w-20 h-20 mx-auto rounded-3xl flex items-center justify-center mb-6 shadow-lg ${modal.type === 'success' ? 'bg-green-50 text-green-600' :
                  modal.type === 'error' ? 'bg-red-50 text-red-500' : 'bg-primary/5 text-primary'
                }`}>
                {modal.type === 'success' ? <CheckCircle2 size={40} /> : modal.type === 'error' ? <XCircle size={40} /> : <Info size={40} />}
              </div>
              <h4 className="text-xl font-black text-primary tracking-tight mb-2 uppercase">
                {modal.type === 'success' ? 'All Set!' : modal.type === 'error' ? 'Notice' : 'Allocation Note'}
              </h4>
              <p className="text-secondary font-bold text-sm leading-relaxed mb-8 opacity-70 whitespace-pre-line">{modal.message}</p>
              <div className="flex gap-3">
                {modal.onConfirm && (
                  <button onClick={() => { setModal(m => ({ ...m, show: false })); modal.onConfirm(); }} className="flex-1 py-4 bg-primary text-white font-black rounded-2xl shadow-xl shadow-primary/20 active:scale-95">PROCEED</button>
                )}
                <button onClick={() => setModal({ show: false, type: "", message: "", onConfirm: null })} className={`${modal.onConfirm ? 'px-6 bg-gray-50 text-secondary' : 'w-full bg-primary text-white shadow-primary/20'} py-4 font-black rounded-2xl border border-gray-200 active:scale-95`}>
                  {modal.onConfirm ? 'CANCEL' : 'ACKNOWLEDGE'}
                </button>
              </div>
            </Motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default LeaderLeaves;
