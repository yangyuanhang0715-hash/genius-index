// Independent public rubric, no private calibration data.
const GI = (()=>{
const dims={N:'新颖度',U:'有用性',S:'非显然性',F:'成立度',D:'延展性',T:'意外性',G:'具体性'}
const str=x=>typeof x==='string'?x.trim():''
const key=t=>str(t).normalize('NFKC').toLowerCase().replace(/[\p{P}\s]/gu,'')
function suspect(t){
 const idea=/我想(做|设计|发明|开发|把|造)|能不能把|如果把|有个(想法|点子|创意)|做一[款个种]|what if|my idea|build an? /i
 const mechanism=/自动|结合|融合|替代|转成|变成|通过|根据|一键|提醒|识别|配对|同步|instead|using|automati/i
 const skip=!str(t)||t.length<10||t.length>1500||/密钥|密码|api[_ -]?key|sk-\w{8}|https?:\/\/|不要评|不用评|别打分|不想评|\x60{3}/i.test(t)
 return {verdict:skip||!idea.test(t)?'SKIP':mechanism.test(t)?'DEEP':'QUICK'}
}
function inspect(doc,quick=false){
 const title=str(doc.title),pitch=str(doc.pitch),text=title+' '+pitch
 if(!title||title.length>2000||pitch.length>5000)throw Error('请写下具体想法，标题限 2000 字')
 const s={...doc.scores}, evidence={},scores={},notes=[]
 const hints={U:/避免|免去|减少|节省|不用再|解决|防止|帮助|不必|save|avoid/i,
 F:/通过|使用|利用|根据|检测|传感器|匹配|扫描|using|detect/i,
 G:/老人|学生|家长|上班族|小朋友|通勤|下雨|每当|的时候|睡前|出门|when |parents/i,
 D: /还能|也能|同时支持|扩展到|also /i}
 for(const [k,x] of Object.entries(s))
  if(!Number.isFinite(x)||x<0||x>10)throw Error(k+' 评分须为 0–10 的数字')
 if(['N1','N2','N3'].some(k=>k in s)){
  if(s.N2&&!str(doc.combo_rationale))notes.push('未说明组合依据，组合项暂不计入')
  s.N=Math.max(s.N1||0,str(doc.combo_rationale)?s.N2||0:0,s.N3||0)
 }
 for(const k in dims){
  const why=str(doc.evidence?.[k]),hit=hints[k]&&text.match(hints[k])
  if(why&&k in s){scores[k]=s[k];evidence[k]=why.slice(0,600)}
  else if(quick&&k in s){scores[k]=s[k];evidence[k]='自评分，待核对'}
  else if(hit){scores[k]=6;evidence[k]='原句含「'+hit[0]+'」，只是线索'}
  else scores[k]=5
 }
 const links=new Map()
 for(const p of Array.isArray(doc.prior_art)?doc.prior_art:[]){
  let u
  try{u=new URL(p.url)}catch{continue}
  if(!/^https?:$/.test(u.protocol)||u.username||u.password||!str(p.title)||!str(p.note)||!Number.isFinite(p.similarity)||p.similarity<0||p.similarity>1)continue
  const id=u.hostname.replace(/^www\./,'')+u.pathname.replace(/\/+$/,'')
  if(!links.has(id))links.set(id,{title:str(p.title),url:u.href,note:str(p.note),kind:str(p.kind),similarity:p.similarity})
 }
 const prior=[...links.values()],search=doc.search||{}
 const layers=new Set(prior.map(p=>({product:1,failed:1,paper:2,patent:2,proposal:3,community:3})[p.kind]).filter(Number.isInteger))
 const qs=new Set((Array.isArray(search.queries)?search.queries:[]).map(key).filter(Boolean))
 const missing=Object.keys(dims).filter(k=>!str(doc.evidence?.[k])||!(k in s))
 if(prior.length<3||layers.size<2||new Set(prior.map(p=>new URL(p.url).hostname.replace(/^www\./,''))).size<2)notes.push('需 3 个不同先例，覆盖至少两类来源和两个站点')
 if(qs.size<3||search.counter_search!==true||!str(doc.weakness))notes.push('需不同检索词、反向检索和反例说明')
 if(missing.length)notes.push('待补依据 · '+missing.map(k=>dims[k]).join('、'))
 if(doc.dispute)notes.push('存在争议')
 const complete=!quick&&!notes.length
 const sim=Math.max(0,...prior.map(p=>p.similarity))
 if(sim>=.8&&scores.N>5){scores.N=5;notes.push('有高度相似先例，新颖度暂按中性处理')}
 const raw=Math.round((scores.N*5+Object.values(scores).reduce((a,b)=>a+b,0))*100/12)
 const cap=complete?Math.min(899,Math.round(350+65*scores.N)):550
 const gi=Math.min(raw,cap)
 if(gi<raw)notes.push('当前上限 '+cap+' 分')
 if(!Object.keys(evidence).length)notes.push('各维暂取中性值，当前分数没有区分力')
 const band=!Object.keys(evidence).length?'线索不足':['新手','学徒','高手','大师','宗师','天才'][[300,450,600,750,900].filter(n=>gi>=n).length]
 const next=str(doc.next)||(!evidence.G?'写出谁会在什么时刻使用它。':!evidence.F?'写出触发条件和具体动作。':'找一个最接近的现成方案，写出你多解决了哪一步。')
 return {id:Date.now().toString(36)+Math.random().toString(36).slice(2,8),ts:new Date().toISOString(),title,pitch,gi,band,
 self:quick&&Object.keys(s).length>0,status:complete?'submitted':'draft',scores,evidence,prior,notes,next,weakness:str(doc.weakness),
 blind:(Array.isArray(search.blind_spots)?search.blind_spots:[]).map(str).filter(Boolean),
 badge:complete?(sim>=.8?'先例侦探':'跨源查新'):'',confidence:'未经独立核验'}
}
return {dims,inspect,suspect,key}
})()
if(typeof module!=='undefined' && module.exports)module.exports=GI
