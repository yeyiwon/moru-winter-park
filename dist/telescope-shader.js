// Two passes: the sky as the mirror gathers it, then the eye at the eyepiece (focus, trembling air, field stop).
export const vertex='attribute vec2 a;varying vec2 p;void main(){p=a;gl_Position=vec4(a,0.,1.);}';
export const skyFragment=`precision highp float;varying vec2 p;uniform float field,time,phase,tilt,moonsOn;uniform int kind;uniform vec2 pan;uniform vec4 moons;uniform vec4 stars[24];uniform sampler2D moonMap;
float h(vec2 v){vec3 q=fract(vec3(v.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 v){float s=0.,a=.5;mat2 m=mat2(.8,.6,-.6,.8);for(int i=0;i<6;i++){s+=a*n(v);v=m*v*2.03+7.1;a*=.5;}return s;}
vec3 point(vec2 d,float size,vec3 tint){float r=length(d)/field;return tint*(exp(-r*r/(size*size))*2.2+.018*size*size/(r*r+size*size*.8)*20.*exp(-r*7.));}
vec3 dust(vec2 q,float cell,float cut){vec2 g=q/cell,i=floor(g);vec3 s=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c=i+vec2(x,y);float k=h(c+3.7);if(k>cut){vec2 o=c+vec2(h(c+1.3),h(c+9.1));float b=pow(h(c+5.5),5.);s+=point(q-o*cell,.0032+.0035*b,mix(vec3(1.,.82,.62),vec3(.7,.83,1.),h(c+2.2)))*(.12+.8*b);}}return s;}
// Light from the side: a sphere seen flat on.
vec3 moon(vec2 q){float R=.2588,r2=dot(q,q)/(R*R);if(r2>1.)return vec3(0.);vec3 N=vec3(q/R,sqrt(1.-r2));vec2 uv=vec2(.5+atan(N.x,N.z)/6.2831853,.5+asin(N.y)/3.14159265),e=vec2(1./1024.,1./512.);
 float c=texture2D(moonMap,uv).r,dx=texture2D(moonMap,uv+vec2(e.x,0.)).r-texture2D(moonMap,uv-vec2(e.x,0.)).r,dy=texture2D(moonMap,uv+vec2(0.,e.y)).r-texture2D(moonMap,uv-vec2(0.,e.y)).r;
 float a=phase*6.2831853;vec3 L=normalize(vec3(sin(a),.03,-cos(a)));float fine=fbm(uv*vec2(900.,450.))-.5;
 vec3 B=normalize(N-vec3(1.,0.,-N.x)*(dx*1.5+fine*.05)*smoothstep(.05,.4,N.z)-vec3(0.,1.,-N.y)*(dy*1.5+fine*.04)*smoothstep(.05,.4,N.z));float sun=dot(B,L),edge=dot(N,L);
 float lit=smoothstep(-.015,.05,edge)*max(0.,sun);lit=lit/(lit+.35*max(.05,N.z)+.12);float albedo=pow(c,1.25)*1.35*(1.+fine*.16);
 return albedo*(vec3(1.,.97,.91)*lit*1.35+vec3(.05,.065,.09)*.35)*smoothstep(1.,.985,r2);}
vec3 jupiter(vec2 q,out float cover){q=mat2(.9986,.0523,-.0523,.9986)*q;vec2 e=vec2(q.x,q.y/.935);float r2=dot(e,e);cover=1.-smoothstep(.97,1.01,sqrt(r2));if(r2>1.02)return vec3(0.);vec3 N=vec3(e,sqrt(max(0.,1.-r2)));
 float lat=N.y,lon=atan(N.x,N.z)+time*.004;vec2 w=vec2(lon*3.,lat*9.);float turb=fbm(w*vec2(2.2,1.6)+vec2(fbm(w*2.1+4.)*1.6,0.));float y=lat+(turb-.5)*.052;
 float belts=.62*smoothstep(.055,.085,y)*(1.-smoothstep(.17,.21,y))+.82*smoothstep(-.24,-.2,y)*(1.-smoothstep(-.1,-.07,y))+.3*exp(-pow((y-.32)/.02,2.))+.34*exp(-pow((y+.42)/.03,2.))+.25*exp(-pow((y-.5)/.04,2.));
 vec3 c=mix(vec3(.8,.69,.52),vec3(.36,.17,.09),clamp(belts*(.45+.95*turb),0.,1.));c*=.62+.72*fbm(w*vec2(5.,4.)+turb*2.5);c=mix(c,vec3(.86,.8,.68),.5*exp(-pow(y/.045,2.)));c=mix(c,vec3(.55,.52,.5),smoothstep(.55,.95,abs(lat))*.75);
 vec2 s=vec2(mod(lon+1.2,6.2831)-1.35,(lat+.375))/vec2(.2,.085);float spot=length(s+(vec2(turb,fbm(w*4.+9.))-.5)*.75);c=mix(c,vec3(.8,.7,.54),.6*smoothstep(1.7,1.2,spot)*smoothstep(.85,1.15,spot));c=mix(c,vec3(.56,.2,.1),.8*(1.-smoothstep(.55,1.1,spot)));
 return c*pow(max(0.,N.z),.42)*1.02*cover;}
float gap(float r){return smoothstep(1.24,1.27,r)*(.14+.12*smoothstep(1.3,1.5,r))*step(r,1.526)+smoothstep(1.526,1.54,r)*(1.-smoothstep(1.94,1.95,r))*(.72+.22*sin(r*71.)*sin(r*173.)*.6+.12*smoothstep(1.6,1.9,r))+smoothstep(2.02,2.03,r)*(1.-smoothstep(2.262,2.27,r))*.55*(1.-.6*exp(-pow((r-2.214)/.006,2.)));}
vec3 saturn(vec2 q){q=mat2(.9962,-.0872,.0872,.9962)*q;vec2 e=vec2(q.x,q.y/.905);float r2=dot(e,e),s=sin(tilt),k=max(.012,abs(s));vec3 c=vec3(0.);float body=1.-smoothstep(.965,1.01,sqrt(r2));
 if(r2<1.05){vec3 N=vec3(e,sqrt(max(0.,1.-r2)));float y=N.y*cos(tilt)+N.z*s,b=fbm(vec2(atan(N.x,N.z)*2.,y*26.));vec3 a=mix(vec3(.8,.63,.36),vec3(.55,.38,.2),.5+.5*sin(y*17.+b*1.6));a=mix(a,vec3(.62,.58,.47),smoothstep(.65,1.,abs(y)));c=a*pow(max(0.,N.z),.45)*body;}
 vec2 ring=vec2(q.x,q.y/k);float r=length(ring),front=step(0.,-q.y*sign(s)),density=gap(r);
 // The globe hides the far half and shades part of it; the near half crosses the globe.
 float shadow=1.-.88*smoothstep(1.05,.93,length(vec2(q.x-.16*2.,q.y*.0))/1.)*(1.-front)*step(r,2.3);float seen=density*mix(1.-body,1.,front);
 float shade=body*(1.-.45*gap(length(vec2(q.x,(q.y+.05*sign(s))/k)))*front);c*=mix(1.,shade,.6);
 return mix(c,vec3(.8,.67,.47)*(.5+.42*density)*shadow,min(1.,seen*1.05));}
vec3 orion(vec2 q){vec2 v=q*3.1;vec2 w=v+.75*(vec2(fbm(v*1.4+3.),fbm(v*1.4+17.))-.5);float a=fbm(w*2.+8.),fil=1.-abs(2.*fbm(w*3.4+31.)-1.);vec2 c=q-vec2(-.01,-.03);float r=length(c*vec2(.85,1.));
 float fan=exp(-r*8.5)*1.15+exp(-pow(length((q-vec2(.05,-.13)+(a-.5)*.3)*vec2(1.05,.8))/.21,2.))*.42;float bay=smoothstep(.0,.17,length((q-vec2(-.105,.055))*vec2(.75,1.25))+(a-.5)*.16);float g=fan*(.25+1.35*a*a+.55*pow(fil,5.))*(.25+.75*bay);
 vec3 col=mix(vec3(.5,.2,.25),vec3(.36,.55,.52),smoothstep(.26,.03,r+(a-.5)*.25));col=mix(col,vec3(.95,.9,.84),exp(-r*22.)*.6);float wisp=exp(-pow(length(q-vec2(-.03,.16))/.11,2.))*a;
 return col*g*1.05+vec3(.5,.24,.34)*wisp*.55;}
vec3 seven(vec2 q){vec3 c=vec3(0.);for(int i=0;i<10;i++){vec4 s=stars[i];if(s.z>7.)continue;vec2 d=q-s.xy;float streak=fbm(vec2(dot(d,vec2(.6,.8))*26.,dot(d,vec2(-.8,.6))*4.)+float(i));c+=vec3(.2,.38,.8)*exp(-length(d)*(8.+1.4*s.z))*(.25+.95*streak)*(.62-.08*s.z);}return c;}
vec3 galaxy(vec2 q){float a=.96;vec2 d=mat2(cos(a),-sin(a),sin(a),cos(a))*q;d=vec2(d.y,d.x);vec2 e=vec2(d.x,d.y/.24);float r=length(e),core=length(vec2(d.x,d.y/.62)),ang=atan(e.y,e.x);float arm=.5+.5*cos(2.*ang-log(r+.05)*6.+1.),clump=fbm(q*9.);float lane=smoothstep(.35,.75,.5+.5*cos(2.*ang-log(r+.05)*6.-1.1))*smoothstep(.12,.3,r)*(.4+.8*clump)*smoothstep(-.02,.06,-d.y+.03);
 vec3 c=vec3(.42,.5,.66)*exp(-r*2.7)*(.45+.45*arm+.4*(clump-.4))*.95+vec3(1.,.84,.62)*(exp(-core*10.)*.85+exp(-core*42.)*.8);c*=1.-.72*lane*exp(-r*1.1);
 vec2 m=q-vec2(.0,-.4);c+=vec3(.9,.88,.8)*exp(-length(m)*32.)*.75;vec2 t=mat2(.8,.6,-.6,.8)*(q-vec2(.36,.44));c+=vec3(.65,.7,.8)*exp(-length(t*vec2(1.,1.9))*13.)*.36;return c;}
void main(){vec2 q=(p+pan)*field;vec3 c=vec3(.0016,.0022,.0042);
 if(kind==0){float r=length(q)/.2588;c+=moon(q)+vec3(.09,.1,.12)*exp(-max(0.,r-1.)*7.)*.35*(.5-.5*cos(phase*6.2831853));}
 else if(kind==1){float cover;vec3 b=jupiter(q,cover);c+=dust(q,field*.33,.86)*.35*(1.-cover);for(int i=0;i<4;i++){float x=i==0?moons.x:i==1?moons.y:i==2?moons.z:moons.w;vec3 t=i==0?vec3(1.,.88,.62):i==3?vec3(.75,.7,.65):vec3(1.,.96,.88);c+=point(q-vec2(x,x*-.052),.0085,t)*1.15*(1.-cover);}c+=b+vec3(.2,.17,.13)*exp(-max(0.,length(q)-1.)*2.2)*.16;}
 else if(kind==2){c+=dust(q,field*.33,.84)*.35*step(2.4,length(q));c+=saturn(q);c+=point(q-vec2(-6.1,.7),.0075,vec3(1.,.85,.6))*.9+point(q-vec2(3.6,-.35),.0045,vec3(1.))*.5;}
 else{c+=dust(q,field*.045,.8)*(kind==5?.55:.4)+dust(q+4.,field*.12,.6)*.6;if(kind==3)c+=orion(q);else if(kind==4)c+=seven(q);else c+=galaxy(q);
  for(int i=0;i<24;i++){vec4 s=stars[i];if(s.z>8.)continue;float b=pow(2.,-.42*(s.z-3.));vec3 t=mix(vec3(.68,.82,1.),vec3(1.,.74,.45),clamp((s.w+.1)/1.5,0.,1.));c+=point(q-s.xy,.0075+.0065*sqrt(b),t)*(.45+.7*b);}
  if(kind==3)for(int i=0;i<4;i++){vec2 o=i==0?vec2(-.0025,.0012):i==1?vec2(.0,-.0022):i==2?vec2(.0024,-.0002):vec2(-.0002,.0028);c+=point(q-vec2(-.004,-.0)-o*3.2,.0062,vec3(.86,.92,1.))*1.8;}}
 gl_FragColor=vec4(sqrt(clamp(c/(1.+max(vec3(0.),c-.75)*.7),0.,1.)),1.);}`;
export const eyeFragment=`precision highp float;varying vec2 p;uniform sampler2D sky;uniform float blur,time,air,slew,open,pixel;
float h(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
vec3 at(vec2 u){vec3 c=texture2D(sky,u*.5+.5).rgb;return c*c;}
void main(){float r=length(p);vec2 u=p*(1.+.035*r*r);
 // Air between us and the star: slow swells that never leave the image still.
 u+=air*vec2(sin(u.y*9.+time*2.3)+.5*sin(u.y*23.-time*3.7),cos(u.x*8.-time*2.)+.5*cos(u.x*21.+time*4.1))*.0016;
 vec3 c=vec3(0.);float w=0.;if(slew>.01){for(int i=0;i<24;i++){float k=(float(i)+h(p*91.+time))/24.-.5;c+=at(u+vec2(.86,.5)*k*slew*.9);}c/=24.;}
 else if(blur<.0025)c=at(u);
 // Out of focus, a mirror telescope shows every star as a small ring: the secondary shadows the middle.
 else{float turn=h(p*77.)*.5;for(int i=0;i<44;i++){float k=(float(i)+.5)/44.,a=float(i)*2.39996+turn,q=sqrt(mix(.1,1.,k));c+=at(u+vec2(cos(a),sin(a))*q*blur);w+=1.;}c/=w;}
 float fringe=smoothstep(.55,1.,r)*.0035;c=mix(c,vec3(at(u*(1.+fringe)).r,c.g,at(u*(1.-fringe)).b),step(blur,.0025)*step(slew,.01));
 float stop=1.-smoothstep(open-.012-pixel,open-.004,r);c*=stop*(1.-.35*smoothstep(.55,1.,r));
 gl_FragColor=vec4(sqrt(c)+(h(p*313.+fract(time))-.5)/255.,1.);}`;
