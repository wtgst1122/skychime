const { chromium }=require('playwright-core')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')
const start=async (release=false,viewport={width:1280,height:720})=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport})
  page.on('pageerror',error=>console.error(error))
  page.on('console',msg=>{if(['warning','error'].includes(msg.type()))console.log(msg.text().slice(0,350))})
  await page.goto(pathToFileURL(resolve(release?'dist/风铃之境.html':'preview.html')).href)
  return {browser,page}
}
module.exports=start
if(require.main===module)(async()=>{
 const {browser,page}=await start()
 const screen=async name=>page.screenshot({path:name+'.png'})
 await page.keyboard.press('Enter')
 await page.waitForFunction(()=>window.qa?.page==='play')
 await page.keyboard.press('h')
 await screen('help')
 await page.keyboard.press('Escape')
 await page.evaluate(()=>{qa.pause();qa.options.mute=true})
 for(const [index,id,portion,angle,tag] of [[0,0,0,0,'start'],[0,1,0,0,'first'],[0,2,0,0,'third'],[0,4,0,0,'fourth'],[0,0,0,3.14,'face'],[0,9,0,0,'gate'],[1,0,0,0,'chapter2'],[1,6,3.1,0,'puzzle'],[1,6,0,0,'center'],[2,1,0,0,'lift'],[2,3,0,0,'ring'],[2,5,0,0,'move'],[3,7,3,0,'puzzle2'],[3,13,0,0,'final']]){
   await page.evaluate(([index,id,portion,angle])=>{
     if(qa.game.state.index!==index){qa.enter(index,true);qa.pause()}
     const {game,world}=qa,place=game.map.islands[id]
     game.state.cp=id;game.state.solved=!!game.map.gate&&id>game.map.gate.id;game.reset()
     Object.assign(game.player,{z:place.z+portion})
     game.view.yaw=angle
     game.step(1/120,{x:0,z:0,held:false})
     qa.updateHUD(0)
     document.getElementById('dialog').hidden=true
     document.getElementById('fade').hidden=true
     world.draw(game.player,game.view,game.state,.04)
   },[index,id,portion,angle])
   await screen(tag)
 }
 await browser.close()
})().catch(error=>{console.error(error);process.exit(1)})
