import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { query } from "../config/database.js";

export const isLegacyMd5Hash = hash => /^[a-f0-9]{32}$/i.test(String(hash || ""));

export async function verifyPassword(password, storedHash) {
  const hash = String(storedHash || "");
  const value = String(password);
  if (/^\$2[aby]\$\d\d\$/.test(hash)) {
    return bcrypt.compare(value, hash.replace(/^\$2y\$/, "$2b$"));
  }
  if (!isLegacyMd5Hash(hash)) return false;
  const actual = Buffer.from(crypto.createHash("md5").update(value).digest("hex"), "hex");
  const expected = Buffer.from(hash, "hex");
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

export function hashPassword(password) {
  return bcrypt.hash(String(password), 12);
}

export async function login(req,res,next) {
  try {
    const {u_identify,u_pass} = req.body || {};
    if (!u_identify || !u_pass) return res.status(400).json({status:"error",message:"u_identify and u_pass are required",data:null,token:null});
    const users = await query(
      `SELECT ud.*, ar.role_id FROM user_details ud
       LEFT JOIN assigned_role ar ON ud.u_id=ar.u_id AND ar.ass_role_del=0
       WHERE (ud.u_email=? OR ud.u_mob=?) AND COALESCE(ud.u_is_del,0)=0
       ORDER BY ar.ass_role_created_at DESC LIMIT 1`,
      [String(u_identify).trim(),String(u_identify).trim()]
    );
    if (!users.length || !await verifyPassword(String(u_pass).trim(), users[0].u_pass)) {
      return res.status(401).json({status:"error",message:"Invalid login credentials",data:null,token:null});
    }
    const u=users[0];
    if (Number(u.u_active)===0) return res.status(403).json({status:"error",message:"You are deactivated! Contact admin.",data:null,token:null});
    if (isLegacyMd5Hash(u.u_pass)) {
      await query("UPDATE user_details SET u_pass=?,u_updated_at=NOW() WHERE u_id=?",[await hashPassword(String(u_pass).trim()),u.u_id]);
    }
    const token=crypto.randomBytes(32).toString("hex");
    await query("INSERT INTO tokens (user_id,token,created_at,expires_at) VALUES (?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 1 DAY))",[u.u_id,token]);
    res.json({status:"success",message:"Login successful",data:{
      userid:u.u_id,useremail:u.u_email,usermob:u.u_mob,
      userfullname:[u.u_fname,u.u_mname,u.u_lname].filter(Boolean).join(" "),
      user_city:u.u_city,user_state:u.u_state,user_country:u.u_country,
      user_zip_code:u.u_zip_code,user_street_address:u.u_street_addr,role_id:u.role_id
    },token});
  } catch(e){next(e);}
}
export async function logout(req,res,next) {
  try {
    await query("UPDATE tokens SET expiry_flag=0, expires_at=NOW() WHERE user_id=? AND token=?",[req.user.id,req.user.token]);
    res.json({status:"success",message:"Logged out successfully.",data:null});
  } catch(e){next(e);}
}

export async function changePassword(req,res,next) {
  try {
    const currentPassword=String(req.body?.current_password||"");
    const newPassword=String(req.body?.new_password||"");
    if(!currentPassword||newPassword.length<8) return res.status(400).json({status:"error",message:"Current password and a new password of at least 8 characters are required"});
    const users=await query("SELECT u_pass FROM user_details WHERE u_id=? LIMIT 1",[req.user.id]);
    if(!users.length||!await verifyPassword(currentPassword,users[0].u_pass)) return res.status(400).json({status:"error",message:"Current password is incorrect"});
    const newHash=await hashPassword(newPassword);
    await query("UPDATE user_details SET u_pass=?,u_updated_at=NOW() WHERE u_id=?",[newHash,req.user.id]);
    res.json({status:"success",message:"Password changed successfully"});
  } catch(error) {
    next(error);
  }
}
