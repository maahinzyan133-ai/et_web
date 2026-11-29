import { query } from "../config/database.js";
export async function dashboard(req,res,next){
  try{
    const rows=await query(
      `SELECT u.u_id,u.u_fname,u.u_mname,u.u_lname,u.u_email,u.u_mob,
       u.u_city,u.u_state,u.u_country,u.u_zip_code,u.u_street_addr,u.u_pro_img,
       (SELECT COUNT(*) FROM attendance_details a WHERE a.user_id=u.u_id
        AND a.is_logged_out=0 AND DATE(a.login_timestamp)<CURDATE()) AS not_logged_out_count
       FROM user_details u WHERE u.u_id=?`,[req.user.id]);
    if(!rows.length) return res.status(404).json({status:"error",message:"User not found"});
    res.json({status:"success",message:"Dashboard data fetched successfully",data:rows[0]});
  }catch(e){next(e);}
}
