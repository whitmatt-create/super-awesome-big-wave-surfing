/* Builds surfers, boards, jet-skis, boats and rocks out of simple rounded shapes. The way they are made, the faces and the hair come from Super Awesome Golf and Cricket,
   so the surfers belong to the same family. Every corner is 13 numbers: place, normal, colour, two for the pattern, the material and how shaded it is. */
import {TAU,clamp,add,sub,scale,dot,cross,unit,perp,mix3,dist,len} from './math.js';
const SK=0,SUIT=1,BOARD=2,CLOTH=3,GLOSS=4,ROCK=5,PLAIN=6,METAL=7,FACE=8,HAIR=9,S=13;
const RGB={},rgb=h=>RGB[h]=RGB[h]||[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2));
/* the elbow or knee between two points, bending towards pole. l is how long each half is */
export function joint(a,b,l,pole){const d=sub(b,a),L=len(d)||.001,h=Math.sqrt(Math.max(0,l*l-L*L/4)),k=dot(pole,d)/(L*L),n=unit(add(pole,d,-k));return add(mix3(a,b,.5),n,h)}
export class Mesh{
 constructor(maxV=30000){this.v=new Float32Array(maxV*S);this.i=new Uint32Array(maxV*6);this.max=maxV;this.clear();this.hi=true;this.mood=0}
 clear(){this.nv=this.ni=0}
 /* R rows of N+1 points. cen(i) is inside the shape, so that normals can point outwards */
 grid(R,N,pos,cen,mat,col,uv,ao,closed=true){if(this.nv+R*(N+1)>this.max)return;const vd=this.v,ix=this.i,b=this.nv,k=typeof col=='string'?rgb(col):null,W=N+1,I=(i,j)=>(b+i*W+j)*S;
  for(let i=0;i<R;i++)for(let j=0;j<=N;j++){const p=pos(i,j),e=I(i,j),t=uv?uv(i,j,p):[j/N,i/(R-1)],q=k||rgb(col(i,j));vd[e]=p[0];vd[e+1]=p[1];vd[e+2]=p[2];vd[e+6]=q[0];vd[e+7]=q[1];vd[e+8]=q[2];vd[e+9]=t[0];vd[e+10]=t[1];vd[e+11]=mat==FACE?mat+this.mood/10:mat;vd[e+12]=ao==null?1:typeof ao=='number'?ao:ao(i/(R-1),j/N)}
  for(let i=0;i<R;i++){const c=cen(i);for(let j=0;j<=N;j++){const e=I(i,j),l=I(i,j?j-1:closed?N-1:0),r=I(i,j<N?j+1:closed?1:N),u=I(i?i-1:0,j),d=I(i<R-1?i+1:i,j),ax=vd[r]-vd[l],ay=vd[r+1]-vd[l+1],az=vd[r+2]-vd[l+2],bx=vd[d]-vd[u],by=vd[d+1]-vd[u+1],bz=vd[d+2]-vd[u+2];let x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,n=Math.hypot(x,y,z)||1;if(x*(vd[e]-c[0])+y*(vd[e+1]-c[1])+z*(vd[e+2]-c[2])<0)n=-n;vd[e+3]=x/n;vd[e+4]=y/n;vd[e+5]=z/n}}
  for(let i=0;i<R-1;i++)for(let j=0;j<N;j++){const a=b+i*W+j,q=[a,a+1,a+W,a+1,a+W+1,a+W];/* wound so the outside is the front, which the dark outline needs */const e=a*S,f=(a+1)*S,g=(a+W)*S,nx=(vd[f+1]-vd[e+1])*(vd[g+2]-vd[e+2])-(vd[f+2]-vd[e+2])*(vd[g+1]-vd[e+1]),ny=(vd[f+2]-vd[e+2])*(vd[g]-vd[e])-(vd[f]-vd[e])*(vd[g+2]-vd[e+2]),nz=(vd[f]-vd[e])*(vd[g+1]-vd[e+1])-(vd[f+1]-vd[e+1])*(vd[g]-vd[e]);let s=nx*vd[e+3]+ny*vd[e+4]+nz*vd[e+5];if(Math.abs(s)<1e-12){const m=(a+W+1)*S;s=(nx||0)+0*m;const h=(a+W+1)*S,ux=vd[g]-vd[h],uy=vd[g+1]-vd[h+1],uz=vd[g+2]-vd[h+2],vx=vd[f]-vd[h],vy=vd[f+1]-vd[h+1],vz=vd[f+2]-vd[h+2];s=(uy*vz-uz*vy)*vd[h+3]+(uz*vx-ux*vz)*vd[h+4]+(ux*vy-uy*vx)*vd[h+5]}
   if(s<0){ix[this.ni++]=q[0];ix[this.ni++]=q[2];ix[this.ni++]=q[1];ix[this.ni++]=q[3];ix[this.ni++]=q[5];ix[this.ni++]=q[4]}else for(const w of q)ix[this.ni++]=w}
  this.nv+=R*W}
 /* makes whatever fn draws k times bigger, around the point c */
 grow(c,k,fn){const n=this.nv;fn();for(let e=n*S;e<this.nv*S;e+=S)for(let a=0;a<3;a++)this.v[e+a]=c[a]+(this.v[e+a]-c[a])*k}
 /* rings: [centre, half-width vector, half-depth vector]. e above 2 squares the section off */
 loft(rs,N,mat,col,o={}){let L=0;const le=rs.map((r,i)=>i?L+=dist(r[0],rs[i-1][0]):0),pw=2/(o.e||2),cs=[];for(let j=0;j<=N;j++){const a=j/N*TAU,c=Math.cos(a),s=Math.sin(a);cs.push([Math.sign(c)*Math.abs(c)**pw,Math.sign(s)*Math.abs(s)**pw])}
  this.grid(rs.length,N,(i,j)=>{const [c,a,b]=rs[i],[u,v]=cs[j];return [c[0]+a[0]*u+b[0]*v,c[1]+a[1]*u+b[1]*v,c[2]+a[2]*u+b[2]*v]},i=>rs[i][0],mat,col,o.uv||((i,j)=>[j/N,le[i]]),o.ao)}
 /* a bent limb, rounded at the joint. ks: [distance 0 to 1, half-width, half-depth] */
 bent(a,k,b,pole,ks,n,N,mat,col,o={}){const A=dist(k,a),B=dist(b,k),L=A+B,r=Math.min(.09,A*.45,B*.45),side=unit(cross(sub(b,a),pole)),s0=ks[0][0],s1=ks[ks.length-1][0],at=s=>{const d=s*L;if(d<A-r)return mix3(a,k,d/A);if(d>A+r)return mix3(k,b,(d-A)/B);const u=(d-A+r)/(2*r),p=mix3(a,k,1-r/A),z=mix3(k,b,r/B);return mix3(mix3(p,k,u),mix3(k,z,u),u)},rs=[];
  const key=s=>{if(s<=ks[0][0])return ks[0];for(let i=1;i<ks.length;i++)if(s<=ks[i][0]){const p=ks[i-1],q=ks[i],u=(s-p[0])/(q[0]-p[0]||1);return p.map((v,j)=>v+(q[j]-v)*u)}return ks[ks.length-1]};
  const row=(s,m=1)=>{const t=unit(sub(at(s+.02),at(s-.02))),w=perp(side,t),f=cross(w,t),q=key(s);rs.push([at(s),scale(w,q[1]*m),scale(f,q[2]*m)])};row(s0,.02);for(let i=0;i<n;i++)row(s0+(s1-s0)*i/(n-1));row(s1,.02);this.loft(rs,N,mat,col,o)}
 wire(ps,r,N,mat,col,ao){const rs=ps.map((p,i)=>{const t=unit(sub(ps[Math.min(i+1,ps.length-1)],ps[Math.max(0,i-1)])),w=perp(Math.abs(t[1])>.9?[1,0,0]:[0,1,0],t),k=typeof r=='function'?r(i/(ps.length-1)):r;return [p,scale(w,k),scale(cross(t,w),k)]});rs.unshift([rs[0][0],scale(rs[0][1],.05),scale(rs[0][2],.05)]);const z=rs[rs.length-1];rs.push([z[0],scale(z[1],.05),scale(z[2],.05)]);this.loft(rs,N,mat,col,{ao})}
 ball(c,a,b,d,mat,col,R=8,N=10){this.grid(R,N,(i,j)=>{const t=.02+(Math.PI-.04)*i/(R-1),p=j/N*TAU;return add(add(add(c,a,Math.sin(t)*Math.cos(p)),b,Math.cos(t)),d,Math.sin(t)*Math.sin(p))},()=>c,mat,col)}
 box(c,x,y,z,mat,col,e=6){this.loft([[-1,.02],[-1,.94],[-.94,1],[.94,1],[1,.94],[1,.02]].map(([v,k])=>[add(c,z,v),scale(x,k),scale(y,k)]),16,mat,col,{e})}
 /* the head, with the family's big round eyes drawn on by the shader. X across to the left, Y up, Z out of the face */
 head(c,X,Y,Z,k){const hi=this.hi,wd=k.wide||1,tl=k.tall||1,at=(x,y,z)=>{x*=1.1*wd;y*=1.08*(y<0?tl:1);z*=1.1;return [c[0]+X[0]*x+Y[0]*y+Z[0]*z,c[1]+X[1]*x+Y[1]*y+Z[1]*z,c[2]+X[2]*x+Y[2]*y+Z[2]*z]},hair=k.hair,warp=u=>{const a=(u-.5)*TAU;return a-.45*Math.sin(a)},bell=(v,m,s)=>Math.exp(-(((v-m)/s)**2));
  const R=hi?22:9,N=hi?32:12;this.grid(R,N,(i,j)=>{const t=.03+(Math.PI-.06)*i/(R-1),p=warp(j/N),y=Math.cos(t),r=Math.sin(t)**.86,low=Math.max(0,-y),fr=Math.max(0,Math.cos(p));let x=.077*r*Math.sin(p)*(1-.3*low**1.6),z=r*Math.cos(p)*(Math.cos(p)>0?.09*(1-.05*low):.1*(1-.42*low));if(fr>.3&&hi){const u=x/.077;z+=.02*(k.nose||1)*bell(u,0,.17+.1*low)*(y>.12?0:y>-.24?(.12-y)/.36:Math.max(0,1-(-.24-y)/.1))+.008*bell(y,-.86,.17)*bell(u,0,.4)}return at(x,.118*y,z)},()=>c,FACE,k.skin,(i,j)=>{const p=warp(j/N),t=.03+(Math.PI-.06)*i/(R-1);return Math.abs(p)<1.5?[Math.sin(t)**.86*Math.sin(p),Math.cos(t)]:[3,0]},v=>v>.88?.7:1);
  for(const s of [-1,1])this.ball(at(.077*s,-.004,-.006),scale(X,.011),scale(Y,.03),scale(Z,.019),SK,k.skin,6,8);
  const step=(a,b,u)=>{const v=clamp((u-a)/(b-a));return v*v*(3-2*v)},dome=(a,b,d,up,low,mat,col)=>{const R=hi?13:6,N=hi?28:12;this.grid(R+1,N,(i,j)=>{const p=(j/N-.5)*TAU,m=Math.acos(low(Math.abs(p))),t=.03+(m-.03)*Math.min(1,i/(R-1)),q=i==R?.86:1;return at(a*q*Math.sin(t)*Math.sin(p),up+b*Math.cos(t),d*q*Math.sin(t)*Math.cos(p))},()=>at(0,-.03,0),mat,col)};
  const cut=k.cut,W=k.wet||0;/* wet hair lies flatter */
  if(k.helmet)dome(.098,.134,.122,.006,p=>.34-.6*step(.7,1.3,p),GLOSS,k.helmet);
  else if(cut!='bald'){const big=cut=='curly'?1.15-W*.07:1.02;dome(.083*big,.124*big,.107*big,.003,p=>.56-.62*step(.55,1.35,p)-.42*step(1.5,2.3,p),HAIR,hair);if(cut=='quiff')this.ball(at(0,.112,.055),scale(X,.064),scale(Y,.042),scale(Z,.05),HAIR,hair,9,12)}
  if(cut=='long')for(const [x,y,z,a,b] of [[0,-.09,-.085,.085,.09],[0,-.21,-.10,.062,.085],[.03,-.32,-.105,.034,.06],[-.03,-.31,-.105,.034,.06]])this.ball(at(x,y,z),scale(X,a),scale(Y,b),scale(Z,.042),HAIR,hair,8,10);
  if(cut=='mullet')this.ball(at(0,-.115,-.082),scale(X,.07),scale(Y,.085),scale(Z,.042),HAIR,hair,8,10);
  if(cut=='bun')this.ball(at(0,.10,-.10),scale(X,.045),scale(Y,.045),scale(Z,.045),HAIR,hair,8,10);
  if(cut=='curly')for(const [x,y,z,q] of [[.078,-.045,-.045,.036],[.045,-.075,-.092,.04],[0,-.085,-.104,.042],[-.045,-.075,-.092,.04],[-.078,-.045,-.045,.036]])this.ball(at(x,y,z),scale(X,q),scale(Y,q),scale(Z,q),HAIR,hair,7,9);
  if(k.beard){const n=22,m=9;this.grid(m,n,(i,j)=>{const p=-1.5+3*j/n,y=-.62-.36*i/(m-1),r=Math.sqrt(Math.max(0,1-y*y))**.86,low=-y,e=i==0||i==m-1||j==0||j==n?.985:1.09;return at(.077*r*Math.sin(p)*(1-.3*low**1.6)*e*1.03,.118*y*e,r*Math.cos(p)*.09*(1-.05*low)*e+.006)},()=>at(0,-.03,0),HAIR,hair,null,1,false)}}
 hand(h,e,f,skin,fist){const t=unit(sub(h,e)),n=perp(Math.abs(dot(t,f))>.95?[0,1,0]:f,t),w=cross(t,n);if(fist){this.ball(add(h,t,.02),scale(w,.042),scale(t,.046),scale(n,.04),SK,skin,8,10);return}
  this.loft([[-.06,.02,.022],[-.02,.034,.024],[.02,.042,.022],[.045,.042,.018],[.05,.01,.01]].map(([v,a,b])=>[add(h,t,v),scale(w,a),scale(n,b)]),10,SK,skin);for(let i=0;i<4;i++){const o=add(add(h,t,.04),w,(i-1.5)*.021);this.wire([o,add(o,t,.035),add(add(o,t,.065),n,.008)],.0115,6,SK,skin)}this.wire([add(h,w,.03),add(add(h,w,.06),t,.025),add(add(h,w,.066),t,.05)],.0125,6,SK,skin)}
 /* a surfer from fifteen joints (see JOINTS). k: skin, hair, colours. o.fp leaves off what you can't see of yourself */
 surfer(J,k,o={}){const hi=this.hi,hip=J[0],ch=J[1],hd=J[2],up=unit(sub(ch,hip)),l=perp(sub(J[3],J[6]),up),f=cross(l,up),hl=perp(sub(J[9],J[12]),up),sp=dist(hip,ch),N=hi?22:10;this.mood=o.mood||0;
  if(!o.fp){const T=[[-.07,.02,.02],[-.06,.15,.115],[0,.158,.12],[sp*.35,.148,.11],[sp*.7,.175,.122],[sp*.94,.196,.118],[sp+.02,.18,.102],[sp+.05,.14,.086],[sp+.075,.095,.074],[sp+.1,.068,.066]],row=(q,m=1,g=0)=>{const w=perp(mix3(hl,l,clamp(q[0]/sp)),up);return [add(hip,up,q[0]),scale(w,q[1]*m+g),scale(cross(w,up),q[2]*m+g)]};
   this.loft(T.map(q=>row(q)),N,SUIT,k.top,{e:2.25,ao:v=>v<.1?.75:1});
   /* the padded vest big-wave surfers wear */
   if(k.vest){const V=[[.02,.10,.08],[.03,.172,.136],[sp*.3,.168,.132],[sp*.33,.160,.124],[sp*.36,.170,.134],[sp*.62,.186,.142],[sp*.65,.178,.134],[sp*.68,.190,.144],[sp*.9,.2,.14],[sp*.95,.17,.11]];this.loft(V.map(q=>row(q)),N,CLOTH,k.vest,{e:2.4});const z=scale(f,.142);this.wire([add(add(hip,up,.05),z),add(add(hip,up,sp*.9),z)],.007,5,METAL,'#dfe6e8')}
   const hw=hl,hf=cross(hw,up);this.loft([[.05,.12,.1],[.04,.166,.126],[-.06,.166,.126],[-.12,.13,.108],[-.15,.03,.03]].map(([v,a,b])=>[add(hip,up,v),scale(hw,a),scale(hf,b)]),N,CLOTH,k.shorts,{ao:v=>1-.4*v})}
  const leg=(h,kn,ft,s)=>{const pole=sub(kn,mix3(h,ft,.5)),pl=len(pole)>.02?pole:f,n=hi?14:7,M=hi?14:8;this.bent(h,kn,ft,pl,[[0,.076,.084],[.2,.08,.088],[.42,.062,.066],[.5,.058,.062],[.64,.06,.064],[.85,.04,.044],[1,.04,.046]],n,M,k.legs?SUIT:SK,k.legs||k.skin,{ao:v=>.6+.4*clamp(v*3)});
   if(!k.legs)this.bent(h,kn,ft,pl,[[-.01,.084,.092],[.2,.092,.1],[.36,.088,.094]],hi?7:4,M,CLOTH,k.shorts);
   const sh=unit(sub(ft,kn)),fw=o.toes?perp(o.toes,sh):perp(len(pole)>.02?pole:f,sh),w=cross(fw,sh);this.loft([[-.07,.012,.02],[-.06,.034,.034],[0,.038,.036],[.07,.046,.026],[.12,.05,.018],[.15,.04,.012],[.158,.01,.004]].map(([v,a,b])=>[add(add(ft,fw,v),sh,.036-b*.4),scale(w,a),scale(sh,b)]),hi?12:7,SK,k.skin,{e:2.4})};
  if(!o.fp||o.legs){leg(J[9],J[10],J[11],1);leg(J[12],J[13],J[14],-1)}
  const arm=(sh,el,h,fist)=>{const pole=sub(el,mix3(sh,h,.5)),pl=len(pole)>.02?pole:[0,-1,0],M=hi?12:7;if(!o.fp)this.bent(sh,el,h,pl,[[0,.056,.06],[.1,.06,.064],[.3,.05,.054],[.46,.046,.048]],hi?7:4,M,SUIT,k.top);this.bent(sh,el,h,pl,[[.3,.043,.046],[.46,.038,.04],[.55,.039,.041],[.64,.041,.043],[.8,.033,.035],[1,.024,.027]],hi?10:5,M,k.sleeve?SUIT:SK,k.sleeve||k.skin);this.grow(h,1.12,()=>this.hand(h,el,f,k.skin,fist))};
  arm(J[3],J[4],J[5],o.grip);arm(J[6],J[7],J[8],o.grip);
  if(!o.fp){const ln=unit(sub(hd,ch)),Z=perp(o.look||f,ln),X=cross(ln,Z);this.wire([add(ch,up,.03),mix3(ch,hd,.6),add(hd,ln,-.04)],u=>.056-.006*u,hi?10:7,SK,k.skin,.8);this.grow(add(hd,ln,.03),1.34,()=>this.head(hd,X,ln,Z,{...k,wet:1}))}}
 /* a surfboard. F is its frame: middle, x to the left, y up out of the deck, z to the nose */
 board(F,c,L=1.86){const n=22,O=(x,y,z)=>add(add(add(F.o,F.x,x),F.y,y),F.z,z),rs=[];for(let i=0;i<=n;i++){const u=i/n,z=(u-.5)*L,o=u>.5?(u-.5)*2:(.5-u)*2,w=.235*Math.pow(Math.max(0,1-Math.pow(o,u>.5?2.1:3.4)),u>.5?.62:.5)+.004,k=.10*Math.pow(Math.max(0,(u-.55)/.45),2.2)+.03*Math.pow(Math.max(0,(.3-u)/.3),2);rs.push([O(0,k,z),scale(F.x,w),scale(F.y,.030*Math.pow(Math.max(.05,1-o**3),.5))])}
  this.loft(rs,20,BOARD,(i,j)=>{const u=i/n;return u>.74&&u<.86?c.b:u>.90?c.b:c.a},{e:2.2,uv:(i,j)=>[Math.cos(j/20*TAU)*(rs[i]?len(rs[i][1]):0),1]});
  for(const [x,z,s] of [[0,-.80,1],[.13,-.62,.9],[-.13,-.62,.9]])this.loft([[0,.075,.007],[-.05,.06,.006],[-.10,.035,.004],[-.125,.008,.002]].map(([y,a,b])=>[O(x,(y-.02)*s,z+y*.45),scale(F.z,a*s),scale(F.x,b)]),8,GLOSS,'#1b2a38');
  for(const z of [.36,-.40])this.wire([-.11,-.09,-.05,0,.05,.09,.11].map((x,i)=>O(x,.03+.085*Math.sin(i/6*Math.PI),z)),.017,6,CLOTH,'#22303a')}
 /* a jet-ski with a rescue sled. The same axes as a board */
 ski(c='#ffd84d',hull='#f4f6f5'){const O=(x,y,z)=>[x,y,z],X=[1,0,0],Y=[0,1,0],Z=[0,0,1],lo=(rows,m,col,e=2.6,N=20)=>this.loft(rows.map(([z,y,w,h])=>[O(0,y,z),scale(X,w),scale(Y,h)]),N,m,col,{e});
  lo([[-1.6,.18,.02,.02],[-1.58,.18,.46,.2],[-1.2,.16,.56,.26],[-.2,.18,.58,.28],[.7,.24,.5,.28],[1.25,.36,.33,.24],[1.6,.5,.12,.12],[1.68,.55,.01,.01]],GLOSS,hull);
  lo([[-1.5,.36,.05,.04],[-1.45,.38,.42,.1],[-.6,.42,.50,.13],[.4,.50,.48,.18],[.95,.62,.32,.18],[1.35,.62,.10,.06],[1.4,.62,.01,.01]],GLOSS,c);
  lo([[-1.42,.60,.05,.04],[-1.36,.66,.19,.14],[-.5,.70,.21,.17],[.02,.72,.18,.14],[.08,.70,.03,.03]],CLOTH,'#1c2529',3);
  lo([[.05,.75,.05,.05],[.15,.80,.16,.16],[.45,.90,.2,.16],[.75,.78,.18,.1],[.85,.74,.03,.03]],GLOSS,'#22303a');
  this.wire([O(-.4,1.12,.16),O(-.2,1.10,.32),O(0,1.06,.36),O(.2,1.10,.32),O(.4,1.12,.16)],.024,8,PLAIN,'#15191c');for(const s of [-1,1])this.wire([O(.4*s,1.12,.16),O(.29*s,1.11,.25)],.034,8,CLOTH,'#ff6b4a');
  /* the sled the surfer is pulled onto */
  lo([[-3.5,.08,.05,.02],[-3.45,.08,.46,.07],[-2.6,.09,.52,.09],[-1.75,.12,.42,.08],[-1.62,.14,.05,.03]],CLOTH,'#ff6b4a',4);for(const s of [-1,1]){this.wire([O(.40*s,.17,-3.2),O(.42*s,.28,-3.0),O(.42*s,.28,-2.3),O(.40*s,.18,-2.1)],.024,6,PLAIN,'#15191c');this.wire([O(.2*s,.2,-1.5),O(.26*s,.14,-1.8)],.02,6,PLAIN,'#15191c')}}
 /* a boat for watching from, 7 metres long */
 boat(c='#1d7ea6'){const X=[1,0,0],Y=[0,1,0],N=22,rows=[[-3.4,.30,.02,.02],[-3.38,.30,1.05,.55],[-1.5,.28,1.18,.60],[.8,.34,1.12,.60],[2.4,.52,.75,.50],[3.4,.78,.22,.26],[3.7,.92,.01,.02]];this.loft(rows.map(([z,y,w,h])=>[[0,y,z],scale(X,w),scale(Y,h)]),N,GLOSS,'#f4f6f5',{e:3});this.loft(rows.map(([z,y,w,h])=>[[0,y+h*.72,z],scale(X,w*1.03),scale(Y,h*.16)]),N,GLOSS,c,{e:4});this.loft(rows.map(([z,y,w,h])=>[[0,y+h*.93,z*.96],scale(X,w*.9),scale(Y,.05)]),N,CLOTH,'#c9a46a',{e:4});
  for(const x of [-.95,.95])for(const z of [-1.9,.9])this.wire([[x,.8,z],[x*.95,2.75,z*.95]],.035,8,METAL,'#dfe6e8');this.box([0,2.8,-.5],[1.15,0,0],[0,.05,0],[0,0,1.75],CLOTH,c);this.box([0,1.25,.55],[.42,0,0],[0,.45,0],[0,0,.3],GLOSS,'#f4f6f5');for(const x of [-.4,.4])this.box([x,.95,-3.55],[.2,0,0],[0,.5,0],[0,0,.22],GLOSS,'#22303a')}
 rock(r,seed=0){const R=11,N=16;this.grid(R,N,(i,j)=>{const t=.02+(Math.PI-.04)*i/(R-1),p=j/N*TAU,q=Math.sin(p*2+seed)*.16+Math.sin(p*3+t*4+seed*2)*.16+Math.sin(p*5+t*7+seed*3)*.09;return [r*(1+q)*Math.sin(t)*Math.cos(p),r*.42*(1+q*1.6)*Math.cos(t),r*(1+q)*Math.sin(t)*Math.sin(p)*.8]},()=>[0,0,0],ROCK,'#5b5146')}}
/* 0 hips, 1 chest, 2 head, then shoulder, elbow, hand on the left and right, then hip, knee, foot on the left and right */
export const JOINTS=['hip','chest','head','lsh','lel','lha','rsh','rel','rha','lhp','lkn','lft','rhp','rkn','rft'];
const ARM=.285,LEG=.42;
/* a surfer standing on a board. F: the board's frame. goofy has the right foot forward. low: 0 standing to 1 tucked. tip: leaning to the left or right.
   arms: 'ride', 'tow', 'drag' (a hand in the wall), 'fall' or 'cheer'. grip: where the hands hold, in the world */
export function stance(F,{goofy=false,low=.3,tip=0,arms='ride',t=0,grip,pitch=0}={}){const g=goofy?1:-1,O=(x,y,z)=>add(add(add(F.o,F.x,x),F.y,y),F.z,z),J=[];
 /* facing across the board: to the left if goofy, to the right if not */
 const hy=.86-.40*low,ft=O(0,.10,.40),bk=O(0,.10,-.42),hip=O(tip*.16-g*.05*(.4+low),.05+hy,-.05-.10*low+pitch*.1),ch=add(hip,unit(add(add(scale(F.y,.95-.32*low),F.x,g*(.16+.5*low)+tip*.55),F.z,.12+.28*low+pitch)),.46);
 const face=unit(add(scale(F.x,g*.8),F.z,.62)),upb=unit(sub(ch,hip)),left=unit(cross(upb,face)),hd=add(add(ch,upb,.24),F.z,.05+.04*low);
 J[0]=hip;J[1]=ch;J[2]=hd;J[3]=add(ch,left,.18);J[6]=add(ch,left,-.18);J[9]=add(add(hip,left,.09),F.y,-.05);J[12]=add(add(hip,left,-.09),F.y,-.05);
 const L=goofy?bk:ft,R=goofy?ft:bk;J[11]=L;J[14]=R;const kp=(p,s)=>unit(add(add(scale(F.x,g),F.z,s*.55),F.y,.3));J[10]=joint(J[9],L,LEG,kp(L,goofy?-1:1));J[13]=joint(J[12],R,LEG,kp(R,goofy?1:-1));
 const w=Math.sin(t*3.1)*.03,front=goofy?6:3,back=goofy?3:6;let fh=O(g*(.30-.1*low)+tip*.25,.05+hy+.42+w-tip*.1*g,.62),bh=O(g*.18-tip*.35,.05+hy+.42-w,-.66);
 if(arms=='tow'&&grip){fh=grip[goofy?1:0];bh=grip[goofy?0:1]}else if(arms=='drag'){const h=goofy?front:back;const p=O(.72,.05+hy+.28+w,goofy?.35:-.35);if(h==front)fh=p;else bh=p}else if(arms=='cheer'){fh=O(.28,2.05+w*3,.22);bh=O(-.28,2.05-w*3,-.22)}else if(arms=='fall'){const a=t*9;fh=O(.35*Math.sin(a),.05+hy+.75+.25*Math.cos(a),.6);bh=O(-.35*Math.sin(a),.05+hy+.75-.25*Math.cos(a),-.6)}
 const reach=(s,h)=>{const d=sub(h,s),l=len(d);return l>ARM*1.98?add(s,d,ARM*1.98/l):h};J[front+2]=reach(J[front],fh);J[back+2]=reach(J[back],bh);J[front+1]=joint(J[front],J[front+2],ARM,unit(add(scale(F.y,-1),F.x,-g*.3)));J[back+1]=joint(J[back],J[back+2],ARM,unit(add(scale(F.y,-1),F.x,-g*.3)));return J}
/* sitting on the ski. F: the ski's frame */
export function seated(F,look=0){const O=(x,y,z)=>add(add(add(F.o,F.x,x),F.y,y),F.z,z),J=[];J[0]=O(0,1.0,-.42);J[1]=O(0,1.44,-.26);J[2]=O(0,1.70,-.18);J[3]=O(.18,1.44,-.26);J[6]=O(-.18,1.44,-.26);J[5]=O(.36,1.15,.17);J[8]=O(-.36,1.15,.17);J[9]=O(.1,.95,-.40);J[12]=O(-.1,.95,-.40);J[11]=O(.40,.52,-.10);J[14]=O(-.40,.52,-.10);const dn=scale(F.y,-1);J[4]=joint(J[3],J[5],ARM,add(dn,F.x,.5));J[7]=joint(J[6],J[8],ARM,add(dn,F.x,-.5));J[10]=joint(J[9],J[11],LEG*.8,add(scale(F.z,1),F.x,.5));J[13]=joint(J[12],J[14],LEG*.8,add(scale(F.z,1),F.x,-.5));return J}
