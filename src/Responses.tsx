import {useState} from 'react'
import {MessageSquare,Check,ArrowRight} from 'lucide-react'
import type {QueueItem} from './App'
import './responses.css'

export type Tracking = {
  sentAt?: string
  trackingVersion?: string
  localOnly?: boolean
  replies?: {loggedAt:string;outcome:string;note:string}[]
}
export type Change = {action:'sent'|'reply'|'undo';outcome?:string;note?:string}
type Save = (q:QueueItem,change:Change)=>Promise<void>
const statuses=['Ready to send','Awaiting reply','Replied']
export function status(q:Tracking) {return q.replies?.length?2:q.sentAt?1:0}
const when=(iso:string)=>new Date(iso).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})

function Conversation({q,save}:{q:QueueItem;save:Save}){
 const [open,setOpen]=useState(false)
 const [note,setNote]=useState('')
 const [outcome,setOutcome]=useState('')
 const [error,setError]=useState('')
 const [busy,setBusy]=useState(false)
 const replies=q.replies||[]
 const latest=replies.at(-1)
 async function record(change:Change){
  if(busy)return
  setBusy(true);setError('')
  try{
   await save(q,change)
   setOpen(false);setNote('');setOutcome('')
  }catch(e){setError(e instanceof Error?e.message:'Could not save. Try again.')}
  finally{setBusy(false)}
 }
 return <article className="conversation panel">
  <div className="response-row">
   <div><h2>{q.recipient}</h2><p>{q.startup}{q.sample?' · Saved sample':''} · {q.sentAt?'Marked sent '+when(q.sentAt):'Approved '+when(q.approvedAt)}</p></div>
   <strong role="status" className={'response-state state-'+status(q)}>{statuses[status(q)]}</strong>
  </div>
  <details><summary>View approved message</summary><div className="queue-draft">{q.draft}</div></details>
  {latest&&<div className="reply-history">
   {[...replies].reverse().map(r=><div className="reply-entry" key={r.loggedAt}>
    <div className="response-row"><b>{r.outcome}</b><small>Logged {when(r.loggedAt)}</small></div>
    {r.note&&<div className="reply-note">{r.note}</div>}
   </div>)}
  </div>}
  {open?<form onSubmit={e=>{e.preventDefault();if(outcome)record({action:'reply',note,outcome})}}>
   <label>Reply outcome<select required value={outcome} onChange={e=>setOutcome(e.target.value)}>
    <option value="">Choose an outcome</option>
    {['Interested','Meeting requested','More information','Passed','Other'].map(v=><option key={v}>{v}</option>)}
   </select></label>
   <label>Reply summary or next step (optional)<textarea placeholder="What did the investor say?" maxLength={2000} rows={2} value={note} onChange={e=>setNote(e.target.value)}/></label>
   <div className="response-actions">
    <button className="response-main" disabled={busy||!outcome}><Check size={18}/>Save reply</button>
    <button type="button" disabled={busy} onClick={()=>setOpen(false)}>Cancel</button>
   </div>
  </form>:<div className="response-actions">
   {q.sentAt?<><button className="response-main" disabled={busy} onClick={()=>setOpen(true)}><MessageSquare size={17}/>{latest?'Log another reply':'Log reply'}</button>
    <button disabled={busy} onClick={()=>{if(!latest||window.confirm('Remove the most recent reply from this conversation?'))record({action:'undo'})}}>{latest?'Undo last reply':'Undo sent'}</button></>:
    <button disabled={busy} className="response-main" onClick={()=>record({action:'sent'})}><Check size={17}/>Mark as sent</button>}
  </div>}
  {error&&<p className="tracking-error" role="alert">{error}</p>}
 </article>
}

export default function Responses({queue,save,back,focus}:{queue:QueueItem[];save:Save;back:()=>void;focus:string}){
 const [filter,setFilter]=useState(-1)
 const visible=queue.filter(q=>filter<0||status(q)===filter).sort((a,b)=>Number(b.id===focus)-Number(a.id===focus))
 return <section className="response-page">
  <div className="response-intro">
   <div className="eyebrow"><MessageSquare size={16}/> MANUAL TRACKING</div>
   <h1>Investor responses</h1>
   <p>Mark messages you’ve sent and log replies here. No inbox is connected.</p>
  </div>
  <div className="response-tabs" aria-label="Filter conversations">
   {['All',...statuses].map((s,i)=><button key={s} aria-pressed={filter===i-1} onClick={()=>setFilter(i-1)}>{s}<b>{i===0?queue.length:queue.filter(q=>status(q)===i-1).length}</b></button>)}
  </div>
  {visible.map(q=><Conversation key={q.id} q={q} save={async(item,change)=>{await save(item,change);setFilter(-1)}}/>)}
  {!visible.length&&<div className="conversation panel">
   <h2>{queue.length?'No messages in this view':'No approved drafts yet'}</h2>
   <p>{queue.length?'Choose All to see the rest of your conversations.':'Approve a draft, send it yourself, then mark it as sent here.'}</p>
   <div className="response-actions"><button className="response-main" onClick={queue.length?()=>setFilter(-1):back}>{queue.length?'Show all':'Open outreach queue'}<ArrowRight size={17}/></button></div>
  </div>}
 </section>
}
