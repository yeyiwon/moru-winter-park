// A person who has never skied here: keys are only on or off, every decision is `delay` seconds late,
// the aim is rough and nothing happens until the run is clearly drifting off the middle of the view.
import {createRideController} from '../dist/winter-rides.js';
import {resortRides,skiStarts,skiRuns,skiRunCenter,skiRunHalfWidth,skiArrival} from '../dist/resort-layout.js';
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function noviceRun(id,{gear='ski',delay=.25,slack=.16,aim=.12,seed=1,guide=false,keys=null,limit=240}={}){
 let s=seed*16807%2147483647;const random=()=>(s=s*16807%2147483647)/2147483647;
 const r=createRideController(resortRides),run=skiRuns.find(q=>q.id===id);if(!r.start('ski',skiStarts.find(q=>q.id===id),gear))throw Error('start '+id);
 let p=r.update(0,{}),t=0,error=0,next=0,key=0;const seen=[],out={id,gear,time:0,finished:false,edge:0,edgeHits:0,crashes:0,stuck:0,reversals:0,top:0,mean:0,wide:0,path:0};let was=false,wasCrash=false,moving=0;
 const step=1/60;while(t<limit&&p.z<Math.min(run.finish-12,skiArrival.startZ)){
  const look=10+p.speed*.9,to=Math.atan2(skiRunCenter(p.z+look,p.runId)-p.x,look);
  if(t>=next){error=(random()*2-1)*aim;next=t+.6;}
  seen.push(wrap((p.course??0)-to)+error);const late=seen[Math.max(0,seen.length-1-Math.round(delay/step))];
  // Release at the middle, press again only once it is clearly off: that is what a finger does.
  const want=key?(Math.sign(late)===key&&Math.abs(late)>.03?key:0):Math.abs(late)>slack?Math.sign(late):0;if(want&&want!==key&&key!==undefined)out.reversals++;key=want;
  const input=keys?keys(p,t,key):{push:true,steer:key};if(guide)input.guide='easy';const q=r.update(step,input);t+=step;if(!q.mode)break;
  const edge=q.recovery>.15;if(edge){out.edge+=step;if(!was)out.edgeHits++;}was=edge;if(q.crash>0&&!wasCrash)out.crashes++;wasCrash=q.crash>0;
  if(t>3&&q.speed<3)out.stuck+=step;out.top=Math.max(out.top,q.speed);out.path+=q.speed*step;out.wide=Math.max(out.wide,Math.abs(q.x-skiRunCenter(q.z,q.runId))/skiRunHalfWidth(q.z,q.runId));p=q;
 }
 out.time=t;out.finished=t<limit;out.mean=out.path/t;for(const k in out)if(typeof out[k]==='number')out[k]=+out[k].toFixed(2);return out;
}
if(process.argv[1]===new URL(import.meta.url).pathname){
 const mean=(a,k)=>+(a.reduce((n,o)=>n+o[k],0)/a.length).toFixed(1);
 for(const [name,o]of [['초보',{}],['아주 느린 초보',{delay:.4,slack:.24,aim:.2}],['W만 누름',{keys:()=>({push:true,steer:0})}]])for(const gear of ['ski','board'])for(const id of ['easy','curve','main','advanced','explore']){
  const a=[1,2,3,4,5,6].map(seed=>noviceRun(id,{...o,gear,seed}));console.log(name.padEnd(9),gear.padEnd(5),id.padEnd(8),'완주',a.filter(r=>r.finished).length+'/6','시간',mean(a,'time'),'벽접촉',mean(a,'edgeHits'),'벽초',mean(a,'edge'),'넘어짐',mean(a,'crashes'),'멈춤',mean(a,'stuck'),'키전환',mean(a,'reversals'),'최고',mean(a,'top'),'평균',mean(a,'mean'));}
}
