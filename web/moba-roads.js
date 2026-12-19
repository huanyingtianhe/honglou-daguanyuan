// Garden paths share their centerlines with the terrain, navigation mask and minimap.
function gardenRoads(routes,project){
  const trails=[
    // West bank, between top and mid.
    [[152,335],[191,344],[243,342],[309,346],[378,370],[438,401],[513,387],[586,388],[628,402],[657,441],[685,484],[733,537]],
    [[448,682],[467,619],[467,577],[431,536],[378,507],[349,477],[397,435],[438,401],[467,373],[473,344]],
    // West bank, between mid and bottom.
    [[667,578],[645,609],[635,655],[693,683],[750,752],[796,764],[849,742],[912,711],[961,669],[1008,625],[1018,605]],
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
    [664,649],[753,720],[837,769],[919,664],[951,748],[889,523],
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

// Layer fine grit over broader mottling, then fade the earth into the verges.
function paintDirtTrails(ground){
  const layer=document.createElement('canvas')
  layer.width=ground.width
  layer.height=ground.height
  const c=layer.getContext('2d')
  const sx=ground.width/world.w,sy=ground.height/world.h
  c.scale(sx,sy)
  c.lineCap=c.lineJoin='round'
  const patch=document.createElement('canvas')
  patch.width=patch.height=384
  const p=patch.getContext('2d')
  p.fillStyle='#a97954'
  p.fillRect(0,0,384,384)
  const seed=n=>Math.abs(Math.sin(n*17.378)*17127.3)%1
  for(const size of [8,32,128,384]){
    const field=document.createElement('canvas')
    field.width=field.height=size
    const f=field.getContext('2d'),noise=f.createImageData(size,size)
    for(let i=0;i<size*size;i++){
      const value=seed(i+size*349)*210
      noise.data.set([value+42,value+18,value-12,255],i*4)
    }
    f.putImageData(noise,0,0)
    p.globalAlpha=size===384 ? .18 : .27
    p.drawImage(field,0,0,384,384)
  }
  p.globalAlpha=1
  for(let i=0;i<1250;i++){
    const x=seed(5*i)*384,y=seed(5*i+1)*384
    const r=.4+seed(5*i+2)**5*3.2
    p.fillStyle=i%7?'#50351f50':'#ffdda982'
    p.beginPath();p.ellipse(x,y,r,r*.52,seed(5*i+3)*2,0,2*Math.PI);p.fill()
  }
  const soil=c.createPattern(patch,'repeat')
  soil.setTransform(new DOMMatrix().scale(1/sx,1/sy))
  c.lineWidth=94;c.strokeStyle=soil;c.stroke(roads.paths)
  c.globalCompositeOperation='source-atop'
  c.globalAlpha=.13;c.drawImage(ground,0,0,world.w,world.h)
  c.globalAlpha=1
  // Irregular soft borders and patches of worn earth in the center.
  for(let i=0;i<6;i++){
    c.lineWidth=84-i*10
    c.strokeStyle=i<2?'#332a1728':'#ffcd8220'
    c.stroke(roads.paths)
  }
  const edge=document.createElement('canvas')
  edge.width=layer.width;edge.height=layer.height
  const e=edge.getContext('2d')
  e.scale(sx,sy)
  e.lineCap=e.lineJoin='round'
  e.strokeStyle='#000'
  for(let i=0;i<10;i++){
    e.globalAlpha=.08+i*.018
    e.lineWidth=88-i*4
    e.stroke(roads.paths)
  }
  e.lineWidth=46;e.globalAlpha=1;e.stroke(roads.paths)
  // Scatter leaves, soil clumps and tiny stones around the worn center.
  const cover=document.createElement('canvas')
  cover.width=layer.width;cover.height=layer.height
  const verge=cover.getContext('2d')
  verge.scale(sx,sy)
  const palette=['#827344','#b9ae80','#776344','#696036','#9c8b58','#4f502b','#e4b495']
  for(let i=0;i<58000;i++){
    const x=seed(i+1)*world.w,y=seed(i+50013)*world.h
    const r=1.3+seed(i+918)*4.8
    verge.fillStyle=palette[i%palette.length]
    verge.beginPath();verge.ellipse(x,y,r,r*.45,seed(i+230)*3,0,Math.PI*2);verge.fill()
    verge.fillStyle='#3b2b1959';verge.fillRect(x-1,y+1,r,1)
  }
  verge.globalCompositeOperation='destination-out'
  verge.lineJoin=verge.lineCap='round'
  verge.lineWidth=43;verge.globalAlpha=.92;verge.stroke(roads.paths)
  c.drawImage(cover,0,0,world.w,world.h)
  cover.width=0
  c.globalCompositeOperation='destination-in'
  c.drawImage(edge,0,0,world.w,world.h)
  edge.width=0
  preserveCurbs(c)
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
