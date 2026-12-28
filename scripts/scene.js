import * as T from 'three'
import mark from './mark.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import earthFile from '../assets/earth.jpg'
import cloudFile from '../assets/cloud.jpg'
import typeface from '@fontsource-variable/onest/files/onest-latin-wght-normal.woff2'
import trip from 'reel:trip'
const {flights,cities,tempo,finish,duration,intro,flightsTotal,cityCount,featured,miles,totalMiles}=trip
const W=1080,H=1920,pi=Math.PI,tau=2*pi,rad=pi/180
const renderWidth=+new URLSearchParams(location.search).get('render'),scale=(renderWidth||1080)/W
const screen=document.querySelector('canvas'),ctx=screen.getContext('2d',{alpha:false})
screen.width=W*scale;screen.height=H*scale;ctx.scale(scale,scale)
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
renderer.setSize(screen.width,screen.height)
const scene=new T.Scene(),cam=new T.OrthographicCamera(-540,540,960,-960,1,13000)
cam.position.z=6500
const V=(...args)=>new T.Vector3(...args),up=V(0,1,0),front=V(0,0,1)
const mix=(a,b,t)=>a+(b-a)*t,clamp=x=>Math.min(1,Math.max(x,0)),smooth=x=>(x=clamp(x),x*x*(3-2*x))
let seed=7611
function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
const geo=(lat,lon)=>V(Math.sin(lon*rad)*Math.cos(lat*rad),Math.sin(lat*rad),Math.cos(lon*rad)*Math.cos(lat*rad))
const loc=Object.fromEntries(Object.entries(cities).map(([k,[,lat,lon]])=>[k,geo(lat,lon)]))
const group=(parent,x=0,y=0,z=0)=>{let g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
function mesh(p,g,c,x=0,y=0,z=0){
 let m=new T.Mesh(g,c.isMaterial?c:new T.MeshStandardMaterial({color:c,roughness:.54}));p.add(m);m.position.set(x,y,z);return m
}
const sphere=new T.SphereGeometry(1,32,20),blob=(p,c,x,y,z,a,b=a,d=a)=>{let m=mesh(p,sphere,c,x,y,z);m.scale.set(a,b,d);return m}
const box=(p,c,x,y,z,w,h,d,r=.02)=>mesh(p,new RoundedBoxGeometry(w,h,d,2,r),c,x,y,z)
const ring=(p,c,r,w)=>mesh(p,new T.TorusGeometry(r,w,10,64),c)
const flat=c=>new T.MeshBasicMaterial({color:c})
scene.add(new T.HemisphereLight(0xfff9ff,0x9fbeed,1.37))
for(let [x,y,z,c,p] of [[-5,8,4,0xffeed1,1.85],[4,3,-4,0xd2faff,2.4],[1,0,6,0xe2f9ff,.43]]){
 let l=new T.DirectionalLight(c,p);l.position.set(x,y,z);scene.add(l)
}
const ivory=0xfffcf3,lava=0xff381c,gold=0xffb60b,teal=0x102543
function canvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')}
function tex(c){let t=new T.CanvasTexture(c.canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
import {makeRelief,slope} from './relief.js'
import {models} from './models.js'
const {jet,earth,car,bmw,surfaceGL}=models({T,group,scene,mesh,box,blob,ring,flat,canvas,tex,mark,V,pi,tau,ivory,teal})
const relief=makeRelief({T,earth,geo})
// Natural Earth coastlines supply the shape. Shaded relief is added in the surface shader.
import {feature,mesh as boundaries} from 'topojson-client'
import states from 'us-atlas/states-10m.json'
import world from 'world-atlas/countries-50m.json'
import atlas from 'world-atlas/land-50m.json'
const mask=canvas(6144,3072)
const path=new Path2D()
for(const polygon of feature(atlas,atlas.objects.land).features[0].geometry.coordinates){
 for(const line of polygon){
  let prev=line.find(q=>Math.abs(q[0])<179.99)?.[0]??line[0][0]
  if(line[0][1]<-80){
   if(line.length>1000){
    path.moveTo(0,3072)
    for(let [u,v] of line){
     if(u-prev>180)u-=360
     if(u-prev< -180)u+=360
     path.lineTo((180+u)*6144/360,(90-v)*6144/360)
     prev=u
    }
    path.lineTo(6144,3072);path.closePath()
   }
   continue
  }
  for(let [i,[lng,lat]] of line.entries()){
   if(lng-prev>180)lng-=360
   if(lng-prev< -180)lng+=360
   path[i?'lineTo':'moveTo']((180+lng)*6144/360,(90-lat)*6144/360)
   prev=lng
  }
  path.closePath()
 }
}
mask.fillStyle='#000';mask.fillRect(0,0,6144,3072)
mask.fillStyle='#ff0000';for(let tile of [-1,0,1]){mask.setTransform(1,0,0,1,tile*6144,0);mask.fill(path,'evenodd')}
mask.setTransform(1,0,0,1,0,0)
mask.globalCompositeOperation='lighter'
mask.strokeStyle='#0000ff'
for(const [data,key,lw] of [[world,'countries',1.05],[states,'states',.72]]){
 mask.lineWidth=lw
 mask.beginPath()
 for(const line of boundaries(data,data.objects[key],(a,b)=>a!==b).coordinates){
  let prev=Infinity
  for(const [lng,lat] of line){
   mask[Math.abs(prev-lng)>180?'moveTo':'lineTo']((lng+180)*6144/360,(90-lat)*6144/360)
   prev=lng
  }
 }
 mask.stroke()
}
const coast=tex(mask)
coast.colorSpace=T.NoColorSpace
coast.wrapS=T.RepeatWrapping
surfaceGL.uniforms.coast.value=coast
const shadecanvas=canvas(192,192)
let fade=shadecanvas.createRadialGradient(96,96,0,96,96,96)
fade.addColorStop(0,'rgba(17,40,68,0.56)');fade.addColorStop(.54,'rgba(10,48,70,0.25)');fade.addColorStop(1,'rgba(10,60,68,0)')
shadecanvas.fillStyle=fade;shadecanvas.fillRect(0,0,192,192)
const shadow=mesh(scene,new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:tex(shadecanvas),transparent:true,depthWrite:false}))
function sky(t,b,R,cy){
 ctx.fillStyle='#10121c';ctx.fillRect(0,0,W,H)
 const halo=ctx.createRadialGradient(540,cy,R*.998,540,cy,R*1.01+65)
 halo.addColorStop(0,'#659eee8f');halo.addColorStop(.48,'#3959913d');halo.addColorStop(1,'#14254d00')
 ctx.fillStyle=halo;ctx.fillRect(0,0,W,H)
}
function label(s,x,y,size,color='#fffdf1',weight=900,spacing=-.055,max=980,depth=0){
 ctx.save();ctx.translate(x,y);ctx.font=weight+' '+size+'px Onest';ctx.letterSpacing=((spacing<0?spacing*.35:spacing)*size)+'px';ctx.textAlign='center'
 let q=Math.min(1,max/ctx.measureText(s).width);ctx.scale(q,q)
 if(depth){
  ctx.fillStyle='#160e5555';ctx.fillText(s,0,depth*1.5)
  ctx.fillStyle=color===yellow?'#c87220':'#8c9abd';ctx.fillText(s,0,depth*.36)
 }
 ctx.fillStyle=color;ctx.fillText(s,0,0);ctx.restore()
}
const yellow='#ffdf55'
const flag=id=>String.fromCodePoint(...[...cities[id][4]].map(c=>127397+c.charCodeAt(0)))
const arrivals=(id,i=flights.length)=>flights.filter(l=>!l.road&&l.b===id&&l.i<i).length
const highlights=featured.map(id=>cities[id][0]+' ×'+arrivals(id)).join('     ')
function overlay(b){
 const leg=flights.find(o=>o.end>b)||flights.at(-1)
 const i=leg.i, phase=clamp((b-leg.start)/leg.beats)
 const distance=Math.round(mix(miles[i],miles[i+1],stateAt(b).u))
 const open=1-smooth((b-2.62)/.46),end=smooth((b-finish-.7)/1.2)
 ctx.save()
 ctx.globalAlpha=smooth((b-3.08)/.55)*(1-smooth((b-finish-.15)/.5))
 const shade=ctx.createLinearGradient(0,1190,0,1920)
 shade.addColorStop(0,'#07122a00');shade.addColorStop(.47,'#071229a8');shade.addColorStop(1,'#071229dd')
 ctx.fillStyle=shade;ctx.fillRect(0,1190,1080,730)
 ctx.shadowColor='#001126';ctx.shadowBlur=8*scale
 label(distance.toLocaleString('en-US')+' mi',540,248,49,'#ffffff',730,-.035)

 ctx.restore()
 if(open>0){
  ctx.save();ctx.globalAlpha=open
  label(trip.title,540,278,102,'#ffffff',830,-.064,953)
  ctx.restore()
 }
 if(end>0){
  ctx.save();ctx.globalAlpha=end
  label(flightsTotal+(flightsTotal===1?' flight':' flights'),540,299,139,'#ffffff',845,-.07,950)
  label(cityCount+(cityCount===1?' city':' cities'),540,427,109,'#87c4ff',805,-.055)
  label(totalMiles.toLocaleString('en-US')+' miles',540,1624,90,'#ffffff',790,-.053)
  if(highlights)label(highlights,540,1710,47,'#a6d5ff',735,-.02)
  ctx.restore()
 }
}
const right=V(1,0,0), r0=1.01
const axisTurn=(axis,r)=>new T.Quaternion().setFromAxisAngle(axis,r)
const segments=320, sides=8
// The route is in Earth coordinates. The mesh, direction vector and position
// all sample this one parametric curve, including the two exact endpoints.
class Route extends T.Curve{
 constructor(flight){
  super()
  const {a,b,road}=flight
  this.leg=flight
  this.start=loc[a];this.end=loc[b]
  this.center=this.start.clone().add(this.end).normalize()
  this.axis=this.start.clone().cross(this.end).normalize()
  this.angle=this.start.angleTo(this.end)
  this.length=2*r0*Math.sin(this.angle/2)
  this.radius=road?Math.max(950,Math.min(flight.hike?18100:11300,670/this.length)):Math.max(875,Math.min(4250,700/this.length))
  const repeat=flights.slice(0,flight.i).filter(l=>(l.a===a&&l.b===b)||(l.a===b&&l.b===a)).length
  // Separate successive flights with alternating offsets, keeping all endpoints fixed.
  if(flight.via.length){
   this.drive=new T.CatmullRomCurve3([this.start,...flight.via.map(p=>geo(...p)),this.end])
   this.center=this.drive.getPointAt(.5).normalize()
  }
  this.lane=repeat
  const spread=Math.ceil(repeat/2)*(repeat%2?1:-1)
  const lane=spread/(1+Math.max(0,Math.abs(spread)-6)/7)
  const vertical=Math.abs(this.end.y-this.start.y)>.72*this.length
  this.bend=road||!vertical?0:lane*15*(a<b?1:-1)/this.radius
  this.altitude=road?0:Math.max(.004,Math.min(.124,(126+(vertical?0:lane*(this.angle<.15?28:13)))/this.radius))
  if(flight.hike)return
  const east=up.clone().cross(this.center).normalize()
  const dir=this.end.clone().sub(this.start).normalize()
  this.sign=dir.dot(east)<0?-1:1
  const x=dir.clone().multiplyScalar(this.sign)
  const y=this.center.clone().cross(x)
  this.frame=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,this.center)).invert()
  this.roll=Math.atan2(east.dot(y)*-1,east.dot(x))*.17
 }
 normal(u){return this.drive?this.drive.getPointAt(u).normalize():this.start.clone().applyAxisAngle(this.axis,this.angle*(u))}
 getPoint(u,target=V()){
  const f=4*u*(1-u)
  target.copy(this.normal(u))
  if(this.leg.road)return target.multiplyScalar(r0+slope(target)+.00002)
  return target.addScaledVector(this.axis,this.bend*f).normalize().multiplyScalar(r0+this.altitude*f)
 }
 getPointAt(u,target){return this.getPoint(u,target)}
 getTangentAt(u,target=V()){return target.subVectors(this.getPoint(clamp(u+.0002)),this.getPoint(clamp(u-.0002))).normalize()}
 tube(width,color,alpha=1){
  const tube=mesh(earth,new T.TubeGeometry(this,segments,width/this.radius,sides,false),
   new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,opacity:alpha}))
  const thickness={value:1}
  tube.material.onBeforeCompile=shader=>{
   shader.uniforms.thickness=thickness
   shader.vertexShader='uniform float thickness;\n'+shader.vertexShader.replace('#include <begin_vertex>','vec3 transformed = position + normal * (thickness-1.) * '+(width/this.radius).toFixed(10)+';')
  }
  tube.material.customProgramCacheKey=()=>String(width/this.radius)
  tube.thickness=thickness
  return tube
 }
}
const paths=flights.map(leg=>{
 const c=new Route(leg)
 c.rim=c.tube(5.5,leg.hike?0x432e18:0x0c3069,.62)
 c.line=c.tube(3.4,leg.hike?0xffca60:0x549bff)
 c.line.renderOrder=2;c.rim.renderOrder=1
 return c
})
// Summary arcs are scaled for the wide view. Use one for each distinct pair.
const unique=new Map()
for(let route of paths){
 const {a,b}=route.leg,k=[a,b].sort().join('/')
 if(route.leg.hike||unique.has(k))continue
 const overview=new T.CatmullRomCurve3(Array.from({length:81},(_,i)=>{
  const u=i/80
  return route.normal(u).multiplyScalar(r0+.56*(route.getPoint(u).length()-r0))
 }))
 const arc=mesh(earth,new T.TubeGeometry(overview,112,.0041,6,false),new T.MeshBasicMaterial({color:0x65adff,transparent:true,depthWrite:false}))
 unique.set(k,arc)
}
// One world-space orbit for the entire film. No per-shot camera transforms.
function stateAt(b){
 const i=(flights.find(l=>l.end>b)||flights.at(-1)).i
 const c=paths[i],leg=c.leg
 const phase=clamp((b-leg.start)/leg.beats)
 const f=phase
 const u=progress(f)
 const point=c.normal(u)
 return {c,point,phase:f,u}
}
// Filter the whole itinerary in geographic space, including journeys across
// a boundary. Angle and scale are always sampled from the same timeline.
const cache=[]
for(let k=-60;k<=Math.ceil(finish*24)+60;k++){
 const {c,point}=stateAt(k/24)
 cache.push({point,logR:Math.log(c.radius)})
}
function orbitSample(k){
 let total=0,aim=V(),radius=0,rw=0
 for(let j=-54;j<=54;j++){
  const {point,logR}=cache[k+60+j]
  const w=1+Math.cos(pi*j/54)
  aim.addScaledVector(point,w);total+=w
  const r=Math.exp(-j*j/530)
  radius+=logR*r;rw+=r
 }
 return {aim:aim.normalize(),logR:radius/rw}
}
const orbit=Array.from({length:Math.ceil(finish*24)+1},(_,k)=>orbitSample(k))
const localFrame=(n,roll)=>axisTurn(front,roll).multiply(axisTurn(right,Math.asin(n.y))).multiply(axisTurn(up,-Math.atan2(n.x,n.z)))
function setShot(b,wideIn,wideOut,punch){
 const {point}=stateAt(b)
 const k=Math.max(0,Math.min(finish,b))*24,i=Math.floor(k),a=orbit[i],z=orbit[Math.min(orbit.length-1,i+1)]
 const center=a.aim.clone().lerp(z.aim,k-i).normalize()
 const wide=wideIn+wideOut
 const radius=Math.exp(mix(a.logR,z.logR,k-i))
 const R=Math.exp(mix(Math.log(radius),Math.log(wideIn?566:454),wide))*(1+.032*punch)
 const tilt=Math.asin(Math.min(.82,Math.max(.50,1-604/radius)))
 const roll=.05*Math.sin(b*.147)
 const q=localFrame(center,roll)
 const raw=point.clone().applyQuaternion(q)
 // Bound camera lag on long flights without hard clamps or lost endpoints.
 const x=222*Math.tanh(raw.x*radius/296)/radius
 const y=164*Math.tanh(raw.y*radius/231)/radius
 const dest=V(x,y,Math.sqrt(1-x*x-y*y))
 q.premultiply(new T.Quaternion().setFromUnitVectors(raw,dest))
 q.premultiply(axisTurn(right,-tilt))
 const last=localFrame(paths.at(-1).end,0).premultiply(axisTurn(right,.08)).multiply(axisTurn(up,-.039*(b-finish)))
 const first=localFrame(paths[0].start,0).premultiply(axisTurn(right,.06)).multiply(axisTurn(up,.032*b))
 earth.quaternion.copy(q).slerp(wideIn?first:last,wide**1.7)
 earth.scale.setScalar(R)
 const horizon=mix(1110-radius*r0*(1-Math.sin(tilt)),wideIn?524:593,wide)
 const cy=horizon+R*r0
 earth.position.set(0,960-cy,-R*Math.cos(tilt)*(1-wide))
 return {R,cy}
}
function mapPoint(v){return v.clone().multiplyScalar(earth.scale.x).applyQuaternion(earth.quaternion).add(earth.position)}
function posture(forward,normal){
 const z=forward.clone().cross(normal).normalize()
 const y=z.clone().cross(forward).normalize()
 return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(forward,y,z))
}
// Anchor each label to the actual stop. Ease the edges of its visibility
// and only clamp the lettering, so the leader continues to track the city.
const cues=[{at:2.48,arrival:intro,id:flights[0].a,index:0}]
for(const leg of flights){
 const lead=leg.hike?leg.beats*60/tempo*.85:Math.min(leg.beats*60/tempo*.46,leg.bmw?.245:leg.road?.34:.415)
 cues.push({at:leg.end-lead*tempo/60,arrival:leg.end,id:leg.b,road:leg.road,trek:leg.hike,transport:leg.transport,custom:leg.label,index:leg.i+1})
}
function names(c,opacity,beat){
 const n=cues.findLastIndex(q=>q.at<=beat)
 if(n<0)return
 const q=cues[n],next=cues[n+1]?.at??finish+1.78
 const id=q.id,ref=q.trek&&c.leg.hike?stateAt(beat).point:loc[id],dt=beat-q.arrival
 const p=mapPoint(ref.clone().multiplyScalar(r0+(q.road?slope(ref):0)))
 const x=540+p.x,y=960-p.y
 if(x< -120||x>W+120||y<300||y>1510||ref.clone().applyQuaternion(earth.quaternion).z<0)return
 const title=q.custom||cities[id][0]
 const country=cities[id][3]
 const hits=arrivals(id,q.index)
 const count=featured.includes(id)&&hits&&!q.road
 const mode=q.trek?country+'  ·  Hike':q.road?country+'  ·  '+(q.transport||'By car'):count?hits+(hits===1?' arrival':' arrivals'):country
 const alpha=smooth((beat-q.at)/.18)*smooth((next-beat)/.16)*smooth((Math.min(x,W-x)+115)/150)
 ctx.save()
 ctx.globalAlpha=alpha
 if(dt>=0&&dt<.43){
  const f=dt/.43
  ctx.save();ctx.globalAlpha*=1-f*f;ctx.strokeStyle='#f5fbff';ctx.lineWidth=5*(1-.57*f)
  ctx.beginPath();ctx.ellipse(x,y,11+f*41,8+f*29,0,0,tau);ctx.stroke();ctx.restore()
 }
 ctx.font='770 53px Onest'
 const titleWidth=ctx.measureText(title).width
 ctx.font='645 34px Onest'
 const w=Math.min(986,Math.max(titleWidth+56,ctx.measureText(flag(id)+'  '+mode).width+58))
 const px=Math.min(W-w/2-31,Math.max(w/2+31,x-(flights[q.index]?.bmw?235:id===flights[0].a?144:0)))
 const py=y+(flights[q.index]?.bmw?200:140)
 const foot=Math.min(px+w/2-30,Math.max(px-w/2+30,x))
 ctx.strokeStyle='#ffffffdf';ctx.lineWidth=3.5
 ctx.beginPath();ctx.moveTo(x,y+12);ctx.lineTo(foot,py-68);ctx.stroke()
 ctx.translate(px,py)
 ctx.shadowColor='#00081766';ctx.shadowBlur=15*scale
 ctx.fillStyle='rgba(8,19,38,.88)';ctx.beginPath();ctx.roundRect(-w/2,-69,w,137,24);ctx.fill()
 ctx.shadowBlur=0
 label(title,0,-7,53,'#ffffff',770,-.03,w-43)
 label(flag(id)+'  '+mode,0,42,34,count?'#9fdaff':'#e3efff',645,-.014,w-43)
 ctx.restore()
}
function progress(phase){
 const p=clamp((phase-.012)/.976)
 return p-.050*Math.sin(tau*p)
}
function fly(c,u,b,wide){
 const l=c.leg,n=c.normal(u).applyQuaternion(earth.quaternion)
 const show=smooth((earth.scale.x-4000)/4100)
 relief(show)
 if(l.hike||l.mode==='transfer'){
  bmw.visible=car.visible=jet.visible=shadow.visible=false
  return
 }
 shadow.visible=true
 const craft=l.bmw?bmw:l.road?car:jet
 const groundForward=c.getTangentAt(u).applyQuaternion(earth.quaternion)
 const across=groundForward.clone().projectOnPlane(n).normalize()
 const forward=across.clone().lerp(groundForward,l.road?.07:.72).normalize()
 const age=b-l.start,remaining=l.end-b
 const distance=Math.min(age,remaining)
 const reveal=smooth((distance-.040)/.086)
 const size=(l.bmw?55:l.road?40:58)*reveal*(1-smooth(wide/.75))
 jet.visible=!l.road&&size>.1;car.visible=l.road&&!l.bmw&&size>.1;bmw.visible=l.bmw&&size>.1
 craft.quaternion.copy(posture(forward,n))
 if(!l.road)craft.rotateX(.21*Math.sin(tau*u)*c.sign)
 craft.scale.setScalar(size)
 craft.position.copy(mapPoint(c.getPoint(u))).addScaledVector(n,size*(l.bmw?.346:l.road?.408:.035))
 // Orthographic depth bias keeps the jet visible above earlier routes.
 craft.position.z+=1050
 shadow.position.copy(mapPoint(c.normal(u).multiplyScalar(r0))).addScaledVector(n,2)
 shadow.quaternion.copy(posture(across,n)).multiply(axisTurn(right,-pi/2))
 shadow.scale.set(size*1.08,size*.52,1)
 shadow.material.opacity=.58*reveal*(1-wide)
}
function draw(seconds){
 const b=seconds*tempo/60
 const {c,u}=stateAt(b)
 const leg=c.leg
 const introZoom=1-smooth((b-.77)/3.1),exitZoom=smooth((b-finish-.14)/3.35)
 const wide=introZoom+exitZoom
 const punch=0
 const {R,cy}=setShot(b,introZoom,exitZoom,punch)
 // Leave each completed line on the globe while the next hop unfolds.

 for(let i=paths.length-1;i>=0;i--){
  const r=paths[i],active=r===c
  const age=b-r.leg.end
  const visible=(active?u>0:age>=0)&&exitZoom<.62

  r.line.visible=r.rim.visible=visible
  if(!visible)continue

  const opacity=active?1:(1-.4*smooth(age/.65))
  for(const line of [r.line,r.rim]){
   line.thickness.value=r.radius/R*(active?1:.55)
   line.geometry.setDrawRange(0,Math.round(segments*(active?u:1))*6*sides)
   line.material.opacity=(line===r.line?1:.38)*opacity*(1-smooth(exitZoom/.62))
  }
 }
 for(const arc of unique.values()){
  arc.visible=exitZoom>.28
  arc.material.opacity=.93*smooth((exitZoom-.28)/.72)
 }
 fly(c,u,b,wide)
 surfaceGL.uniforms.time.value=seconds
 sky(seconds,b,R,cy)
 renderer.render(scene,cam)
 ctx.drawImage(renderer.domElement,0,0,W,H)
 if(cy-R<595){
  ctx.save();ctx.globalAlpha=smooth((595-cy+R)/300)
  let shade=ctx.createLinearGradient(0,0,0,723)
  shade.addColorStop(0,"#0b1138ef");shade.addColorStop(.36,"#0b1138b5");shade.addColorStop(1,"#131a4000")
  ctx.fillStyle=shade;ctx.fillRect(0,0,W,723);ctx.restore()
 }
 overlay(b)
 names(c,1-smooth(wide*5),b)
}

window.audit=()=>{
 let maxMiss=0,maxDelay=0,maxApex=0,events=[]
 for(const c of paths){
  const l=c.leg
  const pos=c.line.geometry.attributes.position
  for(let i=0;i<=segments;i++){
   const center=V()
   for(let j=0;j<sides;j++)center.add(V().fromBufferAttribute(pos,i*(sides+1)+j))
   maxMiss=Math.max(maxMiss,c.radius*center.divideScalar(sides).distanceTo(c.getPoint(i/segments)))
  }
  for(const [beat,expected] of [[l.start,0],[l.start+l.beats*.5,.5],[l.end,1]]){
   const u=progress((beat-l.start)/l.beats)
   const expectedPosition=expected===0?c.start:expected===1?c.end:c.center
   if(Math.abs(u-expected)>1e-8||c.normal(u).distanceTo(expectedPosition)>1e-6)throw Error('Timing or route mismatch, leg '+l.i)
   const exact=beat*60/tempo,delay=Math.round(exact*60)/60-exact
   if(expected===.5)maxApex=Math.max(maxApex,Math.abs(delay))
   if(expected===1)maxDelay=Math.max(maxDelay,Math.abs(delay))
  }
  events.push(l)
 }
 let maxCut=0,maxArcY=0,minArcY=1920
 for(const c of paths){
   let b=c.leg.start
   setShot(b-1e-6,0,0,1)
   const last=mapPoint(c.start),rot=earth.quaternion.clone()
   setShot(b+1e-6,0,0,1)
   maxCut=Math.max(maxCut,last.distanceTo(mapPoint(c.start)))
   for(let j=0;j<49;j++){
    let t=b+j*c.leg.beats/48
    setShot(t,0,0,0)
    const p=mapPoint(c.getPoint(j===48?1:stateAt(t).u))
    maxArcY=Math.max(960-p.y,maxArcY);minArcY=Math.min(960-p.y,minArcY)
   }
 }
 if(maxCut>.04)throw Error('Discontinuous camera')
 return {maxMiss,maxDelay,maxApex,maxCut,maxArcY,minArcY,events}
}
window.ready=(async()=>{
 const loader=new T.TextureLoader()
 const [world,cld]=await Promise.all([earthFile,cloudFile].map(uri=>loader.loadAsync(uri)))
 for(let x of [world,cld]){x.wrapS=T.RepeatWrapping;x.anisotropy=4}
 surfaceGL.uniforms.terrain.value=world;surfaceGL.uniforms.clouds.value=cld
 const f=await new FontFace('Onest','url('+typeface+')',{weight:'100 900'}).load()
 document.fonts.add(f)
 window.frame=t=>{draw(t);return screen.toDataURL('image/jpeg',.968).split(',')[1]}
 if(!renderWidth){
  const player=document.querySelector('audio')
  if(player){
   draw(0)
   function animate(){draw(Math.min(player.currentTime,duration));if(!player.paused)requestAnimationFrame(animate)}
   player.onplay=animate
   player.onseeked=()=>draw(Math.min(duration,player.currentTime))
   screen.onclick=()=>player.paused?player.play():player.pause()
   window.onkeydown=e=>{if(e.code==='Space'){e.preventDefault();screen.onclick()}}
   return
  }
  let started=performance.now(),pause=0,frozen=0
  function run(now){if(!pause)draw(((now-started)/1000)%duration);requestAnimationFrame(run)}
  screen.onclick=()=>{if(pause){started+=performance.now()-frozen;pause=0}else{pause=1;frozen=performance.now()}}
  requestAnimationFrame(run)
 }
})()
