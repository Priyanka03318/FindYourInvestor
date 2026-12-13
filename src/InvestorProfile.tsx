import {ExternalLink} from 'lucide-react'
import type {Candidate,Contacts} from './types'

export function fitLabel(value:string){
 return ({'Verify first':'Partial evidence',Contact:'Strong match',Skip:'Outside brief',Unchecked:'Not reviewed'} as Record<string,string>)[value]||value
}

export function InvestorProfile({card}:{card:Candidate}){
 const facts=card.profile||{}
 const included=new Set<string>()
 const links=card.sources.filter(s=>/^https?:\/\//.test(s.url))
 const summary=facts.Overview?.value||card.discovery
 const ref=links.find(s=>s.id===facts.Overview?.sourceId)||links.find(s=>s.excerpt.includes(summary))
 included.add(summary)
 return <section className="investor-info">
  <p>{summary} {ref&&<a href={ref.url} target="_blank" rel="noreferrer">Source ↗</a>}</p>
  <dl>
   {card.affiliation&&card.affiliation!==card.name&&<><dt>Firm</dt><dd>{card.affiliation}</dd></>}
   {['Founder or partner','Location','Published stages','Investment focus','Published amounts'].map(key=>{
    const fact=facts[key]
    if(!fact)return key==='Founder or partner'&&card.kind==='Fund'?<div key={key}><dt>Founder or partner</dt><dd>No confirmed name in these sources.</dd></div>:null
    if(included.has(fact.value))return null
    included.add(fact.value)
    const source=links.find(s=>s.id===fact.sourceId)
    return <div key={key}><dt>{key}</dt><dd>{fact.value} {source&&<a href={source.url} target="_blank" rel="noreferrer" aria-label={'Source for '+key}><ExternalLink size={15}/></a>}</dd></div>
   })}
  </dl>
 </section>
}

export function ContactInfo({contacts,sample}:{contacts?:Contacts;sample?:boolean}){
 return <section className="contact-info">
  <strong>Contact{sample?' · Fictional sample':''}</strong>
  {!contacts?.email&&!contacts?.phone&&<p>No public email or phone confirmed in the retrieved excerpts.</p>}
  {(['email','phone'] as const).map(kind=>{
   const contact=contacts?.[kind]
   if(!contact)return null
   return <div key={kind}>
    <span>{kind==='email'?'Email':'Phone'}</span>
    <b>{contact.value}</b>
    {!sample&&<a href={contact.url} target="_blank" rel="noreferrer">Source ↗</a>}
   </div>
  })}
 </section>
}
