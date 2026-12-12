import * as THREE from 'three'

export const pi=Math.PI,tau=2*pi
export const clamp=(value,min,max)=>Math.min(max,Math.max(min,value))
const materials=new Map(),meshes=new Map()
export function paint(color,lit=true){
  if(color.isMaterial)return color
  const key=color+':'+lit
  if(!materials.has(key))materials.set(key,lit?new THREE.MeshLambertMaterial({color}):new THREE.MeshBasicMaterial({color}))
  return materials.get(key)
}
export function group(parent,x=0,y=0,z=0){
  const item=new THREE.Group();parent.add(item);item.position.set(x,y,z);return item
}
export function shape(parent,geometry,color,x,y,z,sx=1,sy=1,sz=1){
  const item=new THREE.Mesh(geometry,paint(color));item.position.set(x,y,z);item.scale.set(sx,sy,sz)
  item.castShadow=item.receiveShadow=!item.material.isMeshBasicMaterial;parent.add(item);return item
}
const boxGeo=new THREE.BoxGeometry(),sphere=new THREE.SphereGeometry(1,16,12),bush=new THREE.DodecahedronGeometry(1,0),gem=new THREE.OctahedronGeometry(1)
export const block=(parent,color,...args)=>shape(parent,boxGeo,color,...args)
export const oval=(parent,color,...args)=>shape(parent,sphere,color,...args)
export const rock=(parent,color,...args)=>shape(parent,bush,color,...args)
export const shard=(parent,color,...args)=>shape(parent,gem,color,...args)
export function tube(parent,color,x,y,z,top,bottom,height,segments=12){
  const key=`c:${top/bottom}:${segments}`
  if(!meshes.has(key))meshes.set(key,new THREE.CylinderGeometry(top/bottom,1,1,segments))
  return shape(parent,meshes.get(key),color,x,y,z,bottom,height,bottom)
}
export function hoop(parent,color,x,y,z,rad,girth,segments=48){
  const key=`r:${girth/rad}:${segments}`
  if(!meshes.has(key))meshes.set(key,new THREE.TorusGeometry(1,girth/rad,8,segments))
  return shape(parent,meshes.get(key),color,x,y,z,rad,rad,rad)
}
export function deck(parent,color,x,y,z,w,h,d,corner=.13,shrink=1){
  const key=`s:${corner}:${shrink}`
  if(!meshes.has(key)){
    const cut=.5-corner,coords=[[-cut,.5],[cut,.5],[.5,cut],[.5,-cut],[cut,-.5],[-cut,-.5],[-.5,-cut],[-.5,cut]],points=[]
    const vertex=(index,high)=>{const [left,front]=coords[index%8],size=high?1:shrink;return [left*size,high?.5:-.5,front*size]}
    for(let index=0;index<8;index++){
      const high=vertex(index,true),low=vertex(index,false),next=vertex(index+1,true),base=vertex(index+1,false)
      points.push(0,.5,0,...high,...next,0,-.5,0,...base,...low,...low,...base,...next,...low,...next,...high)
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));geo.computeVertexNormals();meshes.set(key,geo)
  }
  return shape(parent,meshes.get(key),color,x,y,z,w,h,d)
}
const batchLit=new THREE.MeshLambertMaterial(),batchFlat=new THREE.MeshBasicMaterial()
export function pack(parent){
  parent.updateWorldMatrix(true,true)
  const inverse=parent.matrixWorld.clone().invert(),batches=new Map()
  parent.traverse(item=>{
    if(!item.isMesh)return
    const key=item.geometry.uuid+item.material.type
    if(!batches.has(key))batches.set(key,[])
    batches.get(key).push(item)
  })
  parent.clear()
  for(const children of batches.values()){
    const first=children[0],lit=!first.material.isMeshBasicMaterial
    const batch=new THREE.InstancedMesh(first.geometry,lit?batchLit:batchFlat,children.length)
    children.forEach((item,index)=>{batch.setMatrixAt(index,item.matrixWorld.premultiply(inverse));batch.setColorAt(index,item.material.color)})
    batch.castShadow=batch.receiveShadow=lit;parent.add(batch)
  }
}
const gold='#ffc04b',ivory='#fff8dc',orange='#ef641f',fur='#fff8ef',blue='#007181',red='#fb3825',leather='#873e25'
export function bell(parent,x,y,z,size=1,wings=true){
  const item=group(parent,x,y,z);item.scale.setScalar(size)
  hoop(item,gold,0,.42,0,.13,.04,16)
  oval(item,gold,0,.13,0,.29,.27,.29)
  tube(item,'#ffb11a',0,-.045,0,.284,.38,.4,16)
  tube(item,'#ffdf74',0,-.23,0,.4,.43,.085,16)
  tube(item,'#8f431d',0,-.28,0,.37,.38,.02,16)
  oval(item,'#ff9f10',0,-.32,0,.11,.13,.11)
  for(const dir of [-1,1]){
    shard(item,paint('#fffde1',false),0,-.04,.34*dir,.09,.14,.03)
    if(wings)for(let index=0;index<3;index++)oval(item,ivory,dir*(.58-.07*index),.24-.135*index,0,.4-.07*index,.087,.074).rotation.z=dir*(.6-.14*index)
  }
  const ribbon=block(item,red,0,-.59,0,.135,.39,.038);ribbon.rotation.z=-.13
  return item
}
export function fox(parent){
  const root=group(parent),body=group(root,0,.78,0),head=group(body,0,.43,0),limbs=[],tails=[],banners=[]
  const tunic=group(body)
  tube(tunic,blue,0,-.11,0,.226,.34,.54,20)
  tube(tunic,gold,0,-.344,0,.345,.351,.04,20)
  tube(tunic,'#163354',0,-.38,0,.348,.336,.045,20)
  oval(tunic,'#363451',0,-.4,0,.257,.112,.206)
  oval(tunic,leather,0,-.064,.244,.06,.399,.038).rotation.z=-.89
  deck(tunic,leather,.265,-.235,.253,.316,.283,.15,.12).rotation.z=.13
  deck(tunic,'#bf6026',.265,-.189,.298,.338,.183,.12,.12).rotation.z=.13
  oval(tunic,gold,.27,-.22,.36,.032,.041,.02)
  oval(tunic,red,0,.137,0,.39,.124,.368)
  oval(tunic,'#d52622',0,.069,0,.359,.09,.326).rotation.z=.12
  oval(tunic,red,-.16,.093,.321,.122,.118,.12)
  oval(head,fur,0,.083,-.023,.528,.458,.448)
  oval(head,fur,0,-.076,-.25,.469,.291,.28)
  oval(head,'#482438',0,-.105,-.516,.065,.045,.038)
  for(const dir of [-1,1]){
    const ear=group(head,dir*.34,.369,.027);ear.rotation.z=-dir*.35
    tube(ear,fur,0,.087,0,.123,.241,.319,12).scale.z*=.68
    tube(ear,orange,0,.395,0,.017,.123,.306,12).scale.z*=.68
    tube(ear,'#ffb191',0,.177,-.074,.02,.149,.461,12).scale.z*=.48
    oval(head,'#173249',dir*.207,.033,-.454,.066,.103,.035)
    oval(head,paint('white',false),dir*.2,.066,-.486,.022,.03,.011)
    oval(head,'#ffb386',dir*.293,-.072,-.412,.071,.027,.018)
    for(let index=0;index<2;index++){
      const tuft=tube(head,fur,dir*(.459-.063*index),-.02-.107*index,-.04,0,.156,.362,8)
      tuft.rotation.z=-dir*(1.37+.23*index)
    }
    const leg=group(body,dir*.146,-.363,0),arm=group(body,dir*.23,.028,0)
    oval(leg,fur,0,-.117,0,.115,.181,.107)
    tube(leg,leather,0,-.237,0,.131,.112,.174)
    tube(leg,'#be6930',0,-.175,0,.136,.136,.055)
    oval(leg,'#713120',0,-.313,-.04,.131,.106,.177)
    oval(leg,'#3e2535',0,-.364,-.04,.127,.055,.175)
    oval(arm,blue,0,-.121,0,.128,.178,.13)
    tube(arm,gold,0,-.221,0,.12,.131,.046)
    oval(arm,fur,0,-.322,0,.104,.145,.101)
    pack(leg);pack(arm);limbs.push({leg,arm,dir})
    let anchor=group(body,-.143,.1,.378)
    for(let index=0;index<(dir===1?9:7);index++){
      const strip=group(anchor,0,0,index?.137:0)
      block(strip,index===(dir===1?7:5)?gold:red,0,0,.07,dir===1?.178:.103,.037,.169)
      banners.push({strip,dir,index});anchor=strip
    }
  }
  pack(tunic);pack(head)
  const tail=group(body,0,-.33,.145)
  for(let index=0;index<8;index++){
    const radius=[.109,.169,.222,.265,.271,.236,.177,.107][index]
    tails.push(oval(tail,index>4?orange:fur,0,0,0,radius,radius,radius*1.21))
  }
  let stride=0
  function animate(player,time,dt){
    const speed=Math.min(1,Math.hypot(player.vx,player.vz)/7),flying=!player.ground,fast=player.boost>0
    stride+=dt*speed*15
    root.position.set(player.x,player.y,player.z)
    root.rotation.y+=Math.atan2(Math.sin(player.yaw-root.rotation.y),Math.cos(player.yaw-root.rotation.y))*(1-Math.exp(-dt*21))
    body.position.y=.774+speed*Math.abs(Math.sin(stride))*.067+.014*Math.sin(time*3)-.1*player.squash
    body.rotation.x=-speed*.16-(fast?.59:0)-(player.spin>0?tau*(1-player.spin/.37):0)
    body.rotation.z=.058*Math.sin(stride)*speed
    body.scale.y=1-.2*player.squash;head.rotation.y=.084*Math.sin(time*2)*(1-speed)
    head.rotation.x=-body.rotation.x*.19*(player.spin>0?0:1)+.046*Math.sin(time*3.2)
    for(const {leg,arm,dir} of limbs){
      leg.rotation.x=flying?.51*dir-.34:Math.sin(stride)*speed*dir*.83
      arm.rotation.x=-leg.rotation.x*.81-(fast?.52:0);arm.rotation.z=dir*(flying?1.23:.39+speed*.12)
    }
    tails.forEach((piece,index)=>{
      const part=index/7
      piece.position.set(-part*(.82+.169*Math.sin(time*3.2+part)),.09+part*part*(.729+.121*Math.sin(time*4.7+part)-speed*.435),.117+part*.83)
    })
    for(const {strip,dir,index} of banners){
      strip.rotation.y=index===0?dir*.177+.59:.059*Math.sin(time*5-index*.58)
      strip.rotation.x=index===0?.19-speed*.38-.09*dir:.125*Math.sin(time*6.8-index*.86)-.023
    }
  }
  return {root,animate}
}
