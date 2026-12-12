const start=require('./check.cjs')
const assert=require('node:assert/strict')
function play({assist,collect}) {
  const results=[]
  qa.options.mute=true
  qa.options.assist=assist
  for(let index=0;index<4;index++){
    qa.enter(index,true)
    const {game}=qa,{player,state,map}=game
    const step=1/120
    const walk=(x=0,z=0,held=false)=>game.step(step,{x,z,held})
    let message='',traces=[]
    function aim(x,z,brake){
      const dx=x-player.x,dz=z-player.z,length=Math.hypot(dx,dz)
      const speed=brake?Math.min(1,length*(player.ground?1.23:.83)):1
      return [dx/(length||1)*speed,dz/(length||1)*speed]
    }
    function stand(x,z){
      for(let tick=0;tick<230&&!state.finished;tick++){
        if(Math.hypot(x-player.x,z-player.z)<.16&&Math.hypot(player.vx,player.vz)<1.6)return
        walk(...aim(x,z,true))
      }
    }
    const route=Array.from({length:map.exit.id+1},(_,num)=>num)
    const extra=[[2,8],[2,8],[2,10],[4,10]]
    if(collect)extra[index].forEach((from,num)=>route.splice(route.indexOf(from)+1,0,map.exit.id+num+1,from))
    let wrong=0,activated=0
    for(let cursor=1;cursor<route.length;cursor++){
      const from=map.islands[route[cursor-1]],to=map.islands[route[cursor]]
      if(from.type==='gate'){
        const keys=index===1?[0,2,1]:[1,0,2]
        for(const key of keys.slice().reverse()){stand(from.x+(key-1)*3.91,from.z);game.ringBell()}
        if(state.played.length===0&&!state.solved)wrong++
        for(const key of keys){stand(from.x+(key-1)*3.91,from.z);game.ringBell()}
        if(!state.solved){message='gate not solved';break}
        stand(from.x,from.z-1.8)
      }
      if(!['break','spring','move'].includes(from.type))stand(from.x,from.z)
      if(from.type==='move'&&collect)for(let tick=0;tick<46;tick++)walk(...aim(from.x,from.z,true))
      if(from.type==='break'&&collect)for(let tick=0;tick<24;tick++)walk(...aim(from.x,from.z,true))
      const spring=from.type==='spring'
      const ringPath=Math.abs(from.z-to.z)>18
      const targetX=()=>to.travel?to.base+to.travel*Math.sin((state.seconds+1.2)*to.rate+to.id):to.x
      const span=()=>Math.hypot(targetX()-player.x,to.z-player.z)
      const maxRun=from.type==='gate'?4:Math.min(from.w,from.d)*.5-.5
      const runLength=ringPath?1.77:Math.min(maxRun,Math.max(.8,span()-(index===0?5.7:8.3)))
      if(!spring){
        for(let tick=0;tick<95&&Math.hypot(from.x-player.x,from.z-player.z)<runLength;tick++)walk(...aim(targetX(),to.z,false))
        game.pressJump()
      }
      const jumpAt=span(),extra=index!==0&&(ringPath||jumpAt>5.7||to.y-from.y>1.65)
      const dashed=spring||ringPath||jumpAt>(extra?8.3:5.9)||to.y-from.y>2.5
      const trace=[from.id+'→'+to.id,+jumpAt.toFixed(1),extra,dashed]
      let jumped=false,clear=false,dashSent=false,lastJump=0,ringSeen=0,hasLeft=false
      for(let tick=0;tick<500&&!state.falls;tick++){
        const at=tick*step
        const used=map.rings.filter(ring=>ring.used).length
        if(used>ringSeen){
          ringSeen=used;activated++
          trace.push(['ring',+player.y.toFixed(1),+(player.z-from.z).toFixed(2)])
        }
        if(ringSeen&&player.double&&player.boost<=0&&player.vy<1){
          game.pressJump();lastJump=at;dashSent=false
        }else if(extra&&!jumped&&at>=(spring?.66:.39)){
          jumped=true;game.pressJump();lastJump=at
        }
        if(dashed&&!dashSent&&(!extra||jumped)&&at-lastJump>=(ringPath?.29:.39)&&span()>(assist?4.5:3.6)){
          dashSent=true;game.pressDash()
        }
        const nextX=to.travel&&tick<78?to.base+to.travel*Math.sin((state.seconds+1.2-at)*to.rate+to.id):to.x
        walk(...aim(nextX,to.z,true),true)
        if(!player.ground)hasLeft=true
        if(player.ground===to||(to.type==='spring'&&player.vy>18.9&&player.y===to.y)){clear=true;break}
        if(hasLeft&&player.ground)break
        if(player.y<from.y-3.4)break
      }
      traces.push(trace)
      if(!clear){message='Missed '+from.id+'→'+to.id+' end '+[player.x,player.y,player.z].map(num=>num.toFixed(1))+' goal '+[to.x,to.y,to.z].map(num=>num.toFixed(1));break}
    }
    if(!message)stand(map.exit.x,map.exit.z)
    results.push({chapter:index+1,pass:state.finished,solved:state.solved,wrong,activated,gems:state.gems,falls:state.falls,message,traces:traces.slice(-2)})
  }
  return results
}
;(async()=>{
  const {browser,page}=await start(false,{width:800,height:500})
  for(const opts of [{assist:false,collect:true},{assist:true,collect:true}]){
    const result=await page.evaluate(play,opts)
    for(const stage of result){
      assert.ok(stage.pass&&stage.gems===7,JSON.stringify({opts,stage}))
      if([2,4].includes(stage.chapter))assert.ok(stage.solved&&stage.wrong===1,JSON.stringify(stage))
      assert.equal(stage.activated,[0,0,2,3][stage.chapter-1])
    }
    console.log((opts.assist?'Assist':'Normal')+' passed: 4 chapters, 12 bells, 2 puzzles and 5 rings')
  }
  await browser.close()
})().catch(error=>{console.error(error);process.exit(1)})
