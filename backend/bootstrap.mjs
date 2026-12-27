// Creates the first administrator. Run once: npm run team:bootstrap -- name@company.com "Full Name"
import {pathToFileURL} from "node:url";
import {id,now,openDatabase} from "./db.mjs";
import {legacyRole} from "./lib/roles.mjs";
import {hashPassword,temporaryPassword,validEmail} from "./security.mjs";
export async function createAdministrator(database,{email,name,roles=["admin","hr"]}){
  const password=temporaryPassword(),userId=id("user"),at=now(),hash=await hashPassword(password);
  database.transaction(()=>{
    database.run("INSERT INTO users(id,email,name,role,password_hash,must_change_password,active,created_at,updated_at) VALUES(?,?,?,?,?,1,1,?,?)",userId,email,name,legacyRole(roles),hash,at,at);
    for(const role of roles)database.run("INSERT INTO user_roles(user_id,role) VALUES(?,?)",userId,role);database.audit(userId,"admin_bootstrapped","user",userId,{});
  });
  return {id:userId,password};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const email=(process.argv[2]||process.env.KAD_ADMIN_EMAIL||"").trim().toLowerCase(),name=(process.argv[3]||process.env.KAD_ADMIN_NAME||"").trim();
  if(!validEmail(email)||name.length<2){console.error('Usage: npm run team:bootstrap -- name@company.com "Full Name"');process.exit(1);}
  const database=openDatabase();if(database.one("SELECT id FROM users WHERE email=?",email)){console.error("An account with this email already exists.");process.exit(1);}
  const made=await createAdministrator(database,{email,name});database.close();
  console.log(`KAD ELEVATE administrator created\nEmail: ${email}\nTemporary password: ${made.password}\nDatabase: ${database.databasePath}\nSign in and change this password now. It is not stored anywhere else.\nThis account has the roles "System administrator" and "HR and learning". Give HR to the right person later and remove it here.`);
}
