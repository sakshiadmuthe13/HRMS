import React from "react";
import { Navigate } from "react-router-dom";
import AdminDashboard from "./admin-dashboard";

const ManagerDashboard = () => {
  const role = localStorage.getItem("role");
  if (role !== "manager") return <Navigate to="/login" replace />;
  return <AdminDashboard managerMode />;
};

export default ManagerDashboard;
