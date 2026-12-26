import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { breakdown } from './breakdown.mjs'

if (process.argv.length!==3) throw new TypeError('Expected one local module path')
const {retrieve}=await import(pathToFileURL(resolve(process.argv[2])))
if (typeof retrieve!=='function') throw new TypeError('Expected named retrieve function')
const result=breakdown(retrieve)
console.log(JSON.stringify(result,null,2))
if (!result.accepted) process.exitCode=1
