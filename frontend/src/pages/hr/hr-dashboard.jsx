import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { Users, Code2, Briefcase, FileText, ShieldCheck, Crown } from "lucide-react";
import AdminSidebar from "../admin/AdminSidebar";
import DashboardNavbar from "../../components/DashboardNavbar";
import DashboardHeroBanner from "../../components/dashboard/DashboardHeroBanner";
import DashboardKpiGrid from "../../components/dashboard/DashboardKpiGrid";
import { AdminModuleScope } from "../../components/AdminSelect";
import HRProfilePage from "./HRProfilePage";
import HRAttendancePage from "./HRAttendancePage";
import HRManageAttendancePage from "./HRManageAttendancePage";
import HRLeavePage from "./HRLeavePage";
import HRGenerateLetterPage from "./HRGenerateLetterPage";
import HRSalaryPage from "./HRSalaryPage";
import HRHiringPage from "./HRHiringPage";
import ProfileVerificationPage from "../admin/ProfileVerificationPage";
import AdminWorkLogsPage from "../admin/AdminWorkLogsPage";
import HRContactEmployeePage from "./HRContactEmployeePage";
import DashboardSkeleton from "../../components/DashboardSkeleton";
import { getNotificationTab } from "../../utils/notificationNavigation";
import { saveActiveDashboardTab } from "../../utils/activeDashboardTab";
import { readDashboardNavigation, writeDashboardNavigation } from "../../utils/dashboardNavigation";
import { getDashboardRoute } from "../../utils/roleRouting";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000/api";

const fetchJson = async (path, opts = {}) => {
  const token = (() => {
    try {
      return localStorage.getItem("token") || sessionStorage.getItem("token");
    } catch {
      return null;
    }
  })();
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
    let text = await res.text();
    try {
      text = JSON.parse(text);
    } catch {
      // Ignore JSON parse errors
    }
    throw new Error((text && text.message) || res.statusText || "API error");
  }
  const t = await res.text();
  return t ? JSON.parse(t) : null;
};

const TABS = [
  "Dashboard",
  "Attendance",
  "Employee Management",
  "Employee Attendance",
  "Work Activity Logs",
  "Salary Management",
  "Leave Management",
  "Generate Letter",
  "Hiring",
  "Profile Verification",
  "Profile",
];

const HRDashboard = () => {
  const [loggedInRole] = useState(() => {
    try {
      return localStorage.getItem("role") || "";
    } catch {
      return "";
    }
  });
  const [loggedInPosition] = useState(() => {
    try {
      return localStorage.getItem("position") || "";
    } catch {
      return "";
    }
  });
  const [initialNavigation] = useState(() => readDashboardNavigation("hrms-active-hr-tab", TABS));
  const [active, setActive] = useState(initialNavigation.tab);
  const [dashboardFilter, setDashboardFilter] = useState(initialNavigation.filter);
  useEffect(() => {
    saveActiveDashboardTab("hrms-active-hr-tab", active);
  }, [active]);

  useEffect(() => {
    const handlePopState = () => {
      const navigation = readDashboardNavigation("hrms-active-hr-tab", TABS);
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

  const [pageLoading, setPageLoading] = useState(true);
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      return localStorage.getItem("sidebar-collapsed") === "true";
    } catch {
      return false;
    }
  });
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [leaveSection, setLeaveSection] = useState("personal");
  const [currentTime, setCurrentTime] = useState(() => new Date());

  const toggleCollapse = () => {
    const next = !isCollapsed;
    setIsCollapsed(next);
    try {
      localStorage.setItem("sidebar-collapsed", next.toString());
    } catch (e) {
      console.error(e);
    }
  };

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const [data, leaders] = await Promise.all([
        fetchJson("/hr/dashboard"),
        fetchJson("/hr/leaders"),
      ]);
      setSummary({
        ...data,
        teamLeadsCount: (leaders || []).filter((user) => user.position === "Team Lead").length,
        techLeadsCount: (leaders || []).filter((user) => user.position === "Tech Lead").length,
      });
    } catch (err) {
      console.error("Failed to fetch HR dashboard:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => setPageLoading(false), 400);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const intervalId = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (active === "Dashboard") {
      fetchDashboard();
    }
  }, [active]);

  if (pageLoading) return <DashboardSkeleton role="hr" />;

  const summaryCards = [
    {
      label: "Total Employees",
      val: loading ? "--" : (summary?.employeesCount ?? 0),
      icon: <Users size={18} />,
      targetTab: "Employee Management",
      filter: {},
    },
    {
      label: "Technical Employees",
      val: loading ? "--" : (summary?.technicalEmployeesCount ?? 0),
      icon: <Code2 size={18} />,
      targetTab: "Employee Management",
      filter: { department: "Technical" },
    },
    {
      label: "Sales Employees",
      val: loading ? "--" : (summary?.salesEmployeesCount ?? 0),
      icon: <Briefcase size={18} />,
      targetTab: "Employee Management",
      filter: { department: "Sales" },
    },
    {
      label: "Team Leads",
      val: loading ? "--" : (summary?.teamLeadsCount ?? 0),
      icon: <Crown size={18} />,
      targetTab: "Employee Management",
      filter: { position: "Team Lead" },
    },
    {
      label: "Tech Leads",
      val: loading ? "--" : (summary?.techLeadsCount ?? 0),
      icon: <Code2 size={18} />,
      targetTab: "Employee Management",
      filter: { position: "Tech Lead" },
    },
    {
      label: "Pending Leave Requests",
      val: loading ? "--" : (summary?.pendingLeaveRequestsCount ?? 0),
      icon: <FileText size={18} />,
      onClick: () => {
        setLeaveSection("employees");
        navigateTo("Leave Management", { leaveStatus: "Pending" });
      },
    },
    {
      label: "Pending Profile Verification",
      val: loading ? "--" : (summary?.pendingProfileVerificationCount ?? 0),
      icon: <ShieldCheck size={18} />,
      targetTab: "Profile Verification",
      filter: { status: "pending" },
    },
  ];

  if (loggedInRole !== "hr") {
    const destination = getDashboardRoute({ role: loggedInRole, position: loggedInPosition });
    return <Navigate to={destination === "/" ? "/login" : destination} replace />;
  }

  return (
    <div className="flex admin-shell-bg text-text min-h-screen overflow-x-hidden">
      <AdminSidebar
        tabs={TABS}
        active={active}
        onChange={(tab) => {
          if (tab === "Leave Management") setLeaveSection("personal");
          navigateTo(tab);
        }}
        isCollapsed={isCollapsed}
        onToggleCollapse={toggleCollapse}
      />

      <main className={`flex-1 min-w-0 overflow-y-auto w-full transition-all duration-300 ${isCollapsed ? "md:ml-20" : "md:ml-56"}`}>
        <DashboardNavbar
          compact
          hideBottomBorder
          onProfileClick={() => navigateTo("Profile")}
          onNotificationClick={(notification) => {
            const tab = getNotificationTab(notification, "hr");
            if (tab) {
              if (tab === "Leave Management") {
                setLeaveSection(/your leave/i.test(notification?.message || "") ? "personal" : "employees");
              }
              const notificationFilter = tab === "Leave Management"
                ? { leaveStatus: /your leave/i.test(notification?.message || "") ? "All" : "Pending" }
                : notification?.relatedUser
                  ? {
                      verificationUserId: notification.relatedUser,
                      verificationDocumentType: notification.documentTypes?.[0],
                    }
                  : {};
              navigateTo(tab, notificationFilter);
            }
          }}
        />
        <div className="px-4 sm:px-6 lg:px-7 pt-2 sm:pt-3 pb-5 w-full">
          {active === "Dashboard" && (
            <section className={`flex flex-col h-full animate-fadeIn transition-all duration-300 ${isCollapsed ? "max-w-none w-full" : "max-w-[1380px] mx-auto"} space-y-4 sm:space-y-5`}>
              <DashboardHeroBanner
                userName={summary?.userName || localStorage.getItem("name")}
                roleLabel="HR"
                currentTime={currentTime}
                attendanceRole="hr"
              />

              <DashboardKpiGrid
                cards={summaryCards}
                onNavigate={navigateTo}
                columnsClassName="grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
              />

              <div className="bg-surface border border-border rounded-2xl p-8 sm:p-10 shadow-sm flex flex-col items-center justify-center text-center">
                <div className="max-w-2xl">
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-text tracking-tight mb-3">
                    HR Management Hub
                  </h3>
                  <p className="text-sm sm:text-base text-text-secondary font-medium mb-7 leading-relaxed">
                    Streamline your organizational workflow. Manage attendance, process leave requests, and monitor employee performance from a single unified interface.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setLeaveSection("employees");
                        navigateTo("Leave Management", { leaveStatus: "Pending" });
                      }}
                      className="inline-flex items-center justify-center rounded-xl bg-primary px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-secondary cursor-pointer"
                    >
                      Review Pending Leaves
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo("Hiring")}
                      className="inline-flex items-center justify-center rounded-xl border border-border bg-background px-6 py-3 text-sm font-bold text-primary transition hover:bg-elevated cursor-pointer"
                    >
                      Recruitment Pipeline
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}

          {active === "Employee Management" && <HRContactEmployeePage hideSubtitle initialFilters={dashboardFilter} />}
          {active !== "Dashboard" && active !== "Employee Management" && (
            <AdminModuleScope>
              {active === "Profile" && <HRProfilePage />}
              {active === "Attendance" && <HRAttendancePage />}
              {active === "Employee Attendance" && <HRManageAttendancePage hideSubtitle />}
              {active === "Leave Management" && <HRLeavePage initialSection={leaveSection} initialStatus={dashboardFilter.leaveStatus} />}
              {active === "Salary Management" && <HRSalaryPage hideSubtitle />}
              {active === "Work Activity Logs" && <AdminWorkLogsPage readOnly hideSubtitle />}
              {active === "Generate Letter" && <HRGenerateLetterPage hideSubtitle />}
              {active === "Hiring" && <HRHiringPage hideSubtitle />}
              {active === "Profile Verification" && (
                <ProfileVerificationPage
                  splitLeadershipRoles
                  initialStatus={dashboardFilter.status}
                  initialUserId={dashboardFilter.verificationUserId}
                  initialDocumentType={dashboardFilter.verificationDocumentType}
                />
              )}
            </AdminModuleScope>
          )}
        </div>
      </main>
    </div>
  );
};

export default HRDashboard;
