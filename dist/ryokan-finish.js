// World-space grain survives batching; no texture downloads or per-frame CPU work.
export function ryokanFinish(material,kind='wood',contact){
 const count=contact?contact.rects.length/4:0;
 material.onBeforeCompile=shader=>{
  if(contact){shader.uniforms.rfFoot={value:new Float32Array(contact.rects)};shader.uniforms.rfRoom={value:new Float32Array(contact.room)};shader.uniforms.rfFloor={value:contact.floor};}
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRyokanFinish;varying vec2 vWoodUv;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWoodUv=uv;vRyokanFinish=(modelMatrix*vec4(position,1.)).xyz;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
   varying vec3 vRyokanFinish;
   ${contact?`uniform vec4 rfFoot[${count}];uniform vec4 rfRoom;uniform float rfFloor;
   // Contact shading: how close this point is to a furniture footprint or a wall, fading out above the floor.
   float rfContact(vec3 p){float occ=0.;for(int i=0;i<${count};i++){vec2 d=max(abs(p.xz-rfFoot[i].xy)-rfFoot[i].zw,0.);occ=max(occ,exp(-dot(d,d)*7.));}vec2 w=rfRoom.zw-abs(p.xz-rfRoom.xy);occ=max(occ,.7*exp(-min(w.x,w.y)*min(w.x,w.y)*5.));return occ*(1.-smoothstep(.05,.7,p.y-rfFloor));}`:''}
   float woodRing=0.;varying vec2 vWoodUv;
   float rfHash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
   float rfNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(rfHash(i),rfHash(i+vec3(1,0,0)),f.x),mix(rfHash(i+vec3(0,1,0)),rfHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(rfHash(i+vec3(0,0,1)),rfHash(i+vec3(1,0,1)),f.x),mix(rfHash(i+vec3(0,1,1)),rfHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
  `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   ${kind==='wood'?'roughnessFactor*=.84+.3*woodRing;':''}`).replace('#include <color_fragment>',`#include <color_fragment>
   vec3 rp=vRyokanFinish;
   ${kind==='paper'?`float fiber=rfNoise(rp*vec3(110.,16.,83.))*.6+rfNoise(rp*vec3(19.,130.,31.))*.4;diffuseColor.rgb*=.88+.18*fiber;`:kind==='cloth'?`// Woven linen: crossing threads near the eye, slubs and faint folds from further away.
    float slub=rfNoise(rp*vec3(70.,8.,9.))*.5+rfNoise(rp*vec3(9.,8.,70.))*.5,near=1.-smoothstep(1.5,6.,distance(cameraPosition,rp));diffuseColor.rgb*=.84+.2*slub+.07*near*(sin(rp.x*620.)*sin(rp.z*620.+rp.y*620.))-.07*rfNoise(rp*2.6);`:kind==='plaster'?`float lime=rfNoise(rp*11.)*.65+rfNoise(rp*70.)*.35;diffuseColor.rgb*=.9+.14*lime;`:kind==='tatami'?`float weave=sin(rp.x*210.)*sin(rp.z*103.);float straw=rfNoise(rp*vec3(46.,1.,4.));diffuseColor.rgb*=.88+.04*weave+.16*straw;`:kind==='wood'?`// Growth rings run along each piece: the longer side of a face is read from how its uv square is stretched in the world.
    vec2 ux=dFdx(vWoodUv),uy=dFdy(vWoodUv);vec3 px=dFdx(rp),py=dFdy(rp),su=px*uy.y-py*ux.y,sv=py*ux.x-px*uy.x;vec3 along=dot(su,su)>dot(sv,sv)*1.3?su:dot(sv,sv)>dot(su,su)*1.3?sv:vec3(1.,0.,0.);
    float plank=0.;${contact?.tank?'if(rp.y<rfFloor+.04){along=vec3(0.,0.,1.);plank=rfHash(vec3(floor((rp.x-rfRoom.x+20.65)/.7),floor(rp.z/4.2),1.));}':''}
    along=normalize(along+vec3(1e-6));along=abs(along.x)>.7?vec3(1.,0.,0.):abs(along.y)>.7?vec3(0.,1.,0.):vec3(0.,0.,1.);
    float run=dot(rp,along);vec3 across=rp-along*run+plank*7.;float figure=(across.x+across.y*.8+across.z)*7.5+rfNoise(across*2.1+along*(run*.42+plank*31.))*4.6+rfNoise(across*6.+along*run*1.3)*.7;
    float fine=1.-smoothstep(.25,.9,fwidth(figure)),ring=fract(figure);ring=smoothstep(0.,.8,ring)*(1.-smoothstep(.86,1.,ring));float pore=rfNoise(across*105.+along*run*3.5);
    woodRing=ring*fine;diffuseColor.rgb*=mix(vec3(1.),vec3(1.1,1.06,1.)-vec3(.26,.32,.36)*ring,fine)*(.93+.13*pore)*(.88+.24*plank+.12*(1.-step(.0001,plank)));`:`float stone=rfNoise(rp*2.)*.55+rfNoise(rp*9.)*.3+rfNoise(rp*36.)*.15;diffuseColor.rgb*=.76+stone*.4;`}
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
 material.customProgramCacheKey=()=>`ryokan-${kind}-v67-${count}-${!!contact?.tank}`;
 return material;
}
