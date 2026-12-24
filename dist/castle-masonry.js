import * as T from './vendor/three.module.js';
// Ashlar and slate for the palace. The walls are a handful of large boxes and shafts, so the courses
// are drawn in metres in the shader instead of being modelled: one draw call, no texture download.
/** Unrolls a part into metres along the wall. `wall` = along, up, kind (0 dressed trim, 1 ashlar, 2 quoin, 3 slate), distance to its top. */
export function wallCoordinates(g,kind,transformed){
 const p=transformed.attributes.position,n=transformed.attributes.normal,uv=g.attributes.uv,out=new Float32Array(p.count*4);transformed.computeBoundingBox();const top=transformed.boundingBox.max.y,low=transformed.boundingBox.min.y;
 const round=g.type==='CylinderGeometry'?g.parameters.radiusTop*Math.PI*2:0,lathe=g.type==='LatheGeometry';
 for(let i=0;i<p.count;i++){
  const along=lathe?uv.getX(i)*34:round?uv.getX(i)*round:Math.abs(n.getX(i))>Math.abs(n.getZ(i))?p.getZ(i):p.getX(i);
  out.set([along,lathe?(p.getY(i)-low)/.34:kind===3?p.getY(i)/.3:p.getY(i),kind,top-p.getY(i)],i*4);
 }return out;
}
const NOISE=`
varying vec4 vWall;varying vec3 vWallPos;
float wallHash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float wallNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 o=vec2(0.,1.);return mix(mix(mix(wallHash(i),wallHash(i+o.yxx),f.x),mix(wallHash(i+o.xyx),wallHash(i+o.yyx),f.x),f.y),mix(mix(wallHash(i+o.xxy),wallHash(i+o.yxy),f.x),mix(wallHash(i+o.xyy),wallHash(i+1.),f.x),f.y),f.z);}
float wallHeight=0.,wallSnow=0.,wallRough=.8,wallNear=1.;vec3 wallFlat=vec3(0.,1.,0.);
vec3 wallBump(vec3 n,float h,float size){vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,n),r2=cross(n,dx);float det=dot(dx,r1);vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2)*size;return normalize(max(abs(det),1e-6)*n-g);}`;
function patch(material,key,body,finish){
 material.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 wall;attribute vec2 wash;varying vec2 vWash;varying vec4 vWall;varying vec3 vWallPos;varying vec3 vWallNormal;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWall=wall;vWash=wash;vWallPos=position;vWallNormal=normal;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n#define WALL_LAMP\nvec3 wallLamp=vec3(1.);varying vec2 vWash;varying vec3 vWallNormal;float ledge(float d){return step(0.,d)*exp(-d*.40);}'+NOISE)
   .replace('#include <color_fragment>','#include <color_fragment>\n'+body)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=wallRough;')
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(wallNear>.01)normal=wallBump(normal,wallHeight,wallNear);')
   .replace('#include <opaque_fragment>',finish+'\n#include <opaque_fragment>');
 };
 material.customProgramCacheKey=()=>key;return material;
}
export function applyMasonry(material){return patch(material,'palace-ashlar-1',`{
wallFlat=normalize(vWallNormal);vec2 q=vWall.xy;float px=max(length(dFdx(vWallPos)),length(dFdy(vWallPos))),kind=vWall.z;wallNear=1.-smoothstep(.05,.22,px);
float broad=wallNoise(vWallPos*.42),stain=wallNoise(vec3(q.x*1.7,q.y*.16,3.)),mottle=wallNoise(vWallPos*vec3(5.,7.,5.));
float side=1.-smoothstep(.55,.8,abs(wallFlat.y)),block=step(.5,kind)*side;
vec3 stone=diffuseColor.rgb;float relief=(mottle-.5)*.014;
if(block>0.){
 // Courses are not all one height, and no two blocks in a course are quite the same length.
 float course=kind>1.5?.62:.54,row=floor(q.y/course),shift=(kind>1.5?0.:mod(row,2.)*.5+wallHash(vec3(row,2.,7.))*.22),len=kind>1.5?9.:1.12+.3*wallHash(vec3(row,5.,1.));
 float along=q.x/len+shift,col=floor(along),bx=fract(along)*len,by=fract(q.y/course)*course;
 float cut=wallHash(vec3(row,col,11.));if(cut>.72&&kind<1.5){float half_=len*(.38+.24*wallHash(vec3(col,row,4.)));if(bx<half_)len=half_;else{bx-=half_;len-=half_;col+=.5;}}
 float tone=wallHash(vec3(row,col*2.,9.)),edge=min(min(bx,len-bx),min(by,course-by)),worn=edge+(mottle-.5)*.02;
 float joint=1.-smoothstep(.008,.02+px*.9,worn);joint*=mix(.35,1.,wallNear);
 stone*=mix(vec3(.60,.64,.70),vec3(.94,.90,.82),clamp(tone*.75+mottle*.35-.05,0.,1.));
 stone=mix(stone,stone*vec3(.86,.95,1.06),step(.86,wallHash(vec3(col,row,21.))));
 stone*=mix(1.,.56,joint);
 relief+=smoothstep(.0,.055,edge)*.03+(tone-.5)*.012*smoothstep(.0,.03,edge);
 wallRough=mix(.70,.93,tone*.5+mottle*.5);
 // Snow settles on the lip each course leaves behind, thickest where the wind presses it in.
 float lip=(1.-smoothstep(.02,.075+px,by+mottle*.03))*smoothstep(.42,.58,wallNoise(vec3(q.x*1.1,row*3.1,8.))+broad*.2-.04);wallSnow=max(wallSnow,lip*.85*wallNear);
}else{stone*=mix(vec3(.74,.78,.84),vec3(.98,.96,.91),mottle*.6+broad*.4);wallRough=mix(.62,.86,mottle);}
stone=mix(vec3(dot(stone,vec3(.3,.6,.1))),stone,.5)*vec3(1.86,1.82,1.73);// ivory: pale and barely warm, the gold comes from the lamps
// Rain and thaw run down from the cornices; the foot of the wall stays damp.
stone*=1.-.42*side*smoothstep(.45,.72,stain)*exp(-vWall.w*.24);
stone*=mix(.62,1.,smoothstep(.0,.55,vWall.w+(1.-block)));
stone*=mix(vec3(.50,.56,.62),vec3(1.),smoothstep(.0,2.6,vWallPos.y+broad*1.2));
float windward=smoothstep(-.1,.8,dot(wallFlat,normalize(vec3(-.8,.25,.55))));
wallSnow=max(wallSnow,side*block*windward*smoothstep(.56,.68,broad*.62+wallNoise(vWallPos*vec3(1.6,.8,1.6))*.4)*.75);
// Drift banked against the foot, and a proper cap on everything that faces up.
wallSnow=max(wallSnow,side*smoothstep(.95,.15,vWallPos.y-broad*1.1+mottle*.3));
wallSnow=max(wallSnow,smoothstep(.45,.7,wallFlat.y));
if(kind<.5)wallSnow=max(wallSnow,side*smoothstep(.10,.03,vWall.w-mottle*.07-broad*.04));
diffuseColor.rgb=mix(stone,vec3(.80,.86,.93)*(.92+.12*mottle),wallSnow);wallRough=mix(wallRough,.92,wallSnow);wallHeight=relief+wallSnow*.022;}`,
`{// Lanterns at the foot graze the relief, so the courses read at night instead of one flat tone.
vec3 n=normalize((vec4(normal,0.)*viewMatrix).xyz),out_=normalize(vec3(wallFlat.x,0.,wallFlat.z)+1e-4);float graze=max(0.,dot(n,normalize(out_*.62+vec3(0.,-.78,0.))));
float rise=max(vWallPos.y,0.);outgoingLight+=diffuseColor.rgb*vec3(1.,.79,.58)*graze*(.34*exp(-rise*.34)+.15*exp(-rise*.085))*(1.-smoothstep(.55,.8,abs(wallFlat.y)))*wallLamp;
// Lamps hidden on the string courses and under the eaves: warm champagne below, pearl towards the crown.
float H=vWash.x+vWall.w,lamp=0.,m=vWash.y;
if(m>.5&&m<1.5)lamp=ledge(vWash.x-.4)*step(9.,vWallPos.y-vWash.x)+ledge(vWash.x-.38*H)+ledge(vWash.x-.72*H)+.7*exp(-vWall.w*.75);
else if(m>1.5&&m<2.5)lamp=.8*ledge(vWallPos.y-5.7)+.7*ledge(vWallPos.y-9.2);
else if(m>2.5)lamp=ledge(vWash.x)+.8*exp(-vWall.w*.6);
outgoingLight+=diffuseColor.rgb*mix(vec3(1.,.80,.57),vec3(1.,.93,.83),smoothstep(12.,36.,rise))*lamp*(.35+.65*graze)*.46*wallLamp;}`);}
export function applySlate(material){return patch(material,'palace-slate-1',`{
wallFlat=normalize(vWallNormal);vec2 q=vWall.xy;q.x+=vWall.z>2.5?0.:0.;float px=max(length(dFdx(q)),length(dFdy(q)));wallNear=1.-smoothstep(.25,.75,px);
float row=floor(q.y),x=q.x+mod(row,2.)*.5,col=floor(x),fx=fract(x)-.5,fy=fract(q.y),tone=wallHash(vec3(row,col,3.)),grain=wallNoise(vWallPos*vec3(9.,14.,9.));
float curve=fy-fx*fx*1.1+.0,lapse=1.-smoothstep(.0,.10+px*.5,min(curve,(.5-abs(fx))*1.4));
diffuseColor.rgb*=mix(1.,mix(.62,1.28,tone)*(.86+.28*grain)*mix(1.,.38,lapse),mix(.4,1.,wallNear));
float frost=smoothstep(.56,.72,wallNoise(vWallPos*.55)*.7+grain*.3+smoothstep(.0,.8,wallFlat.y)*.12)*smoothstep(.02,.3,fy);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.75,.85),frost*.55);wallRough=mix(.34,.62,tone)+frost*.3;wallHeight=(1.-fy)*.05+(tone-.5)*.012;
// Wind packs snow on one flank; it breaks up along the slate courses instead of ending in a ruled line.
float lee=dot(normalize(wallFlat.xz+1e-4),normalize(vec2(-.94,.34))),drift=smoothstep(.52,.95,lee*.62+wallNoise(vWallPos*vec3(1.1,.45,1.1))*.62+grain*.14)*step(2.,vWash.x+vWall.w);
drift*=mix(.72,1.,smoothstep(.0,.35,fy));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.87,.95),drift*.94);wallRough=mix(wallRough,.93,drift);wallHeight=mix(wallHeight,grain*.02+.05,drift);}`,
`outgoingLight+=diffuseColor.rgb*vec3(1.,.90,.76)*exp(-max(vWash.x,0.)*.17)*.85*wallLamp;`);}
/** Warm light each lit window throws on the masonry around it; additive cards, merged by the caller. */
export function windowSpill(cards){
 const position=[],uv=[],index=[];for(const {matrix,w,h}of cards){const first=position.length/3;for(const [x,y]of [[-1,-1],[1,-1],[1,1],[-1,1]]){const p=new T.Vector3(x*(w*.5+1.05),h*.42+y*(h*.5+1.15),.075).applyMatrix4(matrix);position.push(p.x,p.y,p.z);uv.push(x,y);}index.push(first,first+1,first+2,first,first+2,first+3);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(position,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,vertexShader:'varying vec2 vUv;varying float far;void main(){vUv=uv;vec4 p=modelViewMatrix*vec4(position,1.);far=1.-smoothstep(120.,260.,-p.z);gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec2 vUv;varying float far;void main(){vec2 p=abs(vUv);float d=length(max(p-vec2(.18,.42),0.)/vec2(.82,.58));float a=pow(max(0.,1.-d),2.2)*mix(1.,.7,vUv.y*.5+.5);gl_FragColor=vec4(vec3(1.,.60,.27)*a*.20*far,1.);}'});
 const mesh=new T.Mesh(g,m);mesh.name='winter-palace-window-spill';mesh.renderOrder=2;mesh.userData.cameraIgnore=true;return mesh;
}
