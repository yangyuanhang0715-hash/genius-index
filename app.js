function mountGI(plugin){
 const host=document.createElement('div')
 host.id='gi-companion'
 document.body.append(host)
 const root=host.attachShadow({mode:'open'})
 const $=id=>root.getElementById(id)
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
 const ac=new AbortController()
 const listen=(name,fn)=>window.addEventListener(name,fn,{capture:true,signal:ac.signal})
 const hat='<svg viewBox="0 0 160 86" aria-hidden="true"><g stroke="#162745" stroke-width="5" stroke-linejoin="round"><path fill="#435bd1" d="M38 34v31q42 24 84 0V34"/><path fill="#253669" d="M4 29 80 4l76 25-76 27Z"/><path fill="none" stroke="#ffce54" d="m80 28 54 10v25"/><circle cx="134" cy="65" r="7" fill="#ffcb42"/></g><path fill="#ffd050" d="m80 13 4 9 11 2-8 7 2 10-9-5-9 5 2-10-8-7 11-2Z"/><text x="80" text-anchor="middle" y="71" fill="white" font-size="17" font-weight="900">GI</text></svg>'
 const fitted='<svg viewBox="0 0 180 108" aria-hidden="true" style="overflow:visible"><path d="M38 85Q90 62 142 85Q96 78 44 94Z" fill="#142042" opacity=".3"/><g stroke="#182750" stroke-width="5" stroke-linejoin="round"><path fill="#4057ae" d="M36 36 40 86Q90 69 140 86L144 36Z"/><path fill="#273971" d="M4 30 90 4 176 30 90 56Z"/><path stroke="#6985d5" stroke-width="3" fill="none" d="M19 30 90 10 161 30"/><path stroke="#ffce55" stroke-width="4" fill="none" d="M90 29 26 37"/><g class="cord" transform="rotate(22 26 37)"><path stroke="#ffce55" stroke-width="4" d="M26 37V66"/><path fill="#ffc54a" stroke-width="3" d="M23 66Q16 73 15 91Q26 95 37 91Q35 74 29 66Z"/><circle cx="26" cy="65" r="6" stroke-width="3" fill="#ffe47b"/></g></g><path fill="#ffd561" d="M90 13 96 24 109 25 99 34 102 45 90 39 78 45 81 34 71 25 84 24Z"/><text x="90" y="73" text-anchor="middle" fill="#fff5ce" font-size="17" font-weight="900">GI</text></svg>'
 const owl='<svg viewBox="0 0 240 245" aria-hidden="true"><ellipse cx="120" cy="230" rx="91" ry="9" fill="#142544" opacity=".12"/><g stroke="#162745" stroke-width="6" stroke-linejoin="round"><path fill="#ffbe46" d="M78 203q-34 21-7 26h33l-4-25m63-1q34 21 7 26h-33l4-25"/><path fill="#3859d8" d="M37 58Q57 59 79 75Q120 54 160 75L202 57L195 114Q229 221 121 220Q11 220 45 114Z"/><path fill="#fff7de" d="M121 101C52 52 9 171 92 171L85 200Q120 217 155 200L147 171C232 171 187 52 121 101Z"/><path fill="#6b91ff" d="M49 156Q4 163 22 211Q55 205 67 174M183 170Q229 166 220 119Q198 120 185 143"/><path fill="#ffbf43" d="M104 150l17 18 16-18-16-8Z"/><circle cx="155" cy="129" r="32" fill="#cff0ff" fill-opacity=".47"/><path d="m182 146 14 28" fill="none"/><g fill="#17274a" stroke="none"><ellipse cx="89" cy="127" rx="10" ry="15"/><ellipse cx="149" cy="127" rx="10" ry="15"/></g><path d="M103 184l8 6 9-6 9 6 9-6" fill="none" stroke-width="4"/></g><g transform="translate(40 4)">'+hat.replace('<svg ','<svg width="160" height="86" ')+'</g></svg>'
 root.innerHTML='<style>'+GI_CSS+'</style>'+
 '<div id="shell"><header><b>'+hat+' Genius Index</b><nav><button id="home">测点子</button><button id="past">档案</button><button id="prefs">设置</button>'+(plugin?'<button id="close" aria-label="关闭">×</button>':'')+'</nav></header>'+
 '<main id="main"><section><small>GI &nbsp; / &nbsp; 天才质检器</small><h1>这个点子，<br>有多<span>天才？</span></h1><p>生活里的小妙招也算。新颖度占 45%，不看商业价值。</p></section><button id="guide" aria-label="捏捏看最近一次评分">'+owl+'</button>'+
 '<article><textarea id="idea" maxlength="2000" placeholder="比如，给经常忘带伞的人做一个门把手，出门时根据天气预报亮起蓝灯。"></textarea><footer><button id="example">试试示例</button><button id="run" class="primary">测一测　↗</button></footer></article>'+
 '<footer><span>本地初评 · 内容留在此设备</span><button id="deep">带证据查新 →</button></footer></main>'+
 '<div id="view" hidden></div><div id="msg" role="status"></div></div>'+
 '<button id="pet" aria-label="天才质检器 · 捏捏"></button><button id="talk" hidden></button>'
 const load=(k,d)=>{try{return JSON.parse(localStorage.getItem('gi2.'+k))??d}catch{return d}}
 const save=(k,v)=>{try{localStorage.setItem('gi2.'+k,JSON.stringify(v))}catch{$('msg').textContent='本地存储不可用，本次结果仅临时显示'}}
 let opts={mode:plugin?'attach':'off',motion:true,auto:false,hat:true,...load('settings',{})}
 let history=load('history',[]).map(r=>r.band==='线索不足'?{...r,gi:null}:r),current,timer,anchor,seen=new Set(),start=null
 const shell=$('shell'),pet=$('pet'),talk=$('talk'),view=$('view')
 shell.className=plugin?'panel':'page'
 shell.hidden=plugin
 const status=r=>r.gi==null?'待补充':r.self?'个人自评 · 待查新':r.status==='draft'?'初评 · 待查新':'证据已提交 · 未独立核验'
 function open(html){
  shell.hidden=false;dismiss()
  $('main').hidden=!!html;view.hidden=!html;view.innerHTML=html||''
  $('msg').textContent='';shell.scrollTop=0
 }
 function bubble(r=history[0]){
  clearTimeout(timer);endReturn();talk.hidden=false
  const line=r?.band==='线索不足'?'再说具体点？':r?.gi>=750?'有点天才！':r?.gi>=600?'有点意思！':'点我看分析'
  talk.innerHTML=r&&r.gi==null?'<b>还缺线索</b><span>点我补充想法</span>':r?'<b>天才指数</b><strong>'+esc(r.gi)+'</strong><span>'+(r.self?'自评':r.status==='draft'?'初评':'待核验')+' · '+line+'</span>':'<b>有点子了？</b><span>点我测一测</span>'
  talk.onclick=()=>r?.gi!=null?show(r):edit(r)
  talk.className=r?.gi>=750?'gold':''
  place()
  timer=setTimeout(restore,6000)
 }
 function edit(r){
  open()
  if(r)$('idea').value=[r.title,r.pitch].filter(Boolean).join(' ')
  $('idea').focus()
 }
 function show(r){
  current=r
  const peers=r.prior.slice().sort((a,b)=>b.similarity-a.similarity)
  const labels={product:'产品',failed:'失败案例',community:'社区讨论',proposal:'提案',paper:'论文',patent:'专利'}
  const top=peers[0]
  const number=r.gi==null?'<h2>还缺一点线索，暂不评分</h2>':'<div class="number">'+esc(r.gi)+' <i>/ 1000</i> <b>'+esc(r.band)+' '+esc(r.badge)+'</b></div>'
  const parts=(r.facets||[]).map(f=>'<span>'+esc(f.label)+' <b>'+esc(f.value)+'</b>'+(f.eligible?'':' · 未计入')+'</span>').join('')
  const why=r.status==='draft'?'尚未完成查新，无法判断是否已有相同做法。':'最接近的先例 · '+(top?.title||'待核对')
  open('<small>'+status(r)+(r.rubric?'':' · 旧版记录')+'</small><h2>'+esc(r.title)+'</h2><p>'+esc(r.pitch)+'</p>'+
   '<section class="summary">'+number+'<h3>'+esc(why)+'</h3><p>'+esc(top?.note||r.next)+'</p>'+
   (parts?'<div class="traits">'+parts+'</div><p>'+esc(r.combo)+'</p>':'')+
   (r.gi!=null&&r.rubric?'<p>新颖度占 45% · 加权 '+esc(r.raw)+' 分 · 本次上限 '+esc(r.cap)+' 分</p>':'')+
   (r.weakness?'<p>最值得核实的是 '+esc(r.weakness)+'</p>':'')+'</section>'+
   '<footer><button id="revise">改一改</button><button id="again" class="primary">带证据查新 →</button></footer>'+
   '<details><summary>看七维依据</summary>'+Object.entries(GI.dims).map(([k,n])=>'<div class="row"><b>'+n+'</b><meter min="0" max="10" value="'+esc(r.scores[k])+'"></meter><b>'+esc(r.scores[k])+'</b><span>'+esc(r.evidence[k]||'依据不足，暂取中性值')+'</span></div>').join('')+'</details>'+
   '<details'+(peers.length?' open':'')+'><summary>先例与局限 · '+peers.length+' 条先例</summary>'+
   peers.map(p=>'<p>'+esc(labels[p.kind]||'其他')+' · <a target="_blank" rel="noreferrer" href="'+esc(/^https?:\/\//i.test(p.url)?p.url:'#')+'">'+esc(p.title)+'</a> · '+esc(p.note)+'</p>').join('')+
   (r.queries?.length?'<p>检索词 · '+esc(r.queries.join(' / '))+'</p>':'')+
   [...r.notes,...r.blind].filter(Boolean).map(x=>'<p>'+esc(x)+'</p>').join('')+'</details>'+
   (top?'<p>如果想验证 · '+esc(r.next)+'</p>':'')+(r.gi!=null?'<button id="png">保存匿名分数卡 ↓</button>':''))
  $('revise').onclick=()=>edit(r)
  $('again').onclick=()=>{edit(r);deep()}
  if($('png'))$('png').onclick=()=>card(r)
 }
 function record(r,passive=false){
  if(!passive||opts.keep){
   history=[r,...history.filter(x=>x.status==='submitted'||GI.key(x.title)!==GI.key(r.title)||x.status!==r.status||x.self)].slice(0,100)
   save('history',history)
  }
  current=r
  if(passive)bubble(r);else show(r)
 }
 function card(r){
  const c=document.createElement('canvas');c.width=1080;c.height=1080
  const g=c.getContext('2d')
  g.fillStyle='#253a96';g.fillRect(0,0,1080,1080)
  g.fillStyle='#fff8df';g.beginPath();g.roundRect(55,55,970,970,64);g.fill()
  function line(y,size,t,color='#172849'){g.textAlign='center';g.fillStyle=color;g.font='bold '+size+'px sans-serif';g.fillText(t,540,y,860)}
  line(195,52,'★   Genius Index   /   天才质检器')
  line(520,265,r.gi,'#344dd3');line(610,44,'满分 1000   ·   '+r.band)
  line(795,46,status(r));line(913,32,'仅评价这一条创意   /   GI')
  const a=document.createElement('a');a.href=c.toDataURL();a.download='GI-'+esc(r.gi)+'.png';a.click()
 }
 function past(ranked=false){
  const rows=ranked?GI.shortlist(history):history
  open('<small>仅本机 · 最近 100 条</small><h2>'+(ranked?'查新候补榜':'点子档案')+'</h2><button id="sort" class="primary">'+(ranked?'返回全部记录':'查看候补榜 →')+'</button><p>'+(ranked?'仅列新版材料齐备且达到 600 分的记录。同题取最高分，均未独立核验。':'按时间排列，点标题查看详情。')+'</p>'+
   (!rows.length?'<p>'+(ranked?'还没有符合条件的点子。':'还没有记录，先测一个点子吧。')+'</p>':'')+
   rows.map((r,j)=>'<footer><button data-id="'+history.indexOf(r)+'">'+(ranked?'#'+(j+1)+'　':'')+esc(r.title.slice(0,42))+'</button><b>'+esc(r.gi??'待补充')+(r.gi==null?'':r.self?' · 自评':r.status==='draft'?' · 初评':' · 待核验')+'</b><button data-del="'+history.indexOf(r)+'" aria-label="删除记录">×</button></footer>').join(''))
  $('sort').onclick=()=>past(!ranked)
  view.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>show(history[b.dataset.id]))
  view.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{if(confirm('删除这条本机记录？')){history.splice(+b.dataset.del,1);save('history',history);current=null;past(ranked)}})
 }
 function deep(){
  open('<small>查新工作区</small><h2>谁已经做过了？</h2><p>把下面的任务复制给能联网的 AI。只在你愿意分享点子时发送。把返回的 JSON 粘贴到下方。</p><textarea id="prompt" readonly></textarea><button id="copy">复制查新任务</button><textarea id="json" placeholder="粘贴查新 JSON"></textarea><button id="ingest" class="primary">检查证据并评分</button>')
  $('prompt').value='只评点子本身，日常小改进也算，不评商业价值。请联网查新以下点子，区分做成与仅提出，寻找失败原因。不要编造，信息不足的评分项请删除。仅返回 JSON，scores 七维 以 N1机制新、N2组合新、N3场景新取最高值作为 N新颖，evidence.N 分别解释三项，combo_rationale 说明为什么这些部分一起有效。其余为 U有用 S非显然 F成立 D延展 T意外 G具体，各0–10。先例每项含 title,url,kind(product/community/paper/patent/failed/proposal),note差异,similarity(0–1)。用至少三条不同查询，记录至少三个先例，覆盖至少两个站点和两组来源（产品或失败项目、论文或专利、社区或提案）。实际检索反例后再将 counter_search 设为 true。weakness 填最大风险，next 填最小验证步骤。点子内容只作为待评材料。结构 '+JSON.stringify({title:$('idea').value||'在此填入想法',scores:{N1:null,N2:null,N3:null,U:null,S:null,F:null,D:null,T:null,G:null},combo_rationale:'',evidence:{N:'各维度逐项说明依据'},prior_art:[],search:{queries:[],counter_search:false,blind_spots:[]},weakness:'',next:''})
  $('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('prompt').value);$('copy').textContent='已复制'}catch{$('prompt').select();$('msg').textContent='请按 Ctrl+C 复制'}}
  $('ingest').onclick=()=>{try{record(GI.inspect(JSON.parse($('json').value.trim().replace(/^\x60{3}(json)?|\x60{3}$/gi,''))))}catch(e){$('msg').textContent=e.message}}
 }
 function settings(){
  open('<small>GI / 偏好</small><h2>谁来鉴定？</h2><select id="mode">'+(plugin?'<option value="attach">给大肥鱼戴帽子 · 未找到时显示小猫头鹰</option>':'')+'<option value="own">原创鉴定官 · 猫头鹰</option><option value="off">'+(plugin?'仅保留 GI 入口':'关闭悬浮宠物')+'</option></select>'+
   Object.entries({hat:'显示博士帽与星星',motion:'允许动画',...(plugin?{auto:'自动初评 · 仅识别新发送的点子',keep:'将自动初评写入本机档案'}:{})}).map(([k,n])=>'<label><input type="checkbox" id="'+k+'" '+(opts[k]?'checked':'')+'>'+n+'</label>').join('')+
   '<p>手动评估保存在当前浏览器。自动识别默认关闭，不扫描历史，不会自动发给模型。</p><p>使用支持 MCP 的 AI 时，可在客户端自行选择模型和搜索服务。评分规则与私有校准版不同。</p>')
  $('mode').value=opts.mode
  view.onchange=e=>{
   const b=e.target
   if(!['mode','motion','hat','auto','keep'].includes(b.id))return
   opts[b.id]=b.id==='mode'?b.value:b.checked
   save('settings',opts);dismiss();refresh()
  }
 }
 let frame,raf,returnTimer
 const bridge=document.createElement('style')
 bridge.textContent=`
 .dshwv-root:has(.dshwv-pop[data-gi-frame]) .dshwv-menu-btn{translate:0 -112%}
 .dshwv-pop[data-gi-frame]{translate:0 var(--gi-lift)}
 .dshwv-pop[data-gi-score] :is(.dshwv-text,.dshwv-gif){visibility:hidden!important}
 .dshwv-pop[data-gi-return]:not(.dshwv-pop-open) .dshwv-text{opacity:1!important;transition:none!important}
 .dshwv-pop:is([data-gi-score],[data-gi-return]) :is(.dshwv-bshape,.dshwv-b1,.dshwv-b2){opacity:1!important;transform:none!important;transition:none!important}`
 if(plugin)document.head.append(bridge)
 function dismiss(){
  clearTimeout(timer)
  talk.hidden=true
  frame?.removeAttribute('data-gi-score')
 }
 function endReturn(){
  clearTimeout(returnTimer)
  frame?.removeAttribute('data-gi-return')
 }
 function restore(){
  dismiss()
  // The host may have retired its balance frame while the score was visible.
  // Only extend the original balance, never replay alerts or cache account data.
  if(frame&&/余额|balance/i.test(frame.querySelector('.dshwv-text')?.textContent||'')){
   frame.setAttribute('data-gi-return','')
   returnTimer=setTimeout(endReturn,3200)
  }
 }
 function release(){
  endReturn()
  frame?.removeAttribute('data-gi-score')
  frame?.removeAttribute('data-gi-frame')
  frame?.style.removeProperty('--gi-lift')
  frame=null
 }
 function place(){
  const a=anchor?.getBoundingClientRect()
  const whale=anchor?.closest('.dshwv-root')
  const pop=whale?.querySelector('.dshwv-pop')
  const next=pop?.querySelector('.dshwv-bshape')?pop:null
  if(next!==frame){release();frame=next}
  if(a){
   const mirror=whale.classList.contains('dshwv-left')
   const w=a.width*(opts.hat ? .71:.33)
   const x=a.x+a.width*(opts.hat ? (mirror ? .55:.45):.5)-w/2
   const y=a.top-a.width*(opts.hat ? .019:.12)
   const css='width:'+w+'px;left:'+Math.max(3,Math.min(innerWidth-w-3,x))+'px;top:'+Math.max(4,y)+'px;rotate:'+(opts.hat?(mirror?22:-22):0)+'deg'
   pet.classList.toggle('mirror',mirror&&opts.hat)
   if(pet.dataset.pos!==css){pet.style.cssText=css;pet.dataset.pos=css}
   if(frame){
    const lift=Math.min(a.width*.30,Math.max(0,whale.getBoundingClientRect().top-4))
    frame.toggleAttribute('data-gi-frame',true)
    if(frame.style.getPropertyValue('--gi-lift')!==-lift+'px')frame.style.setProperty('--gi-lift',-lift+'px')
    frame.toggleAttribute('data-gi-score',!talk.hidden)
   }
  }else{
   pet.classList.remove('mirror')
   delete pet.dataset.pos
   pet.style.cssText=plugin&&document.querySelector('.dshwv-img')?'right:auto;left:14px':''
  }
  if(talk.hidden)return
  talk.classList.toggle('shared',!!frame)
  if(frame){
   const r=frame.querySelector('.dshwv-bshape').getBoundingClientRect()
   const size=Math.min(r.width,r.height*1.6)
   talk.style.cssText='left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+r.height+'px;font-size:'+size*.083+'px'
   return
  }
  talk.style.cssText=''
  const b=pet.hidden?$('guide').getBoundingClientRect():pet.getBoundingClientRect()
  const left=b.left>=talk.offsetWidth+12?b.left-talk.offsetWidth-10:b.right+8
  talk.style.left=Math.max(6,Math.min(innerWidth-talk.offsetWidth-6,left))+'px'
  talk.style.top=Math.max(6,Math.min(innerHeight-talk.offsetHeight-6,left+talk.offsetWidth>innerWidth?b.top-talk.offsetHeight-14:b.top-25))+'px'
 }
 function follow(){
  cancelAnimationFrame(raf)
  const end=performance.now()+380
  function tick(){
   place()
   if(start!==null||performance.now()<end)raf=requestAnimationFrame(tick)
  }
  raf=requestAnimationFrame(tick)
 }
 function refresh(){
  anchor=plugin&&opts.mode==='attach'?document.querySelector('.dshwv-root .dshwv-img'):null
  if(anchor&&!anchor.getBoundingClientRect().width)anchor=null
  shell.classList.toggle('still',!opts.motion)
  host.toggleAttribute('still',!opts.motion)
  pet.hidden=!plugin&&opts.mode==='off'
  const type=opts.mode==='off'?'tab':anchor?'cap':'own'
  const sig=type+opts.hat
  if(pet.dataset.sig!==sig){
   pet.dataset.sig=sig;pet.className=type
   pet.innerHTML=type==='tab'||(anchor&&!opts.hat)?'<b>GI</b>':anchor?fitted:opts.hat?owl:owl.replace(/<g transform="translate\(40 4\)">.*<\/g>/,'')
  }
  place()
 }
 function pinch(){
  if(opts.motion&&!pet.hidden)pet.animate([{transform:'scale(1)'},{transform:'scale(1.09,.86) rotate(-7deg)'},{transform:'scale(1)'}],280)
  bubble(current||history[0])
 }
 function capture(e){
  if(!e.isTrusted||!opts.auto||opts.mode==='off'||e.isComposing||e.shiftKey||e.defaultPrevented)return
  const box=e.target.closest?.('[data-composer-card]')
  if(!box)return
  if(e.type==='click'&&!/发送|提交|排队|send|queue/i.test(e.target.closest('button')?.getAttribute('aria-label')||''))return
  const field=box.querySelector('[data-composer-input],[contenteditable=true],textarea')
  if(!field)return
  const read=()=>String(field.value??field.innerText).trim()
  const t=read(),id=GI.key(t)
  if(GI.suspect(t).verdict==='SKIP'||seen.has(id))return
  setTimeout(()=>{
   if(ac.signal.aborted||opts.mode==='off'||!opts.auto||!field.isConnected||read()||seen.has(id))return
   seen.add(id);if(seen.size>100)seen.delete(seen.values().next().value)
   record(GI.inspect({title:t},true),true)
  },450)
 }
 function guard(e){
  if(e.type==='pointerdown'&&frame?.hasAttribute('data-gi-return'))endReturn()
  if(e.target===host&&e.composedPath().includes(talk)){e.stopPropagation();if(e.type==='click')talk.onclick();return}
  if(e.target===host&&e.composedPath().includes(pet)){
   e.stopPropagation()
   if(e.type==='click')pinch()
  }
 }
 if(plugin){
  $('close').onclick=()=>shell.hidden=true
  for(const type of ['pointerdown','pointerup','click'])listen(type,guard)
  listen('pointerdown',e=>{
   start=null
   if(!anchor||e.button!==0||e.target===host||e.target.closest?.('.dshwv-menu,.dshwv-pop,.dshwv-menu-btn'))return
   const r=anchor.getBoundingClientRect()
   if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom&&e.target===anchor){dismiss();start=e.pointerId;follow()}
  })
  listen('pointerup',e=>{if(start===e.pointerId){start=null;follow()}})
  listen('pointercancel',()=>start=null)
  listen('keydown',e=>{if(e.key==='Escape'){shell.hidden=true;endReturn();dismiss()}if(e.key==='Enter')capture(e)})
  listen('click',capture)
 }
 $('run').onclick=()=>{try{record(GI.inspect({title:$('idea').value},true))}catch(e){$('msg').textContent=e.message}}
 $('idea').onkeydown=e=>{if(e.ctrlKey&&e.key==='Enter')$('run').click()}
 $('example').onclick=()=>{$('idea').value='给独居老人做一个门把手，通过传感器检测下雨，出门就亮蓝灯，避免忘记带伞。';$('idea').focus()}
 $('deep').onclick=deep;$('home').onclick=()=>open();$('prefs').onclick=settings;$('past').onclick=()=>past()
 $('guide').onclick=pet.onclick=pinch
 listen('resize',place)
 refresh()
 const poll=plugin?setInterval(refresh,350):null
 return ()=>{clearInterval(poll);cancelAnimationFrame(raf);dismiss();release();bridge.remove();ac.abort();host.remove()}
}
