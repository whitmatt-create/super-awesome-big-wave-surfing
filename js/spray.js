/* Spray, foam and plumes: simple particles, moved here and drawn by render.js. */
import {G,clamp,mix,TAU} from './math.js';
import {ROW} from './wave.js';
export const DROP=0,MIST=1,PLUME=2;
const F=13;/* x y z  vx vy vz  size growth  opacity  age life  kind seed */
const R=Math.random,rr=(a,b)=>a+(b-a)*Math.random();
export class Spray{
 constructor(max=6000){this.d=new Float32Array(12000*F);this.b=new Float32Array(12000);this.out=new Float32Array(12000*12);this.n=0;this.max=max;this.wind=[0,0,0];this.shift=[0,0,0];this.head=0}
 get k(){return this.max/6000}
 clear(){this.n=0}
 add(kind,p,v,size,grow,alpha,life,bright=1){let i;if(this.n<this.max)i=this.n++;else{i=this.head=(this.head+1)%this.max}const d=this.d,e=i*F;d[e]=p[0];d[e+1]=p[1];d[e+2]=p[2];d[e+3]=v[0];d[e+4]=v[1];d[e+5]=v[2];d[e+6]=size;d[e+7]=grow;d[e+8]=alpha;d[e+9]=0;d[e+10]=life;d[e+11]=kind;d[e+12]=R();this.b[i]=bright}
 /* a burst thrown out from one place. dir is the way it mostly goes */
 burst(kind,p,dir,spread,n,size,grow,alpha,life,bright){n*=this.k;for(n=Math.floor(n)+(R()<n%1?1:0);n>0;n--)this.add(kind,[p[0]+rr(-1,1)*spread*.12,p[1]+rr(-.5,1)*spread*.08,p[2]+rr(-1,1)*spread*.12],[dir[0]+rr(-1,1)*spread,dir[1]+rr(-.6,1)*spread,dir[2]+rr(-1,1)*spread],size*rr(.6,1.4),grow*rr(.6,1.4),alpha,life*rr(.6,1.3),bright)}
 step(dt){const d=this.d,w=this.wind;for(let i=0;i<this.n;){const e=i*F,k=d[e+11];d[e+9]+=dt;if(d[e+9]>=d[e+10]||d[e+1]<-4){this.n--;if(i<this.n){d.copyWithin(e,this.n*F,this.n*F+F);this.b[i]=this.b[this.n]}continue}
   const drag=k==DROP?.25:k==MIST?1.5:.75,g=k==DROP?1:k==MIST?.10:.72,q=Math.exp(-drag*dt);d[e+3]=w[0]+(d[e+3]-w[0])*q;d[e+4]=(d[e+4]-G*g*dt)*(k==MIST?q:1);d[e+5]=w[2]+(d[e+5]-w[2])*q;d[e]+=d[e+3]*dt;d[e+1]+=d[e+4]*dt;d[e+2]+=d[e+5]*dt;d[e+6]+=d[e+7]*dt;if(k==PLUME&&d[e+1]<0&&d[e+4]<0){d[e+1]=0;d[e+4]*=-.12;d[e+9]+=dt*1.5}i++}}
 /* furthest first, in 1024 steps of distance, ready for the graphics card. Returns how many */
 sorted(eye,f){const N=this.n,d=this.d,o=this.out,B=1024;if(!N)return 0;const c=this.cnt||(this.cnt=new Uint32Array(B+1)),key=this.key||(this.key=new Uint16Array(12000));c.fill(0);for(let i=0;i<N;i++){const e=i*F,z=(d[e]-eye[0])*f[0]+(d[e+1]-eye[1])*f[1]+(d[e+2]-eye[2])*f[2],k=z<.1?B-1:B-1-Math.min(B-1,Math.log2(1+z)*110|0);key[i]=z<.1?B:k;c[key[i]]++}
  let s=0;for(let i=0;i<=B;i++){const n=c[i];c[i]=s;s+=n}const live=N-(s-c[B]);for(let i=0;i<N;i++){if(key[i]==B)continue;const j=c[key[i]]++*12,e=i*F,u=d[e+9]/d[e+10],k=d[e+11];o[j]=d[e];o[j+1]=d[e+1];o[j+2]=d[e+2];o[j+3]=Math.max(.01,d[e+6]);o[j+4]=d[e+8]*(k==PLUME?Math.min(1,u*14)*(1-u*u*.7):Math.min(1,u*9+.25)*(1-u));o[j+5]=u;o[j+6]=k;o[j+7]=d[e+12];o[j+8]=d[e+3];o[j+9]=d[e+4];o[j+10]=d[e+5];o[j+11]=this.b[i]}return live}}
const lump=(x,t)=>{const v=Math.sin(x*.41+t*1.7)*Math.sin(x*.23-t*2.3+1)+.5*Math.sin(x*1.1+t*3.1);return clamp(v*.6+.5)};
/* what the breaking wave throws into the air, near x. Call it every frame */
export function waveSpray(sp,w,t,dt,x,power=1){const S=w.S,H=w.H,c=w.spot.c,W=w.spot.wind,k=sp.k*w.fade*power,pk=w.peel(t),n=r=>{const v=r*dt*k;return Math.floor(v)+(R()<v%1?1:0)},ok=q=>q<w.run+24&&q>x-95&&q<x+95;sp.wind=[W[0],0,W[1]];const L=w.size(Math.min(x,w.run))/7;
 /* the offshore wind lifts a veil off the top of the wave as it feathers */
 for(let i=n(230);i>0;i--){const psi=rr(-1.5,S.fall),px=pk-psi*H;if(!ok(px))continue;const p=w.point(px,rr(ROW.lip-3,ROW.lip+8),t);sp.add(MIST,p,[rr(-1,1),rr(1.5,4.5)*L,c*.55+rr(-1,1)],rr(.12,.35),rr(.7,1.6),rr(.10,.30)*(psi<-.6?.5:1),rr(.7,1.9))}
 for(let i=n(170);i>0;i--){const psi=rr(-.3,S.fall),px=pk-psi*H;if(!ok(px))continue;const p=w.point(px,rr(ROW.lip+10,ROW.under),t);sp.add(DROP,p,[rr(-1.5,1.5),rr(0,4)*L,c+rr(-3,2.5)],rr(.015,.05),0,rr(.5,.95),rr(.5,1.1))}
 /* the lip hits the flat and explodes, sometimes higher than the wave */
 for(let i=n(300);i>0;i--){const psi=S.fall+rr(-.05,1.7),px=pk-psi*H,l=lump(px,t);if(!ok(px)||R()>.25+l)continue;const p=w.point(px,ROW.tip+3,t),up=Math.sqrt(2*G*H*(.12+1.75*l*l*R()));sp.add(PLUME,[px,Math.max(p[1],-.2),p[2]+rr(-.4,.9)],[rr(-1.6,2.2),up,c*.72+rr(-1.2,3.6)],rr(.35,.9)*L,rr(1.1,2.5)*L,.95,rr(.9,2.3))}
 for(let i=n(120);i>0;i--){const psi=S.fall+rr(0,1.4),px=pk-psi*H,l=lump(px,t);if(!ok(px))continue;const p=w.point(px,ROW.tip+3,t);sp.add(DROP,p,[rr(-3,3),Math.sqrt(2*G*H*(.2+1.9*l*R())),c*.8+rr(-2,5)],rr(.02,.07),0,.95,rr(.8,1.8))}
 /* the bank of whitewater boils along behind */
 for(let i=n(210);i>0;i--){const psi=S.fall+S.hold*.8+Math.pow(R(),1.6)*13,px=pk-psi*H,l=lump(px*.7,t*.8),h=w.size(px)*mix(1,.35,clamp((psi-5)/14));if(!ok(px))continue;const p=w.point(px,rr(ROW.lip-6,ROW.under+14),t);sp.add(PLUME,p,[rr(-1.5,1.5),rr(1,3.5)+l*Math.sqrt(2*G*h*.75)*R(),c+rr(-1,2.4)],rr(.4,1)*h/7,rr(.9,2.1)*h/7,.9,rr(.6,1.5))}
 for(let i=n(60);i>0;i--){const psi=S.fall+rr(.3,7),px=pk-psi*H;if(!ok(px))continue;const p=w.point(px,rr(ROW.lip,ROW.tip),t);sp.add(MIST,[p[0],p[1]+rr(0,2),p[2]],[rr(-1,1),rr(1,4),c*.5],rr(.8,1.8)*L,rr(1.2,2.4)*L,.22,rr(1.4,3))}}
/* the spit: air trapped in the barrel blasts a cloud of water out of the mouth. u runs from 0 to 1 over the blast */
export function spit(sp,w,t,dt,u){const S=w.S,H=w.H,pk=w.peel(t),f=Math.sin(Math.min(1,u*1.15)*Math.PI),n=r=>{const v=r*dt*sp.k*f;return Math.floor(v)+(R()<v%1?1:0)},mid=(psi,a)=>{const x=pk-psi*H,p=w.point(x,ROW.wall+16,t),h=w.size(x);return [x,p[1]+h*rr(-.12,.14)*a,p[2]+h*rr(.25,.85)]};
 for(let i=n(420);i>0;i--)sp.add(MIST,mid(rr(.8,S.fall+S.hold*.7),1.4),[rr(17,30),rr(-1.5,3),w.spot.c+rr(-1.5,3)],rr(.3,.8),rr(2.2,4.4),rr(.20,.45),rr(.7,1.7));for(let i=n(260);i>0;i--)sp.add(DROP,mid(rr(.5,S.fall+S.hold*.6),1.6),[rr(18,34),rr(-2,5),w.spot.c+rr(-3,4)],rr(.02,.06),0,.9,rr(.4,1))}
