import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {parseArgs} from 'node:util'
import {prepare} from './prepare.mjs'
const {positionals,values:args}=parseArgs({allowPositionals:true,options:{
  check:{type:'boolean'},preview:{type:'boolean'},draft:{type:'boolean'},share:{type:'boolean'},
  audio:{type:'string'},offset:{type:'string'},terrain:{type:'string'},chrome:{type:'string'}
}})
if(!positionals[0]||(!args.check&&positionals.length!==2))throw Error('Usage: node scripts/render.mjs trip.json OUTPUT_PREFIX [--check | --preview | --draft] [--share] [--audio FILE --offset SECONDS] [--terrain FILE]')
const trip=prepare(JSON.parse(fs.readFileSync(positionals[0],'utf8')))
const {duration,cities,flights,tempo,flightsTotal,cityCount,totalMiles}=trip
const audio=args.audio?path.resolve(args.audio):null
const offset=Number(args.offset??0)
if(!Number.isFinite(offset)||offset<0||(!audio&&offset))throw Error('Supply a local audio file and a nonnegative start time in seconds')
const fps=args.draft?30:60,width=args.draft?540:1080
console.log(JSON.stringify({flights:flightsTotal,cities:cityCount,airMiles:totalMiles,legs:flights.length,seconds:+duration.toFixed(3),highlights:trip.featured}))
const probe=file=>JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_type,duration,nb_frames,width,height:format=duration,size','-of','json',file],{encoding:'utf8'}))
if(audio){
 if(!fs.statSync(audio).isFile())throw Error('Audio must be a local file')
 const info=probe(audio),track=info.streams.find(s=>s.codec_type==='audio')
 if(!track||Number(track.duration||info.format.duration)+.02<offset+duration)throw Error('Audio must cover the full '+duration.toFixed(2)+' seconds after the offset. Choose a longer file or earlier offset, or omit audio.')
}
if(args.check)process.exit(0)
const base=path.resolve(positionals[1]),htmlFile=base+'.html',csvFile=base+'.csv',movie=base+'.mp4',small=base+'-share.mp4'
const targets=[htmlFile,csvFile,...(args.preview?[]:args.share?[movie,small]:[movie])]
for(const file of targets)if(fs.existsSync(file))throw Error('Choose a new output prefix. Already exists: '+file)
fs.mkdirSync(path.dirname(base),{recursive:true})
const audioIn=audio?['-ss',String(offset),'-t',String(duration),'-i',audio]:[]
const fade='afade=t=in:d=0.025,afade=t=out:st='+(duration-1.35)+':d=1.32'
const quiet=['-hide_banner','-loglevel','error','-n']
const clip=audio?execFileSync('ffmpeg',[...quiet,...audioIn,'-map','0:a:0','-map_metadata','-1','-af',fade,'-c:a','libmp3lame','-b:a','224k','-f','mp3','pipe:1'],{maxBuffer:Math.ceil(2000000+duration*30000)}).toString('base64'):''
const terrain=args.terrain?JSON.parse(fs.readFileSync(args.terrain,'utf8')):null
if(terrain&&(!Number.isInteger(terrain.x)||!Number.isInteger(terrain.y)||Buffer.from(terrain.bytes,'base64').length!==524288))throw Error('Invalid elevation crop')
const {build}=await import('esbuild')
const {outputFiles:[{text}]}=await build({
 absWorkingDir:fileURLToPath(new URL('.',import.meta.url)),entryPoints:['scene.js'],
 loader:{'.jpg':'dataurl','.woff2':'dataurl'},bundle:true,minify:true,write:false,
 plugins:[{name:'reel',setup(b){
  b.onResolve({filter:/^reel:/},a=>({path:a.path,namespace:'reel'}))
  b.onLoad({filter:/.*/,namespace:'reel'},a=>({loader:'json',contents:JSON.stringify(a.path==='reel:trip'?trip:terrain)}))
 }}]
})
const sound=clip?'<audio controls src="data:audio/mpeg;base64,'+clip+'"></audio>':''
const pageText='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Flight Map Reel</title><style>body{background:#10121c;margin:0;display:grid;place-items:center;height:100dvh}canvas{width:min(100vw,56.25dvh);cursor:pointer}audio{position:fixed;bottom:1.2vh;width:min(88vw,48dvh);opacity:.8}</style><canvas title="Play or pause"></canvas>'+sound+'<script>'+text.replace(/<\/script/gi,'<\\/script')+'</script>'
fs.writeFileSync(htmlFile,pageText,{flag:'wx'})
function csv(s){
 s=String(s)
 if(/^[=+@-]/.test(s.trimStart()))s="'"+s
 return '"'+s.replaceAll('"','""')+'"'
}
const rows=[['Flight','Date','Origin','Destination','Mode','Airline','Start (s)','End (s)','Arrival frame','Cumulative flight miles']]
for(const l of flights)rows.push([l.num??'',l.date,cities[l.a][0],cities[l.b][0],l.mode,l.airline,(l.start*60/tempo).toFixed(3),(l.end*60/tempo).toFixed(3),Math.round(l.end*60/tempo*fps),Math.round(trip.miles[l.i+1])])
fs.writeFileSync(csvFile,rows.map(r=>r.map(csv).join(',')).join('\n')+'\n',{flag:'wx'})
console.log(htmlFile,csvFile)
if(args.preview)process.exit(0)
const {chromium}=await import('playwright-core')
const chrome=args.chrome||process.env.CHROME_PATH
const flags=['--disable-background-timer-throttling']
if(process.platform==='darwin')flags.push('--use-gl=angle','--use-angle=metal')
if(process.env.REEL_SOFTWARE==='1')flags.splice(1,flags.length,'--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader')
const browser=await chromium.launch({...chrome?{executablePath:chrome}:{channel:'chrome'},args:flags})
const frames=Math.ceil(fps*duration)
let proc
try{
 const page=await browser.newPage()
 page.on('pageerror',e=>console.error(e.message))
 const url=pathToFileURL(htmlFile);url.searchParams.set('render',width)
 await page.goto(url.href)
 await page.evaluate(()=>window.ready)
 const {events,...stats}=await page.evaluate(()=>window.audit())
 console.log('Verified paths',events.length,stats)
 if(stats.maxMiss>.01||stats.maxDelay>1/120||stats.maxApex>1/120||events.length!==flights.length)throw Error('Route validation failed')
 proc=spawn('ffmpeg',[...quiet,'-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-',...audioIn,'-map','0:v:0',...(audio?['-map','1:a:0','-af',fade,'-c:a','aac','-b:a','256k']:[]),'-map_metadata','-1','-vf','scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-c:v','libx264','-threads','6','-preset','fast','-crf','16','-movflags','+faststart',movie],{stdio:['pipe','inherit','inherit']})
 const done=once(proc,'close')
 let pipeError
 proc.stdin.on('error',e=>pipeError=e)
 for(let i=0;i<frames;i++){
  const jpg=Buffer.from(await page.evaluate(t=>window.frame(t),i/fps),'base64')
  if(pipeError||proc.exitCode!==null)throw pipeError||Error('Encoder closed early')
  if(!proc.stdin.write(jpg))await Promise.race([once(proc.stdin,'drain'),done.then(()=>{throw Error('Encoding stopped')})])
  if(i%300===0)console.log(i,'/',frames)
 }
 proc.stdin.end()
 if((await done)[0])throw Error('FFmpeg failed')
}finally{
 if(proc&&proc.exitCode===null)proc.kill()
 await browser.close()
}
function verify(file,w,rate){
 const {streams,format}=probe(file),v=streams.find(s=>s.codec_type==='video'),a=streams.find(s=>s.codec_type==='audio')
 if(v?.width!==w||v.height!==w*16/9||Math.abs(+v.duration-duration)>.06||Math.abs(+v.nb_frames-rate*duration)>1.5||!!a!==!!audio||(a&&Math.abs(+a.duration-duration)>.12))throw Error('Verify video or audio length: '+file)
 console.log(file,format.duration+'s',Math.round(format.size/100000)/10+' MB')
}
verify(movie,width,fps)
if(args.share){
 const w=Math.min(width,720)
 execFileSync('ffmpeg',[...quiet,'-i',movie,'-vf','fps=30,scale='+w+':-2:flags=lanczos','-c:v','libx264','-pix_fmt','yuv420p','-b:v','2050k','-maxrate','3500k','-bufsize','5200k','-c:a','aac','-b:a','144k','-movflags','+faststart',small],{stdio:'inherit'})
 verify(small,w,30)
}
