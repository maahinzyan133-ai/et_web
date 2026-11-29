import React, { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./sidebar";
import Navbar from "./navbar";
import "./MainLayout.css";

const pages = {
  "/dashboard": ["Overview", "Your team workspace at a glance."],
  "/users": ["Employees", "Manage employee records and access."],
  "/attendance/my": ["My Attendance", "Review your attendance and work hours."],
  "/attendance/userattendance": ["Attendance", "Review team attendance records."],
  "/attendance/projectwiseattendance": ["Project Attendance", "Attendance by project."],
  "/attendance/customanalytics": ["Attendance Analytics", "Explore attendance trends."],
  "/attendance/mapview": ["Attendance Map", "Review attendance locations."],
  "/leaves/add": ["Request Leave", "Submit a leave request."],
  "/leaves/my": ["My Leaves", "Review your leave requests."],
  "/leaves/all": ["All Leaves", "Review team leave records."],
  "/leaves/manage": ["Manage Leaves", "Review and process leave requests."],
  "/expenses/addexpense": ["Add Expense", "Submit an expense claim."],
  "/expenses/myexpense": ["My Expenses", "Review your expense claims."],
  "/expenses/allexpenses": ["All Expenses", "Review expense records."],
  "/expenses/requestedexpenses": ["Manage Expenses", "Review and process expense claims."],
  "/requisition/add": ["New Requisition", "Submit a purchase or resource request."],
  "/requisition/my": ["My Requisitions", "Review your requisition requests."],
  "/requisition/all": ["All Requisitions", "Review requisition records."],
  "/requisition/manage": ["Manage Requisitions", "Review and process requisition requests."],
  "/accounts/expensereport": ["Expense Reports", "Review and export expense summaries."],
  "/accounts/requisitionreport": ["Requisition Reports", "Review requisition summaries."],
  "/profile": ["Profile", "Manage your account information."],
  "/help": ["Help", "Get help using the workspace."],
  "/project/my": ["My Projects", "Review your assigned projects."],
  "/project/manage": ["Projects", "Manage project assignments and expenses."],
  "/workreport/add": ["New Work Report", "Submit a work report."],
  "/workreport/my": ["My Work Reports", "Review your submitted work reports."],
  "/workreport/all": ["Work Reports", "Review team work reports."],
  "/holiday": ["Holidays", "View the holiday calendar."],
  "/reports": ["Reports", "Review operational reports."],
};

const MainLayout = () => {
  const { pathname } = useLocation();
  const [apiStatus, setApiStatus] = useState("checking");
  const [apiMessage, setApiMessage] = useState("Checking API and database connection.");
  const [title, description] = pages[pathname] || ["Workspace", "Manage your team workspace."];

  useEffect(() => {
    let active = true;
    fetch("/api/health")
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "API health check failed");
        return result;
      })
      .then((result) => {
        if (!active) return;
        setApiStatus("online");
        setApiMessage(`Express API · MySQL ${result.database}`);
      })
      .catch((error) => {
        if (!active) return;
        setApiStatus("offline");
        setApiMessage(error.message);
      });
    return () => {
      active = false;
    };
  }, []);

  const closeSidebar = () => {
    document.body.classList.remove('sidebar-open');
  };

  return (
    <div className="main-layout">
      <Sidebar />
      <div className="main-content">
        <Navbar />
        <div className="content-wrapper">
          <div className="workspace-heading">
            <div>
              <div className="workspace-eyebrow">TREXOLYTE TECH / WORKSPACE</div>
              <h1>{title}</h1>
              <p>{description}</p>
            </div>
          </div>
          <div className="workspace-status" role="status">
            <span className={`workspace-status-dot ${apiStatus}`} />
            <strong>API {apiStatus}</strong>
            <span>{apiMessage}</span>
            <span className="workspace-stack">React · Node.js · Express · MySQL</span>
          </div>
          <Outlet />
        </div>
      </div>
      <div className="sidebar-overlay" onClick={closeSidebar}></div>
    </div>
  );
};

export default MainLayout;
