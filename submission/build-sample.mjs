import {build} from 'vite'
import react from '@vitejs/plugin-react'
import {writeFileSync} from 'node:fs'
// Run from the repository root after npm ci. Only the downloadable copy is altered.
// Force the existing sample fallback and suppress provider requests and remote fonts.
const bundle=await build({
 configFile:false,envDir:false,publicDir:false,plugins:[{
  name:'offline-judge-sample',enforce:'pre',
  transform(code,id){
   if(id.endsWith('/src/App.tsx')){
    const transformed=code.replace(/\bfetch\(/g,'offlineFetch(')
    .replace(/<button className="primary-btn"[\s\S]*?<\/button><button className="sample-btn"/,'<button className="sample-btn"')
    .replace(/<div className="provider-note">[\s\S]*?<\/div>/,'<div className="provider-note">Offline demo · Fictional DispatchLane example · No live search</div>')
    .replace(/<input value=\{brief\./g,'<input readOnly value={brief.')
    .replace(/<textarea value=\{brief\./g,'<textarea readOnly value={brief.')
    .replace(/<select value=\{brief\./g,'<select disabled value={brief.')
    return 'const offlineFetch=(..._args:unknown[]): Promise<Response>=>Promise.reject(new Error("Offline sample"));\n'+transformed
   }
   if(id.endsWith('/src/style.css'))return code.replace(/@import url\([^\n]+\);/g,'')
  }
 },react()], build:{write:false, minify:true,cssCodeSplit:false, modulePreload:false}
})
const output=(Array.isArray(bundle)?bundle[0]:bundle).output
const scripts=output.filter(f=>f.type==='chunk')
const css=output.find(f=>f.fileName.endsWith('.css')).source
if(scripts.length!==1||!css||css.includes('fonts.googleapis.com')||!scripts[0].code.includes('Offline demo'))throw Error('Could not prepare offline bundle')
const js=scripts[0].code.replace(/<\/script/gi,'<\\/script')
const offlineCSS=`
.sample-btn{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:8px;min-height:52px;margin-top:18px;background:#155d4f;color:#fff;font-size:17px;border-radius:8px;font-weight:600}
.sample-btn:disabled{background:#465d66}
.sample-btn:hover{background:#114a40}
h1,h2,h3,h4,.hero h1,.brand-name{font-family:'Segoe UI',Arial,sans-serif}
@media(max-width:900px){.side-label,.brand>div:nth-child(2){display:none}.sidebar .nav-item{font-size:0}.sidebar .nav-count{display:none}}`
const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data:; font-src data:; connect-src \'none\'"><title>FindYourInvestor | Offline judge sample</title><style>'+css+offlineCSS+'</style></head><body><div id="root"></div><script type="module">'+js+'</script></body></html>'
writeFileSync('submission/TRY-FindYourInvestor.html',html)
console.log('Standalone file',html.length)
