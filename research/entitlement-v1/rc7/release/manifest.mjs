import {createHash} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const hash=file=>createHash('sha256').update(readFileSync(file)).digest('hex')
const files=['../rc3/core/intake.mjs','../rc3/contracts/index.d.ts','../rc6/retrieval/input.mjs',
  'contracts.d.ts','verify.sh','release/profile.json','release/development.jsonl','release/review.sha256']
for(const dir of ['retrieval','lab','tests','release','evidence']) {
  for(const path of readdirSync(dir,{recursive:true})) {
    if(/\.(mjs|js|cjs|html|py|sh)$/.test(path)) files.push(dir+'/'+path)
  }
}
console.log(JSON.stringify({node:process.version,platform:process.platform,arch:process.arch,
  nodeBinary:hash(process.execPath),models:[],runtimePackages:[],
  partner:'58a8cf9d37b197508c1074d4ba237e18695e1677',
  files:Object.fromEntries(files.sort().map(f=>[f,hash(f)]))},null,2))
