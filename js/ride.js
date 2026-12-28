/* Riding the wave, from the tow rope to the channel. The surfer is a point on the wall: x along the wave, a metres up from the trough, th the way the board
   points (0 along the wave, positive up the wall) and v its speed. Everything else follows from the shape of the wave. */
import {G,clamp,mix,smooth,chase,add,sub,scale,unit,cross,dot,len,wobble,rng} from './math.js';
import {ROW} from './wave.js';
export const TUNE={
 drive:4.7,drag:.0205,flat:2.8,carve:.03,stall:7,       /* what speeds you up and slows you down */
 turn:2.0,lift:5.6,liftV:11.5,                          /* how fast the board turns, and how hard the wave draws you up when you are slow */
 tow:7,rope:9.5};                                         /* speed behind the ski, and the length of the rope */
export const NO_INPUT={x:0,lean:0,tuck:false,stall:false,go:false};
/* the board's own axes at a place on the wall. The surfer stands somewhere between upright and square to the water */
export function boardAt(w,x,a,th,t){const F=w.face(x,a,t),z=unit(add(scale(F.along,Math.cos(th)),F.up,Math.sin(th))),u=unit(add(scale(F.n,.62),[0,1,0],.55)),y=unit(add(u,z,-dot(u,z)));return {o:add(F.p,F.n,.05),x:cross(y,z),y,z,F}}
export class Ride{
 constructor(wave,surfer,level,seed=1){this.w=wave;this.s=surfer;this.L=level;this.sk=surfer.sk;this.t=-7.2;this.x=14+this.t*TUNE.tow;this.phase='tow';this.v=TUNE.tow;this.th=0;this.om=0;this.low=.45;this.tip=0;this.b=0;this.bn=seed*1.7;this.seed=seed;this.tube=0;this.deep=0;this.best=0;this.top=0;this.dip=0;this.bog=0;this.white=0;this.covered=false;this.spits=[];this.spitAt=null;this.quality=0;this.drop=0;this.log=[];this.end=null;this.said={};this.events=[];this.acc=0;const f=this.f0();this.a=wave.top(f.phi,f.h)*.80;this.swing=0;this.place()}
 f0(){const phi=this.w.phi(this.x,this.t);return {phi,h:this.w.size(this.x)}}
 get psi(){return this.w.phi(this.x,this.t)/this.w.H}
 say(k,once=true){if(once&&this.said[k])return;this.said[k]=1;this.events.push(k)}
 /* the board and the surfer's eye, in the world */
 place(){const B=this.board=boardAt(this.w,this.x,this.a,this.th,this.t),F=this.F=B.F,{x:xl,y,z}=B;this.up=y;const h=mix(1.62,.98,this.low);this.eye=add(add(add(F.p,y,h),z,.12),xl,this.tip*.12)}
 slope(a){const p=this.f0(),e=.22,q=[0,0,0,0],A=this.w.read(p.phi,this.w.rowAt(p.phi,p.h,a+e),q)[1],B=this.w.read(p.phi,this.w.rowAt(p.phi,p.h,a-e),q)[1];return clamp((A-B)*p.h/(2*e),-1,1)}
 step(dt,I){this.acc+=dt;const h=1/120;while(this.acc>=h&&!this.end){this.acc-=h;this.sub(h,I)}this.place();this.log.push({t:this.t,x:this.x,a:this.a,th:this.th,low:this.low,tip:this.tip,v:this.v,tow:this.phase=='tow',tube:this.covered,b:this.b,om:this.om,o:this.board.o})}
 sub(dt,I){this.t+=dt;const {phi,h}=this.f0(),psi=phi/this.w.H,L=this.L,top=this.w.top(phi,h);this.topA=top;
  if(this.phase=='tow'){this.x+=TUNE.tow*dt;this.swing=chase(this.swing,-I.x,3,dt);this.a=chase(this.a,top*(.80+.13*this.swing),5,dt);this.th=chase(this.th,this.swing*.25,4,dt);this.low=chase(this.low,.4,4,dt);this.tip=chase(this.tip,-this.swing*.5,5,dt);
   if(psi>L.early&&psi<L.late)this.say('release');if(I.go||psi>-.55)this.release(psi,!I.go);return}
  /* a key is all or nothing, so it is eased in the way a thumb on a stick would be */
  this.st=chase(this.st||0,-clamp(I.x,-1,1),11,dt);
  /* stalling: weight on the tail and a hand in the wall. It slows you so the barrel catches up, lets the wave lift you, and turns you tighter. It can be half on */
  const brake=this.brake=chase(this.brake||0,this.turned?clamp(+I.stall):0,9,dt);const steer=this.st,/* the help lets go of somebody who keeps the stick pushed down the wave, or holding one key would ride the whole wave */aid=this.wilful(I.x,dt),tuck=I.tuck||L.tuck&&this.covered,sn=this.slope(this.a),steep=smooth(-.05,.72,sn),flat=smooth(.4,-1.5,this.a),lift=smooth(.15,.9,sn)*Math.max(0,1.28-this.v/TUNE.liftV)*TUNE.lift+flat*2.2,/* under the lip the wave drinks the water off the flat, which carries you back up the wall */suck=smooth(h*.2,-h*.12,this.a)*smooth(-.4,.6,psi)*(2.4+3.4*L.assist)*aid-(this.turned&&psi>-2?smooth(top*.55,top*.92,this.a)*L.assist*7:0);
  this.low=chase(this.low,tuck?.92:.28+.3*Math.min(1,Math.abs(this.om)/2),7,dt);
  const rate=(TUNE.turn+.22*(this.sk[1]-3))*(tuck?.72:1)*(1+.4*brake)*(.45+.55*Math.min(1,this.v/9)),want=steer*rate;
  /* left alone, the board settles into the line that holds its height */
  const trim=Math.asin(clamp(-lift/Math.max(this.v,3),-.6,0));let help=0;if(Math.abs(steer)<.12)help=(trim-this.th)*(.5+1.7*L.assist);
  /* the board can't carve straight up out of the lip, so it is eased off near the top on easier levels */
  if(L.assist&&this.turned&&psi>-1.2)help+=smooth(h*.24,0,this.a)*L.assist*aid*(1+Math.max(0,-this.th)*9);
  if(L.assist&&psi>-1.5){const hi=smooth(top*.62,top*.95,this.a);help-=hi*L.assist*(2.4+Math.max(0,this.th)*3.5)}
  this.om=chase(this.om,want+help,9,dt);this.th=clamp(this.th+this.om*dt,-1.45,1.35);
  /* the pocket has the most push, so falling behind on the wall feeds you a little speed. More of it on easier levels */
  const feed=(1.1+2.6*L.assist)*smooth(this.w.S.fall*.35,this.w.S.fall+this.w.S.hold*.35,psi)*smooth(.3,h*.22,this.a)*(1-brake);
  const drv=TUNE.drive+.32*(this.sk[0]-3),drag=TUNE.drag*(tuck?.8:1);let dv=-G*.92*sn*Math.sin(this.th)+drv*steep*Math.max(0,Math.cos(this.th))-drag*this.v*this.v-Math.abs(this.om)*this.v*TUNE.carve+feed-flat*TUNE.flat*(1-.45*L.assist)-brake*TUNE.stall*smooth(L.slowest,L.slowest+3,this.v);
  /* the blast of the spit pushes you along */
  if(this.spitAt!=null){const u=(this.t-this.spitAt)/.95;if(u<1){dv+=6.5*Math.sin(u*Math.PI)*(this.covered||u>.2?1:.3);this.gust=Math.sin(Math.min(1,u)*Math.PI)}else{this.spitAt=null;this.gust=0}}
  this.v=Math.max(1.2,this.v+dv*dt);this.x+=(this.v*Math.cos(this.th)+(this.covered?(1-brake)*L.assist*aid*2.6*clamp(psi-this.w.S.fall*.6,0,1.4):0))*dt;this.a=Math.max(-7,this.a+(this.v*Math.sin(this.th)+lift+suck)*dt);
  if(this.a<1&&!this.turned){this.turned=this.t;this.say('bottom')}
  this.gone(dt,I,psi,h,top,sn,tuck)}
 wilful(x,dt){this.held=x>.5?(this.held||0)+dt:0;return 1-smooth(.8,1.6,this.held)}
 release(psi,forced){this.phase='ride';this.drop=this.t;const L=this.L,off=psi<L.early?L.early-psi:psi>L.late?(psi-L.late)*1.9:0;this.quality=Math.exp(-((off/L.soft)**2));this.relPsi=psi;this.v=6.4+4.4*this.quality;this.th=-.62;this.a-=.3;if(forced){this.v=3.6;this.th=.12;this.a=this.topA*.9;this.quality=0}this.events.push(forced?'dragged':this.quality>.85?'perfect':psi<L.early?'early':'late')}
 /* balance, the barrel, and all the ways it can end */
 gone(dt,I,psi,h,top,sn,tuck){const L=this.L,S=this.w.S,q=this.w.read(psi*this.w.H,this.w.rowAt(psi*this.w.H,h,this.a)),tipP=this.w.read(psi*this.w.H,ROW.tip+3),was=this.covered;
  this.covered=psi>.3&&tipP[0]>q[0]+.04&&psi<S.fall+S.hold*1.2;if(this.covered){this.tube+=dt;this.deep=Math.max(this.deep,psi);if(!was){this.say('in');this.inAt=this.t}}else if(was&&this.tube>.6&&psi<1)this.events.push('peek');
  /* a spit comes when the barrel has held for a while, and again as it runs out into the channel */
  const n=this.spits.length;if(this.spitAt==null&&this.covered&&(n==0&&this.tube>2.6||n==1&&this.x>this.w.run-30&&this.t-this.spits[0]>2.5)){this.spitAt=this.t;this.spits.push(this.t);this.events.push('spit')}
  this.white=chase(this.white,this.spitAt!=null?this.gust*.8:0,9,dt);
  const skill=1.25-.12*this.sk[2],blow=(this.gust||0)*3.2+(this.covered?.55+.45*smooth(S.fall*.8,S.fall+S.hold*.6,psi):.25)+Math.abs(this.om)*.16+smooth(0,-1.5,this.a)*.3+(this.brake||0)*.2,push=wobble(this.t*1.5,this.bn)*blow*L.shaky*skill*(tuck?.62:1);
  this.b+=(push*1.7+this.b*.9*L.shaky-this.b*L.right*1.2+clamp(I.lean,-1,1)*2.6)*dt;this.b=clamp(this.b,-1.2,1.2);this.tip=chase(this.tip,clamp(-this.om*.32+this.b*.55,-.9,.9),8,dt);
  if(Math.abs(this.b)>=1)return this.over(this.gust>.3?'spit':'spill');
  if(this.a>top-.2){if(psi<-2.6&&this.quality<.5&&this.v<9)return this.over('missed');if(psi<-1.15&&this.v>6)return this.over('kick');return this.over('falls')}
  /* the lip coming down on your head, or on all of you */
  const zr=q[0],y=this.up||[0,1,0],hd=add(this.w.point(this.x,this.w.rowAt(psi*this.w.H,h,this.a),this.t),y,mix(1.45,.85,this.low));if(psi>.2&&psi<S.fall+S.hold){const wet=this.w.inside(hd,this.t).wet;this.dip=wet?this.dip+dt:Math.max(0,this.dip-dt*2);if(this.dip>.05)this.say('duck');if(this.dip>.16+.2*L.assist)return this.over(zr>S.throwTo*.5?'crush':'lip')}
  if(psi>S.fall*.86&&zr>S.throwTo*.84)return this.over('crush');
  if(psi>S.fall+S.hold*.52+L.room*.6)return this.over(this.a<h*.12?'crush':'foam');
  if(psi>S.fall+S.hold*.15)this.say('deep');
  if(this.a<.5&&this.wasA>=.5&&this.th<-L.nose&&this.v>10)return this.over('nose');this.wasA=this.a;
  this.bog=this.v<3.4?this.bog+dt:0;if(this.bog>.55&&psi>-2.4)return this.over(this.a<h*.2?'crush':'falls');
  if(this.x>this.w.run+6&&psi<.1||psi<-7&&this.t>this.drop+4)return this.over('out')}
 over(k){this.end=k;this.endT=this.t}
 get wiped(){return !!this.end&&!['out','kick','missed'].includes(this.end)}
 /* a surfing score out of ten */
 score(){const H=this.w.H,big=smooth(3.8,8.8,H),tube=this.tube,L=this.L;if(this.end=='missed')return 0;let s=.6+1.5*big+.7*this.quality+Math.min(4.6,tube*.72)*(.72+.4*big)+Math.min(1,Math.max(0,this.deep-1.2)*.6);if(this.end=='out')s+=.8+.6*smooth(.5,3,tube);if(this.wiped)s*=.42;return Math.round(clamp(s*L.pts,.1,10)*100)/100}}
/* steers by itself. It rides behind the menu, shows new players how it is done, and tests that every wave can be made */
export function pilot(r,o={}){const L=r.L,psi=r.psi,S=r.w.S,H=r.w.H,I={...NO_INPUT};if(r.phase=='tow'){I.go=psi>(o.go??(L.early+L.late)/2);return I}
 const mid=o.deep??S.fall*.62,gap=psi-mid;let at;if(!r.turned&&psi<.4)at=-.4;else at=H*clamp(.48+gap*.20,.30,.80);
 const want=clamp(Math.atan2((at-r.a)*1.05,4.2)-.05,-1.02,.72);I.x=-clamp((want-r.th)*3.2-r.om*.25,-1,1);I.stall=gap<-1.1&&psi>-3&&r.v>8.5&&!!r.turned;I.tuck=r.covered||psi>-.3;I.lean=clamp(-r.b*3.2,-1,1);return I}
