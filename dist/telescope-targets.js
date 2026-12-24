// What the hall's telescope can point at, and where it really is right now.
// Planet elements: JPL approximate Keplerian elements (Standish), 1800-2050, J2000. Good to a few arcminutes, far below the eyepiece field.
import {julianDate,precessJ2000,horizontalVector} from './observatory-astronomy.js';
const RAD=Math.PI/180;
const elements={//       a, e, I, L, perihelion, node, then the change of each per century
 earth:[1.00000261,.01671123,-.00001531,100.46457166,102.93768193,0,.00000562,-.00004392,-.01294668,35999.37244981,.32327364,0],
 jupiter:[5.202887,.04838624,1.30439695,34.39644051,14.72847983,100.47390909,-.00011607,-.00013253,-.00183714,3034.74612775,.21252668,.20469106],
 saturn:[9.53667594,.05386179,2.48599187,49.95424423,92.59887831,113.66242448,-.0012506,-.00050991,.00193609,1222.49362201,-.41897216,-.28867794]
};
function heliocentric(name,ms){
 const T=(julianDate(ms)-2451545)/36525,[a,e,I,L,w,O]=elements[name].slice(0,6).map((v,i)=>v+elements[name][i+6]*T),M=(L-w)*RAD;
 let E=M+e*Math.sin(M);for(let i=0;i<8;i++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));
 const x=a*(Math.cos(E)-e),y=a*Math.sqrt(1-e*e)*Math.sin(E),p=(w-O)*RAD,n=O*RAD,i=I*RAD,cp=Math.cos(p),sp=Math.sin(p),cn=Math.cos(n),sn=Math.sin(n),ci=Math.cos(i);
 return[(cp*cn-sp*sn*ci)*x-(sp*cn+cp*sn*ci)*y,(cp*sn+sp*cn*ci)*x-(sp*sn-cp*cn*ci)*y,sp*Math.sin(i)*x+cp*Math.sin(i)*y];
}
function equatorial(x,y,z){const e=23.43928*RAD,Y=y*Math.cos(e)-z*Math.sin(e),Z=y*Math.sin(e)+z*Math.cos(e);return[((Math.atan2(Y,x)/RAD)+360)%360,Math.atan2(Z,Math.hypot(x,Y))/RAD];}
export function planetPosition(name,ms){const p=heliocentric(name,ms),e=heliocentric('earth',ms),v=p.map((n,i)=>n-e[i]),[ra,dec]=equatorial(...v);return{ra,dec,distance:Math.hypot(...v)};}
export function moonPosition(ms){const d=julianDate(ms)-2451545,M=(134.963+13.064993*d)*RAD,l=(218.316+13.176396*d+6.289*Math.sin(M))*RAD,b=5.128*Math.sin((93.272+13.22935*d)*RAD)*RAD,[ra,dec]=equatorial(Math.cos(b)*Math.cos(l),Math.cos(b)*Math.sin(l),Math.sin(b));return{ra,dec};}
// Tilt of a planet's equator toward us, from its fixed pole.
export function ringTilt(ms){const {ra,dec}=planetPosition('saturn',ms),a=40.589*RAD,d=83.537*RAD;return-Math.asin(Math.sin(d)*Math.sin(dec*RAD)+Math.cos(d)*Math.cos(dec*RAD)*Math.cos(ra*RAD-a));}
// Meeus, low accuracy: offsets in Jupiter radii, west positive. Ignoring the phase angle leaves up to about 10 degrees along the orbit.
export function galileanMoons(ms){const d=julianDate(ms)-2451545-planetPosition('jupiter',ms).distance/173;return[[163.8069,203.4058646,5.9057],[358.414,101.2916335,9.3966],[5.7176,50.234518,14.9883],[224.8092,21.4879801,26.3627]].map(([u,rate,r])=>r*Math.sin((u+rate*d)*RAD));}
// field: radius seen in the eyepiece at each magnification, in degrees (sky) or in the body's own radii.
export const telescopeTargets=[
 {id:'moon',name:'달',kind:0,fields:[1.18,.42],focus:.62,note:'빛과 어둠의 경계를 따라가 보세요. 해가 낮게 비치는 곳이라 분화구의 그림자가 가장 길어요.',fullNote:'지금은 보름에 가까워 그림자가 거의 없어요. 대신 아래쪽 티코 분화구에서 사방으로 뻗은 밝은 줄무늬가 잘 보여요.'},
 {id:'jupiter',name:'목성',kind:1,fields:[28,3.2],focus:.44,note:'양옆에 한 줄로 늘어선 점은 갈릴레이가 1610년에 찾아낸 네 위성이에요. 매일 자리가 바뀌어요.'},
 {id:'saturn',name:'토성',kind:2,fields:[9,3],focus:.47,note:'고리 사이의 가는 틈은 카시니 간극이에요. 고리의 기울기는 해마다 달라져요.'},
 {id:'orion-nebula',name:'오리온 대성운',kind:3,fields:[.62,.3],ra:83.82,dec:-5.39,focus:.55,note:'가운데 모여 있는 네 별이 주변 가스를 비추고 있어요. 지금도 별이 태어나는 곳이에요.'},
 {id:'pleiades',name:'플레이아데스',kind:4,fields:[1.05,.6],ra:56.75,dec:24.12,focus:.52,note:'맨눈에는 여섯에서 일곱 개로 보이는 젊은 별들이에요. 푸른 안개는 별빛을 반사하는 먼지예요.'},
 {id:'andromeda',name:'안드로메다은하',kind:5,fields:[1.3,.65],ra:10.68,dec:41.27,focus:.57,note:'맨눈으로 볼 수 있는 가장 먼 천체 중 하나예요. 지금 보이는 빛은 약 250만 년 전에 출발했어요.'}
];
export function targetPosition(target,ms){return target.kind===0?moonPosition(ms):target.kind<3?planetPosition(target.id,ms):{ra:target.ra,dec:target.dec};}
export function targetAltitude(target,ms,site){const p=targetPosition(target,ms),[ra,dec]=precessJ2000(p.ra,p.dec,ms),v=horizontalVector(ra,dec,ms,site);return Math.asin(Math.max(-1,Math.min(1,v[1])))/RAD;}
