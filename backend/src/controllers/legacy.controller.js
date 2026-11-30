import { query } from '../config/database.js';
import { hashPassword, isLegacyMd5Hash, verifyPassword } from './auth.controller.js';

const pick = (obj, ...keys) => { for (const k of keys) if (obj?.[k] !== undefined && obj[k] !== null && obj[k] !== '') return obj[k]; return null; };
const uid = req => Number(req.user?.id || pick(req.body,'u_id','user_id') || pick(req.query,'u_id','user_id'));
const num = v => Number.isFinite(Number(v)) ? Number(v) : null;
const text = v => v == null ? null : String(v).trim();
const ok = (res,data,message='Success') => res.json({success:true,status:'success',message,data});
const bad = (res,message='Invalid request',status=400) => res.status(status).json({success:false,status:'error',message});
const ADMIN_ROLE_ID = 1;
const ADMIN_ROLE_NAME = 'Administrator';
const roleOptions = async () => {
  const rows = await query(
    "SELECT role_id,CASE WHEN role_id=1 THEN 'Administrator' ELSE role_name END AS role_name FROM user_role WHERE COALESCE(role_is_del,0)=0 AND COALESCE(role_active,1)=1 ORDER BY role_name"
  );
  return rows.map(role => ({ value: role.role_id, label: role.role_name }));
};
const ensureAdministratorRole = async () => {
  const rows = await query('SELECT role_id FROM user_role WHERE role_id=? LIMIT 1', [ADMIN_ROLE_ID]);
  if (rows.length) {
    await query(
      "UPDATE user_role SET role_name='Administrator',role_parent=0,role_active=1,role_is_del=0,updated_at=NOW() WHERE role_id=?",
      [ADMIN_ROLE_ID]
    );
    return;
  }
  await query(
    "INSERT INTO user_role (role_id,role_name,role_parent,created_at,updated_at,role_active,role_is_del) VALUES (?,'Administrator',0,NOW(),NOW(),1,0)",
    [ADMIN_ROLE_ID]
  );
};
const usersForRole = async roleId => {
  const rows = await query(
    `SELECT ud.u_id,TRIM(CONCAT_WS(' ',ud.u_fname,NULLIF(ud.u_mname,''),ud.u_lname)) AS name
     FROM user_details ud
     JOIN assigned_role ar ON ar.u_id=ud.u_id AND ar.ass_role_del=0
     JOIN user_role ur ON ur.role_id=ar.role_id AND COALESCE(ur.role_is_del,0)=0
     WHERE ar.role_id=? AND COALESCE(ud.u_is_del,0)=0 AND COALESCE(ud.u_active,1)=1
     ORDER BY ud.u_fname,ud.u_lname`,
    [roleId]
  );
  return rows.map(user => ({ id: user.u_id, u_id: user.u_id, name: user.name }));
};
const adminCheck = async req => {
  const rows=await query('SELECT 1 AS is_admin FROM assigned_role WHERE u_id=? AND role_id=? AND ass_role_del=0 LIMIT 1',[uid(req),ADMIN_ROLE_ID]);
  return rows.length>0;
};
const teamAttendanceCheck = async req => {
  const rows=await query('SELECT role_id FROM assigned_role WHERE u_id=? AND ass_role_del=0 ORDER BY ass_role_created_at DESC LIMIT 1',[uid(req)]);
  return [1,2,3,4,6,8].includes(Number(rows[0]?.role_id));
};

// Compatibility controller for endpoints retained during the migration. All implementation is JavaScript.
export async function legacyEndpoint(req,res,next){
  let ep=req.params?.endpoint || req.path.split('/').pop();
  const cleanAliases={
    'auth':'auth','login':'login','logout':'logout','check-login':'check_login',
    'dashboard':'dashboard','break-check':'break_check','break-info':'break_info',
    'break-start':'break_start','break-end':'break_end',
    'attendance-login':'user_attendance_login','attendance-logout':'user_attendance_logout',
    'get-location':'get_location','profile-image':'profile_image_handler',
    'leaves-add':'add_leaves','leaves-all':'all-leaves','leaves-manage':'manage_leaves','leaves-mine':'my-leaves',
    'leaves-approve':'approve_reject_leaves','expenses-add':'add_expense','expenses-all':'all-expense',
    'expenses-mine':'my-expenses','expenses-manage':'manage_expense','expenses-approve':'approve_reject_expense',
    'requisitions-add':'add_requisition','requisitions-all':'all-requisition','requisitions-mine':'my-requisitions',
    'requisitions-manage':'manage_requisitions','requisitions-approve':'approve_reject_requisitions',
    'work-reports-add':'add_work_report','work-reports-all':'get_all_work_reports','work-reports-mine':'get_my_work_reports',
    'projects-add':'add_project','projects-mine':'get_user_projects','project-details':'get_project_details',
    'project-users':'users_under_project','project-roles':'project_role_fetcher','expense-types':'expense_types',
    'attendance-range':'attendance_in_range','attendance-under-user':'attendance_under_user',
    'attendance-details':'attendance_details_downloader','punch-location':'fetch_punch_location',
    'users-all':'user_details','users-count':'user_count','users-roles':'user_roles','users-save':'user_save',
    'users-delete':'user_delete','users-toggle-status':'toggle_user_status','users-update-role':'update_user_role',
    'profile-update':'update_profile','role-form':'role_form','role-expense':'role_expense_api',
    'expense-capping':'capping_amount_api','expense-capping-update':'user_expense_amount_change_api',
    'analytics-admin':'admin_analytics','analytics-user':'fetch_analytics','cash-calculator':'cash_calculator',
    'reports-expense':'expense_report','reports-expense-download':'expense_report_download',
    'reports-requisition':'requisition_report','reports-requisition-download':'requisition_report_download',
    'reports-attendance':'attendance_details_downloader','requisitions-range':'requisition_in_range',
    'users':'user_details','users-role':'user_roles','roles':'user_roles',
    'leaves':'all-leaves','leave-requests':'manage_leaves','leave-request':'add_leaves',
    'expenses':'all-expense','expense':'add_expense','expense-requests':'manage_expense',
    'requisitions':'all-requisition','requisition':'add_requisition',
    'work-reports':'get_all_work_reports','work-report':'add_work_report',
    'projects':'get_user_projects','project':'get_project_details',
    'attendance':'attendance_in_range','attendance-punches':'attendance_under_user',
    'reports':'user_report_download','profile':'dashboard'
  };
  ep=cleanAliases[ep]||ep;
  const b={...(req.query||{}),...(req.body||{})};
  const me=uid(req);
  try {
    switch(ep){
      case 'profile_image_handler': {
        const target=num(pick(b,'user_id','u_id'))||me; if(target!==me&&!await adminCheck(req)) return bad(res,'Forbidden',403);
        const rows=await query('SELECT u_pro_img FROM user_details WHERE u_id=? AND COALESCE(u_is_del,0)=0',[target]);
        if(!rows.length) return bad(res,'No user found with the given ID',404);
        return rows[0].u_pro_img?res.json({u_pro_img:rows[0].u_pro_img}):res.json({message:'No profile image found for the given user ID'});
      }
      case 'get_user_details': case 'get_employees': case 'user_details': case 'user_details_map_view': case 'user_form': {
        const id=num(pick(b,'u_id','user_id'));
        if (ep==='user_details' && !await adminCheck(req) && id!==me) return bad(res,'Admin permission required',403);
        const rows=id?await query(
          `SELECT u.u_id,u.user_id,u.u_fname,u.u_mname,u.u_lname,TRIM(CONCAT_WS(' ',NULLIF(u.u_fname,''),NULLIF(u.u_mname,''),NULLIF(u.u_lname,''))) AS user,u.u_gender,u.u_email,u.u_mob,u.u_city,u.u_state,u.u_country,u.u_zip_code,u.u_street_addr,u.u_organization,u.u_pro_img,u.u_cv,u.u_active,
             (SELECT CASE WHEN ar.role_id=1 THEN 'Administrator' ELSE ur.role_name END FROM assigned_role ar JOIN user_role ur ON ur.role_id=ar.role_id
              WHERE ar.u_id=u.u_id AND ar.ass_role_del=0 ORDER BY ar.ass_role_created_at DESC LIMIT 1) AS role_name
           FROM user_details u WHERE u.u_id=? AND COALESCE(u.u_is_del,0)=0`,
          [id]
        ):await query(
          `SELECT u.u_id,u.user_id,u.u_fname,u.u_mname,u.u_lname,TRIM(CONCAT_WS(' ',NULLIF(u.u_fname,''),NULLIF(u.u_mname,''),NULLIF(u.u_lname,''))) AS user,u.u_gender,u.u_email,u.u_mob,u.u_city,u.u_state,u.u_country,u.u_zip_code,u.u_street_addr,u.u_organization,u.u_pro_img,u.u_cv,u.u_created_at,u.u_active,
             (SELECT CASE WHEN ar.role_id=1 THEN 'Administrator' ELSE ur.role_name END FROM assigned_role ar JOIN user_role ur ON ur.role_id=ar.role_id
              WHERE ar.u_id=u.u_id AND ar.ass_role_del=0 ORDER BY ar.ass_role_created_at DESC LIMIT 1) AS role_name,
             (SELECT a.is_logged_out FROM attendance_details a WHERE a.user_id=u.u_id ORDER BY a.login_timestamp DESC LIMIT 1) AS is_logged_out,
             (SELECT a.login_timestamp FROM attendance_details a WHERE a.user_id=u.u_id ORDER BY a.login_timestamp DESC LIMIT 1) AS most_recent_login
           FROM user_details u WHERE COALESCE(u.u_is_del,0)=0
           ORDER BY u.u_id DESC LIMIT 500`
        );
        if (ep==='user_details' || ep==='get_employees') return res.json(rows);
        return ok(res,rows,'User details fetched');
      }
      case 'get_all_user_ids': {
        const rows=await query('SELECT u_id,user_id FROM user_details WHERE COALESCE(u_is_del,0)=0 ORDER BY u_id'); return ok(res,rows);
      }
      case 'user_count': {
        const rows=await query('SELECT COUNT(*) AS user_count FROM user_details WHERE COALESCE(u_is_del,0)=0'); return ok(res,rows[0]);
      }
      case 'user_roles': {
        const rows=await query("SELECT role_id,CASE WHEN role_id=1 THEN 'Administrator' ELSE role_name END AS role_name,role_parent,role_active FROM user_role WHERE COALESCE(role_is_del,0)=0 ORDER BY role_name"); return res.json(rows);
      }
      case 'user_role_fetcher': {
        const target=num(pick(b,'user_id','u_id'))||me;
        if(target!==me&&!await adminCheck(req)) return bad(res,'Forbidden',403);
        const rows=await query(
          `SELECT ur.role_id,CASE WHEN ur.role_id=1 THEN 'Administrator' ELSE ur.role_name END AS role_name FROM assigned_role ar
           JOIN user_role ur ON ur.role_id=ar.role_id
           WHERE ar.u_id=? AND ar.ass_role_del=0 AND COALESCE(ur.role_is_del,0)=0
           ORDER BY ar.ass_role_created_at DESC LIMIT 1`,
          [target]
        );
        return res.json({role_id:rows[0]?.role_id??null,role_name:rows[0]?.role_name??null});
      }
      case 'role_form': {
        if(!await adminCheck(req)) return bad(res,'Admin permission required',403);
        const id=num(pick(b,'role_id')), name=text(pick(b,'role_name'));
        if(!name) return bad(res,'role_name is required');
        if(id===ADMIN_ROLE_ID) return bad(res,'The Administrator role is protected',409);
        if(id){
          const exists=await query('SELECT role_id FROM user_role WHERE role_id=?',[id]);
          if(exists.length) return bad(res,'Role ID already exists; existing roles cannot be overwritten',409);
        }
        await ensureAdministratorRole();
        const roleData=[name,num(pick(b,'role_parent'))||0,num(pick(b,'role_active'))??1,num(pick(b,'role_is_del'))||0];
        const result=id
          ? await query('INSERT INTO user_role (role_id,role_name,role_parent,created_at,updated_at,role_active,role_is_del) VALUES (?,?,?,NOW(),NOW(),?,?)',[id,...roleData])
          : await query('INSERT INTO user_role (role_name,role_parent,created_at,updated_at,role_active,role_is_del) VALUES (?,?,NOW(),NOW(),?,?)',roleData);
        return ok(res,{role_id:id||result.insertId},'Role saved');
      }
      case 'user_save': case 'add_users': case 'user_form_save': {
        if(!await adminCheck(req)) return bad(res,'Admin permission required',403);
        const files=req.files||[];
        const profileImage=files.find(file=>file.fieldname==='profile_image');
        const cv=files.find(file=>file.fieldname==='cv');
        const id=num(pick(b,'u_id')||req.params?.id);
        const fields=['u_fname','u_mname','u_lname','u_email','u_mob','u_city','u_state','u_country','u_organization','u_pro_img','u_cv','u_active'];
        if(id){
          Object.assign(b,{
            u_fname:pick(b,'u_fname','first_name'),
            u_mname:pick(b,'u_mname','middle_name'),
            u_lname:pick(b,'u_lname','last_name'),
            u_email:pick(b,'u_email','email'),
            u_mob:pick(b,'u_mob','mobile'),
            u_pro_img:profileImage?`uploads/${profileImage.filename}`:pick(b,'u_pro_img','profile_image'),
            u_cv:cv?`uploads/${cv.filename}`:pick(b,'u_cv','cv'),
          });
          const sets=fields.filter(k=>b[k]!==undefined).map(k=>`${k}=?`); const vals=fields.filter(k=>b[k]!==undefined).map(k=>b[k]);
          if(sets.length){await query(`UPDATE user_details SET ${sets.join(',')},u_updated_at=NOW() WHERE u_id=?`,[...vals,id]);}
          const role=num(pick(b,'role_id')); if(role){await query('INSERT INTO assigned_role (u_id,role_id,ass_role_del,ass_role_created_at) VALUES (?,?,0,NOW()) ON DUPLICATE KEY UPDATE role_id=VALUES(role_id),ass_role_del=0',[id,role]);}
          return ok(res,{u_id:id},'User updated');
        }
        const userId=text(pick(b,'user_id'));
        const firstName=text(pick(b,'u_fname','first_name'));
        const email=text(pick(b,'u_email','email'));
        const pass=text(b.u_pass||b.password);
        if(!userId||!firstName||!email||!pass) return bad(res,'user_id, first_name, email and password are required');
        Object.assign(b,{
          u_mname:pick(b,'u_mname','middle_name')||'',
          u_lname:pick(b,'u_lname','last_name')||'',
          u_email:email,
          u_mob:pick(b,'u_mob','mobile')||null,
          u_gender:pick(b,'u_gender','gender')||null,
          u_city:pick(b,'u_city','city')||null,
          u_state:pick(b,'u_state','state')||null,
          u_country:pick(b,'u_country','country')||null,
          u_pro_img:profileImage?`uploads/${profileImage.filename}`:null,
          u_cv:cv?`uploads/${cv.filename}`:null,
        });
        const hashed=await hashPassword(pass);
        const result=await query('INSERT INTO user_details (user_id,u_fname,u_mname,u_lname,u_email,u_mob,u_pass,u_gender,u_city,u_state,u_country,u_organization,u_pro_img,u_cv,u_active,u_is_del,u_created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0,NOW())',[userId,firstName,b.u_mname,b.u_lname,email,b.u_mob,hashed,b.u_gender,b.u_city,b.u_state,b.u_country,pick(b,'u_organization','organization'),b.u_pro_img,b.u_cv,Number(pick(b,'u_active','active')??1)]);
        let role=num(pick(b,'role_id'));
        const roleName=text(pick(b,'role_name'));
        if(!role&&roleName){const roles=await query('SELECT role_id FROM user_role WHERE role_name=? AND COALESCE(role_is_del,0)=0 LIMIT 1',[roleName]);role=Number(roles[0]?.role_id)||null;}
        if(role) await query('INSERT INTO assigned_role (u_id,role_id,ass_role_del,ass_role_created_at) VALUES (?,?,0,NOW())',[result.insertId,role]);
        return ok(res,{u_id:result.insertId},'User created');
      }
      case 'user_delete': {
        if(!await adminCheck(req)) return bad(res,'Admin permission required',403);
        const id=num(pick(b,'u_id','user_id')); if(!id) return bad(res,'u_id is required');
        await query('UPDATE user_details SET u_is_del=1,u_updated_at=NOW() WHERE u_id=?',[id]); return ok(res,{u_id:id},'User deactivated');
      }
      case 'active_status': {
        if(!await adminCheck(req)) return bad(res,'Admin permission required',403);
        const rows=await query(`SELECT ud.u_id,ud.user_id,ud.u_fname,ud.u_mname,ud.u_lname,ud.u_gender,ud.u_email,ud.u_mob,ud.u_cv,ud.u_created_at,ud.u_updated_at,ud.u_active,ad.is_logged_out,ad.login_timestamp AS most_recent_login FROM user_details ud INNER JOIN attendance_details ad ON ad.user_id=ud.u_id AND ad.login_timestamp=(SELECT MAX(ad2.login_timestamp) FROM attendance_details ad2 WHERE ad2.user_id=ad.user_id) WHERE COALESCE(ud.u_is_del,0)=0 ORDER BY ad.login_timestamp DESC`); return ok(res,rows);
      }
      case 'toggle_user_status': {
        if(!await adminCheck(req)) return bad(res,'Admin permission required',403);
        const id=num(pick(b,'u_id','user_id')); if(!id) return bad(res,'u_id is required');
        const status=Number(pick(b,'u_active','status'))?1:0; await query('UPDATE user_details SET u_active=?,u_updated_at=NOW() WHERE u_id=?',[status,id]); return ok(res,{u_id:id,u_active:status},'User status updated');
      }
      case 'update_user_role': {
        if(!await adminCheck(req)) return bad(res,'Admin permission required',403);
        const id=num(pick(b,'u_id','user_id')), role=num(pick(b,'role_id')); if(!id||!role) return bad(res,'u_id and role_id are required');
        await query('INSERT INTO assigned_role (u_id,role_id,ass_role_del,ass_role_created_at) VALUES (?,?,0,NOW()) ON DUPLICATE KEY UPDATE role_id=VALUES(role_id),ass_role_del=0',[id,role]); return ok(res,{u_id:id,role_id:role},'Role updated');
      }
      case 'update_profile': case 'profile_user_info_changer': {
        const fields=['u_email','u_mob','u_street_addr','u_city','u_state','u_country','u_zip_code','u_pro_img'];
        const sets=fields.filter(k=>b[k]!==undefined).map(k=>`${k}=?`), vals=fields.filter(k=>b[k]!==undefined).map(k=>b[k]);
        if(!sets.length) return bad(res,'No profile fields supplied');
        await query(`UPDATE user_details SET ${sets.join(',')},u_updated_at=NOW() WHERE u_id=?`,[...vals,me]); return ok(res,{u_id:me},'Profile updated');
      }
      case 'get_user_projects': case 'get_project_details': case 'users_under_project': case 'project_role_fetcher': {
        const project=num(pick(b,'project_id','expense_type_id'));
        if(ep==='project_role_fetcher') return ok(res,await query('SELECT proj_role_id,role_name,role_id FROM project_roles ORDER BY role_name'));
        if(ep==='get_user_projects'){
          const target=num(pick(b,'user_id','u_id'))||me;
          if(target!==me&&!await adminCheck(req)){
            const sharedProjects=await query(
              `SELECT 1 FROM project_assignments mine
               JOIN project_assignments theirs ON theirs.expense_type_id=mine.expense_type_id
               WHERE mine.u_id=? AND theirs.u_id=? LIMIT 1`,
              [me,target]
            );
            if(!sharedProjects.length) return bad(res,'Forbidden',403);
          }
          const projects=await query(
            `SELECT p.expense_type_id AS project_id,p.expense_type_name AS project_name,
               CASE WHEN COALESCE(p.expense_type_is_active,1)=1 THEN 'Ongoing' ELSE 'Complete' END AS status,
               NULL AS start_date,NULL AS end_date
             FROM project_assignments pa
             JOIN expense_types p ON p.expense_type_id=pa.expense_type_id
             WHERE pa.u_id=? AND COALESCE(p.expense_type_is_active,1)=1
             GROUP BY p.expense_type_id,p.expense_type_name,p.expense_type_is_active
             ORDER BY p.expense_type_name`,
            [target]
          );
          return res.json({success:true,status:'success',projects,data:projects});
        }
        if(!project){
          if(!await adminCheck(req)){
            const ownProjects=await query(
              'SELECT 1 FROM project_assignments WHERE u_id=? LIMIT 1',
              [me]
            );
            if(!ownProjects.length) return res.json({success:true,status:'success',projects:[],data:[]});
          }
          const rows=await query(
            `SELECT expense_type_id AS project_id,expense_type_name AS project_name,
               CASE WHEN COALESCE(expense_type_is_active,1)=1 THEN 'Ongoing' ELSE 'Complete' END AS status,
               NULL AS start_date,NULL AS end_date
             FROM expense_types ORDER BY expense_type_name`
          );
          return res.json({success:true,status:'success',projects:rows,data:rows});
        }
        const projectRows=await query(
          `SELECT expense_type_id AS project_id,expense_type_name AS project_name,
             CASE WHEN COALESCE(expense_type_is_active,1)=1 THEN 'Ongoing' ELSE 'Complete' END AS status,
             NULL AS start_date,NULL AS end_date
           FROM expense_types WHERE expense_type_id=? LIMIT 1`,
          [project]
        );
        if(!projectRows.length) return bad(res,'Project not found',404);
        if(!await adminCheck(req)){
          const membership=await query(
            'SELECT 1 FROM project_assignments WHERE expense_type_id=? AND u_id=? LIMIT 1',
            [project,me]
          );
          if(!membership.length) return bad(res,'Forbidden',403);
        }
        const teamMembers=await query(
          `SELECT ud.u_id AS user_id,ud.u_id,ud.user_id AS employee_id,
             TRIM(CONCAT_WS(' ',ud.u_fname,NULLIF(ud.u_mname,''),ud.u_lname)) AS full_name,
             ud.u_email AS email,ud.u_mob AS mobile,pr.role_name AS role
           FROM project_assignments pa
           JOIN user_details ud ON ud.u_id=pa.u_id AND COALESCE(ud.u_is_del,0)=0
           LEFT JOIN project_roles pr ON pr.proj_role_id=pa.proj_role_id
           WHERE pa.expense_type_id=? ORDER BY ud.u_fname,ud.u_lname`,
          [project]
        );
        if(ep==='users_under_project') return res.json({success:true,status:'success',data:teamMembers,users:teamMembers});
        const projectDetails={...projectRows[0],assigned_users:teamMembers,team_members:teamMembers};
        return res.json({success:true,status:'success',project_details:projectDetails,data:projectDetails});
      }
      case 'add_project': {
        if(!await adminCheck(req)) return bad(res,'Admin permission required',403);
        const name=text(pick(b,'project_name','expense_type_name')); if(!name) return bad(res,'project_name is required');
        const r=await query('INSERT INTO expense_types (expense_type_name,created_by,expense_type_is_active) VALUES (?,?,1)',[name,me]);
        const employees=Array.isArray(b.assigned_employees)?b.assigned_employees:[];
        for(const employee of employees){
          const employeeId=num(employee.u_id||employee.user_id); const roleName=text(employee.role||employee.role_name);
          if(!employeeId) continue;
          let roleId=null;
          if(roleName){const roles=await query('SELECT proj_role_id FROM project_roles WHERE role_name=? LIMIT 1',[roleName]);
            if(roles.length) roleId=roles[0].proj_role_id; else {const role=await query('INSERT INTO project_roles (role_name) VALUES (?)',[roleName]);roleId=role.insertId;}}
          await query('INSERT INTO project_assignments (expense_type_id,u_id,role_id,proj_role_id,assigned_by) VALUES (?,?,?,?,?)',[r.insertId,employeeId,roleId,roleId,me]);
        }
        return ok(res,{project_id:r.insertId,project_name:name,assigned_count:employees.length},'Project created');
      }
      case 'expense_types': case 'expense_types_fetcher': case 'get_expense_types': {
        if(req.method==='POST'){
          if(!await adminCheck(req)) return bad(res,'Admin permission required',403);
          const name=text(pick(b,'expense_type_name')); if(!name) return bad(res,'expense_type_name is required');
          const r=await query('INSERT INTO expense_types (expense_type_name,created_by,expense_type_is_active) VALUES (?,?,1)',[name,me]); return ok(res,{id:r.insertId},'Expense type created');
        }
        if(req.method==='PUT'){
          if(!await adminCheck(req)) return bad(res,'Admin permission required',403);
          const id=num(pick(b,'expense_type_id')); if(!id) return bad(res,'expense_type_id is required');
          await query('UPDATE expense_types SET expense_type_name=COALESCE(?,expense_type_name),expense_type_is_active=COALESCE(?,expense_type_is_active),expense_type_updated_at=NOW() WHERE expense_type_id=?',[text(b.expense_type_name),b.expense_type_is_active===undefined?null:Number(b.expense_type_is_active),id]); return ok(res,{expense_type_id:id},'Expense type updated');
        }
        const rows=await query('SELECT expense_type_id,COALESCE(expense_type_name,expense_type,type_name) AS expense_type_name,expense_type_is_active FROM expense_types WHERE COALESCE(expense_type_is_active,status,1)=1 ORDER BY expense_type_name');
        if(ep==='expense_types_fetcher'||ep==='get_expense_types') return res.json(rows);
        return ok(res,rows);
      }
      case 'user_attendance': {
        const requestedTarget=num(pick(b,'u_id','user_id','userId'));
        const target=requestedTarget||me;
        const canViewTeam=await teamAttendanceCheck(req);
        if(requestedTarget&&target!==me&&!canViewTeam) return bad(res,'Forbidden',403);
        if(requestedTarget){
          const from=text(pick(b,'from_date','start_date','date_from'));
          const to=text(pick(b,'to_date','end_date','date_to'));
          let sql=`SELECT attn_id,user_id,DATE(login_timestamp) AS attendance_date,'present' AS attn_status,
                     TIME(login_timestamp) AS check_in,TIME(logout_timestamp) AS check_out,
                     login_lat_long AS attn_location,login_timestamp,logout_timestamp
                   FROM attendance_details WHERE user_id=?`;
          const args=[target];
          if(from){sql+=' AND DATE(login_timestamp)>=?';args.push(from);}
          if(to){sql+=' AND DATE(login_timestamp)<=?';args.push(to);}
          sql+=' ORDER BY login_timestamp DESC LIMIT 1000';
          const attendance=await query(sql,args);
          return res.json({success:true,status:'success',summary:[],attendance,data:attendance});
        }
        if(!canViewTeam) return bad(res,'Attendance permission required',403);
        const summary=await query(
          `SELECT u.u_id AS user_id,
             TRIM(CONCAT_WS(' ',u.u_fname,NULLIF(u.u_mname,''),u.u_lname)) AS user_name,
             COALESCE((SELECT r.role_name FROM assigned_role ar
               JOIN user_role r ON r.role_id=ar.role_id
               WHERE ar.u_id=u.u_id AND ar.ass_role_del=0
               ORDER BY ar.ass_role_created_at DESC LIMIT 1),'') AS role_name,
             (SELECT COUNT(DISTINCT DATE(a.login_timestamp))
               FROM attendance_details a WHERE a.user_id=u.u_id) AS present_days,
             (SELECT COUNT(DISTINCT CASE
               WHEN LOWER(COALESCE(a.attendance_status,a.status,''))='absent'
               THEN DATE(COALESCE(a.login_timestamp,a.login_time,a.in_time,a.date,a.attendance_date,a.attn_date))
             END) FROM attendance_details a WHERE a.user_id=u.u_id) AS absent_days,
             (SELECT MAX(a.login_timestamp)
               FROM attendance_details a WHERE a.user_id=u.u_id) AS last_attendance
           FROM user_details u
           WHERE COALESCE(u.u_is_del,0)=0
           ORDER BY u.u_fname,u.u_lname`
        );
        return res.json({success:true,status:'success',summary,attendance:[],data:summary});
      }
      case 'fetchattendance': case 'fetchAttendance': case 'mobile_fetchattendance': case 'attendance_under_user': case 'userattendance': case 'view-attendance-report': case 'attendance_in_range': case 'attendance_details_downloader': {
        const target=num(pick(b,'u_id','user_id','userId'))||me; if(target!==me && !await adminCheck(req)) return bad(res,'Forbidden',403);
        const from=text(pick(b,'from_date','start_date','date_from')), to=text(pick(b,'to_date','end_date','date_to'));
        let sql='SELECT * FROM attendance_details WHERE user_id=?'; const args=[target];
        if(from){sql+=' AND DATE(login_timestamp)>=?';args.push(from);} if(to){sql+=' AND DATE(login_timestamp)<=?';args.push(to);}
        sql+=' ORDER BY login_timestamp DESC LIMIT 1000'; const rows=await query(sql,args);
        const holidays=await query('SELECT holiday_date,holiday_name FROM holidays ORDER BY holiday_date');
        return res.json({success:true,status:'success',attendance:rows,data:rows,holidays});
      }
      case 'track-user': {
        const roleName=text(pick(b,'role_name')); if(!roleName) return bad(res,'role_name is required');
        const rows=await query('SELECT ur.role_id,ur.role_name,ad.attn_id FROM user_role ur LEFT JOIN assigned_role ar ON ur.role_id=ar.role_id LEFT JOIN user_details ud ON ar.u_id=ud.u_id LEFT JOIN attendance_details ad ON ud.user_id=ad.user_id WHERE ur.role_name=?',[roleName]); return ok(res,rows);
      }
      case 'my-leaves': case 'all-leaves': case 'manage_leaves': {
        const isAdmin=await adminCheck(req); const target=isAdmin&&b.u_id?num(b.u_id):me;
        const rows=await query(`SELECT l.*,u.u_fname,u.u_mname,u.u_lname FROM leave_track_details l LEFT JOIN user_details u ON u.u_id=l.leave_track_created_by ${isAdmin&&ep!=='my-leaves'?'':'WHERE l.leave_track_created_by=?'} ORDER BY l.leave_track_created_at DESC LIMIT 500`,isAdmin&&ep!=='my-leaves'?[]:[target]);
        if(ep==='all-leaves'||ep==='manage_leaves') return res.json(rows);
        return ok(res,rows);
      }
      case 'add_leaves': case 'add-leaves1': case 'submit-leave': case 'leave-api': {
        if(req.method==='GET'){
          if(String(b.fetch_roles).toLowerCase()==='true') return res.json({status:'success',roles:await roleOptions()});
          const roleId=num(pick(b,'role_id'));
          if(roleId) return res.json({status:'success',users:await usersForRole(roleId)});
          return bad(res,'A leave lookup action is required',400);
        }
        const title=text(pick(b,'leave_title','title','leave_type')); const from=text(pick(b,'leave_from_date','from_date','start_date')); const to=text(pick(b,'leave_to_date','to_date','end_date'));
        if(!title||!from||!to) return bad(res,'leave_title, leave_from_date and leave_to_date are required');
        const r=await query('INSERT INTO leave_track_details (leave_title,leave_ground,leave_from_date,leave_to_date,leave_comment,leave_track_submitted_to,leave_track_created_by,leave_track_status,leave_track_created_at) VALUES (?,?,?,?,?,?,?,\'pending\',NOW())',[title,text(pick(b,'leave_ground','reason'))||'',from,to,text(pick(b,'leave_comment','comment'))||'',num(pick(b,'leave_track_submitted_to','submitted_to')),me]);
        const docs=Array.isArray(b.documents)?b.documents:[];
        const files=req.files||[];
        for(const doc of docs) await query('INSERT INTO leave_track_documents (leave_id,doc_name,doc_file_url,doc_file_created_at) VALUES (?,?,?,NOW())',[r.insertId,text(doc.doc_name||doc.name)||'attachment',text(doc.doc_file_url||doc.url)||'']);
        for(const file of files) await query('INSERT INTO leave_track_documents (leave_id,doc_name,doc_file_url,doc_file_created_at) VALUES (?,?,?,NOW())',[r.insertId,file.originalname,`uploads/${file.filename}`]);
        return ok(res,{leave_id:r.insertId,documents_saved:docs.length+files.length},'Leave request submitted');
      }
      case 'approve_reject_leaves': {
        if(!await adminCheck(req)) return bad(res,'Admin permission required',403);
        const id=num(pick(b,'leave_id')); const status=text(pick(b,'leave_track_status','status')); if(!id||!['approved','rejected','pending'].includes((status||'').toLowerCase())) return bad(res,'leave_id and valid status are required');
        await query('UPDATE leave_track_details SET leave_track_status=?,leave_track_approved_rejected_by=?,leave_track_approved_rejected_at=NOW(),leave_track_updated_at=NOW() WHERE leave_id=?',[status,me,id]); return ok(res,{leave_id:id,status},'Leave request updated');
      }
      case 'my-expenses': case 'all-expense': case 'all-expenses': case 'manage_expense': case 'expense_report': {
        if(req.method==='GET'){
          if(String(b.fetch_roles).toLowerCase()==='true') return res.json({status:'success',roles:await roleOptions()});
          const roleId=num(pick(b,'role_id'));
          if(roleId) return res.json({status:'success',users:await usersForRole(roleId)});
          if(String(b.fetch_expense_types).toLowerCase()==='true'){
            const types=await query(
              `SELECT expense_type_id,COALESCE(expense_type_name,expense_type,type_name) AS label
               FROM expense_types WHERE COALESCE(expense_type_is_active,status,1)=1 ORDER BY label`
            );
            return res.json({status:'success',data:types.map(type=>({label:type.label,value:type.expense_type_id}))});
          }
          if(String(b.fetch_expense_heads).toLowerCase()==='true'){
            const heads=await query(
              `SELECT expense_head_id,COALESCE(expense_head_title,head_name,name) AS label
               FROM expense_heads WHERE COALESCE(status,1)=1 ORDER BY label`
            );
            return res.json({status:'success',data:heads.map(head=>({label:head.label,value:head.expense_head_id}))});
          }
        }
        if(ep==='expense_report'&&req.method==='POST'){
          const isAdmin=await adminCheck(req);
          const target=num(pick(b,'creator_id','user_id','u_id'))||me;
          if(target!==me&&!isAdmin) return bad(res,'Forbidden',403);
          const filters=['e.expense_track_created_by=?'];
          const args=[target];
          const from=text(pick(b,'start_date','from_date'));
          const to=text(pick(b,'end_date','to_date'));
          if(from&&to){filters.push('DATE(e.expense_track_created_at) BETWEEN ? AND ?');args.push(from,to);}
          const head=num(pick(b,'expense_type','expense_head_id'));
          if(head){filters.push('d.expense_head_id=?');args.push(head);}
          const rows=await query(
            `SELECT DISTINCT e.*,d.expense_head_id,h.expense_head_title,
               et.expense_type_name
             FROM expense_track_details e
             LEFT JOIN expense_details d ON d.expense_track_id=e.expense_track_id
             LEFT JOIN expense_heads h ON h.expense_head_id=d.expense_head_id
             LEFT JOIN expense_types et ON et.expense_type_id=e.expense_type_id
             WHERE ${filters.join(' AND ')}
             ORDER BY e.expense_track_created_at DESC`,
            args
          );
          return res.json(rows);
        }
        const isAdmin=await adminCheck(req); const target=isAdmin&&b.u_id?num(b.u_id):me;
        const rows=await query(
          `SELECT e.*,e.expense_track_created_at AS expense_date,e.expense_total_amount AS expense_amount,
             e.expense_track_status AS expense_status,et.expense_type_name,
             CONCAT_WS(' ',u.u_fname,NULLIF(u.u_mname,''),u.u_lname) AS created_by_full_name,
             CONCAT_WS(' ',s.u_fname,NULLIF(s.u_mname,''),s.u_lname) AS submitted_to_full_name,
             CONCAT_WS(' ',a.u_fname,NULLIF(a.u_mname,''),a.u_lname) AS approved_rejected_by_full_name
           FROM expense_track_details e
           LEFT JOIN user_details u ON u.u_id=e.expense_track_created_by
           LEFT JOIN user_details s ON s.u_id=e.expense_track_submitted_to
           LEFT JOIN user_details a ON a.u_id=e.expense_track_approved_rejected_by
           LEFT JOIN expense_types et ON et.expense_type_id=e.expense_type_id
           ${isAdmin&&ep!=='my-expenses'?'':'WHERE e.expense_track_created_by=?'}
           ORDER BY e.expense_track_created_at DESC LIMIT 500`,
          isAdmin&&ep!=='my-expenses'?[]:[target]
        );
        const expenseIds=rows.map(row=>Number(row.expense_track_id)).filter(Number.isInteger);
        const details=expenseIds.length?await query(
          `SELECT expense_track_id,expense_head_id,expense_product_name,expense_product_qty,expense_product_unit,
             expense_product_desc,expense_product_photo_path,expense_product_bill_photo_path,expense_product_sl_no,
             expense_product_amount,expense_bill_date
           FROM expense_details WHERE expense_track_id IN (${expenseIds.map(()=>'?').join(',')})
             AND COALESCE(expense_product_is_del,0)=0 ORDER BY expense_detail_id`,
          expenseIds
        ):[];
        const detailMap=new Map();
        for(const detail of details){
          const key=Number(detail.expense_track_id);
          if(!detailMap.has(key)) detailMap.set(key,[]);
          detailMap.get(key).push(detail);
        }
        for(const row of rows) row.expense_details=detailMap.get(Number(row.expense_track_id))||[];
        return res.json(rows);
      }
      case 'requisition_report': {
        if(req.method==='GET'){
          if(String(b.fetch_roles).toLowerCase()==='true') return res.json({status:'success',roles:await roleOptions()});
          const roleId=num(pick(b,'role_id'));
          if(roleId) return res.json({status:'success',users:await usersForRole(roleId)});
          return bad(res,'A requisition report lookup action is required',400);
        }
        const isAdmin=await adminCheck(req);
        const target=num(pick(b,'user_id','u_id'))||me;
        if(target!==me&&!isAdmin) return bad(res,'Forbidden',403);
        const filters=['r.requisition_created_by=?'];
        const args=[target];
        const from=text(pick(b,'start_date','from_date'));
        const to=text(pick(b,'end_date','to_date'));
        if(from&&to){filters.push('DATE(r.requisition_created_at) BETWEEN ? AND ?');args.push(from,to);}
        const rows=await query(
          `SELECT r.*,u.u_fname AS user_first_name,u.u_lname AS user_last_name,
             u.u_email AS user_email,
             CONCAT_WS(' ',s.u_fname,NULLIF(s.u_mname,''),s.u_lname) AS submitted_to_full_name
           FROM expense_requisition_details r
           LEFT JOIN user_details u ON u.u_id=r.requisition_created_by
           LEFT JOIN user_details s ON s.u_id=r.requisition_submitted_to
           WHERE ${filters.join(' AND ')}
           ORDER BY r.requisition_created_at DESC`,
          args
        );
        return res.json({success:true,status:'success',data:rows});
      }
      case 'add_expense': {
        if(req.method==='GET'){
          if(String(b.fetch_roles).toLowerCase()==='true') return res.json({status:'success',roles:await roleOptions()});
          const roleId=num(pick(b,'role_id'));
          if(roleId) return res.json({status:'success',users:await usersForRole(roleId)});
          if(String(b.fetch_expense_types).toLowerCase()==='true'){
            const types=await query(
              `SELECT expense_type_id,COALESCE(expense_type_name,expense_type,type_name) AS label
               FROM expense_types WHERE COALESCE(expense_type_is_active,status,1)=1 ORDER BY label`
            );
            return res.json({status:'success',data:types.map(type=>({label:type.label,value:type.expense_type_id}))});
          }
          if(String(b.fetch_expense_heads).toLowerCase()==='true'){
            const heads=await query(
              `SELECT expense_head_id,COALESCE(expense_head_title,head_name,name) AS label
               FROM expense_heads WHERE COALESCE(status,1)=1 ORDER BY label`
            );
            return res.json({status:'success',data:heads.map(head=>({label:head.label,value:head.expense_head_id}))});
          }
          return bad(res,'An expense lookup action is required',400);
        }
        const title=text(pick(b,'expense_track_title','title')); const amount=num(pick(b,'expense_total_amount','amount','expense_amount'));
        if(!title||amount===null) return bad(res,'expense_track_title and expense_total_amount are required');
        const r=await query('INSERT INTO expense_track_details (expense_track_parent_id,expense_track_root_id,expense_track_title,expense_type_id,expense_total_amount,expense_track_app_rej_remarks,expense_track_created_by,expense_track_submitted_to,expense_track_status,expense_track_created_at) VALUES (0,0,?,?,?,?,?,?,\'pending\',NOW())',[title,num(pick(b,'expense_type_id')),amount,text(pick(b,'expense_track_app_rej_remarks','remarks')),me,num(pick(b,'expense_track_submitted_to','submitted_to'))]);
        await query('UPDATE expense_track_details SET expense_track_id=?,expense_track_root_id=? WHERE id=?',[r.insertId,r.insertId,r.insertId]);
        let items=Array.isArray(b.items)?b.items:[];
        if(!items.length&&b.details){
          try { items=JSON.parse(b.details); } catch { return bad(res,'details must contain valid JSON'); }
        }
        if(!Array.isArray(items)) return bad(res,'details must be an array');
        const files=req.files||[];
        for(const [index,item] of items.entries()){
          const productImage=files.find(file=>file.fieldname===`product_image_${index}`);
          const bill=files.find(file=>file.fieldname===`bill_file_${index}`);
          await query('INSERT INTO expense_details (expense_track_id,expense_head_id,expense_product_name,expense_product_qty,expense_product_unit,expense_product_desc,expense_product_photo_path,expense_product_bill_photo_path,expense_product_sl_no,expense_product_amount,expense_bill_date) VALUES (?,?,?,?,?,?,?,?,?,?,?)',[r.insertId,num(item.expense_head_id),text(item.expense_product_name),num(item.expense_product_qty),text(item.expense_product_unit),text(item.expense_product_desc),productImage?`uploads/${productImage.filename}`:text(item.expense_product_photo_path),bill?`uploads/${bill.filename}`:text(item.expense_product_bill_photo_path),text(item.expense_product_sl_no),num(item.expense_product_amount),text(item.expense_bill_date)]);
        }
        return ok(res,{expense_track_id:r.insertId},'Expense submitted');
      }
      case 'approve_reject_expense': {
        if(!await adminCheck(req)) return bad(res,'Admin permission required',403);
        const id=num(pick(b,'expense_track_id','id')); const status=text(pick(b,'expense_track_status','status')); if(!id||!status) return bad(res,'expense_track_id and status are required');
        await query('UPDATE expense_track_details SET expense_track_status=?,expense_track_approved_rejected_by=?,expense_track_approved_rejected_at=NOW(),expense_track_app_rej_remarks=?,expense_track_updated_at=NOW() WHERE expense_track_id=?',[status,me,text(pick(b,'remarks','expense_track_app_rej_remarks'))||'',id]); return ok(res,{expense_track_id:id,status},'Expense updated');
      }
      case 'my-requisitions': case 'all-requisition': case 'manage_requisitions': {
        const isAdmin=await adminCheck(req); const rows=await query(
          `SELECT r.*,u.u_fname AS user_first_name,u.u_lname AS user_last_name,
             u.u_email AS user_email,
             CONCAT_WS(' ',s.u_fname,NULLIF(s.u_mname,''),s.u_lname) AS submitted_to_full_name
           FROM expense_requisition_details r
           LEFT JOIN user_details u ON u.u_id=r.requisition_created_by
           LEFT JOIN user_details s ON s.u_id=r.requisition_submitted_to
           ${isAdmin&&ep!=='my-requisitions'?'':'WHERE r.requisition_created_by=?'}
           ORDER BY r.requisition_created_at DESC LIMIT 500`,
          isAdmin&&ep!=='my-requisitions'?[]:[me]
        );
        return res.json(rows);
      }
      case 'add_requisition': {
        const title=text(pick(b,'requisition_title','title')); const amount=num(pick(b,'requisition_req_amount','amount')); if(!title||amount===null) return bad(res,'requisition_title and requisition_req_amount are required');
        const r=await query('INSERT INTO expense_requisition_details (requisition_title,requisition_desc,requisition_req_amount,requisition_submitted_to,requisition_created_by,requisition_created_at,requisition_status,requisition_create_lat,requisition_create_long,requisition_date,requisition_root_id) VALUES (?,?,?,?,?,NOW(),NULL,?,?,CURDATE(),0)',[title,text(pick(b,'requisition_desc','description'))||'',amount,num(pick(b,'requisition_submitted_to','submitted_to')),me,num(pick(b,'latitude','lat')),num(pick(b,'longitude','long'))]);
        await query('UPDATE expense_requisition_details SET requisition_id=?,requisition_root_id=? WHERE id=?',[r.insertId,r.insertId,r.insertId]); return ok(res,{requisition_id:r.insertId},'Requisition submitted');
      }
      case 'approve_reject_requisitions': {
        if(!await adminCheck(req)) return bad(res,'Admin permission required',403);
        const id=num(pick(b,'requisition_id','id')); const status=text(pick(b,'requisition_status','status')); if(!id||!status) return bad(res,'requisition_id and status are required');
        await query('UPDATE expense_requisition_details SET requisition_status=?,requisition_approved_rejected_by=?,requisition_approved_rejected_at=NOW(),requisition_updated_at=NOW(),requisition_app_amount=? WHERE requisition_id=?',[status,me,num(pick(b,'requisition_app_amount','approved_amount'))||0,id]); return ok(res,{requisition_id:id,status},'Requisition updated');
      }
      case 'add_work_report': {
        const description=text(pick(b,'work_report_description','description','work_description')); if(!description) return bad(res,'work_report_description is required');
        const r=await query('INSERT INTO work_reports (u_id,user_id,work_report_created_by,work_report_date,date,work_report_title,project_name,work_report_description,work_details,work_report_created_at,created_at) VALUES (?,?,?,?,?,?,?,?,?,NOW(),NOW())',[me,me,me,text(pick(b,'work_report_date','report_date'))||new Date().toISOString().slice(0,10),text(pick(b,'date','work_report_date'))||new Date().toISOString().slice(0,10),text(pick(b,'work_report_title','title'))||'',text(pick(b,'project_name'))||'',description,description]); return ok(res,{report_id:r.insertId},'Work report saved');
      }
      case 'get_my_work_reports': case 'get_all_work_reports': {
        const isAdmin=ep==='get_all_work_reports'&&await adminCheck(req); const rows=await query(`SELECT w.*,u.u_fname,u.u_lname FROM work_reports w LEFT JOIN user_details u ON u.u_id=w.work_report_created_by ${isAdmin?'':'WHERE w.user_id=?'} ORDER BY w.work_report_date DESC LIMIT 500`,isAdmin?[]:[me]);
        return res.json({success:true,status:'success',reports:rows,data:rows});
      }
      case 'device_id': {
        const identify=text(pick(b,'u_identify')), password=text(pick(b,'u_pass')), device=text(pick(b,'device_id'));
        if(!identify||!password||!device) return bad(res,'u_identify, u_pass and device_id are required');
        const users=await query('SELECT * FROM user_details WHERE (u_email=? OR u_mob=?) AND COALESCE(u_is_del,0)=0 LIMIT 1',[identify,identify]);
        if(!users.length||!await verifyPassword(password,users[0].u_pass)) return bad(res,'Invalid login credentials',401);
        const user=users[0]; if(Number(user.u_active)===0) return bad(res,'You are deactivated',403);
        if(isLegacyMd5Hash(user.u_pass)) await query('UPDATE user_details SET u_pass=?,u_updated_at=NOW() WHERE u_id=?',[await hashPassword(password),user.u_id]);
        if(user.device_id && user.device_id!==device) return bad(res,'Login is restricted to the first device used',403);
        if(!user.device_id) await query('UPDATE user_details SET device_id=? WHERE u_id=?',[device,user.u_id]);
        const roles=await query('SELECT role_id FROM assigned_role WHERE u_id=? AND ass_role_del=0 ORDER BY ass_role_created_at DESC LIMIT 1',[user.u_id]);
        return res.json({status:'success',message:'Login successful',data:{userid:user.u_id,useremail:user.u_email,usermob:user.u_mob,userfullname:[user.u_fname,user.u_mname,user.u_lname].filter(Boolean).join(' '),user_city:user.u_city,user_state:user.u_state,user_country:user.u_country,user_zip_code:user.u_zip_code,user_street_address:user.u_street_addr,role_id:roles[0]?.role_id||null,device_id:device}});
      }
      case 'guest_login': {
        const id=num(pick(b,'u_id')), device=text(pick(b,'device_id')); if(!id||!device) return bad(res,'u_id and device_id are required');
        const rows=await query('SELECT device_detail FROM user_details WHERE u_id=? LIMIT 1',[id]); if(!rows.length) return bad(res,'User not found',404);
        const old=rows[0].device_detail; if(!old){await query('UPDATE user_details SET device_detail=? WHERE u_id=?',[device,id]);return ok(res,{u_id:id},'Device registered successfully');}
        if(old===device) return ok(res,{u_id:id},'Device match'); return bad(res,'Device mismatch',403);
      }
      case 'device_auth': {
        const id=num(pick(b,'u_id')); const imei=text(pick(b,'IMEI')); const mac=text(pick(b,'mac_address'));
        if(!id||!imei||!mac) return bad(res,'u_id, IMEI and mac_address are required');
        if(!/^\d{15}$/.test(imei)) return bad(res,'Invalid IMEI'); if(!/^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/.test(mac)) return bad(res,'Invalid MAC address');
        const crypto=await import('node:crypto'); const hash=crypto.createHash('md5').update(imei+mac).digest('hex');
        const rows=await query('SELECT device_detail FROM user_details WHERE u_id=?',[id]); if(!rows.length) return bad(res,'User not found',404);
        const old=rows[0].device_detail; if(!old){await query('UPDATE user_details SET device_detail=? WHERE u_id=?',[hash,id]);return res.json({message:'Device_Registered'});}
        if(old===hash) return res.json({message:'Match_Found'}); return res.status(403).json({message:'User_Already_Has_Registered_Device'});
      }
      case 'new_device_request': {
        if(!await adminCheck(req)) return bad(res,'Admin permission required',403);
        if(text(b.action)==='accept') await query('UPDATE user_details SET new_device_request=0 WHERE new_device_request=1');
        const rows=await query('SELECT u_id,new_device_request FROM user_details ORDER BY u_id'); return ok(res,rows,'Device requests fetched');
      }
      case 'admin_analytics': {
        if(!await adminCheck(req)) return bad(res,'Admin permission required',403);
        const [users]=await query('SELECT COUNT(*) total FROM user_details WHERE COALESCE(u_is_del,0)=0');
        const [attendance]=await query('SELECT COUNT(*) total FROM attendance_details WHERE DATE(login_timestamp)=CURDATE()');
        const [leaves]=await query("SELECT COUNT(*) total FROM leave_track_details WHERE LOWER(COALESCE(leave_track_status,'pending'))='pending'");
        const [expenses]=await query("SELECT COUNT(*) total FROM expense_track_details WHERE LOWER(COALESCE(expense_track_status,'pending'))='pending'");
        return ok(res,{users:users.total,attendance_today:attendance.total,pending_leaves:leaves.total,pending_expenses:expenses.total});
      }
      case 'fetch_analytics': {
        const target=num(pick(b,'user_id','u_id'))||me;
        if(target!==me&&!await adminCheck(req)) return bad(res,'Forbidden',403);
        const today=new Date().toISOString().slice(0,10);
        const startDate=text(pick(b,'startDate','start_date','from_date'))||`${today.slice(0,7)}-01`;
        const endDate=text(pick(b,'endDate','end_date','to_date'))||today;
        if(!/^\d{4}-\d{2}-\d{2}$/.test(startDate)||!/^\d{4}-\d{2}-\d{2}$/.test(endDate)||startDate>endDate){
          return bad(res,'Valid startDate and endDate are required');
        }
        const [stats]=await query(
          `SELECT
             COUNT(DISTINCT CASE
               WHEN LOWER(COALESCE(attendance_status,status,''))<>'absent'
               THEN DATE(COALESCE(login_timestamp,login_time,in_time,date,attendance_date,attn_date))
             END) AS attended_days,
             COUNT(DISTINCT CASE
               WHEN LOWER(COALESCE(attendance_status,status,''))='absent'
               THEN DATE(COALESCE(login_timestamp,login_time,in_time,date,attendance_date,attn_date))
             END) AS absent_days,
             COALESCE(SUM(CASE
               WHEN COALESCE(logout_timestamp,logout_time,out_time) IS NOT NULL
               THEN TIMESTAMPDIFF(MINUTE,COALESCE(login_timestamp,login_time,in_time),
                 COALESCE(logout_timestamp,logout_time,out_time))
               ELSE 0
             END)/60,0) AS total_hours,
             AVG(TIME_TO_SEC(TIME(COALESCE(login_timestamp,login_time,in_time)))) AS average_check_in,
             AVG(TIME_TO_SEC(TIME(COALESCE(logout_timestamp,logout_time,out_time)))) AS average_check_out
           FROM attendance_details
           WHERE user_id=?
             AND DATE(COALESCE(login_timestamp,login_time,in_time,date,attendance_date,attn_date)) BETWEEN ? AND ?`,
          [target,startDate,endDate]
        );
        const attendedDays=Number(stats.attended_days||0);
        const absentDays=Number(stats.absent_days||0);
        const totalHours=Number(stats.total_hours||0);
        const totalDays=attendedDays+absentDays;
        const averageTime=value=>{
          if(value===null||value===undefined) return null;
          const seconds=Math.round(Number(value));
          return `${String(Math.floor(seconds/3600)).padStart(2,'0')}:${String(Math.floor(seconds%3600/60)).padStart(2,'0')}`;
        };
        const data={
          hours:{total:totalHours,daily_average:attendedDays?totalHours/attendedDays:0},
          attendance:{present:attendedDays,absent:absentDays,rate:totalDays?Math.round(attendedDays/totalDays*100):0,trend:'+0%'},
          timings:{average_checkin:averageTime(stats.average_check_in),average_checkout:averageTime(stats.average_check_out)},
          date_range:{start_date:startDate,end_date:endDate}
        };
        return res.json({
          success:true,status:'success',data,
          totalHoursWorked:data.hours.total,dailyAvgWorkHours:data.hours.daily_average,
          attendedDays:data.attendance.present,absentDays:data.attendance.absent,
          attendanceRate:data.attendance.rate,avgCheckInTime:data.timings.average_checkin,
          avgCheckOutTime:data.timings.average_check_out
        });
      }
      case 'cash_calculator': {
        const target=num(pick(b,'user_id','u_id'))||me; if(target!==me&&!await adminCheck(req)) return bad(res,'Forbidden',403);
        const month=text(pick(b,'date'))||new Date().toISOString().slice(0,7); if(!/^\d{4}-\d{2}$/.test(month)) return bad(res,'Invalid date format. Use YYYY-MM');
        const monthStart=`${month}-01`;
        const [credit]=await query("SELECT COALESCE(SUM(requisition_app_amount),0) AS amount FROM expense_requisition_details WHERE requisition_created_by=? AND requisition_approved_rejected_by IS NOT NULL AND requisition_status IN ('1','2')",[target]);
        const [requestedDebit]=await query("SELECT COALESCE(SUM(expense_total_amount),0) AS amount FROM expense_track_details WHERE expense_track_created_by<>? AND expense_track_approved_rejected_by=? AND expense_track_status IN ('1')",[target,target]);
        const [debit]=await query("SELECT COALESCE(SUM(expense_total_amount),0) AS amount FROM expense_track_details WHERE expense_track_created_by=? AND expense_track_approved_rejected_by IS NOT NULL AND expense_track_status IN ('1')",[target]);
        const monthRange=' AND expense_track_created_at>=? AND expense_track_created_at<DATE_ADD(?,INTERVAL 1 MONTH)';
        const [monthlyExpense]=await query(`SELECT COALESCE(SUM(expense_total_amount),0) AS amount FROM expense_track_details WHERE expense_track_created_by=? AND expense_track_approved_rejected_by IS NOT NULL AND expense_track_status IN ('1')${monthRange}`,[target,monthStart,monthStart]);
        const [monthlyExpenseRequests]=await query(`SELECT COALESCE(SUM(expense_total_amount),0) AS amount FROM expense_track_details WHERE expense_track_submitted_to=? AND expense_track_created_by<>? AND expense_track_approved_rejected_by IS NOT NULL AND expense_track_status IN ('1')${monthRange}`,[target,target,monthStart,monthStart]);
        const [monthlyRequisitions]=await query("SELECT COALESCE(SUM(requisition_app_amount),0) AS amount FROM expense_requisition_details WHERE requisition_approved_rejected_by=? AND requisition_approved_rejected_by IS NOT NULL AND requisition_status IN ('1','2') AND requisition_created_at>=? AND requisition_created_at<DATE_ADD(?,INTERVAL 1 MONTH)",[target,monthStart,monthStart]);
        const creditAmount=Number(credit.amount||0),debitAmount=Number(debit.amount||0),requestedDebitAmount=Number(requestedDebit.amount||0);
        return res.json({status:200,message:'Success',data:{cash_in_hand:{cash_in_hand:creditAmount-(debitAmount+requestedDebitAmount),details:{credit_amount:creditAmount,debit_amount:debitAmount,req_debit_amount:requestedDebitAmount}},monthly_analytics:{date:month,expense:Number(monthlyExpense.amount||0),expense_requests:Number(monthlyExpenseRequests.amount||0),requisition_requests:Number(monthlyRequisitions.amount||0)}}});
      }
      case 'capping_amount_api': {
        const target=num(pick(b,'u_id','user_id'))||me;
        if(target!==me&&!await adminCheck(req)) return bad(res,'Forbidden',403);
        const rows=await query('SELECT u_id,total_expense_amount FROM userwise_expense_amount WHERE u_id=? LIMIT 1',[target]);
        if(rows.length) return res.json({success:true,status:'success',data:rows[0],source:'userwise_expense_amount'});
        const role=await query('SELECT ur.role_id,ur.total_expense_amount FROM assigned_role ar JOIN user_role ur ON ar.role_id=ur.role_id WHERE ar.u_id=? AND ar.ass_role_del=0 AND COALESCE(ur.role_is_del,0)=0 ORDER BY ar.ass_role_created_at DESC LIMIT 1',[target]);
        if(!role.length) return bad(res,'No expense cap found for user',404);
        return res.json({success:true,status:'success',data:{u_id:target,total_expense_amount:Number(role[0].total_expense_amount||0)},source:'user_role'});
      }
      case 'role_api': {
        if(!await adminCheck(req)) return bad(res,'Admin permission required',403);
        const roleId=num(pick(b,'role_id'));
        if(!roleId) return bad(res,'role_id is required');
        const rows=await query("SELECT role_id,CASE WHEN role_id=1 THEN 'Administrator' ELSE role_name END AS role_name,role_parent,role_active,total_expense_amount,created_at,updated_at FROM user_role WHERE role_id=?",[roleId]);
        if(!rows.length) return bad(res,'Role not found',404);
        const parent=rows[0].role_parent?await query("SELECT CASE WHEN role_id=1 THEN 'Administrator' ELSE role_name END AS role_name FROM user_role WHERE role_id=?",[rows[0].role_parent]):[];
        return res.json({success:true,data:{...rows[0],parent_role_name:parent[0]?.role_name||null,total_expense_amount:Number(rows[0].total_expense_amount||0)}});
      }
      case 'role_expense_api': {
        if(!await adminCheck(req)) return bad(res,'Admin permission required',403);
        const roleId=num(pick(b,'role_id')),name=text(pick(b,'role_name'));
        const parent=num(pick(b,'role_parent'));
        const active=pick(b,'role_active');
        const amount=pick(b,'total_expense_amount')===null?null:num(pick(b,'total_expense_amount'));
        if(!roleId) return bad(res,'role_id is required');
        if(amount!==null&&(amount<0||amount>100000)) return bad(res,'total_expense_amount must be between 0 and 100000');
        if(roleId===ADMIN_ROLE_ID){
          if(name&&name.toLowerCase()!==ADMIN_ROLE_NAME.toLowerCase()) return bad(res,'The Administrator role name cannot be changed',409);
          await ensureAdministratorRole();
          if(amount!==null) await query('UPDATE user_role SET total_expense_amount=?,updated_at=NOW() WHERE role_id=?',[amount,ADMIN_ROLE_ID]);
          return ok(res,{role_id:ADMIN_ROLE_ID},'Administrator role is protected');
        }
        const exists=await query('SELECT role_id FROM user_role WHERE role_id=?',[roleId]);
        if(!exists.length) {
          if(!name||parent===null) return bad(res,'New roles require role_name and role_parent');
          await query('INSERT INTO user_role (role_id,role_name,role_parent,role_active,total_expense_amount) VALUES (?,?,?,?,?)',[roleId,name,parent,active===null?1:Number(active),amount===null?0:amount]);
        } else {
          await query('UPDATE user_role SET role_name=COALESCE(?,role_name),role_parent=COALESCE(?,role_parent),role_active=COALESCE(?,role_active),total_expense_amount=COALESCE(?,total_expense_amount),updated_at=NOW() WHERE role_id=?',[name,parent,active===null?null:Number(active),amount,roleId]);
        }
        return ok(res,{role_id:roleId},'Role saved');
      }
      case 'user_expense_amount_change_api': {
        if(!await adminCheck(req)) return bad(res,'Admin permission required',403);
        const target=num(pick(b,'u_id','user_id'));
        const amount=num(pick(b,'total_expense_amount'));
        if(!target||amount===null||amount<0||amount>100000) return bad(res,'Valid user ID and amount between 0 and 100000 are required');
        await query('INSERT INTO userwise_expense_amount (u_id,total_expense_amount) VALUES (?,?) ON DUPLICATE KEY UPDATE total_expense_amount=VALUES(total_expense_amount)',[target,amount]);
        return ok(res,{u_id:target,total_expense_amount:amount},'Expense cap updated');
      }
      case 'get_project_expense': {
        const rows=await query(`SELECT p.expense_type_id AS project_id,p.expense_type_name AS project_name,COALESCE(SUM(e.expense_total_amount),0) AS total_expense FROM project_assignments pa JOIN expense_types p ON p.expense_type_id=pa.expense_type_id LEFT JOIN expense_track_details e ON e.expense_type_id=p.expense_type_id WHERE pa.u_id=? GROUP BY p.expense_type_id,p.expense_type_name ORDER BY p.expense_type_name`,[me]);
        return res.json({status:'success',data:rows});
      }
      case 'fetch_punch_location': {
        const target=num(pick(b,'user_id','u_id'))||me;
        if(target!==me&&!await adminCheck(req)) return bad(res,'Forbidden',403);
        const from=text(pick(b,'startDate','start_date')),to=text(pick(b,'endDate','end_date'));
        if(!from||!to) return bad(res,'startDate and endDate are required');
        const rows=await query('SELECT t.u_id,t.attn_id,t.lat,t.`long`,t.timestamp FROM track_user_details t WHERE t.u_id=? AND DATE(t.timestamp) BETWEEN ? AND ? ORDER BY t.timestamp',[target,from,to]);
        return res.json({status:'success',data:rows});
      }
      case 'expense_report_fetcher': {
        const target=num(pick(b,'user_id','u_id'))||me;
        if(target!==me&&!await adminCheck(req)) return bad(res,'Forbidden',403);
        const from=text(pick(b,'start_date','startDate')),to=text(pick(b,'end_date','endDate'));
        if(!from||!to) return bad(res,'start_date and end_date are required');
        const filters=['e.expense_track_created_by=?','DATE(e.expense_track_created_at) BETWEEN ? AND ?'];
        const args=[target,from,to];
        const type=num(pick(b,'expense_type_id')); if(type){filters.push('e.expense_type_id=?');args.push(type);}
        const head=num(pick(b,'expense_head_id')); if(head){filters.push('d.expense_head_id=?');args.push(head);}
        const rows=await query(`SELECT DISTINCT e.*,d.expense_head_id,h.expense_head_title,t.expense_type_name FROM expense_track_details e LEFT JOIN expense_details d ON d.expense_track_id=e.expense_track_id LEFT JOIN expense_heads h ON h.expense_head_id=d.expense_head_id LEFT JOIN expense_types t ON t.expense_type_id=e.expense_type_id WHERE ${filters.join(' AND ')} ORDER BY e.expense_track_created_at DESC`,args);
        return res.json({status:'success',data:rows});
      }
      case 'requisition_in_range': {
        const from=text(pick(b,'start_date','startDate')),to=text(pick(b,'end_date','endDate'));
        if(!from||!to) return bad(res,'start_date and end_date are required');
        const isAdmin=await adminCheck(req);
        const requestedIds=pick(b,'user_ids','userIds');
        const ids=Array.isArray(requestedIds)?requestedIds.map(num).filter(Boolean):[];
        const targetIds=isAdmin&&ids.length?ids:[me];
        const placeholders=targetIds.map(()=>'?').join(',');
        const rows=await query(`SELECT * FROM expense_requisition_details WHERE requisition_created_by IN (${placeholders}) AND DATE(requisition_created_at) BETWEEN ? AND ? ORDER BY requisition_created_at DESC`,[...targetIds,from,to]);
        return res.json({status:'success',data:rows});
      }
      case 'filtered_user_report_download': {
        if(!await adminCheck(req)) return bad(res,'Admin permission required',403);
        const filter=(text(pick(b,'filter'))||'all').toLowerCase();
        if(!['all','present','absent'].includes(filter)) return bad(res,'filter must be all, present, or absent');
        const conditions=['COALESCE(u.u_is_del,0)=0'];
        if(filter==='present'){
          conditions.push('COALESCE(u.u_active,1)=1','a.login_timestamp>=CURDATE()','a.login_timestamp<DATE_ADD(CURDATE(),INTERVAL 1 DAY)','COALESCE(a.is_logged_out,0)=0');
        } else if(filter==='absent'){
          conditions.push(
            'COALESCE(u.u_active,1)=1',
            '(a.login_timestamp IS NULL OR DATE(a.login_timestamp)<>CURDATE() OR COALESCE(a.is_logged_out,0)<>0)'
          );
        }
        const rows=await query(
          `SELECT u.u_id,u.user_id,u.u_fname,u.u_mname,u.u_lname,
             TRIM(CONCAT_WS(' ',NULLIF(u.u_fname,''),NULLIF(u.u_mname,''),NULLIF(u.u_lname,''))) AS user,
             u.u_gender,u.u_email,u.u_mob,u.u_city,u.u_state,u.u_country,u.u_organization,u.u_active,
             (SELECT CASE WHEN ar.role_id=1 THEN 'Administrator' ELSE ur.role_name END
              FROM assigned_role ar JOIN user_role ur ON ur.role_id=ar.role_id
              WHERE ar.u_id=u.u_id AND ar.ass_role_del=0
              ORDER BY ar.ass_role_created_at DESC LIMIT 1) AS role_name,
             a.login_timestamp AS most_recent_login,a.is_logged_out
           FROM user_details u
           LEFT JOIN attendance_details a ON a.user_id=u.u_id
             AND a.login_timestamp=(SELECT MAX(a2.login_timestamp) FROM attendance_details a2 WHERE a2.user_id=u.u_id)
           WHERE ${conditions.join(' AND ')}
           ORDER BY u.u_id DESC LIMIT 2000`
        );
        return ok(res,rows,'Report data generated');
      }
      case 'expense_report_download': case 'download_expense': case 'expense_details_downloader': case 'download_report': case 'user_report_download': case 'requisition_report_download': case 'login_logout_plotter': {
        const table=ep.includes('attendance')||ep==='login_logout_plotter'?'attendance_details':ep.includes('requisition')?'expense_requisition_details':ep.includes('expense')?'expense_track_details':ep.includes('user')?'user_details':'work_reports';
        const owner=table==='attendance_details'?'user_id':table==='expense_requisition_details'?'requisition_created_by':table==='expense_track_details'?'expense_track_created_by':table==='user_details'?'u_id':'work_report_created_by';
        const admin=await adminCheck(req); const rows=admin?await query(`SELECT * FROM ${table} ORDER BY 1 DESC LIMIT 2000`):await query(`SELECT * FROM ${table} WHERE ${owner}=? ORDER BY 1 DESC LIMIT 2000`,[me]);
        res.setHeader('Content-Type','application/json; charset=utf-8'); return ok(res,rows,'Report data generated');
      }
      default: return bad(res,`Endpoint ${ep} is not yet mapped to a verified business operation`,501);
    }
  } catch(err){
    if(err.code==='ER_NO_SUCH_TABLE'||err.code==='ER_BAD_FIELD_ERROR') return res.status(503).json({success:false,status:'database_schema_mismatch',message:'Database schema does not match the supplied legacy source. Reconcile backend/database/schema.sql with the live schema.',code:err.code});
    next(err);
  }
}
