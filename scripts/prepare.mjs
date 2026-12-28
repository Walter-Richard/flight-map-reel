// Data only. Coordinates are [latitude, longitude] in degrees.
function requireValue(test, message){if(!test)throw Error(message)}
const text=x=>typeof x==='string'&&x.trim()&&!/[\u0000-\u001f]/.test(x)
const valid=([lat,lon])=>Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180
const rad=Math.PI/180
function angle([,a,b],[,c,d]){
 const h=Math.sin((a-c)*rad/2)**2+Math.cos(a*rad)*Math.cos(c*rad)*Math.sin((b-d)*rad/2)**2
 return 2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))))
}
export function prepare(input){
 const {places,legs,title='My year in flights',speed=1,airMiles,highlight}=input
 requireValue(text(title)&&Number.isFinite(speed)&&speed>=.55&&speed<=1.6,'Check title and speed (0.55–1.6)')
 requireValue(places&&Array.isArray(legs)&&legs.length,'Provide places and at least one leg')
 const cities=Object.create(null),counts=Object.create(null),pairs=new Map(),used=new Set()
 for(const [id,p] of Object.entries(places)){
  requireValue(/^[A-Za-z0-9_-]+$/.test(id)&&p&&text(p.name)&&text(p.country)&&/^[A-Z]{2}$/.test(p.code)&&valid([p.lat,p.lon]),'Check name, country, code and coordinates for '+id)
  cities[id]=[p.name,p.lat,p.lon,p.country,p.code]
 }
 const gaps=[]
 for(let i=1;i<legs.length;i++){
  const prev=legs[i-1],next=legs[i]
  if(prev.to===next.from||!cities[prev.to]||!cities[next.from])continue
  const stop=(id,date)=>cities[id][0]+(date?' ('+date+')':'')
  gaps.push('Leg '+(i+1)+': missing connection from '+stop(prev.to,prev.date)+' to '+stop(next.from,next.date))
 }
 requireValue(!gaps.length,gaps.join('\n'))
 const tempo=148,intro=4
 let pos=intro,num=0
 const flights=legs.map((leg,i)=>{
  const {from:a,to:b,mode='flight',date='',airline='',via=[],seconds,label=''}=leg
  const tag='Leg '+(i+1)+': '
  requireValue(typeof a==='string'&&typeof b==='string'&&cities[a]&&cities[b],tag+'unknown place '+a+' or '+b)
  requireValue(['flight','car','bmw','hike','transfer'].includes(mode),tag+'invalid mode '+mode)
  requireValue([date,airline,label].every(x=>x===''||text(x)),tag+'check date, airline or label')
  const transport=mode==='transfer'?leg.transport:''
  requireValue(mode!=='transfer'||text(transport),tag+'specify transport for the confirmed transfer')
  const road=mode!=='flight',hike=mode==='hike',bmw=mode==='bmw'
  requireValue(Array.isArray(via)&&via.every(p=>Array.isArray(p)&&p.length===2&&valid(p))&&(!via.length||road),tag+'via needs ground waypoints [latitude, longitude]')
  const arc=angle(cities[a],cities[b])
  requireValue(arc>1e-7&&arc<Math.PI-1e-7,tag+'use distinct endpoints, split loops into outward and return legs')
  requireValue(seconds===undefined||(Number.isFinite(seconds)&&seconds>=.35&&seconds<=60),tag+'seconds must be between 0.35 and 60')
  const key=JSON.stringify([a,b].sort())
  if(!road){pairs.set(key,(pairs.get(key)||0)+1);counts[b]=(counts[b]||0)+1;num++}
  used.add(a);used.add(b)
  return {i,a,b,mode,transport,road,hike,bmw,date,airline,label,via,arc,key,seconds,num:road?null:num}
 })
 const totalAngle=flights.reduce((s,l)=>s+(l.road?0:l.arc),0)
 const totalMiles=airMiles??Math.round(totalAngle*3958.8)
 requireValue(Number.isFinite(totalMiles)&&totalMiles>=0&&(num||totalMiles===0),'Check airMiles')
 const miles=[0]
 for(const l of flights){
  const {arc,key,road,hike,bmw}=l
  const seconds=l.seconds??((hike?1.22:bmw?.56:road?.76:Math.max(pairs.get(key)>2?.78:.96,.51+.51*Math.sqrt(arc)+.22*arc))/speed)
  l.beats=seconds*tempo/60;l.start=pos;pos+=l.beats;l.end=pos
  miles.push(miles.at(-1)+(road?0:totalMiles*arc/totalAngle))
 }
 const popular=Object.keys(counts).filter(id=>counts[id]>1).sort((a,b)=>counts[b]-counts[a]).slice(0,2)
 const featured=highlight??popular
 requireValue(Array.isArray(featured)&&featured.length<=2&&featured.every(id=>typeof id==='string'&&counts[id]),'Choose up to two highlight IDs with flight arrivals')
 const cityCount=[...used].filter(id=>places[id].city!==false).length
 const visible=Object.fromEntries([...used].map(id=>[id,cities[id]]))
 return {title,cities:visible,flights,cityCount,featured,miles,totalMiles,flightsTotal:num,tempo,intro,finish:pos,duration:(pos+6)*60/tempo}
}
