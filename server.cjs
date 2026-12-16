// Optional local API for mcp_server.py
const fs=require('node:fs'),http=require('node:http'),path=require('node:path')
const GI=require('./engine.js')
const file=path.resolve(process.env.GENIUS_INDEX_HOME||path.join(__dirname,'.local'),'companion.json')
let ideas=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):[]
const port=Number(process.env.GI_PORT||7788)
let addr='127.0.0.1:'+port
function report(r){
 return [(r.gi==null?'暂不评分':'天才指数 '+r.gi+'/1000')+' · '+r.band+' · '+(r.status==='draft'?'初评':'材料齐备，未经独立核验'),r.title,
 ...(r.facets||[]).map(f=>f.label+' '+f.value+(f.eligible?'':'（未计入）')),r.combo||'',
 ...Object.keys(GI.dims).map(k=>GI.dims[k]+' '+r.scores[k]+' '+(r.evidence[k]||'未知，取中性值')),
 ...r.prior.map(p=>p.title+' '+p.url+' '+p.note),...r.notes,r.weakness,...r.blind,r.next].join('\n')
}
const server=http.createServer(async(req,res)=>{
 const send=(v,status=200)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(v))}
 try{
  const url=new URL(req.url,'http://'+addr),route=url.pathname
  if(req.headers.host!==addr||req.headers.origin||req.headers['sec-fetch-site']==='cross-site')return send({error:'local only'},403)
  if(process.env.GENIUS_API_KEY&&req.headers['x-genius-key']!==process.env.GENIUS_API_KEY)return send({error:'key required'},403)
  if(req.method==='GET'){
   if(route==='/api/list')return send({ideas:ideas.slice(0,Math.max(0,Number(url.searchParams.get('limit')||20)))})
   if(route==='/api/show'){const r=ideas.find(x=>x.id===url.searchParams.get('id'));return r?send({record:r,report:report(r)}):send({error:'没有记录'},404)}
   if(route==='/api/board')return send({ranked:[],near:GI.shortlist(ideas).slice(0,20)})
   if(route==='/api/sources')return send({category:url.searchParams.get('category'),sources:['同类产品、商店','开发社区、用户讨论','论文、专利','失败和关停原因']})
  }
  if(req.method!=='POST'||!/^application\/json\b/i.test(req.headers['content-type']||''))return send({error:'JSON POST required'},400)
  let buf='';req.setEncoding('utf8')
  for await(const part of req){buf+=part;if(buf.length>130000)return send({error:'too large'},413)}
  const data=JSON.parse(buf)
  if(route==='/api/suspect')return send(GI.suspect(data.text))
  if(!['/api/quick','/api/score'].includes(route))return send({error:'unknown'},404)
  const quick=route==='/api/quick',r=GI.inspect(quick?data:data.doc,quick)
  if(!quick&&data.store===true){
   const next=[r,...ideas].slice(0,100)
   fs.mkdirSync(path.dirname(file),{recursive:true})
   fs.writeFileSync(file+'.tmp',JSON.stringify(next),{mode:0o600})
   fs.renameSync(file+'.tmp',file);ideas=next
  }
  return send({record:r,report:report(r)})
 }catch(e){send({error:e.message},400)}
})
server.listen(port,'127.0.0.1',()=>{
 addr='127.0.0.1:'+server.address().port
 console.log('Genius Index · '+addr)
})
if(process.env.GI_MANAGED==='1')process.stdin.resume().on('end',()=>server.close())
