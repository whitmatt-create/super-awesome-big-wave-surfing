/* Every shader. The wave comes from the same table the game reads (see wave.js), so WAVE here and Wave there must stay in step. */
import {NP,NS,PSI0,PSI1,ROW} from './wave.js';
const f=n=>Number.isInteger(n)?n+'.':String(n);
const HEAD=`#version 300 es
precision highp float;precision highp sampler2D;
`;
/* --- the sky, with the mountains behind the lagoon. The water reflects this too, which is why it is a function --- */
const SKY=`
uniform sampler2D uN;uniform vec3 uSun;uniform float uT;
const vec3 SUNC=vec3(1.,.93,.80);
vec3 land(vec3 d,vec3 c,float lod){float a=atan(d.x,d.z),e=d.y/length(d.xz);
 float on=smoothstep(1.75,.9,abs(a+.18));if(on<=0.||e>.6||e<-.03)return c;
 for(int i=0;i<2;i++){float k=float(i),s=a*(.55+.35*k)+k*.37;
  float r=textureLod(uN,vec2(s*.31,.13+k*.3),lod).r,r2=textureLod(uN,vec2(s*1.3,.61+k*.2),lod).r;
  float h=on*mix(.05+.62*pow(r,2.1)*(.6+.6*exp(-pow(a+.45,2.)*3.)),.014+.10*r*r,k)+(r2-.5)*mix(.035,.018,k)*on;
  float m=smoothstep(h+.003+lod*.004,h-.003,e);
  if(m>0.){float ridge=textureLod(uN,vec2(s*2.3+e*1.6,e*2.2+k*.4),lod).r-textureLod(uN,vec2(s*2.3+e*1.6+.02,e*2.2+k*.4),lod).r;
   vec3 g=mix(vec3(.035,.085,.035),vec3(.10,.17,.05),clamp(.5+ridge*4.,0.,1.));g*=.75+1.4*clamp(ridge*3.+.25,0.,1.);
   vec3 haze=vec3(.50,.66,.80);float hz=mix(.60,.24,k)*(1.-.45*smoothstep(.0,.45,e));
   g=mix(g,haze,hz);if(i==1){g=mix(vec3(.62,.55,.40),g,smoothstep(.0015,.004,e));}
   c=mix(c,g,m);}}
 return c;}
vec3 sky(vec3 d,float lod){float y=max(d.y,0.);vec3 c=mix(vec3(.66,.80,.90),vec3(.10,.30,.66),pow(clamp(y*1.25,0.,1.),.52));
 float sd=max(dot(d,uSun),0.);c+=SUNC*(.35*pow(sd,6.)+.7*pow(sd,48.));
 vec2 q=d.xz/(y+.16);float n=textureLod(uN,q*.045+uT*.0006,lod).r*.62+textureLod(uN,q*.16+uT*.0011,lod).r*.38;
 float cl=smoothstep(.50,.72,n)*smoothstep(.015,.16,y);vec3 cc=mix(vec3(.70,.76,.84),vec3(1.25,1.2,1.12),smoothstep(.5,.85,n))+SUNC*.6*pow(sd,8.);
 /* a bank of trade-wind cloud sits low over the sea */
 float bk=smoothstep(.10,.02,abs(y-.07-.05*textureLod(uN,vec2(atan(d.x,d.z)*.6,.2),lod).r))*smoothstep(.42,.62,textureLod(uN,vec2(atan(d.x,d.z)*.5,y*1.5+.4),lod).r);
 c=mix(c,cc,cl*.85);c=mix(c,vec3(1.02,1.0,.98),bk*.7);
 c+=SUNC*14.*smoothstep(.9994,.9998,sd)*(1.-cl);
 return land(d,c,lod);}
`;
export const FULL_VS=HEAD+`out vec2 v;void main(){v=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(v*2.-1.,1.,1.);}`;
export const SKY_FS=HEAD+SKY+`in vec2 v;uniform vec3 uF,uR,uU;uniform vec2 uTan;out vec4 o;void main(){vec2 p=v*2.-1.;vec3 d=normalize(uF+uR*p.x*uTan.x+uU*p.y*uTan.y);
 if(d.y<0.)d.y=0.;o=vec4(sky(normalize(d),0.),1.);}`;

/* --- the wave --- */
const WAVE=`
uniform sampler2D uTab;uniform float uH,uFade,uCrest,uPeel,uRun,uBend,uFall,uHold,uThrow,uC;
float phiAt(float x){float p=uPeel-x,cap=mix(340.,-26.,1.-pow(1.-smoothstep(uRun-6.,uRun+62.,x),2.5));return p<cap-12.?p:cap-12.*exp(-(p-cap+12.)/12.);}
float sizeAt(float x){return uH*uFade*(1.-.45*smoothstep(uRun+10.,uRun+120.,x))*(1.-.3*smoothstep(-60.,-220.,x));}
float bendAt(float p){float a=max(-p-4.,0.),b=max(p-30.,0.);return uBend*(a*a/(150.+a*2.2)*.62+b*.06);}
vec4 tab(float p,float row){float u=clamp((p/uH-(${f(PSI0)}))/${f(PSI1-PSI0)},0.,1.)*${f(NP-1)};int i=min(int(u),${NP-2});float g=u-float(i);int j=int(row);return mix(texelFetch(uTab,ivec2(i,j),0),texelFetch(uTab,ivec2(i+1,j),0),g);}
`;
export const WATER_VS=HEAD+WAVE+`
layout(location=0) in vec3 a;uniform mat4 uM;uniform float uX,uT,uSpan;uniform sampler2D uN;
out vec3 p,n,tx;out vec4 w;out vec2 g;
/* a.x across the wave, a.y the row of the table, a.z metres past the end of the table */
vec3 pt(float x,float r,out vec4 q){float ph=phiAt(x),h=sizeAt(x);q=tab(ph,r);return vec3(x,q.y*h,uCrest+bendAt(ph)+q.x*h);}
void main(){float s=a.x,x=uX+uSpan*(30.*s+420.*s*s*s*s*s)+3600.*sign(s)*pow(abs(s),13.);vec4 q,q1;vec3 P=pt(x,a.y,q);float ph=phiAt(x),h=sizeAt(x),psi=ph/uH;
 float d=.3+abs(s)*3.;vec3 X=pt(x+d,a.y,q1)-pt(x-d,a.y,q1);vec3 R=pt(x,min(a.y+1.,${f(NS-1)}),q1)-pt(x,max(a.y-1.,0.),q1);
 /* before the lip throws, all of its rows sit on the crest, so look past them for the slope */
 if(dot(R,R)<h*h*4e-5)R=pt(x,${f(ROW.wall+2)},q1)-pt(x,${f(ROW.lip-2)},q1);
 if(a.z!=0.){P.z+=a.z;P.y=0.;R=vec3(0.,0.,1.);X=vec3(1.,0.,0.);}
 vec3 N=cross(R,X);N=dot(N,N)>1e-12?normalize(N):vec3(0.,1.,0.);
 float broke=smoothstep(uFall+uHold*.62,uFall+uHold*1.5,psi),rows=smoothstep(4.,${f(ROW.lip)},a.y)*smoothstep(${f(ROW.flat+14)},${f(ROW.flat)},a.y);
 /* whitewater heaves and bulges */
 float amp=broke*rows*h*.34*smoothstep(60.,20.,psi);
 if(amp>.01){vec2 u=vec2(x*.045,(a.y-uT*13.)*.011);float b=textureLod(uN,u,2.).a+.5*textureLod(uN,u*2.7+uT*.05,1.).a-.72;P+=normalize(N+vec3(0.,.6,0.))*amp*b;}
 /* a little life in the open sea */
 float far=1.-smoothstep(3.,0.,abs(P.z-uCrest)/uH-1.);P.y+=far*(.16*sin(P.x*.11+uT*.9)*sin(P.z*.17-uT*1.1)+.10*sin(P.x*.31-P.z*.24+uT*1.7));
 p=P;n=N;tx=normalize(X);w=vec4(psi,a.y,q.w*h-max(a.z,0.),q.z*h);g=vec2(h,a.z);gl_Position=uM*vec4(P,1.);}`;
export const WATER_FS=HEAD+SKY+WAVE.replace('uniform sampler2D uTab;','')
 .replace(/vec4 tab[\s\S]*?\n/,'\n')+`
in vec3 p,n,tx;in vec4 w;in vec2 g;uniform vec3 uE,uDeep,uMid,uThin,uReef;uniform float uSwell,uZoom,uClear,uChaos,uReefZ,uNear;uniform vec4 uMess;uniform sampler2D uNm;out vec4 o;
void main(){vec3 V=uE-p;float D=length(V);V/=D;vec3 N=normalize(n),T=normalize(tx),B=normalize(cross(N,T));/* B points up the wall */
 float psi=w.x,row=w.y,arc=w.z,thick=max(w.w,.02),h=g.x;
 float onBack=smoothstep(${f(ROW.lip+2)},${f(ROW.lip-12)},row),lip=smoothstep(${f(ROW.lip-6)},${f(ROW.lip+4)},row)*smoothstep(${f(ROW.wall+4)},${f(ROW.wall-4)},row),wall=smoothstep(${f(ROW.under)},${f(ROW.wall)},row)*smoothstep(${f(ROW.flat+6)},${f(ROW.flat-10)},row);
 float under=step(${f(ROW.tip+2)},row)*smoothstep(${f(ROW.flat+10)},${f(ROW.flat-6)},row);
 /* the pattern rides up the wall with the water, and lies still on the flat */
 vec2 q=mix(vec2(p.x,arc-uCrest),vec2(p.x,-p.z),onBack);
 float steep=1.-abs(N.y),streak=wall*smoothstep(-3.5,-.3,psi);
 /* a long lens brings the detail closer */float fade=1./(1.+D*uZoom*.018);
 vec2 r1=texture(uNm,q*vec2(.055,.055)+uT*vec2(.004,.006)).rg*2.-1.,r2=texture(uNm,q*vec2(.19,.17)-uT*vec2(.011,.004)).rg*2.-1.,r3=texture(uNm,q*vec2(.71,.63)+uT*vec2(.02,.013)).rg*2.-1.;
 vec2 rs=texture(uNm,q*vec2(.21,.035)).rg*2.-1.,rf=texture(uNm,q*vec2(.62,.10)+.3).rg*2.-1.;
 vec2 calm=r1*.15+r2*(.05+.06*fade)+r3*.07*fade,glass=rs*vec2(.20,.05)+rf*vec2(.10,.03)*fade+r1*.07;
 calm*=mix(.55,1.,fade)*(1.-.5*smoothstep(.25,.05,dot(N,V)));
 vec2 rip=mix(calm,glass,max(streak,lip*.8));
 /* seen from the air, lines of swell roll in across the open sea */
 if(uSwell>0.){float k=(p.z-uT*uC+9.*sin(p.x*.012+1.)+5.*sin(p.x*.031))*.082+1.3*sin(p.z*.013+uT*.05),away=smoothstep(1.6,4.,abs(p.z-uCrest)/h);N=normalize(N+vec3(0.,0.,-uSwell*.13/(1.+D*.004)*cos(k)*(.7+.3*sin(k*.31+p.x*.015))*away));}
 vec3 Nw=normalize(N+(T*rip.x+B*rip.y));float ndv=dot(Nw,V);if(ndv<.02)Nw=normalize(Nw+V*(.03-ndv));ndv=max(dot(Nw,V),.02);

 /* --- foam --- */
 float shut=smoothstep(uFall+uHold*.55,uFall+uHold*1.35,psi),bank=shut*smoothstep(6.,${f(ROW.lip)},row)*smoothstep(${f(ROW.flat+12)},${f(ROW.flat)},row)*smoothstep(58.,14.,psi);
 float zr=(p.z-uCrest-bendAt(psi*uH))/h;
 float tip=smoothstep(${f(ROW.lip+8)},${f(ROW.tip)},row)*smoothstep(${f(ROW.under+11)},${f(ROW.under)},row)*smoothstep(.1,.9,psi);
 float boom=smoothstep(uFall*.93,uFall+.25,psi)*smoothstep(uThrow*.62,uThrow*.86,zr)*smoothstep(uThrow+.35+max(psi-uFall,0.)*.5,uThrow+.1,zr)*smoothstep(${f(ROW.wall+20)},${f(ROW.flat-6)},row);
 float ball=smoothstep(uFall+uHold*.35,uFall+uHold*1.05,psi)*step(${f(ROW.under)},row)*smoothstep(${f(ROW.flat+8)},${f(ROW.flat-4)},row);
 float feather=smoothstep(-1.3,-.1,psi)*smoothstep(${f(ROW.lip-9)},${f(ROW.lip)},row)*smoothstep(${f(ROW.tip+3)},${f(ROW.lip+6)},row)*.55;
 /* what the wave leaves behind it. age is how long ago it went past here */
 float age=max((uCrest-p.z)/uC,0.),past=phiAt(p.x+uC*0.)-uFall*uH-age*11.5,trail=step(row,${f(ROW.lip)})*smoothstep(-4.,6.,past)*smoothstep(uRun+22.,uRun-6.,p.x)*exp(-age*.105)*uFade*smoothstep(-.4,-1.6,zr);
 float lace=wall*(.17+.20*smoothstep(.5,3.4,psi))*smoothstep(-3.,0.,psi)+.10*smoothstep(${f(ROW.flat-6)},${f(ROW.flat+6)},row)*smoothstep(-4.,1.,psi);
 float mess=uChaos*smoothstep(1.,.55,length((p.xz-uMess.xy)/uMess.zw));
 float cov=max(max(max(bank,tip*.92),max(boom,ball)),max(feather,max(trail*.80,lace)));cov=max(cov,mess*(1.-.75*wall));
 /* once it has collapsed there is no smooth wall to follow, so the foam pattern sits in the world instead */
 vec2 fq=mix(q,vec2(p.x,p.y*1.2-p.z),max(onBack,smoothstep(uFall+uHold*.35,uFall+uHold*.8,psi)*step(row,${f(ROW.flat)})));vec2 warp=(texture(uN,fq*.031+uT*.006).ra-.5)*(1.6+3.*mess);
 float t1=texture(uN,(fq+warp)*vec2(.083,mix(.083,.043,streak*(1.-shut)))+vec2(0.,uT*.012*mess)).g,t2=texture(uN,(fq+warp*.5)*.27+.37).g,t3=texture(uN,fq*.9).g;
 float cell=t1*.55+t2*.33+t3*.12*fade+.06*(1.-fade);
 float edge=.05+.05*(1.-fade),foam=smoothstep(1.02-cov*1.03-edge,1.02-cov*1.03+edge*2.4,cell+.12*cov*cov)*smoothstep(.02,.12,cov);
 foam=mix(foam,1.,smoothstep(.93,1.,cov)*.9);

 /* --- looking into the water --- */
 float open=1.,R0=max(h,.5);vec3 R=reflect(-V,Nw);
 float tube=under*smoothstep(.05,1.,psi)*(1.-shut);
 if(tube>0.){float hit=psi-R.x*(.62*R0/max(length(R.yz),.06))/uH;open=max(1.-smoothstep(-.35,1.3,hit),(1.-smoothstep(uFall*.45,uFall,hit))*smoothstep(-.15,.45,R.z)*smoothstep(.75,.1,R.y));open=mix(1.,open,tube);}
 if(R.y<0.)R.y=-R.y*.6;
 float glow=exp(-thick*.62),back=max(dot(-N,uSun),0.),through=pow(max(dot(-V,uSun),0.),3.);
 vec3 body=mix(uDeep,uMid,.16+.42*exp(-thick*.35)+.22*smoothstep(-.2,.7,p.y/max(h,.5))*wall);
 body+=uThin*glow*(.10+.62*back+1.1*through*back+.16*tube);
 body+=uMid*.32*smoothstep(-1.5,1.5,psi)*wall*glow;
 /* light bounces round inside the barrel */
 body+=uThin*tube*.050*(1.+rs.x*1.4)*(1.+smoothstep(2.6,.2,psi));body*=1.-tube*.45*smoothstep(.6,uFall+uHold,psi)-tube*.16*(rs.x+rf.x);
 /* the reef, through the water that has drained off it */
 float shallow=smoothstep(uReefZ-10.,uReefZ+26.,p.z)*smoothstep(uRun+34.,uRun-18.,p.x)*smoothstep(${f(ROW.flat-22)},${f(ROW.flat-2)},row);
 if(row<${f(ROW.lip)})shallow=smoothstep(uReefZ-10.,uReefZ+26.,p.z)*smoothstep(uRun+34.,uRun-18.,p.x)*.7;
 if(shallow>0.){float deep=1.3+1.7*texture(uN,p.xz*.011).r;vec3 rv=refract(-V,Nw,.75);vec2 b=p.xz+rv.xz/max(-rv.y,.25)*deep;float c1=texture(uN,b*.13).a,c2=texture(uN,b*.047+.2).r,c3=texture(uN,b*.42).g;
  vec3 bed=uReef*(.35+1.1*c1)*mix(vec3(.65,.75,.8),vec3(1.25,1.05,.72),smoothstep(.4,.65,c2))*(.7+.6*c3);
  /* the sun drawn in lines on the bottom */
  float ca=pow(1.-abs(texture(uNm,b*.12+uT*.02).r-texture(uNm,b*.13-uT*.017+.4).r),14.);bed*=.75+1.0*ca;
  vec3 tr=exp(-deep*vec3(.62,.13,.10)*(1.+1./max(-rv.y,.25)*.6));body=mix(body,bed*tr*1.25+uMid*.22,shallow*exp(-deep/uClear)*.95*(1.-tube*.35));}
 float F=.02+.98*pow(1.-ndv,5.);F*=mix(1.,.72,smoothstep(40.,600.,D));
 vec3 env=sky(normalize(R),1.5+2.*(1.-fade));vec3 inner=(uMid*.42+uThin*.20*(1.-smoothstep(1.,4.5,psi)))*(1.+rs.x*.8);
 vec3 c=mix(body,mix(inner,min(env,vec3(3.)),open),F);
 /* the sun on the water: a hard spark close by, a broad glitter far off */
 float sp=max(dot(normalize(uSun+V),Nw),0.),lit=mix(1.,open*.6,tube)*(1.-under*.35*smoothstep(-1.,.5,psi))*mix(.04,1.,smoothstep(.45,.92,1.-ndv));c+=SUNC*lit*(9.*pow(sp,1400.)+(.05+.75*steep)*pow(sp,160.)*(.4+.6*fade));

 /* --- whitewater: lit like snow, with blue in the hollows --- */
 if(foam>0.002){vec2 b1=texture(uNm,fq*.10+uT*.01*bank).ba*2.-1.,b2=texture(uNm,fq*.37).ba*2.-1.;vec3 Nf=normalize(N+(T*(b1.x*.9+b2.x*.6)+B*(b1.y*.9+b2.y*.6))*(.45+.75*cov));
  float nl=dot(Nf,uSun),sh=clamp((nl+.45)/1.45,0.,1.),cr=texture(uN,fq*.10+uT*.01*bank).a;
  float dark=mix(1.,.66,tube)*mix(1.,.80,under*smoothstep(-.5,.5,psi)*(1.-shut));
  vec3 fc=vec3(.93,.96,.97)*(SUNC*1.18*sh*sh*dark+vec3(.34,.46,.56)*(.55+.45*Nf.y)*mix(1.,.75,tube))*mix(1.,.62+.55*cr,cov);
  fc+=uThin*.10*(1.-sh)+(uThin*.5+.25)*glow*(back*.5+.35*tube);
  c=mix(c,fc,foam*mix(.72,1.,cov));}
 /* the air between here and there */
 float hz=1.-exp(-max(D-60.,0.)*.00042);c=mix(c,vec3(.62,.76,.86),hz*.85);
 o=vec4(c,1.);}`;

/* --- surfers, skis, boats and rocks --- */
export const SOLID_VS=HEAD+`layout(location=0) in vec3 a;layout(location=1) in vec3 b;layout(location=2) in vec3 c;layout(location=3) in vec4 d;uniform mat4 uM,uW;uniform float uOl;out vec3 p,n,col;out vec4 t;out vec3 lp;
void main(){vec4 q=uW*vec4(a,1.);n=normalize(mat3(uW)*b);if(uOl>0.)q.xyz+=n*uOl*clamp((uM*q).w,1.,16.);p=q.xyz;col=c;t=d;lp=a;gl_Position=uM*q;}`;
export const SOLID_FS=HEAD+`in vec3 p,n,col;in vec4 t;in vec3 lp;uniform vec3 uE,uSun,uGhost;uniform float uOl,uShade,uWetS;out vec4 o;
float H(vec3 q){q=fract(q*.3183+.1);q*=17.;return fract(q.x*q.y*q.z*(q.x+q.y+q.z));}
float N3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(H(i),H(i+vec3(1,0,0)),f.x),mix(H(i+vec3(0,1,0)),H(i+vec3(1,1,0)),f.x),f.y),mix(mix(H(i+vec3(0,0,1)),H(i+vec3(1,0,1)),f.x),mix(H(i+vec3(0,1,1)),H(i+vec3(1,1,1)),f.x),f.y),f.z);}
float el(vec2 q,vec2 c,vec2 r){return length((q-c)/r);}
void main(){if(uGhost.b>0.){o=vec4(uGhost,1.);return;}if(uOl>0.){o=vec4(.012,.008,.014,1.);return;}float m=floor(t.z+.001),ao=t.w,g=20.,sp=.12;vec3 k=col,V=normalize(uE-p),N=normalize(n);if(dot(N,V)<0.)N=normalize(N-V*dot(N,V)*1.02);float px=length(fwidth(lp));vec2 u=t.xy;
 if(m==8.&&u.x<2.&&px<.05){vec2 q=vec2(abs(u.x),u.y);float md=floor(fract(t.z)*10.+.5);vec3 dk=vec3(.05,.025,.02);vec2 ec=vec2(.35,.13),er=vec2(.21,.205);if(md==2.)er=vec2(.2,.1);if(md==3.)er.y=.15;if(md==1.)er.y=.19;if(md==4.)er=vec2(.23,.26);
  float e=el(q,ec,er),pu=md==4.?.055:.085;vec3 w=vec3(.97);w=mix(w,dk,smoothstep(pu+.012,pu,length(q-ec-vec2(-.03,-.01))));w=mix(w,vec3(1.),smoothstep(.034,.022,length(vec2(u.x-sign(u.x)*.32-.035,u.y-.16))));k=mix(k,dk,smoothstep(1.24,1.14,e));k=mix(k,w,smoothstep(1.03,.95,e));
  float tilt=md==3.?.55:md==2.?-.5:md==4.?-.25:-.08,by=md==3.?.33:md==2.?.33:md==4.?.55:.43;k=mix(k,dk,smoothstep(1.12,.92,el(q,vec2(.36,by+tilt*(q.x-.36)),vec2(.23,.055))));
  float x=u.x,mw=md==4.?.2:md==3.?.24:.36,bend=md==2.?-.35:md==1.?1.:md==0.?.7:0.,c0=u.y+.53-bend*(x*x-.05),op=md==1.?.115:md==2.?.075:md==4.?.17:.0;if(abs(x)<mw){float cv=sqrt(1.-x*x/(mw*mw)),th=op*cv+.02,yy=c0+(md==1.?.06*cv:0.);k=mix(k,vec3(.22,.02,.025),smoothstep(th+.012,th-.006,abs(yy)));if(md==1.)k=mix(k,vec3(.97),smoothstep(-.01,.004,yy-.02)*smoothstep(.0,-.01,abs(yy)-op*cv+.012));}
  k=mix(k,k*vec3(1.1,.74,.68),.35*smoothstep(1.,.3,el(q,vec2(.62,-.24),vec2(.2,.16))));}
 /* 1 wetsuit, 2 board, 3 rubber or fabric, 4 shiny plastic, 5 rock, 7 metal, 9 hair */
 if(m==1.){sp=.38;g=26.;}if(m==2.){sp=.7;g=90.;float st=abs(u.x);k=mix(k,k*.25,smoothstep(.055,.035,st)*step(-5.,u.y));}if(m==4.){sp=.8;g=80.;}if(m==7.){sp=.9;g=40.;}
 if(m==5.){float a=N3(lp*1.3),b=N3(lp*4.7);k*=.45+.9*a*b+.25*b;sp=.35;g=30.;k=mix(k,vec3(.05,.10,.03),smoothstep(.55,.75,N3(lp*2.1+4.))*.6);}
 if(m==9.){sp=.12;g=12.;k*=.8+.4*N3(lp*vec3(160.,40.,160.));}
 float nl=dot(N,uSun),df=clamp((nl+.18)/1.18,0.,1.);df=mix(df,.3+.5*smoothstep(.02,.09,nl)+.15*smoothstep(.62,.69,nl),.8);
 vec3 am=mix(vec3(.10,.24,.28),vec3(.42,.52,.66),N.y*.5+.5);vec3 c=k*(am*.8*ao+vec3(1.3,1.2,1.02)*df*mix(ao,1.,.35)*(1.-uShade));
 c+=vec3(1.,.96,.88)*(sp+uWetS*.3)*pow(max(dot(N,normalize(uSun+V)),0.),g)*step(-.05,nl)*(1.-uShade);
 c+=vec3(.5,.72,.85)*pow(1.-max(dot(N,V),0.),4.)*.22;o=vec4(c,1.);}`;

/* --- spray, foam and plumes. One square for each particle --- */
export const SPRAY_VS=HEAD+`layout(location=0) in vec4 a;layout(location=1) in vec4 b;layout(location=2) in vec4 c;uniform mat4 uM;uniform vec3 uR,uU,uE;out vec2 q;out vec4 v;out float z;out float hw;
/* a: place and size. b: opacity, age 0 to 1, kind, seed. c: velocity, brightness */
void main(){vec2 e=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;q=e;v=vec4(b.x,b.y,b.z,b.w);hw=c.w;vec3 X=uR,Y=uU;float s=a.w;
 if(b.z<.5){/* droplets smear along the way they are going */vec3 d=c.xyz-dot(c.xyz,normalize(a.xyz-uE))*normalize(a.xyz-uE);float l=length(d);if(l>.5){Y=d/l;X=normalize(cross(Y,uE-a.xyz));Y*=1.+min(l*.10,2.6);}}
 else{float r=b.w*6.283+b.y*(b.w-.5)*2.4,k=cos(r),j=sin(r);X=uR*k+uU*j;Y=uU*k-uR*j;}
 vec3 P=a.xyz+(X*e.x+Y*e.y)*s;vec4 o=uM*vec4(P,1.);z=o.w;gl_Position=o;}`;
export const SPRAY_FS=HEAD+`in vec2 q;in vec4 v;in float z,hw;uniform sampler2D uD,uN;uniform vec2 uZ,uPx;uniform vec3 uR,uU,uFw,uSun;uniform float uShade,uClose;uniform vec4 uKeep;out vec4 o;
void main(){float r=dot(q,q);if(r>1.)discard;float zb=texture(uD,gl_FragCoord.xy*uPx).r;zb=2.*uZ.x*uZ.y/(uZ.y+uZ.x-(zb*2.-1.)*(uZ.y-uZ.x));float gap=zb-z;if(gap<0.)discard;
 float al;vec3 N;if(v.z<.5){al=smoothstep(1.,.3,r)*v.x;N=normalize(vec3(q,.8));o=vec4(vec3(.95,1.,1.)*hw,1.)*al;return;}
 vec2 u=q*(v.z>1.5?.20:.11)+vec2(v.w*7.3,v.w*3.1)+v.y*.05;float a1=texture(uN,u).a,a2=texture(uN,u*2.7+.4).a,n=a1*.62+a2*.38,body=1.-r;
 if(v.z>1.5){/* a plume: solid and knobbly, then torn apart */float cut=mix(.02,.60,v.y);al=smoothstep(cut,cut+.34,n*1.55-r*1.05-.10)*smoothstep(1.,.75,r)*v.x;}else al=body*body*smoothstep(.12,.72,n+body*.25)*v.x;
 al*=smoothstep(0.,v.z>1.5?.8:1.6,gap)*smoothstep(.2*uClose,uClose,z);
 /* in a replay, the spray in front of the surfer thins out so that you can see what happens to them */
 if(uKeep.w>0.&&z<uKeep.z+.5)al*=mix(.22,1.,smoothstep(.35,1.,length((gl_FragCoord.xy*uPx-uKeep.xy)*vec2(uPx.y/uPx.x,1.))/uKeep.w));if(al<.004)discard;
 N=normalize(uR*(q.x*.45+(a1-.5)*2.)+uU*(q.y*.45+.25+(a2-.5)*2.)-uFw*.8);float nl=clamp((dot(N,uSun)+.55)/1.55,0.,1.),bk=pow(max(dot(uFw,uSun),0.),2.);
 vec3 c=vec3(1.05,.98,.90)*(.25+.75*nl)*(.55+.62*n)+vec3(.34,.43,.50)*(.75+.25*N.y);c+=vec3(.9,.95,.95)*bk*(1.-al)*.5;c*=hw*(1.-uShade*.6);o=vec4(c,1.)*al;}`;

/* --- baking the noise everything is made from, once, at the start --- */
export const BAKE_FS=HEAD+`in vec2 v;out vec4 o;
vec2 h2(vec2 p,float n){p=mod(p,n);p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
float vn(vec2 p,float n){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h2(i,n).x,h2(i+vec2(1,0),n).x,f.x),mix(h2(i+vec2(0,1),n).x,h2(i+vec2(1,1),n).x,f.x),f.y);}
float fb(vec2 p,float n,int k){float a=.5,s=0.,w=0.;for(int i=0;i<k;i++){s+=a*vn(p*n+float(i)*17.,n);w+=a;n*=2.;a*=.52;}return s/w;}
vec2 wo(vec2 p,float n){p*=n;vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),r=g+h2(i+g,n)-f;float d=dot(r,r);if(d<a){b=a;a=d;}else b=min(b,d);}return sqrt(vec2(a,b));}
void main(){float r=fb(v,6.,6);r=clamp((r-.5)*1.7+.5,0.,1.);vec2 w=v+vec2(fb(v,5.,4),fb(v+.31,5.,4))*.10-.05;
 vec2 a=wo(w,9.),b=wo(w+.13,19.),c=wo(w+.29,41.);float lace=(1.-smoothstep(.0,.34,a.y-a.x))*.55+(1.-smoothstep(.0,.36,b.y-b.x))*.32+(1.-smoothstep(0.,.4,c.y-c.x))*.2;lace=clamp(lace*.8+r*.42-.10,0.,1.);
 float rip=fb(v+.17,9.,6);vec2 bl=wo(w,8.),bm=wo(w+.4,17.),bn=wo(w+.7,37.);float bil=clamp(1.-(bl.x*.62+bm.x*.36+bn.x*.2),0.,1.);
 o=vec4(r,lace,rip,bil);}`;
export const NORM_FS=HEAD+`in vec2 v;uniform sampler2D uN;out vec4 o;void main(){float e=1./1024.;vec4 a=texture(uN,v+vec2(e,0)),b=texture(uN,v-vec2(e,0)),c=texture(uN,v+vec2(0,e)),d=texture(uN,v-vec2(0,e));o=vec4(clamp(vec2(b.b-a.b,d.b-c.b)*16.,-1.,1.),clamp(vec2(b.a-a.a,d.a-c.a)*9.,-1.,1.))*.5+.5;}`;

/* --- the finish: glow, colour, water on the lens --- */
export const DOWN_FS=HEAD+`in vec2 v;uniform sampler2D uS;uniform vec2 uPx;uniform float uCut;out vec4 o;void main(){vec3 c=vec3(0.);for(int y=0;y<2;y++)for(int x=0;x<2;x++)c+=min(texture(uS,v+(vec2(x,y)-.5)*2.*uPx).rgb,vec3(12.));c*=.25;float l=max(max(c.r,c.g),c.b);o=vec4(c*(uCut>0.?smoothstep(uCut,uCut*2.2,l):1.),1.);}`;
export const UP_FS=HEAD+`in vec2 v;uniform sampler2D uS;uniform vec2 uPx;uniform float uK;out vec4 o;void main(){vec3 c=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)c+=texture(uS,v+vec2(x,y)*uPx).rgb*(x==0?2.:1.)*(y==0?2.:1.);o=vec4(c/16.*uK,1.);}`;
export const POST_FS=HEAD+`in vec2 v;uniform sampler2D uS,uB,uN;uniform float uT,uWet,uWhite,uUnder,uAsp,uDrone,uBars;out vec4 o;
vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
void main(){vec2 u=v,p=(v-.5)*vec2(uAsp,1.);float rim=0.;
 if(uWet>.01){for(int k=0;k<2;k++){float s=k==0?7.:15.;vec2 q=p*s+vec2(k,uT*(k==0?.10:.02)),i=floor(q),r=h2(i+float(k)*9.),d=fract(q)-.25-r*.5;d.y*=.8;float rad=.05+.24*r.x*r.y*2.,on=step(1.-uWet*(k==0?.42:.6),fract(r.x*7.3+r.y*3.1));float m=smoothstep(rad,rad*.6,length(d))*on;u-=d*m*(k==0?.055:.03)/vec2(uAsp,1.)*2.;rim+=m*smoothstep(.5,1.,length(d)/rad)*.045;}}
 if(uUnder>.01)u+=vec2(sin(v.y*14.+uT*3.),cos(v.x*11.+uT*2.6))*.007*uUnder;
 vec3 c=texture(uS,u).rgb+texture(uB,u).rgb*.55;c+=rim;
 c=mix(c,vec3(.96,1.,1.02)*(.72+.5*texture(uN,v*.6+vec2(uT*.4,uT*.23)).a),uWhite);
 if(uUnder>.01){float n=texture(uN,v*.5+vec2(0.,-uT*.12)).a;c=mix(c,vec3(.01,.16,.20)+vec3(.35,.6,.6)*n*n*(.3+.9*v.y),uUnder);}
 c*=1.02;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));
 float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.10);c=mix(c,smoothstep(0.,1.,c),.18);
 float vg=dot(p,p);c*=1.-.20*smoothstep(.25,1.1,vg);
 c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)/255.;
 if(uBars>0.){float b=.075*uBars;c*=step(b,v.y)*step(v.y,1.-b);}
 o=vec4(c,1.);}`;
