export function soundscape(settings){
  let audio,master,echo,nextBeat,step=0
  const motif=[12,16,19,23,19,16,19,14,9,12,16,19,16,12,9,7,5,9,12,16,14,12,16,19,7,11,14,19,14,11,7,11]
  const melody=[24,26,28,31,28,26,24,21,19,21,24,26,23,19,16,19]
  const chimes={
    move:[622],enter:[660,990],back:[494,370],save:[523,659,784,1047],coin:[990,1318,1568],
    bell0:[523.25],bell1:[659.25],bell2:[784],wrong:[392,311,247],ring:[880,1175,1320],
    win:[523,659,784,987,1047,1319,1568,2093],fall:[440,330,220],crack:[147,121],crumble:[128,83,66]
  }
  function start(){
    if(settings.mute)return
    if(!audio){
      try{audio=new AudioContext()}catch{return}
      master=audio.createGain();master.gain.value=.37;master.connect(audio.destination)
      const repeat=audio.createGain();repeat.gain.value=.19;echo=audio.createDelay();echo.delayTime.value=.29;echo.connect(repeat);repeat.connect(echo);repeat.connect(master);nextBeat=audio.currentTime+.18
    }
    if(audio.state==='suspended')audio.resume().catch(()=>{})
  }
  function tone(pitch,start,duration,level,type='sine',end=0,tail=true,attack=.009){
    const osc=audio.createOscillator(),amp=audio.createGain()
    osc.type=type;osc.frequency.setValueAtTime(pitch,start)
    if(end)osc.frequency.exponentialRampToValueAtTime(end,start+duration)
    amp.gain.setValueAtTime(.0001,start);amp.gain.exponentialRampToValueAtTime(level,start+attack);amp.gain.exponentialRampToValueAtTime(.0001,start+duration)
    osc.connect(amp);amp.connect(master);if(tail)amp.connect(echo);osc.start(start);osc.stop(start+duration+.03)
  }
  function play(name){
    if(settings.mute||!audio)return
    const time=audio.currentTime
    if(name==='land')tone(139,time,.11,.21,'sine',43,false)
    if(name==='jump'||name==='double'||name==='spring'){
      const pitch=name==='jump'?310:name==='double'?481:383
      tone(pitch,time,.285,.148,'sine',pitch*2.47);tone(pitch*2,time,.156,.056,'triangle',pitch*4.1,false)
    }
    if(name==='dash'){
      tone(668,time,.23,.09,'triangle',74,false)
      for(let index=0;index<12;index++)tone(600+Math.random()*900,time+index*.006,.188,.018,'sine',64+Math.random()*480,false)
    }
    const notes=chimes[name],short=name==='move'||name==='back'
    if(notes)notes.forEach((pitch,index)=>{
      const when=time+index*(name==='win'?.115:.084)
      tone(pitch,when,short?.144:1.2,short?.098:.197)
      if(!short)tone(pitch*2.013,when,.48,.051)
    })
  }
  function tick(chapter){
    if(!audio||audio.state!=='running'||settings.mute||!settings.music)return
    const now=audio.currentTime
    if(nextBeat<now-.25)nextBeat=now
    while(nextBeat<now+.25){
      const root=196*2**([0,-2,3,5][chapter]/12),pitch=note=>root*2**(note/12)
      if(step%8===0)tone(pitch([0,-3,-7,-5][step/8%4]-12),nextBeat,4.32,.097,'triangle',0,true,.31)
      if(step%8!==7)tone(pitch(motif[step%32]),nextBeat,1.83,.042,'sine',0,true,.029)
      if(step%4===0&&step%32!==28)tone(pitch(melody[step/4%16]-12),nextBeat,2.27,.056,'sine',0,true,.093)
      step++;nextBeat+=[.356,.42,.314,.338][chapter]
    }
  }
  function sync(){if(audio)master.gain.setTargetAtTime(settings.mute?0:.37,audio.currentTime,.02);if(!settings.mute)start()}
  return {start,play,tick,sync,suspend:()=>audio?.suspend().catch(()=>{})}
}
