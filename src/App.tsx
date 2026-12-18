import Responses,{type Tracking,type Change} from './Responses';
import {InvestorProfile,fitLabel,ContactInfo} from './InvestorProfile';
import {VerificationResult} from './Verification';
import {useEffect,useMemo,useRef,useState} from 'react';
import {ArrowDownToLine,ArrowUpRight,Check,CheckCircle2,ChevronDown,ChevronRight,CircleHelp,Clock3,ExternalLink,FileText,LoaderCircle,MessageSquare,Mail,Play,Radio,Search,ShieldCheck,Sparkles,Trash2,TriangleAlert,Users,Workflow} from 'lucide-react';
import {demoCandidates} from './demo'; import type {Candidate} from './types';
import {Button} from './components/ui/button';
type Brief={startup:string;pitch:string;sector:string;stage:string;geography:string;check_size:string;traction:string};
type QueueSource={id:string;url?:string;title?:string;type?:string;retrieved?:string;published?:string}; export type QueueItem=Tracking & {sample?:boolean;contacts?:Candidate['contacts'];id:string;startup:string;candidateId:string;recipient:string;draft:string;sources:Array<string|QueueSource>;sourceIds?:string[];recommendation?:string;overrideReason:string;approvedAt:string;approved:boolean};
const blank:Brief={startup:'DispatchLane',pitch:'B2B logistics software that makes dispatch more reliable for regional carriers.',sector:'Logistics software',stage:'Pre-seed',geography:'India',check_size:'₹50 lakh',traction:'We tested dispatch alerts with two regional carriers.'};
const laneInfo:{[k:string]:{label:string;icon:string}}={web:{label:'Public web',icon:'W'},linkedin:{label:'LinkedIn index',icon:'in'},x:{label:'X index',icon:'𝕏'}};
function ranked(items:Candidate[]){const order:{[key:string]:number}={Contact:0,'Verify first':1,Skip:2};return [...items].sort((a,b)=>(order[a.recommendation]??3)-(order[b.recommendation]??3)||b.score-a.score)}
type Decision='Accepted'|'Rejected'
type ListView='Shortlist'|'Undecided'|Decision
// Keep existing decisions and drafts when upgrading from an older app namespace.
function projectStorageKey(suffix:string, valid:(value:any)=>boolean){
 const key='findyourinvestor-'+suffix
 try{
  if(localStorage.getItem(key)!==null)return key
  const previous=Object.keys(localStorage).filter(name=>name.endsWith('-'+suffix))
  if(previous.length===1){
   const raw=localStorage.getItem(previous[0])
   if(raw && valid(JSON.parse(raw)))localStorage.setItem(key,raw)
  }
 }catch{/* Storage can be unavailable on local files. */}
 return key
}
const decisionKey=projectStorageKey('investor-decisions-v1',value=>value && typeof value==='object' && !Array.isArray(value) && Object.entries(value).every(([id,state])=>id.startsWith('[') && (state==='Accepted'||state==='Rejected')))
const queueStorageKey=projectStorageKey('approved-queue',value=>Array.isArray(value) && value.every(item=>item && typeof item.candidateId==='string' && typeof item.startup==='string' && typeof item.draft==='string' && item.approved===true))
function loadDecisions():Record<string,Decision>{
 try{return JSON.parse(localStorage.getItem(decisionKey)||'{}')||{}}catch{return {}}
}
function reviewLabel(c:Candidate){
 return c.pending?'Checking':c.unreviewed?'Not reviewed':c.reviewFailed?'Check incomplete':fitLabel(c.recommendation)
}
function App(){
 const [brief,setBrief]=useState(blank),[cards,setCards]=useState<Candidate[]>([]),[queue,setQueue]=useState<QueueItem[]>([]),[selected,setSelected]=useState(''),[draft,setDraft]=useState(''),[expanded,setExpanded]=useState(''),[running,setRunning]=useState(false),[mode,setMode]=useState(''),[runLabel,setRunLabel]=useState(''),[runStatus,setRunStatus]=useState('idle'),[lanes,setLanes]=useState<Record<string,{status:string;count:number;detail?:string}>>({}),[logs,setLogs]=useState<string[]>([]),[error,setError]=useState(''),[health,setHealth]=useState<any>(null),[tab,setTab]=useState<'research'|'queue'|'responses'>('research'),[override,setOverride]=useState(false),[overrideReason,setOverrideReason]=useState(''),[notice,setNotice]=useState(''),[editingQueueId,setEditingQueueId]=useState(''),[queueDrafts,setQueueDrafts]=useState<Record<string,string>>({});
 const [runId,setRunId]=useState(''),[calls,setCalls]=useState(0),[busy,setBusy]=useState(''),[feedback,setFeedback]=useState('');
 const [checkErrors,setCheckErrors]=useState<Record<string,string>>({});
 const [decisions,setDecisions]=useState(loadDecisions)
 const [view,setView]=useState<ListView>('Shortlist')
 const [founderScope,setFounderScope]=useState('')
 function decisionId(c:Candidate){
  return JSON.stringify([mode,founderScope,c.kind,c.name.trim().toLowerCase(),c.affiliation?.trim().toLowerCase()])
 }
 function decision(c:Candidate){return decisions[decisionId(c)]}
 function inView(c:Candidate,filter:ListView){
  const state=decision(c)
  return filter==='Shortlist'?state!=='Rejected':filter==='Undecided'?!state:state===filter
 }
 const visibleCards=cards.filter(c=>inView(c,view))
 const active=visibleCards.find(c=>c.id===selected)||visibleCards[0]
 const [saving,setSaving]=useState(false)
 const [saveError,setSaveError]=useState('')
 const approved=active&&queue.find(item=>item.candidateId===active.id&&item.startup===brief.startup)
 const rejected=active&&decision(active)==='Rejected'
 function switchView(filter:ListView){
  setView(filter);setSelected('');setExpanded('');setOverride(false);setOverrideReason('');setFeedback('')
  document.querySelector('.candidate-list')?.scrollTo(0,0)
 }
 function decide(c:Candidate,next?:Decision){
  if(next==='Accepted'&&!saving){
   if(view==='Undecided'||view==='Rejected')setView('Accepted')
   selectInvestor(c.id)
  }
  const updated={...decisions}
  if(next)updated[decisionId(c)]=next
  else delete updated[decisionId(c)]
  setDecisions(updated)
  try{localStorage.setItem(decisionKey,JSON.stringify(updated))}
  catch{setNotice('Decision kept in this tab only. Browser storage is unavailable.')}
 }
 useEffect(()=>{setSaveError('');setOverride(false);setOverrideReason('')},[active?.id])

 useEffect(()=>{fetch('/api/health').then(r=>r.json()).then(setHealth).catch(()=>setHealth({ok:false}));refreshQueue()},[]);
 const latestQueue=useRef(queue)
 latestQueue.current=queue
 const [responseFocus,setResponseFocus]=useState('')
 function responses(id=''){setResponseFocus(id);setTab('responses');window.scrollTo(0,0)}
 function localItems():QueueItem[]{
  try{return JSON.parse(localStorage.getItem(queueStorageKey)||'[]').filter((x:QueueItem)=>x.localOnly)}catch{return []}
 }
 function storeQueue(items:QueueItem[],requireStorage=false){
  try{localStorage.setItem(queueStorageKey,JSON.stringify(items))}catch{if(requireStorage)throw new Error('Browser storage unavailable. Changes were not saved.')}
  latestQueue.current=items
  setQueue(items)
 }
 async function track(q:QueueItem,change:Change){
  let updated:QueueItem
  if(q.localOnly){
   const now=new Date().toISOString()
   const replies=[...(q.replies||[])]
   updated={...q,replies,trackingVersion:now}
   if(change.action==='sent')updated.sentAt=now
   else if(change.action==='reply')replies.push({outcome:change.outcome!,note:change.note?.trim()||'',loggedAt:now})
   else if(replies.length)replies.pop()
   else delete updated.sentAt
  }else{
   const r=await fetch('/api/queue/'+q.id+'/tracking',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({...change,version:q.trackingVersion||q.approvedAt})})
   if(!r.ok)throw new Error(r.status===409?'The draft changed. Refresh and try again.':'Could not update this message. Check the backend and retry.')
   updated=await r.json()
  }
  storeQueue(latestQueue.current.map(x=>x.id===q.id?updated:x),!!q.localOnly)
 }
 async function refreshQueue(){try{const res=await fetch('/api/queue');if(!res.ok)throw new Error();const remote:QueueItem[]=await res.json();const q=[...remote,...localItems().filter(x=>!remote.some(y=>y.candidateId===x.candidateId&&y.startup===x.startup))];storeQueue(q)}catch{try{setQueue(JSON.parse(localStorage.getItem(queueStorageKey)||'[]'))}catch{setQueue([])}}}
 useEffect(()=>{if(active)setDraft(active.draft||'')},[active?.id,active?.draft]);
 async function searchMore(id=''){
  if(busy||running||!runId||calls>=50)return;
  if(id)setSelected(id);
  function report(message:string){
   if(id)setCheckErrors(prev=>({...prev,[id]:message}));
   else setFeedback(message);
  }
  setBusy(id||'more');setFeedback('');report('');
  try{
   const response=await fetch('/api/runs/'+runId+'/search?candidate_id='+encodeURIComponent(id),{method:'POST'});
   const result=await response.json();
   if(!response.ok){report(typeof result.detail==='string'?result.detail:'Search unavailable.');return}
   setCalls(result.calls);
   if(result.web)setLanes(prev=>({...prev,web:result.web}));
   const updates:Candidate[]=result.cards;
   setCards(prev=>ranked([...prev.filter(c=>!updates.some(u=>u.id===c.id)),...updates]));
   if(!id&&updates.length){setView('Shortlist');setSelected(updates[0].id);setOverride(false);setOverrideReason('')}
   if(!id||!updates.length)report(result.message);setLogs(prev=>[...prev,result.message]);
  }catch{report('Connection interrupted. Check the backend before trying again.')}
  finally{setBusy('')}
 }
 function selectInvestor(id:string){
  setSelected(id);setFeedback('');
  requestAnimationFrame(()=>document.querySelector('.detail-panel')?.scrollIntoView({block:'start',behavior:'smooth'}));
 }
 async function research(sample=false,focusId=''){setFounderScope(brief.startup.trim().toLowerCase());setView('Shortlist');setCheckErrors({});setFeedback('');setCalls(0);setRunId('');setOverride(false);setOverrideReason('');setRunning(true);setRunStatus('running');setError('');setCards([]);setSelected(focusId);setLanes({});setLogs([]);setMode(sample?'sample':'live');setTab('research');setRunLabel(sample?'SAVED SAMPLE DATA — fictional sources':'LIVE PROVIDER RESULTS');if(!sample)requestAnimationFrame(()=>document.getElementById('live-research')?.scrollIntoView({behavior:'smooth',block:'start'}));
  try{const r=await fetch('/api/research',{method:'POST',headers:{'Content-Type':'application/json',...(sample?{'X-Demo-Mode':'sample'}:{})},body:JSON.stringify(brief)});if(!r.ok){let detail='Could not start research. Is the API server running?';try{detail=(await r.json()).detail||detail}catch{}throw new Error(detail)}if(!r.body)throw new Error('Research stream is unavailable. Restart the backend and try again.');const reader=r.body.getReader();const decoder=new TextDecoder();let buf='',terminalStatus='running';
   while(true){const {value,done}=await reader.read();if(done)break;buf+=decoder.decode(value,{stream:true});const parts=buf.split('\n\n');buf=parts.pop()||'';for(const part of parts){const line=part.split('\n').find(x=>x.startsWith('data: '));if(!line)continue;const e=JSON.parse(line.slice(6));if(e.type==='run_started'){setRunId(e.runId);setRunLabel(e.label);setMode(e.mode)}if(e.type==='source_status'){setLanes(prev=>({...prev,[e.channel]:{status:e.status,count:e.count,detail:e.detail}}));setLogs(prev=>[...prev,`${laneInfo[e.channel]?.label||e.channel}: ${e.status.toLowerCase()}${e.count?` · ${e.count} results`:''}`])}if(e.type==='activity')setLogs(p=>[...p,e.message]);if(e.type==='warning'){setError(e.message)}if(e.type==='candidate_found'||e.type==='candidate_completed'){setCards(p=>ranked([...p.filter(c=>c.id!==e.candidate.id),e.candidate]));if(e.type==='candidate_completed')setLogs(p=>[...p,`Reviewed ${e.candidate.name} · ${reviewLabel(e.candidate)}`])}if(e.type==='run_completed'){setCalls(e.calls);terminalStatus=e.status==='partial'?'partial':'complete';setLogs(p=>[...p,`${e.status==='partial'?'Some reviews need manual checks':'Research complete'} · ${e.calls} search calls`])}if(e.type==='run_failed'){terminalStatus=e.status||'extraction_failed';setRunLabel('Extraction failed');setError(e.message)}}}
   setRunStatus(terminalStatus==='running'?'extraction_failed':terminalStatus);if(terminalStatus==='running'){setRunLabel('Research interrupted');setError('The research stream ended before the backend reported completion.')}
  }catch(e){if(sample){setError('');setRunId('');setRunLabel('SAVED SAMPLE DATA — fictional sources · offline fallback');setMode('sample');setLogs(['Using bundled fictional sample; provider calls are disabled.']);for(const [i,lane] of ['web','linkedin','x'].entries()){await new Promise(r=>setTimeout(r,180));const count=[5,2,0][i];setLanes(p=>({...p,[lane]:{status:count?'Found results':'No indexed results',count,detail:'Bundled fictional sample data'}}));setLogs(p=>[...p,`${laneInfo[lane].label}: ${count?'sample results':'no indexed results'}`])}for(const c of demoCandidates){await new Promise(r=>setTimeout(r,240));setCards(p=>ranked([...p,c]));setSelected(s=>s||c.id);setLogs(p=>[...p,`Sample review complete · ${c.name}`])}setRunStatus('complete');setLogs(p=>[...p,'Sample run complete · 0 provider calls'])}else{setRunStatus('setup_error');setRunLabel('Setup needed');setError(e instanceof Error?e.message:'Research failed')}}finally{setRunning(false);if(focusId)requestAnimationFrame(()=>selectInvestor(focusId))}}
 async function approve(){
  if(!active||rejected||!draft.trim()||saving||active.pending)return
  const manual=active.recommendation!=='Contact'
  if(manual&&overrideReason.trim().length<8)return
  const ids=[...new Set([active.draftSource,...active.criteria.flatMap(x=>x.sourceIds)].filter((x):x is string=>!!x))]
  const payload={startup:brief.startup,candidate_id:active.id,recipient:active.name,draft,sources:ids,override_reason:manual?overrideReason.trim():''}
  setSaving(true);setSaveError('')
  try{
   let saved:QueueItem
   if(mode==='sample'&&!runId){
    saved={localOnly:true,contacts:active.contacts,sample:true,id:approved?.id||crypto.randomUUID(),startup:brief.startup,candidateId:active.id,recipient:active.name,draft,sources:active.sources.filter(s=>ids.includes(s.id)),sourceIds:ids,recommendation:active.recommendation,overrideReason:payload.override_reason,approvedAt:new Date().toISOString(),approved:true}
   }else{
    const response=await fetch('/api/queue',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
    const result=await response.json()
    if(!response.ok){setSaveError(typeof result.detail==='string'?result.detail:'Could not approve this draft.');return}
    saved=result
   }
   const next=[saved,...latestQueue.current.filter(item=>item.id!==saved.id)]
   try{localStorage.setItem(queueStorageKey,JSON.stringify(next))}catch{if(!runId)throw new Error()}
   setQueue(next)
   decide(active,'Accepted')
   setTab('queue');window.scrollTo(0,0)
  }catch{setSaveError('Could not confirm approval. Check the outreach queue before retrying.')}
  finally{setSaving(false)}
 }
async function reapprove(q:QueueItem){const edited=queueDrafts[q.id]??q.draft;if(!edited.trim())return;if(q.localOnly){try{storeQueue(latestQueue.current.map(x=>x.id===q.id?{...x,draft:edited,approvedAt:new Date().toISOString()}:x),true);setEditingQueueId('')}catch{setNotice('Browser storage unavailable. Changes were not saved.')}return}const ids=q.sourceIds||q.sources.flatMap(s=>typeof s==='string'?[s]:[s.id]);try{const r=await fetch('/api/queue',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({startup:q.startup,candidate_id:q.candidateId,recipient:q.recipient,draft:edited,sources:ids,override_reason:q.overrideReason})});if(!r.ok){setNotice('Reapproval failed. The previous draft is still saved.');return}}catch{if(mode!=='sample'||runId){setNotice('Could not confirm reapproval. Check the queue and retry.');return}const next=queue.map(x=>x.id===q.id?{...x,draft:edited,approvedAt:new Date().toISOString(),approved:true}:x);localStorage.setItem(queueStorageKey,JSON.stringify(next));setQueue(next)}setEditingQueueId('');await refreshQueue()}
function editQueue(q:QueueItem){setEditingQueueId(q.id);setQueueDrafts(p=>({...p,[q.id]:q.draft}))}
 async function del(id:string){
  const q=queue.find(x=>x.id===id)
  if(!q||q.sentAt&&!window.confirm('Remove this sent message and its response history?'))return
  try{
   if(!q.localOnly&&!(await fetch('/api/queue/'+id,{method:'DELETE'})).ok)throw new Error()
   storeQueue(latestQueue.current.filter(x=>x.id!==id),!!q.localOnly)
  }catch{setNotice('Unable to remove the message. Please retry.')}
 }
 async function exportQueue(){try{if(queue.some(q=>q.localOnly))throw new Error();const r=await fetch('/api/export');if(!r.ok)throw new Error();window.location.href='/api/export'}catch{const blob=new Blob([JSON.stringify({exportedAt:new Date().toISOString(),entries:queue.map(({replies,trackingVersion,localOnly,...entry})=>entry)},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='findyourinvestor-approved-outreach.json';a.click();URL.revokeObjectURL(a.href)}}
 function setField(k:keyof Brief,v:string){setBrief(b=>({...b,[k]:v}))}
 const supported=active?.criteria.filter(c=>c.status==='Supported').length||0;
 const channelRows=['web','linkedin','x'];
 return <div className="app-shell"><aside className="sidebar"><div className="brand"><div className="brand-mark">F</div><div><div className="brand-name">FindYourInvestor</div><div className="brand-sub">INVESTOR INTELLIGENCE</div></div></div><div className="side-label">WORKSPACE</div><button className={`nav-item ${tab==='research'?'active':''}`} onClick={()=>setTab('research')}><Search size={17}/>Research desk</button><button className={`nav-item ${tab==='queue'?'active':''}`} onClick={()=>{setTab('queue');window.scrollTo(0,0)}}><Mail size={17}/>Outreach queue<span className="nav-count">{queue.length||"Preview"}</span></button><button title="Responses" className={`nav-item ${tab==='responses'?'active':''}`} onClick={()=>responses()}><MessageSquare size={17}/>Responses<span className="nav-count">{queue.filter(q=>q.replies?.length).length}</span></button><div className="side-bottom"><div className="secure"><ShieldCheck size={16}/><span>Founder controlled<br/><b>Approval before export</b></span></div><div className="profile"><div className="avatar">A</div><div><b>Arjun Mehta</b><small>Founder workspace</small></div><ChevronDown size={15}/></div></div></aside>
 <main className="main"><header className="topbar"><div className="breadcrumb">Workspace <ChevronRight size={13}/> <b>{tab==='research'?'Research desk':tab==='responses'?'Responses':'Outreach queue'}</b></div><div className="top-actions"><span className="live-indicator"><i/> LOCAL DEMO</span><button className="icon-btn" title="How evidence works" onClick={()=>setNotice('Agent claims must cite exact retrieved excerpts. Unknown evidence stays unknown. Social search is indexed public coverage.') }><CircleHelp size={17}/></button></div></header>
 {tab==='responses'?<Responses queue={queue} save={track} focus={responseFocus} back={()=>setTab('queue')}/>:tab==='research'?<><section className="hero"><div><div className="eyebrow"><Sparkles size={14}/> FUNDRAISING WORKSPACE</div><h1>Find your next<br/><em>right-fit investor.</em></h1><p>Research with evidence. Reach out with confidence.</p></div><div className="hero-stat"><div className="stat-icon"><Users size={17}/></div><div><b>{cards.length?cards.length:'—'}</b><small>prospects found</small></div></div></section>
 <div className="workspace-grid"><section className="brief-card panel"><div className="panel-head"><div><div className="section-kicker">01 / YOUR COMPANY</div><h2>Startup brief</h2></div><span className="private-tag"><ShieldCheck size={13}/> Private</span></div><div className="form-grid"><label className="wide">Startup name<input value={brief.startup} onChange={e=>setField('startup',e.target.value)}/></label><label className="wide">One-line pitch<textarea rows={2} value={brief.pitch} onChange={e=>setField('pitch',e.target.value)}/></label><label>Sector<input value={brief.sector} onChange={e=>setField('sector',e.target.value)}/></label><label>Stage<select value={brief.stage} onChange={e=>setField('stage',e.target.value)}>{['Pre-seed','Seed','Series A','Series B'].map(x=><option key={x}>{x}</option>)}</select></label><label>Investor geography<input value={brief.geography} onChange={e=>setField('geography',e.target.value)}/></label><label>Minimum check<input value={brief.check_size} onChange={e=>setField('check_size',e.target.value)}/></label><label className="wide">Traction you permit us to mention<input value={brief.traction} onChange={e=>setField('traction',e.target.value)}/><small className="field-hint">Used only in a draft you review and approve.</small></label></div><button className="primary-btn" disabled={running||!!busy||!brief.startup||!brief.pitch} onClick={()=>research(false)}>{running?<LoaderCircle size={17} className="spin"/>:<Search size={16}/>} {running?'Researching investors…':'Research investors'}<span>→</span></button><button className="sample-btn" disabled={running||!!busy} onClick={()=>research(true)}><Play size={13} fill="currentColor"/> Load saved sample <span>·</span> no keys or internet</button><div className="provider-note">{health?.tavily?'Tavily key configured':'Live search needs TAVILY_API_KEY'} <span>·</span> {health?.ollama_status==='ready'?`Local Ollama ready · ${health.model}`:health?.setup_message||'Checking local Ollama…'}</div></section>
 <section id="live-research" className="activity-card panel"><div className="panel-head"><div><div className="section-kicker">02 / LIVE RESEARCH</div><h2>Research activity</h2></div>{runStatus==='extraction_failed'?<span className="failed-pill"><TriangleAlert size={14}/> EXTRACTION FAILED</span>:runStatus==='setup_error'?<span className="warning-pill">SETUP REQUIRED</span>:running?<span className="running-pill"><i/> LIVE</span>:runLabel&&mode==='sample'?<span className="sample-pill">SAVED SAMPLE</span>:runStatus==='partial'?<span className="warning-pill">PARTIAL RESULTS</span>:runStatus==='complete'?<span className="complete-pill"><Check size={14}/> COMPLETE</span>:null}</div>{runLabel&&<div className={`run-label ${mode} ${runStatus==='extraction_failed'?'failed':''}`}>{mode==='sample'?<FileText size={13}/>:runStatus==='extraction_failed'?<TriangleAlert size={13}/>:<Radio size={13}/>} {runLabel}</div>}<div className="source-list">{channelRows.map(ch=>{const l=lanes[ch];return <div className="source-row" key={ch}><div className={`source-icon ${ch}`}>{laneInfo[ch].icon}</div><div className="source-name"><b>{laneInfo[ch].label}</b><small>{ch==='web'?'Fund sites & deal news':ch==='linkedin'?'Public indexed profiles & pages':'Public indexed posts & profiles'}</small></div><span className={`source-state ${l?.status==='Unavailable'?'bad':l?.status==='Found results'?'good':l?.status?'muted':''}`}>{running&&!l?<><LoaderCircle size={12} className="spin"/> Searching</>:l?.status||'Waiting'}{l?.status==='Found results'&&` · ${l.count}`}</span></div>})}</div><div className="activity-log"><div className="log-title"><Workflow size={14}/> ACTIVITY LOG</div>{logs.length?logs.slice(-4).map((x,i)=><div className="log-line" key={i}><i/>{x}</div>):<div className="log-empty">{running?'Preparing bounded search plan…':'Your research events will appear here.'}</div>}</div>{error&&<div className="alert"><TriangleAlert size={15}/><span>{error}<br/><small>Saved sample mode remains available.</small></span></div>}{cards.length>0&&<button className="view-shortlist" onClick={()=>document.getElementById('investor-shortlist')?.scrollIntoView({behavior:'smooth',block:'start'})}>View Shortlist <ChevronDown size={16}/></button>}<div className="activity-foot"><span><ShieldCheck size={14}/> {mode==='sample'?'Saved sample · 0 searches':running?'Up to 50 searches per run':calls+' of 50 searches used'}</span><span>Social = indexed public results</span></div></section></div>
 <section id="investor-shortlist" className="results-section"><div className="results-head"><div><div className="section-kicker">03 / EVIDENCE REVIEW</div><h2>Investor shortlist <span>{cards.length}</span></h2></div>{cards.length>0&&<div className="rank-note"><Sparkles size={14}/> Supported matches ranked first</div>}</div>
 {mode==='live'&&runId&&!running&&['complete','partial'].includes(runStatus)&&<div className="search-tools">
 <div><strong>{cards.length} of 50 investor slots</strong> · {calls} of 50 searches used
 <p>Qwen reviews the first three automatically. Choose Verify for anyone marked Not reviewed. Partial evidence means the sources leave gaps. Each verification or extra search uses one Tavily call.</p></div>
 <button className="verify" disabled={!!busy||calls>=50||cards.length>=50} onClick={()=>searchMore()}><Search size={18}/>{busy==='more'?'Searching…':'Find more'}</button>
 {feedback&&<div role="status">{feedback}</div>}</div>}
 {cards.length>0&&<div className="decision-nav">
 <div role="group" aria-label="Filter investors">{(['Shortlist','Undecided','Accepted','Rejected'] as ListView[]).map(filter=>
 <button key={filter} aria-pressed={view===filter} onClick={()=>switchView(filter)}>{filter} <span>{cards.filter(c=>inView(c,filter)).length}</span></button>)}</div>
 <p>Accept saves an investor for follow-up. Approve a message to add it to the outreach queue.</p>
 </div>}
 {cards.length>0&&!visibleCards.length?<div className="decision-empty" role="status">No investors in this view. <button onClick={()=>switchView(view==='Shortlist'?'Rejected':'Shortlist')}>{view==='Shortlist'?'Show rejected investors':'Back to shortlist'}</button></div>:cards.length===0?<div className="empty-results"><div className="empty-icon">{running?<LoaderCircle className="spin"/>:<Users size={21}/>}</div><div><b>{running?'Finding and reviewing investors':'Your shortlist will appear here'}</b><p>{running?'Cards appear as investors are found. Fit checks follow.':'Start a live search or load the saved sample to see the evidence-led workflow.'}</p></div></div>:<div className="results-layout"><div className="candidate-list">{visibleCards.map(c=><CandidateCard key={c.id} decision={decision(c)} decide={next=>decide(c,next)}
 verify={mode==='live'&&!running&&decision(c)!=='Rejected'&&c.recommendation!=='Contact'?()=>{selectInvestor(c.id);searchMore(c.id)}:undefined}
 checking={busy===c.id} blocked={!!busy||calls>=50||override} c={c} active={active?.id===c.id} onClick={()=>selectInvestor(c.id)} expanded={expanded===c.id} onExpand={()=>setExpanded(expanded===c.id?'':c.id)}/>)}</div>{active&&<aside key={active.id} className="detail-panel panel"><div className="detail-top"><div><div className="section-kicker">INVESTOR PROFILE</div><h3>{active.name}</h3><div className="detail-aff">{active.kind==='Fund'?'Investment firm or fund':'Individual investor'} · {active.sources.length} sources</div></div><Recommendation value={reviewLabel(active)}/></div><InvestorProfile card={active}/>
 <ContactInfo contacts={active.contacts} sample={mode==='sample'}/>
 {active.criteria.length>0&&<div className="fit-chips">{active.criteria.map(c=><span key={c.name} className={c.status.toLowerCase()}>{c.name} · {c.status==='Unknown'?'Unconfirmed':c.status}</span>)}</div>}
 <div className="decision-panel"><DecisionButtons decision={decision(active)} decide={next=>decide(active,next)}/></div>
 <div className="draft-box outreach-action">
 {approved&&<button className="queue-link" onClick={()=>{setTab('queue');window.scrollTo(0,0)}}>Approved · View outreach queue →</button>}
 {approved?<p>{approved.sentAt?'Already sent. Open Responses to track the conversation.':'Edit and reapprove this message in the outreach queue.'}</p>:rejected?<p>Restore this investor to review outreach.</p>:active.pending?<p>Checking investment criteria…</p>:<>
 <h4>{active.recommendation==='Contact'?'Review outreach draft':active.draft?'Suggested draft · Confirm fit':decision(active)==='Accepted'?'Accepted for follow-up':'Outreach'}</h4>
 {active.draft||override?<div className="write-draft">
 {active.draftSource&&<a href={active.sources.find(s=>s.id===active.draftSource)?.url} target="_blank" rel="noreferrer">Personalization source ↗</a>}
 <label>Message to {active.name}<textarea className="draft-editor" value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Write your message"/></label>
 {active.recommendation!=='Contact'&&<>
 <label>Why contact them despite the gaps? (8 characters minimum)<input className="override-input" value={overrideReason} onChange={e=>setOverrideReason(e.target.value)} placeholder="Your reason for following up"/></label>
 <button className="reason-choice" onClick={()=>setOverrideReason('I want to confirm investment fit directly with the team.')}>Use reason · Ask the team to confirm fit</button>
 {overrideReason.trim().length<8&&<p className="approval-hint">Select the reason above or enter your own to enable approval.</p>}
 </>}
 {!draft.trim()&&<p className="approval-hint">Enter a message to enable approval.</p>}
 {saveError&&<p role="alert">{saveError}</p>}
 <button className="approve-btn" disabled={!!busy||saving||!draft.trim()||(active.recommendation!=='Contact'&&overrideReason.trim().length<8)} onClick={approve}><CheckCircle2 size={16}/>{saving?'Saving…':'Approve draft & add to queue'}</button>
 {override&&<button className="queue-link" onClick={()=>{setOverride(false);setOverrideReason('');setDraft('')}}>Cancel manual draft</button>}
 </div>:<>
 <p>{active.unreviewed?'This investor has not had a fit review.':active.recommendation==='Skip'?'The sources indicate a mismatch.':'No clear supporting quote yet. Verify the investor or write a personal introduction.'}</p>
 <button className="manual-action" disabled={!!busy} onClick={()=>setOverride(true)}>Write my own draft</button>
 </>}
 <small>Only approved messages enter the queue. You send them manually.</small>
 </>}
 </div>
 
 <p className="fit-summary">{active.unreviewed?'Select Verify to check this investor against your brief.':active.pending?'Checking fit…':active.reason}</p>
 {mode==='live'&&!rejected&&busy!==active.id&&<VerificationResult card={active} error={checkErrors[active.id]}/>}
 {mode==='live'&&!rejected&&active.recommendation!=='Contact'&&<div className="verify-box">
 <button className="verify" disabled={running||!!busy||calls>=50||!!override} onClick={()=>searchMore(active.id)}><ShieldCheck size={18}/>{busy===active.id?'Checking evidence…':active.verification?'Check again':'Verify investor'}</button>
 <p>{running?'Available when the initial reviews finish.':calls>=50?'Search limit reached. Inspect the sources below.':override?'Close the manual draft to verify.':'Searches for missing evidence and rechecks fit with Qwen. Uses 1 search.'}</p>
 </div>}
 {mode==='sample'&&active.recommendation==='Verify first'&&<p>Saved sample. Start live research to verify an investor.</p>}{!!active.criteria.length&&<div className="criteria-title">FIT FOR {brief.startup} <span>{supported} of {active.criteria.length} supported</span></div>}<div className="criteria-list">{active.criteria.map((c,i)=><div className="criterion" key={i}><div className={`criterion-dot ${c.status.toLowerCase().replace(' ','-')}`}>{c.status==='Supported'?<Check size={12}/>:c.status==='Unknown'?<CircleHelp size={12}/>:<TriangleAlert size={12}/>}</div><div className="criterion-body"><div className="criterion-head"><b>{c.name}</b><span className={`status-text ${c.status.toLowerCase().replace(' ','-')}`}>{c.status==='Unknown'?'Unconfirmed':c.status}</span></div><div className="criterion-value">{c.value}</div>{c.quote&&<blockquote>“{c.quote}”</blockquote>}<div className="criterion-sources">{c.sourceIds.map(id=>{const s=active.sources.find(z=>z.id===id);return s?<a key={id} href={s.url} target="_blank" rel="noreferrer">{s.type} <ExternalLink size={11}/></a>:null})}</div></div></div>)}</div><details className="sources-block"><summary>View all {active.sources.length} sources</summary><div className="criteria-title">SOURCES <span>{active.sources.length} retrieved</span></div>{active.sources.map(s=><a className="source-link" key={s.id} href={s.url} target="_blank" rel="noreferrer"><div className="source-link-icon"><ExternalLink size={13}/></div><div><b>{active.verification?.added.includes(s.id)&&<span className="added-source">New · </span>}{s.title}</b><small>{s.type} · {s.published||'Date not listed'} · Retrieved {new Date(s.retrieved).toLocaleDateString()}</small></div><ArrowUpRight size={14}/></a>)}</details></aside>}</div>}</section></>:<section className="queue-page"><div className="hero queue-hero"><div><div className="eyebrow"><Mail size={14}/> FOUNDER APPROVAL</div><h1>Your outreach<br/><em>queue.</em></h1><p>{queue.length?'Approved drafts • You send each message manually.':'Review a sample message or start with your own research.'}</p></div><button className="export-btn" onClick={exportQueue} disabled={!queue.length}><ArrowDownToLine size={16}/> Export approved JSON</button></div>{queue.length===0?<section className="sample-outreach">
 <div className="preview-heading"><div><strong>Demo preview · 2 fictional drafts</strong><p>These examples stay out of exports until you approve one. Reviewing an example loads the saved sample.</p></div>
 <button className="text-btn" onClick={()=>setTab('research')}>Research desk →</button></div>
 {demoCandidates.slice(0,2).map(c=><article key={c.id} className="queue-item panel">
 <div className="queue-person"><div className="avatar">{c.name[0]}</div><b>{c.name}</b><span className="sample-pill">SAMPLE</span></div>
 <ContactInfo contacts={c.contacts} sample/>
 <div className="queue-draft">{c.draft}</div>
 <button className="manual-action" disabled={running||!!busy} onClick={()=>research(true,c.id)}>Review sample draft →</button>
 </article>)}</section>:<div className="queue-list">{queue.map(q=><div className="queue-item panel" key={q.id}><div className="queue-person"><div className="avatar">{q.recipient.slice(0,1)}</div><div><b>{q.recipient}</b><small>{q.startup} · Approved {new Date(q.approvedAt).toLocaleString()}</small></div><span className="approved-tag"><Check size={12}/> APPROVED</span></div><ContactInfo contacts={q.contacts} sample={q.sample||q.candidateId.startsWith("dispatch-")}/><div className="queue-draft">{editingQueueId===q.id?<textarea value={queueDrafts[q.id]??q.draft} onChange={e=>setQueueDrafts(p=>({...p,[q.id]:e.target.value}))}/>:q.draft}</div>{q.overrideReason&&<div className="override-note">Manual override: {q.overrideReason}</div>}<button className="track-link" onClick={()=>responses(q.id)}><MessageSquare size={16}/>{q.replies?.length?'View replies':q.sentAt?'Awaiting reply · Log reply':'Track response'} →</button><div className="queue-bottom"><span><ShieldCheck size={13}/> {q.sources.length} supporting sources saved</span>{!q.sentAt&&<Button variant="ghost" size="sm" className="edit-queue" onClick={()=>editingQueueId===q.id?reapprove(q):editQueue(q)}><FileText size={14}/> {editingQueueId===q.id?'Save & reapprove':'Edit draft'}</Button>}{editingQueueId===q.id&&<button className="cancel-edit" onClick={()=>setEditingQueueId('')}>Cancel</button>}<button onClick={()=>del(q.id)}><Trash2 size={14}/> Remove</button></div></div>)}</div>}</section>}
 <footer className="footer"><span>FINDYOURINVESTOR</span><span>Evidence first · Founder approved · Manually sent</span></footer></main>{notice&&<div className="toast"><CheckCircle2 size={17}/>{notice}<button onClick={()=>setNotice('')}>×</button></div>}</div>
}
function Recommendation({value}:{value:string}){return <span className={`recommendation ${value.toLowerCase().replace(/ /g,'-')}`}><i/>{value}</span>}
type DecisionButtonsProps={decision?:Decision;decide:(next?:Decision)=>void}
function DecisionButtons({decision,decide}:DecisionButtonsProps){
 return <div className="decision-buttons">
 {decision&&<strong className={decision.toLowerCase()}>{decision}</strong>}
 {decision!=='Accepted'&&<button className="accept" onClick={()=>decide('Accepted')}><Check size={17}/>Accept</button>}
 {decision!=='Rejected'&&<button className="reject" onClick={()=>decide('Rejected')}>Reject</button>}
 {decision&&<button onClick={()=>decide()}>{decision==='Rejected'?'Restore':'Undo'}</button>}
 </div>
}
function CandidateCard({c,active,onClick,expanded,onExpand,decision,decide,verify,blocked,checking}:DecisionButtonsProps & {verify?:()=>void;blocked:boolean;checking:boolean;c:Candidate;active:boolean;onClick:()=>void;expanded:boolean;onExpand:()=>void}){return <article className={`candidate-card ${active?'selected':''}`}><button className="candidate-main" onClick={onClick}><div className="candidate-top"><div className="candidate-avatar">{c.name.split(' ').slice(0,2).map(x=>x[0]).join('')}</div><div className="candidate-title"><div><h3>{c.name}</h3><span className="kind-tag">{c.kind}</span></div><small>{c.affiliation||(c.kind==='Fund'?'Fund profile':'Affiliation not verified')}</small></div><Recommendation value={reviewLabel(c)}/></div><p className="candidate-reason">{c.unreviewed?'Select Verify to check the investment criteria.':c.reason}</p><div className="candidate-bottom"><span className="source-count"><FileText size={13}/>{c.sources.length} sources</span>{!c.unreviewed&&!c.pending&&<span className="strong-reason">{c.criteria.filter(x=>x.status==='Supported').length} criteria supported</span>}<span className="score">{c.pending?'Checking…':c.verification?.finished?'Reviewed':c.score?`${c.score} fit`:''}</span></div></button><div className="investor-actions"><DecisionButtons decision={decision} decide={decide}/>{verify&&<button className="quick-check" disabled={blocked} onClick={verify}><ShieldCheck size={16}/>{checking?'Checking…':'Verify'}</button>}</div><button className="expand-btn"  onClick={onExpand}>{expanded?'Hide discovery evidence':'Discovery evidence'}{expanded?<ChevronDown size={13}/>:<ChevronRight size={13}/>}</button>{expanded&&<div className="discovery-quote">“{c.discovery}”</div>}</article>}
export default App;
