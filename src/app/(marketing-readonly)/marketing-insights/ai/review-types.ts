export type AgentWork = {role:string; name:string; en:string; work:string[]; workEn:string[]};
export type ReviewDraft = {id:string; revision:string; role:string; title:string; body:string; score:number};
export type Reviewed = ReviewDraft & {status:"pending"|"approved"|"hold"; decidedAt:string|null};
export type ReviewData = {asOf:string; agents:AgentWork[]; drafts:Reviewed[]; withheld:number; paused:boolean};
