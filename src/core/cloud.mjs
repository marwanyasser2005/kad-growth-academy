// The data of one person in the cloud roadmap: profile, recorded steps and private PDF files. Everything here asks for the
// own data only, and the rules of the database repeat that check.
const BUCKET="kad-work";
const checked=({data,error})=>{if(error)throw error;return data;};
// Files stand in person/roadmap/file.pdf.
export async function myFiles(db,person,journeys){
  const lists=await Promise.all(journeys.map(async id=>checked(await db.storage.from(BUCKET).list(`${person}/${id}`,{limit:1000})).filter(f=>f.id).map(f=>({path:`${person}/${id}/${f.name}`,at:f.created_at||"",size:f.metadata?.size||0}))));
  return lists.flat().sort((a,b)=>b.at.localeCompare(a.at));
}
export const fileOf=async(db,path)=>checked(await db.storage.from(BUCKET).download(path));
// The storage service answers without an error when a rule keeps a file. So the list is read again afterwards.
export async function removeFiles(db,person,journeys,paths){
  if(paths.length)checked(await db.storage.from(BUCKET).remove(paths));
  const left=await myFiles(db,person,journeys);if(left.some(f=>paths.includes(f.path)))throw Object.assign(new Error("The files are still there"),{code:"NOT_REMOVED"});return left;
}
export const copyOfData=({email,rows,files})=>JSON.stringify({exportedAt:new Date().toISOString(),email,roadmaps:rows.map(({kad_milestones=[],...r})=>({...r,steps:kad_milestones})),files:files.map(({path,at,size})=>({name:path.split("/").at(-1),path,savedAt:at,bytes:size}))},null,1);
// First the files, then the account with everything that depends on it. A failure stops before the account is touched.
export async function removeAccount(db,person,journeys){
  const files=await myFiles(db,person,journeys);await removeFiles(db,person,journeys,files.map(f=>f.path));checked(await db.rpc("kad_delete_account"));
}
