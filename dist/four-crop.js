// Coordinates are drawing-buffer pixels, never CSS pixels. Keep the existing lens.
export function frameCrop(W,H,zoom,subjects){
 const max=Math.min(W,H*4/3);
 let w=max/zoom;
 const own=subjects[0];
 let left=own.x-own.r,right=own.x+own.r,top=own.y-1.45*own.r,bottom=own.y+own.r;
 for(const p of subjects.slice(1)){
  const l=Math.min(left,p.x-p.r),r=Math.max(right,p.x+p.r);
  const t=Math.min(top,p.y-1.45*p.r),b=Math.max(bottom,p.y+p.r);
  if(r-l>max||b-t>max*.75)continue;
  left=l;right=r;top=t;bottom=b;
 }
 w=Math.min(max,Math.max(w,(right-left)*1.16,(bottom-top)*1.44));
 const h=w*.75;
 return {w,h,x:Math.max(0,Math.min(W-w,(left+right-w)/2)),y:Math.max(0,Math.min(H-h,(top+bottom-h)/2))};
}
