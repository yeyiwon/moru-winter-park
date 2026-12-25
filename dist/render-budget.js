export function projectedCharacterHeight(camera,position,height){
 const distance=Math.max(1,Math.hypot(camera.position.x-position.x,camera.position.y-position.y,camera.position.z-position.z));
 return 1.6*height/(2*Math.tan(camera.fov*Math.PI/360)*distance);
}
// Slow down quality changes, not movement. Ignore background-tab pauses and
// require sustained spare frame time before restoring a higher resolution.
export function createRenderBudget({pixelRatio=1,mobile=false,mode='auto'}={}){
 let level=mobile?1:0,count=0,total=0,started=0,changed=0,fastWindows=0,windowStarted=0,before=0,hold=0;
 const ratios=()=>mobile?[1.75,1.5,1.5,1.25,1.25]:[1.5,1.5,1.25,1.25,1.25];
 // Effects go before pixels, and the picture never drops under 1.25x: below that a Retina screen shows blocks.
 // Only the last step, for a GPU shared with other heavy programs, trades multisampling for speed and keeps the edge filter. Two samples plus the edge filter look like four at 1.5x and halve the largest buffer; the fixed count also spares the driver a pipeline rebuild (270 ms) per step.
 function settings(){const manual=mode!=='auto',tier=manual?({ultra:0,high:0,medium:2,low:3})[mode]:level;return{ultra:mode==="ultra",quality:manual?mode==="ultra"?"high":mode:tier>=3||mobile&&tier===2?'low':tier<1&&!mobile?'high':'medium',pixelRatio:Math.min(pixelRatio,mode==="ultra"?2:ratios()[tier]),samples:manual&&tier===0?4:tier===4?0:2,shadowSize:mode==="ultra"?(mobile?2048:4096):mobile?(tier<2?1024:512):tier<2?2048:tier===2?1024:512,shadowInterval:(mobile?[1/24,1/15,1/10,1/8,1/8]:[1/24,1/20,1/15,1/12,1/12])[tier]};}
 return{
  get mode(){return mode;},get settings(){return settings();},
  setMode(value){mode=['auto','ultra','high','medium','low'].includes(value)?value:'auto';count=total=started=changed=fastWindows=windowStarted=before=hold=0;if(mode==='auto')level=mobile?1:0;return settings();},
  viewport(dpr,compact){pixelRatio=dpr;mobile=compact;return settings();},
  /** `gpu`: measured GPU milliseconds, or null where the browser has no timer. */
  sample(milliseconds,now,gpu=null){
   if(mode!=='auto'||milliseconds<=0||milliseconds>=1000)return false;
   if(!started){started=now;return false;}if(now-started<2000)return false;
   if(!windowStarted)windowStarted=now;total+=Math.min(120,milliseconds);count++;if(count<90&&(count<24||now-windowStarted<2000))return false;const average=total/count;count=total=windowStarted=0;
   // A frame held up by scripts or a busy computer is not shortened by fewer pixels: if the last step down
   // bought nothing, give the picture back and leave it alone for a minute.
   if(before&&now-changed>5000){const idle=average>before*.93&&average<50&&(gpu===null||gpu<(mobile?24:13));before=0;if(idle){level--;changed=now;hold=now+60000;fastWindows=0;return true;}}
   // Late frames with an idle GPU are a CPU problem; dropping quality would only spoil the picture.
   // Far over budget there is nothing to wait for: the next step may follow at once.
   if(average>(mobile?36:22)&&(gpu===null||gpu>(mobile?24:13))&&level<4&&now-changed>(gpu>(mobile?48:26)?1500:5000)&&now>=hold){before=average;level++;changed=now;fastWindows=0;return true;}
   fastWindows=average<(mobile?25:17.6)?fastWindows+1:0;
   if(fastWindows>=4&&level>0&&now-changed>15000){level--;changed=now;fastWindows=0;return true;}return false;
  }
 };
}
