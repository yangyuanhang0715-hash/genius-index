// Run with the desktop app closed. Only register this folder, no dependency resolution.
const fs = require('node:fs'), path = require('node:path'), os = require('node:os')
const root = path.resolve(process.env.DSH_HOME || path.join(os.homedir(), '.dsh'), 'profiles/desktop')
const file = path.join(root, 'package.json'), src = path.join(__dirname, 'dsh')
const name = 'dsh-genius-index', dest = path.join(root,'node_modules',name)
const raw = fs.readFileSync(file,'utf8'), pkg = JSON.parse(raw)
if(pkg.name !== 'dsh-profile-desktop' || !Array.isArray(pkg.dsh?.profile?.bundles) || !pkg.dependencies)
 throw Error('Unsupported desktop profile. Open DSH once and check DSH_HOME.')
if(require('./dsh/package.json').name !== name || !fs.existsSync(path.join(src,'client.js'))) throw Error('Missing plugin')
const link = 'link:'+src.replaceAll('\\','/')
if(pkg.dependencies[name] && pkg.dependencies[name] !== link) throw Error('Existing installation in another folder')
const exists = fs.lstatSync(dest,{throwIfNoEntry:false})
if(exists && (!exists.isSymbolicLink() || fs.realpathSync(dest)!==fs.realpathSync(src))) throw Error('Another installation exists')
const bundles = pkg.dsh.profile.bundles
const changed = !pkg.dependencies[name] || !bundles.includes(name)
pkg.dependencies[name] = link
if(!bundles.includes(name)) bundles.push(name)
if(changed) fs.copyFileSync(file,file+'.before-gi-'+Date.now(),fs.constants.COPYFILE_EXCL)
if(!exists) fs.symlinkSync(src,dest,process.platform==='win32'?'junction':'dir')
if(changed) {
 const temp=file+'.gi-'+process.pid
 fs.writeFileSync(temp,JSON.stringify(pkg,null,2)+'\n',{flag:'wx'})
 fs.renameSync(temp,file)
}
console.log(name,require(path.join(dest,'package.json')).version,'registered. Restart DSH.')
