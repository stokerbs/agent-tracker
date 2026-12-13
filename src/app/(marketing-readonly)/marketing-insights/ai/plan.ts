import "server-only";
import { gunzipSync } from "node:zlib";
import { z } from "zod";

const label = z.string().trim().min(1).max(180);
const index = z.number().int().min(0);
const slot = z.object({
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  title: z.tuple([label,label]),
  roles: z.array(index).min(1).max(48),
}).strict();
const schema = z.object({
  team: z.array(z.tuple([label,label,label,label])).min(1).max(48),
  slots: z.array(slot).min(1).max(128),
  week: z.array(z.array(index).min(1).max(48)).length(7),
  notes: z.array(z.tuple([label,label])).max(4),
}).strict();

export function decodePlan(raw: string | undefined) {
  if (!raw || raw.length > 16000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(raw)) return null;
  try {
    const unpacked = gunzipSync(Buffer.from(raw, "base64"), { maxOutputLength: 65536 });
    const plan = schema.parse(JSON.parse(unpacked.toString("utf8")));
    for (const s of plan.slots) {
      if (new Set(s.roles).size !== s.roles.length || s.roles.some(n => !plan.team[n])) return null;
    }
    for (const day of plan.week) {
      let previous = "";
      for (const n of day) {
        if (!plan.slots[n] || plan.slots[n].time <= previous) return null;
        previous = plan.slots[n].time;
      }
    }
    return plan;
  } catch {
    return null;
  }
}

export type Plan = NonNullable<ReturnType<typeof decodePlan>>;

export function today(plan: Plan, now: number) {
  const mondayFirst = (new Date(now + 7 * 3600000).getUTCDay() + 6) % 7;
  return plan.week[mondayFirst].map(n => plan.slots[n]);
}
