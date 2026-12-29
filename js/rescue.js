/* Finding the surfer. The player watches from the shore and marks where they see, or guess, the surfer is. The jet-ski goes to the mark and pulls them onto the sled if they are close and up. */
import {clamp,mix,smooth,chase,add,sub,scale,unit,rng} from './math.js';
import {Wave} from './wave.js';
/* see: how close the driver has to be to spot someone for themselves. grab: how close to reach them */
export const SKI={speed:17,foam:.8,turn:3.2,grab:4.5,see:18};
/* the least water there can be between the surfer and the dry reef when they go down, in metres */
export const LAGOON=50;
export class Rescue{
 /* w is the wave that did the damage, t the time now, at the place the surfer was last seen */
 constructor(w,t,at,surfer,level,seed=1){this.w=w;this.t=this.t0=t;this.L=level;this.R=rng('rescue'+seed);this.p=[clamp(at[0],-30,w.run+20),0,at[2]];this.start=this.p.slice();this.v=[0,0];this.air=1;this.secs=level.air*(1+.13*(surfer.sk[3]-3));this.up=false;this.timer=1.6+this.R()*1.2;this.end=null;this.mark=null;this.marks=0;this.hitMarks=0;this.events=[];this.peeks=0;
  this.reef=Math.min(w.spot.reefAt+16,Math.max(w.spot.reefAt,this.p[2]+LAGOON));this.pull=0;this.seen=null;this.sank=-9;this.ski={p:[w.run+46,0,this.p[2]+4],h:-Math.PI/2,v:0,st:'wait',why:''};this.board=[this.p[0]+4,0,this.p[2]+3];this.next=t+4;this.hitAt=null;this.set=0;this.mess=1;this.lost=0;this.grab=0;this.chop=0;this.heli=[this.p[0],this.p[2]]}
 say(k){this.events.push(k)}
 rnd(a,b){return a+this.R()*(b-a)}
 /* the next wave of the set. It starts a long way out, where it can be seen coming, and is timed to have broken by the time it gets to the surfer */
 wave(){const o=this.w,H=mix(o.spot.size[0],o.spot.size[1],this.rnd(.05,.5)),w=new Wave(o.spot,H,this.R()*9),lead=(this.p[0]+34)/o.spot.peel,ta=this.t+this.L.set;this.hitAt=ta-1;w.fade=0;this.born=this.t;w.off=ta-lead;w.z0=this.p[2]-o.spot.c*lead;this.set++;return w}
 step(dt){if(this.end)return;this.t+=dt;const L=this.L,W=this.w,c=W.spot.c;
  /* the last wave fades out in the lagoon, then the next one starts to show out the back */
  const behind=W.crest(this.wtime())-this.p[2];if(behind>34)this.fadeT=(this.fadeT||0)+dt;W.fade=clamp(1-(this.fadeT||0)/3.2)*(this.born==null?1:smooth(0,5,this.t-this.born));
  if(behind>34&&W.fade<=0&&this.t>this.next){this.w=this.wave();this.fadeT=0;this.warned=false}if(this.hitAt!=null&&!this.warned&&this.hitAt-this.t<8){this.warned=true;this.say('set')}
  const f=this.front(this.p[0]),dz=f==null?99:f-this.p[2],inWhite=dz>-1&&dz<15,boil=dz>=15&&dz<34;this.under=inWhite;
  if(inWhite&&!this.hit){this.hit=true;this.up=false;this.timer=this.rnd(3,4.6);this.mess=1;this.mark=null;this.say('hit')}if(!inWhite&&dz>40||f==null)this.hit=false;
  this.mess=chase(this.mess,.66,.16,dt);
  /* drift: in towards the reef, and out to the channel with the water draining off it. The whitewater drags them along with it */
  const vx=.55+1.0*smooth(.4,1,this.mess)*Math.sin(this.t*.37+this.start[0])+(this.up?0:this.pull),vz=inWhite?c*.3*W.fade:boil?.6:.35;this.v[0]=chase(this.v[0],vx,1.2,dt);this.v[1]=chase(this.v[1],vz,2.2,dt);this.p[0]+=this.v[0]*dt;this.p[2]+=this.v[1]*dt;
  this.board[0]+=(this.v[0]*1.4+.5*Math.sin(this.t*.9))*dt;this.board[2]=Math.min(this.reef+3,this.board[2]+this.v[1]*1.12*dt);
  if(this.grab){this.grab+=dt;if(this.grab>1.5)this.done('saved');this.skiMove(dt);return}
  this.timer-=dt;if(this.timer<=0){if(this.up){this.up=false;this.timer=this.rnd(...L.down)*(1+.25*(1-this.air));/* each time they go under, the water carries them off a different way */this.pull=this.rnd(-1,1)*L.roam;this.say('down')}else if(!inWhite){this.up=true;this.peeks++;this.timer=this.rnd(...L.up)*mix(.7,1,this.air);this.say('up')}else this.timer=.4}
  /* they can breathe when they are up, though never enough */
  if(this.up){this.seen=[this.p[0],this.p[2],this.t];this.sank=this.t}
  this.air=clamp(this.air+(this.up?.05*smooth(80,30,this.t-this.t0):-1/this.secs)*dt);if(this.air<=0)return this.done('drowned');
  if(this.p[2]>this.reef)return this.done('reef');this.skiMove(dt)}
 /* each wave keeps its own clock, set so that it breaks at the right moment */
 wtime(){return this.t-(this.w.off||0)}
 /* the front of the whitewater, if one is running in where x is. Null if not */
 front(x){const w=this.w,t=this.wtime(),phi=w.phi(x,t);if(w.fade<.12||phi<w.S.fall*w.H*.7)return null;return w.crest(t)+w.bend(phi)+w.size(x)*1.1}
 done(k){this.end=k;this.say(k)}
 /* the player marks a place on the water */
 place(x,z){if(this.end||this.grab)return;const far=Math.hypot(x-this.p[0],z-this.p[2]);if(far>90){x=this.p[0]+(x-this.p[0])*90/far;z=this.p[2]+(z-this.p[2])*90/far}this.marks++;this.mark=[x,z];/* from the shore it is far easier to judge left and right than how far out, so distance out counts for less */const near=Math.hypot(x-this.p[0],(z-this.p[2])*.5);if(near<this.L.aim){this.hitMarks++;if(this.up)this.say('good')}else this.say('mark');this.near=near}
 skiMove(dt){const s=this.ski,p=s.p,run=this.w.run,f=this.front(p[0]),t=this.wtime(),crest=this.w.crest(t),coming=p[0]<run+36&&this.w.fade>.5&&this.w.phi(p[0],t)>-26&&crest<p[2]+8&&crest>p[2]-52;/* once they have been close enough to see the surfer, they stay with them for a moment after they go under */const fresh=this.t-this.sank<1.6;let to=null,fast=1;const d=Math.hypot(this.p[0]-p[0],this.p[2]-p[2]);
  if(this.grab){to=[this.p[0],this.p[2]];fast=.3}
  else if(coming||s.st=='flee'&&this.t-s.at<3){/* whitewater coming: run for the channel, or straight in ahead of it if that is too far */if(s.st!='flee'){this.say('flee');s.at=this.t}s.st='flee';to=[run+58,Math.min(p[2]+14,this.p[2]+16)];fast=1.35}
  else if(this.marks&&fresh&&d<SKI.see){s.st='see';to=[this.p[0],this.p[2]];if(d<SKI.grab){this.grab=.001;s.st='grab';this.say('grab')}}
  else if(this.mark){s.st='go';to=this.mark;if(Math.hypot(to[0]-p[0],to[1]-p[2])<2.4){this.mark=null;s.st='look';this.lookT=this.t}}
  else if(s.st=='look'||s.st=='see'){s.st='look';/* circles, looking */const a=this.t*1.1;to=[p[0]+Math.cos(a)*6,p[2]+Math.sin(a)*6];fast=.35;if(this.t-(this.lookT||this.t)>9)s.st='wait'}
  else{s.st='wait';/* off to the channel side, from where they lost sight of the board. They don't know any better than you do */to=[this.board[0]+22,this.board[2]-3];fast=.4}
  const dx=to[0]-p[0],dz=to[1]-p[2],D=Math.hypot(dx,dz),want=Math.atan2(dx,dz);let e=want-s.h;while(e>Math.PI)e-=2*Math.PI;while(e<-Math.PI)e+=2*Math.PI;s.turn=clamp(e*3,-1,1)*SKI.turn;s.h+=s.turn*dt*(s.v>1?1:.5);const slow=mix(1,SKI.foam,this.mess*smooth(run+14,run-14,p[0]));s.v=chase(s.v,Math.min(SKI.speed*fast*slow,D*1.7)*(Math.abs(e)>1.2?.45:1),2,dt);p[0]+=Math.sin(s.h)*s.v*dt;p[2]=Math.min(this.reef+1,p[2]+Math.cos(s.h)*s.v*dt)}}
/* finds the surfer by itself, for tests */
export function finder(r){if(r.up&&!r.mark&&r.t-(r.lastPick||0)>.9){r.lastPick=r.t;r.place(r.p[0]+r.v[0],r.p[2]+r.v[1])}}
