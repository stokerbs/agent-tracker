import { createHash, verify } from "node:crypto";
import { z } from "zod";

const id = z.string().regex(/^[A-Za-z0-9-]{1,64}$/);
const revision = z.string().regex(/^[0-9a-f]{64}$/);
const action = z.enum(["approved","hold"]);
export const decision = z.object({id,revision,decision:action,pin:z.string().regex(/^\d{4,6}$/).optional()}).strict();
const text = z.string().min(1).max(2048);
const list = z.array(text).min(1).max(32);
const agent = z.object({role:id,name:text,en:text,work:list,workEn:list}).strict();
const draft = z.object({id,revision,role:z.enum(["social","creative","gbp","sales","seo"]),
  title:text,body:z.string().min(1).max(80000),score:z.number().int().min(90).max(100)}).strict();
const time = z.string().datetime({offset:true});
const frame = z.object({asOf:time,agents:z.array(agent).length(11).refine(a=>new Set(a.map(i=>i.role)).size===11),
  withheld:z.number().int().nonnegative(),paused:z.boolean()}).strict();
const snapshot = frame.extend({drafts:z.array(draft).max(500).refine(a=>new Set(a.map(i=>i.id)).size===a.length)});
export const display = frame.extend({drafts:z.array(draft.extend({
  status:z.enum(["pending","approved","hold"]),decidedAt:time.nullable(),
})).max(650)});
export const receipt = z.object({ok:z.literal(true),status:action,decidedAt:time}).strict();
export const exchange = z.object({ok:z.literal(true),decisions:z.array(z.object({id,revision,status:action,decidedAt:time}).strict()).max(500)}).strict();

export function accountReference(actor:string) {
  // Display-only reference. Never accept it as proof of a session or as a credential.
  return createHash("sha256").update("marketing-owner-v1/"+actor).digest("hex").slice(0,24);
}
export function isLocalAction(h:Headers) {
  return h.get("origin")==="https://detectivepulse.app" &&
    (!h.has("sec-fetch-site") || h.get("sec-fetch-site")==="same-origin");
}
export function validBody(h:Headers,max:number) {
  return h.get("content-type")?.split(";")[0].trim().toLowerCase()==="application/json" &&
    !h.has("content-encoding") && /^\d+$/.test(h.get("content-length")||"") &&
    Number(h.get("content-length"))>0 && Number(h.get("content-length"))<=max;
}
export function verifiedInput(bytes:Buffer,signature:string,key:string) {
  if (!/^[A-Za-z0-9+/]{512}$/.test(signature) || !key.startsWith("-----BEGIN PUBLIC KEY-----") ||
      !verify("RSA-SHA256", bytes,key,Buffer.from(signature,"base64"))) return null;
  const result = snapshot.safeParse(JSON.parse(bytes.toString("utf8")));
  if (!result.success || Math.abs(Date.parse(result.data.asOf)-Date.now())>240000) return null;
  return result.data;
}
export function response(status:number,body:unknown={ok:false}) {
  return Response.json(body,{status,headers:{"Cache-Control":"private, no-store, max-age=0","X-Robots-Tag":"noindex"}});
}
