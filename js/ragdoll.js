/* A surfer with nobody in charge: fifteen joints tied together, thrown about by the water. The whole fall is worked out in one go, then played back from any side. */
import {G,add,sub,scale,unit,cross,dot,len,dist,clamp,mix,mix3,smooth,rng} from './math.js';
import {stance} from './shapes.js';import {ROW} from './wave.js';
/* bones and braces: the ones in the body keep it solid */
const BONES=[[0,1],[1,2],[1,3],[1,6],[3,6],[0,9],[0,12],[9,12],[3,9],[6,12],[3,12],[6,9],[0,3],[0,6],[1,9],[1,12],[2,3],[2,6],[2,0],[3,4],[4,5],[6,7],[7,8],[9,10],[10,11],[12,13],[13,14]];
/* pairs that can't fold closer than this */
const APART=[[3,5,.20],[6,8,.20],[9,11,.34],[12,14,.34],[11,14,.16],[10,13,.15],[5,8,.12],[2,5,.2],[2,8,.2],[4,0,.2],[7,0,.2],[10,1,.36],[13,1,.36],[2,10,.32],[2,13,.32]];
export const FPS=60;
/* The way a fall goes. The water carries the middle of the body along this path, and the arms, legs and board are left to flail around it.
   On the face, the surfer slides down, is sucked up the wall and thrown with the lip. At the bottom they skid along the flat until the whitewater lands on them.
   Either way the water goes up all at once as it lands. At tb they are thrown about inside the explosion, which hides all but a glimpse of them. at(t) gives the place, or null once they are loose */
export function path(r){const w=r.w,S=w.S,H=w.H,t0=r.endT,p0=r.board.o,phi0=w.phi(p0[0],t0),h0=w.size(p0[0]),psi0=phi0/H,a0=Math.max(r.a,0),top0=w.top(phi0,h0),peel=w.spot.peel;
 /* somebody who falls deep in the barrel is flung forwards at most this far, in face heights, while they are drawn up */
 const p1=Math.max(1,psi0-2.1),over=a0>h0*.2&&p1<S.fall*.85&&r.x<w.run-4,z0=(p0[2]-w.crest(t0)-w.bend(phi0))/h0;
 const wait=psi0<p1?(p1-psi0)*H/(peel*1.2):0,Ts=Math.max(.7,wait,(psi0-p1)*.4),gap=p1-psi0,ease=u=>u*u*(3-2*u);
 const psiAt=u=>over?u<Ts?psi0+gap*ease(u/Ts):p1+(u-Ts)*peel*1.25/H:psi0+u*Math.max(.5,peel*(psi0<S.fall?.62:.8)/H);
 /* the x where so much of the wave has broken */
 const xAt=(psi,t)=>w.peel(t)-psi*H;
 const at=t=>{const u=t-t0,psi=psiAt(u),x=xAt(psi,t),phi=w.phi(x,t),h=w.size(x);
  if(over){const top=w.top(phi,h),climb=ease(clamp((u-.12)/(Ts-.36))),dip=Math.sin(Math.min(1,u/.3)*Math.PI)*h*.06;let row,out=.1;
   if(u<Ts-.22){row=w.rowAt(phi,h,Math.max(.2,a0*top/top0*(1-climb)+top*.985*climb-dip));out=.42}else{const k=clamp((u-Ts+.22)/.34);row=ROW.wall+(ROW.tip+3-ROW.wall)*ease(k);out=mix(.42,.1,k)}
   const p=w.point(x,row,t),a=w.point(x,Math.max(row-1.5,0),t),b=w.point(x,row+1.5,t),dz=a[2]-b[2],dy=a[1]-b[1],l=Math.hypot(dz,dy)||1;/* a little way out of the water, so that the body shows */
   return [x,p[1]-dz/l*out,p[2]+dy/l*out]}
  /* in front of the wave, where the lip comes down */
  const k=ease(clamp(u/Math.max(.5,Math.min(1.4,(S.fall-psi0)*H/(peel*.62))))),zr=mix(Math.max(z0,.3),S.throwTo*.97,k),z=w.crest(t)+w.bend(phi)+zr*h;return [x,w.surfaceUnder(x,z,t)+.12+.35*Math.abs(Math.sin(u*7))*Math.exp(-u*1.6),z]};
 /* the moment the water lands, and the moment they come out of it */
 let land=t0+(over?Ts:.3);while(psiAt(land-t0)<S.fall+(over?0:.05)&&land<t0+7)land+=1/60;return {at,over,land,tb:land+.1}}
/* r is a ride that has just ended badly. Returns frames of joints and board, and the splashes on the way */
export function tumble(r,secs){const w=r.w,L=r.log,n=L.length,a=L[Math.max(0,n-4)],b=L[n-1],R=rng(r.seed+r.end),rr=(p,q)=>p+(q-p)*R(),k=r.end,F=r.board;
 let V=scale(sub(b.o,a.o),1/Math.max(.016,b.t-a.t));if(len(V)>22)V=scale(unit(V),22);const J=stance(F,{goofy:r.s.goofy,low:r.low,tip:r.tip}),P=J.map(p=>p.slice()),U=P.map(()=>V.slice()),rest=BONES.map(([i,j])=>dist(P[i],P[j]));
 /* how each kind of fall starts. A push and a spin about the middle */
 const kick={falls:[rr(-1,1),-2.5,2.5],lip:[0,-3,2],crush:[0,-5,-1],foam:[2,3,2],spit:[11,3.5,4],spill:[1,2,3],nose:[3,2.5,3],bog:[0,0,0]}[k]||[0,0,0],spin={falls:[rr(-3,-1),rr(-2,2),rr(-2,2)],spit:[rr(-4,4),rr(-3,3),-8],nose:[0,0,-9],foam:[4,2,3],spill:[6,1,rr(-3,3)],lip:[5,0,0]}[k]||[rr(-2,2),rr(-2,2),rr(-2,2)];
 P.forEach((p,i)=>{const q=sub(p,P[0]),s=cross(spin,q);U[i]=add(add(U[i],kick),s)});
 /* the board: a flat kite of four points, so it can spin and skip on its own */
 const Bp=[[0,0,.9],[0,0,-.85],[.23,0,0],[-.23,0,0],[0,.14,0]].map(([x,y,z])=>add(add(add(F.o,F.x,x),F.y,y),F.z,z)),Bv=Bp.map((p,i)=>add(add(V,[rr(-2,3),rr(1.5,5),rr(-1,3)]),cross([rr(-5,5),rr(-4,4),rr(-6,6)],sub(p,F.o)))),Br=[];for(let i=0;i<5;i++)for(let j=i+1;j<5;j++)Br.push([i,j,dist(Bp[i],Bp[j])]);
 const out={t0:r.endT,J:[],B:[],hits:[],peak:-9,under:0,...path(r)},H=w.H,wetWas=P.map(()=>true),dt=1/120;let t=r.endT;
 const swirl=(p,s)=>[Math.sin(p[1]*1.1+t*5.3+s)+Math.sin(p[2]*.7-t*3.9),Math.sin(p[2]*.9+t*4.7+s*2)+Math.sin(p[0]*.8+t*6.1),Math.sin(p[0]*1.0-t*5.1+s*3)+Math.sin(p[1]*.9+t*3.3)];
 const push=(p,v,i,light)=>{const q=w.inside(p,t),psi=q.phi/H,S=w.S,rough=smooth(S.fall*.8,S.fall+1,psi)*(q.z>-1.5&&q.z<1.7?1:smooth(-4,-1.5,q.z)*.5);
  if(q.wet){const f=w.flow(q,t),k=light?6:q.row<92&&q.row>30&&psi>0&&rough<.6?9:4.2,e=1-Math.exp(-k*dt),s=swirl(p,i*(light?0:.35)),m=rough*(light?70:46);for(let c=0;c<3;c++)v[c]+=(f[c]-v[c])*e+s[c]*m*dt;
   /* the lip drives you down, and it is a while before you float */const down=rough*smooth(1.6,.1,t-out.t0-1)*16;v[1]+=(light?16:6.5-down)*dt;if(!light&&t>out.t0+1.1)v[1]+=Math.min(34,13*Math.max(0,q.d-.25))*rough*dt;v[1]=Math.min(v[1],light?8:10)}
  else v[1]-=G*dt;
  if(p[1]<-2.4){v[1]=Math.max(v[1],1.2);v[0]*=.94;v[2]*=.94}return q.wet};
 const hold=(X,v,links,times)=>{const old=X.map(p=>p.slice());X.forEach((p,i)=>{for(let c=0;c<3;c++)p[c]+=v[i][c]*dt});for(let z=0;z<times;z++){for(const [i,j,l] of links){const a=X[i],b=X[j],d=sub(b,a),L=len(d)||1e-6,m=(L-l)/L*.5;for(let c=0;c<3;c++){a[c]+=d[c]*m;b[c]-=d[c]*m}}if(X==P)for(const [i,j,l] of APART){const a=X[i],b=X[j],d=sub(b,a),L=len(d)||1e-6;if(L<l){const m=(L-l)/L*.5;for(let c=0;c<3;c++){a[c]+=d[c]*m;b[c]-=d[c]*m}}}}X.forEach((p,i)=>{for(let c=0;c<3;c++){v[i][c]=(p[c]-old[i][c])/dt;if(v[i][c]>28)v[i][c]=28;if(v[i][c]<-28)v[i][c]=-28}})};
 /* carried by the water: the whole body is drawn along the path, and turns over as it goes */
 let burst=false,landed=false;const turn=out.over?[-2.6,rr(-1.5,1.5),rr(-1.5,1.5)]:[rr(-2,2),rr(-2,2),-6],h1=1/120;
 const carry=()=>{const g=out.at(t),g1=out.at(t+h1),vg=scale(sub(g1,g),1/h1),c=mix3(P[0],P[1],.5),pull=8+16*smooth(0,.4,t-out.t0),e=1-Math.exp(-(6+26*smooth(0,.25,t-out.t0))*h1);P.forEach((p,i)=>{const s=swirl(p,i*.6),w=cross(turn,sub(p,c));for(let k=0;k<3;k++)U[i][k]+=(vg[k]+(g[k]-c[k])*pull+w[k]*.8+s[k]*.55-U[i][k])*e});
  /* the board goes the same way for as long as it stays in the water next to them */const bc=mix3(Bp[0],Bp[1],.5);for(let i=0;i<5;i++)for(let k=0;k<3;k++)Bv[i][k]+=(vg[k]+(g[k]+[-1.6,.2,.5][k]-bc[k])*2.2-Bv[i][k])*(1-Math.exp(-2.4*h1))};
 const blast=()=>{burst=true;const up=Math.sqrt(2*G*H*rr(.6,.95)),sp=[rr(-7,7),rr(-3,3),rr(-7,7)];P.forEach((p,i)=>{U[i]=add([rr(1,3),up,w.spot.c*.95+rr(1,3)],cross(sp,sub(p,P[0])))});Bv.forEach((v,i)=>{Bv[i]=add([rr(-2,0),up*.8,w.spot.c+3],cross([7,2,5],sub(Bp[i],Bp[0])))});out.hits.push({t,p:P[0].slice(),v:24,big:1})};
 const links=BONES.map(([i,j],n)=>[i,j,rest[n]]);
 secs=secs||out.tb-out.t0+5.5;for(let f=0;f<secs*120;f++){if(f%2==0){out.J.push(P.map(p=>p.slice()));const z=unit(sub(Bp[0],Bp[1])),mid=mix3(Bp[0],Bp[1],.5),x0=unit(sub(Bp[2],Bp[3])),y=unit(cross(z,x0)),yy=dot(y,sub(Bp[4],mid))<0?scale(y,-1):y;out.B.push({o:mid,x:cross(yy,z),y:yy,z});out.peak=Math.max(out.peak,P[0][1])}
  /* nothing slows them down as they burst out */const held=t<out.tb,flying=!held&&t<out.tb+.5;if(!held&&!burst)blast();if(held&&t>=out.land&&!landed){landed=true;out.hits.push({t,p:P[0].slice(),v:15})}if(held)carry();let wet=0;P.forEach((p,i)=>{const q=held?w.inside(p,t).wet:flying?(U[i][1]-=G*dt,w.inside(p,t).wet):push(p,U[i],i,false);if(q)wet++;if(q&&!wetWas[i]&&len(U[i])>4&&(i<3||i==5||i==8||i==11||i==14))out.hits.push({t,p:p.slice(),v:len(U[i])});wetWas[i]=q});if(flying)Bv.forEach(v=>{v[1]-=G*dt});else if(!held)Bp.forEach((p,i)=>push(p,Bv[i],i,true));if(wet>9)out.under+=dt;hold(P,U,links,9);hold(Bp,Bv,Br,5);t+=dt}
 out.t1=t;out.last=P.map(p=>p.slice());out.v=U[0].slice();return out}
/* the frame at a moment, smoothed between the ones kept */
export function pose(d,t){const u=clamp((t-d.t0)*FPS,0,d.J.length-1.001),i=u|0,f=u-i;return {J:d.J[i].map((p,k)=>mix3(p,d.J[i+1][k],f)),B:(b=>{const a=d.B[i],z=unit(mix3(a.z,b.z,f)),y0=mix3(a.y,b.y,f),x=unit(cross(y0,z));return {o:mix3(a.o,b.o,f),x,y:cross(z,x),z}})(d.B[i+1])}}
