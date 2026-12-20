#!/usr/bin/env bash
set -eu
out=${1:-outputs/study}
mkdir -p "$out"
cat > "$out/style.css" <<'CSS'
@page{size:A4;margin:17mm}
body{font:11pt/1.44 "Liberation Sans",sans-serif;color:#20344a;margin:auto;max-width:850px}
h1,h2,h3{line-height:1.15;break-after:avoid;color:#105557}
h1{font-size:24pt;border-top:5px solid #148675;padding-top:14px}
table{border-collapse:collapse;width:100%;font-size:10pt}
th,td{padding:5px;border-bottom:1px solid #acc}
pre,table,p,li{break-inside:avoid}
pre{font-size:9pt;background:#ecf6f5;padding:12px}
a{overflow-wrap:anywhere}
CSS
for name in paper defense slides; do
  pandoc "docs/study/$name.md" -s -M "pagetitle=ScopeLedger $name" -c style.css -o "$out/$name.html"
  pandoc "docs/study/$name.md" -o "$out/$name.docx"
done
pandoc docs/study/slides.md -o "$out/slides.pptx"
node --input-type=module - "$out" <<'JS'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
import {readFileSync} from 'node:fs'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
try {
 const page=await browser.newPage({offline:true})
 for(const name of ['paper','defense','slides']){
   const base=process.argv[2]+'/'+name
   await page.setContent(readFileSync(base+'.html','utf8').replace(/<link[^>]*>/g,''))
   await page.addStyleTag({path:process.argv[2]+'/style.css'})
   if(name==='slides')await page.addStyleTag({content:'@page{size:13in 7.3125in;margin:.7in}body{font-size:20pt;max-width:none}h2{break-before:page;font-size:34pt}h1{font-size:50pt}table{font-size:18pt}'})
   await page.pdf({path:base+'.pdf',preferCSSPageSize:true,printBackground:true})
 }
}finally{await browser.close()}
JS
