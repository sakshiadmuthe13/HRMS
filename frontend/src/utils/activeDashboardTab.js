const getTabValue = (tab) => (typeof tab === "string" ? tab : tab?.id);

export const readActiveDashboardTab = (storageKey, tabs) => {
  try {
    const savedTab = window.sessionStorage.getItem(storageKey);
    return tabs.some((tab) => getTabValue(tab) === savedTab) ? savedTab : "Dashboard";
  } catch {
    return "Dashboard";
  }
};

export const saveActiveDashboardTab = (storageKey, activeTab) => {
  try {
    window.sessionStorage.setItem(storageKey, activeTab);
  } catch {
    // Dashboard navigation still works if browser storage is unavailable.
  }
};
