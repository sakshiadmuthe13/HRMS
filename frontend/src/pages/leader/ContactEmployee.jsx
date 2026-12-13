import React from "react";
import SharedContactEmployee from "../../components/SharedContactEmployee";

const ContactEmployeeLeaderPage = ({ initialFilters = {} }) => {
  return <SharedContactEmployee role="leader" title="Employee Management" hideSubtitle professional initialFilters={initialFilters} />;
};

export default ContactEmployeeLeaderPage;