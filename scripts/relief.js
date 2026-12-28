// Optional 512 × 512 Mapzen Terrarium crop, Web Mercator zoom 6.
import tile from 'reel:terrain'
const dem=tile?new Uint16Array(Uint8Array.from(atob(tile.bytes),c=>c.charCodeAt(0)).buffer):null
const height=(x,y)=>dem[x+512*y]
const clamp=v=>Math.min(1,Math.max(0,v))
const smooth=v=>(v=clamp(v),v*v*(3-2*v))
const fade=(x,y)=>smooth(Math.min(x,y,511-x,511-y)/104)
const relief=h=>Math.max(0,h-260)*.00000115
export function slope(n){
 if(!dem)return 0
 const x=((Math.atan2(n.x,n.z)/Math.PI*32+32-tile.x+64)%64)*256-.5
 const y=(32-tile.y-Math.atanh(n.y)/Math.PI*32)*256-.5
 if(x<0||y<0||x>=511||y>=511)return 0
 const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b
 const h=(1-v)*((1-u)*height(a,b)+u*height(a+1,b))+v*((1-u)*height(a,b+1)+u*height(a+1,b+1))
 return relief(h)*fade(x,y)
}
export function makeRelief({T,earth,geo}){
 if(!dem)return ()=>{}
 const g=new T.PlaneGeometry(1,1,511,511)
 const pos=g.attributes.position
 const color=new T.BufferAttribute(new Float32Array(pos.count*4),4)
 const stops=[[0,0xb2b884],[650,0x8ea66b],[1400,0x527c54],[2500,0x43675c],[3400,0x667866],[4100,0x8f9181],[4800,0xb7bcc1],[5350,0xebf3ff],[7300,0xf9ffff]]
 const palette=stops.map(([h,c])=>[h,new T.Color(c)])
 const tint=new T.Color()
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
  const lat=Math.atan(Math.sinh(Math.PI*(32-tile.y-(y+.5)/256)/32))*180/Math.PI
  const lon=(tile.x-32+(x+.5)/256)*180/32
  const i=y*512+x,h=height(x,y),s=fade(x,y)
  const p=geo(lat,lon).multiplyScalar(1.010009+s*relief(h))
  pos.setXYZ(i,p.x,p.y,p.z)
  let k=1
  while(k<palette.length-1&&h>palette[k][0])k++
  const [a,c]=palette[k-1],[b,d]=palette[k]
  tint.copy(c).lerp(d,clamp((h-a)/(b-a)))
  const dx=height(Math.min(511,x+1),y)-height(Math.max(0,x-1),y)
  const dy=height(x,Math.min(511,y+1))-height(x,Math.max(0,y-1))
  tint.multiplyScalar(.99+.53*Math.tanh((dx+dy)/1300))
  color.setXYZW(i,tint.r,tint.g,tint.b,s)
 }
 g.setAttribute('color',color)
 g.computeVertexNormals()
 const surface=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}))
 surface.renderOrder=-1
 earth.add(surface)
 return show=>{
  surface.visible=show>.001
  surface.material.opacity=.95*show
 }
}
