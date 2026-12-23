// Soap film shared by every bubble. Colour comes from the path difference in a film that is thin at the
// crown, thick at the foot and stirred by slow eddies, so no two bubbles or moments match.
// The two reflections (bright sky above, its inverted twin below) are what the eye reads as hollow.
export const soapFilm=`
float filmHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float filmNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 o=vec2(0.,1.);return mix(mix(mix(filmHash(i),filmHash(i+o.yxx),f.x),mix(filmHash(i+o.xyx),filmHash(i+o.yyx),f.x),f.y),mix(mix(filmHash(i+o.xxy),filmHash(i+o.yxy),f.x),mix(filmHash(i+o.xyy),filmHash(i+1.),f.x),f.y),f.z);}
vec4 soap(vec3 n,vec3 v,vec3 local,float seed,float t){
 float c=clamp(abs(dot(n,v)),0.,1.),fresnel=.035+.965*pow(1.-c,4.2);
 vec3 w=local*1.7+vec3(seed*9.,t*.10,seed*4.);w+=(vec3(filmNoise(w+3.),filmNoise(w+11.),filmNoise(w+19.))-.5)*1.5;
 float film=mix(170.,620.,smoothstep(1.,-1.,local.y))+(filmNoise(w*vec3(1.,2.4,1.))-.5)*430.,path=2.*1.33*film*sqrt(1.-(1.-c*c)/1.769);
 vec3 hue=.5-.5*cos(6.28318*path/vec3(640.,535.,455.));
 vec3 r=reflect(-v,n),back=reflect(-v,-n*vec3(1.,1.,-1.));
 float key=smoothstep(.90,.985,dot(r,normalize(vec3(-.45,.62,.64)))),twin=smoothstep(.93,.99,dot(back,normalize(vec3(-.40,.55,.73))))*.45,sky=smoothstep(-.2,.9,r.y)*.35+.25;
 vec3 light=mix(vec3(.55,.70,.95),vec3(1.),.35)*sky;vec3 color=hue*1.25*light+vec3(1.,.96,.88)*(key+twin);
 float alpha=clamp(fresnel*.72+.03+.10*dot(hue,vec3(.33))*(1.-c*.6)+key*.75+twin*.5,0.,.92);return vec4(color/max(alpha,.12)*mix(.35,1.,fresnel)*.8+vec3(key+twin)*.5,alpha);
}`;
