import {build} from 'esbuild'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
const test=process.argv.includes('--test')
const read=name=>readFile(new URL(name,import.meta.url),'utf8')
const image=async name=>'data:image/webp;base64,'+(await readFile(new URL(`src/${name}.webp`,import.meta.url))).toString('base64')
const result=await build({entryPoints:['src/game.js'],bundle:true,format:'iife',target:'es2020',write:false,minify:!test,legalComments:'none',define:{__TEST__:String(test)}})
const css=await read('src/style.css')
const credits=await read('node_modules/three/LICENSE')
const page=(await read('src/index.html')).replace('STYLES',()=>`<style>${css}</style>`).replace('COVER_URL',await image('cover')).replace('LOGO_URL',await image('logo')).replace('SKY_URL',await image('sky')).replace('GAME_JS',()=>`<!-- ${credits} -->\n<script>${result.outputFiles[0].text.replaceAll('</script','<\\/script')}</script>`)
if(!test)await mkdir('dist',{recursive:true})
await writeFile(test?'preview.html':'dist/风铃之境.html',page)
