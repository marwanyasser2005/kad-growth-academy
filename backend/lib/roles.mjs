// Eight roles, and what each of them may do. A person can hold several roles. Everybody is an employee.
export const PERMISSIONS={
  employee:["learn","evidence.own"],
  mentor:["mentor"],
  manager:["team"],
  head:["team","department","analytics","ideas.review"],
  author:["content","content.write"],
  reviewer:["content","content.review","knowledge.review"],
  hr:["team","people","analytics","content","content.publish","knowledge.review","ideas.review","workshops","company","documents"],
  admin:["admin","company"]
};
export const ROLES=Object.keys(PERMISSIONS);
export const permissionsOf=roles=>[...new Set(["employee",...roles].flatMap(role=>PERMISSIONS[role]||[]))];
// The column that releases 1 to 3 used. It stays filled so that an older copy of the program can still read the file.
export const legacyRole=roles=>roles.includes("admin")?"admin":roles.some(r=>["manager","head","hr"].includes(r))?"manager":"learner";
export const rolesFromLegacy=role=>role==="admin"?["admin","hr"]:role==="manager"?["manager"]:[];
