const FILTER_KEYS = ["department", "position", "role", "status", "leaveStatus", "taskStatus", "projectStatus", "attendanceStatus", "search", "date", "period", "verificationUserId", "verificationDocumentType"];

export const readDashboardNavigation = (storageKey, tabs) => {
  const params = new URLSearchParams(window.location.search);
  const tab = params.get("tab");
  const validTab = tabs.some((item) => (typeof item === "string" ? item : item.id) === tab) ? tab : null;
  const filter = {};

  FILTER_KEYS.forEach((key) => {
    const value = params.get(key);
    if (value) filter[key] = value;
  });

  if (validTab) return { tab: validTab, filter };

  try {
    const savedTab = window.sessionStorage.getItem(storageKey);
    if (tabs.some((item) => (typeof item === "string" ? item : item.id) === savedTab)) {
      return { tab: savedTab, filter };
    }
  } catch {
    // Session storage may be unavailable.
  }

  return { tab: "Dashboard", filter };
};

export const writeDashboardNavigation = (tab, filter = {}, { replace = false } = {}) => {
  const url = new URL(window.location.href);
  url.searchParams.set("tab", tab);
  FILTER_KEYS.forEach((key) => url.searchParams.delete(key));
  Object.entries(filter).forEach(([key, value]) => {
    if (value && value !== "All" && value !== "all") url.searchParams.set(key, value);
  });
  window.history[replace ? "replaceState" : "pushState"]({}, "", `${url.pathname}${url.search}${url.hash}`);
};

export const clearDashboardFilter = (tab) => writeDashboardNavigation(tab, {});

export const clearCurrentDashboardFilter = () => {
  const url = new URL(window.location.href);
  FILTER_KEYS.forEach((key) => url.searchParams.delete(key));
  window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
};
