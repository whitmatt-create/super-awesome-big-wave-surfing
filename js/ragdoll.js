/* A surfer with nobody in charge: fifteen joints tied together, thrown about by the water. The whole fall is worked out in one go, then played back from any side. */
import {G,add,sub,scale,unit,cross,dot,len,dist,clamp,mix3,smooth,rng} from './math.js';
import {stance} from './shapes.js';
/* bones and braces: the ones in the body keep it solid */
const BONES=[[0,1],[1,2],[1,3],[1,6],[3,6],[0,9],[0,12],[9,12],[3,9],[6,12],[3,12],[6,9],[0,3],[0,6],[1,9],[1,12],[2,3],[2,6],[2,0],[3,4],[4,5],[6,7],[7,8],[9,10],[10,11],[12,13],[13,14]];
/* pairs that can't fold closer than this */
const APART=[[3,5,.20],[6,8,.20],[9,11,.34],[12,14,.34],[11,14,.16],[10,13,.15],[5,8,.12],[2,5,.2],[2,8,.2],[4,0,.2],[7,0,.2],[10,1,.36],[13,1,.36],[2,10,.32],[2,13,.32]];
export const FPS=60;
/* r is a ride that has just ended badly. Returns frames of joints and board, and the splashes on the way */
export function tumble(r,secs=8){const w=r.w,L=r.log,n=L.length,a=L[Math.max(0,n-4)],b=L[n-1],R=rng(r.seed+r.end),rr=(p,q)=>p+(q-p)*R(),k=r.end,F=r.board;
 let V=scale(sub(b.o,a.o),1/Math.max(.016,b.t-a.t));if(len(V)>22)V=scale(unit(V),22);const J=stance(F,{goofy:r.s.goofy,low:r.low,tip:r.tip}),P=J.map(p=>p.slice()),U=P.map(()=>V.slice()),rest=BONES.map(([i,j])=>dist(P[i],P[j]));
 /* how each kind of fall starts. A push and a spin about the middle */
 const kick={falls:[rr(-1,1),-2.5,2.5],lip:[0,-3,2],crush:[0,-5,-1],foam:[2,3,2],spit:[11,3.5,4],spill:[1,2,3],nose:[3,2.5,3],bog:[0,0,0]}[k]||[0,0,0],spin={falls:[rr(-3,-1),rr(-2,2),rr(-2,2)],spit:[rr(-4,4),rr(-3,3),-8],nose:[0,0,-9],foam:[4,2,3],spill:[6,1,rr(-3,3)],lip:[5,0,0]}[k]||[rr(-2,2),rr(-2,2),rr(-2,2)];
 P.forEach((p,i)=>{const q=sub(p,P[0]),s=cross(spin,q);U[i]=add(add(U[i],kick),s)});
 /* the board: a flat kite of four points, so it can spin and skip on its own */
 const Bp=[[0,0,.9],[0,0,-.85],[.23,0,0],[-.23,0,0],[0,.14,0]].map(([x,y,z])=>add(add(add(F.o,F.x,x),F.y,y),F.z,z)),Bv=Bp.map((p,i)=>add(add(V,[rr(-2,3),rr(1.5,5),rr(-1,3)]),cross([rr(-5,5),rr(-4,4),rr(-6,6)],sub(p,F.o)))),Br=[];for(let i=0;i<5;i++)for(let j=i+1;j<5;j++)Br.push([i,j,dist(Bp[i],Bp[j])]);
 const out={t0:r.endT,J:[],B:[],hits:[],peak:-9,under:0},H=w.H,wetWas=P.map(()=>true),dt=1/120;let t=r.endT;
 const swirl=(p,s)=>[Math.sin(p[1]*1.1+t*5.3+s)+Math.sin(p[2]*.7-t*3.9),Math.sin(p[2]*.9+t*4.7+s*2)+Math.sin(p[0]*.8+t*6.1),Math.sin(p[0]*1.0-t*5.1+s*3)+Math.sin(p[1]*.9+t*3.3)];
 const push=(p,v,i,light)=>{const q=w.inside(p,t),psi=q.phi/H,S=w.S,rough=smooth(S.fall*.8,S.fall+1,psi)*(q.z>-1.5&&q.z<1.7?1:smooth(-4,-1.5,q.z)*.5);
  if(q.wet){const f=w.flow(q,t),k=light?6:q.row<92&&q.row>30&&psi>0&&rough<.6?9:4.2,e=1-Math.exp(-k*dt),s=swirl(p,i*(light?0:.35)),m=rough*(light?70:46);for(let c=0;c<3;c++)v[c]+=(f[c]-v[c])*e+s[c]*m*dt;
   /* the lip drives you down, and it is a while before you float */const down=rough*smooth(1.6,.1,t-out.t0-1)*16;v[1]+=(light?16:6.5-down)*dt;if(!light&&t>out.t0+1.1)v[1]+=Math.min(34,13*Math.max(0,q.d-.25))*rough*dt}
  else{/* going over the falls you go with the lip, not up into the sky */const lipped=k=='falls'&&t<out.t0+1.4;v[1]-=G*dt*(lipped?1.7:1);if(lipped&&v[1]>1.5)v[1]-=v[1]*6*dt;if(lipped)v[2]+=(w.spot.c+3.4-v[2])*3*dt}
  if(p[1]<-2.4){v[1]=Math.max(v[1],1.2);v[0]*=.94;v[2]*=.94}return q.wet};
 const hold=(X,v,links,times)=>{const old=X.map(p=>p.slice());X.forEach((p,i)=>{for(let c=0;c<3;c++)p[c]+=v[i][c]*dt});for(let z=0;z<times;z++){for(const [i,j,l] of links){const a=X[i],b=X[j],d=sub(b,a),L=len(d)||1e-6,m=(L-l)/L*.5;for(let c=0;c<3;c++){a[c]+=d[c]*m;b[c]-=d[c]*m}}if(X==P)for(const [i,j,l] of APART){const a=X[i],b=X[j],d=sub(b,a),L=len(d)||1e-6;if(L<l){const m=(L-l)/L*.5;for(let c=0;c<3;c++){a[c]+=d[c]*m;b[c]-=d[c]*m}}}}X.forEach((p,i)=>{for(let c=0;c<3;c++){v[i][c]=(p[c]-old[i][c])/dt;if(v[i][c]>28)v[i][c]=28;if(v[i][c]<-28)v[i][c]=-28}})};
 /* the lip hits the flat, and whatever is underneath goes up with the explosion */
 let burst=false;const blast=()=>{const psi=w.phi(P[0][0],t)/H;if(burst||psi<w.S.fall+.45||t<out.t0+.35)return;burst=true;const up=rr(7,11.5),sp=[rr(-6,6),rr(-3,3),rr(-6,6)];P.forEach((p,i)=>{U[i]=add([rr(-1,1)+1,up,w.spot.c*.9+rr(0,3)],cross(sp,sub(p,P[0])))});Bv.forEach((v,i)=>{Bv[i]=add([2,up*1.25,w.spot.c+3],cross([7,2,5],sub(Bp[i],Bp[0])))});out.hits.push({t,p:P[0].slice(),v:16})};
 const links=BONES.map(([i,j],n)=>[i,j,rest[n]]);
 for(let f=0;f<secs*120;f++){if(f%2==0){out.J.push(P.map(p=>p.slice()));const z=unit(sub(Bp[0],Bp[1])),mid=mix3(Bp[0],Bp[1],.5),x0=unit(sub(Bp[2],Bp[3])),y=unit(cross(z,x0)),yy=dot(y,sub(Bp[4],mid))<0?scale(y,-1):y;out.B.push({o:mid,x:cross(yy,z),y:yy,z});out.peak=Math.max(out.peak,P[0][1])}
  blast();let wet=0;P.forEach((p,i)=>{const q=push(p,U[i],i,false);if(q)wet++;if(q&&!wetWas[i]&&len(U[i])>4&&(i<3||i==5||i==8||i==11||i==14))out.hits.push({t,p:p.slice(),v:len(U[i])});wetWas[i]=q});Bp.forEach((p,i)=>push(p,Bv[i],i,true));if(wet>9)out.under+=dt;hold(P,U,links,9);hold(Bp,Bv,Br,5);t+=dt}
 out.t1=t;out.last=P.map(p=>p.slice());out.v=U[0].slice();return out}
/* the frame at a moment, smoothed between the ones kept */
export function pose(d,t){const u=clamp((t-d.t0)*FPS,0,d.J.length-1.001),i=u|0,f=u-i;return {J:d.J[i].map((p,k)=>mix3(p,d.J[i+1][k],f)),B:(b=>{const a=d.B[i],z=unit(mix3(a.z,b.z,f)),y0=mix3(a.y,b.y,f),x=unit(cross(y0,z));return {o:mix3(a.o,b.o,f),x,y:cross(z,x),z}})(d.B[i+1])}}
