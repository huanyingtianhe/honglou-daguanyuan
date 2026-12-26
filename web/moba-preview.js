import * as T from './moba-three.js'

const stage=document.querySelector('#stage'),canvas=document.querySelector('#figure')
const context=canvas.getContext('webgl2',{alpha:true,antialias:true})
const tau=2*Math.PI
// Use the same eight costume views and foot anchors as the battle renderer.
// Fit the surface to the alpha silhouette, with depth from its profile view.
function sample(id,direction){
  const c=document.createElement('canvas')
  c.width=320;c.height=512
  const brush=c.getContext('2d')
  brush.imageSmoothingQuality="high"
  brush.translate(160,477)
  drawHero(brush,id,direction,500)
  const pixels=brush.getImageData(0,0,c.width,c.height).data
  const bounds=[]
  for(let y=0;y<c.height;y++){
    let left=320,right=0
    for(let x=0;x<c.width;x++)if(pixels[(y*320+x)*4+3]>70){
      left=Math.min(left,x);right=x
    }
    bounds.push(right>left?[(right+left)*.5,(right-left)*.5]:[160,0])
  }
  return {c,bounds}
}
function costume(id,direction,side){
  const {c,bounds}=sample(id,direction)
  const texture=new T.CanvasTexture(c)
  texture.colorSpace=T.SRGBColorSpace
  texture.minFilter=T.LinearFilter
  texture.generateMipmaps=false
  const g=new T.PlaneGeometry(320,512,100,128)
  const positions=g.attributes.position
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i)+160,y=Math.min(511,256-positions.getY(i))
    const [cx,r]=bounds[y]
    const depth=Math.min(r,side[y][1]*.72)
    const z=depth*Math.sqrt(Math.max(0,1-((x-cx)/Math.max(1,r))**2))
    positions.setZ(i,z)
  }
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.055,side:T.DoubleSide}))
  mesh.position.y=251
  return mesh
}
function startViewer(){
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-300,300,551,-51,.1,2400)
  camera.position.z=1100
  const stand=new T.Group()
  stand.rotation.x=.186
  stand.position.y=1
  scene.add(stand)
  const metal=new T.MeshStandardMaterial({color:0xd1a15d,metalness:.25,roughness:.48})
  const stone=new T.MeshStandardMaterial({color:0x57746b,roughness:.6})
  for(const [radius,h,y,mat] of [[140,4,-13,metal],[137,9,-7,stone],[139,3,-2,metal],[136,2,0,stone]]){
    const disk=new T.Mesh(new T.CylinderGeometry(radius,radius,h,96),mat)
    disk.position.y=y;stand.add(disk)
  }
  for(const r of [111,115,131]){
    const rim=new T.Mesh(new T.TorusGeometry(r,1,6,96),metal)
    rim.rotation.x=Math.PI/2;rim.position.y=1
    stand.add(rim)
  }
  const shadow=new T.Mesh(new T.CircleGeometry(1,64),new T.MeshBasicMaterial({color:0x241910,transparent:true,opacity:.28}))
  shadow.rotation.x=-Math.PI/2;shadow.scale.set(74,45,1);shadow.position.y=2;stand.add(shadow)
  scene.add(new T.HemisphereLight(0xfffcef,0xdcc5b2,1.6))
  const sun=new T.DirectionalLight(0xfff5d8,2.2)
  sun.position.set(-1,2,3);scene.add(sun)
  const petals=[]
  const shape=new T.SphereGeometry(1,10,6)
  const blush=new T.MeshStandardMaterial({color:0xffb5ad})
  for(let i=0;i<21;i++){
    const petal=new T.Mesh(shape,blush)
    petal.scale.set(7,3,1.6)
    petals.push(petal);scene.add(petal)
  }
  const models=new Map()
  let current,drag,angle=0,id,side,frame,last=0
  function paint(now=performance.now()){
    if(!canvas.clientWidth||!document.querySelector('#roster').open)return
    const w=canvas.clientWidth,h=canvas.clientHeight
    const density=Math.min(2.5,Math.max(1.5,devicePixelRatio))
    if(canvas.width!==Math.round(w*density)||canvas.height!==Math.round(h*density)){
      renderer.setSize(Math.round(w*density),Math.round(h*density),false)
      camera.right=301*w/h;camera.left=-camera.right
      camera.updateProjectionMatrix()
    }
    const sector=Math.round(angle*8/tau),direction=(2-sector%8+8)%8
    if(!models.has(direction))models.set(direction,costume(id,direction,side))
    const next=models.get(direction)
    if(next!==current){
      if(current)scene.remove(current)
      current=next;scene.add(current)
    }
    current.rotation.y=(angle-sector*tau/8)*.6
    shadow.rotation.z=-angle
    const time=reducedMotion.matches?0:now/1000
    petals.forEach((petal,i)=>{
      const a=i*2.4+time*.35+angle
      const y=1-(i*.617+time*(.082+.012*(i%4)))%1
      petal.position.set(Math.cos(a)*(150+53*Math.sin(i*3)),y*505,Math.sin(a)*135)
      petal.rotation.set(a,time*1.5+i,a*2)
      petal.scale.x=7*Math.sin(y*Math.PI)
    })
    renderer.render(scene,camera)
  }
  function animate(now){
    if(!stage.closest('dialog').open||reducedMotion.matches)return
    if(now-last>42){last=now;paint(now)}
    frame=requestAnimationFrame(animate)
  }
  function select(){
    cancelAnimationFrame(frame)
    const hero=Number(stage.dataset.hero)
    if(id!==hero){
      id=hero
      for(const mesh of models.values()){
        mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose()
      }
      models.clear()
      side=sample(id,0).bounds
    }
    angle=0;paint()
    stage.classList.add('modeled')
    frame=requestAnimationFrame(animate)
  }
  canvas.onpointerdown=e=>{
    if(!e.isPrimary)return
    canvas.setPointerCapture(e.pointerId)
    drag={x:e.clientX,angle}
  }
  canvas.onpointermove=e=>{
    if(!drag||!canvas.hasPointerCapture(e.pointerId))return
    angle=drag.angle+(e.clientX-drag.x)*tau/canvas.clientWidth
    paint()
  }
  canvas.onlostpointercapture=()=>{drag=null;angle=Math.round(angle*8/tau)*tau/8;paint()}
  canvas.ondblclick=()=>{angle=0;paint()}
  canvas.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return
    e.preventDefault()
    angle=e.key==='Home'?0:angle+(e.key==='ArrowRight'?1:-1)*tau/8
    paint()
  }
  canvas.addEventListener('webglcontextlost',()=>{cancelAnimationFrame(frame);stage.classList.remove('modeled')})
  canvas.addEventListener('webglcontextrestored',select)
  new ResizeObserver(()=>paint()).observe(canvas)
  new MutationObserver(select).observe(stage,{attributes:true,attributeFilter:['data-hero']})
  select()
}
if(context)Promise.all([castSheet.decode(),diagonal.decode()]).then(startViewer).catch(console.warn)
