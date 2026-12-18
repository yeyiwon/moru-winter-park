// The palace and snow share a local clock. No scheduling or networking.
import {Vector2} from './vendor/three.module.js';
export const tide={tideAge:{value:0},tideAmount:{value:0},tideFeet:{value:new Vector2()}};
export const oceanInk=`
uniform float tideAge,tideAmount;
uniform vec2 tideFeet;
// A continuous landscape in palace coordinates. There is no screen-space overlay.
float inkHash(vec2 p){return fract(sin(dot(p,vec2(57.21,11.93)))*43758.21);}
float inkBox(vec2 p,vec2 h){vec2 d=abs(p)-h;return 1.-smoothstep(-.045,.055,max(d.x,d.y));}
float ridge(float x){return 1.-abs(fract(x)*2.-1.);}
vec3 mappedSilk(vec3 p,float region){
 float t=tideAge, phase=t*.130899694, drift=sin(phase);
 float x=p.x,y=p.y;
 float dawn=smoothstep(24.,40.,t)*(1.-smoothstep(40.,48.,t));
 vec3 deep=vec3(.012,.019,.099),haze=mix(vec3(.04,.42,.67),vec3(1.2,.28,.105),dawn);
 vec3 sky=mix(haze,deep,smoothstep(13.,31.,y));
 float w=sin(x*.28+phase*2.+sin(phase+x*.11))+cos(x*.51-phase);
 float veil=exp(-.024*pow(abs(y-24.-w*2.8),2.));
 sky+=mix(vec3(.02,.74,.56),vec3(.55,.11,.43),.45+.42*sin(x*.4+phase))*veil*(.8+.19*sin(x*2.1+phase));
 vec2 lunar=vec2(x-4.5*drift,y-18.3-2.*cos(phase));
 float d=length(lunar);
 sky+=vec3(.9,.42,.14)*exp(-.046*d*d);
 sky=mix(sky,vec3(2.8,1.6,.54)*(.96+.04*sin(y*8.)),1.-smoothstep(4.28,4.38,d));
 float X=x+.65*drift;
 float peaks=9.3+5.4*ridge(X*.068+.28)+2.9*ridge(X*.125+.62)+.7*ridge(X*.44)+.2*ridge(X*1.35);
 float side=step(.5,fract(X*.068+.28));
 vec3 rock=mix(vec3(.025,.074,.26),vec3(.08,.25,.46),side);
 rock=mix(rock,vec3(.54,.79,1.24)+dawn*vec3(.72,.17,0.),smoothstep(peaks-2.3,peaks-.35,y+.69*sin(X*3.5)+side));
 sky=mix(sky,rock,1.-smoothstep(peaks-.06,peaks+.07,y));
 float nearH=7.+2.*sin(.39*x+phase)+.46*ridge(.76*x);
 sky=mix(sky,vec3(.016,.074,.124),1.-smoothstep(nearH,nearH+.08,y));
 // Deep forest and a distant village under snow.
 for(int i=0;i<2;i++){
  float k=float(i),u=x*(.72+.55*k)+drift*(.7+k);
  float seed=inkHash(vec2(floor(u),k)),v=y-(3.+k*2.+sin(u*.25)*.65);
  float h=2.+seed*4.;
  float edge=(1.-v/h)*.53+.062*fract(v*1.7);
  float tree=step(0.,v)*step(v,h)*(1.-smoothstep(edge,edge+.045,abs(fract(u)-.5)));
  sky=mix(sky,mix(vec3(.007,.015,.056),vec3(.08,.18,.25),step(.8,fract(v*1.7))),tree);
 }
 float track=11.85+.033*x;
 float engine=(t-9.)*2.68-22.;
 float dx=engine-x;
 if(dx>0.&&dx<20.){
  vec2 car=vec2(mod(dx,4.)-2.,y-track-1.05);
  float body=inkBox(car,vec2(1.94,.89));
  sky=mix(sky,vec3(1.1,.023,.012),body);
  sky+=vec3(2.7,1.48,.39)*inkBox(vec2(mod(dx,.95)-.475,car.y-.1),vec2(.285,.35))*inkBox(car,vec2(1.69,.56));
  sky+=vec3(.64,.82,1.)*inkBox(car-vec2(0.,.9),vec2(1.96,.12));
 }
 sky+=vec3(1.9,1.12,.28)*exp(-.48*dot(vec2(dx,y-track-.7),vec2(dx,y-track-.7)));
 vec2 grid=p.xy*1.16+vec2(.5*sin(phase+p.y*.2),t*.43);
 float seed=inkHash(floor(grid));
 vec2 flake=fract(grid)-.5+.23*sin(seed*vec2(71.,39.));
 sky+=vec3(.75,.93,1.2)*smoothstep(.57,.87,seed)*(1.-smoothstep(.017,.117,length(flake)));
 if(region==5.)sky=mix(sky,vec3(1.42,.65,.17),.23);
 return sky;
}`;
export const floorSilk=`
uniform float tideAge,tideAmount;
uniform vec2 tideFeet;
vec3 silkSnow(vec2 p){
 float t=tideAge*.130899694;
 float ripple=sin(p.y*3.+sin(p.x*1.6+t))*.55+sin(p.y*8.+2.*t)*.22;
 float glint=exp(-.063*pow(abs(p.x-4.5*sin(t)+ripple),2.));
 vec3 wash=mix(vec3(.028,.11,.26),vec3(.6,.26,.055),glint*(.6+.32*ripple));
 return wash*(1.-smoothstep(12.,43.,length(p)))+vec3(.24,.14,.045)*exp(-.53*length(p-tideFeet));
}`;
