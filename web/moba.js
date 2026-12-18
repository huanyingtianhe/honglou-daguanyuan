const $ = s => document.querySelector(s)
let sceneTime=0,impacts=[]
const canvas = $('#arena'), ctx = canvas.getContext('2d')
const map = new Image(), sprites = new Image()
const castSheet=new Image(),diagonal=new Image()
castSheet.src='assets/moba-cast.png'
diagonal.src='assets/moba-diagonal.png'
const terraces=new Image()
terraces.src='assets/moba-pavilions.png'
const strongholds=new Image()
strongholds.src='assets/moba-strongholds.png'
map.src = 'assets/moba-garden.png'
sprites.src = 'assets/moba-units.png'
const wild=new Image()
wild.src='assets/moba-wild.png'
const colors=['#76c9c8','#ed7861','#ffd580']
const skills=[...document.querySelectorAll('.skills button')]
const keys=new Set()
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const limit=(n,a,b)=>Math.min(b,Math.max(a,n))
const point=(x,y)=>({x,y})
const world={w:3200,h:1800}
const camera={x:0,y:0,w:1600,h:900}
// Keep a similar lane-scale field of view on widescreen and standard displays.
const viewHeight=700
let inspection=null
const stats=$('#stats')
let clockPosition=.5
const terrain=(x,y)=>point(x*2,y*2)
// Trace the three paving centerlines in native map pixels, including the stair landings.
const mapPointFromArt=([x,y])=>point(x*world.w/1670,y*world.h/941)
const blueBase=[114,806],redBase=[1499,96]
const fords=[[205,121],[830,465],[1437,802]]
const landings=[[[130,715],[271,754],[286,834]],[[1364,77],[1383,180],[1530,199]]]
const routes=[
  [blueBase,landings[0][0],[128,679],[115,628],[99,582],[98,550],[109,510],[139,473],[163,440],[172,406],[164,372],[142,336],[124,302],[122,265],[134,218],[163,168],fords[0],
    [270,108],[338,90],[407,92],[494,102],[558,90],[635,66],[699,61],[783,68],[880,90],[965,112],[1048,122],[1115,111],[1190,84],[1246,65],[1317,73],landings[1][0],redBase],
  [blueBase,landings[0][1],[324,727],[713,524],fords[1],[925,417],[1346,208],landings[1][1],redBase],
  [blueBase,landings[0][2],[342,849],[415,861],[497,846],[575,826],[643,825],[722,843],[815,871],[894,882],[970,874],[1062,851],[1150,828],[1216,825],[1301,838],[1367,832],fords[2],
    [1475,760],[1496,711],[1497,674],[1484,635],[1458,593],[1452,553],[1463,511],[1490,475],[1533,440],[1572,403],[1591,361],[1587,319],[1566,285],[1538,254],landings[1][2],redBase]
].map(path=>path.map(mapPointFromArt))
const bushes=[[218,210],[427,155],[595,328],[665,418],[866,510],[1004,564],[1194,727],[1362,670],[375,601],[1180,320],[787,233],[799,676]].map(([x,y])=>terrain(x,y))
const gardens=[[298,537,90,90],[947,198,101,72],[1320,367,81,70],[623,706,75,55],[481,431,87,58],[1086,435,75,47],[797,619,63,57]].map(rect=>rect.map(v=>v*2))
const book=[
 ['史湘云',['醉吟','酒令伤敌并眩晕',5],['芍药眠','回血并减伤',11],['联诗','鼓舞附近友军加速攻击',15]],
 ['林黛玉',['哭','泪雨伤害周围敌人并减速',4],['守家','立即回到水晶，治疗并保护基地',18],['葬花','花雨重创周围敌人，残血额外受伤',14]],
 ['薛宝钗',['扑蝶','飞蝶追击两名敌人',4],['冷香丸','群体回血并解除控制',10],['金锁','定身周围敌人并造成伤害',14]],
 ['贾琏',['理事','集火一名敌人并使其易伤',5],['周旋','加速并减伤',9],['调度','召集三名家丁推线',20]],
 ['贾宝玉',['摔玉','碎玉震伤周围敌人',4],['护花','为附近友军减伤',10],['太虚梦','令周围敌人陷入短暂昏睡',15]],
 ['薛蟠',['霸王拳','重击一名敌人',4],['豪饮','恢复生命并提升攻速',11],['横行','大范围震击并眩晕',16]]
]
const describe=id=>book[id].slice(1).map(([n,d,c],i)=>'QER'[i]+' '+n+' · '+d+'（'+c+'秒）').join('\n')
const icons={
  tear:'M24 2Q19 13 12 22C-5 50 53 51 36 22Q29 13 24 2M14 27Q16 37 26 38Q13 43 14 27',
  home:'M23 2H25V6Q31 15 46 12Q42 18 34 18H14Q6 18 2 12Q17 15 23 6ZM12 20H16V35H12ZM32 20H36V35H32ZM19 20H29V23H19ZM8 36H40V39H8ZM4 41H44V44H4Z',
  lotus:'M24 3Q7 22 24 34Q41 22 24 3M4 13Q4 36 22 37Q11 29 13 19ZM44 13Q44 36 26 37Q37 29 35 19ZM3 32Q9 45 25 40Q39 45 45 32',
  heal:'M19 5H29V19H43V29H29V43H19V29H5V19H19Z',
  shield:'M24 3L42 10Q42 35 24 45Q6 35 6 10ZM24 10V38Q35 31 36 15Z',
  butterfly:'M23 24Q3 -7 3 16Q3 26 13 26Q1 39 16 40L24 29L32 40Q47 39 35 26Q45 26 45 16Q45 -7 25 24L29 11L24 19L19 11Z',
  lock:'M9 20H14V13A10 10 0 0 1 34 13V20H39V42H9ZM19 20H29V13A5 5 0 0 0 19 13ZM22 27V35H26V27Z',
  bolt:'M24 3H41L28 19H40L11 46L20 27H7Z',
  moon:'M34 5A20 20 0 1 0 43 33Q12 39 34 5M37 9L40 16L46 19L40 22L37 29L34 22L28 19L34 16Z',
  wine:'M5 7H43Q42 26 27 29V38H37V42H11V38H21V29Q6 26 5 7M11 11L12 16H36L37 11Z',
  flag:'M8 4H12V7Q21 1 30 8Q36 12 42 7V26Q36 31 30 27Q21 20 12 26V44H8Z'
}
const kits=[['wine','lotus','flag'],['tear','home','lotus'],['butterfly','heal','lock'],['flag','shield','flag'],['bolt','shield','moon'],['bolt','wine','bolt']]
let selected=1,units,towers,cores,dragons,player,shots,effects,score,clock,wave,state,goal,lock,messageUntil,buffs,guard
function make(team,type,lane,p){
  const max=[680,135,1250,1850,lane?700:1180][type]
  const u={team,type,lane,...p,hp:max,max,delay:0,nextSpell:0,flash:0,walk:0,reveal:0,slow:0,stun:0,root:0,armor:0,haste:0,weak:0,cd:[0,0,0]}
  units.push(u)
  return u
}
// Distances are measured along each lane from the blue base.
const lengths=routes.map(path=>path.slice(1).reduce((n,b,i)=>n+dist(path[i],b),0))
const crossings=routes.map((path,lane)=>{
  const ford=mapPointFromArt(fords[lane])
  const index=path.findIndex(p=>dist(p,ford)<.01)
  return path.slice(1,index+1).reduce((s,p,i)=>s+dist(path[i],p),0)
})
function laneDistance(team,lane){
  return team?lengths[lane]-crossings[lane]:crossings[lane]
}
function along(lane,s,offset=0){
  const path=routes[lane]
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],d=dist(a,b)
    if(s<=d){
      const x=(b.x-a.x)/d,y=(b.y-a.y)/d
      return point(a.x+x*s-y*offset,a.y+y*s+x*offset)
    }
    s-=d
  }
  return path.at(-1)
}
function soldier(team,lane,s,i){
  const u=make(team,1,lane,along(lane,s,i*19))
  u.max+=Math.min(250,Math.floor(clock/40)*45)
  u.hp=u.max;u.s=s;u.offset=i*19
}
const pace={firstWave:10,interval:33,soldier:45,hero:105,bot:78}
// Keep each wave synchronized at its ford even when one bank has a longer approach.
function marchSpeed(team,lane){
  const average=lengths[lane]/2
  return pace.soldier*(laneDistance(team,lane)-110)/(average-110)
}
function spawn(){
  for(let team of [0,1])for(let lane of [0,1,2])for(let i=0;i<3;i++){
    const d=110-i*34
    soldier(team,lane,team?lengths[lane]-d:d,i-1)
  }
}
function init(){
  endInspection()
  pointer=null
  impacts=[]
  units=[];towers=[];cores=[];shots=[];effects=[]
  buffs=[[0,0],[0,0]];guard=[0,0]
  clock=0;wave=pace.firstWave;score=[0,0];goal=lock=null;state='ready'
  const ids=[0,1,2,3,4,5]
  if(selected>=3)[ids[selected-3],ids[selected]]=[selected,selected-3]
  for(let team of [0,1]){
    cores.push(make(team,3,1,routes[1].at(team?-1:0)))
    for(let lane of [0,1,2]){
      const outer=laneDistance(team,lane)-(lane===1?370:318)
      const high=dist(cores[team],mapPointFromArt(landings[team][lane]))
      const placements=[outer,(outer+high)/2,high]
      let previous=null
      for(const [tier,d] of placements.entries()){
        const s=team?lengths[lane]-d:d
        const tower=make(team,2,lane,along(lane,s))
        tower.previous=previous
        tower.tier=tier
        tower.s=s
        tower.artOffset=tier===2?-44:tower.y<180?0:-29
        previous=tower
        towers.push(tower)
      }
      const spawnAt=lane===1?559:512
      const pos=team?lengths[lane]-spawnAt:spawnAt
      const u=make(team,0,lane,along(lane,pos))
      u.s=pos;u.id=ids[team*3+lane]
      u.facing=team?4:0
      u.stats={kills:0,deaths:0,assists:0,farm:0,damage:0,dragons:0}
      u.attackers=new Map()
      if(u.id===selected)player=u
    }
  }
  dragons=[make(2,4,0,terrain(454,247)),make(2,4,1,terrain(1103,621))]
  $('#start').hidden=$('#pick').hidden=false
  $('#pause').hidden=$('#board').hidden=true
  $('#guide').hidden=false
  $('#notice').textContent=''
  $('strong').textContent=book[selected][0]
  skills.forEach((b,i)=>{
    const [name,desc,c]=book[selected][i+1]
    b.querySelector('path').setAttribute('d',icons[kits[selected][i]])
    b.querySelector('path').setAttribute('fill-rule','evenodd')
    b.dataset.name=name;b.title=name+' · '+desc+' · '+c+'秒'
    b.setAttribute('aria-label',b.title)
  })
  showPortrait($('#face'),selected)
}
function announce(msg){
  $('#notice').textContent=msg
  messageUntil=clock+2.4
}
function start(){
  gameAudio.enable()
  gameAudio.play('start')
  state='play'
  $('#start').hidden=$('#pick').hidden=true
  $('#pause').hidden=false
  $('#guide').hidden=$('#board').hidden=true
  announce('你在'+ '上中下'[player.lane]+'路 · 按住小地图查看，松开返回')
}
function modal(mode){
  endInspection()
  pointer=null
  $('#board').hidden=true
  const finished=mode==='end'
  if(state==='play')state=finished?'end':'pause'
  keys.clear()
  $('#panel h2').textContent=finished?(cores[1].hp<=0?'胜利 · 金陵归心':'战败 · 水晶失守'):mode==='help'?'对战指南':'对战暂停'
  $('#panel p').textContent=finished?'英雄击败数  '+score.join(' ∶ ')+'    用时 '+formatTime():
    '蓝方从左下出发，依次击破一路的外塔、内塔、高地塔，再摧毁敌方水晶。\n镜头固定视距，跟随英雄。按住小地图拖动查看，松开返回。\nWASD 或点击移动，点击敌人锁定，靠近己方水晶回血。\n友军共享视野，草丛可隐身，同草可见，出手暴露 2 秒。\n点击龙发起挑战，最后一击决定归属。增益持续 45 秒。\n大龙强化兵线，小龙提升英雄伤害。空格暂停，M 键开关音效。\n\n'+book[selected][0]+'  ·  '+describe(selected)
  $('#resume').textContent=finished?'再战一局':state==='ready'?'知道了':'继续对战'
  $('#reset').hidden=state==='ready'
  $('#reset').textContent='返回选将'
  $('#panel').showModal()
}
function resume(){
  $('#panel').close()
  if(state==='end'){init();start()}
  else if(state==='pause')state='play'
}
$('#resume').onclick=resume
$('#panel').oncancel=e=>{e.preventDefault();resume()}
$('#reset').onclick=()=>{$('#panel').close();init()}
$('#guide').onclick=()=>modal('help')
$('#pause').onclick=()=>modal('pause')
$('#start').onclick=start
const specialties=['控制 · 鼓舞','消耗 · 爆发','治疗 · 控制','调度 · 推线','保护 · 控制','强攻 · 续航']
// Use the same portrait sheets and crops as the main story.
const portraits=[
  ['portraits-a',50,100],['portraits-a',0,0],['portraits-a',50,0],
  ['portraits-c',100,0],['baoyu'],['portrait-xuepan-20261022']
]
function showPortrait(el,id){
  const [file,x,y]=portraits[id]
  el.style.backgroundImage='url(assets/'+file+'.png)'
  el.style.backgroundSize=x==null?'cover':'300% 200%'
  el.style.backgroundPosition=x==null?'center top':x+'% '+y+'%'
}
let preview
function previewHero(id){
  preview=id
  const [name,...moves]=book[id]
  $('#identity').textContent=name
  $('#specialty').textContent='上中下'[id%3]+'路　 /　'+specialties[id]
  showPortrait($('#portrait'),id)
  $('#abilities').replaceChildren(...moves.map(([title,detail,seconds],i)=>{
    const row=document.createElement('div')
    row.innerHTML='<svg viewBox="0 0 48 48"><path fill-rule="evenodd" d="'+icons[kits[id][i]]+'"/></svg>'+
      '<div><b>'+title+'</b> <kbd>'+'QER'[i]+'</kbd><small>冷却 '+seconds+' 秒</small><span>'+detail+'</span></div>'
    return row
  }))
  Array.from($('#choices').children).forEach((button,i)=>button.setAttribute('aria-pressed',String(i===id)))
}
$('#pick').onclick=()=>{
  $('#choices').replaceChildren(...book.map(([name],id)=>{
    const b=document.createElement('button')
    b.innerHTML='<span></span>'+name
    showPortrait(b.firstChild,id)
    b.onclick=()=>previewHero(id)
    return b
  }))
  previewHero(selected)
  $('#roster').showModal()
}
$('#confirm').onclick=()=>{
  selected=preview
  $('#roster').close()
  init()
  render()
}
$('#back').onclick=()=>$('#roster').close()
function updateBoard(){
  const teams=[0,1].map(team=>{
    const side=units.filter(u=>u.team===team&&!u.type)
    const down=towers.filter(t=>t.team!==team&&!t.hp).length
    const slain=side.reduce((sum,u)=>sum+u.stats.dragons,0)
    const rows=side.map(u=>{
      const s=u.stats
      return '<tr class="'+(u===player?'me':'')+'"><td>'+book[u.id][0]+(u===player?' · 我':'')+'</td>'+
        [s.kills,s.deaths,s.assists,s.farm,s.damage].map(n=>'<td>'+n+'</td>').join('')+'</tr>'
    })
    return '<h3 class="'+(team?'enemy':'ally')+'"><span>'+(team?'红方':'蓝方')+'</span><span>推塔 '+down+'　击龙 '+slain+'</span></h3>'+
      '<table><thead><tr><th>英雄</th><th>击杀</th><th>死亡</th><th>助攻</th><th>补兵</th><th>英雄伤害</th></tr></thead><tbody>'+rows.join('')+'</tbody></table>'
  }).join('')
  if($('#teams').innerHTML!==teams)$('#teams').innerHTML=teams
}
function showBoard(open){
  $('#board').hidden=!open
  if(open)updateBoard()
}
$('#stats').onclick=()=>showBoard($('#board').hidden)
$('#board').onclick=()=>showBoard(false)
window.onblur=()=>{keys.clear();showBoard(false);if(state==='play')modal('pause')}
window.onkeydown=e=>{
  if(!e.repeat&&e.code==='KeyM'&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
    $('#sound').click()
    return
  }
  if(e.key==='Tab'&&!e.altKey&&!e.ctrlKey&&!$('dialog[open]')){
    e.preventDefault()
    if(!e.repeat)showBoard(true)
    return
  }
  if(e.repeat||$('#roster').open)return
  if(e.code==='Space'){
    e.preventDefault()
    if($('#panel').open)resume()
    else if(state==='ready')start()
    else modal('pause')
    return
  }
  if(state!=='play')return
  const k=e.key.toLowerCase()
  keys.add(k)
  if('qer'.includes(k))cast(player,'qer'.indexOf(k))
}
window.onkeyup=e=>{
  if(e.key==='Tab')showBoard(false)
  keys.delete(e.key.toLowerCase())
}
skills.forEach((b,i)=>b.onclick=()=>cast(player,i))
function vulnerable(u){
  if(u.type===2)return !u.previous?.hp
  return u.type!==3||towers.some(t=>t.team===u.team&&t.tier===2&&!t.hp)
}
const grass=u=>u.type===0?bushes.find(b=>((u.x-b.x)/59)**2+((u.y-b.y)/35)**2<=1):null
const sight=u=>[400,225,291,345][u.type]
function seen(team,u){
  if(team===u.team||u.type>=2)return true
  const hidden=u.reveal<=clock&&grass(u)
  return units.some(a=>a.team===team&&a.hp&&dist(u,a)<=sight(a)&&(!hidden||grass(a)===hidden))
}
const blocked=(x,y)=>gardens.some(([cx,cy,w,h])=>((x-cx)/w)**2+((y-cy)/h)**2<1)
function clearPath(a,b){
  const steps=Math.ceil(dist(a,b)/6)
  for(let i=1;i<=steps;i++){
    const t=i/steps
    if(blocked(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t))return false
  }
  return true
}
// Route mouse movement around garden rocks on a 40-pixel grid.
function pathTo(to){
  if(clearPath(player,to))return [point(to.x,to.y)]
  const grid=p=>Math.round(p.y/40)*80+Math.round(p.x/40)
  const start=grid(player),queue=[start],prev=new Map([[start,null]])
  const xy=n=>point(n%80*40,Math.floor(n/80)*40)
  let best=start
  for(let i=0;i<queue.length;i++){
    const n=queue[i]
    if(dist(xy(n),to)<dist(xy(best),to))best=n
    if(n===grid(to))break
    for(const step of [1,-1,80,-80,81,-81,79,-79]){
      const next=n+step,{x,y}=xy(next)
      if(prev.has(next)||x<160||x>3040||y<120||y>1680||blocked(x,y))continue
      prev.set(next,n);queue.push(next)
    }
  }
  const path=[]
  for(let n=best;n!==start;n=prev.get(n))path.unshift(xy(n))
  if(!blocked(to.x,to.y))path.push(point(to.x,to.y))
  // Skip redundant grid turns, including the last turn back from a rounded cell.
  for(let i=path.length-2;i>=0;i--){
    if(clearPath(i?path[i-1]:player,path[i+1]))path.splice(i,1)
  }
  return path
}
let pointer=null
canvas.oncontextmenu=e=>e.preventDefault()
function mapPoint(e){
  const r=canvas.getBoundingClientRect()
  return point(camera.x+(e.clientX-r.left)*camera.w/r.width,camera.y+(e.clientY-r.top)*camera.h/r.height)
}
function destination({x,y}){
  return point(limit(x,160,3040),limit(y,120,1680))
}
canvas.onpointerdown=e=>{
  if(!e.isPrimary||state!=='play'||!player.hp)return
  const {x,y}=mapPoint(e)
  if(x<0||x>world.w||y<0||y>world.h)return
  canvas.setPointerCapture(e.pointerId)
  pointer={id:e.pointerId,x,y}
  lock=units.find(u=>{
    if(!u.team||!u.hp||!seen(0,u))return false
    if(!u.type)return Math.abs(x-u.x)<35&&y>u.y+30-unitHeight(u)&&y<u.y+35
    if(u.type===3||u.tier===2){
      const h=unitHeight(u)
      const center=u.y+(u.artOffset||0)
      return Math.abs(x-u.x)<h*(u.type===3?.46:.26)&&y>center-h*.59&&y<center+h*.41
    }
    return Math.abs(x-u.x)<[39,22,43,94,80][u.type]&&Math.abs(y-u.y-(u.artOffset||0))<[49,28,66,103,84][u.type]
  })
  if(lock&&!vulnerable(lock)){announce(lock.type===2?'请先击破这一路的前一座塔':'请先击破一路高地塔');lock=null;goal=null;return}
  goal=pathTo(lock||destination(pointer))
}
canvas.onpointermove=e=>{
  if(pointer?.id!==e.pointerId||state!=='play'||!player.hp)return
  const to=destination(mapPoint(e))
  if(dist(pointer,to)<6)return
  Object.assign(pointer,to)
  lock=null
  goal=dist(player,to)<6?null:pathTo(to)
}
canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{
  if(pointer?.id===e.pointerId)pointer=null
}
function move(u,p,speed,dt){
  const d=dist(u,p)
  if(!d)return
  const k=Math.min(1,speed*dt/d)
  u.x+=(p.x-u.x)*k;u.y+=(p.y-u.y)*k
  if(u.type<2)u.walk+=dt
}
function control(dt){
  const p=player
  const dx=Number(keys.has('d'))-Number(keys.has('a')),dy=Number(keys.has('s'))-Number(keys.has('w'))
  if(lock&&(!lock.hp||!seen(0,lock)))goal=lock=null
  if(dx||dy){
    goal=lock=null
    const step=pace.hero*dt/Math.hypot(dx,dy)
    const x=limit(p.x+dx*step,160,3040),y=limit(p.y+dy*step,120,1680)
    if(!blocked(x,p.y))p.x=x
    if(!blocked(p.x,y))p.y=y
    p.walk+=dt
  }else{
    if(lock&&dist(p,lock)<158)return
    if(lock&&(!goal?.length||dist(goal.at(-1),lock)>45))goal=pathTo(lock)
    if(goal?.length){
      let remaining=pace.hero*dt
      while(goal.length&&remaining>0){
        const d=dist(p,goal[0])
        if(d>remaining){move(p,goal[0],pace.hero,remaining/pace.hero);break}
        p.walk+=d/pace.hero
        Object.assign(p,goal.shift())
        remaining-=d
      }
    }
  }
}
function enemies(u,range){
  return units.filter(v=>v.hp&&v.team!==u.team&&dist(u,v)<=range&&vulnerable(v)&&
    (v.type!==4||u.focus===v||(u===player&&lock===v))&&seen(u.team,v))
    .sort((a,b)=>dist(u,a)-dist(u,b))
}
function ring(u,color,radius,label=''){
  effects.push({x:u.x,y:u.y,color,radius,label,time:.65,source:u})
}
function damage(u,n,owner){
  if(!u.hp||state!=='play'||!vulnerable(u))return
  if(owner.team<2&&owner.type<2&&buffs[owner.team][1-owner.type]>clock)n*=owner.type===1?1.85:1.35
  if(u.armor>clock||u.type===3&&guard[u.team]>clock)n*=.45
  if(u.weak>clock)n*=1.35
  const dealt=Math.min(u.hp,Math.round(n))
  if(!u.type&&!owner.type){
    owner.stats.damage+=dealt
    u.attackers.delete(owner)
    u.attackers.set(owner,clock)
  }
  if((u===player||owner===player)&&seen(0,u)){
    impacts.push({x:u.x,y:u.y,n:dealt,t:clock,received:u===player,minion:u.type===1})
  }
  u.hp-=dealt;u.flash=.1
  if(u===player)gameAudio.play('hit')
  if(u.type===4){u.last=clock;u.aggro=owner}
  if(u.hp)return
  ring(u,colors[u.team],72)
  if(!u.type){
    if(u===player||owner===player)gameAudio.play(u===player?'death':'kill')
    u.stats.deaths++
    const recent=[...u.attackers].reverse().filter(([,at])=>clock-at<=8)
    const killer=recent[0]?.[0]
    if(killer){
      killer.stats.kills++
      score[killer.team]++
      for(const [hero] of recent.slice(1))hero.stats.assists++
    }
    u.attackers.clear()
    u.revive=8
    if(u===player)pointer=goal=lock=null
    announce(book[u.id][0]+' 被击败')
  }
  if(u.type===1&&!owner.type)owner.stats.farm++
  if(u.type===2){
    const breach=u.tier===2&&!cores[u.team].breached
    if(breach){
      cores[u.team].breached=true
      ring(cores[u.team],colors[u.team],195,'')
    }
    announce((u.team?'敌方':'我方')+'上中下'[u.lane]+'路'+['外塔已破','内塔已破','高地塔已破'][u.tier]+(breach?' · 水晶护盾解除':''))
  }
  if(u.type===2)gameAudio.play('tower')
  if(u.type===3){
    gameAudio.play(u.team?'win':'lose')
    modal('end')
  }
  if(u.type===4){
    gameAudio.play('dragon')
    owner.stats.dragons++
    buffs[owner.team][u.lane]=clock+45
    u.revive=u.lane?65:90
    announce((owner.team?'红方':'蓝方')+'击败'+(u.lane?'小龙 · 英雄伤害提升':'大龙 · 兵线强化'))
  }
}
// Clockwise octants in canvas coordinates, starting at east.
function face(u,dx,dy){
  if(Math.hypot(dx,dy)<.01)return
  u.facing=(Math.round(Math.atan2(dy,dx)*4/Math.PI)+8)%8
}
function fire(u,target,n,color=colors[u.team]){
  if(u===player)gameAudio.play('shot')
  if(!u.type&&u.movedAt!==clock)face(u,target.x-u.x,target.y-u.y)
  u.reveal=clock+2
  const d=dist(u,target)||1
  u.strike={t:clock,x:(target.x-u.x)/d,y:(target.y-u.y)/d}
  shots.push({x:u.x,y:u.y,target,n,color,owner:u})
}
function cast(u,i){
  if(state!=='play'||!u.hp||u.cd[i]>0||u.stun>clock)return
  const [name,,cooldown]=book[u.id][i+1]
  const targets=enemies(u,203)
  const focus=(u===player&&targets.includes(lock)&&lock)||targets.find(v=>!v.type)||targets[0]
  const friends=units.filter(v=>v.team===u.team&&v.hp&&v.type<2&&dist(u,v)<=203)
  const heal=(v,n)=>v.hp=Math.min(v.max,v.hp+n)
  const hit=(v,n)=>damage(v,v.type===2||v.type===3?n*.48:n,u)
  if(i!==1&&!targets.length&&!(u.id===3&&i===2)&&!(u.id===0&&i===2)){
    if(u===player)announce('范围内没有可见敌人')
    return
  }
  u.cd[i]=cooldown;u.reveal=clock+2;u.castAt=clock
  if(u===player)gameAudio.play('qer'[i])
  if(focus&&i!==1)face(u,focus.x-u.x,focus.y-u.y)
  switch(u.id*3+i){
    case 0: hit(focus,102);focus.stun=clock+.85;break
    case 1: heal(u,180);u.armor=clock+3;break
    case 2: friends.forEach(v=>v.haste=clock+6);break
    case 3: targets.forEach(v=>{hit(v,105);v.slow=clock+2.5});break
    case 4:
      if(u===player)goal=lock=null
      u.s=u.team?lengths[u.lane]-70:70
      Object.assign(u,along(u.lane,u.s));heal(u,300);guard[u.team]=clock+7
      break
    case 5: targets.forEach(v=>hit(v,v.hp<v.max*.4?330:195));break
    case 6: [focus,...targets.filter(v=>v!==focus)].slice(0,2).forEach(v=>fire(u,v,120,'#fff192'));break
    case 7: friends.forEach(v=>{heal(v,172);v.stun=v.slow=v.root=0});break
    case 8: targets.forEach(v=>{hit(v,150);v.root=clock+2.5});break
    case 9: hit(focus,94);focus.weak=clock+4;break
    case 10:u.armor=clock+4;u.speed=clock+4;break
    case 11:{
      let s=0
      for(let k=20;k<lengths[u.lane];k+=20)if(dist(u,along(u.lane,k))<dist(u,along(u.lane,s)))s=k
      for(let j=-1;j<=1;j++)soldier(u.team,u.lane,s,j)
      break
    }
    case 12:targets.forEach(v=>hit(v,122));break
    case 13:friends.forEach(v=>v.armor=clock+4);break
    case 14:targets.forEach(v=>{hit(v,115);v.stun=clock+1.8});break
    case 15:hit(focus,176);break
    case 16:heal(u,155);u.haste=clock+4;break
    case 17:targets.forEach(v=>{hit(v,190);v.stun=clock+1.1});break
  }
  ring(u,['#89dfff','#80ffcb','#ffacdc'][i],203,name)
}
function advance(u,dt){
  const approaching=u.team?u.s>crossings[u.lane]:u.s<crossings[u.lane]
  const speed=u.type?(approaching?marchSpeed(u.team,u.lane):pace.soldier):pace.bot
  const next=along(u.lane,u.s,u.offset)
  if(dist(u,next)>4){move(u,next,speed,dt);return}
  u.s=limit(u.s+(u.team?-1:1)*speed*dt,0,lengths[u.lane])
  Object.assign(u,along(u.lane,u.s,u.offset));u.walk+=dt
}
function tick(dt){
  clock+=dt
  impacts=impacts.filter(hit=>clock-hit.t<.7)
  if(clock+1e-8>=wave){
    gameAudio.play('wave')
    spawn()
    wave+=pace.interval
  }
  if(clock>messageUntil&&$('#notice').textContent)$('#notice').textContent=''
  for(const u of units){
    if(state!=='play')break
    if(!u.hp){
      if((!u.type||u.type===4)&&(u.revive-=dt)<=0){
        u.hp=u.max;u.aggro=u.focus=null
        if(!u.type){
          u.s=u.team?lengths[u.lane]-82:82
          Object.assign(u,along(u.lane,u.s))
        }
      }
      continue
    }
    u.delay-=dt;u.flash-=dt
    if(u.type===4){
      if(u.last+5<clock){u.hp=Math.min(u.max,u.hp+110*dt);u.aggro=null}
      if(u.aggro?.hp&&dist(u,u.aggro)<255&&u.delay<=0){
        fire(u,u.aggro,u.lane?46:54);u.delay=1.1
      }
      continue
    }
    if(!u.type){
      u.cd=u.cd.map(c=>Math.max(0,c-dt))
      if(dist(u,cores[u.team])<145)u.hp=Math.min(u.max,u.hp+88*dt)
    }
    if(u.type<2&&u.stun>clock)continue
    const step=u.root>clock?0:dt*(u.slow>clock?.45:1)*(u.speed>clock?1.6:1)
    if(u===player){
      const {x,y}=u
      control(step)
      if(dist(u,{x,y})>.01){
        face(u,u.x-x,u.y-y)
        u.movedAt=clock
      }
    }
    // Side heroes periodically leave their own lane to contest a nearby pit.
    if(!u.type&&u!==player&&u.lane!==1){
      const dragon=dragons[u.lane/2]
      const phase=(clock+u.team*8+45)%68
      if(!dragon.hp||u.hp<145||phase>48)u.focus=null
      else if(phase>24&&phase<34&&dist(u,dragon)<730&&u.hp>420)u.focus=dragon
    }
    const near=enemies(u,u===player?167:[142,49,191,158][u.type])
    let target=near[0]
    if(u===player&&!lock&&grass(u)&&u.reveal<=clock&&!seen(1,u))target=null
    if(u===player&&near.includes(lock))target=lock
    if(u.type>=2)target=near.find(t=>t.type===1)||target
    if(target){
      if(!u.type&&u!==player&&u.nextSpell<=clock){
        const choice=u.hp<u.max*.62&&!u.cd[1]?1:!u.cd[0]?0:!u.cd[2]?2:-1
        if(choice>=0){cast(u,choice);u.nextSpell=clock+1.3;continue}
      }
      if(u.delay<=0){
        fire(u,target,u===player?64:[40,15,91,71][u.type])
        u.delay=[.78,1,.84,1][u.type]*(u.haste>clock?.57:1)
      }
    }else if(u!==player&&u.type<2){
      const beforeX=u.x,beforeY=u.y
      if(u.focus)move(u,u.focus,pace.bot,step)
      else if(!u.type){
        const fromBase=u.team?lengths[u.lane]-u.s:u.s
        const ownTower=towers.find(t=>t.team===u.team&&t.lane===u.lane&&t.tier===0)
        const openingFront=110+(clock-pace.firstWave)*marchSpeed(u.team,u.lane)
        if(clock<pace.firstWave+lengths[u.lane]/(2*pace.soldier)&&fromBase>openingFront-65&&
           fromBase>=Math.abs(ownTower.s-(u.team?lengths[u.lane]:0))-65)continue
        // Wait outside tower range until an allied wave arrives.
        const tower=towers.find(t=>t.hp&&t.team!==u.team&&dist(t,u)<207)
        if(!tower||units.some(v=>v.hp&&v.team===u.team&&v.type===1&&dist(tower,v)<191))advance(u,step)
      }else advance(u,step)
      if(!u.type&&Math.hypot(u.x-beforeX,u.y-beforeY)>.01){
        face(u,u.x-beforeX,u.y-beforeY)
        u.movedAt=clock
      }
    }
  }
  shots=shots.filter(s=>{
    if(!s.target.hp)return false
    move(s,s.target,620,dt)
    if(dist(s,s.target)>4)return true
    damage(s.target,s.n,s.owner);return false
  })
  effects=effects.filter(e=>(e.time-=dt)>0)
  units=units.filter(u=>u.type!==1||u.hp)
}
const crops=[
  [[10,0,425,430],[520,50,350,365],[970,0,280,430],[1360,0,385,430]],
  [[8,432,445,452],[485,490,350,375],[980,438,270,440],[1360,440,385,440]]
]
function ellipse(x,y,w,h,color,fill=false){
  ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2)
  ctx.fillStyle=ctx.strokeStyle=color
  if(fill)ctx.fill()
  else ctx.stroke()


}
function label(text,x,y,color='white',size=17){
  const textScale=limit(camera.h/960,1,1.45)
  ctx.font='bold '+Math.round(size*textScale)+'px Microsoft YaHei';ctx.textAlign='center';ctx.lineWidth=3*textScale;ctx.lineJoin='round'
  ctx.strokeStyle='#32261d';ctx.fillStyle=color
  ctx.strokeText(text,x,y);ctx.fillText(text,x,y)
}
// Source columns follow the portrait roster. Anchor each pose at the soles
// so a turn changes neither the apparent height nor the position on the path.
const poses=[
  [castSheet,805,[23,221,418,618,820,1035,1254],[438,429,427,416,427,438]],
  [diagonal,506,[0,251,495,740,1003,1256,1536],[23,10,13,7,12,26]],
  [castSheet,412,[15,223,420,613,826,1028,1254],[32,15,17,0,19,29]],
  [castSheet,1234,[15,220,419,614,824,1024,1254],[837,819,820,808,821,834]],
  [diagonal,1018,[0,244,496,741,999,1250,1536],[527,520,521,516,520,538]]
]
const poseForDirection=[0,1,2,1,0,4,3,4]
function drawHero(c,id,direction,h){
  const [source,base,cols,tops]=poses[poseForDirection[direction]]
  const x=cols[id],y=tops[id],width=cols[id+1]-x,height=base-y
  const w=h*width/height
  c.save()
  if(direction>=3&&direction<=5)c.scale(-1,1)
  c.drawImage(source,x,y,width,height,-w/2,30-h,w,h)
  c.restore()
}
function drawUnit(u){
  const {x,y,type,team}=u
  const dragon=type===4
  const h=unitHeight(u)
  const bob=type===1?Math.sin(u.walk*16)*3:dragon?Math.sin(sceneTime*3)*3:0
  ctx.save()
  ctx.translate(x,y+(u.artOffset||0))
  ctx.save()
  ctx.translate(h*.18,h*.37)
  ctx.rotate(.31)
  ctx.scale(1,.36)
  const shade=ctx.createRadialGradient(0,0,0,0,0,h*.66)
  shade.addColorStop(0,'#100e23ba')
  shade.addColorStop(1,'#100e2300')
  ctx.fillStyle=shade
  ctx.fillRect(-h,-h,h*2,h*2)
  ctx.restore()
  ellipse(0,h*.32,h*.42,h*.11,type<2?'#07102366':'#07102338',true)
  ctx.lineWidth=3
  if(u===player||u===lock)ellipse(0,28,h*.55,17,u===player?'#f7e6ae':'#ff8c78')
  if(u===player){
    ctx.save()
    ctx.translate(0,28)
    ctx.scale(1,.55)
    ctx.rotate(u.facing*Math.PI/4)
    ctx.fillStyle='#fff1b9'
    ctx.beginPath();ctx.moveTo(58,0);ctx.lineTo(41,-10);ctx.lineTo(41,10);ctx.fill()
    ctx.restore()
  }
  if(type===3&&!vulnerable(u))paintWard(u,h)
  if(u.armor>clock||type===3&&guard[team]>clock)ellipse(0,0,h*.65,h*.65,'#ffdd89')
  if(u.flash>0)ctx.filter='brightness(1.6)'
  if(type===3){
    const size=terraces.naturalHeight
    ctx.drawImage(art.get(terraces),team*size,0,size,size,-h/2,-h*.59,h,h)
  }else if(u.tier===2){
    const w=strongholds.naturalWidth/2
    ctx.drawImage(art.get(strongholds),team*w,618,w,636,-h/2,-h*.59,h,h)
  }
  else if(dragon)ctx.drawImage(art.get(wild),u.lane*724,0,724,724,-h/2,-h*.53+bob,h,h)
  else if(!type)paintHero(u,h)
  else{
    const crop=crops[team][type],w=h*crop[2]/crop[3]
    ctx.drawImage(art.get(sprites),...crop,-w/2,-h*.6+bob,w,h)
  }
  ctx.filter='none'
  if(type===3||type===2)paintAura(u,h)
  ctx.restore()
}
function drawBadge(u,reserved){
  const {x,y,type,team}=u,dragon=type===4,h=unitHeight(u)
  const bar=u.tier===2?94:[76,32,77,162,98][type]
  let by=type===0?20-h:-h*.6-10+(u.artOffset||0)
  let shift=0
  if(u.tier===2){
    if(u.lane===2){by=team?-36:53;shift=team?111:-54}
    if(u.lane===0){by=-41;shift=-108}
    const localX=x-camera.x
    if(localX<0||localX>camera.w)return
    if(localX+shift<70)shift=110
    if(localX+shift>camera.w-55)shift=-110
    if(y+by-camera.y>camera.h-12)by=-41
    reserved.push({x:x+shift,y:y+by,w:118})
  }
  if(type===3){
    if(!team)by=124
    reserved.push({x,y:y+by,w:168})
  }
  if(!type||dragon){
    const scale=limit(camera.h/960,1,1.45)
    const w=(dragon?118:grass(u)?138:90)*scale
    const underClock=!dragon&&y+by-camera.y<100&&Math.abs((x-camera.x)/camera.w-clockPosition)<.1
    if(underClock)by=h*.48+32
    const overlap=()=>reserved.some(other=>Math.abs(x-other.x)<(w+other.w)/2&&Math.abs(y+by-other.y)<34*scale)
    for(let i=0;i<4&&overlap();i++)by+=(underClock?1:-1)*34*scale
    reserved.push({x,y:y+by,w})
  }
  ctx.save()
  ctx.translate(x+shift,y)
  ctx.fillStyle='#31261d';ctx.fillRect(-bar/2-2,by-2,bar+4,type===1?7:10)
  ctx.fillStyle=u===player?'#afdf91':colors[team]
  const scouted=state==='ready'||!team||units.some(a=>!a.team&&a.hp&&dist(a,u)<=sight(a))
  if(scouted)ctx.fillRect(-bar/2,by,bar*u.hp/u.max,type===1?3:6)
  else label('?',0,by+7,'#e8d8be',14)
  if(type===3)label(vulnerable(u)?'水晶 · 可攻击':'水晶 · 护盾',0,by-8,vulnerable(u)?'#ffcc89':'#ffe7ad',16)
  if(u.tier===2)label('上中下'[u.lane]+'路高地塔',0,by-8,'#ffe7ad',14)
  if(type===2&&!vulnerable(u))paintLock(-bar/2-13,by+2)
  if(!type||dragon){
    const stealth=u===player&&grass(u)?u.reveal>clock?' · 暴露':seen(1,u)?' · 被发现':' · 隐蔽':''
    const text=dragon?(u.lane?'小龙 · 赤焰':'大龙 · 紫霄'):(u===player?'▼ ':'')+book[u.id][0]+stealth
    label(text,0,by+y<28?h*.49+13:by-6,u===player?'#dbffbf':dragon?'#ffe3a6':'white')
    if(u.stun>clock||u.root>clock||u.slow>clock)label(u.stun>clock?'眩晕':u.root>clock?'定身':'减速',0,43,'#ffe89e',14)
  }
  ctx.restore()
}
function formatTime(){
  return [Math.floor(clock/60),Math.floor(clock%60)].map(n=>String(n).padStart(2,'0')).join(':')
}
const fog=document.createElement('canvas'),mask=fog.getContext('2d')
fog.width=800;fog.height=450
function drawFog(){
  mask.globalCompositeOperation='source-over'
  mask.fillStyle='#201d19';mask.fillRect(0,0,800,450)
  mask.globalCompositeOperation='destination-out'
  for(const u of units)if(!u.team&&u.hp){
    const r=sight(u)/4,x=u.x/4,y=u.y/4
    const grad=mask.createRadialGradient(x,y,r*.8,x,y,r*1.12)
    grad.addColorStop(0,'black');grad.addColorStop(1,'transparent')
    mask.fillStyle=grad;mask.fillRect(x-r*1.2,y-r*1.2,r*2.4,r*2.4)
  }
  ctx.globalAlpha=.49;ctx.drawImage(fog,0,0,world.w,world.h);ctx.globalAlpha=1
}
const mini=$('#mini'),radar=mini.getContext('2d')
// Looking around must never replace a movement order or an attack target.
function inspectPoint(e){
  const r=mini.getBoundingClientRect()
  const x=limit((e.clientX-r.left-mini.clientLeft)/mini.clientWidth,0,1)
  const y=limit((e.clientY-r.top-mini.clientTop)/mini.clientHeight,0,1)
  inspection={id:e.pointerId,x:x*world.w,y:y*world.h}
}
function endInspection(e){
  if(!inspection||e&&e.pointerId!==inspection.id)return
  const id=inspection.id
  inspection=null
  if(mini.hasPointerCapture(id))mini.releasePointerCapture(id)
}
mini.onpointerdown=e=>{
  if(state!=='play'||e.button!==0||inspection)return
  e.preventDefault()
  mini.setPointerCapture(e.pointerId)
  inspectPoint(e)
}
mini.onpointermove=e=>{
  if(inspection?.id===e.pointerId)inspectPoint(e)
}
mini.onpointerup=mini.onpointercancel=mini.onlostpointercapture=endInspection
function drawMini(){
  const scale=mini.width/world.w
  radar.drawImage(map,0,0,mini.width,mini.height)
  radar.fillStyle='#211f19a6'
  radar.fillRect(0,0,mini.width,mini.height)
  radar.save()
  radar.scale(scale,scale)
  radar.strokeStyle='#e8e2bd80'
  radar.lineWidth=40
  for(const lane of routes){
    radar.beginPath()
    lane.forEach(p=>radar.lineTo(p.x,p.y))
    radar.stroke()
  }
  radar.restore()
  if(state!=='ready'){
    radar.globalAlpha=.46
    radar.drawImage(fog,0,0,mini.width,mini.height)
    radar.globalAlpha=1
  }
  radar.lineWidth=3
  radar.strokeStyle=inspection?'#ffdf95':'#ffffffcc'
  radar.strokeRect(camera.x*scale,camera.y*scale,camera.w*scale,camera.h*scale)
  function marker(u){
    const x=u.x*scale,y=u.y*scale
    const size=u.tier===2?10:[10,3,7,14,9][u.type]
    radar.fillStyle=u===player?'#61ffad':u.type===4?(u.lane?'#ffba4e':'#d59eff'):colors[u.team]
    radar.strokeStyle=u===player?'white':u.tier===2?'#ffe19c':'#06111e'
    radar.lineWidth=u===player?4:2
    radar.beginPath()
    if(u.tier===2){
      radar.moveTo(x,y-size-3);radar.lineTo(x+size,y-1);radar.lineTo(x+size,y+size)
      radar.lineTo(x-size,y+size);radar.lineTo(x-size,y-1);radar.closePath()
    }
    else if(u.type===2)radar.rect(x-size,y-size,2*size,2*size)
    else if(u.type>2){
      radar.moveTo(x,y-size);radar.lineTo(x+size,y);radar.lineTo(x,y+size);radar.lineTo(x-size,y);radar.closePath()
    }else radar.arc(x,y,size,0,Math.PI*2)
    radar.fill();radar.stroke()
  }
  for(const u of units)if(u.hp&&u.type&&seen(0,u))marker(u)
  for(const u of units)if(!u.type&&u.hp&&u!==player&&seen(0,u))marker(u)
  if(player.hp)marker(player)
  if(goal?.length){
    const p=goal.at(-1)
    radar.strokeStyle='#ffffbd';radar.lineWidth=3
    radar.beginPath();radar.arc(p.x*scale,p.y*scale,11,0,Math.PI*2);radar.stroke()
  }
}
const quality=$('#quality')
let resolution=localStorage.getItem('garden-resolution')
if(!['1440','2160'].includes(resolution))resolution='auto'
quality.querySelector('input[value="'+resolution+'"]').checked=true
quality.onchange=e=>{
  resolution=e.target.value
  localStorage.setItem('garden-resolution',resolution)
  resizeArena()
  render()
}
function resizeArena(){
  const aspect=canvas.clientWidth/canvas.clientHeight
  camera.w=Math.round(Math.min(viewHeight*limit(aspect,.72,2),world.h*aspect,world.w))
  camera.h=Math.round(camera.w/aspect)
  // The drawing buffer changes independently of the camera and pointer coordinates.
  const height=resolution==='auto' ? canvas.clientHeight*devicePixelRatio :
    Math.min(Number(resolution),Number(resolution)*16/9/aspect)
  const w=Math.round(height*aspect),h=Math.round(height)
  if(canvas.width!==w)canvas.width=w
  if(canvas.height!==h)canvas.height=h
  $('#pixels').textContent=w+' × '+h
  ctx.imageSmoothingQuality='high'
  previousState=null
}
// Trackpad pinch can arrive as a Ctrl-wheel event over the playfield.
for(const event of ['wheel','gesturestart','gesturechange']){
  $('main').addEventListener(event,e=>{
    if(event!=='wheel'||e.ctrlKey||e.metaKey)e.preventDefault()
  },{passive:false})
}
function render(){
  if(!last && art.size<4)return
  const sx=canvas.width/camera.w,sy=canvas.height/camera.h
  const focus=inspection||player
  camera.x=limit(Math.round((focus.x-camera.w/2)*sx)/sx,0,world.w-camera.w)
  camera.y=limit(Math.round((focus.y-camera.h/2)*sy)/sy,0,world.h-camera.h)
  if(!inspection)mini.classList.toggle('compact',player.x<540&&player.y<350)
  const nearRed=camera.x+camera.w>world.w-400&&camera.y<180
  clockPosition=canvas.clientWidth<900 ? .5 : nearRed ? .32 : .68
  stats.style.left=clockPosition*100+'%'
  ctx.save()
  ctx.scale(sx,sy)
  ctx.translate(-camera.x,-camera.y)
  paintGarden()
  if(state!=='ready')drawFog()
  if(player.hp){
    ctx.lineWidth=2
    if(goal?.length&&!lock)ellipse(goal.at(-1).x,goal.at(-1).y,14,8,'#95ffde')
    for(const t of towers)if(t.team&&t.hp&&dist(t,player)<280){
      ellipse(t.x,t.y,191,191,'#ff453027',true)
      ellipse(t.x,t.y,191,191,'#ff8278ac')
    }
  }
  const visible=[]
  for(const u of units.slice().sort((a,b)=>a.y-b.y)){
    if(!onScreen(u.x,u.y,185))continue
    if(u.hp&&(state==='ready'||seen(0,u))){
      visible.push(u)
      drawUnit(u)
    }
    if(!u.hp&&u.type===4)label((u.lane?'小龙 ':'大龙 ')+Math.ceil(u.revive)+'s',u.x,u.y)
  }
  for(const u of visible)if(!u.type&&grass(u))paintGrass(grass(u),true)
  paintCombat()
  paintPetals()
  const reserved=[]
  for(const u of visible)if(u.type&&u.type!==4)drawBadge(u,reserved)
  if(visible.includes(player))drawBadge(player,reserved)
  for(const u of visible)if(u!==player&&(!u.type||u.type===4))drawBadge(u,reserved)
  paintNumbers(reserved)
  ctx.restore()
  drawMini()
  if(!player.hp)$('#notice').textContent='复活倒计时 '+Math.ceil(player.revive)+' 秒'
  $('time').textContent=formatTime()
  $('#wave').textContent=(wave===pace.firstWave?'首波出兵 ':'下波出兵 ')+Math.ceil(wave-clock)+'s'
  $('#blue').textContent=score[0];$('#red').textContent=score[1]
  if(!$('#board').hidden)updateBoard()
  $('#buff').textContent=buffs.flatMap((row,t)=>row.map((v,i)=>v>clock?(t?'红':'蓝')+'方 · '+(i?'小龙 ':'大龙 ')+Math.ceil(v-clock)+'s':'')).filter(Boolean).join('\n')
  skills.forEach((b,i)=>b.querySelector('i').textContent=player.cd[i]?Math.ceil(player.cd[i]):'')
}
let last=0,previousState
function frame(now){
  const dt=Math.min(.05,(now-last)/1000)
  last=now
  if(state==='play')tick(dt)
  if(state==='play'||state==='ready')sceneTime+=dt
  if(state==='play'||state==='ready'||state!==previousState)render()
  previousState=state
  requestAnimationFrame(frame)
}
init()
resizeArena()
window.addEventListener('resize',resizeArena)
async function boot(){
  await Promise.all([map,sprites,wild,strongholds,terraces,castSheet,diagonal].map(image=>image.decode()))
  prepareTerrain().catch(error=>console.warn('高清地图加载失败，使用基础地图',error))
  const assets=[terraces,strongholds,sprites,wild]
  await Promise.all(assets.map(cacheSprite))
  render()
  requestAnimationFrame(frame)
}
boot()
