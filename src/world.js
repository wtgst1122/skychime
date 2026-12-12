import * as THREE from 'three'
import {paint,group,shape,rock,block,oval,shard,hoop,tube,deck,pack,fox,bell,pi,tau,clamp} from './models.js'
import {marks,tones} from './routes.js'

const stone='#fff1c9',blue='#12788e',brass='#ed9937',gold='#ffce5b',dark='#47537a',white=paint('#fffde5',false),shine=paint('#ffe769',false),water=paint('#57e7fa',false)
const palettes=[
  {grass:'#98d857',moss:'#4eb55c',leaf:['#ed682e','#ff9539','#ffc03c','#ffe161'],fog:'#b2e3ff',tint:[1,1,1],sky:'#fffffc'},
  {grass:'#99dfa2',moss:'#42bca1',leaf:['#cf4271','#ff7594','#ffa798','#ffd2bb'],fog:'#ffd7d3',tint:[1.22,.84,.89],sky:'#ffe3ec'},
  {grass:'#80ded1',moss:'#21b1a9',leaf:['#6863bd','#8671f4','#ad94fa','#f4b7e8'],fog:'#b4d6ff',tint:[.74,.83,1.1],sky:'#cedaff'},
  {grass:'#efca5a',moss:'#cb813c',leaf:['#c33527','#ef5427','#ff9439','#ffc646'],fog:'#ffbf94',tint:[1.35,.69,.53],sky:'#ffcf9e'}
]
let theme,seed=17
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function between(min,max){return min+(max-min)*random()}
function pad(parent,x,y,z,radius,color){
  tube(parent,color,x,y,z,radius,radius,.028,24)
}
function tree(parent,x,y,z,scale=1){
  const root=group(parent,x,y,z);root.scale.setScalar(scale);root.rotation.y=between(-pi,pi)
  const wood='#824536'
  tube(root,wood,0,1.04,0,.132,.286,2.15,7).rotation.z=.095
  for(let index=0;index<6;index++){
    const angle=index*2.4,offset=index===5?0:between(.71,1.27),height=index===5?3.41:between(2.03,2.87)
    const branch=group(root,0,0,0);branch.rotation.y=angle
    const trunk=tube(branch,wood,offset*.5,(height+1.04)/2,0,.065,.119,Math.hypot(offset,height-1.04),6)
    trunk.rotation.z=-Math.atan2(offset,height-1.04)
    const size=between(.83,1.31),leaf=theme.leaf
    rock(branch,leaf[index%2],offset,height,0,size,size*.75,size).rotation.y=angle
    rock(branch,leaf[2],offset+.12,height+.32,.09,size*.924,size*.65,size*.9).rotation.y=-angle
    rock(branch,leaf[3],offset+.29,height+.59,.19,size*.622,size*.47,size*.71)
    for(let count=0;count<4;count++)shard(branch,leaf[count],offset+between(-1.3,1.3),height+between(-.55,1),between(-1.1,1.1),.119,.19,.096).rotation.z=between(0,pi)
  }
}
function pillar(parent,x,y,z,height=3,radius=.42){
  const root=group(parent,x,y,z);root.scale.set(radius,height,radius)
  deck(root,'#c2b999',0,.052,0,2.67,.104,2.67)
  tube(root,stone,0,.51,0,.76,.95,.87,10)
  for(const level of [.122,.86,.919])tube(root,level===.86?gold:'#eadbb0',0,level,0,1.081,1.081,.052,10)
  deck(root,stone,0,.97,0,2.42,.072,2.42)
  return root
}
function platform(parent,place,decor=false){
  const {w,d,type}=place,split=type==='break',cloud=type==='move'||type==='bridge',special=split||cloud||type==='spring',top=split?'#ff9565':cloud?'#60d5ee':special?'#6ceac6':theme.grass
  const depth=decor?3.1:special?1.11:2.33
  deck(parent,'#798cb1',0,-.8-depth*.5,0,w*.91,depth,d*.91,.138,.5)
  for(let index=0;index<(special?3:10);index++){
    const angle=tau*index/10,rad=between(.19,.35),high=depth*between(.65,1.38)
    rock(parent,['#8f9ebf','#6780a3','#9dacc1','#8599b1'][index%4],w*Math.cos(angle)*rad,-.73-high*.42,d*Math.sin(angle)*rad,w*.178,high*.59,d*.19).rotation.y=angle
  }
  deck(parent,cloud?blue:'#af9267',0,-.83,0,w*.965,.61,d*.965,.129,.921)
  deck(parent,'#ecb95c',0,-.715,0,w*.994,.104,d*.994,.12)
  deck(parent,stone,0,-.437,0,w,.485,d,.12,.98)
  deck(parent,special?blue:theme.moss,0,-.206,0,w*1.005,.19,d*1.005,.12)
  deck(parent,top,0,-.074,0,w,.148,d,.118)
  if(!special){
    for(let side=0;side<4;side++){
      const edge=group(parent);edge.rotation.y=side*pi/2
      const wide=side%2?d:w,long=side%2?w:d
      for(let index=0;index<4;index++){
        const x=between(-.368,.368)*wide,height=between(.47,1.93)
        if(random()>.49){
          shard(edge,theme.moss,x,-height*.42-.131,long*.502,.14+random()*.27,height*.66,.133)
          shard(edge,top,x+.141,-height*.26-.126,long*.511,.159,height*.458,.124)
        }
        block(edge,'#c9b392',(index-1.5)*wide*.19,-.443,long*.498,.029,.409,.05)
      }
    }
    if(decor)return
    const paved=type==='gate'||type==='home'||type==='exit'
    const length=Math.floor(d/1.15)
    for(let row=0;row<length;row++){
      const count=paved?3:2,span=paved?1.31:1.03
      for(let col=0;col<count;col++){
        if(!paved&&random()>.78)continue
        const tile=deck(parent,['#ffe9b7','#f0d699','#ffeaba','#ffefc7'][Math.floor(random()*4)],(col-(count-1)/2)*span+(row%2?.19:-.19),.008,(row-(length-1)/2)*(d-.24)/length,span-.06,.043,(d-.254)/length-.066,.11)
        tile.rotation.y=between(-.038,.038)
      }
    }
    for(const dir of [-1,1]){
      for(let index=0;index<w*d*.52;index++){
        const x=dir*between(.305,.459)*w,z=between(-.394,.394)*d
        const size=between(.076,.286)
        for(let count=0;count<3;count++)shard(parent,count%2?theme.moss:'#c5ed70',x+count*.055,size*.44,z,.065,size*between(.68,1.14),.055).rotation.z=between(-.78,.78)
        if(random()>.39){
          const tint=[white,white,shine,'#ff7331','#ffce41'][Math.floor(random()*5)]
          rock(parent,tint,x+.03,size*1.39,z,.107,.097,.108)
          if(random()>.52)rock(parent,white,x+.19,size*1.04,z+.073,.064,.075,.066)
        }
      }
      for(let index=0;index<6;index++){
        const pos=dir*between(.225,.42)*w,across=between(-.418,.418)*d
        rock(parent,random()>.5?'#b7df65':theme.moss,pos,.011,across,.321,.028,.195)
      }
    }
  }else{
    deck(parent,stone,0,.009,0,w*.902,.035,d*.89,.14)
    deck(parent,top,0,.022,0,w*.828,.036,d*.81,.16)
    if(split){
      for(let index=0;index<6;index++){
        const crack=group(parent);crack.rotation.y=index*tau/6+.073
        block(crack,'#b14b3f',.04,.049,d*.269,.079,.02,d*.418).rotation.y=.16
        block(crack,'#b14b3f',-.113,.049,d*.191,.063,.023,d*.161).rotation.y=-.81
      }
      shard(parent,white,0,.058,0,.32,.022,.42)
    }else{
      for(let index=0;index<2;index++)hoop(parent,index?white:blue,0,.052,0,1.33-.209*index,.054,28).rotation.x=pi/2
      for(const dir of [-1,1])for(const side of [-1,1]){
        const arrow=block(parent,white,side*.234,.064,dir*.334,.659,.036,.165);arrow.rotation.y=-side*.641
      }
    }
  }
}
function backdrop(parent,mills){
  for(let index=0;index<32;index++){
    const dir=index%2===0?-1:1,far=index>=16
    const x=dir*(far?between(42,83):between(18,37)),z=far?between(-214,40):18-Math.floor(index/2)*28+between(-7,7)
    const y=-z*.129+between(-17,far?13:4),scale=far?between(1.25,2.73):between(.55,1.19)
    const island=group(parent,x,y,z);island.scale.setScalar(scale);island.rotation.y=between(-.58,.58)
    platform(island,{w:10,d:8},true)
    for(let num=0;num<6;num++){
      const height=between(2,9);rock(island,'#7b8fb0',between(-2.7,2.7),-height*.47-1.7,between(-2,2),1.97,height*.64,1.86)
    }
    tree(island,3,0,-.5,between(.75,1.75))
    if(index%4===1){
      tube(island,stone,-1,3,0,1.18,1.94,6)
      tube(island,'#b13f33',-1,7.1,0,.059,2.05,2.5)
      const mill=group(mills,x-1*scale,y+5.89*scale,z+1.68*scale);mill.scale.setScalar(scale)
      for(let side=0;side<4;side++){
        const blade=group(mill);blade.rotation.z=side*pi*.5
        block(blade,brass,0,2.3,0,.118,4.53,.136)
        block(blade,'#fc7952',.432,3.01,0,.84,3,.14)
        block(blade,stone,.432,3.96,.012,.845,.423,.172)
      }
      rock(mill,gold,0,0,0,.611,.611,.612)
    }else{
      const height=between(4,9)
      for(let col=0;col<3;col++)pillar(island,-3+2*col,0,-.71,col===2?height*.53:height,.58)
      block(island,stone,-2,height+.35,-.71,4.18,.691,1.582)
      if(index%3===0){
        hoop(island,gold,0,height+1,-1,5.7,.36)
        hoop(island,stone,0,height+1,-1,6.56,.18)
      }
    }
    if(index%3!==0)for(let col=0;col<5;col++){
      const height=between(20,39)
      block(island,['#92edff','#4ccee9','#acf4fa'][col%3],-1.58+col*.447,-height*.5+.089,4.044,.469,height,.28)
    }
  }
  pack(parent);parent.children.forEach(child=>{child.castShadow=child.receiveShadow=false})
}
const labelMaps=new Map()
function tablet(parent,x,y,z,value,muted=false){
  const key=value+':'+muted
  if(!labelMaps.has(key)){
    const sheet=document.createElement('canvas');sheet.width=sheet.height=256
    const brush=sheet.getContext('2d');brush.translate(128,128)
    brush.fillStyle='#0a3454';brush.beginPath();brush.arc(0,0,122,0,tau);brush.fill()
    brush.strokeStyle=muted?'#9b9b95':'#ffdf86';brush.lineWidth=9;brush.stroke()
    brush.fillStyle=muted?'#8fa2af':tones[value];brush.textAlign='center';brush.textBaseline='middle';brush.font='bold 161px "Segoe UI Symbol",sans-serif';brush.fillText(marks[value],0,-1)
    if(muted){brush.lineWidth=15;brush.strokeStyle='#f18873';brush.beginPath();brush.moveTo(-78,79);brush.lineTo(78,-79);brush.stroke()}
    const map=new THREE.CanvasTexture(sheet);map.colorSpace=THREE.SRGBColorSpace
    labelMaps.set(key,new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:THREE.DoubleSide}))
  }
  return shape(parent,plate,labelMaps.get(key),x,y,z,1.53,1.53,1)
}
const plate=new THREE.PlaneGeometry(1,1)
const shadowMap=document.createElement('canvas');shadowMap.width=shadowMap.height=96
const brush=shadowMap.getContext('2d'),gradient=brush.createRadialGradient(48,48,0,48,48,48)
gradient.addColorStop(0,'#1d2049cc');gradient.addColorStop(.56,'#1a2445aa');gradient.addColorStop(1,'#182c4600');brush.fillStyle=gradient;brush.fillRect(0,0,96,96)
const shadowMat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shadowMap),transparent:true,depthWrite:false})
function shadow(parent,x,y,z,width,depth){const blob=shape(parent,plate,shadowMat,x,y,z,width,depth,1);blob.rotation.x=-pi/2;return blob}
const glowMat=new THREE.SpriteMaterial({map:(()=>{
  const image=document.createElement('canvas');image.width=image.height=128
  const ctx=image.getContext('2d'),shading=ctx.createRadialGradient(64,64,0,64,64,64)
  shading.addColorStop(0,'#fffaafc9');shading.addColorStop(.4,'#ffba4b77');shading.addColorStop(1,'#fa902300');ctx.fillStyle=shading;ctx.fillRect(0,0,128,128);return new THREE.CanvasTexture(image)
})(),blending:THREE.AdditiveBlending,transparent:true,depthWrite:false})
function glimmer(parent,x,y,z,size){const effect=new THREE.Sprite(glowMat);parent.add(effect);effect.position.set(x,y,z);effect.scale.set(size,size,1);return effect}
function arch(parent){
  for(const dir of [-1,1]){
    pillar(parent,dir*3.02,0,0,4.62,.48)
    shard(parent,gold,dir*3.02,5.29,0,.33,.69,.32)
    shard(parent,shine,dir*3.02,3.86,.397,.173,.49,.17)
    tree(parent,dir*3.83,0,-2.28,1.21)
  }
  hoop(parent,brass,0,2.38,0,2.746,.242)
  hoop(parent,stone,0,2.38,0,2.89,.137)
  hoop(parent,shine,0,2.38,.05,2.499,.081)
  hoop(parent,shine,0,2.38,-.052,2.164,.022)
  for(let index=0;index<16;index++){
    const angle=tau*index/16
    shard(parent,index%2?gold:stone,Math.cos(angle)*2.774,2.38+Math.sin(angle)*2.774,.1,.168,index%2?.306:.563,.254).rotation.z=angle-pi/2
  }
  pad(parent,0,.058,0,2.08,blue);hoop(parent,gold,0,.092,0,1.92,.092).rotation.x=pi/2
}
function windSeal(parent,gate){
  const field=group(parent,gate.x,gate.y,gate.z-4.94)
  for(const dir of [-1,1]){
    pillar(field,dir*4.96,0,0,2.66,.285)
    shard(field,shine,dir*4.96,3.08,0,.22,.54,.22)
  }
  for(const level of [.17,.29,1.07,1.74,2.53,2.65]){
    block(field,level<.2||level>2.6?gold:shine,0,level,0,9.86,.028,.055)
  }
  for(let index=-3;index<=3;index++){
    shard(field,shine,index*1.21,1.07,0,.113,.234,.094)
    shard(field,white,index*1.21,1.74,0,.071,.121,.068)
  }
  hoop(field,brass,0,1.42,.034,.772,.084,4).rotation.z=0
  shard(field,blue,0,1.42,.088,.72,.72,.14)
  hoop(field,shine,0,1.52,.249,.142,.039,16)
  block(field,shine,0,1.337,.251,.41,.282,.061)
  pack(field)
  return field
}
function ornament(parent,place){
  const {type,w,d,id,side}=place
  if(type==='exit')arch(parent)
  if(type==='home'){
    tree(parent,-3.88,0,.18,.99);tree(parent,3.96,0,1.7,.7)
    pillar(parent,3.7,0,-2.64,3.78,.382);pillar(parent,-3.67,0,-2.59,1.87,.371)
    for(let index=0;index<3;index++)for(const dir of [-1,1]){
      block(parent,brass,dir*.275,.046,-2.13-index*.52,.72,.028,.116).rotation.y=-dir*.568
    }
  }else if(type==='gate'){
    for(const dir of [-1,1]){
      tree(parent,dir*5.73,0,-2.62,1.24);pillar(parent,dir*5.54,0,1.79,3.8,.443)
    }
    for(let index=0;index<3;index++){
      const x=(index-1)*3.91
      pad(parent,x,.058,0,1.51,blue);hoop(parent,gold,x,.069,0,1.39,.061,32).rotation.x=pi/2
      pad(parent,x,.086,0,1.16,stone)
    }
  }else if(type==='mark'){
    const x=-w*.32
    pillar(parent,x,0,-1,1.37,.282);hoop(parent,gold,x,2.06,-1,.81,.105,32)
  }else if(!side&&(type==='grass'||type==='save')){
    const dir=id%2===0?1:-1
    if(id%3!==2)tree(parent,w*.391*dir,0,-d*.212,between(.51,.811))
    else pillar(parent,w*.39*dir,0,-d*.239,between(1.2,2.27),.312)
  }
  if(place.flag&&type!=='home'){
    const x=w*.34,z=d*.29
    tube(parent,brass,x,1.645,z,.053,.077,3.29);tube(parent,stone,x,.263,z,.224,.381,.524)
    shard(parent,gold,x,3.382,z,.141,.271,.142)
    block(parent,'#f04c31',x+.486,2.611,z,.941,.729,.047)
    block(parent,gold,x+.96,2.611,z,.065,.729,.056)
    shard(parent,white,x+.483,2.61,z+.038,.173,.252,.02)
  }
}

export function contains(place,x,z,margin=0){
  const dx=place.w/2+margin-Math.abs(x-place.x),dz=place.d/2+margin-Math.abs(z-place.z)
  return dx>=0&&dz>=0&&dx/place.w+dz/place.d>=.118
}
const cloudShader=`
  uniform sampler2D skyMap;
  uniform vec3 tint;
  uniform float drift;
  vec3 skyColor(vec3 direction){
    vec3 dir=normalize(direction);
    float azimuth=atan(dir.x,-dir.z)/3.14159265;
    float height=asin(clamp(dir.y,-1.0,1.0))/3.14159265;
    vec3 clouds=texture2D(skyMap,vec2(azimuth+0.255+drift,clamp(0.545+height*1.25,0.01,0.99))).rgb;
    return clouds*tint+vec3(max(0.0,tint.r-1.0)*0.39,0.0,0.0);
  }`
function sceneryMaterial(uniforms){
  const material=new THREE.MeshLambertMaterial()
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms)
    shader.fragmentShader=cloudShader+'\nuniform vec3 heroView;\n'+shader.fragmentShader
      .replace('#include <clipping_planes_fragment>',`
        vec3 ray=-vViewPosition;
        float along=clamp(dot(ray,heroView)/dot(heroView,heroView),0.0,1.0);
        if(along < 0.975 && distance(ray,heroView*along)<mix(0.88,1.24,along))discard;`)
      .replace('#include <fog_fragment>',`
        #include <fog_fragment>
        if(vFogDepth>32.0){
          vec3 worldRay=vec3(vec4(ray,0.0)*viewMatrix);
          vec3 sky=linearToOutputTexel(vec4(skyColor(worldRay),1.0)).rgb;
          gl_FragColor.rgb=mix(gl_FragColor.rgb,sky,smoothstep(32.0,111.0,vFogDepth));
        }`)
  }
  return material
}
export function createWorld(canvas,options){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
  renderer.shadowMap.type=THREE.PCFShadowMap
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(56,1,.075,360)
  const sun=new THREE.DirectionalLight('#fff4df',2.12),hemi=new THREE.HemisphereLight('#fffaff','#c9c5ff',1.69)
  sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-16,right:16,top:18,bottom:-18,near:1,far:82});sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.035;sun.shadow.bias=-.00035
  scene.add(hemi,sun,sun.target)
  const skyMap=new THREE.TextureLoader().load(document.querySelector('#sky').src)
  skyMap.wrapS=THREE.MirroredRepeatWrapping;skyMap.colorSpace=THREE.SRGBColorSpace;skyMap.minFilter=THREE.LinearFilter
  const uniforms={skyMap:{value:skyMap},tint:{value:new THREE.Vector3(1,1,1)},drift:{value:0},heroView:{value:new THREE.Vector3()}}
  const scenery=sceneryMaterial(uniforms)
  const sky=new THREE.Mesh(new THREE.SphereGeometry(260,56,42),new THREE.ShaderMaterial({
    uniforms,side:THREE.BackSide,depthWrite:false,
    vertexShader:`varying vec3 direction; void main(){direction=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:cloudShader+`\nvarying vec3 direction;
    void main(){
      gl_FragColor=vec4(skyColor(direction),1.0);
      #include <colorspace_fragment>
    }`
  }));sky.renderOrder=-50;scene.add(sky)
  const hero=fox(scene),blob=shadow(scene,0,.05,0,1.58,1.19),reticle=hoop(scene,white,0,0,0,.429,.026,32)
  reticle.rotation.x=pi/2
  const sparkles=Array.from({length:80},()=>{const piece=shard(scene,white,0,0,0,1,1,1);piece.visible=false;return piece})
  const dust=new THREE.InstancedMesh(sparkles[0].geometry,white,136),dummy=new THREE.Object3D();dust.frustumCulled=false;scene.add(dust)
  let stage,route,treasures,shrines,spin,windmills,burstIndex=0,goal,camY=0,camX=0,camZ=0,cameraReady=false,runTime=0
  const swirls=Array.from({length:136},()=>[between(-15,15),between(-10,11),between(-16,14),between(.013,.047)])
  const crystal=paint('#97fff8',false),mint=paint('#07bfbc',false)
  function burst(x,y,z,color=shine,number=14,force=1){
    for(let index=0;index<number;index++){
      const item=sparkles[burstIndex++%sparkles.length],angle=between(0,tau),speed=between(1,4)*force
      item.material=paint(color,false);item.position.set(x,y,z);item.visible=true
      item.userData={vx:Math.sin(angle)*speed,vz:Math.cos(angle)*speed,vy:between(.1,4)*force,life:between(.21,.53),size:between(.064,.179)}
    }
  }
  function resize(){
    const width=innerWidth,height=innerHeight
    camera.aspect=width/height;camera.fov=clamp(59+Math.max(0,1.33-camera.aspect)*22,59,79);camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio,options.hd?1.6:1,Math.sqrt((options.hd?3e6:1.25e6)/(width*height))))
    renderer.setSize(width,height,false);renderer.shadowMap.enabled=options.hd
  }
  resize();window.addEventListener('resize',resize)
  function load(map,chapter){
    if(stage){scene.remove(stage);stage.traverse(obj=>{if(obj.isInstancedMesh)obj.dispose()})}
    route=map;seed=123+chapter.theme;theme=palettes[chapter.theme];cameraReady=false
    scene.fog=new THREE.FogExp2(theme.fog,.018);sky.material.uniforms.tint.value.fromArray(theme.tint);sun.color.set(theme.sky)
    stage=group(scene);treasures=[];shrines=[];spin=[];sparkles.forEach(part=>part.visible=false)
    const vista=group(stage),terrain=group(stage),decor=group(stage),mills=group(stage);windmills=mills.children;backdrop(vista,mills)
    for(const place of map.islands){
      const animated=['move','break','bridge'].includes(place.type)
      const parent=group(animated?stage:terrain,place.x,place.y,place.z)
      platform(parent,place);ornament(group(decor,place.x,place.y,place.z),place)
      if(animated){pack(parent);place.body=parent}
      if(place.travel){
        const track=group(terrain,place.base,place.y-.25,place.z)
        for(let index=-7;index<=7;index++){
          const edge=Math.abs(index)===7,size=edge?.181:.082
          shard(track,edge?shine:crystal,index*place.travel/7,0,0,size*.84,size*1.38,size*.84)
        }
      }
      if(place.type==='mark'){
        const note=place.note
        tablet(stage,place.x-place.w*.32,place.y+2.05,place.z-.88,note<0?-note-1:note,note<0)
      }
      if(place.type==='gate'){
        place.field=windSeal(stage,place)
        for(let key=0;key<3;key++){
          const pedestal=group(stage,place.x+(key-1)*3.91,place.y,place.z)
          const emblem=tablet(pedestal,0,2.48,-.81,key),chime=bell(pedestal,0,1.05,-.81,1.19,false)
          pack(chime);const loop=hoop(pedestal,paint(tones[key],false),0,.14,0,1.18,.071,40);loop.rotation.x=pi/2
          const light=glimmer(pedestal,0,1.08,-.61,2.4);shrines.push({chime,loop,emblem,light})
        }
      }
      if(place.type==='exit'){
        goal=bell(stage,place.x,place.y+2.16,place.z,2.21);pack(goal)
        glimmer(stage,place.x,place.y+2.52,place.z-.12,7)
      }
      if(place.type==='spring'){
        for(let index=0;index<3;index++){
          const loop=hoop(stage,crystal,place.x,place.y+.37,place.z,1.29,.041,32);loop.rotation.x=pi/2
          spin.push({loop,place,index})
        }
      }
    }
    pack(terrain);pack(decor)
    for(const parent of [vista,decor])for(const batch of parent.children){
      if(batch.material.isMeshLambertMaterial)batch.material=scenery
    }
    for(const [id] of chapter.bells){
      const place=map.islands[id],pickup=bell(stage,place.x,place.y+1.4,place.z,1.17);pack(pickup)
      glimmer(pickup,0,0,-.129,2.37);treasures.push({pickup,place})
    }
    for(const ring of map.rings){
      const frame=group(stage,ring.x,ring.y,ring.z);ring.frame=frame
      hoop(frame,mint,0,0,0,1.96,.181);hoop(frame,crystal,0,0,0,1.79,.073)
      hoop(frame,stone,0,0,0,2.18,.061)
      for(let index=0;index<8;index++){
        const pivot=group(frame);pivot.rotation.z=pi/4*index
        shard(pivot,index%2?white:gold,0,2.09,0,.196,index%2?.254:.481,.264)
      }
      pack(frame)
      ring.center=shard(frame,crystal,0,0,0,.358,.681,.358)
    }
  }
  function draw(player,view,state,dt){
    runTime+=dt;const time=runTime
    hero.animate(player,time,dt)
    const floor=route.islands.filter(place=>place.active&&place.y<player.y+.19&&contains(place,player.x,player.z)).sort((first,second)=>second.y-first.y)[0]
    blob.visible=!!floor;reticle.visible=!!floor&&!player.ground&&player.y-floor.y>.22
    if(floor){blob.position.set(player.x,floor.y+.092,player.z);reticle.position.copy(blob.position);blob.scale.set(1.53,1.27,1).multiplyScalar(clamp(1-(player.y-floor.y)*.044,.57,1))}
    for(const place of route.islands){
      if(!place.body)continue
      place.body.visible=!!place.active
      place.body.position.x=place.x+(place.crack>0?Math.sin(time*75)*.059:0)
      place.body.position.y=place.y-(place.crack>0?.048*Math.sin(time*57):0)
    }
    windmills.forEach((mill,index)=>{mill.rotation.z=time*.341+index})
    for(const ring of route.rings){ring.frame.rotation.z=time*.86;ring.center.visible=!ring.used;ring.frame.scale.setScalar(ring.used?.76:1)}
    for(const {loop,place,index} of spin){const phase=(time*1.1+index/3)%1;loop.position.y=place.y+phase*1.88;loop.scale.setScalar(1-phase*.69)}
    goal.position.y=route.exit.y+2.33+Math.sin(time*2.13)*.21;goal.rotation.z=Math.sin(time)*.136
    if(route.gate)route.gate.field.visible=!state.solved
    shrines.forEach(({chime,loop,emblem,light},key)=>{
      chime.visible=emblem.visible=!state.solved
      const lit=state.solved||state.played.includes(key)
      chime.rotation.z=.119*Math.sin(time*3.3+key)+(state.near===key?.17*Math.sin(time*8):0)
      light.visible=lit&&!state.solved;emblem.position.y=2.54+.067*Math.cos(time*2.86+key)
      loop.position.y=state.solved?.16:lit?1.01:state.near===key?.291:.161
    })
    treasures.forEach(({pickup,place},index)=>{
      pickup.visible=!(state.gems&(1<<index));pickup.position.x=place.x;pickup.position.y=place.y+1.29+Math.sin(time*2.71+index*1.4)*.144
      pickup.rotation.y=Math.sin(time*1.75)*.73;pickup.rotation.z=Math.sin(time*2.35)*.149
    })
    for(const part of sparkles){
      if(!part.visible)continue
      const info=part.userData;info.life-=dt
      if(info.life<=0){part.visible=false;continue}
      part.position.x+=info.vx*dt;part.position.y+=info.vy*dt;part.position.z+=info.vz*dt;info.vy-=dt*7.3
      const size=info.size*Math.min(1,info.life*4);part.scale.set(size*.63,size,size*.63);part.rotation.z+=dt*4
    }
    swirls.forEach(([x,y,z,size],index)=>{
      dummy.position.set((x+time*.81+15000)%30-15,Math.sin(time+y)*.43+y,z);dummy.scale.set(size*.73,size*1.38,size*.51);dummy.rotation.z=time*.86+x;dummy.updateMatrix();dust.setMatrixAt(index,dummy.matrix)
    });dust.instanceMatrix.needsUpdate=true;dust.position.copy(hero.root.position)
    const sn=Math.sin(view.yaw),cs=Math.cos(view.yaw),lag=1-Math.exp(-dt*15),jumpLag=1-Math.exp(-dt*6.7)
    if(!cameraReady||view.snap){
      camY=player.y;camX=player.x;camZ=player.z;cameraReady=true;view.snap=false;hero.root.rotation.y=player.yaw
    }
    camY+=(player.y-camY)*(player.ground?lag:jumpLag);camX+=(player.x-camX)*lag;camZ+=(player.z-camZ)*lag
    camY=clamp(camY,player.y-1.55,player.y+1.65)
    const length=view.zoom*(camera.aspect<1?1.21:1),reach=length*Math.cos(view.pitch),base=camY+1.56,look=2.35
    let high=base+length*Math.sin(view.pitch)
    for(const place of route.islands){
      const along=(place.x-camX)*sn+(place.z-camZ)*cs
      if(!place.active||along<1||along>reach+place.d*.5||place.y<base)continue
      const amount=Math.min(along,reach)
      if(contains(place,camX+sn*amount,camZ+cs*amount,.13))high=Math.max(high,base+(place.y+1.41-base)*reach/amount)
    }
    camera.position.set(camX+reach*sn,high,camZ+reach*cs);camera.lookAt(camX-look*sn,base-.12,camZ-look*cs)
    camera.updateMatrixWorld()
    uniforms.heroView.value.set(player.x,player.y+1,player.z).applyMatrix4(camera.matrixWorldInverse)
    sky.position.copy(camera.position);uniforms.drift.value=time*.00071
    sun.position.set(camX+13,camY+23,camZ+5);sun.target.position.set(camX,camY,camZ-5)
    renderer.render(scene,camera)
  }
  return {load,draw,burst,resize,renderer}
}
