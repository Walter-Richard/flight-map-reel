// Aircraft, SUV and orbital surface shader.
export function models({T,group,scene,mesh,box,blob,ring,flat,canvas,tex,mark,V,pi,tau,ivory,teal}){
const emerald=0x007850,green=0x00ad72,ink=0x082939,silver=0xb4c5cf
const white=new T.MeshStandardMaterial({color:0xf7fbff,roughness:.24,metalness:.12})
function jetBody(group,points,paint){
 // Stations specify position, radius and vertical center line.
 let curve=new T.CatmullRomCurve3(points.map(q=>V(...q))),segments=80,slices=72
 let vs=[],idx=[],uv=[]
 for(let i=0;i<=segments;i++){
  let {x,y:r,z:h}=curve.getPoint(i/segments)
  for(let j=0;j<=slices;j++){
   const a=tau*j/slices,k=vs.length/3
   vs.push(x,h+r*Math.cos(a),r*Math.sin(a));uv.push((x+1)*.5,j/slices)
   if(i<segments&&j<slices)idx.push(k,k+1,k+slices+1,k+1,k+slices+2,k+slices+1)
  }
 }
 let f=new T.BufferGeometry()
 f.setAttribute('position',new T.Float32BufferAttribute(vs,3));f.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 f.setIndex(idx);f.computeVertexNormals()
 return mesh(group,f,paint)
}
function foil(parent,sections,c){
 let v=[],ix=[],g=new T.BufferGeometry()
 for(let [i,[z,x,y,w,t]] of sections.entries()){
  for(let j=0;j<32;j++){
   let a=j*tau/32
   v.push(x+.5*w*Math.cos(a),y+t*Math.sin(a)*(1+.52*Math.cos(a)),z)
   let k=32*i+j,l=32*i+(j+1)%32
   if(i<sections.length-1)ix.push(k,l,l+32,k,l+32,k+32)
   if(i===0)ix.push(0,l,k)
   if(i===sections.length-1)ix.push(i*32,k,l)
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals()
 return mesh(parent,g,c)
}
function airliner(){
 const jet=group(scene),paint=canvas(4096,1024)
 paint.fillStyle='#fcfdff';paint.fillRect(0,0,4096,1024)
 for(let s of [1,-1]){
  paint.save()
  if(s<0){paint.translate(0,1024);paint.scale(1,-1)}
  for(let [y,color] of [[290,'#00b783'],[310,'#fafaff'],[320,'#006648'],[397,'#06343d']]){
   paint.fillStyle=color
   let line=new Path2D();line.moveTo(0,100);line.bezierCurveTo(1100,y+92,1600,y-10,3200,y+46);line.quadraticCurveTo(3600,y+47,4160,y+160);line.lineTo(4160,512);line.lineTo(0,512);line.closePath();paint.fill(line)
  }
  paint.lineWidth=4;paint.strokeStyle='#97aabb'
  paint.beginPath();paint.roundRect(3060,104,127,276,31);paint.stroke()
  paint.fillStyle='#536e77';paint.fillRect(3140,252,31,7)
  for(let j=0;j<8;j++){
   let x=1225+236*j
   for(let [r,c] of [[62,'#889fad'],[55,'#d8edf1'],[48,'#0a2538']]){
    paint.beginPath();paint.ellipse(x,215,r,r*.795,0,0,tau);paint.fillStyle=c;paint.fill()
   }
  }
  paint.fillStyle='#061f31'
  for(let poly of [[[3315,201],[3343,131],[3440,128],[3478,206]],[[3452,127],[3583,108],[3672,198],[3492,206]],[[3599,102],[3610,7],[3765,7],[3692,195]]]){
   paint.beginPath();poly.forEach(([x,y])=>paint.lineTo(x,y));paint.closePath();paint.fill()
  }
  paint.restore()
 }
 const livery=white.clone();livery.map=tex(paint)
 jetBody(jet,[[-.99,.002,.066],[-.966,.019,.065],[-.80,.042,.048],[-.64,.071,.023],[-.45,.091,.005],[-.22,.094,0],[.39,.094,0],[.61,.094,0],[.71,.09,-.003],[.78,.078,-.013],[.845,.057,-.027],[.941,.032,-.035],[.978,.015,-.035],[.984,.001,-.035]],livery)
 const tail=group(jet);tail.rotation.x=-pi/2
 foil(tail,[[.019,-.711,0,.48,.021],[.129,-.78,0,.32,.016],[.384,-.954,0,.159,.008],[.41,-.97,0,.141,.007]],emerald)
 const logo=canvas(512,448);logo.scale(13,13);logo.fillStyle='#fff';logo.fill(new Path2D(mark))
 const decal=mesh(jet,new T.PlaneGeometry(.142,.121),new T.MeshBasicMaterial({map:tex(logo),transparent:true,depthWrite:false}),-.859,.241,.02)
 decal.renderOrder=3
 const other=decal.clone()
 other.position.z=-.02
 other.rotation.y=pi
 jet.add(other)
 for(let s of [-1,1]){
  let wing=group(jet);wing.scale.z=s*.942
  foil(wing,[[.045,.024,-.051,.46,.033],[.302,-.046,-.038,.307,.019],[.846,-.36,.012,.106,.008],[.915,-.405,.027,.087,.006]],white)
  foil(wing,[[.915,-.405,.027,.087,.006],[.951,-.44,.054,.076,.006],[.976,-.49,.149,.023,.003]],emerald)
  foil(wing,[[.058,.217,-.046,.052,.014],[.298,.085,-.035,.042,.009],[.85,-.321,.012,.023,.004]],silver)
  for(let k=0;k<3;k++)blob(wing,white,-.174-.058*k,-.046+.014*k,.27+.14*k,.068,.011,.012)
  foil(wing,[[0,-.906,.397,.23,.017],[.324,-1.067,.405,.083,.008],[.343,-1.083,.41,.054,.004]],white)
  box(wing,white,-.557,.043,.116,.195,.03,.126)
  const nac=group(wing,-.54,.054,.168);nac.scale.set(.95,.83,.83)
  jetBody(nac,[[-.196,.039,0],[-.14,.06,0],[-.07,.076,0],[.064,.077,0],[.116,.073,0]],emerald)
  jetBody(nac,[[-.228,.036,0],[-.192,.044,0],[-.166,.052,0]],ink)
  const lip=ring(nac,silver,.066,.0085);lip.rotation.y=pi/2;lip.position.x=.115
  blob(nac,0x081520,.112,0,0,.001,.064,.064)
  blob(nac,0x788593,.113,0,0,.018,.015,.015)
  for(let j=0;j<15;j++){
   let q=group(nac,.114);q.rotation.x=j*tau/15
   box(q,0x485360,0,.039,0,.002,.045,.004,.001).rotation.x=.21
  }
  blob(wing,flat(s===1?0xff4433:0x68fdef),-.49,.149,.975,.009)
 }
 return jet
}
const jet=airliner()
function makeSUV(){
 const car=group(scene)
 const tire=0x10131b
 box(car,0xff9524,0,0,0,1.86,.46,.816,.113)
 box(car,ink,-.12,.292,0,1.27,.46,.746,.14)
 box(car,0xffa629,-.12,.5,0,1.116,.081,.73,.04)
 for(let s of [-1,1]){
  for(let x of [.576,-.568]){
   const wheel=group(car,x,-.182,s*.365)
   for(let [r,h,m] of [[.217,.143,tire],[.146,.149,0xcddced],[.10,.157,teal],[.044,.166,silver]]){
    mesh(wheel,new T.CylinderGeometry(r,r,h,40),m).rotation.x=pi/2
   }
  }
  for(let x of [-.62,-.187,.375])box(car,0xff9a2a,x,.303,s*.369,.045,.346,.027).rotation.z=x*.55
  box(car,ivory,.894,.055,.28*s,.107,.098,.186)
  box(car,ink,-.105,.566,s*.256,1.06,.049,.048)
  box(car,tire,.354,.161,s*.436,.12,.088,.111)
 }
 box(car,ink,.917,-.026,0,.064,.208,.375)
 box(car,tire,0,-.207,0,1.937,.092,.823)
 box(car,0x136050,-.22,.68,0,.666,.208,.579,.062)
 for(let x of [-.421,-.032])box(car,ink,x,.686,0,.051,.219,.588)
 return car
}
function makeBMW(){
 const body=group(scene),black=0x0b1120,glass=0x102634
 box(body,black,0,-.165,0,1.94,.09,.79,.04)
 box(body,white,0,-.006,0,2,.372,.848,.115)
 box(body,white,.59,.138,0,.772,.131,.777,.058).rotation.z=-.064
 // Tapered cabin with sloping windshield and rear glass.
 const vertices=[],faces=[]
 for(const [x,y,width] of [[-.778,.153,.369],[-.405,.412,.309],[.101,.415,.302],[.461,.167,.375]]){
  for(const [dy,z] of [[.132,-.382],[y,-width],[y,width],[.132,.382]])vertices.push(x,dy,z)
 }
 for(let k=0;k<12;k+=4)for(let i=k;i<k+3;i++)faces.push(i,i+1,i+4,i+4,i+1,i+5)
 const shell=new T.BufferGeometry()
 shell.setAttribute('position',new T.Float32BufferAttribute(vertices,3));shell.setIndex(faces);shell.computeVertexNormals()
 mesh(body,shell,new T.MeshStandardMaterial({color:glass,side:T.DoubleSide,roughness:.18}))
 box(body,white,-.155,.421,0,.562,.056,.653,.026)
 box(body,black,.98,-.112,0,.045,.104,.67,.02)
 for(const s of [-1,1]){
  for(const x of [-.628,.633]){
   const wheel=group(body,x,-.153,.372*s)
   for(const [r,w,c] of [[.191,.142,black],[.132,.15,silver],[.105,.16,0x243141],[.042,.165,0x168bff]])
    mesh(wheel,new T.CylinderGeometry(r,r,w,32),c).rotation.x=pi/2
   for(let a=0;a<5;a++)box(wheel,silver,0,0,.081*s,.213,.015,.007,.003).rotation.z=a*pi/5
  }
  box(body,white,-.572,.297,s*.342,.466,.052,.055).rotation.z=.607
  box(body,white,.281,.298,s*.34,.464,.042,.048).rotation.z=-.621
  box(body,black,-.156,.28,s*.352,.047,.294,.035).rotation.x=-s*.219
  box(body,white,.304,.213,s*.431,.118,.064,.128)
  box(body,black,1,.044,s*.098,.04,.189,.174,.019)
  for(let k=-1;k<=1;k++)box(body,silver,1.022,.045,s*.098+.04*k,.008,.15,.008,.002)
  box(body,ink,.952,.104,s*.288,.078,.098,.219,.026)
  box(body,flat(0xd4f5ff),.987,.116,s*.293,.018,.042,.182,.008)
  box(body,flat(0xff230f),-.983,.072,s*.278,.045,.081,.23,.016)
 }
 blob(body,black,.895,.19,0,.051,.01,.051)
 for(let i=0;i<4;i++)mesh(body,new T.CircleGeometry(.041,10,i*pi/2,pi/2),flat(i%2?0xf4fbff:0x0072df),.895,.202,0).rotation.x=-pi/2
 return body
}
const car=makeSUV(),bmw=makeBMW(),earth=group(scene)
const surfaceGL=new T.ShaderMaterial({
 uniforms:{coast:{value:null},terrain:{value:null},clouds:{value:null},time:{value:0}},
 vertexShader:`varying vec3 norm;varying vec2 st;
 void main(){norm=normalMatrix*normal;st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D terrain,clouds,coast;uniform float time;
 varying vec3 norm;varying vec2 st;
 void main(){
  vec3 n=normalize(norm),light=normalize(vec3(-.72,.79,.59));
  float nd=dot(n,light),v=max(0.,n.z);
  vec3 relief=textureLod(terrain,st,.15).rgb;
  float level=dot(textureLod(terrain,st,2.2).rgb,vec3(.34,.48,.18));
  vec4 mask=texture2D(coast,st);
  float land=mask.r;
  float shore=textureLod(coast,st,3.2).r;
  float shallow=textureLod(coast,st,5.5).r;
  vec3 col=mix(vec3(.042,.243,.644),vec3(.065,.64,.868),.39+.32*cos(10.*st.y+1.6)+.25*nd);
  col=mix(col,vec3(.12,.827,.91),smoothstep(.04,.61,shallow)*.96);
  col=mix(col,vec3(.58,.968,1.),smoothstep(.048,.55,shore)*.96);
  vec3 terrainColor=mix(vec3(.12,.58,.411),vec3(.56,.798,.396),smoothstep(.11,.41,level));
  terrainColor=mix(terrainColor,vec3(.967,.784,.493),smoothstep(.37,.64,level));
  terrainColor=mix(terrainColor,vec3(.94,.99,1.),smoothstep(.71,.96,level));
  float detail=dot(relief,vec3(.34,.48,.18))-level;
  terrainColor+=.43*detail+.08*(relief.r-relief.b);
  terrainColor=mix(vec3(1.,.876,.627),terrainColor,smoothstep(.44,.8,shore));
  terrainColor=mix(terrainColor,vec3(.09,.27,.31),mask.b*.24);
  vec3 base=texture2D(terrain,st).rgb;
  vec3 hills=base*vec3(1.06,1.065,1.08)+vec3(.052,.062,.066);
  terrainColor=mix(terrainColor,hills,.84);
  terrainColor=mix(terrainColor,vec3(.92,.91,.86),mask.b*.53);
  col=mix(vec3(.035,.089,.208),vec3(.14,.36,.61),.22+.23*nd+shallow*.82);
  col+=base.b*.12;
  col=mix(col,terrainColor,smoothstep(.20,.78,land));
  vec2 wind=st+vec2(.00043*time,0.);
  float c=textureLod(clouds,wind,1.85).r;
  col=mix(col,vec3(.93,.986,1.),.13*smoothstep(.32,.94,c));
  col*=.81+.27*smoothstep(-.48,.87,nd);
  float spec=pow(max(0.,dot(n,normalize(light+vec3(0.,0.,1.)))),36.);
  col+=spec*(1.-land)*vec3(.14,.13,.12);
  col+=vec3(.015,.057,.13)*(1.-v);
  col=mix(col,vec3(.3,.71,1.),pow(1.-v,3.)*.49);
  col+=vec3(.19,.26,.40)*pow(1.-v,12.);
  gl_FragColor=vec4(col,1.);
 }`
})
const orb=mesh(earth,new T.SphereGeometry(1.01,480,300),surfaceGL);orb.rotation.y=-pi/2

return {jet,earth,car,bmw,surfaceGL}
}
