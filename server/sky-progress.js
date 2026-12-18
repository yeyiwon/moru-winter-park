// One short-lived status per visitor on the local preview server. No answer or score.
import {canStartObservatoryQuiz} from '../snowfilm/observatory-layout.js';
export function createSkyProgress(){
 const active=new Map();
 function prune(now){
  for(const [id,state] of active)if(now-state.at>=6000||state.round!==Math.floor(now/60000))active.delete(id);
 }
 return {prune,update(self,pose,people,now){
  prune(now);
  const status=pose.sky;
  if(active.get(self.id)?.at>now)return;
  if(self.region!=='museum'||!canStartObservatoryQuiz(pose)||!status||
     status.round!==Math.floor(now/60000)||typeof status.solved!=='boolean'){
   active.delete(self.id);return;
  }
  active.set(self.id,{at:now,round:status.round,solved:status.solved,room:self.room});
  const peers=[];
  for(const p of people){
   const other=active.get(p.id);
   if(p.id!==self.id&&p.region==='museum'&&other?.room===self.room&&other?.round===status.round&&canStartObservatoryQuiz(p))
    peers.push({id:p.id,solved:other.solved});
  }
  return {round:status.round,peers};
 }};
}
