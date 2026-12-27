import {openDatabase,now,id} from "./db.mjs";
import {hashPassword,temporaryPassword,validEmail} from "./security.mjs";

function value(flag){const i=process.argv.indexOf(flag);return i>=0?process.argv[i+1]:null;}
const email=String(value("--email")||"").trim().toLowerCase(),name=String(value("--name")||"KAD Administrator").trim().slice(0,120);
if(!validEmail(email)){console.error("Usage: npm run team:bootstrap -- --email admin@company.example --name \"KAD Administrator\"");process.exit(1);}
const {db,audit,databasePath,close}=openDatabase();
if(db.prepare("SELECT id FROM users WHERE email=?").get(email)){console.error("An account with this email already exists.");process.exit(1);}
const password=temporaryPassword(),userId=id("user"),created=now();
db.prepare("INSERT INTO users(id,email,name,role,password_hash,must_change_password,active,created_at,updated_at) VALUES(?,?,?,?,?,1,1,?,?)").run(userId,email,name,"admin",await hashPassword(password),created,created);
audit(userId,"admin_bootstrapped","user",userId,{});close();
console.log(`KAD ELEVATE administrator created\nEmail: ${email}\nTemporary password: ${password}\nDatabase: ${databasePath}\nSign in and change this password now. It is not stored anywhere else.`);
