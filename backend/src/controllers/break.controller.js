import { query } from "../config/database.js";

const userId = (req) => Number(req.body?.user_id || req.user.id);
const validateUser = (req, res) => {
  const requestedId = userId(req);
  if (!Number.isInteger(requestedId) || requestedId !== req.user.id) {
    res.status(403).json({ status: "error", message: "You can only manage your own breaks" });
    return false;
  }
  return true;
};

export async function breakCheck(req, res, next) {
  try {
    if (!validateUser(req, res)) return;
    const rows = await query(
      "SELECT id FROM user_break_logs WHERE u_id=? AND created_at=CURDATE() AND break_flag=1 ORDER BY break_start_timestamp DESC LIMIT 1",
      [req.user.id],
    );
    res.json({ status: "success", user_on_break: rows.length > 0 });
  } catch (error) {
    next(error);
  }
}

export async function breakInfo(req, res, next) {
  try {
    if (!validateUser(req, res)) return;
    const rows = await query(
      "SELECT * FROM user_break_logs WHERE u_id=? AND created_at=CURDATE() ORDER BY break_start_timestamp",
      [req.user.id],
    );
    res.json({ status: "success", message: "Break info fetched successfully.", data: rows });
  } catch (error) {
    next(error);
  }
}

export async function breakStart(req, res, next) {
  try {
    if (!validateUser(req, res)) return;
    const active = await query(
      "SELECT id FROM user_break_logs WHERE u_id=? AND created_at=CURDATE() AND break_flag=1 LIMIT 1",
      [req.user.id],
    );
    if (active.length) {
      return res.status(409).json({ status: "error", message: "An active break already exists" });
    }
    const result = await query(
      "INSERT INTO user_break_logs (u_id,break_start_timestamp,created_at,break_flag) VALUES (?,NOW(),CURDATE(),1)",
      [req.user.id],
    );
    res.json({ status: "success", message: "Break started successfully.", break_id: result.insertId });
  } catch (error) {
    next(error);
  }
}

export async function breakEnd(req, res, next) {
  try {
    if (!validateUser(req, res)) return;
    const duration = Number(req.body?.break_duration);
    if (!Number.isInteger(duration) || duration < 0) {
      return res.status(400).json({ status: "error", message: "A valid break_duration is required" });
    }
    const result = await query(
      "UPDATE user_break_logs SET break_end_timestamp=NOW(),break_duration=?,break_flag=0 WHERE u_id=? AND created_at=CURDATE() AND break_flag=1",
      [duration, req.user.id],
    );
    if (!result.affectedRows) {
      return res.status(404).json({ status: "error", message: "No active break found for this user today." });
    }
    res.json({ status: "success", message: "Break ended successfully." });
  } catch (error) {
    next(error);
  }
}
