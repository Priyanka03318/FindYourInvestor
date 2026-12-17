import unittest
import json
import tempfile
import uuid
from pathlib import Path
from unittest.mock import AsyncMock, patch
import httpx
from fastapi.testclient import TestClient
from backend import main
from backend.main import validate_quotes

class EvidenceHarnessTests(unittest.TestCase):
    def test_tracking_lifecycle(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(main,'DB',Path(tmp)/'test.db'), TestClient(main.app) as client:
            with main.closing(main.db()) as con, con:
                data={'candidates':[{'id':'lead','recommendation':'Contact'}]}
                con.execute('INSERT INTO runs VALUES(?,?,?,?,?)',('id',main.NOW(),'Demo','sample',json.dumps(data)))
            payload=dict(startup='Demo',candidate_id='lead',recipient='Fund',draft='Our approved draft')
            approved=client.post('/api/queue',json=payload).json()
            path='/api/queue/'+approved['id']+'/tracking'
            def log(item,action,code=200,**kwargs):
                response=client.patch(path,json=dict(action=action,version=item.get('trackingVersion',item['approvedAt']),**kwargs))
                self.assertEqual(response.status_code,code)
                return response.json()
            log(approved,'reply',409,outcome='Other')
            sent=log(approved,'sent')
            log(approved,'sent',409)
            log(sent,'sent',409)
            log(sent,'reply',422)
            first=log(sent,'reply',outcome='Interested',note='Private note')
            log(sent,'undo',409)
            second=log(first,'reply',outcome='Meeting requested')
            self.assertEqual(client.get('/api/queue').json()[0],second)
            self.assertEqual(len(second['replies']),2)
            self.assertEqual(client.post('/api/queue',json=payload).status_code,409)
            exported=client.get('/api/export').json()['entries'][0]
            self.assertNotIn('replies',exported)
            self.assertEqual(exported['draft'],approved['draft'])
            previous=log(second,'undo')
            self.assertEqual(first['replies'],previous['replies'])
            waiting=log(previous,'undo')
            self.assertEqual(waiting['sentAt'],sent['sentAt'])
            self.assertNotIn('sentAt',log(waiting,'undo'))
            client.delete(path.removesuffix('/tracking'))
            log(waiting,'sent',404)

    def test_ollama_structured_request_uses_local_model_only(self):
        payload={'candidates':[]}
        response=unittest.mock.Mock(); response.json.return_value={'message':{'content':json.dumps(payload)}}; response.raise_for_status.return_value=None
        client=unittest.mock.AsyncMock(); client.post.return_value=response
        manager=unittest.mock.AsyncMock(); manager.__aenter__.return_value=client
        schema={'type':'object','properties':{'candidates':{'type':'array'}}}
        with patch.dict(main.os.environ,{'LLM_PROVIDER':'openai'},clear=False),patch('backend.main.OLLAMA_MODEL','qwen3:4b'),patch('backend.main.OLLAMA_URL','http://localhost:11434'),patch('backend.main.httpx.AsyncClient',return_value=manager):
            result=__import__('asyncio').run(main.llm_json('extract','sources',schema))
        self.assertEqual(result,payload)
        args,kwargs=client.post.call_args
        self.assertEqual(args[0],'http://localhost:11434/api/chat')
        self.assertEqual(kwargs['json']['model'],'qwen3:4b')
        self.assertEqual(kwargs['json']['format'],schema)
        self.assertFalse(kwargs['json']['think'])
        self.assertNotIn('Authorization',kwargs.get('headers',{}))
    def test_fabricated_quote_becomes_unknown(self):
        source={'id':'s1','excerpt':'We invest in logistics software.'}
        card={'recommendation':'Contact','criteria':[{'name':'Sector','status':'Supported','value':'Logistics','sourceIds':['s1'],'quote':'We love every startup.'}]}
        validate_quotes([card],[source])
        self.assertEqual(card['criteria'][0]['status'],'Unknown')
        self.assertEqual(card['recommendation'],'Verify first')
        self.assertEqual(card['criteria'][0]['sourceIds'],[])
    def test_whitespace_normalized_quote_is_accepted(self):
        source={'id':'s1','excerpt':'We invest in logistics\nsoftware.'}
        card={'recommendation':'Contact','criteria':[{'name':'Sector','status':'Supported','value':'Logistics','sourceIds':['s1'],'quote':'We invest in logistics software.'}]}
        validate_quotes([card],[source])
        self.assertEqual(card['criteria'][0]['status'],'Supported')
    def test_unsupported_quote_and_conflict_cannot_be_contact(self):
        src={'id':'s1','excerpt':'Current thesis: Series A only.'}
        card={'recommendation':'Contact','draft':'Should be removed','draftSource':'s1','criteria':[{'name':'Stage','status':'Supported','value':'Pre-seed','sourceIds':['s1'],'quote':'Pre-seed welcomed.'}]}
        validate_quotes([card],[src],['Stage'])
        self.assertEqual(card['recommendation'],'Verify first')
        self.assertEqual(card['criteria'][0]['status'],'Unknown')
        self.assertEqual(card['draft'],'')
    def test_check_size_is_not_required_when_not_requested(self):
        src={'id':'s1','excerpt':'Early stage logistics software across India.'}
        card={'recommendation':'Verify first','draft':'Hello','draftSource':'s1','affiliation':'Fund','name':'Fund','_founder':{'startup':'Demo','pitch':'a logistics product','traction':''},'criteria':[{'name':'Stage','status':'Supported','value':'Early stage','sourceIds':['s1'],'quote':'Early stage'},{'name':'Sector','status':'Supported','value':'Logistics','sourceIds':['s1'],'quote':'logistics software'},{'name':'Geography','status':'Supported','value':'India','sourceIds':['s1'],'quote':'across India'},{'name':'Check size','status':'Unknown','value':'Not found','sourceIds':[],'quote':''}]}
        validate_quotes([card],[src],['Stage','Sector','Geography'])
        self.assertEqual(card['recommendation'],'Contact')
        self.assertEqual(card['criteria'][3]['value'],'Not requested')
    def test_investor_profile_and_evidence_boundaries(self):
        src=dict(id='direct',url='https://pear.vc/invest',title='How We Invest - Pear VC',
            excerpt='How much does Pear VC typically invest at pre-seed\nWe lead pre-seed rounds. We write early checks that range from $250K to $6M. Pear VC is a fund in India.')
        card=dict(name='Pear VC',kind='Fund',sources=[src])
        brief=main.Brief(startup='Demo',pitch='Carrier tools',stage='Pre-seed',sector='Logistics',geography='India',check_size='INR 50 lakh')
        with patch('backend.main.llm_json',new_callable=AsyncMock,return_value={'Stage':1,'Sector':0,'Geography':3,'Check size':2}) as model:
            main.asyncio.run(main.review(card,brief))
        self.assertNotIn('How much',model.call_args.args[1])
        self.assertEqual(card['criteria'][0]['quote'],'We lead pre-seed rounds.')
        self.assertEqual(card['criteria'][2]['status'],'Unknown')
        self.assertEqual(card['criteria'][3]['status'],'Unknown')
        self.assertEqual(card['profile']['Published amounts']['sourceId'],'direct')
    def test_contact_attribution(self):
        source=dict(url='https://pear.vc/contact',title='Pear VC',excerpt='Pitch us at team@pear.vc. Phone +1 202 555 0100')
        other=dict(url='https://directory.example/',title='Pear VC',excerpt='Email help@directory.example. Phone +1 202 555 0111')
        contacts=main.public_contacts(dict(name='Pear VC',sources=[other,source]))
        self.assertEqual(contacts['email']['value'],'team@pear.vc')
        self.assertEqual(contacts['phone']['value'],'+1 202 555 0100')
        self.assertEqual(main.public_contacts(dict(name='Pear VC',sources=[other])),{})
    def test_sample_sse_approval_and_export(self):
        with tempfile.TemporaryDirectory() as temp:
            previous=main.DB; main.DB=Path(temp)/'demo.db'
            try:
                client=TestClient(main.app)
                r=client.post('/api/research',headers={'X-Demo-Mode':'sample'},json={'startup':'DispatchLane','pitch':'B2B logistics SaaS','sector':'Logistics','stage':'Pre-seed','geography':'India','check_size':'₹50 lakh','traction':'Two carrier pilots'})
                self.assertEqual(r.status_code,200); self.assertIn('SAVED SAMPLE DATA',r.text); self.assertIn('candidate_completed',r.text); self.assertIn('run_completed',r.text)
                saved_run=client.get('/api/runs').json()[0]; self.assertEqual(saved_run['status'],'completed'); self.assertEqual(len(saved_run['candidates']),3)
                first={'startup':'DispatchLane','candidate_id':'dispatch-fund','recipient':'Frontier Mobility Fund','draft':'Edited, approved draft.','sources':['s1']}
                a=client.post('/api/queue',json=first).json(); self.assertTrue(a['approved'])
                b=client.post('/api/queue',json={**first,'draft':'Revised and reapproved.'}).json()
                self.assertEqual(a['id'],b['id']); self.assertEqual(len(client.get('/api/queue').json()),1)
                self.assertEqual(client.get('/api/export').json()['entries'][0]['draft'],'Revised and reapproved.')
                held={**first,'candidate_id':'dispatch-verify','recipient':'Monsoon Ventures'}
                self.assertEqual(client.post('/api/queue',json=held).status_code,400)
                held['override_reason']='I have an existing warm introduction.'
                self.assertEqual(client.post('/api/queue',json=held).status_code,200)
            finally: main.DB=previous
    def test_live_partial_search_failure_and_stream(self):
        with tempfile.TemporaryDirectory() as temp:
            previous=main.DB; main.DB=Path(temp)/'live.db'
            src={'id':'source1','channel':'web','type':'Search result','title':'Northstar Fund — investment thesis','url':'https://northstar.example/invest','retrieved':'2026-12-12T00:00:00Z','excerpt':'Northstar Fund: We invest in pre-seed logistics software across India, with checks from ₹50 lakh.'}
            async def search(query,channel,limit=5):
                if channel=='linkedin': raise RuntimeError('simulated LinkedIn outage')
                if channel=='x': return []
                return [src]
            async def model(system,prompt,schema=None):
                if system.startswith('Write'): return {'line':'I noticed your focus on logistics software.'}
                self.assertIn('logistics software',prompt)
                return {'Stage':1,'Sector':1,'Geography':1,'Check size':1}
            try:
                with patch.dict(main.os.environ,{'TAVILY_API_KEY':'tvly-test-key'},clear=False),patch('backend.main.ollama_status',new_callable=AsyncMock,return_value=('ready',None)),patch('backend.main.tavily_search',side_effect=search),patch('backend.main.llm_json',side_effect=model):
                    client=TestClient(main.app); r=client.post('/api/research',json={'startup':'Demo','pitch':'A logistics SaaS product','sector':'Logistics','stage':'Pre-seed','geography':'India','check_size':'₹50 lakh','traction':''})
                self.assertEqual(r.status_code,200); events=[json.loads(x[6:]) for x in r.text.splitlines() if x.startswith('data: ')]
                linkedin=[e for e in events if e['type']=='source_status' and e['channel']=='linkedin']
                xlane=[e for e in events if e['type']=='source_status' and e['channel']=='x']
                self.assertEqual(linkedin[0]['status'],'Unavailable'); self.assertEqual(xlane[0]['status'],'No indexed results')
                done=[e for e in events if e['type']=='candidate_completed']; self.assertEqual(done[0]['candidate']['recommendation'],'Contact')
                self.assertEqual([e for e in events if e['type']=='run_completed'][0]['calls'],5)
            finally: main.DB=previous
    def test_review_timeout_keeps_card_and_other_reviews(self):
        with tempfile.TemporaryDirectory() as temp, patch.object(main,'DB',Path(temp)/'temp.db'), patch.object(main,'ollama_status',return_value=('ready',None)), patch.object(main,'configured_secret',return_value='configured'):
            async def search(query,channel,limit=5):
                if channel!='web' or limit==4: return []
                return [dict(id=name,title=name,url='https://example.org/'+name,excerpt=name+' invests in pre-seed logistics in India.') for name in ['First Fund','Second Fund']]
            async def model(system,prompt,schema):
                if 'First Fund' in prompt: raise httpx.ReadTimeout('test')
                return {'Stage':1,'Sector':1,'Geography':1,'Check size':1}
            with patch.object(main,'tavily_search',side_effect=search),patch.object(main,'llm_json',side_effect=model):
                client=TestClient(main.app)
                r=client.post('/api/research',json=dict(startup='Test',pitch='Test logistics',stage='Pre-seed',sector='Logistics',geography='India',check_size='50 lakh'))
                events=[json.loads(x[6:]) for x in r.text.splitlines() if x.startswith('data: ')]
                early=[e['candidate'] for e in events if e['type']=='candidate_found']
                final=[e['candidate'] for e in events if e['type']=='candidate_completed']
                self.assertEqual([c['id'] for c in early],[c['id'] for c in final])
                self.assertEqual(len(final),2)
                self.assertTrue(final[0]['reviewFailed'])
                self.assertEqual(final[1]['score'],75)
                self.assertIn('investment criteria?',final[1]['draft'])
                self.assertTrue(final[1]['draftSource'])
                self.assertEqual(events[-1]['status'],'partial')
                self.assertEqual(client.get('/api/runs').json()[0]['status'],'partial')

    def test_expansion_verification_and_call_budget(self):
        with tempfile.TemporaryDirectory() as temp, patch.object(main,'DB',Path(temp)/'temp.db'), patch.object(main,'ollama_status',return_value=('ready',None)), patch.object(main,'configured_secret',return_value='configured'):
            def source(i):
                return dict(id=str(i),channel='web',title=f'Alpha{i} Ventures',excerpt=f'Alpha{i} Ventures invests in logistics.',url=f'https://example.org/{i}')
            self.assertEqual(len(main.discover([source(i) for i in range(55)])),50)
            data=dict(status='completed',calls=48,brief=dict(startup='Demo',pitch='Demo logistics',sector='Logistics',stage='Seed',geography='India'),channels={'web':dict(count=4)},candidates=main.discover([source(i) for i in range(4)]))
            with main.closing(main.db()) as con, con:
                con.execute("INSERT INTO runs VALUES(?,?,?,?,?)",('run',main.NOW(),'Demo','live',json.dumps(data)))
            client=TestClient(main.app)
            with patch.object(main,'tavily_search',return_value=[source(3),source(4)]) as search, patch.object(main,'llm_json',return_value={'Stage':0,'Sector':1,'Geography':0}):
                route='/api/runs/run/search'
                added=client.post(route).json()
                self.assertEqual(len(added['cards']),1)
                checked=client.post(route,params={'candidate_id':added['cards'][0]['id']}).json()
                self.assertEqual(checked['calls'],50)
                self.assertEqual(checked['cards'][0]['criteria'][1]['status'],'Supported')
                self.assertEqual(client.post(route).status_code,409)
                self.assertEqual(search.await_count,2)
                self.assertEqual(len(client.get('/api/runs').json()[0]['candidates']),5)

    def test_ollama_preflight_fails_before_tavily(self):
        with tempfile.TemporaryDirectory() as temp:
            previous=main.DB; main.DB=Path(temp)/'preflight.db'
            try:
                body={'startup':'Demo','pitch':'A logistics SaaS product','sector':'Logistics','stage':'Pre-seed','geography':'India','check_size':'₹50 lakh','traction':''}
                for status,expected in [('offline','Ollama is offline'),('model_missing','Model not installed')]:
                    with patch('backend.main.ollama_status',new_callable=AsyncMock,return_value=(status,expected+'; no Tavily calls')),patch('backend.main.tavily_search',new_callable=AsyncMock) as search:
                        r=TestClient(main.app).post('/api/research',json=body)
                    self.assertEqual(r.status_code,503); self.assertIn(expected,r.json()['detail']); search.assert_not_awaited()
            finally: main.DB=previous
    def test_ollama_disconnect_marks_run_failed_and_preserves_source_counts(self):
        with tempfile.TemporaryDirectory() as temp:
            previous=main.DB; main.DB=Path(temp)/'auth.db'
            body={'startup':'Demo','pitch':'A logistics SaaS product','sector':'Logistics','stage':'Pre-seed','geography':'India','check_size':'','traction':''}
            src={'id':'auth-source','channel':'web','type':'Search result','title':'Company news','url':'https://northstar.example/invest','retrieved':'2026-12-12T00:00:00Z','excerpt':'Northstar invests in logistics software.'}
            async def search(query,channel,limit=5): return [{**src,'id':f'{channel}-{str(uuid.uuid4())[:4]}','channel':channel}]
            async def disconnected(system,prompt,schema=None):
                req=httpx.Request('POST','http://localhost:11434/api/chat')
                raise httpx.ConnectError('simulated local service unavailable',request=req)
            try:
                with patch.dict(main.os.environ,{'TAVILY_API_KEY':'tvly-test-key','LLM_PROVIDER':'openai'},clear=False),patch('backend.main.ollama_status',new_callable=AsyncMock,return_value=('ready',None)),patch('backend.main.tavily_search',side_effect=search),patch('backend.main.llm_json',side_effect=disconnected):
                    client=TestClient(main.app); r=client.post('/api/research',json=body)
                events=[json.loads(x[6:]) for x in r.text.splitlines() if x.startswith('data: ')]
                self.assertEqual(r.status_code,200); self.assertEqual([e['type'] for e in events if e['type'].startswith('run_')][-1],'run_failed')
                self.assertFalse(any(e['type']=='run_completed' for e in events)); self.assertIn('Ollama went offline',r.text)
                saved=client.get('/api/runs').json()[0]; self.assertEqual(saved['status'],'extraction_failed'); self.assertEqual(saved['channels']['web']['count'],2); self.assertEqual(saved['calls'],4)
            finally: main.DB=previous

if __name__=='__main__': unittest.main()
