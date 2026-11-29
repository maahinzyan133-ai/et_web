import { query } from "../config/database.js";
export async function getLocation(req,res,next){
  try{
    const {u_id,attn_id}=req.body||{};
    if(!u_id||!attn_id) return res.status(400).json({error:"Missing u_id or attn_id parameter."});
    // Prevent a user from querying another employee's location unless they have an admin role.
    const assignments=await query(
      `SELECT role_id FROM assigned_role WHERE u_id=? AND ass_role_del=0 ORDER BY ass_role_created_at DESC LIMIT 1`,
      [req.user.id]);
    const roleId=Number(assignments[0]?.role_id||0);
    if(Number(u_id)!==req.user.id && ![1].includes(roleId)) return res.status(403).json({error:"Forbidden"});
    const rows=await query("SELECT lat, `long`, TIME(timestamp) AS time FROM track_user_details WHERE u_id=? AND attn_id=? ORDER BY timestamp",[Number(u_id),Number(attn_id)]);
    res.json(rows);
  }catch(e){next(e);}
}
