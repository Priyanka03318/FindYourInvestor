import {CheckCircle2, TriangleAlert} from 'lucide-react'
import type {Candidate} from './types'
import {fitLabel} from './InvestorProfile'

export type Verification = {
  at: string
  finished: boolean
  found: number
  added: string[]
  priorScore: number | null
  priorStatus: string
  priorCriteria: Record<string,string>
}

export function VerificationResult({card,error}:{card:Candidate,error?:string}) {
  const check=card.verification
  if(error) return <div className="check-result incomplete" role="alert"><strong>Verification incomplete</strong>{error}</div>
  if(!check) return null
  const changed=card.criteria.filter(c=>check.priorCriteria[c.name] && check.priorCriteria[c.name]!==c.status)
  const gaps=card.criteria.filter(c=>c.status!=='Supported').map(c=>c.name+' ('+c.status.toLowerCase()+')')
  const ready=card.recommendation==='Contact' && !!card.draft
  const same=check.priorStatus===card.recommendation && check.priorScore===card.score && !changed.length
  const target=ready?'draft-box':'sources-block'
  return <div className={'check-result'+(check.finished?'':' incomplete')} role="status" aria-live="polite">
    <strong>{check.finished?<CheckCircle2 size={19}/>:<TriangleAlert size={19}/>}
      {check.finished?(same?'Check complete · Fit unchanged':'Check complete'):'Check incomplete'}
    </strong>
    <span>{new Date(check.at).toLocaleTimeString()} · {check.found} search results · {check.added.length} new {check.added.length===1?'source':'sources'}</span>
    {check.finished ? <>
      <b>{check.priorStatus===card.recommendation?fitLabel(card.recommendation):fitLabel(check.priorStatus)+' → '+fitLabel(card.recommendation)} · Fit {check.priorScore!==null && check.priorScore!==card.score?check.priorScore+' → ':''}{card.score}/100</b>
      {changed.map(c=><span key={c.name}>{c.name} · {check.priorCriteria[c.name]} → {c.status}</span>)}
      {ready?<span>Your draft is ready to edit and approve.</span>:
        <span>{gaps.length?'Needs review — '+gaps.join(', ')+'.':'Investor identity needs confirmation.'}</span>}
    </>:<span>Qwen could not finish. The previous assessment is unchanged. You can inspect the sources below.</span>}
    <button type="button" onClick={()=>{const el=document.querySelector('.'+target);if(el instanceof HTMLDetailsElement)el.open=true;el?.scrollIntoView({behavior:'smooth',block:'start'})}}>
      {ready?'Review draft':'Inspect sources'}
    </button>
  </div>
}
