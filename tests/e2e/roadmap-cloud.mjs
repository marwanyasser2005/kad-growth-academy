// Browser integration with an isolated mock of Supabase HTTP responses.
// Never creates accounts or writes data to a hosted project.
import {chromium,staticSite,browserKit,go,assert} from "./kit.mjs";
const browser=await chromium.launch(process.env.KAD_TEST_CHROMIUM?{executablePath:process.env.KAD_TEST_CHROMIUM,args:["--no-sandbox","--disable-dev-shm-usage"]}:{}),site=await staticSite(),problems=[],kit=browserKit(browser,problems);
const host="medyprhhhivwbfupfrha.supabase.co";
const identity="11111111-1111-4111-8111-111111111111";
const user={id:identity,aud:"authenticated",role:"authenticated",email:"example@example.invalid",app_metadata:{provider:"email"},user_metadata:{},created_at:"2026-01-01T00:00:00Z"};
const expires=Math.floor(Date.now()/1000)+3600;
const encode=x=>Buffer.from(JSON.stringify(x)).toString("base64url");
const session={access_token:encode({alg:"HS256",typ:"JWT"})+"."+encode({sub:identity,exp:expires,role:"authenticated"})+".test",refresh_token:"mock",expires_at:expires,expires_in:3600,token_type:"bearer",user};
try{
 for(const kind of ["student","graduate","employee"]){
  let enrolled=null,steps=[],otpCount=0,redirect=null;
  const p=await kit.open(site.url,{language:"en",viewport:{width:390,height:850}});
  await p.routeWebSocket("wss://"+host+"/**",ws=>ws.close());
  await p.route("https://"+host+"/**",async r=>{
   const req=r.request(),url=new URL(req.url()),path=url.pathname,m=req.method(),authenticated=(req.headers().authorization||"").includes(session.access_token);
   const json=(data,status=200,headers={})=>r.fulfill({status,json:data,headers});
   if(path==="/auth/v1/otp"){otpCount++;redirect=url.searchParams.get("redirect_to");return json({});}
   if(path==="/auth/v1/user")return json(user);
   if(path==="/auth/v1/token"||path==="/auth/v1/verify")return json(session);
   if(path==="/auth/v1/logout")return r.fulfill({status:204});
   if(path==="/rest/v1/kad_journeys"&&m==="GET"){
    assert(authenticated,"Private journey data must not be queried before sign-in");
    return json(enrolled?[{...enrolled,kad_milestones:steps.map(task=>({task}))}]:[]);
   }
   if(path==="/rest/v1/rpc/kad_enroll"&&m==="POST"){
    assert(authenticated);const data=req.postDataJSON();
    assert.equal(data.kind,kind);assert.equal(data.duration,kind==="student"?45:null);
    enrolled={id:"22222222-2222-4222-8222-222222222222",person:identity,full_name:data.student_name,path:kind,job:data.position_code,grade:data.level_code,goal:data.priority,days:data.duration,started:new Date().toISOString().slice(0,10),state:kind==="employee"?"pending":"active"};
    return r.fulfill({status:204});
   }
   if(path==="/rest/v1/kad_milestones"){
    assert(authenticated);
    if(m==="POST"){steps.push(req.postDataJSON().task);return r.fulfill({status:201});}
    if(m==="HEAD")return r.fulfill({status:200,headers:{"access-control-expose-headers":"content-range","content-range":steps.length?"0-"+(steps.length-1)+"/"+steps.length:"*/0"}});
   }
   throw Error("Unexpected mocked request "+m+" "+path);
  });
  await go(p,"/journey");
  const login=p.locator('[data-form="road-login"]');
  await login.locator('input').fill("example@example.invalid");await login.locator('button').click();
  await p.locator('#road-msg').getByText(/Open the newest email link in this browser/).waitFor();
  assert.equal(otpCount,1);
  // Simulate a successful PKCE callback from the email provider.
  assert(redirect);
  const callback=new URL(redirect);
  callback.searchParams.set("code","test-code");callback.hash="/journey";
  if(kind==="graduate"){await p.getByText("Received a one-time code instead?").click();await p.locator('[data-form="road-otp"] input').fill("123456");await p.locator('[data-form="road-otp"] button').click();}
  else if(kind==="employee"){await p.getByText("Email link opened a localhost error?").click();await p.locator('[data-form="road-recover"] input').fill("http://localhost:3000/?code=test-code");await p.locator('[data-form="road-recover"] button').click();}
  else await p.goto(callback.href);
  const form=p.locator('[data-form="road-profile"]');await form.locator('[name="fullname"]').fill("Example Person");
  if(kind==="employee")await form.locator('[name="kind"]').selectOption("employee");
  else{await form.locator('[name="kind"]').selectOption("trainee");await form.locator('[name="education"]').selectOption(kind);}
  if(kind==="student")await form.locator('[name="duration"]').selectOption("45");
  await form.locator('[name="division"]').selectOption("technology");await form.locator('[name="department"]').selectOption("ai-digital");
  await form.locator('[name="job"]').selectOption("ai-digital_ai-expert");
  if(kind==="employee")await form.locator('[name="grade"]').selectOption("junior");
  await form.locator('[name="goal"]').selectOption("ai");
  await form.locator('button[type=submit]').click();
  const confirm=p.locator('[data-form=road-confirm]');await confirm.waitFor();assert.equal(enrolled,null);await confirm.locator('[name=confirmed]').check();await confirm.locator('button[type=submit]').click();
  if(kind==="employee"){
   await p.getByText("Awaiting HR confirmation").waitFor();
   assert.equal(await p.locator('[data-action="road-done"]').count(),0);
   enrolled.state="active";await p.locator('[data-action="road-reload"]').click();
  }
  await p.locator('progress').waitFor();assert.equal(await p.locator('[data-form=road-profile]').count(),0);
  await p.getByText("Open the activity",{exact:true}).click();
  await p.locator('[data-action="road-done"]').click();
  await p.waitForFunction(()=>document.querySelector('progress')?.value===1);
  assert.equal(steps.length,1);
  await p.locator('[data-action="road-verify"]').click();
  await p.getByText("Self-reported steps on server: 1").waitFor();
  await p.reload();
  await p.waitForFunction(()=>document.querySelector('progress')?.value===1);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  await p.locator('[data-action="road-logout"]').click();
  await login.waitFor();
  await p.context().close();
 }
 assert.deepEqual(problems,[]);console.log("Mock cloud enrollment, PKCE callback, HR approval, progress, reload and sign-out OK (3 paths)");
}finally{await site.close();await browser.close();}
