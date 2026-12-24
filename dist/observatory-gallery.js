import * as T from './vendor/three.module.js';
import {starCatalog,constellationCatalog} from './observatory-catalog.js';
// Engraved star plates for the hall's sixteen wall niches, drawn once from the same catalogue as the sky above.
const RAD=Math.PI/180,W=1024,H=520;
const byId=new Map(starCatalog.map(s=>[s[0],s]));
export function projectPlate(ra,dec,ra0,dec0){// gnomonic, east to the left as on the sky
 const a=(ra-ra0)*RAD,d=dec*RAD,p=dec0*RAD,k=Math.sin(p)*Math.sin(d)+Math.cos(p)*Math.cos(d)*Math.cos(a);
 return k<=.05?null:[-Math.cos(d)*Math.sin(a)/k,-(Math.cos(p)*Math.sin(d)-Math.sin(p)*Math.cos(d)*Math.cos(a))/k];
}
function star(ctx,x,y,mag,scale=1){const r=Math.max(.7,(5.6-mag)*.95)*scale,glow=ctx.createRadialGradient(x,y,0,x,y,r*3.4);glow.addColorStop(0,'rgba(255,232,190,.5)');glow.addColorStop(1,'rgba(255,232,190,0)');ctx.fillStyle=glow;ctx.fillRect(x-r*4,y-r*4,r*8,r*8);ctx.fillStyle='#fff1d2';ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();}
function ground(ctx){const g=ctx.createRadialGradient(W*.5,H*.5,30,W*.5,H*.5,W*.62);g.addColorStop(0,'#1a2f49');g.addColorStop(.6,'#101f35');g.addColorStop(1,'#091322');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 ctx.strokeStyle='rgba(214,178,116,.75)';ctx.lineWidth=2;ctx.strokeRect(18,18,W-36,H-36);ctx.lineWidth=.8;ctx.strokeRect(26,26,W-52,H-52);}
const title=(ctx,text)=>{ctx.font='500 30px Pretendard,sans-serif';ctx.fillStyle='#e9cf9d';ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillText(text,50,H-50);};
function constellationPlate(ctx,spec){
 ground(ctx);const members=spec.stars.map(id=>byId.get(id)),v=new T.Vector3();for(const [,ra,dec]of members)v.add(new T.Vector3(Math.cos(dec*RAD)*Math.cos(ra*RAD),Math.cos(dec*RAD)*Math.sin(ra*RAD),Math.sin(dec*RAD)));v.normalize();const ra0=Math.atan2(v.y,v.x)/RAD,dec0=Math.asin(v.z)/RAD;
 const pts=members.map(s=>projectPlate(s[1],s[2],ra0,dec0)),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2,scale=Math.min((W-260)/(Math.max(...xs)-Math.min(...xs)),(H-150)/(Math.max(...ys)-Math.min(...ys)));
 const at=(ra,dec)=>{const p=projectPlate(ra,dec,ra0,dec0);return p&&[W/2+(p[0]-cx)*scale,H/2+(p[1]-cy)*scale];};
 ctx.save();ctx.beginPath();ctx.rect(27,27,W-54,H-54);ctx.clip();ctx.lineWidth=.8;ctx.strokeStyle='rgba(160,190,220,.17)';
 for(let dec=-80;dec<=80;dec+=10){ctx.beginPath();let pen=false;for(let ra=0;ra<=360;ra+=2){const p=at(ra,dec);if(p&&Math.abs(p[0]-W/2)<W&&Math.abs(p[1]-H/2)<W){pen?ctx.lineTo(...p):ctx.moveTo(...p);pen=true;}else pen=false;}ctx.stroke();}
 for(let ra=0;ra<360;ra+=15){ctx.beginPath();let pen=false;for(let dec=-80;dec<=80;dec+=2){const p=at(ra,dec);if(p&&Math.abs(p[0]-W/2)<W&&Math.abs(p[1]-H/2)<W){pen?ctx.lineTo(...p):ctx.moveTo(...p);pen=true;}else pen=false;}ctx.stroke();}
 ctx.globalAlpha=.55;for(const [,ra,dec,mag]of starCatalog){const p=at(ra,dec);if(p&&p[0]>20&&p[0]<W-20&&p[1]>20&&p[1]<H-20)star(ctx,...p,mag,.62);}ctx.globalAlpha=1;
 ctx.strokeStyle='rgba(236,203,143,.85)';ctx.lineWidth=1.7;for(const edge of spec.edges){const [a,b]=edge.map(id=>at(byId.get(id)[1],byId.get(id)[2]));ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();}
 for(const s of members)star(ctx,...at(s[1],s[2]),s[3],1.25);ctx.restore();title(ctx,spec.name);
}
function polarPlate(ctx){
 ground(ctx);const cx=W/2,cy=H/2,R=H/2-44;ctx.strokeStyle='rgba(236,203,143,.6)';for(const r of [1,.965]){ctx.lineWidth=r===1?2:.8;ctx.beginPath();ctx.arc(cx,cy,R*r,0,7);ctx.stroke();}
 ctx.strokeStyle='rgba(160,190,220,.2)';ctx.lineWidth=.8;for(let i=1;i<6;i++){ctx.beginPath();ctx.arc(cx,cy,R*.96*i/6,0,7);ctx.stroke();}for(let i=0;i<24;i++){const a=i*15*RAD;ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*R*.1,cy+Math.sin(a)*R*.1);ctx.lineTo(cx+Math.cos(a)*R*(i%2?.96:1),cy+Math.sin(a)*R*(i%2?.96:1));ctx.stroke();}
 for(const [,ra,dec,mag]of starCatalog)if(dec>25&&mag<5){const r=(90-dec)/65*R*.95;star(ctx,cx+Math.cos(ra*RAD)*r,cy+Math.sin(ra*RAD)*r,mag,.62);}title(ctx,'북극성을 도는 별');
}
function wholeSkyPlate(ctx){
 ground(ctx);const at=(ra,dec)=>[W/2-(((ra+180)%360)-180)/180*(W/2-60),H/2-dec/90*(H/2-60)];ctx.strokeStyle='rgba(160,190,220,.2)';ctx.lineWidth=.8;for(let d=-60;d<=60;d+=30){ctx.beginPath();ctx.moveTo(60,at(0,d)[1]);ctx.lineTo(W-60,at(0,d)[1]);ctx.stroke();}for(let h=0;h<=24;h+=2){const x=60+(W-120)*h/24;ctx.beginPath();ctx.moveTo(x,60);ctx.lineTo(x,H-60);ctx.stroke();}
 ctx.strokeStyle='rgba(236,203,143,.6)';ctx.lineWidth=1.4;ctx.beginPath();for(let i=0;i<=180;i++){const l=(i*2-180),dec=Math.asin(Math.sin(23.44*RAD)*Math.sin(l*RAD))/RAD,ra=Math.atan2(Math.cos(23.44*RAD)*Math.sin(l*RAD),Math.cos(l*RAD))/RAD,p=at(ra,dec);i&&Math.abs(p[0]-W/2)<W/2-61?ctx.lineTo(...p):ctx.moveTo(...p);}ctx.stroke();
 for(const [,ra,dec,mag]of starCatalog)if(mag<4.8)star(ctx,...at(ra,dec),mag,.5);title(ctx,'하늘 전체 지도와 태양의 길');
}
// One texture, one draw: the sixteen planes share an eight-cell atlas.
export function buildStarPlates(parent,places){
 const plates=[...constellationCatalog.map(spec=>ctx=>constellationPlate(ctx,spec)),polarPlate,wholeSkyPlate],cols=2,rows=Math.ceil(plates.length/cols);let map=null;
 if(typeof document!=='undefined'){const canvas=document.createElement('canvas'),scale=globalThis.innerWidth<950?.5:1;canvas.width=W*cols*scale;canvas.height=H*rows*scale;const ctx=canvas.getContext?.('2d');if(ctx?.createRadialGradient){plates.forEach((draw,i)=>{ctx.save();ctx.scale(scale,scale);ctx.translate(i%cols*W,Math.floor(i/cols)*H);ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();draw(ctx);ctx.restore();});map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;}}
 const position=[],uv=[],index=[],normal=[],matrix=new T.Matrix4(),tip=new T.Matrix4(),v=new T.Vector3();
 places.forEach(({x,y,z,yaw,pitch=0,width,height,cell},i)=>{cell??=i%plates.length;const u0=cell%cols/cols,v1=1-Math.floor(cell/cols)/rows,k=position.length/3;matrix.makeRotationY(yaw).multiply(tip.makeRotationX(pitch));
  for(const [sx,sy]of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){v.set(sx*width,sy*height,0).applyMatrix4(matrix);position.push(v.x+x,v.y+y,v.z+z);v.set(0,0,1).applyMatrix4(matrix);normal.push(v.x,v.y,v.z);uv.push(u0+(sx+.5)/cols,v1-(.5-sy)/rows);}index.push(k,k+1,k+2,k,k+2,k+3);});
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(position,3));geometry.setAttribute('normal',new T.Float32BufferAttribute(normal,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(index);
 const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color:map?'#ffffff':'#142a44',map,emissive:map?'#ffffff':'#000000',emissiveMap:map,emissiveIntensity:.62,roughness:.38,metalness:.1}));mesh.name='observatory-star-plates';mesh.userData.keep=true;parent.add(mesh);
 return{mesh,dispose(){map?.dispose();}};
}
