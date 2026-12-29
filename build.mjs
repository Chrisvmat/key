import fs from 'node:fs'
import {createHash} from 'node:crypto'
const files=fs.readdirSync('dist',{recursive:true}).filter(f=>fs.statSync('dist/'+f).isFile()&&f!=='sw.js').map(f=>'./'+f.replaceAll('\\','/'))
const sw=fs.readFileSync('sw.template','utf8')
const hash=createHash('sha256').update(sw)
for(const f of files)hash.update(f).update(fs.readFileSync('dist/'+f))
fs.writeFileSync('dist/sw.js','const assets='+JSON.stringify(files)+', version="'+hash.digest('hex').slice(0,16)+'";\n'+sw)
