import { query, pool } from "../config/database.js";

export async function checkLogin(req,res,next) {
  try {
    const rows=await query(
      `SELECT attn_id,login_timestamp,login_lat_long,is_logged_out,logout_timestamp,logout_lat_long
       FROM attendance_details WHERE user_id=? AND DATE(login_timestamp)=CURDATE()
       ORDER BY login_timestamp DESC LIMIT 1`,[req.user.id]);
    if(!rows.length) return res.json({success:true,has_login:false,message:"No login record found for today"});
    const r=rows[0], active=Number(r.is_logged_out)===0;
    res.json({success:true,has_login:true,is_active_session:active,attendance:{
      attn_id:r.attn_id,login_timestamp:r.login_timestamp,login_lat_long:r.login_lat_long,
      is_logged_out:!active,...(!active?{logout_timestamp:r.logout_timestamp??null,logout_lat_long:r.logout_lat_long??null}:{})
    },message:active?"Active login session found":"Session was logged out"});
  } catch(e){next(e);}
}
export async function attendanceLogin(req,res,next) {
  const conn=await pool.getConnection();
  try {
    const {login_lat_long}=req.body||{};
    if(!login_lat_long) return res.status(400).json({success:false,error:"login_lat_long is required"});
    await conn.beginTransaction();
    const [rows]=await conn.execute(
      "SELECT attn_id FROM attendance_details WHERE user_id=? AND DATE(login_timestamp)=CURDATE() AND is_logged_out=0 FOR UPDATE",
      [req.user.id]);
    if(rows.length){await conn.rollback();return res.status(409).json({success:false,error:"User already has an active login session today"});}
    const [result]=await conn.execute(
      "INSERT INTO attendance_details (user_id,login_timestamp,login_lat_long,is_logged_out) VALUES (?,NOW(),?,0)",
      [req.user.id,String(login_lat_long)]);
    await conn.commit();
    res.json({success:true,attn_id:result.insertId,user_id:req.user.id,login_lat_long,login_date:new Date().toISOString().slice(0,10),message:"Login recorded successfully"});
  } catch(e){await conn.rollback();next(e);} finally{conn.release();}
}
export async function attendanceLogout(req,res,next) {
  try {
    const {logout_lat_long}=req.body||{};
    if(!logout_lat_long) return res.status(400).json({success:false,error:"logout_lat_long is required"});
    const rows=await query(
      "SELECT attn_id FROM attendance_details WHERE user_id=? AND is_logged_out=0 AND DATE(login_timestamp)=CURDATE() ORDER BY login_timestamp DESC LIMIT 1",
      [req.user.id]);
    if(!rows.length) return res.status(404).json({success:false,error:"No active login session found for today"});
    await query("UPDATE attendance_details SET logout_timestamp=NOW(),logout_lat_long=?,is_logged_out=1 WHERE attn_id=?",[String(logout_lat_long),rows[0].attn_id]);
    res.json({success:true,message:"Logout recorded successfully",attn_id:rows[0].attn_id});
  } catch(e){next(e);}
}
