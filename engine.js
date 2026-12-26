/* 3D model. Axes: +z = front of truck, +x = driver side, +y = up. */
{
const wait=document.getElementById('wait'),stage=document.getElementById('stage');
let R=null;
try{if(!window.THREE)throw 0;R=new THREE.WebGLRenderer({antialias:true,alpha:true})}
catch(e){wait.textContent='The 3D view couldn’t load here. Every part, every repair and the EGR valve still work in the panel.'}
if(R){
const T=THREE;T.ColorManagement.legacyMode=false;const V=(x,y,z)=>new T.Vector3(x,y,z);
R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.1;
R.shadowMap.enabled=true;R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=true;R.shadowMap.type=T.PCFSoftShadowMap;
document.getElementById('gl').append(R.domElement);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,1,.1,200),ctl=new T.OrbitControls(cam,stage.querySelector('canvas'));
ctl.enableDamping=true;ctl.dampingFactor=.12;ctl.minDistance=2.500;ctl.maxDistance=60;ctl.maxPolarAngle=1.95;
const pm=new T.PMREMGenerator(R);scene.environment=pm.fromScene(new T.RoomEnvironment(),.04).texture;
const sun=new T.DirectionalLight(0xfff4e6,1.900);sun.position.set(-8,18,11);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:1,far:44});sun.shadow.bias=-.0008;sun.shadow.normalBias=.03;scene.add(sun);

/* ---------- the engine ----------
   Scale: 1 unit = 66.7 mm. From the service manual: 95 mm bore, 105 mm stroke, 95 mm head thickness, 90 degree V.
   Cylinder spacing (113 mm) was measured off the head gasket drawing against the 95 mm bore. The intake outline, its 16 bolts,
   the air inlet, EGR valve bore and IAT2 port are traced from the manifold plan drawing. Everything else is placed by eye from the manual's photos. */
const LOOK={oilc:[0xd99a12,.15,.35],coolc:[0x1f8fff,.1,.4],alu:[0x969fa2,.7,.5],alu2:[0x7d878a,.66,.56],iron:[0x3b4346,.4,.72],black:[0x1b1f21,.12,.52],plast:[0x262b2d,.04,.7],rub:[0x17191a,0,.85],steel:[0xd8dddd,.95,.25],rust:[0x6b5346,.4,.8],hot:[0x7b6f66,.6,.62],wrap:[0xa8a294,.1,.95],hose:[0x2458a8,.05,.6],brass:[0xc9a24a,.8,.35],bolt:[0xe3e8e8,.9,.3],dark:[0x0b0e0f,.1,.9],yel:[0xf2c230,.05,.6],grn:[0x1f6b4a,.05,.6],gas:[0x9a3b20,.05,.8]};
const P={};let cur=null,STEM=null;
function noise(rust){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),d=x.createImageData(128,128);let q=11;const r=()=>(q=(q*16807)%2147483647)/2147483647;for(let i=0;i<16384;i++){const v=rust?170+r()*85:110+r()*70;d.data.set(rust?[v,v*.9,v*.82,255]:[v,v,v,255],i*4)}x.putImageData(d,0,0);if(rust){for(let i=0;i<60;i++){x.fillStyle=`rgba(${120+r()*70|0},${85+r()*45|0},${60+r()*35|0},.14)`;x.beginPath();x.arc(r()*128,r()*128,4+r()*14,0,7);x.fill()}}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rust?.8:2.4,rust?.8:2.4);return t}
const CAST=noise(0),RUST=noise(1);RUST.encoding=T.sRGBEncoding;
function part(k,fn){const g=new T.Group();g.name=k;scene.add(g);cur=P[k]=P[k]||{k,g:[],mats:{},op:1,to:1,glow:0,glowTo:0,lift:0,liftTo:0};cur.g.push(g);fn(g);bake(g);return g}
function M(n){const m=cur.mats;if(!m[n]){const l=LOOK[n],o={color:l[0],metalness:l[1],roughness:l[2],emissive:0xff3b12,emissiveIntensity:0,envMapIntensity:.62,side:n==='dark'?T.DoubleSide:T.FrontSide};if(/^(alu|alu2|iron|rust|hot|wrap)$/.test(n)){o.bumpMap=CAST;o.bumpScale=n==='wrap'?.03:.012}if(n==='rust'||n==='hot')o.map=RUST;m[n]=new T.MeshStandardMaterial(o)}return m[n]}
function add(g,geo,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){const o=new T.Mesh(geo,M(m));o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=o.receiveShadow=true;o.userData.k=cur.k;g.add(o);return o}
/* one mesh per material per part keeps phones fast */
function bake(g){g.updateMatrixWorld(true);const by=new Map(),kill=[];g.traverse(o=>{if(!o.isMesh||o.isInstancedMesh)return;let a=o;while(a&&a!==STEM)a=a.parent;if(a)return;const q=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();q.applyMatrix4(o.matrixWorld);if(!by.has(o.material))by.set(o.material,[]);by.get(o.material).push(q);kill.push(o)});
 kill.forEach(o=>o.parent.remove(o));for(const[m,L]of by){const n=L.reduce((s,q)=>s+q.attributes.position.count,0),b=new T.BufferGeometry();for(const[a,w]of[['position',3],['normal',3],['uv',2]]){const f=new Float32Array(n*w);let i=0;for(const q of L){f.set(q.attributes[a].array,i);i+=q.attributes[a].array.length}b.setAttribute(a,new T.BufferAttribute(f,w))}const o=new T.Mesh(b,m);o.castShadow=o.receiveShadow=true;o.userData.k=cur.k;g.add(o)}}
function ext(s,h,b=.04,seg=2,cs=6){const e=new T.ExtrudeGeometry(s,{depth:h-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelOffset:-b,bevelSegments:seg,curveSegments:cs});e.translate(0,0,-(h-2*b)/2);return e}
function rb(w,h,d,r=.1,b=.04){r=Math.min(r,w/2-.002,h/2-.002);b=Math.min(b,r*.95,d/2.2);const s=new T.Shape(),x=w/2,y=h/2;s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.absarc(x-r,-y+r,r,-Math.PI/2,0);s.lineTo(x,y-r);s.absarc(x-r,y-r,r,0,Math.PI/2);s.lineTo(-x+r,y);s.absarc(-x+r,y-r,r,Math.PI/2,Math.PI);s.lineTo(-x,-y+r);s.absarc(-x+r,-y+r,r,Math.PI,Math.PI*1.5);return ext(s,d,b)}
/* flat casting seen from above: points are [x,z], y is the middle */
function slab(pts,h,b=.05,hole){const s=new T.Shape();pts.forEach((q,i)=>i?s.lineTo(q[0],-q[1]):s.moveTo(q[0],-q[1]));if(hole)for(const c of hole){const p=new T.Path();p.absarc(c[0],-c[1],c[2],0,Math.PI*2,true);s.holes.push(p)}const e=ext(s,h,b,3,18);e.rotateX(-Math.PI/2);return e}
const uvs=(g,a,b)=>{const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*a,u.getY(i)*b);return g};
const cy=(a,b,h,n=28)=>uvs(new T.CylinderGeometry(a,b,h,n),6.283*Math.max(a,b),h);
const curve=p=>new T.CatmullRomCurve3(p.map(q=>V(...q)),false,'catmullrom',.5);
const tube=(p,r,seg=48,n=16)=>{const c=curve(p);return uvs(new T.TubeGeometry(c,seg,r,n,false),c.getLength(),6.283*r)};
/* a pipe with open, dark ends */
function pipe(g,p,r,m,seg=48){add(g,tube(p,r,seg,20),m);const c=curve(p);for(const e of[0,1]){const q=c.getPointAt(e),t=c.getTangentAt(e),o=add(g,new T.TorusGeometry(r*.93,r*.09,8,24),m,q.x,q.y,q.z);o.quaternion.setFromUnitVectors(V(0,0,1),t);const d=add(g,new T.CircleGeometry(r*.88,24),'dark',q.x,q.y,q.z);d.quaternion.copy(o.quaternion)}}
function ring(g,p,u,r,w,m,h=.05){const c=curve(p),q=c.getPointAt(u),t=c.getTangentAt(u),o=add(g,cy(r+h,r+h,w,30),m,q.x,q.y,q.z);o.quaternion.setFromUnitVectors(V(0,1,0),t);return o}
function bellows(g,p,a,b,r,n=9){const c=curve(p);for(let i=0;i<n;i++){const u=a+(b-a)*i/(n-1),q=c.getPointAt(u),o=add(g,new T.TorusGeometry(r*1.04,r*.11,7,24),'hot',q.x,q.y,q.z);o.quaternion.setFromUnitVectors(V(0,0,1),c.getTangentAt(u))}}
function volute(R0,r0,r1,n=70,m=16){const g=new T.TorusGeometry(R0,1,m,n,Math.PI*1.95),p=g.attributes.position,c=V(0,0,0),v=V(0,0,0);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const a=(i%(n+1))/n,th=a*Math.PI*1.95;c.set(Math.cos(th)*R0,Math.sin(th)*R0,0);v.sub(c).multiplyScalar(r0+(r1-r0)*a).add(c);p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();return g}
function bolts(g,list,s=.09,m='bolt',h=1.1){g.updateMatrixWorld(true);const im=new T.InstancedMesh(cy(s,s,s*h,6),M(m),list.length),o=new T.Object3D(),r0=scene.children.find(q=>{let a=g;while(a.parent&&a.parent!==scene)a=a.parent;return q===a});list.forEach((q,i)=>{o.position.set(q[0],q[1],q[2]);o.rotation.set(q[3]||0,0,q[4]||0);o.updateMatrix();im.setMatrixAt(i,o.matrix)});im.castShadow=true;im.userData.k=cur.k;g.add(im)}
function clamp(g,x,y,z,r,dir){const q=new T.Quaternion().setFromUnitVectors(V(0,0,1),V(...dir).normalize());add(g,new T.TorusGeometry(r,.075,8,40),'steel',x,y,z).quaternion.copy(q);const u=V(0,r+.09,0).applyQuaternion(q);add(g,rb(.2,.16,.24,.03,.02),'steel',x+u.x,y+u.y,z+u.z).quaternion.copy(q);const s=add(g,cy(.045,.045,.55,8),'bolt',x+u.x,y+u.y+.04,z+u.z);s.quaternion.copy(q).multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),Math.PI/2))}
const sub=(g,x,y,z,ry=0)=>{const o=new T.Group();o.position.set(x,y,z);o.rotation.y=ry;g.add(o);return o};
const DX=2.78,bank=(g,s)=>{const b=new T.Group();b.position.set(s*DX,1,0);b.rotation.z=-s*Math.PI/4;g.add(b);return b};
const PX=(x,y)=>[(511.5-y)*.010845,(x-386)*.010845]; // manual plan drawing pixels -> [x,z]
const ZC={'-1':[-2.67,-.98,.71,2.40],'1':[-2.40,-.70,.99,2.68]},LEG=2.42;

part('block',g=>{
 const s=new T.Shape();[[-3.84,-.06],[-1.72,2.06],[-1.5,1.3],[-1.3,.1],[1.3,.1],[1.5,1.3],[1.72,2.06],[3.84,-.06],[3.1,-1.3],[2.75,-3.0],[-2.75,-3.0],[-3.1,-1.3]].forEach((q,i)=>i?s.lineTo(...q):s.moveTo(...q));
 add(g,ext(s,7.7,.05),'iron',0,0,0);
 for(const sd of[-1,1]){for(let i=0;i<5;i++)add(g,rb(.16,1.7,.22,.05),'iron',sd*3.0,-1.7,-3.4+i*1.7,0,0,sd*.13);for(const z of ZC[sd])add(g,cy(.36,.36,.14),'steel',sd*3.42,-.85,z,0,0,Math.PI/2-sd*.5);
  add(g,rb(.2,.35,7.4,.05),'iron',sd*2.85,-3.0,0);bolts(g,[-3.2,-1.9,-.6,.7,2,3.3].map(z=>[sd*3.02,-3.0,z,0,Math.PI/2]),.1);
  add(g,slab([[sd*1.2,3.7],[sd*1.62,3.7],[sd*1.62,-3.7],[sd*1.2,-3.7]],.12,.03),'iron',0,1.26,0)}
 add(g,slab([[-1.35,3.8],[1.35,3.8],[1.35,3.45],[-1.35,3.45]],1.2,.04),'iron',0,.75,0);add(g,slab([[-1.35,.62],[1.35,.62],[1.35,.4],[-1.35,.4]],1.15,.04),'iron',0,.72,0);
});
part('heads',g=>{for(const sd of[-1,1]){const b=bank(g,sd);add(b,rb(3.02,1.425,7.65,.08,.05),'iron',0,.72,0);
  for(const z of ZC[sd]){add(b,rb(.35,.85,.95,.12),'iron',sd*1.55,.6,z);add(g,slab([[sd*2.02,z+.52],[sd*2.86,z+.52],[sd*2.86,z-.52],[sd*2.02,z-.52]],.75,.06),'iron',0,3.0,0);for(const d of[-.24,.24])add(g,cy(.2,.2,.02,20),'dark',sd*2.42,3.385,z+d)}
  add(g,slab([[sd*2.1,3.4],[sd*2.7,3.4],[sd*2.7,-3.4],[sd*2.1,-3.4]],.3,.05),'iron',0,3.05,0);
  add(b,rb(2.5,1.0,.12,.1),'iron',0,.72,3.86);bolts(b,[[-.9,.95,3.94,Math.PI/2],[.9,.95,3.94,Math.PI/2],[0,.4,3.94,Math.PI/2]],.15);
  add(b,rb(.8,1.9,.14,.2),'steel',sd*-.3,1.7,-3.95)}
});
part('covers',g=>{for(const sd of[-1,1]){const b=bank(g,sd);add(b,rb(2.86,.36,7.6,.08),'alu2',0,1.6,0);add(b,rb(2.62,.55,7.4,.2,.08),'black',0,2.02,0);add(b,rb(1.75,.42,6.9,.18,.08),'black',sd*.15,2.42,-.05);
  for(let i=0;i<8;i++)add(b,rb(1.5,.05,.09,.02,.01),'plast',sd*.15,2.64,-2.9+i*.82);
  const zb=[-3.35,-2,-.65,.7,2.05,3.35];for(const z of zb)for(const q of[-1.32,1.32])add(b,cy(.15,.17,.2,16),'black',q,1.85,z);bolts(b,zb.flatMap(z=>[[-1.32,1.98,z],[1.32,1.98,z]]),.09);
  for(const z of ZC[sd]){add(b,cy(.17,.19,.26,18),'plast',-sd*1.12,2.4,z+.3);add(b,cy(.1,.1,.3,12),'plast',-sd*1.16,2.6,z+.3)}
  add(b,tube([[-sd*1.2,2.68,-3.2],[-sd*1.25,2.74,-1.6],[-sd*1.2,2.7,0],[-sd*1.25,2.74,1.6],[-sd*1.2,2.68,3.3]],.1,60,10),'plast')}
});
part('ccv',g=>{const b=bank(g,1);add(b,rb(1.25,.42,1.7,.2),'black',-.1,2.75,1.6);add(b,cy(.26,.3,.35,20),'black',-.35,3.05,1.35);add(g,tube([[4.05,4.1,1.35],[3.85,4.55,1.4],[3.2,4.75,1.6],[2.55,4.6,1.9]],.19,30),'rub')});
part('oilfill',g=>{const b=bank(g,-1);add(b,cy(.42,.46,.4,24),'black',.25,2.75,-1.2);add(g,tube([[-4.65,3.15,-1.2],[-4.85,3.6,-1.15],[-4.85,4.25,-1.1]],.28,24),'black');add(g,cy(.44,.44,.32,28),'black',-4.85,4.42,-1.1);add(g,cy(.36,.36,.03,28),'yel',-4.85,4.59,-1.1);add(g,rb(.6,.12,.14,.04),'black',-4.85,4.63,-1.1)});
part('exman',g=>{for(const sd of[-1,1]){const b=bank(g,sd),x=sd*1.98,z1=ZC[sd][3]+.35;add(b,tube([[x-sd*.25,.62,z1],[x,.6,z1-.35],[x,.55,0],[x,.5,-2.6],[x-sd*.05,.4,-3.35]],.33,60),'rust');
  for(const z of ZC[sd]){add(b,rb(.14,.95,.72,.2),'rust',sd*1.68,.62,z);add(b,cy(.26,.3,.42),'rust',sd*1.84,.6,z,0,0,Math.PI/2);bolts(b,[[sd*1.8,.98,z,0,Math.PI/2],[sd*1.8,.26,z,0,Math.PI/2]],.09)}
  add(b,cy(.5,.5,.16,26),'rust',x-sd*.05,.4,-3.42,Math.PI/2)}
});
const XP=[[-4.42,.2,-3.45],[-4.15,.32,-3.95],[-3.3,1.1,-4.35],[-2.2,2.05,-4.5],[-1.0,3.05,-4.4],[.3,3.95,-4.05],[1.2,4.4,-3.45],[1.45,4.35,-2.85],[1.1,4.05,-2.25]],XD=[[4.42,.2,-3.45],[4.15,.35,-3.95],[3.25,1.05,-4.35],[2.85,1.9,-4.45],[2.85,3.2,-4.2],[2.65,4.15,-3.7],[2.1,4.45,-3.1],[1.5,4.3,-2.55]];
part('uppipes',g=>{add(g,tube(XP,.3,90),'hot');add(g,tube(XD,.32,80),'hot');for(const q of[XP,XD]){const o=ring(g,q,.03,.3,.14,'rust',.2)}
 bellows(g,XP,.2,.31,.3);bellows(g,XP,.6,.7,.3);bellows(g,XD,.4,.52,.32);ring(g,XP,.47,.3,.12,'steel',.12);
 bolts(g,[[-4.55,.62,-3.62,Math.PI/2],[-4.2,-.25,-3.62,Math.PI/2],[4.55,.62,-3.62,Math.PI/2],[4.2,-.25,-3.62,Math.PI/2]],.12,'bolt',3)});
part('egrleg',g=>{add(g,tube([[-1.72,2.42,-4.46],[-1.58,2.66,-4.25],[-1.5,2.75,-3.98],[-1.5,2.75,-3.78]],.24,24),'hot');add(g,cy(.36,.36,.1,28),'hot',-1.5,2.75,-3.8,Math.PI/2)});
part('hpop',g=>{add(g,slab([[-1.5,.55],[1.5,.55],[1.5,-3.2],[1.25,-3.8],[-1.25,-3.8],[-1.5,-3.2]],.2,.05),'alu',0,1.42,0);
 const o=[];for(let i=0;i<28;i++){const a=i/28*6.283;o.push([.05+Math.cos(a)*1.02,-2.35+Math.sin(a)*1.2])}add(g,slab(o,.62,.14),'alu',0,1.72,0);add(g,slab(o.map(q=>[(q[0]-.05)*.72+.05,(q[1]+2.35)*.72-2.35]),.2,.06),'alu2',0,2.06,0);
 add(g,cy(.3,.34,.7),'alu',.55,1.75,-3.55,Math.PI/2);add(g,cy(.26,.26,.4),'alu',.35,1.68,-.55);
 bolts(g,[[-1.3,1.55,.3],[1.3,1.55,.3],[-1.3,1.55,-1],[1.3,1.55,-1],[-1.3,1.55,-2.3],[1.3,1.55,-2.3],[-1.3,1.55,-3.3],[1.3,1.55,-3.3]],.1)});
part('ipr',g=>{add(g,cy(.24,.24,.35,6),'brass',.55,1.75,-3.98,Math.PI/2);add(g,cy(.23,.23,.62,24),'black',.55,1.75,-4.42,Math.PI/2);add(g,rb(.28,.3,.3,.05),'plast',.55,2.02,-4.45);add(g,cy(.13,.13,.6),'steel',.55,1.75,-3.6,Math.PI/2)});
part('screen',g=>{add(g,rb(1.7,.07,.8,.2,.02),'plast',-.2,.24,1.15);for(let i=0;i<8;i++)add(g,rb(.015,.02,.66,.005,.002),'brass',-.86+i*.19,.285,1.15);for(let i=0;i<5;i++)add(g,rb(1.5,.02,.015,.005,.002),'brass',-.2,.285,.87+i*.14)});
const PL=(a,b,c=.2)=>[[-a,b-c],[-a+c*.3,b-c*.3],[-a+c,b],[a-c,b],[a-c*.3,b-c*.3],[a,b-c],[a,-b+c],[a-c*.3,-b+c*.3],[a-c,-b],[-a+c,-b],[-a+c*.3,-b+c*.3],[-a,-b+c]],PORT=[[-.52,.86],[.52,.86],[-.52,-.86],[.52,-.86]];
/* the core: thin plates stacked, one port in each corner. oil ports driver side, coolant ports passenger side */
part('core',g=>{const o=sub(g,.05,0,2.2);for(let i=0;i<20;i++){const q=i%2?0:.035;add(o,slab(PL(.86-q,1.2-q),.032,.008),i%2?'steel':'alu2',0,.33+i*.043,0)}
 add(o,slab(PL(.84,1.18),.05,.015),'steel',0,1.21,0);
 PORT.forEach((q,i)=>{const oil=q[0]>0;add(o,cy(.25,.27,.05,32),'steel',q[0],1.25,q[1]);add(o,new T.TorusGeometry(.21,.035,10,32),oil?'oilc':'coolc',q[0],1.285,q[1],Math.PI/2);add(o,cy(.17,.17,.02,28),'dark',q[0],1.285,q[1])});
 for(let i=0;i<11;i++)add(o,rb(.9,.022,.045,.01,.004),'steel',0,1.245,-.5+i*.1)});
/* the same plates pulled apart: blue = coolant going to the back, gold = oil coming to the front */
part('plates',g=>{const o=sub(g,.05,0,2.2),arrow=(m,x,y,z,s)=>add(o,slab([[x,z+s*.2],[x+.17,z-s*.04],[x+.17,z-s*.16],[x,z+s*.06],[x-.17,z-s*.16],[x-.17,z-s*.04]],.03,.005),m,0,y,0);
 for(let i=0;i<5;i++){const y=.35+i*.72;add(o,slab(PL(.86,1.2),.045,.012),'steel',0,y,0);for(let k=0;k<13;k++)add(o,rb(1.3,.03,.04,.012,.004),'alu2',0,y+.035,-.6+k*.1);
  PORT.forEach(q=>{add(o,new T.TorusGeometry(.2,.03,8,28),'alu2',q[0],y+.03,q[1],Math.PI/2);add(o,cy(.16,.16,.056,24),'dark',q[0],y+.004,q[1])});
  if(i<4){const cool=i%2===1,m=cool?'coolc':'oilc',s=cool?-1:1,yy=y+.36;add(o,slab(PL(.8,1.14),.05,.015),m,0,yy,0);
   for(const x of[-.5,0,.5])for(const z of[-.75,-.25,.25,.75])if(!(i===1&&z>.3))arrow('bolt',x,yy+.045,z,s);
   if(i===1){let r=7;const R=()=>(r=(r*73+41)%997)/997;for(let k=0;k<46;k++){const z=1.05-R()*R()*.95;add(o,new T.IcosahedronGeometry(.05+R()*.07,0),'rust',-.7+R()*1.4,yy+.05,z,R()*3,R()*3)}}}}});
part('oilcooler',g=>{const o=sub(g,0,0,2.2);
 add(o,slab([[-1.42,1.4],[-1.25,1.58],[1.25,1.58],[1.42,1.4],[1.42,-1.4],[1.25,-1.58],[-1.25,-1.58],[-1.42,-1.4]],.18,.04),'alu',0,1.41,0);
 add(o,slab([[-1.2,1.35],[1.2,1.35],[1.2,-1.3],[-1.2,-1.3]],.42,.1),'alu',0,1.68,0);
 add(o,slab([[1.12,1.2],[.7,1.2],[.55,.2],[.0,-1.05],[.35,-1.2],[.75,-1.05],[1.0,.1]],.22,.06),'alu',0,1.96,0);add(o,slab([[.3,1.25],[-.25,1.25],[-.45,.3],[-.95,-.05],[-.75,-.35],[-.1,-.1],[.2,.5]],.2,.06),'alu',0,1.95,0);
 add(o,cy(.4,.44,.4,26),'alu',-.8,2.02,.62);add(o,rb(.24,.4,.24,.05),'alu',.1,1.85,1.5);
 bolts(o,[[-1.3,1.54,1.45],[-.5,1.54,1.5],[.5,1.54,1.5],[1.3,1.54,1.45],[-1.33,1.54,0],[1.33,1.54,0],[-1.3,1.54,-1.45],[-.45,1.54,-1.48],[.45,1.54,-1.48],[1.3,1.54,-1.45]],.11)});
const OF=[.68,2.85];
part('filters',g=>{const[x,z]=OF;
 add(g,slab([[x+.78,z+.2],[x+.55,z+.7],[x-.2,z+.75],[x-.75,z+.35],[-.85,z+.55],[-1.12,z+.2],[-1.05,z-.45],[-.6,z-.5],[-.35,z-.95],[.15,z-1.25],[.45,z-1.1],[x+.1,z-.75],[x+.6,z-.55]],.22,.05),'alu',0,2.22,0);
 add(g,cy(.77,.8,.26,40),'alu',x,2.38,z);add(g,cy(.7,.67,1.9,40),'alu2',x,3.4,z);for(let i=0;i<4;i++){const a=.6+i*1.571;add(g,cy(.13,.13,1.75,12),'alu2',x+Math.cos(a)*.72,3.3,z+Math.sin(a)*.72)}
 add(g,cy(.76,.72,.18,40),'alu2',x,4.4,z);add(g,cy(.76,.76,.42,40),'black',x,4.7,z);for(let i=0;i<20;i++){const a=i/20*6.283;add(g,rb(.05,.36,.09,.015,.008),'black',x+Math.cos(a)*.765,4.7,z+Math.sin(a)*.765,0,-a,0)}
 add(g,cy(.5,.75,.2,40),'black',x,5.0,z);add(g,cy(.31,.31,.24,6),'black',x,5.2,z);
 bolts(g,[[-.95,2.36,z+.35],[-.9,2.36,z-.3],[.0,2.36,z-1.1]],.09)});
part('eot',g=>{for(const q of[[-.1,2.1],[.25,1.75]]){add(g,cy(.14,.14,.22,6),'brass',q[0],2.42,q[1]);add(g,cy(.15,.13,.32,16),'plast',q[0],2.66,q[1]);add(g,rb(.2,.2,.26,.04),'plast',q[0],2.86,q[1])}});
part('fuelfilter',g=>{const x=1.62,z=4.12;add(g,cy(.46,.42,1.05,34),'alu2',x,4.75,z);add(g,rb(.75,.5,.55,.08),'alu2',x-.05,4.35,z-.3);add(g,cy(.52,.52,.32,34),'black',x,5.35,z);add(g,cy(.34,.5,.14,34),'black',x,5.56,z);add(g,cy(.2,.2,.16,6),'black',x,5.7,z);for(let i=0;i<16;i++){const a=i/16*6.283;add(g,rb(.04,.28,.07,.012,.006),'black',x+Math.cos(a)*.525,5.35,z+Math.sin(a)*.525,0,-a,0)}
 add(g,tube([[1.35,4.35,3.75],[1.75,4.3,3.0],[1.72,4.32,1.0],[1.85,4.2,-1.2],[2.2,3.9,-3.6]],.075,50,10),'steel');add(g,tube([[1.2,4.5,4.35],[.5,4.45,4.75],[-.6,4.42,4.75],[-1.7,4.4,3.9],[-1.85,4.35,1.5],[-1.85,4.2,-1.8],[-2.3,3.85,-3.6]],.075,60,10),'steel');
 for(const q of[[1.28,4.4,3.85],[1.15,4.5,4.38]])add(g,cy(.13,.13,.22,6),'brass',...q,Math.PI/2)});
part('hose',g=>{add(g,tube([[-1.18,3.02,-3.05],[-.95,3.05,-2.75],[-.82,2.9,-2.1],[-.8,2.55,-1.3],[-.8,2.42,-.6]],.13,40,14),'alu');add(g,cy(.2,.2,.95,26),'alu2',-.8,2.42,-.1,Math.PI/2);for(const z of[-.52,.32])add(g,new T.TorusGeometry(.2,.035,8,24),'steel',-.8,2.42,z);add(g,tube([[-.8,2.42,.3],[-.8,2.4,.7],[-.8,2.25,1.05]],.17,16),'alu')});
part('egrcooler',g=>{const x=-1.5,y=2.75;add(g,rb(.84,.8,4.9,.12,.04),'steel',x,y,-.55);for(let i=0;i<3;i++)add(g,rb(.88,.035,4.8,.015,.006),'steel',x,y-.2+i*.2,-.55);for(const z of[-3.0,1.88])add(g,rb(.96,.92,.12,.14,.02),'steel',x,y,z);
 add(g,cy(.27,.46,.55,28),'steel',x,y,-3.32,-Math.PI/2);add(g,cy(.36,.36,.1,28),'steel',x,y,-3.62,Math.PI/2);clamp(g,x,y,-3.7,.34,[0,0,1]);
 add(g,tube([[x,y,1.9],[x,y,2.25],[x,y+.12,2.48],[x,y+.38,2.55]],.3,24),'alu2');add(g,slab([[x-.7,2.7],[x-.3,2.98],[x+.3,2.98],[x+.7,2.7],[x+.7,2.4],[x+.3,2.12],[x-.3,2.12],[x-.7,2.4]],.12,.03),'alu2',0,3.16,0);
 add(g,cy(.12,.12,.4),'brass',x+.3,y+.5,1.6);add(g,rb(.34,.14,.34,.05),'alu2',x-.1,y+.46,-1.9);bolts(g,[[x-.56,3.26,2.55],[x+.56,3.26,2.55]],.09)});
/* intake: outline and bolt positions straight from the plan drawing */
const IO=[[113,272],[125,240],[300,238],[670,238],[712,250],[757,278],[800,322],[832,368],[868,432],[905,462],[937,512],[905,566],[884,590],[852,640],[822,682],[790,722],[752,762],[702,785],[300,787],[95,785],[80,752],[84,698],[300,692],[560,684],[684,675],[712,657],[726,604],[728,562],[712,540],[708,512],[712,488],[730,440],[736,392],[718,364],[682,348],[400,338],[130,329],[113,316]].map(q=>PX(...q)),
 IF=[[668,238],[712,250],[757,278],[800,322],[832,368],[868,432],[905,462],[937,512],[905,566],[884,590],[852,640],[822,682],[790,722],[752,762],[702,785],[690,676],[712,657],[726,604],[728,562],[712,540],[708,512],[712,488],[730,440],[736,392],[718,364],[684,348]].map(q=>PX(...q)),
 IB=[[659,755],[90,715],[555,713],[500,752],[399,713],[345,753],[245,714],[190,755],[115,269],[683,310],[216,308],[272,269],[371,310],[428,269],[527,310],[584,269]].map(q=>PX(...q)),INL=PX(873,512),EV=PX(760,513),MAT=PX(607,733);
part('intake',g=>{add(g,slab(IO,.84,.24),'alu',0,3.82,0);add(g,slab(IF,.8,.22),'alu',0,3.3,0);
 for(const sd of[-1,1]){for(const z of ZC[sd])add(g,slab([[sd*(LEG-.42),z+.56],[sd*(LEG+.42),z+.56],[sd*(LEG+.42),z-.56],[sd*(LEG-.42),z-.56]],.14,.04),'alu2',0,3.45,0);
  for(const z of[-1.9,.9])for(const d of[-.28,.28])add(g,cy(.14,.16,.4,14),'alu',sd*2.98,3.95,z+d)}
 for(const[x,z]of IB)add(g,cy(.17,.21,.22,18),'alu',x,4.28,z);bolts(g,IB.map(q=>[q[0],4.45,q[1]]),.11);
 const[ix,iz]=INL;add(g,cy(.72,1.05,.5,40),'alu',ix,4.4,iz);const w=new T.CylinderGeometry(.67,.7,.62,40,1,true);add(g,w,'alu',ix,4.9,iz);add(g,new T.CylinderGeometry(.6,.6,.62,40,1,true),'dark',ix,4.9,iz);add(g,new T.TorusGeometry(.64,.05,10,44),'alu',ix,5.21,iz,Math.PI/2);add(g,cy(.6,.6,.02,36),'dark',ix,4.66,iz);
 const[ex,ez]=EV;add(g,slab([[-.62,ez+.42],[.18,ez+.5],[.62,ez+.42],[.62,ez-.42],[-.18,ez-.5],[-.62,ez-.42]],.3,.06),'alu',ex,4.3,0);add(g,cy(.33,.33,.02,30),'dark',ex,4.455,ez);
 add(g,tube([[-.3,3.62,ez-.15],[-.62,3.6,3.62],[-1.05,3.56,3.12],[-1.38,3.5,2.75],[-1.5,3.4,2.58]],.36,40),'alu');add(g,slab([[-2.18,2.7],[-1.8,2.98],[-1.2,2.98],[-.82,2.7],[-.82,2.4],[-1.2,2.12],[-1.8,2.12],[-2.18,2.4]],.14,.04),'alu',0,3.29,0);bolts(g,[[-2.02,3.4,2.55],[-.98,3.4,2.55]],.1);
 add(g,tube([[-1.2,3.5,2.15],[-.85,3.45,2.75],[-.45,3.35,3.5]],.2,24),'alu');
 for(const q of[[757,414],[823,414],[826,618]]){const p=PX(...q);add(g,cy(.14,.17,.34,16),'alu',p[0],4.35,p[1])}add(g,slab([PX(183,632),PX(234,632),PX(240,694),PX(183,694)],.16,.04),'alu',0,3.75,0);
 add(g,cy(.24,.26,.1,22),'alu2',MAT[0],4.26,MAT[1])});
part('iat2',g=>{const[x,z]=MAT;add(g,cy(.17,.17,.18,6),'brass',x,4.38,z);add(g,cy(.13,.13,.34,14),'plast',x,4.62,z);add(g,rb(.22,.2,.36,.04),'plast',x,4.76,z-.05)});
part('egrvalve',g=>{const[x,z]=EV;add(g,rb(1.35,.18,.72,.14,.03),'alu2',x,4.55,z);add(g,rb(.86,.55,.8,.1),'alu2',x,4.9,z);add(g,cy(.45,.45,.2,34),'alu2',x,5.26,z);add(g,cy(.42,.42,.5,34),'black',x,5.58,z);for(let i=0;i<16;i++){const a=i/16*6.283;add(g,rb(.06,.62,.12,.02,.01),'black',x+Math.cos(a)*.42,5.56,z+Math.sin(a)*.42,0,-a,0)}
 add(g,cy(.32,.42,.12,34),'black',x,5.88,z);add(g,cy(.13,.13,.1,18),'plast',x,5.97,z);add(g,rb(.34,.28,.55,.05),'plast',x-.05,5.75,z-.5);
 bolts(g,[[x+.52,4.7,z+.18],[x-.52,4.7,z-.18]],.1,'bolt',1.6);add(g,cy(.31,.31,.08,28),'rub',x,4.38,z);for(const y of[4.2,3.72,3.28])add(g,new T.TorusGeometry(.29,.05,8,28),y>4?'steel':'rub',x,y,z,Math.PI/2);for(let i=0;i<4;i++)add(g,cy(.045,.045,1.2,8),'steel',x+Math.cos(i*1.571+.6)*.29,3.8,z+Math.sin(i*1.571+.6)*.29)});
part('stem',g=>{const st=STEM=new T.Group();g.add(st);const[x,z]=EV;add(st,cy(.05,.05,1.2,12),'steel',x,3.85,z);add(st,cy(.27,.16,.09,28),'steel',x,3.7,z);add(st,cy(.27,.16,.09,28),'steel',x,3.28,z)});
part('pedestal',g=>{add(g,slab([[-.75,.3],[1.25,.3],[1.4,-.3],[1.0,-1.5],[.2,-1.7],[-.6,-1.1]],.18,.05),'alu2',0,2.1,0);for(const q of[[.75,2.55,0,.2],[-.4,2.55,-1.05,-.15],[1.05,2.5,-1.0,.1]]){add(g,rb(.34,.95,.4,.08),'alu2',q[0],q[1],q[2],0,.6,q[3]);add(g,cy(.2,.2,.2,18),'alu2',q[0],3.02,q[2])}
 add(g,cy(.21,.21,.75,24),'steel',.32,2.55,-.5);for(const y of[2.3,2.85])add(g,new T.TorusGeometry(.21,.035,8,24),'rub',.32,y,-.5,Math.PI/2);bolts(g,[[-.6,2.24,.1],[1.1,2.24,.1],[.9,2.24,-1.35],[.0,2.24,-1.4]],.11)});
/* turbo sits at about 40 degrees: air in toward the driver-side front, exhaust out toward the passenger-side rear */
const TA=.693,TC=[.29,4.1,-.33];
part('turbo',g=>{const o=sub(g,...TC,TA);
 add(o,volute(.86,.26,.5),'alu',0,0,.86,0,0,Math.PI*.62);add(o,cy(1.0,.85,.6,48),'alu',0,0,.86,Math.PI/2);add(o,cy(.62,.8,.4,44),'alu',0,0,1.3,Math.PI/2);add(o,new T.CylinderGeometry(.6,.6,.36,44,1,true),'alu',0,0,1.62,Math.PI/2);add(o,new T.CylinderGeometry(.53,.53,.5,44,1,true),'dark',0,0,1.56,Math.PI/2);add(o,new T.TorusGeometry(.565,.05,10,44),'alu',0,0,1.8);
 for(let i=0;i<12;i++){const a=i*.5236;add(o,rb(.4,.025,.2,.01,.004),'steel',Math.cos(a)*.26,Math.sin(a)*.26,1.36,.75,0,a)}add(o,cy(.09,.12,.24,6),'steel',0,0,1.42,Math.PI/2);add(o,cy(.5,.5,.02,40),'dark',0,0,1.24,Math.PI/2);
 for(let i=0;i<8;i++){const a=i*.785+.3;add(o,cy(.08,.08,.12,6),'bolt',Math.cos(a)*.92,Math.sin(a)*.92,.5,Math.PI/2)}
 add(o,cy(1.02,1.02,.16,48),'alu2',0,0,.42,Math.PI/2);add(o,cy(.62,.62,.7,36),'alu2',0,0,.05,Math.PI/2);add(o,rb(1.1,.7,.62,.12),'alu2',0,.62,.05);add(o,rb(.8,.7,.6,.12),'alu2',0,-.7,.05);
 add(o,cy(.3,.3,2.1,30),'alu2',.35,.98,.08,0,0,Math.PI/2);add(o,cy(.34,.34,.16,30),'alu',1.42,.98,.08,0,0,Math.PI/2);add(o,cy(.2,.2,.08,6),'steel',1.52,.98,.08,0,0,Math.PI/2);
 add(o,cy(1.18,1.18,.2,50),'hot',0,0,-.38,Math.PI/2);add(o,volute(.86,.3,.52),'hot',0,0,-.86,0,0,-Math.PI*.12);add(o,cy(.8,.9,.62,48),'hot',0,0,-.8,Math.PI/2);add(o,cy(.62,.85,.4,44),'hot',0,0,-1.25,Math.PI/2);add(o,new T.CylinderGeometry(.56,.6,.36,40,1,true),'hot',0,0,-1.58,Math.PI/2);clamp(o,0,0,-1.76,.6,[0,0,1]);
 for(let i=0;i<10;i++){const a=i*.628;add(o,cy(.07,.07,.14,6),'bolt',Math.cos(a)*1.1,Math.sin(a)*1.1,-.26,Math.PI/2)}
 pipe(o,[[-.05,.88,.86],[-.6,.92,.88],[-1.2,.88,.95],[-1.65,.86,1.0]],.4,'alu',30);
 add(o,tube([[.3,-.72,-.86],[1.05,-.4,-.95],[1.8,-.06,-.93]],.36,24),'hot');add(o,new T.SphereGeometry(.51,24,18),'hot',.86*Math.cos(1.83*Math.PI),.86*Math.sin(1.83*Math.PI),-.86);clamp(g,1.09,4.05,-2.2,.42,[.77,.1,-.64]);
 add(g,tube([[-.28,2.35,2.05],[-.36,3.2,1.95],[-.62,4.1,1.35],[-.5,5.1,.6],[-.05,5.45,.05],[.2,5.2,-.25]],.075,60,10),'steel');add(g,rb(.3,.1,.42,.04),'steel',-.28,2.36,2.0);add(g,rb(.36,.1,.3,.04),'steel',.22,5.12,-.28);bolts(g,[[-.28,2.46,1.86]],.09)});
part('vgtv',g=>{const o=sub(g,...TC,TA);add(o,cy(.19,.19,.5,22),'black',-.62,1.12,.1,0,0,1.1);add(o,rb(.3,.26,.3,.05),'plast',-.95,1.32,.1);add(o,cy(.23,.23,.12,22),'steel',-.38,1.0,.1,0,0,1.1)});
const DP=[[-.87,4.1,-1.73],[-1.12,4.1,-2.03],[-1.45,4.08,-2.42],[-1.95,3.85,-3.4],[-2.15,3.1,-4.6],[-2.2,1.6,-5.35],[-2.2,-.8,-5.6]];
part('downpipe',g=>{pipe(g,DP,.52,'hot',60)});
part('ficm',g=>{const b=bank(g,1);add(b,rb(1.9,.12,3.0,.1),'steel',.15,2.86,-1.55);add(b,rb(1.85,.4,2.75,.08),'alu2',.15,3.15,-1.55);for(let i=0;i<12;i++)add(b,rb(1.6,.13,.06,.02,.01),'alu2',.15,3.38,-2.72+i*.21);for(const z of[-2.35,-1.55,-.75])add(b,rb(.32,.3,.6,.05),'plast',-.92,3.18,z);bolts(b,[[-.68,3.4,-2.8],[1.0,3.4,-2.8],[-.68,3.4,-.3],[1.0,3.4,-.3]],.09);
 add(g,tube([[4.35,4.0,-2.35],[4.0,4.35,-1.6],[3.7,4.45,-.7],[3.55,4.35,.3]],.17,30,12),'plast');add(g,tube([[3.55,4.35,.3],[3.35,4.35,1.2],[2.9,4.6,2.8],[2.7,4.5,3.9],[2.75,3.5,4.4],[2.9,2.2,4.5]],.13,50,12),'plast')});
part('icp',g=>{const b=bank(g,-1);add(b,cy(.42,.46,.16,30),'black',-.55,2.62,2.75);add(b,cy(.22,.22,.24,6),'brass',-.55,2.8,2.75);add(b,cy(.16,.16,.26),'steel',-.55,3.0,2.75);add(b,cy(.19,.19,.34),'black',-.55,3.22,2.75);add(b,rb(.26,.22,.4,.04),'plast',-.55,3.36,2.62)});
part('alt',g=>{const x=-2.75,y=4.75,z=5.45;add(g,cy(.96,.96,.55,44),'alu',x,y,z,Math.PI/2);for(const e of[1,-1]){add(g,cy(e>0?.72:.96,e>0?.96:.72,.26,44),'alu2',x,y,z+e*.4,Math.PI/2);for(let i=0;i<20;i++){const a=i*.314;add(g,rb(.3,.09,.05,.025,.008),'dark',x+Math.cos(a)*.68,y+Math.sin(a)*.68,z+e*.52,0,0,a)}}for(let i=0;i<26;i++){const a=i*.2417;add(g,rb(.03,.07,.5,.01,.005),'dark',x+Math.cos(a)*.965,y+Math.sin(a)*.965,z,0,0,a)}
 add(g,cy(.36,.36,.36,34),'black',x,y,z+.82,Math.PI/2);for(let i=0;i<5;i++)add(g,new T.TorusGeometry(.36,.018,6,34),'dark',x,y,z+.7+i*.06);add(g,cy(.14,.14,.44,6),'steel',x,y,z+.86,Math.PI/2);
 add(g,rb(2.3,.32,.4,.1),'alu2',x+.05,y-1.02,z-.2);add(g,rb(.5,1.6,.35,.1),'alu2',x+.75,y-1.75,z-.35,0,0,.3);add(g,rb(.34,.5,.34,.08),'alu2',x-.92,y+.2,z-.1);add(g,rb(.34,.5,.34,.08),'alu2',x+.92,y+.2,z-.1);bolts(g,[[x-.95,y+.5,z-.1],[x+.95,y+.5,z-.1],[x-.95,y-.85,z-.1]],.13);add(g,cy(.16,.16,.35),'rub',x-.35,y+.85,z-.55,.5)});
part('front',g=>{const s=new T.Shape();[[-2.0,2.5],[-1.2,2.95],[1.2,2.95],[2.0,2.5],[2.35,1.0],[2.1,-1.2],[2.3,-2.9],[-2.3,-2.9],[-2.1,-1.2],[-2.35,1.0]].forEach((q,i)=>i?s.lineTo(...q):s.moveTo(...q));add(g,ext(s,.55,.08),'alu2',0,0,4.12);
 add(g,cy(1.2,1.3,.35,44),'alu2',0,1.35,4.5,Math.PI/2);for(const q of[[-1.9,2.35],[1.9,2.35],[-2.1,.4],[2.1,.4],[-1.9,-1.0],[1.9,-1.0],[-.9,2.75],[.9,2.75]])add(g,cy(.15,.15,.75),'alu',q[0],q[1],4.15,Math.PI/2);
 bolts(g,[[-1.9,2.35,4.55,Math.PI/2],[1.9,2.35,4.55,Math.PI/2],[-2.1,.4,4.55,Math.PI/2],[2.1,.4,4.55,Math.PI/2],[-1.9,-1,4.55,Math.PI/2],[1.9,-1,4.55,Math.PI/2],[-.9,2.75,4.55,Math.PI/2],[.9,2.75,4.55,Math.PI/2]],.12);
 add(g,tube([[-1.2,2.55,4.6],[-.4,2.95,4.7],[.8,2.98,4.72],[1.85,2.75,4.75],[2.3,1.9,4.8]],.4,40),'alu2');pipe(g,[[-1.0,1.0,4.55],[-2.0,.75,4.7],[-3.1,.25,4.85],[-3.95,-.15,4.95]],.46,'alu2',30);
 add(g,slab([[-.75,3.05],[.75,3.05],[.75,3.0],[-.75,3.0]],.05,.01),'alu2',0,2.9,1.3);add(g,cy(.32,.36,.45),'alu2',-.45,2.98,4.3)});
part('ect',g=>{add(g,cy(.16,.16,.3,6),'brass',2.35,2.75,4.95,Math.PI/2);add(g,cy(.15,.15,.34),'plast',2.35,2.75,5.22,Math.PI/2)});
part('tstat',g=>{pipe(g,[[2.3,1.95,4.8],[2.4,1.1,4.85],[2.85,.2,4.9],[3.35,-.35,4.95]],.46,'alu2',30);const o=ring(g,[[2.4,1.1,4.85],[2.85,.2,4.9],[3.35,-.35,4.95]],.55,.46,.2,'alu',.16)});
part('pump',g=>{add(g,cy(1.32,1.32,.62,50),'black',0,1.35,4.98,Math.PI/2);for(let i=0;i<7;i++)add(g,new T.TorusGeometry(1.32,.025,6,50),'dark',0,1.35,4.76+i*.075);add(g,cy(1.12,1.12,.03,50),'plast',0,1.35,5.3,Math.PI/2);add(g,cy(.42,.42,.4,34),'steel',0,1.35,5.42,Math.PI/2);bolts(g,[0,1,2,3].map(i=>[Math.cos(i*1.571+.8)*.72,1.35+Math.sin(i*1.571+.8)*.72,5.35,Math.PI/2]),.12)});
part('damper',g=>{add(g,cy(1.68,1.68,.6,56),'black',0,-1.78,4.85,Math.PI/2);for(let i=0;i<6;i++)add(g,new T.TorusGeometry(1.68,.03,6,56),'dark',0,-1.78,4.66+i*.08);add(g,new T.TorusGeometry(1.35,.09,10,50),'rub',0,-1.78,5.13);add(g,cy(.75,.75,.2,40),'steel',0,-1.78,5.12,Math.PI/2);bolts(g,[0,1,2,3].map(i=>[Math.cos(i*1.571+.4)*.3,-1.78+Math.sin(i*1.571+.4)*.3,5.28,Math.PI/2]),.13)});
part('pan',g=>{add(g,rb(5.6,.55,7.6,.2),'black',0,-3.35,0);add(g,rb(4.4,1.75,3.5,.35,.12),'black',0,-4.4,-1.6);add(g,rb(4.2,.7,3.9,.3,.1),'black',0,-3.85,1.7);add(g,cy(.2,.2,.14,6),'bolt',1.2,-5.2,-1.6)});
part('flywheel',g=>{add(g,cy(2.95,2.95,.22,72),'steel',0,-1.78,-4.55,Math.PI/2);for(let i=0;i<90;i++){const a=i*.0698;add(g,rb(.1,.12,.2,.02,.01),'steel',Math.cos(a)*2.98,-1.78+Math.sin(a)*2.98,-4.5,0,0,a)}add(g,cy(.8,.8,.3,40),'steel',0,-1.78,-4.72,Math.PI/2);const s=new T.Shape();s.absarc(0,-1.78,3.45,0,Math.PI*2);const h=new T.Path();h.absarc(0,-1.78,3.12,0,Math.PI*2,true);s.holes.push(h);add(g,ext(s,.5,.05,2,48),'alu2',0,0,-4.25);add(g,rb(4.6,2.4,.35,.4),'alu2',0,.4,-4.02)});
part('pipes',g=>{const a=[[0,5.22,5.29],[.02,5.6,5.31],[.3,6.05,5.35],[.85,6.22,5.4],[1.5,6.24,5.42]];add(g,tube(a,.7,44,28),'alu');ring(g,a,.02,.7,.22,'steel',.05);add(g,cy(.2,.2,.5),'black',-.62,5.6,5.6,Math.PI/2);
 const b=[[1.45,6.24,5.42],[2.3,6.2,5.5]];ring(g,b,.5,.72,.95,'rub',.03);ring(g,b,.18,.75,.12,'steel',.04);ring(g,b,.82,.75,.12,'steel',.04);pipe(g,[[2.2,6.2,5.5],[3.2,5.95,5.62],[4.2,5.2,5.9],[4.8,3.9,6.3],[4.95,2.6,6.6]],.62,'plast',50);
 const h=[[-.98,4.98,1.6],[-1.5,5.05,2.0],[-2.1,5.12,2.4]];add(g,tube(h,.47,24,24),'hose');ring(g,h,.12,.47,.1,'steel',.05);ring(g,h,.9,.47,.1,'steel',.05);pipe(g,[[-1.95,5.1,2.3],[-3.0,5.2,2.8],[-4.2,4.9,3.4],[-5.0,4.0,4.3],[-5.25,2.6,5.4]],.5,'black',50)});
const IT=[[1.42,4.1,1.05],[1.8,4.3,1.5],[2.5,4.78,2.15],[3.5,5.1,2.85],[4.5,5.05,3.55],[5.3,4.75,4.3]];
part('inlet',g=>{add(g,tube(IT,.62,60,26),'rub');const c=curve(IT);for(let i=0;i<15;i++){const u=.36+i*.035,q=c.getPointAt(u),o=add(g,new T.TorusGeometry(.63,.05,8,30),'rub',q.x,q.y,q.z);o.quaternion.setFromUnitVectors(V(0,0,1),c.getTangentAt(u))}ring(g,IT,.04,.62,.14,'steel',.04);ring(g,IT,.96,.62,.14,'steel',.04);const e=add(g,cy(1.05,1.05,1.9,40),'plast',5.95,4.45,5.05);e.quaternion.setFromUnitVectors(V(0,1,0),V(.62,-.24,.75).normalize());for(let i=0;i<8;i++){const o=add(g,new T.TorusGeometry(1.06,.05,8,40),'plast',5.95+(i-3.5)*.145,4.45-(i-3.5)*.056,5.05+(i-3.5)*.175);o.quaternion.setFromUnitVectors(V(0,0,1),V(.62,-.24,.75).normalize())}});
/* inside parts, shown when picked */
part('rockers',g=>{for(const s of[-1,1]){const b=bank(g,s);
  for(const q of[-1.34,1.34])add(b,rb(.18,.42,7.6,.05),'alu',q,1.64,0);for(const q of[-3.72,3.72])add(b,rb(2.86,.42,.18,.05),'alu',0,1.64,q);
  bolts(b,[-3.35,-2,-.65,.7,2.05,3.35].flatMap(z=>[[-1.34,1.86,z],[1.34,1.86,z]]),.07);
  for(const z of ZC[s])for(const d of[-.42,.42]){const x=s*.62;
   add(b,rb(.5,.2,.3,.06),'alu2',-s*.42,1.62,z+d);add(b,rb(1.05,.15,.2,.06),'steel',s*.1,1.86,z+d,0,0,-s*.1);bolts(b,[[-s*.42,1.96,z+d]],.09);
   add(b,cy(.06,.06,.5,12),'steel',-s*.72,1.6,z+d);add(b,rb(.62,.09,.16,.04),'steel',x,1.76,z+d);
   for(const e of[-.21,.21]){for(let i=0;i<4;i++)add(b,new T.TorusGeometry(.13,.024,8,20),'steel',x+e,1.48+i*.065,z+d,Math.PI/2);add(b,cy(.1,.1,.04,16),'bolt',x+e,1.71,z+d)}}}});
part('injectors',g=>{for(const s of[-1,1]){const b=bank(g,s);for(const z of ZC[s]){add(b,cy(.2,.2,.95,20),'steel',0,1.75,z);add(b,cy(.15,.17,.8,20),'brass',0,.95,z);add(b,cy(.07,.09,.55,14),'steel',0,.3,z);add(b,rb(.42,.24,.24,.05),'plast',-s*.3,2.05,z);for(const y of[1.4,1.15,.75])add(b,new T.TorusGeometry(.18,.03,8,20),'rub',0,y,z,Math.PI/2)}}});
part('glow',g=>{for(const s of[-1,1]){const b=bank(g,s);for(const z of ZC[s]){add(b,cy(.05,.04,1.2,12),'steel',s*.75,.55,z+.2,0,0,s*.55);add(b,cy(.1,.1,.3,6),'brass',s*1.1,1.12,z+.2,0,0,s*.55);add(b,cy(.09,.09,.3,12),'plast',s*1.28,1.4,z+.2,0,0,s*.55)}add(b,tube([[s*1.4,1.5,-2.8],[s*1.45,1.55,0],[s*1.4,1.5,3.0]],.06,40,8),'plast')}});
part('rails',g=>{for(const s of[-1,1]){const b=bank(g,s);add(b,cy(.3,.3,6.9,32),'dark',0,2.34,0,Math.PI/2);for(const q of[-3.48,3.48])add(b,cy(.24,.24,.12,6),'steel',0,2.34,q,Math.PI/2);for(const z of ZC[s]){add(b,cy(.27,.27,.42),'dark',0,2.06,z);add(b,rb(.95,.12,.26,.05),'dark',0,2.16,z+.62)}bolts(b,ZC[s].flatMap(z=>[[-.4,2.25,z+.62],[.4,2.25,z+.62]]),.07);add(b,cy(.18,.18,1.7),'steel',-s*.95,1.2,-3.3);add(b,cy(.24,.24,.3,6),'steel',-s*.95,2.1,-3.3)}add(g,tube([[-1.9,2.2,-3.4],[-1.4,1.0,-3.75],[-.4,.7,-3.6],[.0,.9,-3.1]],.1,40,10),'steel');add(g,tube([[1.9,2.2,-3.4],[1.4,1.0,-3.75],[.5,.7,-3.6],[.0,.9,-3.1]],.1,40,10),'steel')});
part('pumpin',g=>{add(g,rb(1.5,.9,1.2,.2),'alu2',.05,.85,-2.3);add(g,cy(.55,.55,.35,30),'steel',.05,.9,-3.2,Math.PI/2);for(let i=0;i<22;i++){const a=i*.2856;add(g,rb(.1,.07,.33,.02,.01),'steel',.05+Math.cos(a)*.57,.9+Math.sin(a)*.57,-3.2,0,0,a)}add(g,cy(.2,.2,.45,6),'brass',.05,1.5,-2.5);add(g,cy(.27,.27,.7),'alu2',.55,1.35,-2.9,Math.PI/2)});
part('pistons',g=>{for(const s of[-1,1]){const b=bank(g,s);for(const z of ZC[s]){add(b,cy(.78,.78,.03,48),'steel',0,.012,z);add(b,cy(.725,.725,.03,48),'dark',0,.02,z);add(b,cy(.7,.7,.03,48),'alu',0,.028,z);add(b,cy(.42,.42,.03,40),'dark',0,.036,z);add(b,cy(.13,.2,.03,28),'alu2',0,.046,z)}bolts(b,ZC[s].flatMap(z=>[[-1.0,.03,z-.85],[1.0,.03,z-.85]]),.09,'dark',.5)}const ph=[0,1.571,4.712,3.142],R=.7875;for(const s of[-1,1]){const n=[s*.7071,.7071];ZC[s].slice().reverse().forEach((z,i)=>{const a=ph[i],cx=Math.sin(a)*R,cyy=-1.78+Math.cos(a)*R,al=cx*n[0]+(cyy+1.78)*n[1],h=al+Math.sqrt(2.65**2-Math.max(0,(cx-n[0]*al)**2+(cyy+1.78-n[1]*al)**2)),b=new T.Group();b.position.set(n[0]*h,-1.78+n[1]*h,z);b.rotation.z=-s*Math.PI/4;g.add(b);add(b,cy(.705,.705,1.0,36),'alu',0,.25,0);for(const y of[.62,.5,.36])add(b,new T.TorusGeometry(.705,.02,6,36),'dark',0,y,0,Math.PI/2);add(b,cy(.42,.5,.03,30),'dark',0,.755,0);
  const p=V(b.position.x,b.position.y,z),q=V(cx,cyy,z),m=p.clone().add(q).multiplyScalar(.5),o=add(g,rb(.36,p.distanceTo(q),.2,.08),'iron',m.x,m.y,m.z);o.quaternion.setFromUnitVectors(V(0,1,0),p.clone().sub(q).normalize());add(g,cy(.5,.5,.24,26),'iron',cx,cyy,z,Math.PI/2)})}});
part('crank',g=>{add(g,cy(.6,.6,7.9,34),'steel',0,-1.78,0,Math.PI/2);[2.54,.85,-.84,-2.53].forEach((z,i)=>{const a=[0,1.571,4.712,3.142][i],x=Math.sin(a)*.7875,y=Math.cos(a)*.7875;add(g,cy(.48,.48,.75,28),'steel',x,-1.78+y,z,Math.PI/2);for(const d of[-.48,.48])add(g,rb(1.35,2.5,.2,.5),'iron',-x*.35,-1.78-y*.35,z+d,0,0,-a)});add(g,cy(.25,.25,7.6,24),'steel',0,-.25,0,Math.PI/2);for(let i=0;i<16;i++)add(g,cy(.34,.34,.18,22),'steel',Math.cos(i*2.4)*.09,-.25+Math.sin(i*2.4)*.09,-3.3+i*.44,Math.PI/2);add(g,cy(.85,.85,.25,40),'steel',0,-.25,-3.85,Math.PI/2)});
/* extras for the loop and the delete view */
part('cap',g=>{const o=add(g,cy(.32,.32,.22,28),'bolt',-1.66,2.62,-4.28);o.quaternion.setFromUnitVectors(V(0,1,0),V(.3,.5,.8).normalize());add(g,slab([[-2.18,2.7],[-1.8,2.98],[-1.2,2.98],[-.82,2.7],[-.82,2.4],[-1.2,2.12],[-1.8,2.12],[-2.18,2.4]],.13,.03),'bolt',0,3.15,0)});
part('bypass',g=>{add(g,tube([[-.8,2.25,1.05],[-.8,2.5,.55],[-.95,2.75,.35],[-1.15,2.85,.7],[-1.22,3.0,1.5],[-1.2,3.3,2.15]],.15,50,14),'steel')});
part('ic',g=>{add(g,rb(8.4,2.3,.34,.08),'alu2',0,.9,7.6);for(let i=0;i<14;i++)add(g,rb(8.2,.05,.4,.02,.01),'alu',0,-.1+i*.155,7.6);for(const s of[-1,1])add(g,rb(.8,2.5,.6,.2),'alu',s*4.4,.9,7.6)});
part('gas',g=>{const[x,z]=EV;add(g,cy(.5,.5,.38,30),'gas',x,3.5,z);add(g,tube([[-1.5,3.0,2.55],[-1.4,3.45,2.72],[-1.05,3.54,3.12],[-.6,3.54,3.6],[-.15,3.52,z-.1]],.24,30),'gas')});
const MIR=p=>p.map(q=>[-q[0],q[1],q[2]]);
/* ---------- flow paths ---------- */
const EXP=[[-4.45,.22,2.7],[-4.48,.18,0],[-4.45,.15,-2.6],...XP],EXD=[[4.45,.22,2.9],[4.48,.18,0],[4.45,.15,-2.6],...XD],TUR=[[.75,3.75,-1.65],[.2,3.45,-1.0],[-.3,4.1,-1.0],[-.75,4.1,-1.55],...DP],
 EGR=[[-2.2,2.05,-4.5],[-1.75,2.42,-4.45],[-1.5,2.72,-4.0],[-1.5,2.75,-3.2],[-1.5,2.75,-1.5],[-1.5,2.75,1.7],[-1.5,3.0,2.45],[-1.38,3.45,2.75],[-1.05,3.54,3.12],[-.6,3.54,3.6],[-.05,3.5,EV[1]-.05]],
 LEGP=[[.55,3.85,4.5],[1.3,3.85,4.35],[2.1,3.84,3.7],[LEG,3.84,2.7],[LEG,3.84,-2.9]],
 COLD=[[4.95,2.6,6.6],[4.8,3.9,6.3],[4.2,5.2,5.9],[3.2,5.95,5.62],[2.2,6.2,5.5],[1.2,6.24,5.41],[.3,6.05,5.35],[.02,5.6,5.31],[0,4.9,5.29]],
 HOTA=[[5.95,4.45,5.05],...IT.slice().reverse(),[.95,4.1,.45],[.55,4.85,.35],[.1,5.0,.75],[-.45,4.98,1.2],[-.98,4.98,1.6],[-1.5,5.05,2.0],[-2.1,5.12,2.4],[-3.0,5.2,2.8],[-4.2,4.9,3.4],[-5.0,4.0,4.3],[-5.25,2.6,5.4]];
const PATH={
exhaust:[{c:[0xff4a1f,0xff4a1f],p:[...EXP,...TUR]},{c:[0xff4a1f,0xff4a1f],p:EXD},{c:[0xff4a1f,0xffb38a],p:EGR},{c:[0xffb38a,0xffb38a],p:[[0,3.85,EV[1]],...LEGP]},{c:[0xffb38a,0xffb38a],p:[[0,3.85,EV[1]],...MIR(LEGP)]}],
coolant:[{c:[0x1f8fff,0x5fc0ff],p:[[0,1.35,4.6],[.45,.95,4.1],[.35,.8,3.4],[.05,.75,2.2],[-.15,.8,1.15],[-.6,1.4,1.0],[-.8,2.25,1.05],[-.8,2.42,.5],[-.8,2.42,-.6],[-.8,2.55,-1.3],[-.82,2.9,-2.1],[-1.0,3.05,-2.8],[-1.4,2.85,-2.95],[-1.5,2.75,-2.2],[-1.5,2.75,1.4],[-1.25,3.3,2.05],[-.85,3.45,2.75],[-.45,3.35,3.5],[-.5,2.95,4.15],[-.3,2.2,4.4],[0,1.35,4.6]]}],
oil:[{c:[0xffb01f,0xffd77a],p:[[1.0,-1.6,4.0],[1.05,.4,3.8],[.95,1.9,3.35],[.7,1.98,2.4],[.35,1.9,1.15],[.2,1.0,1.0],[.05,.7,2.2],[.1,.9,3.2],[.35,1.9,3.4],[1.0,2.5,3.35],[1.3,3.2,2.85],[1.05,4.3,2.7],[.68,4.45,2.85],[.68,3.4,2.85],[.6,2.3,2.7],[.05,2.25,2.15],[-.28,2.35,2.05],[-.36,3.2,1.95],[-.62,4.1,1.35],[-.5,5.1,.6],[-.05,5.45,.05],[.2,5.2,-.25],[.3,4.1,-.35],[.32,2.6,-.5],[.32,1.7,-.55]]},{c:[0xffd77a,0xffd77a],p:[[.6,2.3,2.7],[-.1,1.95,3.3],[-1.05,.9,3.1],[-1.0,.3,2.0],[-.4,.3,1.1],[-.05,.6,-.2],[.05,.9,-1.7]]}],
air:[{c:[0xe8f4f6,0xffc7ad],p:HOTA},{c:[0xe8f4f6,0xe8f4f6],p:[...COLD,...LEGP]},{c:[0xe8f4f6,0xe8f4f6],p:[[0,4.9,5.29],[-.2,4.1,4.95],...MIR(LEGP)]}]};
/* A stream is a solid tube of fluid with arrows that travel along it and always face the camera. */
const RGB=h=>V((h>>16&255)/255,(h>>8&255)/255,(h&255)/255),INK={white:0x1f7f99,red:0xffe08a,tan:0xa32c08,blue:0xffffff,gold:0x7a4300,yellow:0x7a5a00};
const VS=`attribute vec3 tan;attribute float dist;varying float vU,vD;varying vec3 vN,vT,vP,vW;void main(){vU=uv.x;vD=dist;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 p=viewMatrix*w;vP=p.xyz;vN=normalMatrix*normal;vT=normalMatrix*tan;gl_Position=projectionMatrix*p;}`;
const FS=`uniform vec3 a,b,ink;uniform float ph,front,tail,per,clip,glow,al;varying float vU,vD;varying vec3 vN,vT,vP,vW;void main(){if(vU>front||vU<tail)discard;if(clip>.5&&(vW.z<1.6||vW.y<2.6))discard;
vec3 n=normalize(vN),e=normalize(-vP),sd=normalize(cross(normalize(vT),e));float side=abs(dot(n,sd)),t=fract((vD-ph)/per+side*.3),w=fwidth((vD-ph)/per)*1.2+.015;
float ar=smoothstep(0.,w,t-.05)*(1.-smoothstep(0.,w,t-.36))*(1.-smoothstep(.72,.86,side));float li=.62+.38*max(0.,dot(n,normalize(vec3(-.3,.8,.6))));li*=1.-.35*pow(side,3.);
vec3 c=mix(a,b,clamp(vU*1.25,0.,1.))*li*(1.+glow);c+=pow(max(0.,dot(n,normalize(vec3(-.2,.65,.75)))),24.)*.3;c=mix(c,ink,ar*.9);
float hd=front<.999?smoothstep(front,front-.035,vU):1.;gl_FragColor=vec4(c,al*hd);}`;
function stream(pts,r0,a,b,ink,o={}){let c=pts.getPointAt?pts:curve(pts);const L=c.getLength(),n=Math.max(16,Math.round(L*9)),g=new T.TubeGeometry(c,n,r0,12,false),N=g.attributes.position.count,tn=new Float32Array(N*3),ds=new Float32Array(N);
 for(let i=0;i<=n;i++){const t=c.getTangentAt(i/n);for(let k=0;k<=12;k++){const q=i*13+k;tn.set([t.x,t.y,t.z],q*3);ds[q]=o.end?(i/n-1)*L:i/n*L}}
 g.setAttribute('tan',new T.BufferAttribute(tn,3));g.setAttribute('dist',new T.BufferAttribute(ds,1));
 const m=new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS,transparent:true,side:T.FrontSide,extensions:{derivatives:true},uniforms:{a:{value:RGB(a)},b:{value:RGB(b)},ink:{value:RGB(ink)},ph:{value:0},front:{value:1},tail:{value:-1},per:{value:o.per||r0*5},clip:{value:0},glow:{value:0},al:{value:o.al||.96}}});
 const im=new T.Mesh(g,m);im.frustumCulled=false;im.renderOrder=o.ord||5;return{im,L,u:m.uniforms}}
const FL={},FR={exhaust:[.19,INK.red],coolant:[.15,INK.blue],oil:[.13,INK.gold],air:[.24,INK.white]};
for(const k in PATH){const g=new T.Group();g.visible=false;scene.add(g);FL[k]={g,ls:PATH[k].map(q=>{const l=stream(q.p,FR[k][0]*(k==='exhaust'&&q.c[1]!==q.c[0]||q.c[0]===0xffb38a?.72:1),q.c[0],q.c[1],q.c[0]===0xffb38a?INK.tan:FR[k][1]);g.add(l.im);return l})}}
const tc=new T.Color();let ft=0;
/* ---------- EGR loop: streams of gas that fill, stall and drain ---------- */
const bp=(s,x,y,z)=>[s*(DX+.707*(x+y)),1+.707*(y-x),z],WHITE=0xf2fafb,RED=0xff4319,TAN=0xff9a5c,SEG={},LG=new T.Group();LG.visible=false;scene.add(LG);
const gc=document.createElement('canvas');gc.width=gc.height=64;{const x=gc.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'#fff6d8');g.addColorStop(.3,'#ffb03a');g.addColorStop(1,'rgba(255,70,10,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}const glow=new T.CanvasTexture(gc);
/* braid: two gases winding round each other down the same passage */
function braid(p,turn){const c=curve(p),L=c.getLength(),n=Math.round(L*7),q=[],Y=V(0,1,0),X=V(1,0,0);for(let i=0;i<=n;i++){const u=i/n,t=c.getTangentAt(u),w=t.clone().cross(Math.abs(t.y)>.93?X:Y).normalize(),v=w.clone().cross(t).normalize(),th=u*L*2.6+turn,k=.145*Math.min(1,u*L*1.6);q.push(c.getPointAt(u).addScaledVector(v,Math.cos(th)*k).addScaledVector(w,Math.sin(th)*k))}return new T.CatmullRomCurve3(q)}
function seg(k,p,r0,a,b,ink,o={}){const l=stream(o.braid!=null?braid(p,o.braid):p,r0,a,b,ink,o);LG.add(l.im);(SEG[k]=SEG[k]||[]).push(l)}
const IH=[[-5.25,2.6,5.4],[-5.0,1.3,6.6],[-4.4,.9,7.6],[0,.9,7.6],[4.4,.9,7.6],[4.95,1.4,7.1]];
seg('air',[...HOTA,...IH.slice(1),...COLD],.27,WHITE,WHITE,INK.white,{end:1});
for(const s of[-1,1])for(const z of ZC[s]){const end=[[s*LEG,3.84,Math.min(2.95,z+.55)],[s*LEG,3.5,z],[s*2.62,2.75,z],bp(s,0,.1,z)];
 const ip=[[0,4.9,5.29],[s*.55,3.95,4.75],[s*1.4,3.85,4.35],[s*2.15,3.84,3.65],...end];seg('in',ip,.19,WHITE,WHITE,INK.white,{per:1.0});seg('inb',ip,.13,WHITE,WHITE,INK.white,{per:.8,braid:0});
 seg('mix',[[s*.5,z>0?3.9:3.3,EV[1]+.1],[s*1.3,3.84,4.15],[s*2.1,3.84,3.5],...end],.12,TAN,TAN,INK.tan,{per:.8,braid:Math.PI});
 seg('ex',[bp(s,0,.1,z),bp(s,.9,.6,z),bp(s,1.98,.55,z-.2),bp(s,1.95,.42,-3.3),(s<0?XP:XD)[1],(s<0?XP:XD)[2],(s<0?XP:XD)[3]],.17,RED,RED,INK.red,{end:1,per:.95})}
seg('tb',[...XP.slice(3),...TUR],.22,RED,0xd8573a,INK.red,{per:.95});seg('tb',XD.slice(3),.22,RED,RED,INK.red,{per:.95});
seg('cool',EGR,.17,RED,TAN,INK.red,{per:.85});
seg('wait',[0,1,2,3,4,5,6,7,8].map(i=>[Math.cos(i*.785+3)*.36,3.5,EV[1]+Math.sin(i*.785+3)*.36]),.11,TAN,TAN,INK.tan);
for(const u of[1,-1])for(const a of[.3,1.35,2.4,3.45,4.5,5.55])seg('out',[[0,3.5,EV[1]],[Math.cos(a)*.22,3.5+u*.12,EV[1]+Math.sin(a)*.22],[Math.cos(a)*.4,3.5+u*.36,EV[1]+Math.sin(a)*.4],[Math.cos(a)*.75,3.5+u*.44,EV[1]+Math.sin(a)*.65]],.06,TAN,TAN,INK.tan,{per:.34});
seg('ccv',[[4.3,3.3,1.5],[4.05,4.1,1.35],[3.85,4.55,1.4],[3.2,4.75,1.6],[2.5,4.75,2.0],[1.8,4.3,1.5],[1.2,4.1,.8]],.11,0xffd21f,0xffd21f,INK.yellow);
seg('h2o',[[0,1.35,4.6],[.45,.95,4.1],[.35,.8,3.4],[.05,.75,2.2],[-.15,.8,1.15],[-.6,1.4,1.0],[-.8,2.25,1.05],[-.8,2.5,.55],[-.95,2.75,.35],[-1.15,2.85,.7],[-1.22,3.0,1.5],[-1.2,3.35,2.15],[-.85,3.45,2.75],[-.45,3.35,3.5],[-.5,2.95,4.15],[-.3,2.2,4.4],[0,1.35,4.6]],.16,0x1f8fff,0x5fc0ff,INK.blue,{per:.85});
const FIRE=[1,2,7,3,4,5,6,8],cyl=[];for(let n=1;n<=8;n++){const s=n%2?-1:1,z=ZC[s][3-Math.floor((n-1)/2)],m=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,opacity:0,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));m.position.set(...bp(s,0,0,z));LG.add(m);cyl[n]=m}
let LT=0,lp=0,open=0;
function loopAt(dt){const s=SC()[S.sc],run=S.play||S.end;if(S.play){LT+=dt;if(LT>=s.s){if(S.sc<SC().length-1){showScene(S.sc+1);return}S.play=false;S.end=true;playUI()}}
 const mv=run?dt:0,k=Math.min(1,LT/(s.s*.78)),f=s.open?Math.min(1,LT/1.3):Math.max(0,1-LT/.7),was=S.sc&&SC()[S.sc-1].open;open=s.open?(was?1:f):(was?f:0);if(STEM)STEM.position.y=-.2*open;lp+=mv;
 if(s.off&&LT>4.5&&P.egrcooler.to){P.egrcooler.to=P.hose.to=P.egrleg.to=0;P.cap.to=P.bypass.to=.9;P.cap.glowTo=1}
 for(const q in SEG){const o=q==='in'&&s.on.mix&&!s.split?null:q==='inb'?s.on.mix&&s.on.in:s.on[q];SEG[q].forEach((l,li)=>{const lane=s.z&&(q==='in'||q==='inb'||q==='mix'),far=lane&&li>=4;l.im.visible=!!o&&!(lane&&li%4!==3);if(!o)return;l.u.al.value=far?.3:.96;l.im.material.depthWrite=!far;
   let v=q==='out'?.8:q==='air'?2.2:1.9;if(s.z)v*=.5;let hold=0;if(q==='cool'||q==='wait'){const fill=o[0]<o[1];hold=!s.open&&!fill;v=hold?0:1.3}
   l.u.ph.value+=mv*v;l.u.front.value=o[0]+(o[1]-o[0])*k;l.u.tail.value=o[2]?k*1.25:-1;l.u.clip.value=s.z?1:0;l.u.glow.value=hold?.18+.22*Math.sin(lp*4):0})}
 const rate=s.fire===2?.17:.34;for(let i=0;i<8;i++){const t=((lp/rate-i)%8+8)%8,g=s.fire?Math.max(0,1-t/1.6):0,m=cyl[FIRE[i]];m.visible=g>.01;m.material.opacity=g*.9;m.scale.setScalar(1.1+g*.9)}
 const bar=document.querySelectorAll('#cap li i')[S.sc];if(bar)bar.style.width=Math.min(100,LT/s.s*100)+'%'}
function flowAt(k){for(const l of FL[k].ls)l.u.ph.value=ft}

/* ---------- camera ---------- */
const VIEW={home:[V(-.36,.95,1),V(0,2.3,.5),7.6],top:[V(0,1,.02),V(0,3,.35),7.4],front:[V(.05,.3,1),V(0,1.6,1),7.2],pass:[V(-1,.38,.1),V(0,1.9,.3),7.2],drv:[V(1,.38,.1),V(0,1.9,.3),7.2],rear:[V(.25,.55,-1),V(0,2.6,-1.5),6.3],turbo:[V(-.25,.9,-1),V(0,3.6,-.8),5.2],valley:[V(-.12,1.15,.8),V(0,1.2,1.2),4.6],fronttop:[V(-.45,.75,1),V(0,4,3.4),4.6],cool:[V(-.8,.95,.4),V(-.5,2.3,.6),5.3],oilv:[V(.85,.7,.6),V(.2,2.6,.6),6.3],vee:[V(-.1,1.3,.55),V(0,2.6,0),6.0]};
const AIM={core:[-.55,.95,.85],plates:[-.9,.5,.75],egrcooler:[-1,.62,.3],oilcooler:[.45,.75,1],egrvalve:[-.6,.6,1],intake:[-.36,1,.9],turbo:[-.7,.7,.3],uppipes:[.25,.35,-1],exman:[-1,.1,.25],hpop:[.6,.8,-1],ipr:[.5,.6,-1],icp:[-1,.8,.7],ficm:[1,.9,-.2],alt:[-.5,.4,1],filters:[.4,.7,1],fuelfilter:[.5,.7,1],hose:[.7,.8,.3],pipes:[-.1,.55,1],inlet:[.6,.6,1],covers:[-.4,.9,1],block:[-.4,.4,1],heads:[-.5,.7,1],screen:[0,1,.6],ccv:[1,.8,.4],oilfill:[-1,.6,.3],eot:[-.2,.8,-.6],iat2:[-.9,.7,.5],vgtv:[-.8,.8,.4],ect:[.4,.3,1],front:[-.3,.25,1],tstat:[.5,.15,1],pump:[-.3,.2,1],damper:[-.3,.1,1],pan:[-.6,-.05,1],flywheel:[.5,.3,-1],downpipe:[-.8,.4,-1],injectors:[-.5,.8,1],glow:[-.6,.6,1],rails:[-.4,.9,1],rockers:[-.4,.9,1],pumpin:[.7,.6,-1],pistons:[-.5,.45,1],crank:[-.7,.3,1],pedestal:[.5,.6,-1]};
let fly=null,W=1,H=1;
function dist(r){const f=Math.tan(cam.fov*Math.PI/360);return r/Math.sin(Math.atan(f*Math.min(1,cam.aspect)))*.86}
function go(dir,tg,r,now){const to=tg.clone().add(dir.clone().normalize().multiplyScalar(dist(r)));if(now||calm){cam.position.copy(to);ctl.target.copy(tg);ctl.update();fly=null}else fly={t:0,a:cam.position.clone().sub(ctl.target),b:to.clone().sub(tg),ta:ctl.target.clone(),tb:tg.clone()};kick()}
const view=(n,now)=>go(...VIEW[n],now);
function box(k){const b=new T.Box3();for(const g of P[k].g){const y=g.position.y;g.position.y=0;g.updateWorldMatrix(true,true);b.expandByObject(g);g.position.y=y;g.updateWorldMatrix(true,true)}return b}
for(const k in P){const b=box(k);P[k].c=b.getCenter(V(0,0,0));P[k].r=b.getSize(V(0,0,0)).length()/2;P[k].top=b.max.y}
const AN={core:[.3,1.3,2.9],plates:[.6,3.35,2.2],covers:[-4.5,2.75,-1],intake:[LEG,4.25,-.6],uppipes:[-1.0,3.35,-4.4],block:[-2.9,-1.7,2],heads:[-2.6,2.6,3.9],pipes:[1.6,6.95,5.4],ficm:[5.2,3.3,-1.55],hose:[-.8,2.6,-.1],oilcooler:[.9,1.9,3.4],egrcooler:[-1.5,3.2,-.4],egrvalve:[0,5.95,EV[1]],turbo:[.1,5.25,-.2],filters:[.68,5.3,2.85],fuelfilter:[1.62,5.75,4.12],ic:[-2,2.05,7.6],ccv:[3.85,4.7,1.4],cap:[-1.66,2.8,-4.28],bypass:[-1.0,2.95,.6],exman:[-4.5,.5,0],inlet:[3.5,5.7,2.85],downpipe:[-2,4.3,-3.4],pump:[0,2.6,5.1],damper:[0,-.3,5],tstat:[2.6,1.2,5.2],front:[-2,1.6,4.5],pan:[-2.4,-3.6,2],flywheel:[-2.2,.6,-4.6],injectors:[-3.7,2.9,1],rails:[-3.75,3.75,-2.0],rockers:[-3.3,3.3,2.7],glow:[-4.3,2.2,-.6],pistons:[-1.8,.9,2.4],crank:[0,-1.2,2.5],alt:[-2.75,5.75,5.45]};for(const k in AN)P[k].anchor=V(...AN[k]);

/* ---------- what shows ---------- */
const CUT={covers:[[-.95,1.1,.3],[-3.0,2.5,0],3.7],heads:[[-.9,1.15,.35],[-1.6,1.3,0],5],turbo:[[-.2,1.1,-.75],[0,2.6,-1.4],4],intake:[[-.12,1.2,.6],[0,1.8,.4],5.4],oilcooler:[[-.2,1.3,.12],[0,1.1,2.1],2.7],core:[[-.12,1.15,.8],[0,.9,1.5],3.6],hpop:[[-.2,1.1,-.75],[0,1.6,-2],3.6]};CUT.rails=CUT.rockers=CUT.injectors=CUT.glow=CUT.covers;
const BURY=new Set(['oilcooler','core','plates','egrcooler','hose','hpop','rockers','screen','injectors','glow','rails','pumpin','pistons','crank','eot']),INNER=['plates','rockers','screen','injectors','glow','rails','pumpin','pistons','crank'];
function apply(move){
 const m=S.mode;LG.visible=m==='loop';if(m!=='loop'&&STEM)STEM.position.y=0;frame();for(const k in P){const p=P[k];p.to=1;p.glowTo=0;p.liftTo=0}
 for(const k of['ic','gas',...INNER])P[k].to=0;
 P.cap.to=P.bypass.to=0;
 for(const k in FL)FL[k].g.visible=m==='flow'&&k===S.flow;
 if(m==='parts'){
  const gone=goneSet(),bare=k=>!gone.has(k)&&gone.has(GATE[k]);for(const k of INNER)if(bare(k))P[k].to=1;for(const k of gone)P[k].to=0;const sel=S.sel&&!gone.has(S.sel)?S.sel:null;
  if(!S.sel||!/^(inlet|pipes|ccv)$/.test(S.sel))P.inlet.to=0;
  if(S.lift){for(const k of S.lift)if(P[k].op>.4||k===S.sel){P[k].to=1;P[k].liftTo=2.6;P[k].glowTo=k===S.sel?.5:0}}
  if(S.sel){const d=P[S.sel];if(sel){d.glowTo=1;d.to=1;if(BURY.has(sel)&&!bare(sel)||S.xray)for(const k in P)if(k!==sel&&P[k].to)P[k].to=sel==='hose'&&(k==='egrcooler'||k==='oilcooler')?.75:.1}
   if(move){const v=!sel&&CUT[S.sel]||sel&&gone.has('covers')&&/^(rails|rockers|injectors|glow)$/.test(sel)&&CUT.covers||sel==='core'&&bare(sel)&&CUT.oilcooler;if(v)go(V(...v[0]),V(...v[1]),v[2]);else{const r=Math.max(1.5,Math.min(5.6,d.r*1.08));go(V(...AIM[S.sel]),d.c,sel?r:Math.max(3.4,r))}}}
  if(sel==='oilcooler'&&!S.lift)P.core.to=1;if(sel==='plates'){P.core.to=0;P.plates.glowTo=0}if(sel==='core')P.core.glowTo=.25;
  if(!S.sel){if(S.xray)for(const k in P)if(P[k].to)P[k].to=/^(core|oilcooler|egrcooler|egrvalve|hose)$/.test(k)?1:.1;if(move)view('home')}
 }else if(m==='tear'){
  if(!S.op){if(move)view('home');P.inlet.to=1}else{
  const o=OPS[S.op],s=o.steps[S.step],gone=new Set(o.out||[]);for(let i=0;i<S.step;i++){(o.steps[i].lift||[]).forEach(k=>gone.add(k));(o.steps[i].in||[]).forEach(k=>gone.delete(k))}
  const lift=s.lift||[],put=s.in||[],hi=s.hi||[];lift.forEach(k=>gone.delete(k));put.forEach(k=>gone.delete(k));
  if(gone.has('turbo'))gone.add('vgtv');if(gone.has('filters'))gone.add('eot');if(gone.has('intake'))gone.add('iat2');
  for(const k of gone)P[k].to=0;if(gone.has('turbo'))P.downpipe.to=.16;const up={inlet:1,pipes:1.1,alt:1.3,egrvalve:1.7,filters:1.5,fuelfilter:1.4,turbo:1.6,pedestal:1.6,intake:1.9,egrcooler:1.9,hose:1.9,oilcooler:2,screen:1.3,ipr:.8,icp:1};
  for(const k of lift){P[k].liftTo=s.up!=null?s.up:up[k]||1.4;P[k].glowTo=.45;P[k].to=1}for(const k of put){P[k].to=1;P[k].glowTo=.6}for(const k of hi){P[k].to=1;P[k].glowTo=1}
  if(lift.includes('turbo'))P.vgtv.liftTo=P.turbo.liftTo;if(lift.includes('intake'))P.iat2.liftTo=P.intake.liftTo;if(lift.includes('filters'))P.eot.to=0;
  if(s.ghost||S.xray)for(const k in P)if(P[k].to&&![...lift,...put,...hi].includes(k))P[k].to=.13;
  if(move){if(Array.isArray(s.v))go(V(...s.v[0]),V(...s.v[1]),s.v[2]);else view(s.v||'home')}}
 }else if(m==='flow'){for(const k in P)P[k].to=.1;P.cap.to=P.bypass.to=0;for(const k of[...INNER,'gas','ic'])P[k].to=0;for(const k of{exhaust:['egrcooler','egrvalve','turbo'],coolant:['oilcooler','egrcooler','hose'],oil:['oilcooler','filters'],air:['pipes','intake','inlet']}[S.flow])P[k].to=.42;if(move)view({exhaust:'pass',coolant:'cool',oil:'oilv'}[S.flow]||'home')}
 else if(m==='loop'){const s=SC()[S.sc];for(const k in P)P[k].to=s.z?0:.07;P.stem.to=0;for(const k of[...INNER,'ic','gas','ccv','alt','ficm','icp','inlet','oilfill','eot','iat2','vgtv','ect','pump','damper','pan','flywheel'])P[k].to=0;for(const k in s.sh)P[k].to=s.sh[k];if(s.sh.egrvalve)P.stem.to=1;if(s.on.ccv)P.ccv.to=.42;P.cap.to=P.bypass.to=0;P.egrleg.to=P.uppipes.to;
  if(S.show==='del'){for(const k of['egrcooler','hose','egrleg'])P[k].to=s.split?.46:s.off?.85:0;if(s.off)for(const k of['egrcooler','hose','egrleg']){P[k].liftTo=2.3;P[k].glowTo=.5}else if(!s.z)P.cap.to=P.bypass.to=.9;if(s.lb.includes('cap')){P.cap.glowTo=1;P.bypass.to=.12}}P.intake.sootTo=s.soot?1:0;if(move)go(V(...s.v[0]),V(...s.v[1]),s.v[2])}
 if(m==='loop')P.core.to=P.oilcooler.to;else P.intake.sootTo=0;
 if(m!=='loop')for(const q of['to','glowTo','liftTo']){{P.stem[q]=P.egrvalve[q];if(m!=='parts')P.core[q]=P.oilcooler[q];P.egrleg[q]=P.uppipes[q]}}
 labels();kick()}

/* ---------- labels ---------- */
const LB=document.getElementById('labels'),SV=document.getElementById('lead');let shown=[];
function labels(){const m=S.mode;let ks=[];
 if(m==='parts')ks=S.sel?(goneSet().has(S.sel)?(UNDER[S.sel]||[]):[S.sel]).filter(k=>!goneSet().has(k)):['egrvalve','egrcooler','oilcooler','intake','turbo','filters'].filter(k=>!goneSet().has(k));else if(m==='tear'){const s=S.op&&OPS[S.op].steps[S.step];ks=s&&!s.nolab?[...(s.lift||[]),...(s.in||[]),...(s.hi||[])].filter(k=>PARTS[k]).slice(0,4):[]}else if(m==='loop')ks=SC()[S.sc].lb;else if(m==='flow')ks={exhaust:['turbo','egrcooler','egrvalve'],coolant:['oilcooler','hose','egrcooler'],oil:['oilcooler','filters','turbo'],air:['turbo','inlet','pipes','intake']}[S.flow];
 const short={filters:'Oil filter',fuelfilter:'Fuel filter',exman:'Exhaust manifold',pipes:'Charge pipes',hose:'Coolant tube',hpop:'Pump cover',uppipes:'Up-pipes',ic:'Intercooler',ccv:'Crankcase vent',cap:'Blocked off',bypass:'Coolant bypass',iat2:'IAT2 sensor',eot:'Oil sensors',ect:'Coolant sensor',inlet:'Air tube',rockers:'Rocker arms',rails:'Oil rail',injectors:'Injectors',pedestal:'Turbo bracket',pumpin:'High-pressure pump',plates:'Inside the core',core:'Cooler core',oilcooler:'Oil cooler',intake:'Intake',vgtv:'Vane valve'};
 LB.innerHTML=ks.map(k=>`<button data-k="${k}" class="${k===S.sel&&m==='parts'?'on':''}">${m==='loop'&&k==='pipes'?'Intake elbow':short[k]||PARTS[k].n}</button>`).join('');
 shown=[...LB.children].map(e=>({e,k:e.dataset.k,w:e.offsetWidth,h:e.offsetHeight}))}
LB.addEventListener('click',e=>{const k=e.target.dataset.k;if(k)pick(ALIAS[k]||k)});
const pv=V(0,0,0);let topY=6;
const isSplit=()=>S.mode==='loop'&&!!SC()[S.sc].split,TG=document.querySelectorAll('#tags>*');
function rects(){const y=topY-6,all=H-y,h=all>W*.72?all-58:all;return all>W*.72?[[0,y,W,h/2],[0,y+h/2,W,h/2]]:[[0,y,W/2,h],[W/2,y,W/2,h]]}
function frame(){const c=document.getElementById('cap'),h=S.mode==='loop'?c.offsetHeight:0;topY=h+6+(S.mode==='parts'&&(S.sel||S.off.size)?50:0);const sp=isSplit();TG.forEach(e=>e.style.display=sp?'block':'none');
 if(sp){const q=rects(),st=q[1][0]===0;q.forEach((a,i)=>{TG[i].style.left=a[0]+10+'px';TG[i].style.top=a[1]+10+'px'});TG[2].style.cssText=st?`display:block;left:0;top:${q[1][1]-1}px;width:100%;height:2px`:`display:block;left:${W/2-1}px;top:${q[0][1]}px;width:2px;height:${q[0][3]}px`;cam.clearViewOffset();cam.aspect=q[0][2]/q[0][3];cam.updateProjectionMatrix()}
 else{cam.aspect=W/H;if(S.mode==='loop'&&h)cam.setViewOffset(W,H,0,-(h-54)/2,W,H);else cam.clearViewOffset();cam.updateProjectionMatrix()}}
/* stock and deleted, same camera, one above or beside the other */
function splitDraw(){const p=P.intake,vis=(ks,v)=>ks.forEach(k=>P[k].g.forEach(g=>g.visible=v));R.setScissorTest(false);R.setViewport(0,0,W,H);R.clear();R.setScissorTest(true);
 rects().forEach((a,i)=>{const del=i===1;vis(['egrcooler','hose','egrleg'],!del);vis(['cap','bypass'],del);for(const q of['cool','out','mix','inb'])for(const l of SEG[q])l.im.visible=!del;for(const l of SEG.in)l.im.visible=del;if(STEM)STEM.position.y=del?0:-.2*open;
  for(const n of['alu','alu2'])p.mats[n].color.set(LOOK[n][0]).lerp(tc.set(0x1c1510),del?0:.8);
  const y=H-a[1]-a[3];R.setViewport(a[0],y,a[2],a[3]);R.setScissor(a[0],y,a[2],a[3]);R.render(scene,cam)});
 p.sq=null;R.setScissorTest(false);R.setViewport(0,0,W,H)}
function place(){let s='';const c=pv.copy(ctl.target).project(cam),cx=(c.x+1)/2*W;const L=shown.map(o=>{const p=P[o.k];pv.copy(p.anchor||V(p.c.x,p.top,p.c.z));pv.y+=p.lift;pv.project(cam);const x=(pv.x+1)/2*W,y=(1-pv.y)/2*H;return{o,x,y,off:P[o.k].to<.02||x<-20||x>W+20||y<-20||y>H+20,one:shown.length<2,left:x<cx,lx:shown.length<2?x-o.w/2:x<cx?x-o.w-110:x+110,ly:shown.length<2?y-o.h-18:y-o.h/2-12}}).sort((a,b)=>a.ly-b.ly);
 L.forEach(l=>{l.ly=Math.max(topY,Math.min(H-l.o.h-60,l.ly));l.lx=Math.max(6,Math.min(W-l.o.w-(l.ly>H-300?60:8),l.lx))});
 for(let n=0;n<6;n++)for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j];if(a.lx<b.lx+b.o.w+6&&b.lx<a.lx+a.o.w+6&&b.ly<a.ly+a.o.h+5&&a.ly<b.ly+b.o.h+5){b.ly=a.ly+a.o.h+5}}
 for(const l of L){l.o.e.style.transform=`translate(${l.lx.toFixed(1)}px,${l.ly.toFixed(1)}px)`;l.o.e.style.visibility=l.off?'hidden':'';if(!l.off){const y=l.ly+l.o.h/2+(l.one?l.o.h/2:0),x=l.one?l.lx+l.o.w/2:l.x<l.lx?l.lx-3:l.x>l.lx+l.o.w?l.lx+l.o.w+3:l.lx+l.o.w/2,yy=x===l.lx+l.o.w/2&&!l.one?(l.y>y?y+l.o.h/2:y-l.o.h/2):y;s+=`<g class="ld"><path d="M${x.toFixed(1)} ${yy.toFixed(1)}L${l.x.toFixed(1)} ${l.y.toFixed(1)}" stroke="#fff" stroke-opacity=".75" stroke-width="1.2"/><circle cx="${l.x.toFixed(1)}" cy="${l.y.toFixed(1)}" r="2.5" fill="#ff5a36" stroke="#fff"/></g>`}}
 const tg=S.mode==='tear'&&S.op&&OPS[S.op].steps[S.step].tags;if(tg)for(const[x,y,z,n]of(tg==='intake'?IB.map((q,i)=>[q[0],4.55,q[1],i+1]):tg)){pv.set(x,y,z).project(cam);const a=(pv.x+1)/2*W,b=(1-pv.y)/2*H;s+=`<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="11" fill="#ff5a36" stroke="#fff" stroke-width="1.5"/><text x="${a.toFixed(1)}" y="${(b+4.5).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="700" fill="#1c0903">${n}</text>`}
 SV.innerHTML=s}

/* ---------- draw only when something changes ---------- */
let on=false,last=0,idle=0;
function kick(){idle=0;if(!on){on=true;last=performance.now();requestAnimationFrame(tick)}}
function step(dt){let busy=false;const f=calm?1:1-Math.exp(-dt*7);
 for(const k in P){const p=P[k];for(const q of['op','glow','lift']){const t=p[q==='op'?'to':q+'To'];if(Math.abs(p[q]-t)>.003){p[q]+=(t-p[q])*f;busy=true;if(q!=='glow')R.shadowMap.needsUpdate=true}else p[q]=t}
  for(const g of p.g){g.position.y=p.lift;g.visible=p.op>.015}
  const see=p.op<.985;for(const n in p.mats){const m=p.mats[n];if(m.transparent!==see){m.transparent=see;m.needsUpdate=true}m.opacity=p.op;m.depthWrite=p.op>.5;m.emissiveIntensity=p.glow*.13}
  const cs=p.op>.6;if(p.cs!==cs){p.cs=cs;R.shadowMap.needsUpdate=true;for(const g of p.g)g.traverse(o=>{if(o.isMesh)o.castShadow=cs})}}
 if(fly){fly.t=Math.min(1,fly.t+dt/.75);const e=fly.t<.5?4*fly.t**3:1-(-2*fly.t+2)**3/2,la=fly.a.length(),lb=fly.b.length(),d=fly.a.clone().normalize().lerp(fly.b.clone().normalize(),e);if(d.lengthSq()<.02)d.y+=.3;d.normalize().multiplyScalar(la+(lb-la)*e);ctl.target.lerpVectors(fly.ta,fly.tb,e);cam.position.copy(ctl.target).add(d);if(fly.t>=1)fly=null;busy=true}
 if(ctl.update())busy=true;
 if(S.mode==='loop'){loopAt(dt);if(S.play||S.end)busy=true;const p=P.intake,t=p.sootTo||0;p.soot=(p.soot||0)+(t-(p.soot||0))*Math.min(1,dt*.6);if(!t)p.soot=0}
 {const p=P.intake;if(S.mode!=='loop')p.soot=0;const q=p.soot||0;if(p.sq!==q){p.sq=q;for(const n of['alu','alu2']){const m=p.mats[n];m.color.set(LOOK[n][0]).lerp(tc.set(0x1c1510),q*.9)}}}
 if(S.mode==='flow'){if(!calm)ft+=dt*1.5;flowAt(S.flow);busy=busy||!calm}
 return busy}
function draw(){if(isSplit())splitDraw();else R.render(scene,cam);place()}
function tick(t){if(S.mode==='valve'||document.hidden){on=false;return}const dt=Math.min(.05,(t-last)/1000);last=t;const b=step(dt);draw();idle=b?0:idle+1;if(idle>4){on=false;return}requestAnimationFrame(tick)}
function size(){const r=stage.getBoundingClientRect();if(!r.width||!r.height)return;const first=W===1;W=r.width;H=r.height;R.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();frame();if(first)view('home',true);else if(S.mode==='loop')apply(true);kick()}
new ResizeObserver(size).observe(stage);ctl.addEventListener('change',kick);ctl.addEventListener('start',()=>{fly=null;kick()});document.addEventListener('visibilitychange',()=>document.hidden||kick());

/* ---------- tap to select ---------- */
const ray=new T.Raycaster(),el=R.domElement;let dn=null,many=false;const live=new Set();
el.addEventListener('pointerdown',e=>{live.add(e.pointerId);many=live.size>1;dn=many?null:[e.clientX,e.clientY,e.timeStamp]});
el.addEventListener('pointercancel',e=>{live.delete(e.pointerId);dn=null});
el.addEventListener('pointerup',e=>{live.delete(e.pointerId);if(!dn||many||Math.hypot(e.clientX-dn[0],e.clientY-dn[1])>9||e.timeStamp-dn[2]>600)return;const k=hit(e.clientX,e.clientY);if(S.mode==='parts'){if(k)pick(k)}else if(S.mode==='tear'&&k)pick(k)});
const ALIAS={ic:'pipes',gas:'egrvalve',stem:'egrvalve',egrleg:'uppipes',cap:'uppipes',bypass:'hose'};
function hit(x,y){const r=el.getBoundingClientRect();ray.setFromCamera({x:(x-r.left)/r.width*2-1,y:1-(y-r.top)/r.height*2},cam);const gs=Object.values(P).filter(p=>p.op>.5).flatMap(p=>p.g),h=ray.intersectObjects(gs,true)[0];const k=h&&h.object.userData.k;return k?ALIAS[k]||k:null}
const zoom=f=>{const d=cam.position.clone().sub(ctl.target),l=Math.max(ctl.minDistance,Math.min(ctl.maxDistance,d.length()*f));fly={t:0,a:d.clone(),b:d.setLength(l),ta:ctl.target.clone(),tb:ctl.target.clone()};kick()};
document.getElementById('b-in').onclick=()=>zoom(.7);document.getElementById('b-out').onclick=()=>zoom(1.4);
for(const k of['top','front','pass','drv'])document.getElementById('v-'+k).onclick=()=>view(k);
E={apply,hit,kick,seek(t){LT=t;kick()},settle(){for(let i=0;i<60;i++)step(.05);draw()},state:()=>({W,H,calls:R.info.render.calls,tris:R.info.render.triangles})};window.__engine=E;
wait.remove();size();apply(false);if(document.fonts)document.fonts.ready.then(()=>{labels();kick()});
}}
