import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Router } from "express";
import multer from "multer";

import { login, logout, changePassword } from "../controllers/auth.controller.js";
import { dashboard } from "../controllers/dashboard.controller.js";
import { checkLogin, attendanceLogin, attendanceLogout } from "../controllers/attendance.controller.js";
import { getLocation } from "../controllers/location.controller.js";
import { breakCheck, breakInfo, breakStart, breakEnd } from "../controllers/break.controller.js";
import { legacyEndpoint } from "../controllers/legacy.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { pool } from "../config/database.js";

const router = Router();
const uploadsDirectory = path.resolve(
  process.env.UPLOAD_DIR ||
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../uploads")
);

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadsDirectory,
    filename(req, file, callback) {
      callback(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`);
    },
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: 20 },
  fileFilter(req, file, callback) {
    const allowedTypes = new Set([
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
      "image/avif",
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ]);
    callback(
      allowedTypes.has(file.mimetype)
        ? null
        : new Error("Only images and PDF/Word documents are allowed"),
      allowedTypes.has(file.mimetype)
    );
  },
});

const uploadFiles = [requireAuth, upload.any(), legacyEndpoint];

router.post("/login", login);
router.all("/logout", requireAuth, logout);
router.post("/change-password", requireAuth, changePassword);

router.all("/check_login", requireAuth, checkLogin);
router.all("/check-login", requireAuth, checkLogin);
router.all("/dashboard", requireAuth, dashboard);

router.all("/break_check", requireAuth, breakCheck);
router.all("/break_info", requireAuth, breakInfo);
router.all("/break_start", requireAuth, breakStart);
router.all("/break_end", requireAuth, breakEnd);
router.all("/break-check", requireAuth, breakCheck);
router.all("/break-info", requireAuth, breakInfo);
router.all("/break-start", requireAuth, breakStart);
router.all("/break-end", requireAuth, breakEnd);

router.all("/user_attendance_login", requireAuth, attendanceLogin);
router.all("/user_attendance_logout", requireAuth, attendanceLogout);
router.all("/attendance-login", requireAuth, attendanceLogin);
router.all("/attendance-logout", requireAuth, attendanceLogout);
router.all("/get_location", requireAuth, getLocation);
router.all("/get-location", requireAuth, getLocation);

router.all("/profile_image_handler", ...uploadFiles);
router.all("/profile-image", ...uploadFiles);
router.all(["/leaves-add", "/add-leaves1", "/add_leaves", "/submit-leave", "/leave-api"], ...uploadFiles);
router.all(["/expenses-add", "/add_expense"], ...uploadFiles);
router.all(["/users-save", "/users-add", "/add_users", "/user_save", "/user_save/:id"], ...uploadFiles);

router.all("/auth", requireAuth, (req, res) => {
  res.json({ status: "success", user_id: req.user.id });
});
router.all("/active_status", requireAuth, legacyEndpoint);
router.all("/config", (req, res) => {
  res.status(404).json({ success: false, message: "Configuration is not exposed over HTTP" });
});

router.all(
  ["/forgot-password", "/verify-otp", "/reset-password", "/forgot_password", "/verify_otp", "/reset_password"],
  (req, res) => {
    res.status(501).json({
      status: "error",
      message: "Password recovery requires an email delivery service configuration.",
    });
  }
);

router.get("/", (req, res) => {
  res.json({ service: "TrexolyteTech API", status: "ok" });
});
router.get("/test", (req, res) => {
  res.json({ success: true, message: "API online" });
});

router.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    return res.json({
      status: "ok",
      service: "TrexolyteTech API",
      runtime: "Node.js + Express",
      database: "connected",
    });
  } catch {
    return res.status(503).json({
      status: "error",
      service: "TrexolyteTech API",
      database: "disconnected",
      message: "MySQL connection failed",
    });
  }
});

router.all("/device_auth", legacyEndpoint);
router.all("/device_id", legacyEndpoint);
router.all("/guest_login", legacyEndpoint);

router.all(
  [
    "/add-leaves1",
    "/add_expense",
    "/add_project",
    "/add_requisition",
    "/add_users",
    "/add_work_report",
    "/admin_analytics",
    "/all-expense",
    "/all-leaves",
    "/all-requisition",
    "/approve_reject_expense",
    "/approve_reject_leaves",
    "/approve_reject_requisitions",
    "/attendance_in_range",
    "/attendance_under_user",
    "/capping_amount_api",
    "/cash_calculator",
    "/expense_report",
    "/expense_report_download",
    "/expense_report_fetcher",
    "/expense_types",
    "/expense_types_fetcher",
    "/fetch_analytics",
    "/fetch_punch_location",
    "/filtered_user_report_download",
    "/get_all_work_reports",
    "/get_employees",
    "/get_my_work_reports",
    "/get_project_details",
    "/get_project_expense",
    "/get_user_projects",
    "/manage_expense",
    "/manage_leaves",
    "/my-expenses",
    "/my-leaves",
    "/my-requisitions",
    "/profile_user_info_changer",
    "/project_role_fetcher",
    "/requisition_in_range",
    "/requisition_report",
    "/requisition_report_download",
    "/role_api",
    "/role_expense_api",
    "/role_form",
    "/toggle_user_status",
    "/user_count",
    "/user_details",
    "/user_details_map_view",
    "/user_attendance",
    "/user_expense_amount_change_api",
    "/user_role_fetcher",
    "/user_roles",
    "/user_save",
    "/user_save/:id",
    "/users_under_project",
  ],
  requireAuth,
  legacyEndpoint
);

export default router;
