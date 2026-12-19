// The scenery and particles share world coordinates with the lane and vision simulation.
const lamps=[[708,168],[794,151],[925,231],[1074,259],[875,331],[1163,445],[1453,380],[1372,587],[896,658],[728,741],[442,603],[300,448],[314,340]]
const unitHeight=u=>u.tier===2?128:u.type===4?(u.lane?166:212):[91,43,118,146][u.type]
const onScreen=(x,y,r)=>x>=camera.x-r&&x<=camera.x+camera.w+r&&y>=camera.y-r&&y<=camera.y+camera.h+r
const cycle=n=>n-Math.floor(n)
const driftSeed=n=>cycle(Math.sin(n*131.19+4.7)*857.718)
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
function light(x,y,r,color){
  const halo=ctx.createRadialGradient(x,y,0,x,y,r)
  halo.addColorStop(0,color);halo.addColorStop(1,color.slice(0,7)+'00')
  ctx.fillStyle=halo
  ctx.fillRect(x-r,y-r,r*2,r*2)
}
// The original image is also the fallback while the detail tiles decode.
let terrainLayer
const art=new Map()
async function cacheSprite(asset){
  const layer=document.createElement('canvas')
  layer.width=asset.naturalWidth
  layer.height=asset.naturalHeight
  const c=layer.getContext('2d')
  c.filter=asset===wild?'saturate(48%) sepia(34%) brightness(83%)':'saturate(53%) sepia(24%) brightness(90%)'
  c.drawImage(asset,0,0)
  // Decoded images support high-quality minification when the camera zooms out.
  const blob=await new Promise(resolve=>layer.toBlob(resolve))
  if(!blob){art.set(asset,layer);return}
  const image=new Image()
  image.src=URL.createObjectURL(blob)
  try{
    await image.decode()
    art.set(asset,image)
  }catch{
    art.set(asset,layer)
  }finally{
    URL.revokeObjectURL(image.src)
  }
}
async function prepareTerrain(){
  // Tiles cover 590 x 500 original pixels with 50 / 59 pixels of overlap.
  // Blend into a single surface once, so moving the camera never reveals a seam.
  const tiles=await Promise.all(Array.from({length:6},async (_,index)=>{
    const image=new Image()
    image.src='assets/moba-field-'+index+'.png'
    await image.decode()
    return image
  }))
  const atlas=document.createElement('canvas')
  atlas.width=3840
  atlas.height=Math.round(atlas.width*map.naturalHeight/map.naturalWidth)
  const brush=atlas.getContext('2d')
  const sx=atlas.width/map.naturalWidth,sy=atlas.height/map.naturalHeight
  const tile=document.createElement('canvas')
  tile.width=Math.round(590*sx)
  tile.height=Math.round(500*sy)
  const c=tile.getContext('2d')
  function feather(w,h){
    const gradient=c.createLinearGradient(0,0,w,h)
    gradient.addColorStop(.28,'transparent')
    gradient.addColorStop(.72,'black')
    c.fillStyle=gradient
    c.fillRect(0,0,tile.width,tile.height)
  }
  for(const [i,image] of tiles.entries()){
    const x=Math.round(i%3*540*sx),y=i<3?0:atlas.height-tile.height
    c.globalCompositeOperation='copy'
    c.drawImage(image,0,0,tile.width,tile.height)
    c.globalCompositeOperation='destination-in'
    if(x)feather(50*sx,0)
    if(y)feather(0,59*sy)
    brush.drawImage(tile,x,y)
  }
  paintDirtTrails(atlas)
  terrainLayer=atlas
  previousState=null
}
function drawStone(x,y,w,h,dx,dy,dw,dh){
  const source=terrainLayer||map
  const sx=source.width/map.naturalWidth,sy=source.height/map.naturalHeight
  ctx.drawImage(source,x*sx,y*sy,w*sx,h*sy,dx,dy,dw,dh)
}
// The north lane runs away from the camera. The landing hides the
// vertical faces of the steps, leaving a short, foreshortened run.
function northStairs(){
  ctx.save()
  ctx.scale(world.w/1670,world.h/941)
  ctx.transform(1,-.06,.105,1,92,656)
  const roadShadow=ctx.createLinearGradient(0,-21,0,0)
  roadShadow.addColorStop(0,'#2a1a0d00')
  roadShadow.addColorStop(1,'#2a1a0d8c')
  ctx.fillStyle=roadShadow
  ctx.fillRect(0,-21,66,20)
  ctx.beginPath()
  ctx.moveTo(0,-2);ctx.lineTo(66,-2);ctx.lineTo(65,50);ctx.lineTo(0,50)
  ctx.closePath();ctx.clip()
  // Continue the courtyard flagstones between the carved stone posts.
  drawStone(222,772,67,54,0,-3,67,54)
  const edges=[-2,1,5,10,16,23,31]
  ctx.save()
  ctx.fillStyle='#4c392b'
  ctx.fillRect(0,-2,66,33)
  ctx.beginPath()
  ctx.moveTo(6,-2);ctx.lineTo(61,-2);ctx.lineTo(66,31);ctx.lineTo(0,31)
  ctx.closePath();ctx.clip()
  for(let i=0;i<edges.length-1;i++){
    const y=edges[i],h=edges[i+1]-y
    drawStone(117,720+i*2,66,6,0,y,66,h+.5)
    ctx.fillStyle='rgba(43,33,22,'+(.49-.078*i)+')'
    ctx.fillRect(0,y,66,h)
    ctx.fillStyle='#34241380'
    ctx.fillRect(0,y,66,.75)
    ctx.fillRect(i%2?21:46,y,.6,h)
    ctx.fillStyle='#ffeed5af'
    ctx.fillRect(0,y+.75,66,.8)
  }
  ctx.restore()
  // A broad coping stone marks the lip, level with the top of both rails.
  ctx.fillStyle='#4133259e'
  ctx.fillRect(0,29,66,2)
  drawStone(115,715,66,6,0,31,66,6)
  ctx.fillStyle='#ffe2b7'
  ctx.fillRect(0,31,66,1.2)
  ctx.fillStyle='#5e463785'
  ctx.fillRect(0,37,66,.8)
  const shade=ctx.createLinearGradient(0,0,66,0)
  shade.addColorStop(0,'#2e2014be');shade.addColorStop(.22,'#39271b00')
  shade.addColorStop(.89,'#39271b00');shade.addColorStop(1,'#3324189e')
  ctx.fillStyle=shade
  ctx.fillRect(0,-2,66,52)
  ctx.restore()
}
function paintGarden(){
  ctx.drawImage(terrainLayer||map,0,0,world.w,world.h)
  if(onScreen(249,1300,110))northStairs()

  ctx.save()
  ctx.globalCompositeOperation='screen'
  for(const [px,py] of lamps){
    const x=px*world.w/1672,y=py*world.h/941
    if(onScreen(x,y,88))light(x,y,68+Math.sin(sceneTime*2.7+px)*7,'#ff9f386a')
  }
  // Short glints flow downstream. Keep them inside the narrowest river sections.
  if(!reducedMotion.matches){
    ctx.lineCap='round'
    for(let i=0;i<390;i++){
      const t=sceneTime*.36+i*.73,phase=cycle(t)
      const x=driftSeed(i)*world.w+phase*85
      const y=x*.5625+(driftSeed(i+101)-.5)*75
      if(!onScreen(x,y,50)||!roads.inRiver(x,y))continue
      const strength=Math.sin(phase*Math.PI)
      ctx.globalAlpha=strength*(.2+driftSeed(i+3)*.54)
      ctx.strokeStyle='#fff0bd';ctx.lineWidth=1+strength
      ctx.beginPath();ctx.moveTo(x-6,y)
      ctx.quadraticCurveTo(x,y+2,x+6+5*strength,y-1);ctx.stroke()
    }
  }
  ctx.restore()
  for(const b of bushes)if(onScreen(b.x,b.y,90))paintGrass(b,false)
  for(const t of towers){
    if(!onScreen(t.x,t.y,90))continue
    ctx.save()
    ctx.translate(t.x,t.y)
    ctx.scale(t.tier===2?.76:1,t.tier===2?.42:.54)
    ellipse(0,0,53,53,'#382a20ad',true)
    const stone=ctx.createLinearGradient(-30,-50,20,45)
    stone.addColorStop(0,'#dfd9be');stone.addColorStop(1,'#786655')
    ellipse(0,0,50,50,t.hp?stone:'#413d41',true)
    ctx.lineWidth=2.4
    ellipse(0,0,47,47,t.hp?'#d2b88d':'#756a62')
    ellipse(0,0,41,41,t.hp?colors[t.team]:'#211e25')
    if(!t.hp){
      ctx.strokeStyle='#1d1921'
      for(let i=0;i<5;i++){
        ctx.rotate(1.32)
        ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(19,8);ctx.lineTo(38,-2);ctx.stroke()
      }
    }
    ctx.restore()
  }
}
function paintGrass(b,front){
  ctx.save()
  ctx.translate(b.x,b.y)
  const inWater=roads.inRiver(b.x,b.y)
  const reeds=art.get(wild)||wild
  if(!front){
    ctx.save()
    ctx.scale(1.22,.5)
    light(7,21,76,inWater?'#1c271ebf':'#302013de')
    ctx.restore()
    if(inWater){
      ctx.save()
      ctx.translate(0,18)
      ctx.scale(1,-.52)
      ctx.globalAlpha=.24
      ctx.drawImage(reeds,1448,0,724,724,-65,-84,130,96)
      ctx.restore()
      const phase=reducedMotion.matches ? .5 : cycle(sceneTime*.55+driftSeed(b.x))
      ctx.globalAlpha=.55*(1-phase)
      ctx.lineWidth=1.5
      ellipse(0,12,58+phase*16,13+phase*11,'#ffe6b7')
      ctx.globalAlpha=1
    }
    if(grass(player)===b){
      ctx.lineWidth=2;ellipse(0,0,60,35,'#e3db9a')
    }
  }
  const swaying=reducedMotion.matches?0:Math.sin(sceneTime*1.85+b.x)
  for(let k=-2;k<=2;k++){
    const size=(front?44:71)+13*Math.cos(k*1.7+b.x)-Math.abs(k)*5
    ctx.save()
    ctx.translate(k*21,(front?32:25)-Math.abs(k)*4+4*Math.sin(k+b.y))
    ctx.rotate(.09*k+.063*swaying)
    ctx.drawImage(reeds,1448,0,724,724,-size*.5,-size*.87,size,size)
    ctx.restore()
  }
  ctx.restore()
}
function petal(x,y,a,s){
  ctx.save();ctx.translate(x,y);ctx.rotate(a)
  ctx.fillStyle='#ffd9c6';ctx.beginPath();ctx.moveTo(-s,0)
  ctx.quadraticCurveTo(0,-s,s,0);ctx.quadraticCurveTo(0,s*.87,-s,0);ctx.fill()
  ctx.restore()
}
function paintPetals(){
  if(reducedMotion.matches)return
  ctx.save()
  for(let i=0;i<116;i++){
    const depth=.35+driftSeed(i)*.65
    const phase=cycle(sceneTime*(.045+.042*depth)+driftSeed(i+237))
    const x=driftSeed(i+377)*world.w+phase*195-90+Math.sin(i+phase*9)*25
    const y=driftSeed(i+631)*world.h+phase*302-170
    if(!onScreen(x,y,30))continue
    ctx.globalAlpha=Math.sin(phase*Math.PI)*.84
    petal(x-(camera.x-800)*depth*.023,y-(camera.y-450)*depth*.023,sceneTime*1.4+i,5.6*depth)
  }
  ctx.restore()
}
function paintLock(x,y){
  ctx.save()
  ctx.translate(x,y)
  ellipse(0,0,11,11,'#102032ee',true)
  ctx.strokeStyle=ctx.fillStyle='#ffe3a1'
  ctx.lineWidth=2
  ctx.beginPath();ctx.arc(0,-2,3.5,Math.PI,2*Math.PI);ctx.stroke()
  ctx.fillRect(-5,-2,10,8)
  ctx.restore()
}
function paintWard(u){
  const color=colors[u.team]
  const t=reducedMotion.matches?0:sceneTime
  ctx.save()
  ctx.scale(1,.57)
  ctx.lineWidth=2
  ellipse(0,0,148,148,color+'99')
  ctx.rotate(t*.13)
  ctx.setLineDash([32,12])
  ellipse(0,0,158,158,color+'75')
  ctx.setLineDash([])
  for(let i=0;i<8;i++){
    ctx.rotate(Math.PI/4)
    ctx.fillStyle='#f0d7a2'
    ctx.beginPath();ctx.moveTo(140,0);ctx.lineTo(150,-6);ctx.lineTo(162,0);ctx.lineTo(150,6);ctx.fill()
  }
  ctx.restore()
}
function paintCrystal(u){
  const red=u.team===1
  const tint=red?'#ff775c':'#61ebfa'
  const t=reducedMotion.matches?0:sceneTime
  ctx.save()
  ellipse(0,1,49,15,'#3823198a',true)
  ctx.lineWidth=1.6
  ellipse(0,0,50,16,'#f7df9d')
  light(0,-6,68,tint+'99')
  ctx.translate(0,-64+3*Math.sin(t*1.9))
  light(0,0,97,tint+'77')
  // Hexagonal cut with two rings of facets and a bright central inclusion.
  const facets=red?['#842137','#d43537','#ff7252','#ffb270','#ffdfad','#fff9df']:
    ['#164c73','#12799a','#18bdd0','#81eff6','#c4fff4','#fffde2']
  const top=[0,-57],tip=[0,54]
  const shoulder=[[-39,-12],[-20,-1],[11,3],[39,-12]]
  const lower=[[-29,18],[-12,23],[8,26],[29,18]]
  function face(points,start,end){
    const g=ctx.createLinearGradient(-8,-40,12,40)
    g.addColorStop(0,facets[start]);g.addColorStop(1,facets[end])
    ctx.beginPath()
    for(const [x,y] of points)ctx.lineTo(x,y)
    ctx.closePath();ctx.fillStyle=g;ctx.fill()
    ctx.strokeStyle='#fff3be9c';ctx.lineWidth=1;ctx.stroke()
  }
  for(let i=0;i<3;i++){
    const a=shoulder[i],b=shoulder[i+1],c=lower[i+1],d=lower[i]
    face([top,a,b],[3,5,1][i],[0,2,0][i])
    face([a,b,d],[4,1,5][i],[2,4,1][i])
    face([b,c,d],[0,3,1][i],[4,5,2][i])
    face([d,c,tip],[0,1,0][i],[2,4,1][i])
  }
  ctx.globalCompositeOperation='screen'
  light(-3,1,30+4*Math.cos(2*t),'#fffbd8ec')
  face([[0,-20],[8,0],[0,21],[-8,0]],5,4)
  for(let i=0;i<12;i++){
    const f=cycle(t*.28+i*.618)
    ctx.globalAlpha=Math.sin(Math.PI*f)
    ellipse(52*Math.cos(i*3.9+t*.45),45-103*f,1.4,2.5,'#fff4c2',true)
  }
  ctx.restore()
}
function paintDragon(u,h,bob){
  const large=!u.lane
  const half=beasts.naturalWidth/2
  const sx=large?0:half*1.16,sy=large?0:beasts.naturalHeight*.21
  const sw=large?half:half*.84,sh=beasts.naturalHeight-sy
  const w=h*sw/sh
  const t=reducedMotion.matches?0:sceneTime
  ctx.save()
  ctx.translate(0,h*.35)
  ctx.save()
  ctx.scale(1,.37)
  light(0,0,w*.63,'#141d1ce0')
  ctx.restore()
  for(let i=0;i<3;i++){
    const f=cycle(t*.41+i/3)
    ctx.lineWidth=1.9
    ctx.globalAlpha=(1-f)*.56
    ellipse(0,0,w*(.43+f*.24),h*(.13+f*.13),'#fff3c6')
  }
  ctx.globalAlpha=1
  ctx.translate(0,-h*.35)
  ctx.drawImage(beasts,sx,sy,sw,sh,-w/2,-h*.54+bob,w,h)
  ctx.lineWidth=1.7
  for(let i=0;i<9;i++){
    const a=.45+i*.27
    ctx.strokeStyle='#f9edceab'
    ctx.beginPath()
    ctx.ellipse(0,h*.32,w*.5,h*.15,0,a,a+.07+.04*Math.sin(t*2+i))
    ctx.stroke()
  }
  ctx.restore()
}
function paintAura(u,h){
  const y=u.tier===2?-h*.52:-h*.22
  ctx.save()
  ctx.globalCompositeOperation='screen'
  light(0,y,h*((u.tier===2?.16:.27)+.035*Math.sin(sceneTime*2.75+u.x)),colors[u.team]+'86')
  ctx.restore()
}
// Keep the long robe intact. Only the tips of the shoes pass its lower edge.
const shoeColors=['#985947','#6b5140','#97644a','#463323','#532f23','#513827']
function paintStride(u,h,strength=1){
  const a=u.facing*Math.PI/4,dx=Math.cos(a),dy=Math.sin(a)
  const phase=u.walk*2*Math.PI
  const step=Math.cos(phase)*strength
  const lift=Math.sin(phase)*strength
  const diagonalView=u.facing%2
  const hem=diagonalView ? 20 : 24
  for(const side of [-1,1]){
    const x=side*(dx*step*6.1-dy*3.4)
    const y=30+side*(dy*step*2.1+dx*.55)-Math.max(0,side*lift)*2.4
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(dx<0?-1:1,1)
    ellipse(.8,0,4.4,1,'#36221966',true)
    ctx.fillStyle=shoeColors[u.id]
    ctx.beginPath()
    ctx.moveTo(-2.6,-6);ctx.lineTo(1.6,-6)
    ctx.quadraticCurveTo(1.5,-3,3.4,-2.6)
    ctx.quadraticCurveTo(6,-.3,2.3,0)
    ctx.lineTo(-2.6,0);ctx.closePath();ctx.fill()
    ctx.strokeStyle='#c4a67a';ctx.lineWidth=.55
    ctx.beginPath();ctx.moveTo(-2,-.6);ctx.lineTo(3,-.6);ctx.stroke()
    ctx.restore()
  }
  // A single continuous fold covers both ankles, including diagonal poses.
  const [sheet,base,cols,tops]=poses[2]
  const scale=(base-tops[u.id])/91
  const center=(cols[u.id]+cols[u.id+1])/2
  const drift=lift*dx*.85
  ctx.save()
  ctx.translate(drift,0)
  ctx.beginPath()
  ctx.moveTo(-9,13);ctx.lineTo(-11,26)
  ctx.quadraticCurveTo(0,28.5,11,26);ctx.lineTo(9,13)
  ctx.closePath();ctx.clip()
  ctx.drawImage(sheet,center-11*scale,base-24*scale,22*scale,16*scale,-11,13,22,16)
  ctx.restore()
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(-40,-80);ctx.lineTo(-40,hem-7)
  ctx.quadraticCurveTo(-14,hem+drift,0,hem)
  ctx.quadraticCurveTo(14,hem-drift,40,hem-7)
  ctx.lineTo(40,-80);ctx.closePath();ctx.clip()
  drawHero(ctx,u.id,u.facing,h)
  ctx.restore()
}
function paintHero(u,h){
  const moving=clock>0&&u.movedAt===clock
  const cast=clock-(u.castAt??-1)
  const age=clock-(u.strike?.t??-1)
  const lift=cast<.42?Math.sin(cast/.42*Math.PI):0
  const lunge=age<.23?Math.sin(age/.23*Math.PI)*8:0
  if(roads.inRiver(u.x,u.y)){
    for(let i=0;i<2;i++){
      const f=cycle(sceneTime*(moving?1.35:.57)+i*.5)
      ctx.lineWidth=1.8
      ctx.globalAlpha=(1-f)*.85
      ellipse(0,29,15+48*f,6+17*f,'#bcfff5')
    }
    ctx.globalAlpha=1
  }
  ctx.save()
  if(grass(u)&&u.reveal<=clock)ctx.globalAlpha=.78

  if(lift)light(0,0,85,'#ffbbd8ad')
  if(lunge&&!moving)ctx.translate(u.strike.x*lunge,u.strike.y*lunge)
  const settle=limit(1-(clock-(u.movedAt??-1))/.16,0,1)
  const strength=settle*settle*(3-2*settle)
  if(strength>0)paintStride(u,h,strength)
  else{
    ctx.translate(0,-lift*4)
    drawHero(ctx,u.id,u.facing,h)
  }
  ctx.restore()
}
function paintCombat(){
  ctx.save()
  for(const s of shots){
    if(!seen(0,s.owner)||!seen(0,s.target)||!onScreen(s.x,s.y,80))continue
    const len=dist(s,s.target)||1,dx=(s.target.x-s.x)/len,dy=(s.target.y-s.y)/len
    const trail=ctx.createLinearGradient(s.x,s.y,s.x-36*dx,s.y-36*dy)
    trail.addColorStop(0,s.color);trail.addColorStop(1,s.color+'00')
    ctx.strokeStyle=trail;ctx.lineWidth=6
    ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.lineTo(s.x-36*dx,s.y-36*dy);ctx.stroke()
    light(s.x,s.y,23,s.color+'ca')
    ellipse(s.x,s.y,5,5,'#fffdeb',true)
  }
  for(const e of effects){
    if(!seen(0,e.source)||!onScreen(e.x,e.y,e.radius))continue
    const progress=1-e.time/.65
    const r=e.radius*(1-(1-progress)**3)
    ctx.globalAlpha=1-progress
    ctx.lineWidth=2.5
    ellipse(e.x,e.y,r,r,e.color);ellipse(e.x,e.y,r,r,e.color+'26',true)
    if(e.label&&e.source===player)label(e.label,e.x,e.y+49,e.color,20)
    for(let i=0;i<28;i++){
      const a=i*2.4+progress*.86,d=r*(.4+.6*driftSeed(i))
      const x=e.x+Math.cos(a)*d,y=e.y+Math.sin(a)*d
      if(e.label==='葬花')petal(x,y,a+progress*4,10)
      else if(e.label==='哭'){
        ctx.strokeStyle='#abedff'
        ctx.beginPath();ctx.moveTo(x+5,y-18);ctx.lineTo(x,y);ctx.stroke()
        ellipse(x,y,2.4,3.5,'#dcffff',true)
      }else ellipse(x,y,2.3,3.7,e.color,true)
    }
  }
  for(const hit of impacts){
    const f=(clock-hit.t)/.7
    const color=hit.received?'#ff9691':'#ffe299'
    if(f<.26){
      ctx.globalAlpha=1-f*3.8
      light(hit.x,hit.y,36,color+'dd')
      for(let j=0;j<7;j++){
        const a=j*2.69
        const d=12+f*98
        ellipse(hit.x+Math.cos(a)*d,hit.y+Math.sin(a)*d,2.1,2.1,color,true)
      }
    }
  }
  ctx.restore()
}
function paintNumbers(reserved){
  ctx.save()
  for(const hit of impacts){
    const f=(clock-hit.t)/.7
    const size=hit.minion?15:hit.n>=100?24:19
    const x=hit.x+(hit.received?-48:48)
    let y=hit.y-16-47*f
    for(let i=0;i<5;i++){
      const other=reserved.find(p=>Math.abs(x-p.x)<p.w/2+24&&Math.abs(y-p.y)<25)
      if(!other)break
      y=other.y-28
    }
    reserved.push({x,y,w:56})
    ctx.globalAlpha=Math.min(1,2*(1-f))
    label('−'+hit.n,x,y,hit.received?'#ff9691':'#ffe299',size)
  }
  ctx.restore()
}
