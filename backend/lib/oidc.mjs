// Optional single sign-on with Microsoft Entra ID or another OpenID Connect provider, through the certified
// library "openid-client". Without the settings below, people sign in with email and password.
export function oidcConfig(env=process.env,origin=""){
  if(!env.KAD_OIDC_ISSUER)return null;
  for(const name of ["KAD_OIDC_CLIENT_ID","KAD_OIDC_CLIENT_SECRET"])if(!env[name])throw new Error(`Set ${name} for single sign-on`);
  if(!origin)throw new Error("Set KAD_ORIGIN, the public address of the academy, for single sign-on");
  return {issuer:env.KAD_OIDC_ISSUER,clientId:env.KAD_OIDC_CLIENT_ID,secret:env.KAD_OIDC_CLIENT_SECRET,label:env.KAD_OIDC_LABEL||"Microsoft",redirect:`${origin}/api/auth/sso/callback`,insecure:env.KAD_OIDC_ALLOW_HTTP==="true"};
}
export async function createOidc(config){
  if(!config)return null;
  let client;try{client=await import("openid-client");}catch{throw new Error("The package openid-client is not installed. Run: npm install --include=optional");}
  let discovered=null;
  const setup=async()=>discovered??=await client.discovery(new URL(config.issuer),config.clientId,config.secret,undefined,config.insecure?{execute:[client.allowInsecureRequests]}:undefined).catch(error=>{discovered=null;throw error;});
  return {
    label:config.label,
    // The values that protect the round trip travel in a short-lived HttpOnly cookie.
    async start(){
      const server=await setup(),verifier=client.randomPKCECodeVerifier(),state=client.randomState(),nonce=client.randomNonce();
      const url=client.buildAuthorizationUrl(server,{redirect_uri:config.redirect,scope:"openid profile email",code_challenge:await client.calculatePKCECodeChallenge(verifier),code_challenge_method:"S256",state,nonce});
      return {url:url.href,flow:[verifier,state,nonce].join(".")};
    },
    async finish(flow,url){
      const [verifier,state,nonce]=String(flow||"").split(".");if(!verifier||!state||!nonce)throw Object.assign(new Error("The sign-in took too long"),{code:"NO_FLOW"});
      const tokens=await client.authorizationCodeGrant(await setup(),new URL(`${config.redirect}${url.search}`),{pkceCodeVerifier:verifier,expectedState:state,expectedNonce:nonce,idTokenExpected:true});return tokens.claims();
    }
  };
}
