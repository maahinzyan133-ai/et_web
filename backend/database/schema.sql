-- TrexolyteTech database bootstrap
-- MySQL 8.0+ / MariaDB 10.5+
-- IMPORTANT: inferred from the supplied legacy PHP API source. Review schema-audit.md
-- and reconcile with the live legacy database before production migration.
-- Select the target test database in phpMyAdmin before importing this file.
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS=0;

CREATE TABLE IF NOT EXISTS user_details (
  u_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id VARCHAR(100) NOT NULL,
  u_name VARCHAR(190) NULL,
  name VARCHAR(190) NULL,
  u_email VARCHAR(190) NULL,
  email VARCHAR(190) NULL,
  password VARCHAR(255) NULL,
  phone VARCHAR(40) NULL,
  mobile VARCHAR(40) NULL,
  address TEXT NULL,
  designation VARCHAR(150) NULL,
  department VARCHAR(150) NULL,
  profile_image TEXT NULL,
  device_detail TEXT NULL,
  status TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  u_fname VARCHAR(120) NULL,
  u_mname VARCHAR(120) NULL,
  u_lname VARCHAR(120) NULL,
  u_gender VARCHAR(30) NULL,
  u_mob VARCHAR(40) NULL,
  u_pass VARCHAR(255) NULL,
  u_city VARCHAR(120) NULL,
  u_state VARCHAR(120) NULL,
  u_country VARCHAR(120) NULL,
  u_zip_code VARCHAR(30) NULL,
  u_street_addr TEXT NULL,
  u_organization VARCHAR(190) NULL,
  u_pro_img TEXT NULL,
  u_cv TEXT NULL,
  u_active TINYINT(1) NOT NULL DEFAULT 1,
  u_is_del TINYINT(1) NOT NULL DEFAULT 0,
  u_created_at DATETIME NULL,
  u_updated_at DATETIME NULL,
  device_id VARCHAR(255) NULL,
  is_logged_out TINYINT(1) NULL,
  new_device_request TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (u_id), UNIQUE KEY uq_user_details_user_id (user_id), KEY idx_user_email (u_email), KEY idx_user_status (status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_role (
  role_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  role_name VARCHAR(120) NOT NULL,
  u_id BIGINT UNSIGNED NULL,
  description VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  role_is_del TINYINT(1) NOT NULL DEFAULT 0,
  role_active TINYINT(1) NOT NULL DEFAULT 1,
  role_parent BIGINT NULL,
  total_expense_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  updated_at DATETIME NULL,
  PRIMARY KEY (role_id), KEY idx_user_role_uid (u_id), KEY idx_role_name (role_name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS assigned_role (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  u_id BIGINT UNSIGNED NOT NULL,
  role_id BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ass_role_del TINYINT(1) NOT NULL DEFAULT 0,
  ass_role_created_at DATETIME NULL,
  PRIMARY KEY (id), UNIQUE KEY uq_assigned_role_user (u_id), KEY idx_assigned_role_role (role_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS projects (
  project_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  project_name VARCHAR(255) NOT NULL,
  project_code VARCHAR(100) NULL,
  description TEXT NULL,
  location TEXT NULL,
  start_date DATE NULL,
  end_date DATE NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'active',
  created_by BIGINT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (project_id), KEY idx_projects_creator (created_by), KEY idx_projects_status (status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS project_roles (
  proj_role_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  project_id BIGINT UNSIGNED NULL,
  role_name VARCHAR(150) NULL,
  role_id BIGINT UNSIGNED NULL,
  expense_type_id BIGINT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (proj_role_id), KEY idx_project_roles_project (project_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS expense_types (
  expense_type_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  expense_type VARCHAR(150) NULL,
  type_name VARCHAR(150) NULL,
  expense_name VARCHAR(150) NULL,
  description TEXT NULL,
  status TINYINT(1) NOT NULL DEFAULT 1,
  expense_type_name VARCHAR(190) NULL,
  expense_type_is_active TINYINT(1) NOT NULL DEFAULT 1,
  expense_type_updated_at DATETIME NULL,
  created_by BIGINT NULL,
  PRIMARY KEY (expense_type_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS project_assignments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  project_id BIGINT UNSIGNED NULL,
  u_id BIGINT UNSIGNED NOT NULL,
  proj_role_id BIGINT UNSIGNED NULL,
  expense_type_id BIGINT UNSIGNED NULL,
  role_id BIGINT UNSIGNED NULL,
  assigned_by BIGINT UNSIGNED NULL,
  assigned_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id), KEY idx_pa_user (u_id), KEY idx_pa_project (project_id), KEY idx_pa_role (proj_role_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS attendance_details (
  attn_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  u_id BIGINT UNSIGNED NULL,
  project_id BIGINT UNSIGNED NULL,
  date DATE NULL,
  attendance_date DATE NULL,
  login_time DATETIME NULL,
  logout_time DATETIME NULL,
  in_time DATETIME NULL,
  out_time DATETIME NULL,
  status VARCHAR(50) NULL,
  remarks TEXT NULL,
  latitude DECIMAL(10,7) NULL,
  longitude DECIMAL(10,7) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  user_id BIGINT NULL,
  login_timestamp DATETIME NULL,
  login_lat_long VARCHAR(255) NULL,
  is_logged_out TINYINT(1) NOT NULL DEFAULT 0,
  logout_timestamp DATETIME NULL,
  logout_lat_long VARCHAR(255) NULL,
  attn_date DATE NULL,
  attendance_status VARCHAR(50) NULL,
  PRIMARY KEY (attn_id), KEY idx_attendance_user_date (u_id,date), KEY idx_attendance_project (project_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS track_user_details (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  u_id BIGINT UNSIGNED NOT NULL,
  attn_id BIGINT UNSIGNED NULL,
  lat DECIMAL(10,7) NULL,
  `long` DECIMAL(10,7) NULL,
  latitude DECIMAL(10,7) NULL,
  longitude DECIMAL(10,7) NULL,
  `timestamp` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id), KEY idx_track_user_attn (u_id,attn_id), KEY idx_track_timestamp (timestamp)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS holidays (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  holiday_date DATE NOT NULL,
  holiday_name VARCHAR(190) NOT NULL,
  description TEXT NULL,
  PRIMARY KEY (id), UNIQUE KEY uq_holiday_date (holiday_date)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS leave_track_details (
  leave_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  u_id BIGINT UNSIGNED NULL,
  leave_type VARCHAR(100) NULL,
  start_date DATE NULL,
  end_date DATE NULL,
  from_date DATE NULL,
  to_date DATE NULL,
  total_days DECIMAL(7,2) NULL,
  reason TEXT NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'pending',
  approved_by BIGINT UNSIGNED NULL,
  approved_at DATETIME NULL,
  remarks TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  leave_title VARCHAR(255) NULL,
  leave_ground TEXT NULL,
  leave_from_date DATE NULL,
  leave_to_date DATE NULL,
  leave_comment TEXT NULL,
  leave_track_submitted_to BIGINT NULL,
  leave_track_created_by BIGINT NULL,
  leave_track_status VARCHAR(50) NULL,
  leave_track_approved_rejected_by BIGINT NULL,
  leave_track_approved_rejected_at DATETIME NULL,
  leave_track_created_at DATETIME NULL,
  leave_track_updated_at DATETIME NULL,
  PRIMARY KEY (leave_id), KEY idx_leave_user (u_id), KEY idx_leave_status (status), KEY idx_leave_dates (start_date,end_date)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS leave_track_documents (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  leave_id BIGINT UNSIGNED NULL,
  u_id BIGINT UNSIGNED NULL,
  document_name VARCHAR(255) NULL,
  document_path TEXT NULL,
  file_name VARCHAR(255) NULL,
  file_path TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  doc_name VARCHAR(255) NULL,
  doc_file_url TEXT NULL,
  doc_file_created_at DATETIME NULL,
  PRIMARY KEY (id), KEY idx_leave_doc_leave (leave_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS expense_heads (
  expense_head_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  head_name VARCHAR(190) NOT NULL,
  name VARCHAR(190) NULL,
  description TEXT NULL,
  status TINYINT(1) NOT NULL DEFAULT 1,
  expense_head_title VARCHAR(190) NULL,
  PRIMARY KEY (expense_head_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS expense_track (
  expense_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  u_id BIGINT UNSIGNED NULL,
  project_id BIGINT UNSIGNED NULL,
  expense_type_id BIGINT UNSIGNED NULL,
  expense_head_id BIGINT UNSIGNED NULL,
  amount DECIMAL(14,2) NULL,
  expense_date DATE NULL,
  date DATE NULL,
  description TEXT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'pending',
  approved_by BIGINT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (expense_id), KEY idx_expense_user (u_id), KEY idx_expense_project (project_id), KEY idx_expense_date (expense_date), KEY idx_expense_status (status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS expense_track_details (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  expense_id BIGINT UNSIGNED NULL,
  u_id BIGINT UNSIGNED NULL,
  project_id BIGINT UNSIGNED NULL,
  expense_type_id BIGINT UNSIGNED NULL,
  expense_head_id BIGINT UNSIGNED NULL,
  amount DECIMAL(14,2) NULL,
  expense_date DATE NULL,
  description TEXT NULL,
  remarks TEXT NULL,
  status VARCHAR(50) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expense_track_id BIGINT NULL,
  expense_track_root_id BIGINT NULL,
  expense_track_title VARCHAR(255) NULL,
  expense_track_created_by BIGINT NULL,
  expense_track_submitted_to BIGINT NULL,
  expense_track_status VARCHAR(50) NULL,
  expense_track_approved_rejected_by BIGINT NULL,
  expense_track_approved_rejected_at DATETIME NULL,
  expense_track_created_at DATETIME NULL,
  expense_track_updated_at DATETIME NULL,
  expense_product_updated_at DATETIME NULL,
  expense_product_is_del TINYINT(1) NULL,
  expense_track_parent_id BIGINT NULL,
  expense_total_amount DECIMAL(14,2) NULL,
  expense_track_app_rej_remarks TEXT NULL,
  expense_track_create_lat DECIMAL(10,7) NULL,
  expense_track_create_long DECIMAL(10,7) NULL,
  PRIMARY KEY (id), KEY idx_etd_expense (expense_id), KEY idx_etd_user (u_id), KEY idx_etd_project (project_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS expense_track_documents (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  expense_id BIGINT UNSIGNED NULL,
  expense_track_id BIGINT UNSIGNED NULL,
  u_id BIGINT UNSIGNED NULL,
  document_name VARCHAR(255) NULL,
  document_path TEXT NULL,
  file_name VARCHAR(255) NULL,
  file_path TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id), KEY idx_exp_doc_expense (expense_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS expense_requisition_details (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  requisition_id BIGINT UNSIGNED NULL,
  u_id BIGINT UNSIGNED NULL,
  project_id BIGINT UNSIGNED NULL,
  expense_type_id BIGINT UNSIGNED NULL,
  amount DECIMAL(14,2) NULL,
  description TEXT NULL,
  status VARCHAR(50) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  requisition_title VARCHAR(255) NULL,
  requisition_desc TEXT NULL,
  requisition_req_amount DECIMAL(14,2) NULL,
  requisition_app_amount DECIMAL(14,2) NULL,
  requisition_root_id BIGINT NULL,
  requisition_created_by BIGINT NULL,
  requisition_submitted_to BIGINT NULL,
  requisition_status VARCHAR(50) NULL,
  requisition_created_at DATETIME NULL,
  requisition_updated_at DATETIME NULL,
  requisition_approved_rejected_by BIGINT NULL,
  requisition_approved_rejected_at DATETIME NULL,
  requisition_create_lat DECIMAL(10,7) NULL,
  requisition_create_long DECIMAL(10,7) NULL,
  requisition_date DATE NULL,
  PRIMARY KEY (id), KEY idx_erd_req (requisition_id), KEY idx_erd_user (u_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS requisitions (
  requisition_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  requisition_root_id BIGINT UNSIGNED NULL,
  u_id BIGINT UNSIGNED NULL,
  project_id BIGINT UNSIGNED NULL,
  title VARCHAR(255) NULL,
  description TEXT NULL,
  amount DECIMAL(14,2) NULL,
  requisition_date DATE NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'pending',
  approved_by BIGINT UNSIGNED NULL,
  remarks TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (requisition_id), KEY idx_req_user (u_id), KEY idx_req_project (project_id), KEY idx_req_root (requisition_root_id), KEY idx_req_status (status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS work_reports (
  report_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  u_id BIGINT UNSIGNED NULL,
  project_id BIGINT UNSIGNED NULL,
  report_date DATE NULL,
  work_date DATE NULL,
  title VARCHAR(255) NULL,
  description TEXT NULL,
  work_description TEXT NULL,
  hours DECIMAL(6,2) NULL,
  status VARCHAR(50) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  work_report_id BIGINT NULL,
  work_report_created_by BIGINT NULL,
  work_report_date DATE NULL,
  work_report_title VARCHAR(255) NULL,
  work_report_description TEXT NULL,
  work_report_created_at DATETIME NULL,
  work_report_updated_at DATETIME NULL,
  user_id BIGINT NULL,
  date DATE NULL,
  project_name VARCHAR(255) NULL,
  work_details TEXT NULL,
  PRIMARY KEY (report_id), KEY idx_work_user_date (u_id,report_date), KEY idx_work_project (project_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tokens (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  token VARCHAR(512) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME NULL,
  expiry_flag TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id), UNIQUE KEY uq_tokens_token (token(191)), KEY idx_tokens_user (user_id), KEY idx_tokens_expiry (expires_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_break_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  u_id BIGINT UNSIGNED NOT NULL,
  break_start_timestamp DATETIME NOT NULL,
  break_end_timestamp DATETIME NULL,
  created_at DATE NOT NULL,
  break_duration INT NULL,
  break_flag TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id), KEY idx_user_break_active (u_id,created_at,break_flag)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS userwise_expense_amount (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  u_id BIGINT UNSIGNED NOT NULL,
  total_expense_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  PRIMARY KEY (id), UNIQUE KEY uq_userwise_expense_uid (u_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS expense_details (
  expense_detail_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  expense_track_id BIGINT NULL,
  expense_product_name VARCHAR(255) NULL,
  expense_product_desc TEXT NULL,
  expense_product_qty DECIMAL(14,2) NULL,
  expense_product_rate DECIMAL(14,2) NULL,
  expense_product_amount DECIMAL(14,2) NULL,
  expense_product_created_at DATETIME NULL,
  expense_product_updated_at DATETIME NULL,
  expense_product_is_del TINYINT(1) NOT NULL DEFAULT 0,
  expense_head_id BIGINT NULL,
  expense_product_unit VARCHAR(80) NULL,
  expense_product_photo_path TEXT NULL,
  expense_product_bill_photo_path TEXT NULL,
  expense_product_sl_no VARCHAR(80) NULL,
  expense_bill_date DATE NULL,
  PRIMARY KEY (expense_detail_id), KEY idx_expense_detail_track (expense_track_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS requisition_root (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  requisition_root_id BIGINT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

SET FOREIGN_KEY_CHECKS=1;
