import React from "react";
import AttendancePage from "../admin/AttendancePage";

const HRManageAttendancePage = ({ hideSubtitle = false }) => {
  return <AttendancePage hideSubtitle={hideSubtitle} splitLeadershipRoles />;
};

export default HRManageAttendancePage;
