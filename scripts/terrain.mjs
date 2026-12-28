// Build an optional local elevation crop for a hike. Only z6 tile addresses
// are sent to the public Mapzen elevation mirror, never the itinerary.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const [lat,lon]=process.argv.slice(2,4).map(Number),out=process.argv[4]
if(!out||!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>84||Math.abs(lon)>180)throw Error('Usage: node scripts/terrain.mjs LAT LON OUTPUT.json (latitude within ±84°)')
if(fs.existsSync(out))throw Error('Choose a new terrain filename')
const x=(Math.round((lon+180)/360*64)-1+64)%64
const y=Math.max(0,Math.min(62,Math.round(32-32*Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)-1))
const data=Buffer.alloc(512*512*2)
for(let j=0;j<2;j++)for(let i=0;i<2;i++){
 const url='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/6/'+((x+i)%64)+'/'+(y+j)+'.png'
 const png=execFileSync('curl',['-fsS','--max-time','25','--retry','1',url])
 const rgb=execFileSync('ffmpeg',['-loglevel','error','-f','image2pipe','-c:v','png','-i','pipe:0','-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','pipe:1'],{input:png})
 if(rgb.length!==256*256*3)throw Error('Unexpected elevation tile size')
 for(let k=0;k<65536;k++){
  const h=rgb.readUInt16BE(k*3)-32768
  data.writeUInt16LE(Math.max(0,h),2*((Math.floor(k/256)+256*j)*512+256*i+k%256))
 }
}
fs.writeFileSync(out,JSON.stringify({x,y,bytes:data.toString('base64')}),{flag:'wx'})
console.log('Wrote',out)
