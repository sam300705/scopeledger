import {createHash} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const digest = file=>createHash('sha256').update(readFileSync(file)).digest('hex')
const files = ['../rc3/core/intake.mjs','../rc3/contracts/index.d.ts']
for(const directory of ['retrieval','evidence','tests','lab','release']) {
  for(const name of readdirSync(directory,{recursive:true})) {
    if(/\.(mjs|js|cjs|html|py|sh)$/.test(name)) files.push(directory+'/'+name)
  }
}
files.push('check.sh')
console.log(JSON.stringify({
  node:process.version, platform:process.platform, arch:process.arch,
  nodeBinarySHA256:digest(process.execPath), externalModels:[], runtimePackages:[],
  evidenceCommit:'e3c383c05fe5e9947754cc99bdf8148fc7112441',
  files:Object.fromEntries(files.sort().map(file=>[file,digest(file)]))
},null,2))
