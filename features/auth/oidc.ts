import * as oauth from "oauth4webapi";
import { env } from "cloudflare:workers";
import { z } from "zod";
import { cookie, createSession, digest, flowName, readCookie, sessionName, settings } from "./session";

function redirect(location:string, ...cookies:string[]) {
  const headers = new Headers({location,"Cache-Control":"no-store","Referrer-Policy":"no-referrer"});
  for (const item of cookies) headers.append("Set-Cookie",item);
  return new Response(null,{status:303,headers});
}

function unavailable() {
  return new Response("Sign-in is unavailable. Please try again later.",{
    status:503,headers:{"Cache-Control":"no-store"},
  });
}

export async function authenticate(request: Request, callback:boolean) {
  try {
    const config = settings();
    if (config.mode==="sites") return redirect(callback?"/":"/signin-with-chatgpt?return_to=%2F");
    const url = new URL(request.url);
    if (url.origin!==config.origin) return new Response(null,{status:403});
    const flow = callback ? readCookie(request.headers.get("cookie"),flowName) : oauth.generateRandomCodeVerifier();
    const [verifier,targetId]=flow?.split("~")??[];
    const candidate=callback?targetId:url.searchParams.get("proposal");
    const proposal=candidate==="inbox"||candidate&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(candidate)?candidate:"";
    const binding=proposal?verifier+"~"+proposal:verifier;
    if (!verifier||!binding) return redirect("/?signin=failed");
    const issuer = new URL(config.issuer);
    const timeout = {signal:()=>AbortSignal.timeout(10000)};
    const metadata = await oauth.processDiscoveryResponse(issuer, await oauth.discoveryRequest(issuer,timeout));
    const client = {client_id:config.audience};
    const redirectUri = config.origin+"/api/auth/callback";
    const state = await digest("state:"+binding);
    const nonce = await digest("nonce:"+verifier);
    if (!callback) {
      const target = new URL(metadata.authorization_endpoint!);
      if (target.protocol!=="https:") return unavailable();
      const params = {client_id:config.audience,redirect_uri:redirectUri,response_type:"code",
        scope:"openid email",state,nonce,code_challenge_method:"S256",
        code_challenge:await oauth.calculatePKCECodeChallenge(verifier)};
      for (const [key,value] of Object.entries(params)) target.searchParams.set(key,value);
      return redirect(target.href,cookie(flowName,binding,600));
    }
    const params = oauth.validateAuthResponse(metadata,client,url,state);
    const auth = config.secret ? oauth.ClientSecretBasic(config.secret) : oauth.None();
    const response = await oauth.authorizationCodeGrantRequest(metadata,client,auth,params,redirectUri,verifier,timeout);
    const tokens = await oauth.processAuthorizationCodeResponse(metadata,client,response,{
      expectedNonce:nonce,requireIdToken:true,
    });
    await oauth.validateApplicationLevelSignature(metadata,response,timeout);
    const claims = oauth.getValidatedIdTokenClaims(tokens);
    if (!claims?.sub || claims.email_verified!==true || (claims.azp && claims.azp!==config.audience))
      throw new Error("Verified identity required");
    const email = z.string().email().max(254).parse(claims.email).toLowerCase();
    const session = await createSession(config.issuer,config.audience,claims.sub,email,
      readCookie(request.headers.get("cookie"),sessionName));
    return redirect(proposal==="inbox"?"/portal":proposal?"/portal?id="+proposal:"/",cookie(flowName,"",0),session);
  } catch {
    return callback ? redirect("/?signin=failed",cookie(flowName,"",0)) : unavailable();
  }
}

export async function logout(request:Request) {
  try {
    const config = settings();
    const origin = new URL(request.url).origin;
    if (request.headers.get("origin")!==origin || (config.mode==="oidc" && config.origin!==origin))
      return new Response(null,{status:403});
    if (config.mode==="sites") return redirect("/signout-with-chatgpt?return_to=%2F");
    const token = readCookie(request.headers.get("cookie"),sessionName);
    if (!env.DB) return unavailable();
    if (token) await env.DB.batch([env.DB.prepare("DELETE FROM sessions WHERE digest=?").bind(await digest(token))]);
    return redirect("/",cookie(sessionName,"",0),cookie(flowName,"",0));
  } catch {return unavailable();}
}
