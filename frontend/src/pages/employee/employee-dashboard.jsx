import React, { useCallback, useEffect, useState } from "react";
import { addMonths, format, startOfMonth, endOfMonth } from "date-fns";
import {
  Briefcase,
  Calendar,
  CalendarCheck,
  CheckSquare,
  ClipboardCheck,
  Clock,
  FileText,
  FolderKanban,
  Home,
  Layers,
  UserRound,
} from "lucide-react";
import AdminSidebar from "../admin/AdminSidebar";
import Attendance from "./Attendance";
import Leaves from "./Leaves";
import Teams from "./Teams";
import Tasks from "./Tasks";
import Projects from "./Projects";
import Profile from "./Profile";
import AdminWorkLogsPage from "../admin/AdminWorkLogsPage";
import DashboardNavbar from "../../components/DashboardNavbar";
import DashboardSkeleton from "../../components/DashboardSkeleton";
import DashboardHeroBanner from "../../components/dashboard/DashboardHeroBanner";
import DashboardKpiGrid from "../../components/dashboard/DashboardKpiGrid";
import SummaryDonutCard from "../../components/dashboard/SummaryDonutCard";
import { AdminModuleScope } from "../../components/AdminSelect";
import { getNotificationTab } from "../../utils/notificationNavigation";
import { saveActiveDashboardTab } from "../../utils/activeDashboardTab";
import { readDashboardNavigation, writeDashboardNavigation } from "../../utils/dashboardNavigation";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000/api";

const fetchJson = async (path, opts = {}) => {
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");
  const headers = { ...(opts.headers || {}) };
  if (token && !headers.Authorization && !headers.authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    ...opts,
    headers,
  });
  if (!res.ok) {
    let responseBody = await res.text();
    try {
      responseBody = JSON.parse(responseBody);
    } catch {
      // Retain the response text when the server does not return JSON.
    }
    throw new Error(responseBody?.message || res.statusText || "API error");
  }

  const responseBody = await res.text();
  return responseBody ? JSON.parse(responseBody) : null;
};

const apiGet = (path) => fetchJson(path);

const TABS = [
  { id: "Dashboard", label: "Dashboard", icon: Home },
  { id: "Attendance", label: "Attendance", icon: CalendarCheck },
  { id: "My Tasks", label: "My Tasks", icon: CheckSquare },
  { id: "My Projects", label: "My Projects", icon: FolderKanban },
  { id: "My Teams", label: "My Teams", icon: Layers },
  { id: "Work Activity Logs", label: "Work Activity Logs", icon: Clock },
  { id: "Apply Leave", label: "Apply Leave", icon: FileText },
  { id: "Profile", label: "Profile", icon: UserRound },
];

const statusColor = (status) => {
  if (status === "Completed" || status === "Approved") return "#12637E";
  if (status === "In Progress" || status === "Pending") return "#1A9DC2";
  return "#94A3B8";
};

const getStatusBadgeClasses = (status) => {
  const base = "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold";
  if (status === "Completed" || status === "Approved") return `${base} bg-[#E6F4F7] text-[#12637E]`;
  if (status === "In Progress" || status === "Pending") return `${base} bg-[#E6F4F7] text-[#1A9DC2]`;
  return `${base} bg-[#E6F4F7] text-[#94A3B8]`;
};

const EmployeeDashboard = () => {
  const [initialNavigation] = useState(() => readDashboardNavigation("hrms-active-employee-tab", TABS));
  const [active, setActive] = useState(initialNavigation.tab);
  const [dashboardFilter, setDashboardFilter] = useState(initialNavigation.filter);
  const [pageLoading, setPageLoading] = useState(true);
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      return localStorage.getItem("sidebar-collapsed") === "true";
    } catch {
      return false;
    }
  });
  const [summary, setSummary] = useState(null);
  const [leaves, setLeaves] = useState([]);
  const [leaveAllowance, setLeaveAllowance] = useState(null);
  const [approvedLeaveDays, setApprovedLeaveDays] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [holidays, setHolidays] = useState([]);
  const [loaded, setLoaded] = useState({});
  const [loadErrors, setLoadErrors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(() => new Date());

  useEffect(() => {
    saveActiveDashboardTab("hrms-active-employee-tab", active);
  }, [active]);

  useEffect(() => {
    const handlePopState = () => {
      const navigation = readDashboardNavigation("hrms-active-employee-tab", TABS);
      setActive(navigation.tab);
      setDashboardFilter(navigation.filter);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const navigateTo = (tab, filter = {}) => {
    setActive(tab);
    setDashboardFilter(filter);
    writeDashboardNavigation(tab, filter);
  };

  useEffect(() => {
    const timer = setTimeout(() => setPageLoading(false), 400);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const intervalId = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(intervalId);
  }, []);

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    setLoadErrors([]);

    const now = new Date();
    const start = format(startOfMonth(now), "yyyy-MM-dd");
    const end = format(endOfMonth(now), "yyyy-MM-dd");
    const holidaysStart = format(now, "yyyy-MM-dd");
    const holidaysEnd = format(addMonths(now, 3), "yyyy-MM-dd");
    const requests = [
      { key: "summary", label: "dashboard summary", promise: apiGet("/employee/dashboard") },
      { key: "leaves", label: "leave applications", promise: apiGet("/employee/leave/my") },
      { key: "tasks", label: "assigned tasks", promise: apiGet("/employee/tasks") },
      { key: "projects", label: "assigned projects", promise: apiGet("/employee/projects") },
      { key: "attendance", label: "attendance records", promise: apiGet(`/employee/attendance?start=${start}&end=${end}`) },
      { key: "holidays", label: "upcoming holidays", promise: apiGet(`/employee/holidays?start=${holidaysStart}&end=${holidaysEnd}`) },
    ];

    try {
      const results = await Promise.allSettled(requests.map(({ promise }) => promise));
      const errors = [];
      results.forEach((result, index) => {
        const { key, label } = requests[index];
        if (result.status === "rejected") {
          console.error(`Failed to load employee ${label}:`, result.reason);
          errors.push(label);
          setLoaded((current) => ({ ...current, [key]: false }));
          return;
        }

        const data = result.value;
        setLoaded((current) => ({ ...current, [key]: true }));
        if (key === "summary") setSummary(data);
        if (key === "leaves") {
          setLeaves(Array.isArray(data?.leaves) ? data.leaves : Array.isArray(data) ? data : []);
          setLeaveAllowance(Number.isFinite(data?.leaveAllowance) ? data.leaveAllowance : null);
          setApprovedLeaveDays(Number.isFinite(data?.approvedUsedDays) ? data.approvedUsedDays : null);
        }
        if (key === "tasks") setTasks(Array.isArray(data) ? data : []);
        if (key === "projects") setProjects(Array.isArray(data) ? data : []);
        if (key === "attendance") setAttendance(data && typeof data === "object" ? data : {});
        if (key === "holidays") setHolidays(Array.isArray(data) ? data : []);
      });
      setLoadErrors(errors);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (active === "Dashboard") fetchAllData();
  }, [active, fetchAllData]);

  if (pageLoading) return <DashboardSkeleton role="employee" />;

  const attendanceRecords = Object.values(attendance);
  const presentDays = attendanceRecords.filter((record) => record?.checkIn).length;
  const pendingLeaves = leaves.filter((leave) => leave.status === "Pending").length;
  const completedTasks = tasks.filter((task) => task.status === "Completed").length;
  const upcomingHolidays = holidays.filter((holiday) => holiday.type !== "WEEKEND").slice(0, 5);
  const leaveBalance = leaveAllowance !== null && approvedLeaveDays !== null
    ? Math.max(0, leaveAllowance - approvedLeaveDays)
    : "--";
  const taskStatusData = [
    { name: "Pending", value: tasks.filter((task) => task.status === "Pending").length, color: statusColor("Pending") },
    { name: "In Progress", value: tasks.filter((task) => task.status === "In Progress").length, color: statusColor("In Progress") },
    { name: "Completed", value: completedTasks, color: statusColor("Completed") },
  ];

  const summaryCards = [
    {
      label: "Present Days This Month",
      val: loaded.attendance ? presentDays : "--",
      icon: <CalendarCheck size={18} />,
      targetTab: "Attendance",
      filter: { attendanceStatus: "Present" },
    },
    {
      label: "Remaining Leave Balance",
      val: loaded.leaves ? leaveBalance : "--",
      icon: <FileText size={18} />,
      targetTab: "Apply Leave",
      filter: { leaveStatus: "All" },
    },
    {
      label: "Pending Leave Applications",
      val: loaded.leaves ? pendingLeaves : "--",
      icon: <Clock size={18} />,
      targetTab: "Apply Leave",
      filter: { leaveStatus: "Pending" },
    },
    {
      label: "Completed Tasks",
      val: loaded.tasks ? completedTasks : "--",
      icon: <CheckSquare size={18} />,
      targetTab: "My Tasks",
      filter: { taskStatus: "Completed" },
    },
    {
      label: "Assigned Projects",
      val: loaded.projects ? projects.length : "--",
      icon: <Briefcase size={18} />,
      targetTab: "My Projects",
    },
  ];

  const toggleCollapse = () => {
    const next = !isCollapsed;
    setIsCollapsed(next);
    try {
      localStorage.setItem("sidebar-collapsed", next.toString());
    } catch (error) {
      console.error("Failed to save sidebar state:", error);
    }
  };

  return (
    <div className="flex admin-shell-bg text-text min-h-screen overflow-x-hidden">
      <AdminSidebar
        tabs={TABS}
        active={active}
        onChange={(tab) => navigateTo(tab)}
        isCollapsed={isCollapsed}
        onToggleCollapse={toggleCollapse}
      />

      <main className={`flex-1 min-w-0 overflow-y-auto w-full transition-all duration-300 ${isCollapsed ? "md:ml-20" : "md:ml-56"}`}>
        <DashboardNavbar
          compact
          hideBottomBorder
          onProfileClick={() => navigateTo("Profile")}
          onNotificationClick={(notification) => {
            const tab = getNotificationTab(notification, "employee");
            if (tab) navigateTo(tab);
          }}
        />
        <div className="px-4 sm:px-6 lg:px-7 pt-2 sm:pt-3 pb-5 w-full">
          {active === "Dashboard" && (
            <section className={`flex flex-col h-full animate-fadeIn transition-all duration-300 ${isCollapsed ? "max-w-none w-full" : "max-w-[1380px] mx-auto"} space-y-4 sm:space-y-5`}>
              <DashboardHeroBanner
                userName={summary?.employeeName || localStorage.getItem("name") || ""}
                roleLabel="Employee"
                currentTime={currentTime}
                attendanceRole="employee"
              />

              {loadErrors.length > 0 && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                  Some personal dashboard data could not be loaded: {loadErrors.join(", ")}.
                </div>
              )}

              <DashboardKpiGrid cards={summaryCards} onNavigate={navigateTo} />

              <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
                <SummaryDonutCard
                  title="My Task Summary"
                  icon={<CheckSquare size={15} />}
                  actionLabel="View All"
                  onAction={() => navigateTo("My Tasks", { taskStatus: "All" })}
                  slices={taskStatusData}
                  totalCount={loaded.tasks ? tasks.length : 0}
                  centerLabel="Assigned Tasks"
                  onSliceClick={(item) => navigateTo("My Tasks", { taskStatus: item.name })}
                />

                <section className="lg:col-span-7 min-w-0 bg-surface border border-border rounded-2xl p-5 shadow-sm flex flex-col">
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-2xl admin-teal-badge flex items-center justify-center shrink-0">
                        <Calendar size={18} />
                      </div>
                      <h3 className="text-[15px] font-extrabold text-text tracking-tight">My Recent Leave Applications</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateTo("Apply Leave", { leaveStatus: "All" })}
                      className="text-xs font-bold text-primary hover:underline"
                    >
                      View All
                    </button>
                  </div>
                  {loading || !loaded.leaves || leaves.length === 0 ? (
                    <div className="flex min-h-[260px] flex-1 items-center justify-center text-center text-sm text-text-secondary">
                      {loading ? "Loading leave applications..." : !loaded.leaves ? "Leave applications are unavailable." : "No leave applications yet."}
                    </div>
                  ) : (
                    <div className="flex-1 overflow-x-auto">
                      <table className="w-full table-fixed border-collapse text-left">
                        <thead>
                          <tr className="border-b border-border bg-background/70">
                            <th className="w-[17%] px-4 py-3.5 text-left align-middle text-[11px] font-bold text-text-secondary uppercase tracking-wider">
                              From Date
                            </th>
                            <th className="w-[17%] px-4 py-3.5 text-left align-middle text-[11px] font-bold text-text-secondary uppercase tracking-wider">
                              To Date
                            </th>
                            <th className="w-[13%] px-4 py-3.5 text-left align-middle text-[11px] font-bold text-text-secondary uppercase tracking-wider">
                              Duration
                            </th>
                            <th className="w-[28%] px-4 py-3.5 text-left align-middle text-[11px] font-bold text-text-secondary uppercase tracking-wider">
                              Leave Type
                            </th>
                            <th className="w-[25%] px-4 py-3.5 text-left align-middle text-[11px] font-bold text-text-secondary uppercase tracking-wider">
                              Status
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {leaves.slice(0, 5).map((leave) => (
                            <tr key={leave._id} className="hover:bg-background/50 transition-colors">
                              <td className="w-[17%] px-4 py-3.5 text-left align-middle text-[13px] text-text">
                                {leave.fromDate ? new Date(leave.fromDate).toLocaleDateString("en-GB") : "—"}
                              </td>
                              <td className="w-[17%] px-4 py-3.5 text-left align-middle text-[13px] text-text">
                                {leave.toDate ? new Date(leave.toDate).toLocaleDateString("en-GB") : "—"}
                              </td>
                              <td className="w-[13%] px-4 py-3.5 text-left align-middle text-[13px] text-text">
                                {Number.isFinite(leave.totalDays) ? leave.totalDays : "—"}
                              </td>
                              <td className="w-[28%] px-4 py-3.5 text-left align-middle text-[13px] text-text">
                                {leave.leaveType || "Other"}
                              </td>
                              <td className="w-[25%] px-4 py-3.5 text-left align-middle">
                                <span className={getStatusBadgeClasses(leave.status || "Pending")}>
                                  {leave.status || "Unknown"}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </div>

              <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
                <section className="lg:col-span-7 min-w-0 bg-surface border border-border rounded-2xl p-5 shadow-sm flex min-h-[180px] flex-col">
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-2xl admin-teal-badge flex items-center justify-center shrink-0">
                        <ClipboardCheck size={18} />
                      </div>
                      <h3 className="text-[15px] font-extrabold text-text tracking-tight">My Recent Tasks</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateTo("My Tasks", { taskStatus: "All" })}
                      className="text-xs font-bold text-primary hover:underline"
                    >
                      View All
                    </button>
                  </div>
                  {loading || !loaded.tasks || tasks.length === 0 ? (
                    <div className="flex flex-1 items-center justify-center text-center text-sm text-text-secondary">
                      {loading ? "Loading tasks..." : !loaded.tasks ? "Tasks are unavailable." : "No tasks assigned."}
                    </div>
                  ) : (
                    <div className="overflow-x-auto w-full">
                      <table className="w-full table-fixed border-collapse text-left">
                        <thead>
                          <tr className="border-b border-border bg-background/70">
                            <th className="w-[50%] px-4 py-3.5 text-left align-middle text-[11px] font-bold text-text-secondary uppercase tracking-wider">
                              Task
                            </th>
                            <th className="w-[30%] px-4 py-3.5 text-left align-middle text-[11px] font-bold text-text-secondary uppercase tracking-wider">
                              Project
                            </th>
                            <th className="w-[20%] px-4 py-3.5 text-left align-middle text-[11px] font-bold text-text-secondary uppercase tracking-wider">
                              Status
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {tasks.slice(0, 5).map((task) => {
                            const taskTitle = task.description || task.title || "Task";
                            return (
                              <tr key={task._id} className="hover:bg-background/50 transition-colors">
                                <td className="w-[50%] px-4 py-3.5 text-left align-middle text-[13px] text-text">
                                  <div className="line-clamp-2" title={taskTitle}>
                                    {taskTitle}
                                  </div>
                                </td>
                                <td className="w-[30%] px-4 py-3.5 text-left align-middle text-[13px] text-text">
                                  <div className="line-clamp-2" title={task.project?.name || "—"}>
                                    {task.project?.name || "—"}
                                  </div>
                                </td>
                                <td className="w-[20%] px-4 py-3.5 text-left align-middle">
                                  <span className={getStatusBadgeClasses(task.status)}>
                                    {task.status || "Unknown"}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                          {tasks.length === 0 && (
                            <tr>
                              <td colSpan="3" className="px-4 py-3.5 text-center text-sm font-medium text-text-secondary">
                                No tasks assigned.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                <section className="lg:col-span-5 min-w-0 bg-surface border border-border rounded-2xl p-5 shadow-sm">
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-2xl admin-teal-badge flex items-center justify-center shrink-0">
                        <CalendarCheck size={18} />
                      </div>
                      <h3 className="text-[15px] font-extrabold text-text tracking-tight">Upcoming Holidays</h3>
                    </div>
                  </div>
                  {loading ? (
                    <p className="py-4 text-sm text-text-secondary">Loading holidays...</p>
                  ) : !loaded.holidays ? (
                    <p className="py-4 text-sm text-text-secondary">Upcoming holidays are unavailable.</p>
                  ) : upcomingHolidays.length === 0 ? (
                    <p className="py-4 text-sm text-text-secondary">No upcoming public holidays.</p>
                  ) : (
                    <div className="overflow-x-auto w-full">
                      <table className="w-full table-fixed border-collapse text-left">
                        <thead>
                          <tr className="border-b border-border bg-background/70">
                            <th className="w-[55%] px-4 py-3.5 text-left align-middle text-[11px] font-bold text-text-secondary uppercase tracking-wider">
                              Holiday Name
                            </th>
                            <th className="w-[25%] px-4 py-3.5 text-left align-middle text-[11px] font-bold text-text-secondary uppercase tracking-wider">
                              Date
                            </th>
                            <th className="w-[20%] px-4 py-3.5 text-left align-middle text-[11px] font-bold text-text-secondary uppercase tracking-wider">
                              Day
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {upcomingHolidays.map((holiday) => (
                            <tr key={`${holiday._id || holiday.date}-${holiday.description}`} className="hover:bg-background/50 transition-colors">
                              <td className="w-[55%] px-4 py-3.5 text-left align-middle text-[13px] font-semibold text-text">
                                {holiday.name || holiday.title || holiday.description || "Holiday"}
                              </td>
                              <td className="w-[25%] px-4 py-3.5 text-left align-middle text-[13px] text-text">
                                {new Date(holiday.date).toLocaleDateString("en-GB")}
                              </td>
                              <td className="w-[20%] px-4 py-3.5 text-left align-middle text-[13px] text-text-secondary">
                                {format(new Date(holiday.date), "EEE")}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </div>
            </section>
          )}

          {active !== "Dashboard" && (
            <AdminModuleScope>
              {active === "Attendance" && <Attendance initialStatus={dashboardFilter.attendanceStatus} />}
              {active === "Work Activity Logs" && <AdminWorkLogsPage hideSubtitle />}
              {active === "Apply Leave" && <Leaves initialStatus={dashboardFilter.leaveStatus} />}
              {active === "My Teams" && <Teams />}
              {active === "My Tasks" && <Tasks initialStatus={dashboardFilter.taskStatus} />}
              {active === "My Projects" && <Projects />}
              {active === "Profile" && <Profile />}
            </AdminModuleScope>
          )}
        </div>
      </main>
    </div>
  );
};

export default EmployeeDashboard;
