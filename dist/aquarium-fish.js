import * as T from './vendor/three.module.js';
import {causticGLSL,submerge} from './aquarium-water.js';
// Reef fish models: Babylon.js Assets, CC BY 4.0 (see textures/ATTRIBUTION.txt). 1 unit long, head toward +z.
export const reefFish=[
 {name:'grey_snapper',scale:2.3,silver:1.9},{name:'yellow_tang',scale:1.75,silver:1.15},
 {name:'powder_blue_tang',scale:1.9,silver:1.1},{name:'moorish_idol',scale:2,silver:1},
];
// Four large residents travel alone; six shoals each keep one species.
export const fishSpecies=i=>i<4?[3,2,3,2][i]:[0,1,0,2,1,0][i%6];
export function parseFish(buffer){
 const [vertices,indices]=new Uint32Array(buffer,0,2),g=new T.BufferGeometry(),at=8+vertices*12;
 if(buffer.byteLength!==8+vertices*20+indices*2)throw new Error('fish model is damaged');
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(buffer,8,vertices*3),3));
 g.setAttribute('normal',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Int8Array(buffer,at,vertices*4),4),3,0,true));
 g.setAttribute('uv',new T.BufferAttribute(new Uint16Array(buffer,at+vertices*4,vertices*2),2,true));
 g.setIndex(new T.BufferAttribute(new Uint16Array(buffer,at+vertices*8,indices),1));return g;
}
export async function loadReefFish(time,capacity,bounds){
 const base='./textures/fish/',loader=new T.TextureLoader();
 return Promise.all(reefFish.map(async({name,silver},species)=>{
  const [response,map]=await Promise.all([fetch(base+name+'.bin'),loader.loadAsync(base+name+'.webp')]);if(!response.ok)throw new Error(name+' '+response.status);
  const geometry=parseFish(await response.arrayBuffer()),beat=new T.InstancedBufferAttribute(new Float32Array(capacity),1);beat.setUsage(T.DynamicDrawUsage);geometry.setAttribute('beat',beat);
  map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=4;
  const material=submerge(new T.MeshStandardMaterial({map,color:new T.Color(silver,silver,silver),roughness:species?.46:.3,metalness:species?0:.25,side:T.DoubleSide}),'reef-fish',shader=>{
   shader.uniforms.aquariumTime=time;
   // A travelling wave that grows toward the tail, with the normals following it.
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute float beat;varying vec3 vFish;').replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
    float along=clamp(.5-position.z,0.,1.),amplitude=.01+.085*along*along,wave=6.2831*along*.95-beat;float lean=atan(amplitude*5.97*cos(wave));objectNormal.xz=mat2(cos(lean),-sin(lean),sin(lean),cos(lean))*objectNormal.xz;`).replace('#include <begin_vertex>',`#include <begin_vertex>
    transformed.x+=amplitude*sin(wave);vFish=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;`);
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float aquariumTime;varying vec3 vFish;'+causticGLSL).replace('#include <opaque_fragment>',`vec3 upward=normalize((vec4(normal,0.)*viewMatrix).xyz);outgoingLight+=diffuseColor.rgb*lightNet(vFish.xz*1.1,aquariumTime*.55)*max(0.,upward.y*.8+.2)*1.1;
#include <opaque_fragment>`);
  });
  const mesh=new T.InstancedMesh(geometry,material,capacity);mesh.name='aquarium-reef-'+name;mesh.count=0;mesh.boundingSphere=bounds;mesh.userData.keep=true;return mesh;
 }));
}
