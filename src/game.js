import {chapters,marks,tones,markNames} from './routes.js'
import {clamp} from './models.js'
import {createWorld} from './world.js'
import {adventure,count} from './run.js'
import {soundscape} from './sound.js'

const el=id=>document.getElementById(id)
const art={
  play:'<path fill="currentColor" stroke-width="1.7" d="M6 4Q6 2 8 3L21 11Q22 12 21 13L8 21Q6 22 6 20Z"/>',
  book:'<path d="M12 6C9 4 6 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-4-1-7 0-10 2Zm0 0v15M6 8l2 .6M6 12l2 .6"/>',
  settings:'<path d="m9.7 2-.5 2.3L7 5.6l-2.4-.7-2.3 4L4.1 11v2l-1.8 2.1 2.3 4 2.4-.7 2.2 1.3.5 2.3h4.6l.5-2.3 2.2-1.3 2.4.7 2.3-4-1.8-2.1v-2l1.8-2.1-2.3-4-2.4.7-2.2-1.3-.5-2.3Z"/><circle cx="12" cy="12" r="3.6"/>',
  sound:'<path d="M3 9h4l5-4v14l-5-4H3Zm13-.7a5 5 0 0 1 0 7.4M18.8 5a9.5 9.5 0 0 1 0 14"/>',
  mute:'<path d="M3 9h4l5-4v14l-5-4H3Zm13 0 6 6m0-6-6 6"/>',
  full:'<path d="M9 4H4v5m11-5h5v5m0 6v5h-5M4 15v5h5"/>',
  mini:'<path d="M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4"/>',
  pause:'<path stroke-width="4" d="M8 5v14M16 5v14"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',
  pad:'<path d="M7 5h10c3 0 4 3 5 10 .5 4-2.7 5.8-5.2 2.7L15 16H9l-1.8 1.7C4.7 20.8 1.5 19 2 15 3 8 4 5 7 5ZM6 11h4M8 9v4m7-1h.2m2.8-2h.2"/>',
  bell:'<path d="M5 11c0-9 14-9 14 0 0 5 3 5 3 7H2c0-2 3-2 3-7Zm5 10q2 2 4 0M12 2v2"/>',
  dash:'<path d="M2 8h11a2.6 2.6 0 1 0-2.6-2.6M5 12h13a3.2 3.2 0 1 0-3.2-3.2M2 16h10a2.8 2.8 0 1 1-2.8 2.8"/>',
  feather:'<path d="M4 21 16 9M6 19C5 6 12 2 21 3c0 4-1 7-3 9l-5 1 3 1c-1 3-5 5-10 5Z"/>',
  map:'<path d="M2 6l6-3 8 3 6-3v15l-6 3-8-3-6 3Zm6-3v15m8-12v15"/>',
  home:'<path d="m2 11 10-9 10 9M5 9v12h5v-7h4v7h5V9"/>',reset:'<path d="M4 4v6h6M4 10a8.6 8.6 0 1 1 .4 6"/>'
}
const icon=name=>`<svg aria-hidden="true" viewBox="0 0 24 24">${art[name]}</svg>`
const keycap=(key,pad=false)=>`<kbd class="${pad?'pad':''}">${key}</kbd>`
const keys={move:['WASD','左摇杆'],jump:['空格','A'],dash:['Shift','X'],use:['E','Y'],center:['F','R3'],help:['H','LB'],reset:['R','View']}
const timeText=seconds=>`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(Math.floor(seconds%60)).padStart(2,'0')}`
const saveKey='skychime:2026:run-v1'
let data={latest:-1,access:0,gems:[0,0,0,0],best:[0,0,0,0],slots:[null,null,null,null]},stored={},canStore=true
try{stored=JSON.parse(localStorage.getItem(saveKey)||'{}');if(stored.data?.slots?.length===4)data=stored.data}catch{canStore=false}
const options={mute:false,music:true,sensitivity:1,assist:false,timer:false,hd:true,...stored.options}
const audio=soundscape(options),sfx=audio.play
let page='title',game=null,world=null,menu=[],choice=0,usingPad=false,connected=false,messageTimer,dialogBack=null,tipText='',tipLife=0,noticeLife=0,lastPrompt='',lastPuzzle='',chargeStatus='',lastFrame=0,accum=0
const pressed=new Set(),stick={x:0,z:0,h:0,v:0,jump:false}
function message(text){clearTimeout(messageTimer);el('message').textContent=text;el('message').hidden=false;messageTimer=setTimeout(()=>el('message').hidden=true,2600)}
function write(){try{localStorage.setItem(saveKey,JSON.stringify({data,options}));canStore=true}catch{canStore=false}}
function store(){
  if(!game||game.state.finished||game.state.index===undefined)return
  const {index,cp,seconds,falls,seen,solved,gems}=game.state
  data.latest=index;data.slots[index]={cp,seconds,falls,seen,solved};data.gems[index]=gems;write()
}
function flash(){el('fade').classList.remove('flash');void el('fade').offsetWidth;el('fade').classList.add('flash')}
function tip(text,duration){tipText=text;tipLife=duration}
function notify(text,duration){el('banner').textContent=text;noticeLife=duration}
function inputLabel(text){return text.replace(/@(move|jump|dash|use|center|help|reset)/g,(_,key)=>keycap(keys[key][+usingPad],usingPad))}
function footer(){
  el('navigation').innerHTML=usingPad?`<span>${keycap('十字键',true)}选择</span><span>${keycap('A',true)}确认</span><span>${keycap('B',true)}返回</span>`:`<span>${keycap('↑')}${keycap('↓')}选择</span><span>${keycap('Enter')}确认</span>`
  el('controller').innerHTML=icon('pad')+(connected?'手柄已连接':'支持手柄')
}
function modalKeys(){
  return usingPad?keycap('A',true)+' 确认'+(dialogBack?'　'+keycap('B',true)+' 返回':''):keycap('↑ ↓')+' 选择　'+keycap('Enter')+' 确认'+(dialogBack?'　'+keycap('Esc')+' 返回':'')
}
function setPad(value){
  if(value===usingPad)return
  usingPad=value;footer()
  if(!el('dialog').hidden)el('panel').querySelector('.footnote').innerHTML=modalKeys()
}
function select(index,quiet=false){
  if(!menu.length)return
  const next=(index+menu.length)%menu.length
  if(choice!==next&&!quiet)sfx('move')
  choice=next;menu.forEach(({button},position)=>{button.classList.toggle('selected',position===choice);button.setAttribute('aria-current',position===choice?'true':'false')})
  if(page!=='title')menu[choice].button.scrollIntoView({block:'nearest'})
}
function actions(target,items,selected=0){
  menu=[];target.replaceChildren()
  for(const [name,label,run,side=''] of items){
    const button=document.createElement('button');button.className='action';button.disabled=!run
    button.innerHTML=`${name?icon(name):''}<span>${label}</span>${side?`<small>${side}</small>`:''}`;target.append(button)
    if(!run)continue
    const index=menu.length;menu.push({button,run})
    button.onpointerenter=()=>select(index)
    button.onclick=()=>{select(index,true);accept()}
  }
  select(selected,true)
}
function accept(direction=1){audio.start();sfx('enter');menu[choice]?.run(direction)}
function back(){if(page==='play'){pause();return}if(dialogBack){sfx('back');dialogBack()}}
function clearKeys(){pressed.clear();game?.release();drag=null;accum=0}
function modal(id,title,content,items,returnTo,settings=false,wide=false,selected=0){
  clearKeys();page=id;dialogBack=returnTo;el('dialog').hidden=false
  const panel=el('panel');panel.className=wide?'wide':''
  panel.innerHTML=`${returnTo?`<button class="circle close" aria-label="返回">${icon('close')}</button>`:''}<h2>${title}</h2>${content}<nav class="${settings?'settings':''}"></nav><div class="footnote">${modalKeys()}</div>`
  if(returnTo)panel.querySelector('.close').onclick=back
  actions(panel.querySelector('nav'),items,selected)
}
function home(){
  clearKeys();page='title';dialogBack=null;el('dialog').hidden=el('hud').hidden=el('game').hidden=el('pause').hidden=true;el('title').hidden=false
  const menuItems=[['play',data.latest<0?'开始冒险':'继续冒险',()=>enter(Math.max(0,data.latest))]]
  if(data.latest>=0)menuItems.push(['map','章节选择',()=>choose(home)])
  menuItems.push(['book','操作指南',()=>guide(home)],['settings','游戏设置',()=>settings(home)])
  actions(el('mainMenu'),menuItems);footer()
}
function enter(index,restart=false){
  audio.start()
  if(!world){
    try{world=createWorld(el('game'),options)}catch(error){console.error(error);message('无法启动 3D 画面，请用开启硬件加速的 Chrome 或 Edge 浏览器打开。');return}
    game=adventure({sfx,notify,tip,store,burst:world.burst,flash,finish},options)
  }
  const record=restart?null:data.slots[index]
  const map=game.load(index,record,data.gems[index]);world.load(map,chapters[index]);store()
  el('name').textContent=chapters[index].name;el('crest').textContent='0'+(index+1)
  noticeLife=0;lastPuzzle=lastPrompt=chargeStatus=''
  el('puzzle').hidden=el('tip').hidden=true;el('collect').dataset.bits='';el('title').hidden=true
  el('game').hidden=el('hud').hidden=el('pause').hidden=false
  if(!canStore)message('此环境无法保存进度，本次游戏仍可正常游玩。')
  resume();flash();world.draw(game.player,game.view,game.state,0)
}
function resume(){clearKeys();menu=[];dialogBack=null;page='play';el('dialog').hidden=true;lastFrame=performance.now();updateHUD(0)}
function pause(){
  store();const {index,seconds,gems}=game.state
  modal('pause','旅途暂停',`<p class="summary">${chapters[index].name}　·　${timeText(seconds)}　·　星铃 ${count(gems)} / 3</p>`,[
    ['play','继续冒险',resume],['reset','返回风旗',()=>{game.reset();resume();flash()}],['book','操作指南',()=>guide(pause)],['settings','游戏设置',()=>settings(pause)],['map','章节选择',()=>choose(pause)],['home','返回标题',home]
  ],resume)
}
function choose(returnTo){
  const list=chapters.map((level,index)=>['',`0${index+1}　${level.name}`,data.access>=index?()=>enter(index):null,data.access<index?'未开启':`${data.slots[index]?.cp?'风旗 · ':''}✦ ${count(data.gems[index])} / 3`])
  const best=data.best.map((value,index)=>value?`0${index+1}　${timeText(value)}`:'').filter(Boolean)
  modal('choose','章节选择',`<p class="summary">星铃 ${totalGems()} / 12　·　章节进度分别保存</p>${best.length?`<p class="lore">最佳时间　${best.join('　')}</p>`:''}`,list,returnTo,true)
}
const totalGems=()=>data.gems.reduce((sum,bits)=>sum+count(bits),0)
function rune(code){return `<span class="rune${code<0?' off':''}" style="color:${tones[code<0?-code-1:code]}">${marks[code<0?-code-1:code]}</span>`}
function guide(returnTo){
  const rows=[['移动','WASD','左摇杆'],['转动镜头','鼠标拖动 / 方向键','右摇杆'],['跳跃 / 二段跳','空格','A'],['冲刺','Shift / 右键','X / RB'],['敲响风钟','E','Y'],['镜头归位','F','R3'],['回到风旗','R','View'],['暂停 / 返回','Esc','Menu / B'],['操作指南','H','LB'],['调整距离','滚轮','LT / RT']]
  let lore='<p><strong>风门</strong>　跑向岛屿边缘，按住跳跃，在空中冲刺。穿过终点的金环就能前往下一章。星铃是可选收集品。</p><p><strong>风羽</strong>　从第二章起，空中还能再跳一次。落地或穿过青色风环会恢复二段跳和冲刺。</p>'
  if(returnTo!==home&&game){
    const record=game.map.islands.filter(place=>place.note!==null&&(game.state.seen&(1<<place.id))).map(place=>rune(place.note))
    if(record.length)lore+=`<p><strong>风纹记录</strong>　${record.join(' › ')}　回声先送回最后一声，划去的风纹不发声。</p>`
    lore+=`<p><strong>本章提示</strong>　${inputLabel(chapters[game.state.index].tips[game.state.highest]||chapters[game.state.index].caption)}</p>`
  }else lore+='<p><strong>风旗</strong>　落地即存档。跌落后自动返回最近的风旗。可以在设置中开启辅助模式。</p>'
  modal('guide','操作指南',`<div class="guide">${rows.map(([label,key,pad])=>`<div><span>${label}</span>${keycap(key)}${keycap(pad,true)}</div>`).join('')}</div><div class="lore">${lore}</div>`,[['','知道了',returnTo]],returnTo,false,true)
}
function settings(returnTo,selected=0){
  const labels=['游戏声音','背景音乐','镜头灵敏度','画面质量','显示计时','辅助模式']
  const list=['mute','music','sensitivity','hd','timer','assist'].map((key,index)=>{
    const value=options[key],current=key==='sensitivity'?value+' ×':key==='hd'?(value?'高清':'流畅'):(key==='mute'?!value:value)?'开启':'关闭'
    return ['',labels[index],direction=>{
      if(key==='sensitivity')options[key]=Math.round((value+direction*.25)*100)/100
      else options[key]=!value
      if(options.sensitivity>2)options.sensitivity=.5;if(options.sensitivity<.5)options.sensitivity=2
      if(key==='hd')world?.resize()
      if(key==='mute')updateSound()
      write();settings(returnTo,index)
    },`‹　${current}　›`]
  })
  modal('settings','游戏设置','<p class="summary">辅助模式会放慢动作，增强跳跃和冲刺，延缓碎石坍塌。</p>',list,returnTo,true,false,selected)
}
function finish(){
  const {seconds,index,falls,gems}=game.state,last=index===chapters.length-1
  data.gems[index]=gems;data.slots[index]=null;data.best[index]=Math.min(data.best[index]||Infinity,seconds)
  data.access=Math.max(data.access,Math.min(index+1,3));data.latest=last?3:index+1;write();sfx('win')
  const stats=[['本章用时',timeText(seconds)],['跌落次数',falls],['本章星铃',`${count(gems)} / 3`]]
  const caption=last?`四座风门都已苏醒，风铃的歌声回到了云海。<br>星铃收集　${totalGems()} / 12${totalGems()===12?'　✦　全收集达成':''}`:`${chapters[index].name}　·　风门已开启`
  const items=[['reset','重玩本章',()=>enter(index,true)],['map','章节选择',()=>choose(finishMenu)],['home','返回标题',home]]
  if(!last)items.unshift(['play','前往下一章',()=>enter(index+1)])
  function finishMenu(){modal('clear',last?'逐风之旅完成':'穿越风门',`<p class="summary">${caption}</p><div class="stats">${stats.map(([name,value])=>`<div class="stat"><b>${value}</b>${name}</div>`).join('')}</div>`,items,null)}
  finishMenu()
}
function updateSound(){el('sound').innerHTML=icon(options.mute?'mute':'sound');el('sound').setAttribute('aria-label',options.mute?'开启声音':'静音');audio.sync()}
function toggleSound(){options.mute=!options.mute;updateSound();write()}
function updateHUD(dt){
  const {state,player}=game
  tipLife-=dt;noticeLife-=dt;el('banner').hidden=noticeLife<=0||state.inside
  const raw=state.inside?(tipLife>0&&state.error?tipText:state.near<0?'靠近风钟　·　按 @use 敲响':'按 @use 敲响「'+markNames[state.near]+'」钟'):tipLife>0?tipText:''
  const prompt=inputLabel(raw)
  if(prompt!==lastPrompt){lastPrompt=prompt;el('tip').innerHTML=prompt;el('tip').hidden=!prompt}
  el('clock').hidden=!options.timer
  if(options.timer&&el('clock').textContent!==timeText(state.seconds))el('clock').textContent=timeText(state.seconds)
  if(el('collect').dataset.bits!==String(state.gems)){
    el('collect').dataset.bits=state.gems;el('collect').innerHTML=[0,1,2].map(index=>`<span class="${state.gems&(1<<index)?'taken':''}">${icon('bell')}</span>`).join('')
  }
  const charges=`${player.double}:${player.dash}:${usingPad}:${state.index}`
  if(charges!==chargeStatus){
    chargeStatus=charges
    const ability=(name,control,charged)=>`<div class="charges ${charged?'':'empty'}">${icon(name)}${keycap(keys[control][+usingPad],usingPad)}</div>`
    el('abilities').innerHTML=ability('dash','dash',player.dash)+(state.index?ability('feather','jump',player.double):'')
  }
  const puzzle=state.inside?`on${state.played.join('')}`:''
  if(puzzle!==lastPuzzle){
    lastPuzzle=puzzle;el('puzzle').hidden=!puzzle
    if(puzzle)el('puzzle').innerHTML=`<div class="row">沿途风纹　${chapters[state.index].notes.map(rune).join(' › ')}</div><small>${state.index===3?'无声的风纹不会回应，':''}回声先送回最后一声</small><div class="row">已敲响　${[0,1,2].map(index=>state.played.length>index?rune(state.played[index]):'◇').join('　')}</div>`
  }
}

let drag=null,previousButtons=[],stickLatch=false,activePad=-1
const isDown=code=>pressed.has(code)?1:0
function command(name){
  if(name==='back'){back();return}
  if(page!=='play'){
    if(name==='down'||name==='up')select(choice+(name==='down'?1:-1))
    if((name==='left'||name==='right')&&page==='settings')accept(name==='left'?-1:1)
    if(name==='jump'||name==='accept')accept()
    if(name==='help'&&page==='guide')back()
    return
  }
  if(name==='jump')game.pressJump()
  if(name==='dash')game.pressDash()
  if(name==='center')game.center()
  if(name==='use')game.ringBell()
  if(name==='reset'){game.reset();flash();sfx('back')}
  if(name==='help')guide(resume)
}
const inputKeys={Space:'jump',ShiftLeft:'dash',ShiftRight:'dash',KeyE:'use',KeyF:'center',KeyR:'reset',Escape:'back',KeyH:'help',Enter:'accept',NumpadEnter:'accept',ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right'}
window.addEventListener('keydown',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey)return
  const code=event.code
  if(!inputKeys[code]&&code!=='KeyM')return
  event.preventDefault();if(event.repeat)return
  audio.start();setPad(false);pressed.add(code)
  if(code==='KeyM'){toggleSound();return}
  command(inputKeys[code])
})
window.addEventListener('keyup',event=>pressed.delete(event.code))
window.addEventListener('pointerdown',()=>{audio.start();setPad(false)})
const surface=el('game')
surface.oncontextmenu=event=>event.preventDefault()
surface.onpointerdown=event=>{
  if(page!=='play')return
  if(event.button===2)command('dash')
  if(event.button===0){surface.setPointerCapture(event.pointerId);drag={x:event.clientX,y:event.clientY}}
}
function aim(horizontal,vertical){
  const view=game.view
  view.yaw-=horizontal*options.sensitivity;view.pitch=clamp(view.pitch+vertical*options.sensitivity,.084,1.15)
}
surface.onpointermove=event=>{
  if(!drag||page!=='play')return
  aim((event.clientX-drag.x)*.0054,(event.clientY-drag.y)*.0041);drag.x=event.clientX;drag.y=event.clientY
}
surface.onlostpointercapture=surface.onpointercancel=surface.onpointerup=()=>drag=null
surface.onwheel=event=>{if(page==='play')game.view.zoom=clamp(game.view.zoom+event.deltaY*.005,4.9,12)}
const axis=value=>Math.abs(value||0)<.19?0:Math.sign(value)*(Math.abs(value)-.19)/.81
const bindings={0:'jump',1:'back',2:'dash',3:'use',4:'help',5:'dash',8:'reset',9:'back',11:'center',12:'up',13:'down',14:'left',15:'right'}
function pollPad(dt){
  let devices
  try{devices=Array.from(navigator.getGamepads?.()||[]).filter(Boolean)}catch{devices=[]}
  const device=devices.find(pad=>pad.buttons.some(button=>button.pressed)||pad.axes.some(value=>Math.abs(value)>.32))||devices.find(pad=>pad.index===activePad)||devices[0]
  if(!device){
    if(connected){
      connected=false;activePad=-1;Object.assign(stick,{x:0,z:0,h:0,v:0,jump:false});previousButtons=[];stickLatch=false
      if(usingPad&&page==='play')pause();setPad(false);footer();message('手柄已断开，可使用键鼠继续')
    }
    return
  }
  if(activePad!==device.index){activePad=device.index;previousButtons=[];connected=true;footer()}
  const buttons=device.buttons.map(button=>button.pressed),axes=device.axes.map(axis)
  Object.assign(stick,{x:axes[0]||0,z:axes[1]||0,h:axes[2]||0,v:axes[3]||0,jump:!!buttons[0]})
  if(buttons.some(Boolean)||axes.some(value=>Math.abs(value)>.14)){setPad(true);audio.start()}
  if(page!=='play'){
    const largest=Math.max(Math.abs(stick.z),Math.abs(stick.x))
    if(largest<.27)stickLatch=false
    if(largest>.57&&!stickLatch){
      stickLatch=true
      command(Math.abs(stick.z)>Math.abs(stick.x)?(stick.z>0?'down':'up'):(stick.x>0?'right':'left'))
    }
  }else game.view.zoom=clamp(game.view.zoom+((device.buttons[6]?.value||0)-(device.buttons[7]?.value||0))*7.5*dt,4.9,12)
  for(const key in bindings){if(buttons[key]&&!previousButtons[key])command(bindings[key])}
  previousButtons=buttons
}
function blur(){clearKeys();if(page==='play')pause();audio.suspend()}
window.addEventListener('blur',blur)
window.addEventListener('pagehide',()=>{if(page==='play')store()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)blur()})
el('screen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{message('当前窗口不支持全屏，请尝试按 F11。')}}
document.addEventListener('fullscreenchange',()=>el('screen').innerHTML=icon(document.fullscreenElement?'mini':'full'))
el('screen').innerHTML=icon('full');el('pause').innerHTML=icon('pause');el('sound').innerHTML=icon(options.mute?'mute':'sound');el('help').innerHTML=icon('book')
el('pause').onclick=pause;el('sound').onclick=toggleSound;el('help').onclick=()=>guide(resume)
for(let index=0;index<39;index++){
  const mote=document.createElement('i'),size=3+Math.random()*12
  mote.style.cssText=`left:${Math.random()*96}%;top:${Math.random()*106}%;width:${size}px;height:${size*1.29}px;animation-delay:-${Math.random()*12}s;animation-duration:${5+Math.random()*10}s`
  el('motes').append(mote)
}
function frame(now){
  const dt=clamp((now-lastFrame)/1000,0,.075);lastFrame=now
  if(!document.hidden&&document.hasFocus()){pollPad(dt);audio.tick(page==='title'?0:game?.state.index||0)}
  if(page==='play'){
    const input={x:isDown('KeyD')-isDown('KeyA')+stick.x,z:isDown('KeyS')-isDown('KeyW')+stick.z,held:!!isDown('Space')||stick.jump}
    aim((stick.h+isDown('ArrowRight')-isDown('ArrowLeft'))*dt*2.58,(stick.v+isDown('ArrowDown')-isDown('ArrowUp'))*dt*1.57)
    const delta=dt*(options.assist?.76:1)
    accum+=delta
    while(accum>=1/120&&page==='play'){game.step(1/120,input);accum-=1/120}
    updateHUD(delta);world.draw(game.player,game.view,game.state,delta)
  }
  requestAnimationFrame(frame)
}
home();requestAnimationFrame(frame)
if(__TEST__)window.qa={enter,home,command,guide,pause,frame,updateHUD,options,data,get page(){return page},get game(){return game},get world(){return world}}
