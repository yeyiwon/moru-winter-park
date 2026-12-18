// A private 74-second visual score. All coordinates are virtual scene units.
export function palaceNight(){
 const cues=[];
 const pearl='#ffeed3',ice='#87e6ff',gold='#ffc36e',rose='#ff809a',blue='#6d92ff';
 function bloom(t,x,y,pattern,color,size=1,motif=''){
  cues.push({at:t-2.4,x,y:5,z:-79,launchX:x*.46,launchZ:-34,height:y-5,flight:2.4,pattern,color,size,motif,tilt:.35,wind:.15,life:pattern==='willow'?5.4:4})
 }
 function pair(t,x,y,pattern,color,size,motif){for(const side of [-1,1])bloom(t,side*x,y,pattern,color,size,motif)}
 bloom(4.3,0,107,'peony',ice,1.16,'lotus');
 pair(9,37,69,'ring',pearl,.84,'orbit');
 for(let i=-2;i<=2;i++)bloom(14+i*.49,i*25,94-14*Math.abs(i),'glitter',i===0?pearl:ice,.69);
 pair(20.2,39,73,'star',ice,.87);
 bloom(22,0,95,'double',pearl,1.07);
 bloom(28,0,102,'peony',rose,1.28,'lotus');
 pair(30.2,46,69,'peony',gold,.69,'lotus');
 pair(36,28,79,'wheel',rose,.71);
 bloom(40.2,0,102,'ring',blue,1.28,'orbit');
 for(let i=-2;i<=2;i++)bloom(46.6+.58*Math.abs(i),i*25,90-11*Math.abs(i),'willow',gold,.96);
 pair(54,39,66,'glitter',pearl,.69);
 bloom(56,0,97,'willow',gold,1.24);
 for(let i=-3;i<=3;i++)bloom(62.4+.29*i,i*19,84-8*Math.abs(i),'peony',i%2?blue:pearl,.62);
 pair(66,42,69,'double',rose,.82);
 bloom(66.55,0,106,'peony',gold,1.32,'lotus');
 pair(67.6,29,83,'willow',pearl,1.15);
 return cues.sort((a,b)=>a.at-b.at)
}
