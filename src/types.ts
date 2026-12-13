export type Source={id:string;channel:string;type:string;title:string;url:string;retrieved:string;published?:string;excerpt:string};
export type Criterion={name:string;status:string;value:string;sourceIds:string[];quote:string};
export type Contacts=Partial<Record<"email"|"phone",{value:string;url:string}>>
export type Candidate={sample?:boolean;contacts?:Contacts;profile?:Record<string,{value:string;sourceId:string}>;verification?:import('./Verification').Verification;unreviewed?:boolean;pending?:boolean;reviewFailed?:boolean;id:string;name:string;kind:string;affiliation:string;identityVerified?:boolean;recommendation:string;score:number;reason:string;discovery:string;sources:Source[];criteria:Criterion[];draft:string;draftSource:string|null};
