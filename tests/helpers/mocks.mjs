// Local stand-ins for outside services. No test talks to the internet or needs a real key.
import {createServer} from "node:http";
import {createHash} from "node:crypto";
const listen=server=>new Promise(done=>server.listen(0,"127.0.0.1",()=>done(`http://127.0.0.1:${server.address().port}`)));
const read=async req=>{const parts=[];for await(const c of req)parts.push(c);return Buffer.concat(parts).toString("utf8");};

// Speaks both formats that the program knows: the Anthropic Messages API (streamed) and "chat completions".
// "behave" decides per request: {text}, {refuse}, {status}, {hang} or {cut}.
export async function mockAi(behave=()=>({text:"Mock answer."})){
  const requests=[],server=createServer(async(req,res)=>{
    const body=JSON.parse(await read(req)||"{}"),entry={path:req.url,headers:req.headers,body};requests.push(entry);const does=behave(entry)||{};
    if(does.hang){req.on("close",()=>res.destroy());return;}
    if(does.status){res.writeHead(does.status,{"content-type":"application/json",...(does.status===429?{"retry-after":"0"}:{})});res.end(JSON.stringify({type:"error",error:{type:does.type||"api_error",message:"secret detail of the provider"}}));return;}
    if(req.url.endsWith("/embeddings")){res.writeHead(200,{"content-type":"application/json"});res.end(JSON.stringify({data:body.input.map((text,index)=>({index,embedding:meaning(text)}))}));return;}
    const text=does.text??"Mock answer.";
    if(req.url.startsWith("/v1/messages")){
      res.writeHead(200,{"content-type":"text/event-stream"});const send=(type,data)=>res.write(`event: ${type}\ndata: ${JSON.stringify({type,...data})}\n\n`);
      send("message_start",{message:{id:"msg_mock",type:"message",role:"assistant",model:body.model,content:[],stop_reason:null,stop_sequence:null,usage:{input_tokens:21,output_tokens:1}}});
      if(!does.refuse){send("content_block_start",{index:0,content_block:{type:"text",text:""}});for(const part of text.match(/[\s\S]{1,12}/g)||[])send("content_block_delta",{index:0,delta:{type:"text_delta",text:part}});send("content_block_stop",{index:0});}
      send("message_delta",{delta:{stop_reason:does.refuse?"refusal":does.cut?"max_tokens":"end_turn",stop_sequence:null},usage:{output_tokens:9}});send("message_stop",{});res.end();return;
    }
    res.writeHead(200,{"content-type":"application/json"});res.end(JSON.stringify({choices:[{message:{role:"assistant",content:does.refuse?"":text},finish_reason:does.refuse?"content_filter":does.cut?"length":"stop"}],usage:{prompt_tokens:21,completion_tokens:9}}));
  });
  const url=await listen(server);return {url,requests,behave:f=>{behave=f;},close:()=>new Promise(done=>{server.closeAllConnections();server.close(done);})};
}
// A toy "meaning": words of one topic point in one direction, so a search by meaning can be tested without a model.
const TOPICS=[/fire|smoke|escape|حريق|هروب/i,/holiday|leave|vacation|إجازة|عطلة/i,/door|window|باب|نافذة/i];
export const meaning=text=>{const v=[...TOPICS.map(t=>t.test(text)?1:0),.05];const n=Math.hypot(...v);return v.map(x=>x/n);};

// A small OpenID Connect provider with signed tokens. "person" is who signs in next.
export async function mockIdentity(){
  const {SignJWT,exportJWK,generateKeyPair}=await import("jose"),{publicKey,privateKey}=await generateKeyPair("RS256"),jwk={...await exportJWK(publicKey),kid:"k1",alg:"RS256",use:"sig"},codes=new Map(),state={person:{sub:"1",email:"employee@example.com",email_verified:true},tamper:null};let url="";
  const server=createServer(async(req,res)=>{
    const at=new URL(req.url,url),json=(status,data)=>{res.writeHead(status,{"content-type":"application/json"});res.end(JSON.stringify(data));};
    if(at.pathname==="/.well-known/openid-configuration")return json(200,{issuer:url,authorization_endpoint:`${url}/authorize`,token_endpoint:`${url}/token`,jwks_uri:`${url}/jwks`,response_types_supported:["code"],subject_types_supported:["public"],id_token_signing_alg_values_supported:["RS256"],code_challenge_methods_supported:["S256"]});
    if(at.pathname==="/jwks")return json(200,{keys:[jwk]});
    if(at.pathname==="/authorize"){const code=`code-${codes.size+1}`;codes.set(code,Object.fromEntries(at.searchParams));const back=new URL(at.searchParams.get("redirect_uri"));back.searchParams.set("code",code);back.searchParams.set("state",at.searchParams.get("state"));res.writeHead(302,{location:back.href});return res.end();}
    if(at.pathname==="/token"){
      const form=new URLSearchParams(await read(req)),asked=codes.get(form.get("code"));codes.delete(form.get("code"));
      if(!asked||createHash("sha256").update(form.get("code_verifier")||"").digest("base64url")!==asked.code_challenge)return json(400,{error:"invalid_grant"});
      const claims={...state.person,nonce:state.tamper==="nonce"?"other":asked.nonce},token=await new SignJWT(claims).setProtectedHeader({alg:"RS256",kid:"k1"}).setIssuer(url).setAudience(state.tamper==="audience"?"another-app":asked.client_id).setIssuedAt().setExpirationTime("5m").sign(privateKey);
      return json(200,{access_token:"a",token_type:"Bearer",expires_in:300,id_token:token});
    }
    json(404,{});
  });
  url=await listen(server);return {url,state,close:()=>new Promise(done=>{server.closeAllConnections();server.close(done);})};
}
