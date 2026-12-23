import * as T from '/vendor/three.module.js';
const std=o=>new T.MeshStandardMaterial({roughness:.8,...o});
const cache=new Map(),shared=(key,make)=>{if(!cache.has(key))cache.set(key,make());return cache.get(key);};
// Cut-out foliage keeps its shape but takes the map's own colour.
const cutout=s=>s.alphaTest>0&&(s.map||s.alphaMap)?{map:s.alphaMap?null:s.map,alphaMap:s.alphaMap,alphaTest:s.alphaTest,onBeforeCompile:shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','diffuseColor.a*=texture2D(map,vMapUv).a;');}}:{};
const kind=(s,o)=>{const c=s.color||new T.Color('#fff'),h=c.getHSL({}),name=(o.name+' '+(s.name||'')).toLowerCase();
 if(/light|bulb|lamp|bead|star|glow|lantern/.test(name)||s.emissiveIntensity>0&&s.emissive&&s.emissive.r+s.emissive.g+s.emissive.b>.25)return'light';
 if(/roof|navy|slate|dome/.test(name))return'roof';if(/metal|gold|silver|brass/.test(name)||s.metalness>.55)return'metal';
 if(h.h>.22&&h.h<.48&&h.s>.12&&h.l<.4)return'leaf';return h.l<.12?'dark':'wall';};
// A: unglazed white porcelain under a north window, with silver only where people move.
export const porcelain={name:'porcelain',sounding:'#9db4c6',contour:'#8ea6bb',water:'#cddde8',shallows:[[17,'#d3e2ec'],[11,'#dae7ef'],[6,'#e4eef4'],[2.6,'#eef5f8']],snow:'#fbfcfd',run:'#dbe8f3',groomed:'#c6d8e8',path:'#b9c9d8',pathEdge:'#eef3f7',rock:'#b9c7d4',metal:'#aebccb',tree:'#a3b9c6',treeSnow:'#f4f8fa',cable:'#7f93a8',cabin:'#5d7d9d',wall:'#f3f5f7',roof:'#8fa6bc',
 sun:[-.72,.62,.34],softness:.2,sunColor:'#fff6ea',sunPower:2.0,sky:'#d6e6f7',horizon:'#eef1f3',skyPower:1.5,exposure:1.72,
 cast(s,o){const k=kind(s,o);return shared('a'+k+(cutout(s).alphaTest?s.uuid:''),()=>k==='light'?std({color:'#fff3dc',emissive:'#ffc985',emissiveIntensity:.42}):std({color:{wall:'#f2f4f6',roof:'#8ba3ba',metal:'#a9b8c7',light:'#fdfaf2',leaf:'#a9bfc9',dark:'#8ea0b2'}[k],side:T.DoubleSide,...cutout(s)}));}};
// B: the same model after dark, lit from inside, the way the park itself is met.
export const moonlit={name:'moonlit',water:'#10243c',shallows:[[17,'#132a44'],[11,'#18344f'],[6,'#21465f'],[2.6,'#326479']],snow:'#cfdcec',run:'#a9bfdb',groomed:'#93abcb',path:'#8d9fbb',pathEdge:'#c1d0e2',rock:'#4c6180',metal:'#8b9cb4',tree:'#2f5361',treeSnow:'#b7cadb',cable:'#aab9cc',cabin:'#ffd79a',wall:'#c3cede',roof:'#3d5678',
 sun:[-.6,.66,-.1],softness:.12,sunColor:'#c6daf8',sunPower:1.7,sky:'#6b93cf',horizon:'#466595',skyPower:1.7,exposure:1.35,bloom:.5,lamps:[[0,8,2,150],[-41,8,8,110],[16,6,10,60],[-77,6,76,110],[0,8,92,110],[92,5,34,110],[-97,8,-62,30]],
 cast(s,o){const k=kind(s,o);return shared('b'+k+(cutout(s).alphaTest?s.uuid:''),()=>k==='light'?new T.MeshStandardMaterial({color:'#ffe2b0',emissive:'#ffb860',emissiveIntensity:/dome|solid|ceiling/.test(o.name)?.25:.95}):std({color:{wall:'#c6d0e0',roof:'#3f597c',metal:'#a39a86',leaf:'#3c6a6c',dark:'#3a4a63'}[k],side:T.DoubleSide,...cutout(s)}));}};
