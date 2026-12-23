// World-space grain survives batching; no texture downloads or per-frame CPU work.
export function ryokanFinish(material,kind='wood',contact){
 const count=contact?contact.rects.length/4:0;
 material.onBeforeCompile=shader=>{
  if(contact){shader.uniforms.rfFoot={value:new Float32Array(contact.rects)};shader.uniforms.rfRoom={value:new Float32Array(contact.room)};shader.uniforms.rfFloor={value:contact.floor};}
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRyokanFinish;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRyokanFinish=(modelMatrix*vec4(position,1.)).xyz;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
   varying vec3 vRyokanFinish;
   ${contact?`uniform vec4 rfFoot[${count}];uniform vec4 rfRoom;uniform float rfFloor;
   // Contact shading: how close this point is to a furniture footprint or a wall, fading out above the floor.
   float rfContact(vec3 p){float occ=0.;for(int i=0;i<${count};i++){vec2 d=max(abs(p.xz-rfFoot[i].xy)-rfFoot[i].zw,0.);occ=max(occ,exp(-dot(d,d)*7.));}vec2 w=rfRoom.zw-abs(p.xz-rfRoom.xy);occ=max(occ,.7*exp(-min(w.x,w.y)*min(w.x,w.y)*5.));return occ*(1.-smoothstep(.05,.7,p.y-rfFloor));}`:''}
   float rfHash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
   float rfNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(rfHash(i),rfHash(i+vec3(1,0,0)),f.x),mix(rfHash(i+vec3(0,1,0)),rfHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(rfHash(i+vec3(0,0,1)),rfHash(i+vec3(1,0,1)),f.x),mix(rfHash(i+vec3(0,1,1)),rfHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
  `).replace('#include <color_fragment>',`#include <color_fragment>
   vec3 rp=vRyokanFinish;
   ${kind==='paper'?`float fiber=rfNoise(rp*vec3(110.,16.,83.))*.6+rfNoise(rp*vec3(19.,130.,31.))*.4;diffuseColor.rgb*=.88+.18*fiber;`:kind==='plaster'?`float lime=rfNoise(rp*11.)*.65+rfNoise(rp*70.)*.35;diffuseColor.rgb*=.9+.14*lime;`:kind==='tatami'?`float weave=sin(rp.x*210.)*sin(rp.z*103.);float straw=rfNoise(rp*vec3(46.,1.,4.));diffuseColor.rgb*=.88+.04*weave+.16*straw;`:kind==='wood'?`float grain=sin(rp.x*77.+sin(rp.z*.7+rp.y*.2)*4.+rfNoise(rp*1.8)*5.);float pore=rfNoise(rp*vec3(35.,3.,4.));diffuseColor.rgb*=.94+.025*grain+.08*pore;`:`float stone=rfNoise(rp*2.)*.55+rfNoise(rp*9.)*.3+rfNoise(rp*36.)*.15;diffuseColor.rgb*=.76+stone*.4;`}
   ${contact?'diffuseColor.rgb*=1.-.46*rfContact(rp);':''}
  `);
  // The oiled floor mirrors what surrounds it: the tank to the north and lamplit paper on the other walls.
  if(contact?.tank&&kind==='wood')shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`{vec3 rp=vRyokanFinish,eye=normalize(cameraPosition-rp),up=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz);float flat_=smoothstep(.97,.995,up.y)*(1.-smoothstep(.10,.16,rp.y-rfFloor));
   if(flat_>0.){float board=rfHash(vec3(floor(rp.x/.7),floor(rp.z/4.2),3.));vec3 r=reflect(-eye,normalize(vec3((rfNoise(rp*vec3(9.,1.,1.4))-.5)*.012+(board-.5)*.005,1.,(rfNoise(rp*vec3(7.,1.,2.)+5.)-.5)*.010)));
    // Signs never reach zero here: a ray straight down the middle once gave a negative distance and an infinite glow.
    vec2 way=vec2(r.x<0.?-1.:1.,r.z<0.?-1.:1.),span=max((rfRoom.zw-way*(rp.xz-rfRoom.xy))/max(abs(r.xz),vec2(1e-3)),0.);float tx=span.x,tz=span.y,reach=min(tx,tz);vec3 hit=rp+r*reach;
    float h=hit.y-rfFloor,tank=smoothstep(-1.2,1.2,tx-tz)*step(r.z,0.)*smoothstep(.2,2.2,h)*(1.-smoothstep(5.,10.5,h));
    vec3 water=mix(vec3(.02,.17,.24),vec3(.09,.42,.54),smoothstep(1.,8.5,h))*(.85+.3*rfNoise(vec3(hit.x*.5,h*.35,1.))),paper=vec3(.42,.33,.21)*smoothstep(.2,1.8,h)*(1.-smoothstep(3.,8.5,h))*(.78+.22*step(.08,fract(hit.x*.7+hit.z*.7)));
    float fresnel=.03+.52*pow(1.-max(dot(eye,up),0.),4.);outgoingLight+=mix(paper,water,tank)*fresnel*exp(-reach*.018)*(1.-.8*rfContact(rp))*flat_;}}
#include <opaque_fragment>`);
 };
 material.customProgramCacheKey=()=>`ryokan-${kind}-v66-${count}-${!!contact?.tank}`;
 return material;
}
