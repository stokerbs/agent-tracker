import { afterEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const m=vi.hoisted(()=>({rpc:vi.fn(),owner:vi.fn(),read:vi.fn(),enabled:vi.fn()}));
vi.mock("@/lib/supabase/server",()=>({createServiceClient:()=>({rpc:m.rpc})}));
vi.mock("../access",()=>({enabledHere:m.enabled}));
vi.mock("../ga-store",()=>({ownerToken:m.owner}));
vi.mock("../google-summary",()=>({dailyTotals:m.read}));
import { POST } from "./route";
afterEach(()=>vi.resetAllMocks());
const ticket="a".repeat(64);
const send=(body:unknown={ticket},extra:Record<string,string>={})=>{
  const data=JSON.stringify(body);
  return POST(new NextRequest("https://detectivepulse.app/marketing-insights/ai/daily",{
    method:"POST",body:data,headers:{"content-type":"application/json","content-length":String(data.length),...extra}
  }));
};
it("rejects browser traffic, disabled hosts, invalid tickets and injected parameters",async()=>{
  m.enabled.mockResolvedValue(false);
  expect((await send()).status).toBe(404);
  m.enabled.mockResolvedValue(true);
  for(const r of [send({ticket,actor:"bad"}),send({ticket:"x"}),send(undefined,{origin:"https://detectivepulse.app"}),send(undefined,{cookie:"demo"})])
    expect((await r).status).toBe(404);
  expect(m.rpc).not.toHaveBeenCalled();
});
it("reads only for the DB-issued owner and returns no private data or replay",async()=>{
  m.enabled.mockResolvedValue(true);
  const id="00000000-0000-4000-8000-000000000001";
  m.rpc.mockResolvedValueOnce({data:id}).mockResolvedValueOnce({data:true}).mockResolvedValue({data:null});
  m.owner.mockResolvedValue({token:"server-only"});
  m.read.mockResolvedValue({views:3});
  const r=await send();
  expect(r.status).toBe(204);
  expect(await r.text()).toBe("");
  expect(m.owner).toHaveBeenCalledWith(id);
  expect(m.rpc).toHaveBeenLastCalledWith("dp_daily_finish",{p_ticket:ticket,p_values:{views:3}});
  expect((await send()).status).toBe(404);
  expect(m.read).toHaveBeenCalledTimes(1);
});
