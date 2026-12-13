const PAGE_BY_ROLE = {
  attendance: {
    admin: "Attendance",
    manager: "Attendance",
    hr: "Employee Attendance",
    leader: "Attendance",
    employee: "Attendance",
  },
  leave: {
    admin: "Leaves",
    manager: "Leaves",
    hr: "Leave Management",
    leader: "Leaves",
    employee: "Apply Leave",
  },
  task: {
    admin: "Tasks",
    manager: "Tasks",
    leader: "Assign Task",
    employee: "My Tasks",
  },
  profile: {
    admin: "Profile Verification",
    manager: "Profile Verification",
    hr: "Profile Verification",
    leader: "Profile",
    employee: "Profile",
  },
  workActivity: {
    admin: "Work Activity Logs",
    manager: "Work Activity Logs",
    hr: "Work Activity Logs",
    leader: "Work Activity Logs",
    employee: "Work Activity Logs",
  },
  hiring: {
    admin: "Hiring & Vacancies",
    manager: "Hiring & Vacancies",
    hr: "Hiring",
    leader: "Hiring Requirements",
  },
  salary: {
    admin: "Salary",
    manager: "Salary",
    hr: "Salary Management",
  },
};

export const getNotificationTab = (notification, role) => {
  const message = (notification?.message || "").toLowerCase();
  const normalizedRole = (role || "").toLowerCase();
  let pageGroup;

  if (/\b(check(?:ed)?\s*(?:in|out)|attendance)\b/.test(message)) {
    pageGroup = "attendance";
  } else if (/\bleave\b/.test(message)) {
    pageGroup = "leave";
    if (normalizedRole === "hr" && /\byour leave\b/.test(message)) {
      return "Leave Management";
    }
  } else if (/\btask\b/.test(message)) {
    pageGroup = "task";
  } else if (/\b(document|profile|verification)\b/.test(message)) {
    pageGroup = "profile";
  } else if (/\bbreak\b/.test(message)) {
    pageGroup = "workActivity";
  } else if (/\b(hiring|vacancy|candidate)\b/.test(message)) {
    pageGroup = "hiring";
  } else if (/\bsalary\b/.test(message)) {
    pageGroup = "salary";
  }

  return pageGroup ? PAGE_BY_ROLE[pageGroup][normalizedRole] || null : null;
};
