const HR_ROLE_LABELS = {
  admin: "Admin",
  employee: "Employee",
  hr: "HR",
  manager: "Manager",
};

export const hrSystemRoleLabel = (user, fallback = "Team Member") => {
  const role = String(user?.role || "").toLowerCase();
  if (role === "team_lead") return "Team Lead";
  if (role === "tech_lead") return "Tech Lead";
  return HR_ROLE_LABELS[role] || (role ? role.charAt(0).toUpperCase() + role.slice(1) : fallback);
};
