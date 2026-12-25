import * as T from './vendor/three.module.js';
// Snow, rock and needles hashed the same random grid again for every pixel: about 160 hashes on a ski slope.
// Each texel holds the four corners of one grid cell, so a noise lookup is one fetch and still blends in full precision.
let texture=null;
function lattice(){
 if(texture)return texture;
 let s=20251;const n=256,value=new Uint8Array(n*n),data=new Uint8Array(n*n*4);for(let i=0;i<value.length;i++){s=s*16807%2147483647;value[i]=(s>>8)&255;}
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)data.set([value[y*n+x],value[y*n+(x+1)%n],value[(y+1)%n*n+x],value[(y+1)%n*n+(x+1)%n]],(y*n+x)*4);
 texture=new T.DataTexture(data,n,n);texture.name='noise-lattice';texture.needsUpdate=true;return texture;
}
export const latticeUniform={get value(){return lattice();}};
export const latticeCode=`uniform highp sampler2D latticeMap;
float lattice2(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec4 v=texelFetch(latticeMap,ivec2(i)&255,0);vec2 m=mix(v.xz,v.yw,f.x);return mix(m.x,m.y,f.y);}
float lattice3(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);ivec2 a=ivec2(i.xy)+int(i.z)*ivec2(37,17);vec4 v=mix(texelFetch(latticeMap,a&255,0),texelFetch(latticeMap,(a+ivec2(37,17))&255,0),f.z);vec2 m=mix(v.xz,v.yw,f.x);return mix(m.x,m.y,f.y);}
`;
