import {env} from "cloudflare:workers";
import {headers} from "next/headers";

type Settings = {
  AUTH_MODE?: string;
  APP_ORIGIN?: string;
  OIDC_ISSUER?: string;
  OIDC_CLIENT_ID?: string;
  OIDC_CLIENT_SECRET?: string;
};

export function settings() {
  const config = env as Settings;
  if (config.AUTH_MODE === "sites") return {mode:"sites"} as const;
  const {APP_ORIGIN: origin, OIDC_ISSUER: issuer, OIDC_CLIENT_ID: audience} = config;
  if (config.AUTH_MODE !== "oidc" || !origin || !issuer || !audience ||
      new URL(origin).origin !== origin || !origin.startsWith("https://") ||
      !issuer.startsWith("https://")) throw new Error("Missing identity configuration");
  return {mode:"oidc", origin, issuer, audience, secret:config.OIDC_CLIENT_SECRET} as const;
}

export const sessionName = "__Host-scopeledger";
export const flowName = "__Host-scopeledger-flow";
export const lifetime = 8 * 3600;

export function cookie(name:string, value:string, seconds:number) {
  return `${name}=${value}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Lax`;
}

export function readCookie(source:string|null, name:string) {
  return source?.split(";").map(v=>v.trim()).find(v=>v.startsWith(name+"="))?.slice(name.length+1);
}

export async function digest(text:string) {
  const bytes = await crypto.subtle.digest("SHA-256",new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,"0")).join("");
}

export async function currentAccount() {
  const config = settings();
  if (config.mode !== "oidc") return null;
  const token = readCookie((await headers()).get("cookie"),sessionName);
  if (!token) return null;
  if (!env.DB) throw new Error("Database unavailable");
  const account = await env.DB.prepare(`SELECT u.id,u.email,u.display_name FROM sessions s JOIN users u ON s.user_id=u.id
    WHERE s.digest=? AND s.expires_at>? AND s.audience=? AND u.issuer=?`)
    .bind(await digest(token),Date.now(),config.audience,config.issuer)
    .first<{id:string;email:string;display_name:string|null}>();
  if (!account) return null;
  return {userId:account.id,email:account.email,displayName:account.display_name??account.email,provider:"oidc" as const};
}

export async function createSession(issuer:string, audience:string, subject:string, email:string, previous?:string) {
  if (!env.DB) throw new Error("Database unavailable");
  const token = crypto.randomUUID()+crypto.randomUUID();
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM sessions WHERE expires_at<=? OR digest=?")
      .bind(now,await digest(previous??"")),
    env.DB.prepare(`DELETE FROM sessions WHERE user_id IN
      (SELECT id FROM users WHERE issuer=? AND subject=? AND email<>?)`)
      .bind(issuer,subject,email),
    env.DB.prepare(`INSERT INTO users(id,issuer,subject,email,created_at) VALUES(?,?,?,?,?)
      ON CONFLICT(issuer,subject) DO UPDATE SET email=excluded.email`)
      .bind(crypto.randomUUID(),issuer,subject,email,new Date(now).toISOString()),
    env.DB.prepare(`INSERT INTO sessions(digest,user_id,audience,expires_at)
      SELECT ?,id,?,? FROM users WHERE issuer=? AND subject=?`)
      .bind(await digest(token),audience,now+lifetime*1000,issuer,subject),
  ]);
  return cookie(sessionName,token,lifetime);
}
