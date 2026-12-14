import { describe,it,expect } from "vitest";
import { generateKeyPairSync, sign } from "node:crypto";
import { accountReference, decision, validBody, isLocalAction, verifiedInput, display, receipt } from "./policy";

const input = {id:"sample",revision:"a".repeat(64),decision:"approved"};
const fixture = {agents:Array.from({length:11},(_,i)=>({
  role:"role-"+i,name:"ทดสอบ",en:"Fixture",work:["ทดสอบ"],workEn:["test"],
})),asOf:new Date().toISOString(),paused:false,withheld:0,
drafts:[{id:"sample",revision:input.revision,title:"fixture",role:"seo",body:"ร่าง",score:90}]};
describe("review boundaries",()=>{
  it("does not use browser identity or unreviewed actions",()=>{
    expect(decision.safeParse(input).success).toBe(true);
    expect(decision.safeParse({...input,decision:"hold",pin:"123456"}).success).toBe(true);
    for (const patch of [{actor:"abc"},{decision:"publish"},{revision:"abc"},{pin:"a"},{id:""}])
      expect(decision.safeParse({...input,...patch}).success).toBe(false);
    expect(accountReference("anon")).toHaveLength(24);
    expect(accountReference("anon")).not.toEqual(accountReference("other"));
    expect(receipt.safeParse({ok:true}).success).toBe(false);
  });
  it("requires same origin and limits body size",()=>{
    const h=new Headers({"origin":"https://detectivepulse.app","content-type":"application/json","content-length":"123"});
    expect(validBody(h,1024)&&isLocalAction(h)).toBe(true);
    expect(validBody(h,100)).toBe(false);
    h.set("sec-fetch-site","cross-site");
    expect(isLocalAction(h)).toBe(false);
    h.delete("sec-fetch-site");
    h.set("origin","https://detectivepulse.com");
    expect(isLocalAction(h)).toBe(false);
    h.delete("origin");
    expect(isLocalAction(h)).toBe(false);
  });
  it("only accepts fresh signed snapshots of reviewed drafts",()=>{
    const {publicKey,privateKey}=generateKeyPairSync("rsa",{modulusLength:3072});
    const key=String(publicKey.export({format:"pem",type:"spki"}));
    function parse(doc:unknown,changed=false){
      const b=Buffer.from(JSON.stringify(doc));
      const sig=sign("RSA-SHA256",b,privateKey).toString("base64");
      return verifiedInput(changed ? Buffer.from("{}") : b,sig,key);
    }
    expect(parse(fixture)).toEqual(fixture);
    expect(parse(fixture,true)).toBe(null);
    for (const patch of [{score:89},{role:"b2b"},{actor:"abc"},{status:"approved"}])
      expect(parse({...fixture,drafts:[{...fixture.drafts[0],...patch}]})).toBe(null);
    expect(parse({...fixture,drafts:[...fixture.drafts,...fixture.drafts]})).toBe(null);
    expect(parse({...fixture,asOf:"2021-01-01T00:00:00Z"})).toBe(null);
    expect(display.safeParse({...fixture,drafts:[{...fixture.drafts[0],status:"pending",decidedAt:null}]}).success).toBe(true);
  });
});
