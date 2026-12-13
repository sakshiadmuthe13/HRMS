import EmployeeManagementPage from "../admin/EmployeeManagementPage";

const HRContactEmployeePage = ({ initialFilters = {} }) => {
  return (
    <EmployeeManagementPage
      apiPrefix="/hr/management/users"
      userDetailsApiPrefix="/hr/users"
      reportingAuthoritiesApiPrefix="/hr/management/reporting-authorities"
      formModalWidthClass="max-w-[52rem]"
      adminRoleMode
      adminPanelMode
      initialFilters={initialFilters}
    />
  );
};

export default HRContactEmployeePage;
