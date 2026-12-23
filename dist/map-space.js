import {pathRoutes} from './path-routes.js';
import {alpineHeight,resortRides,skiNetwork,ridgeTransfers,middleTransfer,summitTransfer,gondolaEntry,skiMapDestinations} from './resort-layout.js';
// The guide map folds the world the way painted ski maps do: villages keep their true plan, and the 2 km,
// 900 m mountain behind them closes up with distance so its lower slopes stay readable. Everything drawn on
// the map (terrain, buildings, lifts, routes, the visitor) goes through this one function.
export const FOLD=-45;
export function mapSpace(x,y,z){const d=FOLD-z;return d<=0?[x,y,z]:[x*(.26+.74/(1+d/170)),y*(.105+.895/(1+d/9)),FOLD-40*Math.log1p(d/95)];}
const PACE={walk:4.3,ski:15};
const ground=(x,z)=>z<-60?alpineHeight(x,z):0;
let graph;
function build(){
 const nodes=[];
 const node=([x,y,z],reach)=>{let best=-1,distance=reach;for(let i=0;i<nodes.length;i++){const d=Math.hypot(nodes[i].x-x,nodes[i].y-y,nodes[i].z-z);if(d<distance){distance=d;best=i;}}if(best<0){best=nodes.length;nodes.push({x,y,z,links:[]});}return best;};
 const join=(a,b,kind,points,seconds,both)=>{if(a===b)return;let length=0;for(let i=1;i<points.length;i++)length+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1],points[i][2]-points[i-1][2]);seconds??=length/PACE[kind];nodes[a].links.push({to:b,kind,points,length,seconds});if(both)nodes[b].links.push({to:a,kind,points:[...points].reverse(),length,seconds});};
 const walk=line=>{let last=-1;for(const p of line){const q=[p[0],ground(...p),p[1]],i=node(q,2.2);if(last>=0)join(last,i,'walk',[at(last),at(i)],undefined,true);last=i;}},at=i=>[nodes[i].x,nodes[i].y,nodes[i].z];
 for(const r of pathRoutes){const line=[];r.points.forEach((p,i)=>{if(i){const a=r.points[i-1],n=Math.max(1,Math.round(Math.hypot(p[0]-a[0],p[1]-a[1])/4));for(let k=1;k<=n;k++)line.push([a[0]+(p[0]-a[0])*k/n,a[1]+(p[1]-a[1])*k/n]);}else line.push(p);});walk(line);}
 for(const line of [...ridgeTransfers,middleTransfer,summitTransfer])walk(line.map(p=>[p.x,p.z]));
 // Every named place, lift end and run start is tied to the nearest walkway, never further than a short stroll.
 const tie=(x,z,reach=70)=>{const p=[x,ground(x,z),z],i=node(p,.5),near=nodes.map((n,k)=>({k,d:Math.hypot(n.x-p[0],n.y-p[1],n.z-p[2])})).filter(n=>n.k!==i&&n.d<reach&&nodes[n.k].links.some(l=>l.kind==='walk')).sort((a,b)=>a.d-b.d)[0];if(near)join(i,near.k,'walk',[at(i),at(near.k)],undefined,true);return i;};
 for(const p of skiMapDestinations)tie(p.x,p.z);
 for(const [id,start]of [['lift',skiMapDestinations.find(p=>p.id==='ski')],['upperlift',skiMapDestinations.find(p=>p.id==='ski-right-base')],['ridgelift',skiMapDestinations.find(p=>p.id==='ski-ridge-base')],['gondola',gondolaEntry]]){const ride=resortRides[id],a=tie(start.x,start.z),b=tie(ride.exit[0],ride.exit[2]),line=[at(a),...ride.points.filter((_,i)=>i%6===0),at(b)];join(a,b,id==='gondola'?'gondola':'lift',line,ride.duration);if(ride.baseExit)join(b,a,'gondola',[...line].reverse(),ride.duration);}
 // A run is joined every 12 m, so a transfer track can meet it anywhere on the way down.
 for(const run of skiNetwork){const line=run.points.filter((_,i)=>i%4===0).concat([run.points.at(-1)]).map(p=>[p.x,p.y,p.z]);let last=tie(line[0][0],line[0][2],110);for(let i=1;i<line.length;i++){const b=i===line.length-1?tie(line[i][0],line[i][2],110):node(line[i],10);join(last,b,'ski',[at(last),at(b)]);last=b;}}
 return nodes;
}
// Fastest way a visitor can really go, as legs of one kind of travel each. Lifts run up only; the gondola runs both ways.
export function mapRoute(from,to){
 graph??=build();const nearest=p=>{let best=0,distance=Infinity;graph.forEach((n,i)=>{const d=Math.hypot(n.x-p.x,(n.y-(p.y||0))*1.5,n.z-p.z);if(d<distance&&n.links.length){distance=d;best=i;}});return best;};
 const start=nearest(from),end=nearest(to),cost=new Array(graph.length).fill(Infinity),via=[],open=new Set([start]);cost[start]=0;
 while(open.size){let i=-1;for(const k of open)if(i<0||cost[k]<cost[i])i=k;open.delete(i);if(i===end)break;for(const link of graph[i].links){const c=cost[i]+link.seconds;if(c<cost[link.to]){cost[link.to]=c;via[link.to]={from:i,link};open.add(link.to);}}}
 if(cost[end]===Infinity)return null;
 const links=[];for(let i=end;i!==start;i=via[i].from)links.unshift(via[i].link);
 const legs=[],add=(kind,points,length,seconds)=>{const last=legs.at(-1);if(last?.kind===kind){last.points.push(...points.slice(1));last.length+=length;last.seconds+=seconds;}else legs.push({kind,points:[...points],length,seconds});};
 const stroll=(a,b)=>{const length=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);if(length>.5)add('walk',[a,b],length,length/PACE.walk);},spot=i=>[graph[i].x,graph[i].y,graph[i].z];
 stroll([from.x,from.y||0,from.z],spot(start));for(const l of links)add(l.kind,l.points,l.length,l.seconds);stroll(spot(end),[to.x,to.y||0,to.z]);
 return{legs,length:legs.reduce((n,l)=>n+l.length,0),seconds:legs.reduce((n,l)=>n+l.seconds,0)};
}
