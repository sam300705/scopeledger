import {readFileSync} from 'node:fs'
import {domains,firms} from './design.mjs'
import assert from 'node:assert/strict'
function lines(name) {
  return readFileSync(new URL(name,import.meta.url),'utf8').trim().split('\n').filter(Boolean)
}
export function author() {
  const rows=[]
  for(const line of lines('patterns.txt')) {
    const [family,tags,questions,answer,near]=line.split('|')
    assert(near && questions.split('~').length===3,line)
    for(const [i,[domain,X,Y,Z]] of domains.entries()) for(const [j,A] of firms.entries()) {
      const vars={X,Y,Z,A,B:firms[(j+1)%3],D:domain}
      const fill=s=>s.replace(/\b[XYZABD]\b/g,k=>vars[k])
      const form=(i+j)%3
      const gold=answer?fill(answer).split('~'):[]
      const texts=[...gold,...fill(near).split('~'),fill('B tracks Y in the D register.'),
        fill('A keeps a D inventory of X.')]
      const language=tags.includes('multiLang')?['es','fr','de'][form]:'en'
      rows.push({family,domain,language,tags:tags.split(','),form,origin:'grid',
        query:fill(questions.split('~')[form]),texts,gold})
    }
  }
  for(const block of lines('authored.txt').join('\n').split(/^@/m).filter(Boolean)) {
    const [domain,...entries]=block.trim().split('\n')
    const triples=entries.map(s=>s.split('|'))
    assert.equal(entries.length,5,domain)
    const texts=triples.map(t=>t[0])
    for(const [text,...questions] of triples) {
      assert.equal(questions.length,2)
      for(const query of questions) rows.push({family:'memo-'+domain,domain,language:'en',
        origin:'individual',tags:['memo'],query,texts,gold:[text]})
    }
  }
  return rows
}
