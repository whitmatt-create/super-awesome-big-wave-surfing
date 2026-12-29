/* Riding the wave, from the tow rope to the channel. The surfer is a point on the wall: x along the wave, a metres up from the trough, th the way the board
   points (0 along the wave, positive up the wall) and v its speed. Everything else follows from the shape of the wave.
   What the player asks for: climb, from -1 (drop down the wall) to 1 (up it), pace, from -1 (stall) to 1 (crouch and go faster), lean, from -1 (back on the tail) to 1 (forward on the nose),
   and go to let go of the rope. Time here is the wave's own. The game runs it faster than the clock by the spot's speed. */
import {G,clamp,mix,smooth,chase,add,sub,scale,unit,cross,dot,len,wobble,rng} from './math.js';
import {ROW} from './wave.js';
export const TUNE={
 drive:4.7,drag:.0205,flat:2.8,carve:.03,stall:7,pump:2.4,/* what speeds you up and slows you down */
 turn:2.0,lift:5.6,liftV:11.5,                          /* how fast the board turns, and how hard the wave draws you up when you are slow */
 tow:7,rope:9.5,lean:1.15};                                         /* speed behind the ski, the length of the rope, and how hard you can lean */
export const NO_INPUT={climb:0,pace:0,lean:0,go:false};
/* the board's own axes at a place on the wall. The surfer stands somewhere between upright and square to the water */
export function boardAt(w,x,a,th,t){const F=w.face(x,a,t),z=unit(add(scale(F.along,Math.cos(th)),F.up,Math.sin(th))),u=unit(add(scale(F.n,.62),[0,1,0],.55)),y=unit(add(u,z,-dot(u,z)));return {o:add(F.p,F.n,.05),x:cross(y,z),y,z,F}}
export class Ride{
 constructor(wave,surfer,level,seed=1){this.w=wave;this.s=surfer;this.L=level;this.sk=surfer.sk;this.t=-7.2;/* the tow is about the same length whatever the size of the wave */while(this.t<3&&wave.phi(14+this.t*TUNE.tow,this.t)/wave.H<-1.9-20/wave.H)this.t+=.05;this.x=14+this.t*TUNE.tow;this.st=0;this.brake=0;this.pump=0;this.held=0;this.phase='tow';this.v=TUNE.tow;this.th=0;this.om=0;this.low=.45;this.tip=0;this.b=0;this.ln=0;this.daring=0;this.off=0;this.bn=seed*1.7;this.seed=seed;this.tube=0;this.deep=0;this.best=0;this.top=0;this.dip=0;this.bog=0;this.white=0;this.covered=false;this.spits=[];this.spitAt=null;this.quality=0;this.drop=0;this.log=[];this.end=null;this.said={};this.events=[];this.acc=0;const f=this.f0();this.a=wave.top(f.phi,f.h)*.80;this.swing=0;this.place()}
 f0(){const phi=this.w.phi(this.x,this.t);return {phi,h:this.w.size(this.x)}}
 get psi(){return this.w.phi(this.x,this.t)/this.w.H}
 say(k,once=true){if(once&&this.said[k])return;this.said[k]=1;this.events.push(k)}
 /* the board and the surfer's eye, in the world */
 place(){const B=this.board=boardAt(this.w,this.x,this.a,this.th,this.t);this.F=B.F;this.up=B.y}
 slope(a){const p=this.f0(),e=.22,q=[0,0,0,0],A=this.w.read(p.phi,this.w.rowAt(p.phi,p.h,a+e),q)[1],B=this.w.read(p.phi,this.w.rowAt(p.phi,p.h,a-e),q)[1];return clamp((A-B)*p.h/(2*e),-1,1)}
 step(dt,I){this.acc+=dt;const h=1/120;while(this.acc>=h&&!this.end){this.acc-=h;this.sub(h,I)}this.place();this.log.push({t:this.t,x:this.x,a:this.a,th:this.th,low:this.low,tip:this.tip,v:this.v,tow:this.phase=='tow',tube:this.covered,b:this.b,om:this.om,o:this.board.o})}
 sub(dt,I){this.t+=dt;const {phi,h}=this.f0(),psi=phi/this.w.H,L=this.L,top=this.w.top(phi,h);this.topA=top;
  if(this.phase=='tow'){this.x+=TUNE.tow*dt;this.swing=chase(this.swing,clamp(I.climb),3,dt);this.a=chase(this.a,top*(.80+.13*this.swing),5,dt);this.th=chase(this.th,this.swing*.25,4,dt);this.low=chase(this.low,.4,4,dt);this.tip=chase(this.tip,-this.swing*.5,5,dt);
   if(psi>L.late)this.say('release');if(I.go||psi>.12)this.release(psi,!I.go);return}
  this.ln=chase(this.ln,clamp(I.lean||0,-1,1),16,dt);
  /* the first turn back up the wall is always the player's to make */if(this.turned&&I.climb>.3)this.climbed=true;
  /* a key is all or nothing, so it is eased in the way a thumb on a stick would be */
  this.st=chase(this.st,clamp(I.climb,-1,1),12,dt);
  /* stalling: weight on the tail and a hand in the wall. It slows you so the barrel catches up, and lets the wave lift you. It can be half on */
  const on=this.turned?1:0,brake=this.brake=chase(this.brake,clamp(-I.pace)*on,9,dt),pump=this.pump=chase(this.pump,clamp(I.pace)*on,7,dt),steer=this.st,
   /* the help lets go of somebody who keeps the stick pushed one way, or holding one key would ride the whole wave */aid=this.wilful(I.climb,dt)*L.assist*(this.climbed?1:0),sn=this.slope(this.a),steep=smooth(-.05,.72,sn),flat=smooth(.4,-1.5,this.a),lift=smooth(.15,.9,sn)*Math.max(0,1.28-this.v/TUNE.liftV)*TUNE.lift+flat*2.2,/* under the lip the wave drinks the water off the flat, which carries you back up the wall */suck=smooth(h*.2,-h*.12,this.a)*smooth(-.4,.6,psi)*(2.4+3.4*aid)-(this.turned&&psi>-2?smooth(top*.55,top*.92,this.a)*aid*7:0);
  /* and until they make it, they stay down on the flat */const rise=this.turned&&!this.climbed?.15:1;
  this.low=chase(this.low,this.covered||pump>.4?.92:.28+.3*Math.min(1,Math.abs(this.om)/2),7,dt);
  /* the stick says which way to point, up the wall or down it. Left alone, the board settles into the line that holds its height, or keeps dropping until the first turn */
  const trim=this.turned?Math.asin(clamp(-lift/Math.max(this.v,3),-.6,0)):-.72;/* the first turn can be steep. Once the lip is over, small moves are all it takes */const near=smooth(-1.6,.2,psi);let to=mix(trim,steer>0?mix(.95,L.swing,near):mix(-1.12,-1.38*L.swing,near),Math.abs(steer));
  /* on easier levels it won't dig in at the bottom or run off the top by accident */
  if(aid&&this.turned){to=Math.max(to,mix(-1.2,.12,smooth(h*.30,h*.04,this.a)*smooth(-3,-1.2,psi)*aid));to=Math.min(to,mix(1,-.25,smooth(top*.5,top*.86,this.a)*aid))}
  const rate=(TUNE.turn+.22*(this.sk[1]-3))*(1+.35*brake)*(.55+.45*Math.min(1,this.v/9)),want=clamp((to-this.th)*4.2,-rate*1.25,rate*1.25);
  this.om=chase(this.om,want,11,dt);this.th=clamp(this.th+this.om*dt,-1.45,1.35);
  /* the pocket has the most push, so falling behind on the wall feeds you a little speed. More of it on easier levels */
  const feed=(1.1+2.6*L.assist)*smooth(this.w.S.fall*.35,this.w.S.fall+this.w.S.hold*.35,psi)*smooth(.3,h*.22,this.a)*(1-brake);
  const drv=TUNE.drive+.32*(this.sk[0]-3),drag=TUNE.drag*(1-.18*pump);let dv=-G*.92*sn*Math.sin(this.th)+drv*steep*Math.max(0,Math.cos(this.th))-drag*this.v*this.v-Math.abs(this.om)*this.v*TUNE.carve+feed-flat*TUNE.flat*(1-.45*L.assist)-brake*TUNE.stall*smooth(L.slowest,L.slowest+3,this.v)+pump*TUNE.pump*smooth(13.5,9,this.v)*smooth(0,h*.22,this.a);
  /* the blast of the spit pushes you along */
  if(this.spitAt!=null){const u=(this.t-this.spitAt)/.95;if(u<1){dv+=6.5*Math.sin(u*Math.PI)*(this.covered||u>.2?1:.3);this.gust=Math.sin(Math.min(1,u)*Math.PI)}else{this.spitAt=null;this.gust=0}}
  this.v=Math.max(1.2,this.v+dv*dt);this.x+=(this.v*Math.cos(this.th)+(this.covered?(1-brake)*aid*2.6*clamp(psi-this.w.S.fall*.6,0,1.4):0))*dt;this.a=Math.max(-7,this.a+(this.v*Math.sin(this.th)+(lift+suck)*rise)*dt);
  if(this.a<1&&!this.turned){this.turned=this.t;this.b+=(Math.sin(this.bn*7)>0?1:-1)*(.10+.38*this.daring)*L.shock;this.say('bottom')}
  this.gone(dt,psi,h,top,pump)}
 wilful(c,dt){const way=c<-.5?-1:c>.5?1:0;this.held=way&&way==this.way?this.held+dt:0;this.way=way;return 1-smooth(.9,1.7,this.held)}
 release(psi,forced){this.phase='ride';this.drop=this.t;const L=this.L,off=psi<L.early?L.early-psi:0;/* the later you leave it, the steeper the drop, the more it counts and the harder the landing */this.daring=forced?0:smooth(L.early,-.25,psi);this.quality=Math.exp(-((off/L.soft)**2));this.relPsi=psi;this.v=6.4+4.4*this.quality;this.th=-.62;this.a-=.3;if(forced){this.v=3.6;this.th=.12;this.a=this.topA*.9;this.quality=0}this.events.push(forced?'dragged':this.quality<.85?'early':this.daring>.88?'under':this.daring>.45?'steep':'drop')}
 /* balance, the barrel, and all the ways it can end. b is how far over they are: 1 is off the front, -1 off the back. Left alone it always gets worse, so the player leans the other way.
    In the right place on the wave the board runs smoothly. High, low, too deep or in the spit, it bucks. Crouching (pace 1) steadies it */
 gone(dt,psi,h,top,pump){const L=this.L,S=this.w.S,q=this.w.read(psi*this.w.H,this.w.rowAt(psi*this.w.H,h,this.a)),tipP=this.w.read(psi*this.w.H,ROW.tip+3),was=this.covered;
  this.covered=psi>.3&&tipP[0]>q[0]+.04&&psi<S.fall+S.hold*1.2;if(this.covered){this.tube+=dt;this.deep=Math.max(this.deep,psi);if(!was){this.say('in');this.inAt=this.t}}else if(was&&this.tube>.6&&psi<1)this.events.push('peek');
  /* a spit comes when the barrel has held for a while, and again as it runs out into the channel */
  const n=this.spits.length;if(this.spitAt==null&&this.covered&&(n==0&&this.tube>2.6||n==1&&this.x>this.w.run-30&&this.t-this.spits[0]>2.5)){this.spitAt=this.t;this.spits.push(this.t);this.events.push('spit')}
  this.white=chase(this.white,this.spitAt!=null?this.gust*.8:0,9,dt);
  const skill=1.25-.12*this.sk[2],off=this.off=clamp(smooth(.22,.05,this.a/h)+smooth(.72,.95,this.a/top)+smooth(S.fall*.85,S.fall+S.hold*.5,psi)),blow=(this.gust||0)*1.7+.75+.8*off+Math.abs(this.om)*.10+(this.brake||0)*.25,push=wobble(this.t*.95,this.bn)*blow*L.shaky*skill*(1-.4*pump);
  this.b+=(push+this.b*(L.tippy+.5*off*L.shaky)+this.ln*TUNE.lean)*dt*(this.turned?1:.35);this.b=clamp(this.b,-1.2,1.2);this.tip=chase(this.tip,clamp(-this.om*.32+this.b*.55,-.9,.9),8,dt);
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
 score(){const H=this.w.H,big=smooth(3.8,8.8,H),tube=this.tube,L=this.L;if(this.end=='missed')return 0;let s=.6+1.5*big+.3*this.quality+1.7*this.daring*(this.wiped&&this.tube<.4?.3:1)+Math.min(4.6,tube*.72)*(.72+.4*big)+Math.min(1,Math.max(0,this.deep-1.2)*.6);if(this.end=='out')s+=.8+.6*smooth(.5,3,tube);if(this.wiped)s*=.42;return Math.round(clamp(s*L.pts,.1,10)*100)/100}}
/* steers by itself. It rides behind the menu, shows new players how it is done, and tests that every wave can be made */
export function pilot(r,o={}){const L=r.L,psi=r.psi,S=r.w.S,H=r.w.H,I={...NO_INPUT};if(r.phase=='tow'){I.go=psi>(o.go??L.late);return I}
 if(!r.turned&&psi<.4){I.climb=-.6;return I}
 const gap=psi-(o.deep??S.fall*.62),at=H*clamp(.46+gap*.16,.30,.72);I.climb=clamp((at-r.a)*.8/Math.max(1,H*.22)+.18-r.th*.35,-1,1);I.lean=clamp(-r.b*3.5,-1,1);I.pace=gap<-1.1&&psi>-3&&r.v>8?-1:r.gust>.1||gap>.5?1:0;return I}
