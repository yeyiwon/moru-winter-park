import {festivalLight} from './show-reflection.js';
// One set of strand shading for every long coat, so a tail cannot drift away from the body it belongs to.
export function coatShading(shader,outdoor=true){
 shader.uniforms.festivalLight=festivalLight;
 shader.fragmentShader='uniform vec3 festivalLight;varying float strandT;varying float glint;varying float faceSoft;\n'+shader.fragmentShader
   .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal*=faceDirection;')
   .replace('#include <opaque_fragment>',`float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
    float silk=smoothstep(.25,1.,strandT);
    outgoingLight*=mix(.72+.19*faceSoft,1.02,smoothstep(.0,.85,strandT))*(.99+.185*glint);
    vec3 sheenColor=sqrt(max(diffuseColor.rgb,vec3(0.)));
    outgoingLight+=sheenColor*silk*(.014+.27*edge)*(.7+.5*glint);
    
    ${outdoor?`// A broad sky reflection keeps fine fibres legible against white ground.
    float sky=clamp(.5+.5*normal.y,0.,1.);
    vec3 bounce=vec3(1.12,.81,.56)*(.76+.24*sky)*(.89+.19*glint);
    outgoingLight=mix(outgoingLight,diffuseColor.rgb*bounce,.46);
    outgoingLight+=sheenColor*(.03+.19*edge)*sky;
    outgoingLight+=sheenColor*edge*sky*silk*(vec3(.13,.105,.078)+festivalLight*1.8);`:''}
    #include <opaque_fragment>`);
}
