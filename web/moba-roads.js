// Garden paths share their centerlines with the terrain, navigation mask and minimap.
function gardenRoads(routes,project){
  const trails=[
    // West bank, between top and mid.
    [[152,335],[191,344],[243,342],[309,346],[378,370],[438,401],[513,387],[586,388],[628,402],[657,441],[685,484],[733,537]],
    [[448,682],[467,619],[467,577],[431,536],[378,507],[349,477],[397,435],[438,401],[467,373],[473,344]],
    // West bank, between mid and bottom.
    [[667,578],[645,609],[635,655],[690,667],[731,694],[753,747],[796,764],[849,742],[912,711],[961,669],[1008,625],[1018,605]],
    [[869,881],[887,813],[918,762],[961,669],[971,619],[952,570],[893,543],[843,479]],
    // East bank, between top and mid.
    [[561,87],[592,143],[659,176],[711,203],[773,226],[826,258],[879,305],[932,344],[979,406]],
    [[853,83],[845,154],[813,209],[826,258],[787,257],[734,249],[677,257],[628,276],[598,266]],
    // East bank, between mid and bottom.
    [[1010,395],[1046,446],[1107,495],[1174,511],[1259,499],[1333,514],[1390,563],[1421,598],[1466,610]],
    [[1294,238],[1309,300],[1320,361],[1365,428],[1406,452],[1367,492],[1333,514],[1283,568],[1299,636],[1326,686],[1377,719],[1432,721],[1492,711]],
    [[518,389],[558,351]],[[671,257],[638,324]],
    [[1056,455],[1008,504]],[[974,628],[992,579]]
  ].map(line=>line.map(project))
  // Stagger the cover on both shoulders, leaving the center of each trail open.
  const bushes=[
    [261,321],[330,379],[400,460],[414,557],[508,367],[643,464],
    [664,649],[776,718],[837,769],[919,664],[951,748],[889,523],
    [652,209],[752,199],[807,153],[855,251],[699,233],[899,349],
    [1081,453],[1174,532],[1270,473],[1347,347],[1385,530],[1331,631],[1380,693]
  ].map(project)
  // Trace the two banks, narrowing the channel at the dragon pool entrances.
  const river=new Path2D()
  const banks=[
    [99,62],[158,64],[224,115],[315,157],[375,178],[417,207],
    [463,204],[518,214],[556,235],[560,272],[545,298],[604,321],
    [679,351],[770,390],[855,409],[910,448],[958,478],[1030,518],[1090,554],
    [1122,580],[1190,584],[1241,609],[1260,643],[1244,683],
    [1320,708],[1400,756],[1475,798],[1560,854],[1580,899],
    [1519,879],[1453,845],[1384,798],[1300,772],[1218,731],
    [1179,710],[1110,704],[1058,683],[1037,649],[1048,614],
    [1011,590],[938,563],[851,532],[764,490],[687,455],[626,386],
    [557,365],[500,311],[445,304],[390,280],[376,254],[391,225],
    [347,215],[290,212],[231,172],[177,132],[128,102]
  ].map(project)
  for(const p of banks)river.lineTo(p.x,p.y)
  river.closePath()
  const lanes=new Path2D(),paths=new Path2D()
  for(const line of routes){
    lanes.moveTo(line[0].x,line[0].y)
    for(const p of line.slice(1))lanes.lineTo(p.x,p.y)
  }
  for(const line of trails){
    paths.moveTo(line[0].x,line[0].y)
    for(let i=1;i<line.length-1;i++){
      const a=line[i],b=line[i+1]
      paths.quadraticCurveTo(a.x,a.y,(a.x+b.x)/2,(a.y+b.y)/2)
    }
    paths.lineTo(line.at(-1).x,line.at(-1).y)
  }
  const surface=document.createElement('canvas')
  const w=surface.width=world.w,h=surface.height=world.h
  const mask=surface.getContext('2d')
  mask.lineCap=mask.lineJoin='round'
  mask.lineWidth=103
  mask.stroke(lanes)
  mask.lineWidth=48
  mask.stroke(paths)
  for(const base of [routes[1][0],routes[1].at(-1)]){
    mask.beginPath()
    mask.ellipse(base.x,base.y,270,158,0,0,2*Math.PI)
    mask.fill()
  }
  for(const p of bushes){
    mask.beginPath()
    mask.ellipse(p.x,p.y,59,35,0,0,2*Math.PI)
    mask.fill()
  }
  mask.fillStyle="red"
  mask.fill(river)
  const rgba=mask.getImageData(0,0,w,h).data
  const walkable=new Uint8Array(w*h)
  // 0 = obstacle, 1 = dry ground, 2 = river.
  for(let i=0;i<walkable.length;i++)walkable[i]=rgba[i*4]>127?2:Number(rgba[i*4+3]>127)
  const inRiver=(x,y)=>walkable[Math.floor(y)*w+Math.floor(x)]===2
  surface.width=0
  const blocked=(x,y)=>x<60||x>w-60||y<74||y>h-52||!walkable[Math.floor(y)*w+Math.floor(x)]
  function clearPath(a,b,margin=0){
    // Visit every crossed pixel. Sampling at fixed intervals can miss a
    // corner on a long shortcut and then hit it halfway through walking.
    if(blocked(b.x,b.y))return false
    let x=Math.floor(a.x),y=Math.floor(a.y)
    const tx=Math.floor(b.x),ty=Math.floor(b.y)
    const dx=b.x-a.x,dy=b.y-a.y,sx=Math.sign(dx),sy=Math.sign(dy)
    const stepX=1/Math.abs(dx),stepY=1/Math.abs(dy)
    let nx=dx?(x+(sx>0?1:0)-a.x)/dx:Infinity
    let ny=dy?(y+(sy>0?1:0)-a.y)/dy:Infinity
    while(x!==tx||y!==ty){
      if(y===ty||(x!==tx&&nx<ny)){x+=sx;nx+=stepX}
      else{y+=sy;ny+=stepY}
      if(!walkable[y*w+x])return false
      if(margin&&(!walkable[y*w+x-margin]||!walkable[y*w+x+margin]||
        !walkable[(y-margin)*w+x]||!walkable[(y+margin)*w+x]))return false
    }
    return true
  }

  // Cache only edges that stay on navigable terrain, including diagonal turns.
  const cell=16,cols=w/cell,rows=Math.ceil(h/cell)
  const nodes=Array.from({length:cols*rows},(_,i)=>point(i%cols*cell,Math.floor(i/cols)*cell))
  const edges=nodes.map((a,i)=>{
    if(blocked(a.x,a.y)||blocked(a.x-2,a.y)||blocked(a.x+2,a.y)||
       blocked(a.x,a.y-2)||blocked(a.x,a.y+2))return null
    return [1,-1,cols,-cols,cols+1,cols-1,1-cols,-1-cols].map(d=>i+d)
      .filter(j=>nodes[j]&&clearPath(a,nodes[j],2))
  })
  const queue=new Int32Array(nodes.length),prev=new Int32Array(nodes.length)
  function pathTo(to,from=player){
    if(clearPath(from,to,dist(from,to)<24?0:1))return [point(to.x,to.y)]
    const start=Math.round(from.y/cell)*cols+Math.round(from.x/cell)
    prev.fill(-1)
    let count=0,best=-1,bestDistance=dist(from,to)
    for(let row=-1;row<=1;row++)for(let col=-1;col<=1;col++){
      const i=start+row*cols+col
      if(!edges[i]||!clearPath(from,nodes[i]))continue
      prev[i]=-2
      queue[count++]=i
    }
    const valid=!blocked(to.x,to.y)
    for(let k=0;k<count;k++){
      const i=queue[k],p=nodes[i],d=dist(p,to)
      if(d<bestDistance){best=i;bestDistance=d}
      if(valid&&d<cell*1.5&&clearPath(p,to)){best=i;break}
      for(const j of edges[i])if(edges[j]&&prev[j]===-1){
        prev[j]=i
        queue[count++]=j
      }
    }
    const path=[]
    for(let i=best;i>=0;i=prev[i])path.push(nodes[i])
    path.reverse()
    if(valid&&clearPath(path.at(-1)||from,to))path.push(point(to.x,to.y))
    // Every shortcut must pass the same test as keyboard movement.
    const turns=[]
    for(let i=0;i<path.length;){
      let end=i
      while(end+1<path.length&&clearPath(turns.at(-1)||from,path[end+1],2))end++
      turns.push(path[end])
      i=end+1
    }
    return turns
  }
  return {paths,lanes,river,inRiver,bushes,blocked,clearPath,pathTo}
}

// A stable field of worn earth and moss. Larger patches follow the verge,
// but local variation lets grass break through the middle of the trail.
function dressTrail(c,layer,sx,sy,ground){
  const w=layer.width,h=layer.height
  const mask=document.createElement('canvas')
  mask.width=w;mask.height=h
  const m=mask.getContext('2d',{willReadFrequently:true})
  m.scale(sx,sy)
  m.lineJoin=m.lineCap='round'
  for(let i=1;i<=16;i++){
    m.strokeStyle='rgb('+i*15+',0,0)'
    m.lineWidth=(17-i)*5
    m.stroke(roads.paths)
  }
  const field=m.getImageData(0,0,w,h),data=field.data
  let state=5719
  const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
  const values=Float32Array.from({length:65536},()=>rand()-.5)
  function noise(x,y){
    const ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy
    const k=ix+iy*257
    return (values[k&65535]*(1-u)+values[(k+1)&65535]*u)*(1-v)+
           (values[(k+257)&65535]*(1-u)+values[(k+258)&65535]*u)*v
  }
  const saturate=v=>Math.max(0,Math.min(1,v))
  for(let i=0;i<data.length;i+=4){
    if(!data[i+3])continue
    const x=i/4%w/sx,y=Math.floor(i/4/w)/sy
    const broad=noise(x/46,y/38),patch=noise(x/16,y/11),fine=noise(x/4,y/3)
    const wear=data[i]/255+broad*.46+patch*.32+fine*.2
    const green=saturate((.67-wear)*3.5+.18+fine*.45)
    const light=broad*41+patch*29+fine*25+rand()*26-13
    data[i]=Math.round(154-73*green+light)
    data[i+1]=Math.round(123-27*green+light)
    data[i+2]=Math.round(86-39*green+light*.7)
    data[i+3]=255*saturate((wear-.09)*3.7)*(.93-green*.11)
  }
  c.putImageData(field,0,0)
  mask.width=0
  c.globalCompositeOperation='source-atop'
  c.globalAlpha=.09
  c.drawImage(ground,0,0,world.w,world.h)
  c.globalAlpha=1
  c.globalCompositeOperation='source-over'
  // Low blades are scenery only. The tall, pale reeds remain the hiding spots.
  const sunlit=['#3c431e','#69753c','#53632d','#9ca455','#819144','#b5b665']
  const shaded=['#343c20','#515e32','#495a2d','#78894a','#67773d','#929d53']
  for(let i=0;i<129000;i++){
    const x=rand()*world.w,y=rand()*world.h
    const k=4*(Math.floor(y*sy)*w+Math.floor(x*sx))
    if(data[k+3]<70)continue
    const moss=saturate((31-data[k]+data[k+1])/46)
    const cluster=saturate(.78+noise(x/52,y/32)*1.45)
    if(rand()>.04+cluster*(.11+.92*moss)){
      const r=.4+rand()**3*2.6
      c.fillStyle=rand()<.84?'#503b2677':'#ead0a7a6'
      c.beginPath();c.ellipse(x,y,r,r*.55,rand()-.5,0,Math.PI*2);c.fill()
      continue
    }
    const size=(3+rand()*4)*(.66+.85*moss)
    const count=2+Math.floor(rand()*4)
    const sun=noise(x/43,y/32)>.08
    for(let j=0;j<count;j++){
      const u=x+(rand()-.5)*size*2.6,v=y+(rand()-.5)*size
      const height=size*(.6+rand()*.7)
      c.fillStyle='#29290e55'
      c.beginPath();c.ellipse(u+1,v,height*.8,height*.26,-.1,0,Math.PI*2);c.fill()
      for(let blade=0;blade<6;blade++){
        const lean=(blade/5-.5)*height*2
        const top=v-height*(.55+rand()*.65)+Math.abs(lean)*.4
        c.fillStyle=(sun?sunlit:shaded)[blade]
        c.beginPath()
        c.moveTo(u-1,v)
        c.quadraticCurveTo(u+lean*.32-1,top, u+lean,top)
        c.quadraticCurveTo(u+lean*.32+1,top+1,u+.6,v)
        c.fill()
      }
    }
  }
}

// Layer fine grit over broader mottling, then fade the earth into the verges.
function paintDirtTrails(ground){
  const layer=document.createElement('canvas')
  layer.width=ground.width
  layer.height=ground.height
  const c=layer.getContext('2d')
  const sx=ground.width/world.w,sy=ground.height/world.h
  c.scale(sx,sy)
  c.lineCap=c.lineJoin='round'
  dressTrail(c,layer,sx,sy,ground)
  preserveCurbs(c)
  // The path runs behind the south pavilion. Keep the original finial,
  // swept eaves and lantern in front of both the soil and the grass.
  c.save()
  c.scale(world.w/1670,world.h/941)
  c.translate(600,640)
  c.scale(1/3,1/3)
  c.globalCompositeOperation='destination-out'
  const pavilion=new Path2D('M75 183 Q150 273 232 190 L219 183 L227 161 L245 168 Q241 148 262 136 Q277 138 277 161 L285 174 L301 186 L298 195 Q379 254 435 188 Q414 249 368 271 L390 261 L429 291 L410 306 L422 386 L356 420 L161 373 L156 280 Q99 249 75 183 Z')
  c.fillStyle='#000'
  c.fill(pavilion)
  c.lineWidth=6
  c.strokeStyle='#0009'
  c.stroke(pavilion)
  c.restore()
  c.globalCompositeOperation='destination-out'
  c.strokeStyle='#000'
  for(let i=0;i<8;i++){
    c.lineWidth=48-i*6
    c.globalAlpha=1/(9-i)
    c.stroke(roads.river)
  }
  c.globalAlpha=1
  c.fill(roads.river)
  ground.getContext('2d').drawImage(layer,0,0)
  layer.width=0
  // The upstream mouths cut through the old retaining walls. Sample nearby
  // water and the downstream cascade so both openings read at game scale.
  const g=ground.getContext('2d')
  g.save()
  g.scale(ground.width/1670,ground.height/941)
  const px=ground.width/1670,py=ground.height/941
  for(const [x,y] of [[396,211],[1074,583]]){
    g.save()
    g.translate(x,y)
    g.rotate(.45)
    g.beginPath()
    g.moveTo(-42,-11);g.lineTo(-9,-17);g.lineTo(32,-15)
    g.lineTo(42,8);g.lineTo(12,16);g.lineTo(-35,13);g.closePath();g.clip()
    g.drawImage(ground,716*px,406*py,48*px,33*py,-44,-18,88,36)
    g.rotate(-.45)
    g.drawImage(ground,519*px,308*py,36*px,34*py,-19,-17,38,34)
    g.restore()
  }
  g.restore()
}

// Trace the outside of each curb in original map coordinates. The last
// pair points toward the paving, which is cut out of the dirt layer only.
const curbs=[
  [169,287,175,339,222,392,-90,25],
  [644,541,703,508,755,481,35,70],
  [405,659,456,633,504,607,35,70],
  [579,673,639,641,696,612,-35,-78],
  [826,844,882,854,945,853,0,75],
  [524,147,573,119,642,104,-15,-80],
  [800,102,847,118,899,134,20,-75],
  [894,409,951,376,1006,349,35,70],
  [976,466,1040,430,1105,397,-35,-73],
  [1252,318,1307,289,1367,256,-35,-77],
  [1408,538,1399,590,1449,648,95,-30],
  [1459,689,1446,739,1397,770,92,38]
]
function preserveCurbs(c){
  c.save()
  c.scale(world.w/1670,world.h/941)
  for(const [x,y,cx,cy,endX,endY,dx,dy] of curbs){
    const boundary=new Path2D()
    boundary.moveTo(x,y)
    boundary.quadraticCurveTo(cx,cy,endX,endY)
    c.globalCompositeOperation='source-atop'
    for(const [width,color] of [[16,'#37240e12'],[9,'#37240e1d'],[4,'#37240e27']]){
      c.strokeStyle=color
      c.lineWidth=width
      c.stroke(boundary)
    }
    c.globalCompositeOperation='destination-out'
    c.strokeStyle='#00000048'
    c.lineWidth=5
    c.stroke(boundary)
    boundary.lineTo(endX+dx,endY+dy)
    boundary.lineTo(x+dx,y+dy)
    boundary.closePath()
    c.fillStyle='#000'
    c.fill(boundary)
  }
  c.restore()
}
