// One architectural footprint keeps the stonework, promenade and collision in agreement.
export const castleLayout=Object.freeze({
 x:0,z:-14,width:34.6,height:59.4,
 passage:Object.freeze({x:0,z:-18,halfWidth:4.25,height:7.2,frontZ:-8,backZ:-27}),
 plaza:Object.freeze({x:0,z:-3,rx:19,rz:12}),
});
// `lantern` is the open, lit gallery between the shaft and the roof; it is part of `height`.
const pair=t=>[{...t,x:-t.x},t];
export const castleTowers=Object.freeze([
 {x:0,z:-5,r:2.15,base:22,height:19.5,roof:17,central:true,lantern:4.2},
 ...pair({x:7.2,z:-6.5,r:1.55,base:0,height:30.5,roof:12.5,lantern:2.9}),
 ...pair({x:14,z:-2.5,r:2.1,base:0,height:18,roof:11.5}),
 ...pair({x:10.2,z:-8,r:1,base:12.6,height:10.5,roof:8.4}),
 ...pair({x:4.1,z:-1.5,r:.62,base:20,height:7.6,roof:6.4}),
 ...pair({x:4.1,z:-7.9,r:.62,base:20,height:7.6,roof:6.4}),
]);
// w/d are half extents, matching the world's movement obstacles.
export const castleObstacles=[-1,1].flatMap(side=>[
 {x:side*8.05,z:-18.2,w:3.55,d:5.6},
 {x:side*14,z:-16.5,r:2.38},
 {x:side*7.2,z:-20.5,r:1.85},
]);

export const castleView=Object.freeze({distance:42,yaw:.33,pitch:.04,lookHeight:10,fov:56});
