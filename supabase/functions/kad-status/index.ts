import { createClient } from "npm:@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Cache-Control":"no-store"};
Deno.serve(async req=>{
  if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
  const auth=req.headers.get("authorization")||"";
  const client=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_ANON_KEY")!,{global:{headers:{Authorization:auth}},auth:{persistSession:false}});
  const {data:{user}}=await client.auth.getUser(auth.replace(/^Bearer /i,""));
  if(!user)return new Response(null,{status:401,headers:cors});
  const {data,error}=await client.from("kad_journeys").select("id,state,path,started,days,kad_milestones(task)").eq("person",user.id).neq("state","closed").maybeSingle();
  if(error)return new Response(null,{status:503,headers:cors});
  return Response.json({journey:data?.id,state:data?.state,reported:data?.kad_milestones.length||0,day:new Date().toISOString().slice(0,10)},{headers:cors});
});
