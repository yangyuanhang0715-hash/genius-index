const fs=require('node:fs')
const read=p=>fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')
const write=(p,s)=>fs.writeFileSync(p,s)
const js="const GI_CSS="+JSON.stringify(read('style.css'))+";\n"+read('engine.js').split('if(typeof module')[0]+"\n"+read('app.js')
write('GeniusIndex.html',read('index.html').replace(/<meta http-equiv=.*?<\/a>/,()=>'<script>'+js+'\nmountGI(false)</script>'))
fs.mkdirSync('dsh',{recursive:true})
write('dsh/client.js',[
"window.__ModuleLoader__.load({id:'dsh-genius-index',factory:()=>{",js,
"return {inject:[], apply(ctx){window.__giStop?.();const stop=mountGI(true);window.__giStop=stop;ctx.effect(()=>()=>{stop();if(window.__giStop===stop)delete window.__giStop})}}",
"}})"].join('\n'))
write('dsh/package.json',JSON.stringify({name:'dsh-genius-index',version:'0.3.0',type:'module',main:'./host.js',license:'MIT',exports:{'.':'./host.js','./client':'./client.js','./cordis.patch.yml':'./cordis.patch.yml','./package.json':'./package.json'},dsh:{bundle:{patch:'./cordis.patch.yml'},client:{platform:'web',inject:[],external:[]}}},null,2))
write('dsh/host.js','export const inject = []\nexport function apply() {}\n')
write('dsh/cordis.patch.yml','- insert:\n    - id: dsh-genius-index\n      name: dsh-genius-index\n')
write('dsh/LICENSE',read('LICENSE'))
