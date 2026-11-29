import { Router } from "express";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { login, logout, changePassword } from "../controllers/auth.controller.js";
import { dashboard } from "../controllers/dashboard.controller.js";
import { checkLogin, attendanceLogin, attendanceLogout } from "../controllers/attendance.controller.js";
import { getLocation } from "../controllers/location.controller.js";
import { breakCheck, breakInfo, breakStart, breakEnd } from "../controllers/break.controller.js";
import { legacyEndpoint } from "../controllers/legacy.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { pool } from "../config/database.js";
import multer from "multer";
const router = Router();
const uploadsDirectory = path.resolve(process.env.UPLOAD_DIR || path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../uploads"));
const storage = multer.diskStorage({
  destination: uploadsDirectory,
  filename(req, file, callback) {
    const extension = path.extname(file.originalname).toLowerCase();
    callback(null, `${crypto.randomUUID()}${extension}`);
  },
});
const upload = multer({
  storage,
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
    if (!allowedTypes.has(file.mimetype)) {
      return callback(new Error("Only images and PDF/Word documents are allowed"));
    }
    callback(null, true);
  },
});
const uploadFiles = [requireAuth, upload.any(), legacyEndpoint];

router.post("/login.php", login);
router.post("/login", login);
router.all("/logout.php", requireAuth, logout);
router.all("/logout", requireAuth, logout);
router.post("/change-password.php", requireAuth, changePassword);
router.post("/change-password", requireAuth, changePassword);
router.all(["/forgot_password.php", "/verify_otp.php", "/reset_password.php"], (req, res) => {
  res.status(501).json({ status: "error", message: "Password recovery requires an email delivery service configuration." });
});
router.all("/check_login.php", requireAuth, checkLogin);
router.all("/check-login", requireAuth, checkLogin);
router.all("/check_login", requireAuth, checkLogin);
router.all("/dashboard.php", requireAuth, dashboard);
router.all("/dashboard", requireAuth, dashboard);
router.all("/break_check.php", requireAuth, breakCheck);
router.all("/break_info.php", requireAuth, breakInfo);
router.all("/break_start.php", requireAuth, breakStart);
router.all("/break_end.php", requireAuth, breakEnd);
router.all(["/break_check","/break_info","/break_start","/break_end"], requireAuth, (req,res,next)=>{
  if(req.path.endsWith("break_check")) return breakCheck(req,res,next);
  if(req.path.endsWith("break_info")) return breakInfo(req,res,next);
  if(req.path.endsWith("break_start")) return breakStart(req,res,next);
  return breakEnd(req,res,next);
});
router.all(["/break-check","/break-info","/break-start","/break-end"], requireAuth, (req,res,next)=>{
  if(req.path.endsWith("break-check")) return breakCheck(req,res,next);
  if(req.path.endsWith("break-info")) return breakInfo(req,res,next);
  if(req.path.endsWith("break-start")) return breakStart(req,res,next);
  return breakEnd(req,res,next);
});
router.all("/user_attendance_login.php", requireAuth, attendanceLogin);
router.all("/user_attendance_logout.php", requireAuth, attendanceLogout);
router.all("/user_attendance_login", requireAuth, attendanceLogin);
router.all("/user_attendance_logout", requireAuth, attendanceLogout);
router.all("/attendance-login", requireAuth, attendanceLogin);
router.all("/attendance-logout", requireAuth, attendanceLogout);
router.all("/get_location.php", requireAuth, getLocation);
router.all("/get-location", requireAuth, getLocation);
router.all("/get_location", requireAuth, getLocation);
router.all("/profile_image_handler.php", ...uploadFiles);
router.all("/profile-image", ...uploadFiles);
router.all("/active_status.php", requireAuth, legacyEndpoint);
router.all("/auth.php", requireAuth, (req,res) => res.json({status:"success",user_id:req.user.id}));
router.all("/auth", requireAuth, (req,res) => res.json({status:"success",user_id:req.user.id}));
router.all("/add-leaves1.php", ...uploadFiles);
router.all(["/leaves-add","/add-leaves1"], ...uploadFiles);
router.all("/add_expense.php", ...uploadFiles);
router.all("/expenses-add", ...uploadFiles);
router.all("/add_expense", ...uploadFiles);
router.all("/add_leaves.php", ...uploadFiles);
router.all("/add_project.php", requireAuth, legacyEndpoint);
router.all("/add_requisition.php", requireAuth, legacyEndpoint);
router.all("/add_users.php", ...uploadFiles);
router.all(["/users-save","/users-add","/add_users"], ...uploadFiles);
router.all("/add_work_report.php", requireAuth, legacyEndpoint);
router.all("/admin_analytics.php", requireAuth, legacyEndpoint);
router.all("/all-expense.php", requireAuth, legacyEndpoint);
router.all("/all-leaves.php", requireAuth, legacyEndpoint);
router.all("/all-requisition.php", requireAuth, legacyEndpoint);
router.all("/approve_reject_expense.php", requireAuth, legacyEndpoint);
router.all("/approve_reject_leaves.php", requireAuth, legacyEndpoint);
router.all("/approve_reject_requisitions.php", requireAuth, legacyEndpoint);
router.all("/attendance_details_downloader.php", requireAuth, legacyEndpoint);
router.all("/attendance_in_range.php", requireAuth, legacyEndpoint);
router.all("/attendance_under_user.php", requireAuth, legacyEndpoint);
router.all("/auth.php", requireAuth, (req,res) => res.json({status:"success",user_id:req.user.id}));
router.all("/cash_calculator.php", requireAuth, legacyEndpoint);
router.all("/config.php", (req,res) => res.status(404).json({success:false,message:"Configuration is not exposed over HTTP"}));
router.all("/device_auth.php", legacyEndpoint);
router.all("/device_id.php", legacyEndpoint);
router.all("/download_expense.php", requireAuth, legacyEndpoint);
router.all("/download_report.php", requireAuth, legacyEndpoint);
router.all("/expense_details_downloader.php", requireAuth, legacyEndpoint);
router.all("/expense_report.php", requireAuth, legacyEndpoint);
router.all("/expense_report_fetcher.php", requireAuth, legacyEndpoint);
router.all("/fetch_punch_location.php", requireAuth, legacyEndpoint);
router.all("/expense_report_download.php", requireAuth, legacyEndpoint);
router.all("/expense_types.php", requireAuth, legacyEndpoint);
router.all("/expense_types_fetcher.php", requireAuth, legacyEndpoint);
router.all("/fetchAttendance.php", requireAuth, legacyEndpoint);
router.all("/fetch_analytics.php", requireAuth, legacyEndpoint);
router.all("/get_all_user_ids.php", requireAuth, legacyEndpoint);
router.all("/get_all_work_reports.php", requireAuth, legacyEndpoint);
router.all("/get_employees.php", requireAuth, legacyEndpoint);
router.all("/get_expense_types.php", requireAuth, legacyEndpoint);
router.all("/get_my_work_reports.php", requireAuth, legacyEndpoint);
router.all("/get_project_details.php", requireAuth, legacyEndpoint);
router.all("/get_project_expense.php", requireAuth, legacyEndpoint);
router.all("/get_user_details.php", requireAuth, legacyEndpoint);
router.all("/get_user_projects.php", requireAuth, legacyEndpoint);
router.all("/guest_login.php", legacyEndpoint);
router.get("/index.php", (req,res) => res.json({service:"TrexolyteTech API",status:"ok"}));
router.all("/leave-api.php", requireAuth, legacyEndpoint);
router.all("/all-expenses.php", requireAuth, legacyEndpoint);
router.all("/manage_leaves.php", requireAuth, legacyEndpoint);
router.all("/my-expenses.php", requireAuth, legacyEndpoint);
router.all("/my-leaves.php", requireAuth, legacyEndpoint);
router.all("/login_logout_plotter.php", requireAuth, legacyEndpoint);
router.all("/manage_expense.php", requireAuth, legacyEndpoint);
router.all("/manage_requisitions.php", requireAuth, legacyEndpoint);
router.all("/my-requisitions.php", requireAuth, legacyEndpoint);
router.all("/new_device_request.php", requireAuth, legacyEndpoint);
router.all("/profile_user_info_changer.php", requireAuth, legacyEndpoint);
router.all("/project_role_fetcher.php", requireAuth, legacyEndpoint);
router.all("/requisition_report.php", requireAuth, legacyEndpoint);
router.all("/requisition_report_download.php", requireAuth, legacyEndpoint);
router.all("/role_form.php", requireAuth, legacyEndpoint);
router.all("/submit-leave.php", requireAuth, legacyEndpoint);
router.all("/test.php", (req,res) => res.json({success:true,message:"API online"}));
router.all("/toggle_user_status.php", requireAuth, legacyEndpoint);
router.all("/track-user.php", requireAuth, legacyEndpoint);
router.all("/update_profile.php", requireAuth, legacyEndpoint);
router.all("/update_user_role.php", requireAuth, legacyEndpoint);
router.all("/user_attendance.php", requireAuth, legacyEndpoint);
router.all("/user_count.php", requireAuth, legacyEndpoint);
router.all("/user_delete.php", requireAuth, legacyEndpoint);
router.all("/user_details.php", requireAuth, legacyEndpoint);
router.all("/user_details_map_view.php", requireAuth, legacyEndpoint);
router.all("/user_form.php", requireAuth, legacyEndpoint);
router.all("/user_report_download.php", requireAuth, legacyEndpoint);
router.all("/user_role_fetcher.php", requireAuth, legacyEndpoint);
router.all("/capping_amount_api.php", requireAuth, legacyEndpoint);
router.all("/filtered_user_report_download.php", requireAuth, legacyEndpoint);
router.all("/requisition_in_range.php", requireAuth, legacyEndpoint);
router.all("/role_api.php", requireAuth, legacyEndpoint);
router.all("/role_expense_api.php", requireAuth, legacyEndpoint);
router.all("/user_expense_amount_change_api.php", requireAuth, legacyEndpoint);
router.all("/user_roles.php", requireAuth, legacyEndpoint);
router.all(["/user_save.php", "/user_save.php/:id"], requireAuth, legacyEndpoint);
router.all("/userattendance.php", requireAuth, legacyEndpoint);
router.all("/users_under_project.php", requireAuth, legacyEndpoint);
router.all("/view-attendance-report.php", requireAuth, legacyEndpoint);
router.all("/fetchattendance.php", requireAuth, legacyEndpoint);

router.all(["/forgot-password", "/verify-otp", "/reset-password", "/forgot_password", "/verify_otp", "/reset_password"], (req, res) => {
  res.status(501).json({ status: "error", message: "Password recovery requires an email delivery service configuration." });
});
router.get("/health", async (req,res) => { try { await pool.query("SELECT 1"); return res.json({status:"ok",service:"TrexolyteTech API",runtime:"Node.js + Express",database:"connected",phpBackend:false}); } catch { return res.status(503).json({status:"error",service:"TrexolyteTech API",database:"disconnected",message:"MySQL connection failed"}); } });
router.all("/:endpoint/:id?", requireAuth, legacyEndpoint);
export default router;
