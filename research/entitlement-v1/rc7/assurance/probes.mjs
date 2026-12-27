import {readFileSync,writeFileSync} from 'node:fs'
import {probes} from './score.mjs'
const [q,l]=['queries','labels'].map(f=>JSON.parse(readFileSync(f+'.json')))
writeFileSync(process.argv[2],JSON.stringify(q.map((x,i)=>probes(x,l[i]))),{flag:'wx'})
