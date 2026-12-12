import {chapters,routeFor,markNames} from './routes.js'
import {contains} from './world.js'
import {clamp} from './models.js'

const approach=(current,next,amount)=>current+clamp(next-current,-amount,amount)
const dist=(player,item)=>Math.hypot(player.x-item.x,player.z-item.z)
export function adventure(events,options){
  const view={},player={},state={}
  let map,chapter,coyote,jumpQueue,dashQueue,elapsed,dust=0,trail=0,previousHeight=0,springLock=0
  const {notify,tip,sfx,burst,store}=events
  function center(){view.yaw=0;view.pitch=.425;view.zoom=8.26;view.snap=true}
  function refill(){player.dash=true;player.double=state.index>0}
  function reset(fall=false){
    const place=map.islands[state.cp]
    Object.assign(player,{x:place.x,z:place.z+(place.type==='gate'?3.36:place.id===0?1:0),y:place.y,vx:0,vy:0,vz:0,yaw:0,boost:0,spin:0,squash:0,ground:place})
    jumpQueue=dashQueue=coyote=springLock=0;previousHeight=place.y;refill();center()
    for(const island of map.islands){island.crack=0;island.broken=0;island.active=island.type!=='bridge'||state.solved}
    for(const ring of map.rings)ring.used=false
    state.near=-1;state.inside=place.type==='gate'&&!state.solved;state.played=[];state.error=false
    state.highest=place.id
    if(fall){state.falls++;sfx('fall');events.flash();store();notify('已返回风旗',1.05)}
    tip(state.solved&&place.type==='gate'?'风桥已升起　·　继续向前':chapter.tips[place.id]||'',8)
  }
  function load(index,record,gems){
    chapter=chapters[index];map=routeFor(index);elapsed=0
    Object.assign(state,{index,cp:record?.cp||0,solved:!!record?.solved,played:[],near:-1,inside:false,gems,finished:false,seconds:record?.seconds||0,falls:record?.falls||0,seen:record?.seen||0,highest:record?.cp||0})
    if(!map.islands[state.cp]?.flag)state.cp=0
    reset();return map
  }
  function ringBell(){
    if(!state.inside)return
    if(state.near<0){tip('站上圆盘，按 @use 敲响对应的钟',3);return}
    const key=state.near,gate=map.gate
    state.error=false
    state.played.push(key);sfx('bell'+key)
    burst(gate.x+(key-1)*3.91,gate.y+1.09,gate.z,'#ffe67c',17)
    if(state.played.length===map.answer.length){
      if(!map.answer.every((note,index)=>note===state.played[index])){
        state.played=[];state.error=true;sfx('wrong')
        tip('顺序不对　·　从最后一枚有声风纹开始，倒着敲',4)
        return
      }
      state.solved=true;state.inside=false;state.near=-1
      map.islands[gate.id+1].active=true;burst(gate.x,gate.y+2,gate.z-4,'#baffef',45,1.8)
      notify('✦　风桥已升起　✦',3);sfx('save');tip('沿着前方的蓝色风桥，继续前进',5);store()
    }
  }
  function land(place){
    player.ground=place;player.y=previousHeight=place.y;player.boost=0;player.spin=0
    player.squash=clamp(-player.vy/18,.18,1);player.vy=0;coyote=.115;refill()
    for(const ring of map.rings)ring.used=false
    burst(player.x,place.y+.1,player.z,'#fff6c1',8,.59);sfx('land')
    if(place.type==='break'&&!place.crack){place.crack=options.assist?2.2:1.02;sfx('crack')}
    if(!place.side&&place.id>=state.highest){
      state.highest=place.id
      if(chapter.tips[place.id])tip(chapter.tips[place.id],6.6)
    }
    if(place.note!==null&&!(state.seen&(1<<place.id))){
      state.seen|=1<<place.id
      if(place.note>=0){sfx('bell'+place.note);notify('风纹　·　'+markNames[place.note],1.65)}
      else notify('无声的风纹',1.6)
      store()
    }
    if(place.flag&&place.id>state.cp){
      state.cp=place.id;sfx('save')
      if(place.type==='gate'){
        state.seen=map.islands.reduce((seen,part)=>part.note===null?seen:seen|(1<<part.id),state.seen)
        tip('走近风钟　·　按 @use 敲响',5)
      }else notify('✦　风旗已点亮　✦',1.9)
      store()
    }
  }
  function jump(speed,extra=false,spring=false){
    player.vy=speed;player.ground=null;player.boost=0;jumpQueue=coyote=0;player.squash=0
    if(extra){player.double=false;player.spin=.37}
    if(spring){springLock=.58;player.double=true}
    burst(player.x,player.y+.15,player.z,extra||spring?'#8cfff7':'#fff6be',spring?26:10,spring?1.45:.76)
    sfx(spring?'spring':extra?'double':'jump')
  }
  function step(dt,input){
    if(state.finished)return
    elapsed+=dt;state.seconds+=dt;springLock-=dt;dust-=dt;trail-=dt
    for(const place of map.islands){
      if(place.travel){
        const next=place.base+place.travel*Math.sin(elapsed*place.rate+place.id)
        if(place===player.ground)player.x+=next-place.x
        place.x=next
      }
      if(place.crack>0&&(place.crack-=dt)<=0){
        place.active=false;place.broken=2.93;place.crack=0;burst(place.x,place.y,place.z,'#ffb369',20,1.41);sfx('crumble')
      }
      if(place.broken>0&&(place.broken-=dt)<=0)place.active=true
    }
    const cos=Math.cos(view.yaw),sin=Math.sin(view.yaw)
    let mx=input.x*cos+input.z*sin,mz=-input.x*sin+input.z*cos
    const move=Math.hypot(mx,mz)
    if(move>1){mx/=move;mz/=move}
    if(player.ground)coyote=.115;else coyote-=dt
    player.spin=Math.max(0,player.spin-dt);player.squash=Math.max(0,player.squash-dt*6.69)
    if(player.boost<=0){
      const acceleration=(player.ground?74:41)*dt
      player.vx=approach(player.vx,mx*7.85,acceleration);player.vz=approach(player.vz,mz*7.85,acceleration)
      if(move>.05)player.yaw=Math.atan2(-mx,-mz)
      if(jumpQueue>0){
        if(player.ground||coyote>0)jump(options.assist?12.5:11.55)
        else if(player.double)jump(options.assist?12.25:11.16,true)
      }
      if(dashQueue>0&&player.dash){
        player.boost=options.assist?.222:.181;player.spin=0;player.dash=false;player.ground=null;player.vy=0
        player.vx=-Math.sin(player.yaw)*24;player.vz=-Math.cos(player.yaw)*24
        dashQueue=coyote=0;sfx('dash');burst(player.x,player.y+.7,player.z,'#c0fffb',14)
      }
    }
    jumpQueue-=dt;dashQueue-=dt
    const oldY=player.y
    player.x+=player.vx*dt;player.z+=player.vz*dt
    if(player.boost>0){
      player.boost=Math.max(0,player.boost-dt)
      if(trail<=0){trail=.014;burst(player.x,player.y+.82,player.z,'#80ffff',3,.67)}
      if(!player.boost){player.vx*=.35;player.vz*=.35;player.vy=.38}
    }else{
      if(player.ground&&(!player.ground.active||!contains(player.ground,player.x,player.z,.121)))player.ground=null
      if(!player.ground){
        const gravity=player.vy>0&&!input.held&&springLock<=0?55:28.4
        player.vy=Math.max(-31,player.vy-dt*gravity);player.y+=dt*player.vy
        if(player.vy<=0){
          const landing=map.islands.find(place=>place.active&&oldY>=place.y-.045&&player.y<=place.y+.004&&contains(place,player.x,player.z,.154))
          if(landing)land(landing)
        }
      }else if(move>.42&&dust<=0){dust=.117;burst(player.x,player.y+.047,player.z,'#fff7be',2,.4)}
    }
    if(player.ground?.type==='spring')jump(19.41,false,true)
    for(const ring of map.rings){
      if(!ring.used&&Math.abs(player.z-ring.z)<.69&&Math.hypot(player.x-ring.x,player.y+.88-ring.y)<2.34){
        ring.used=true;refill();burst(player.x,player.y+1,player.z,'#84fffe',27,1.33);sfx('ring');notify('风羽已恢复',1.1)
      }
    }
    chapter.bells.forEach(([id],index)=>{
      const place=map.islands[id]
      if(!(state.gems&(1<<index))&&place.active&&dist(player,place)<1.26&&Math.abs(place.y+.42-player.y)<1.47){
        state.gems|=1<<index;burst(place.x,place.y+1.32,place.z,'#ffe980',31,1.48);sfx('coin');notify('星铃　✦　'+count(state.gems)+' / 3',1.9);store()
      }
    })
    if(map.gate&&!state.solved){
      state.inside=player.ground===map.gate
      state.near=state.inside?[0,1,2].findIndex(key=>Math.hypot(player.x-map.gate.x-(key-1)*3.91,player.z-map.gate.z)<1.91):-1
      if(player.z<map.gate.z-4.66){player.z=map.gate.z-4.66;player.vz=0;player.boost=0;tip('风桥尚未出现　·　敲响三座风钟',3)}
    }
    if(player.y<previousHeight-6.8)reset(true)
    if(player.ground===map.exit&&dist(player,map.exit)<2.2){state.finished=true;events.finish()}
  }
  return {player,view,state,load,reset,step,center,ringBell,get map(){return map},pressJump(){jumpQueue=Math.max(.144,player.boost+.05)},pressDash(){dashQueue=Math.max(.146,player.boost+.05)},release(){jumpQueue=dashQueue=0}}
}
export const count=bits=>(bits&1)+((bits>>1)&1)+((bits>>2)&1)
