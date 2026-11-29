import { query } from "../config/database.js";

export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) return res.status(401).json({status:"error",message:"Missing or invalid Authorization header"});
    const rows = await query(
      "SELECT user_id FROM tokens WHERE token = ? AND expires_at > NOW() AND COALESCE(expiry_flag,1)=1 LIMIT 1",
      [token]
    );
    if (!rows.length) return res.status(401).json({status:"error",message:"Invalid or expired token"});
    req.user = { id: Number(rows[0].user_id), token };
    next();
  } catch (err) { next(err); }
}
