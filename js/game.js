/* What is happening and how it looks: the ride, the fall, the rescue and the replays. All of it is seen from one place on the shore. Menus and buttons are in main.js. */
import {TAU,clamp,mix,smooth,chase,add,sub,scale,unit,cross,dot,len,dist,mix3,frame,wobble,rng} from './math.js';
import {Wave,ROW} from './wave.js';import {Ride,pilot,boardAt,TUNE} from './ride.js';import {tumble,pose} from './ragdoll.js';import {Rescue} from './rescue.js';
import {Spray,DROP,MIST,PLUME,waveSpray,spit} from './spray.js';import {Mesh,stance,seated} from './shapes.js';import {SURFERS,DRIVER} from './surfers.js';import {snd} from './audio.js';import {buzz} from './input.js';
const R=Math.random,rr=(a,b)=>a+(b-a)*Math.random();
export const FALLS={falls:['Over the falls','Sucked up the face and thrown with the lip'],lip:['Clipped by the lip','It landed right on top of you'],crush:['Crushed','A wall of white water, straight on the head'],foam:['Eaten by the foam ball','Too deep, and it caught you'],spit:['Spat out','The spit blew you off your board'],spill:['Lost your balance','One wobble too many'],nose:['Nose dive','Too steep, and the nose dug in']};
/* how much larger than life the surfer is, and the colour of their shadow through a wave */
const BIG=1.35,SHADOW=[.03,.17,.21];
export class Game{
 constructor(rend){this.r=rend;this.spray=new Spray(rend.q.part);this.dyn=new Mesh(46000);this.state='idle';this.shake=0;this.calm=false;this.T=0;this.mix={};this.on=()=>{};
  const make=(k,f)=>{const m=new Mesh(k);f(m);return rend.solid(m)};this.skiB=make(9000,m=>m.ski());this.boats=['#1d7ea6','#ff6b4a','#ffd84d'].map((c,b)=>make(60000,m=>{m.boat(c);m.hi=false;const g=rng('boat'+b);for(let i=0;i<4;i++){const s=SURFERS[(b*2+i)%6],F={o:[(i%2?.5:-.5)+g()*.1,.72,1.9-i*1.05],x:[Math.cos(.4*(i-1.5)),0,.4*(i-1.5)],y:[0,1,0],z:[0,0,1]};F.x=unit(F.x);F.z=cross(F.x,F.y);m.surfer(stance(F,{goofy:i%2>0,low:.05,arms:i%3==2?'ride':'cheer',t:i}),{...s.look,vest:i%2?s.look.vest:null},{mood:1})}}));this.rocks=[0,1,2,3].map(i=>make(400,m=>m.rock(1,i*1.7)))}
 quality(k){this.r.setQuality(k);this.spray.max=this.r.q.part;this.spray.clear()}
 newWave(spot,k){return new Wave(spot,mix(spot.size[0],spot.size[1],k),R()*6)}
 start(spot,surfer,level,k,demo=false){this.spot=spot;this.surfer=surfer;this.level=level;this.wave=this.newWave(spot,k);this.ride=new Ride(this.wave,surfer,level,1+(R()*1e4|0));this.state=demo?'demo':'surf';this.demoCam=R()*3|0;this.spray.clear();this.lens=null;this.begun=this.T;this.pan=0;this.ski={x:this.ride.x+TUNE.rope,gone:0};this.t=this.ride.t;this.placeBoats();this.warm(this.ride.t);this.fell=null;this.after=0}
 /* runs the spray for a moment, so the picture doesn't start empty */
 warm(t,x,secs=1.6){const s=1/20;for(let u=t-secs;u<t;u+=s){this.spray.step(s);waveSpray(this.spray,this.wave,u,s,x??this.wave.peel(u))}}
 placeBoats(){const w=this.wave,z=w.crest(7);this.fleet=[[w.run+66,z+6,2.6],[w.run+82,z+30,2.2],[w.run+74,z-22,2.9]]}
 update(dt,I){if(this.state=='idle')return;this.T+=dt;this.shake=Math.max(0,this.shake-dt*1.7);this[this.state](dt,I);if(this.state!='demo'&&this.state!='replay'&&this.state!='idle')this.track(dt)}
 /* ---------- riding ---------- */
 advance(dt,I){const r=this.ride;r.step(dt,I);this.t=r.t;const w=this.wave;this.moveSki(dt);this.spray.step(dt);waveSpray(this.spray,w,r.t,dt,r.x);if(r.spitAt!=null)spit(this.spray,w,r.t,dt,clamp((r.t-r.spitAt)/.95));const br=r.brake||0;this.wake(r.board,r.v,r.om,dt,r.phase=='tow');if(br>.1)this.plough(r,br,dt);for(const e of r.events)this.on(e,r);r.events.length=0;return r}
 rideMix(r){const psi=r.psi,near=smooth(-7,1.2,psi);this.mix={roar:.25+.6*near,wash:.12+.5*smooth(-2,3,psi),tube:r.covered?.8:0,deep:clamp(psi/4),drip:r.covered?.8:.15*near,wind:clamp((r.v-5)/11),eng:r.phase=='tow'?1:clamp(1-this.ski.gone/2.2),rev:r.phase=='tow'?.62+.05*Math.sin(this.T*9):.95}}
 demo(dt){const r=this.advance(dt,pilot(this.ride,{go:-2}));if(r.end){this.after+=dt;if(this.after>.1)this.start(this.spot,SURFERS[R()*6|0],this.level,R(),true)}}
 surf(dt,I){const r=this.advance(dt,I);this.rideMix(r);if(r.gust>.3)this.shake=Math.max(this.shake,.5);
  if(r.end){this.after=0;if(r.wiped){this.fell=tumble(r);this.take=this.film(.75);this.hit=0;this.made=false;this.shake=.8;buzz(500,1);snd('boom');this.state='fall'}else this.state='ending';this.on('end',r)}}
 /* the fall, all of it, as it happens: slowed a little so that none of it is missed */
 fall(dt){this.play(dt);if(this.t>=this.take.b)this.on('fallen',this.ride)}
 /* made it: on into the channel */
 ending(dt){this.after+=dt;const r=this.ride;this.t=r.endT+this.after;this.moveSki(dt);this.spray.step(dt);waveSpray(this.spray,this.wave,this.t,dt,r.x);this.mix={...this.mix,tube:0,roar:.3,wind:.25}}
 moveSki(dt){const r=this.ride,k=this.ski,w=this.wave;if(r.phase=='tow'){k.x=r.x+TUNE.rope;const phi=w.phi(k.x,r.t);k.F=boardAt(w,k.x,w.top(phi,w.size(k.x))*.93,.02,r.t);k.p=k.F.o.slice();k.off=k.p[2]-w.crest(r.t)}
  else if(k.p){k.gone+=dt;k.x+=mix(8,15,smooth(0,1.2,k.gone))*dt;k.off-=mix(1,7,smooth(0,1,k.gone))*dt;const z=w.crest(r.t)+k.off;k.F=this.float(k.x,z,r.t,[1,0,-.35],.05);if(k.gone<3)this.roost(k.F,13,dt)}}
 /* something lying on the water: its axes from the slope under it. f is the way it points */
 float(x,z,t,f,sink=0,w=this.wave){const e=.9,h=w.surface(x,z,t),y=unit([w.surface(x-e,z,t)-w.surface(x+e,z,t),2*e,w.surface(x,z-e,t)-w.surface(x,z+e,t)]),Z=unit(add(f,y,-dot(f,y)));return {o:[x,h-sink,z],x:cross(y,Z),y,z:Z}}
 wake(F,v,om,dt,tow){const k=this.spray.k,n=q=>{const c=q*dt*k;return Math.floor(c)+(R()<c%1?1:0)},s=Math.sign(om)||1,hard=Math.min(2,Math.abs(om));for(let i=n(26+v*5+hard*110);i>0;i--){const p=add(add(F.o,F.z,-.75+R()*.7),F.x,-s*.2);this.spray.add(DROP,p,add(add(scale(F.z,v*.25),F.x,-s*rr(.5,2.5+hard*3.5)),F.y,rr(.8,2+hard*2.6)),rr(.015,.05),0,.9,rr(.3,.8))}for(let i=n(10+hard*34);i>0;i--)this.spray.add(MIST,add(F.o,F.z,-.9),add(add(scale(F.z,v*.2),F.x,-s*rr(.3,2+hard*2)),F.y,rr(.4,1.5+hard)),rr(.12,.3),rr(.5,1.2),.4,rr(.4,.9))}
 /* stalling throws water off the tail and off the hand in the wall */
 plough(r,k,dt){const F=r.board,c=k*(90+r.v*8)*dt*this.spray.k;for(let i=Math.floor(c)+(R()<c%1?1:0);i>0;i--){const h=R()<.4,p=add(add(F.o,F.z,h?.5:-.85),F.x,h?.55:rr(-.2,.2));this.spray.add(R()<.75?DROP:MIST,p,add(add(scale(F.z,r.v*.3),F.y,rr(1.5,4)),F.x,rr(-1.6,1)),R()<.75?rr(.02,.06):rr(.15,.3),.3,.85,rr(.3,.8))}}
 roost(F,v,dt){const c=v*7*dt*this.spray.k;for(let i=Math.floor(c)+(R()<c%1?1:0);i>0;i--){const p=add(F.o,F.z,-1.7),d=R()<.7;this.spray.add(d?DROP:MIST,p,add(add(scale(F.z,-rr(1,5)),F.y,rr(2,5.5)),F.x,rr(-1.2,1.2)),d?rr(.03,.07):rr(.2,.5),d?0:1.3,d?.9:.45,rr(.5,1.1))}}
 /* ---------- the replay ---------- */
 /* the times at which a fall is slowed down. gentle is how much slower: 1 is not at all */
 film(gentle=.5){const T=this.ride.endT,d=this.fell,q=gentle*.8;return {a:T-2.6,b:d.tb+3.1,slow:[[T-.35,T+.9,gentle],[d.land-.45,d.tb+1.25,q]]}}
 /* the replay on the card: the last of the ride and the whole fall in one take, close up from a boat */
 startReplay(made=false){const r=this.ride,T=r.endT,d=this.fell,w=this.wave=r.w;w.fade=1;this.made=made;this.take=made?{a:r.drop-.6,b:T,slow:[[T-3.2,T-2.2,.55]]}:{...this.film(),a:Math.max(r.drop-.6,T-2.6)};
  const s=this.take,mid=this.bodyAt(s.a).mid;s.eye=[made?w.run+40:Math.max(d.at(d.land)[0],this.bodyAt(T).mid[0])+27,3.2,0];s.off=made?17:16;s.look=mid.slice();s.zoom=null;this.t=s.a;this.spray.clear();this.warm(s.a,mid[0]);this.hit=0;this.state='replay'}
 bodyAt(t){const r=this.ride,L=r.log;if(this.fell&&t>=this.fell.t0){const q=pose(this.fell,t);return {J:q.J,B:q.B,mid:q.J[0],loose:true}}const i=clamp(L.findIndex(e=>e.t>=t),1,L.length-1)||1,a=L[i-1],b=L[i],u=clamp((t-a.t)/(b.t-a.t||1)),m=k=>mix(a[k],b[k],u),B=boardAt(this.wave,m('x'),m('a'),m('th'),t);return {B,low:m('low'),tip:m('tip'),v:m('v'),om:m('om'),tow:a.tow,tube:a.tube,b:m('b'),mid:add(B.o,B.y,.8)}}
 replay(dt){this.play(dt);const s=this.take,B=this.bodyAt(this.t);s.look=mix3(s.look,B.mid,1-Math.exp(-7*dt));if(this.t>=s.b)this.on('replayed',this.ride)}
 /* runs a take on by a moment */
 play(dt){const s=this.take;let v=1;for(const [a,b,k] of s.slow)v=Math.min(v,mix(1,k,smooth(a-.15,a+.1,this.t)*smooth(b+.3,b,this.t)));const u=dt*v,was=this.t;this.t+=u;const w=this.wave,B=this.bodyAt(this.t);this.spray.step(u);waveSpray(this.spray,w,this.t,u,B.mid[0],1.25);for(const x of this.ride.spits)if(this.t>x&&this.t<x+.95)spit(this.spray,w,this.t,u,(this.t-x)/.95);if(!B.loose)this.wake(B.B,B.v,B.om,u);
  if(this.fell&&!this.made)for(;this.hit<this.fell.hits.length&&this.fell.hits[this.hit].t<=this.t;this.hit++){const h=this.fell.hits[this.hit];if(h.t<was-.1)continue;this.spray.burst(PLUME,h.p,[0,h.v*.35,2],h.v*.22,7,.18,1.3,.9,.9);this.spray.burst(DROP,h.p,[0,h.v*.5,1],h.v*.4,26,.035,0,.9,1.1);if(h.big){/* the whitewater goes up like a depth charge */this.spray.burst(PLUME,h.p,[0,9,4],5.5,60,.6,1.5,1.7,.95);this.spray.burst(DROP,h.p,[0,12,4],6,160,.05,0,.95,1.8);this.shake=1;snd('boom')}else if(h.v>8)snd('slap')}
  this.mix={roar:.75,wash:.55,wind:.1,eng:.08,rev:.1,under:v<1?.3:0}}
 /* ---------- the rescue ---------- */
 startRescue(){const t=this.fell.tb+3.2,q=pose(this.fell,t);this.t=t;this.q=new Rescue(this.wave,t,q.J[0],this.surfer,this.level,this.ride.seed);this.state='rescue';if(!this.lens){this.spray.clear();this.warm(t,q.J[0][0])}this.aim=[.5,.55];this.pan=0;/* the view is never centred on them, or there would be nothing to find */const sd=R()<.5?-1:1;this.off=[sd*rr(7,14),rr(-14,16)];this.rise=0;this.beat=0;
  const g=rng(this.ride.seed+'rocks'),w=this.wave;this.reefs=[];for(let x=-60;x<w.run+30;x+=2.6+g()*3)this.reefs.push({b:this.rocks[g()*4|0],x:x+g(),z:this.q.reef+4+g()*7,s:1+g()*g()*3.2,a:g()*TAU});this.sel=0;this.endT=0}
 rescue(dt,I){const q=this.q;q.step(dt);this.t=q.t;this.wave=q.w;for(const e of q.events)this.on(e,q);q.events.length=0;const wt=q.wtime(),w=q.w;
  /* pointing: the arrow keys or a stick push the sight about, a mouse or a finger puts it straight there. Near the sides the view turns to follow */
  if(I.kind!='point'){this.aim[0]=clamp(this.aim[0]+I.x*dt*.62,.04,.96);this.aim[1]=clamp(this.aim[1]+I.y*dt*.80,.12,.93)}else if(I.at)this.aim=I.at.slice();
  const ex=this.aim[0]-.5;this.pan=clamp(this.pan+(Math.abs(ex)>.36?Math.sign(ex)*(Math.abs(ex)-.36)*110*dt:0),-34,34)*(1-.05*dt);
  if(I.fire&&!q.end){const at=I.at||this.aim,s=this.sight(at),g=s?[q.p[0],0,q.p[2]]:this.ground(...at);if(g){q.place(g[0],g[2]);snd(s?'spot':'mark')}}
  this.rise=chase(this.rise,q.up||q.grab?1:0,q.up?5:3,dt);this.spray.step(dt);waveSpray(this.spray,w,wt,dt,q.p[0]);this.boil(dt);const F=this.skiF=this.float(q.ski.p[0],q.ski.p[2],wt,[Math.sin(q.ski.h),0,Math.cos(q.ski.h)],.05);if(q.ski.v>3)this.roost(F,q.ski.v,dt);
  this.beat-=dt;if(!q.end&&q.air<.42&&this.beat<0){this.beat=mix(.55,1.05,q.air/.42);snd('heart');buzz(60,.4)}
  this.mix={roar:.28+.4*q.mess,wash:.2+.4*q.mess,eng:.35+.35*clamp(q.ski.v/15),rev:clamp(q.ski.v/18)};if(q.end&&!this.endT)this.endT=this.T}
 /* the mess the wave leaves: patches that keep boiling up */
 boil(dt){const q=this.q,c=70*q.mess*dt*this.spray.k;for(let i=Math.floor(c)+(R()<c%1?1:0);i>0;i--){const a=R()*TAU,d=Math.sqrt(R()),x=q.p[0]+Math.cos(a)*d*34,z=q.p[2]+Math.sin(a)*d*22;if(x>this.wave.run+16)continue;const l=Math.sin(x*.3+this.t*.6)*Math.sin(z*.4-this.t*.5);if(l<.1)continue;const y=this.wave.surface(x,z,q.wtime());this.spray.add(PLUME,[x,y,z],[rr(-.8,.8),rr(.8,2.8)*q.mess,rr(0,1.6)],rr(.4,.9),rr(.8,1.8),.8,rr(.6,1.5))}
  if(R()<dt*7){const k=this.reefs[R()*this.reefs.length|0];this.spray.burst(PLUME,[k.x,.3,k.z-k.s*.7],[0,2.4,.6],1.3,4,.3,1,.7,.9)}}
 /* is this place on the screen on the surfer, while they are up? Their body stands clear of the water, so it is judged by eye and not by where the water is behind them */
 sight(at){const q=this.q;if(!q.up||!this.r.M)return false;const p=this.r.project([q.p[0],1.6,q.p[2]]),asp=this.r.w/this.r.h,lim=.055+.005*this.level.aim;return Math.hypot((p[0]-at[0])*asp,p[1]-at[1])<lim}
 ground(sx,sy){const d=this.r.ray(sx,sy),e=this.r.cam.eye;if(d[1]>-.02)return null;const k=-e[1]/d[1];return add(e,d,k)}
 /* ---------- drawing ---------- */
 draw(){if(this.state=='idle')return;const f=this['view_'+this.state]||this.view_surf;const v=f.call(this);const asp=this.r.w/this.r.h;/* a tall screen needs a wider view */if(asp<1.25)v.fov=Math.min(1.95,2*Math.atan(Math.tan(v.fov/2)*mix(1,1.25/asp,.72)));v.wave=this.wave;v.t=v.t??this.t;v.spray=this.spray;v.shade=v.shade||0;if(v.fade)v.white=v.fade;this.r.render(v)}
 jolt(a){if(this.calm)return [0,0,0];const t=this.T*17;return [wobble(t,1)*a,wobble(t,2)*a,wobble(t,3)*a]}
 fleetDraw(l,t,w=this.wave){for(let i=0;i<this.fleet.length;i++){const [x,z,a]=this.fleet[i],F=this.float(x,z,t,[Math.sin(a*2.3+.15*Math.sin(t*.4+i)),0,Math.cos(a*2.3+.15*Math.sin(t*.4+i))],.1,w);l.push({b:this.boats[i],m:frame(F.o,F.x,F.y,F.z),ol:1})}}
 skiDraw(l,F,k=1){l.push({b:this.skiB,m:frame(F.o,F.x,F.y,F.z,k),ol:1})}
 /* ---------- the view from the shore ---------- */
 /* One long lens on a tripod. It never moves from its place. It only turns to follow, and zooms so that about so many metres fit from top to bottom */
 shore(){const e=this.spot.shore,n=this.lens||this.track(9),j=this.jolt(this.shake*n.fov*.05+.0006),f=unit(add(unit(sub(n.at,e)),j));return {eye:e.slice(),fwd:f,fov:n.fov,near:2,close:6,swell:.8,reefZ:-6,focus:n.at[0]}}
 /* what the lens follows, how many metres it takes in, and how fast it turns */
 subject(){const r=this.ride,w=this.wave,H=w.H;
  if(this.state=='surf'){/* starts wide, with the swell coming in, then closes up on the surfer */const o=r.board.o,tow=r.phase=='tow',open=1-smooth(.6,3.2,this.T-this.begun);return [[o[0]+mix(tow?5:H*.35,24,open),mix(-H*.05,2,open),mix(w.crest(r.t),o[2],.6)],mix(tow?3*H+5:2.5*H+3.5,62,open),5]}
  if(this.state=='fall'){const o=this.bodyAt(this.t).mid;return [[o[0]+H*.2,Math.max(o[1]*.7+.8,H*.3),o[2]],2.9*H+4,5]}
  if(this.state=='ending'){const o=this.away();return [[o[0]-H*.3,H*.4,o[2]],2*H+4,2.5]}
  /* searching: zoomed out so there is room to look, and turning with the sight */
  const q=this.q,e=this.spot.shore,mid=[mix(q.start[0],q.board[0],.35)+this.off[0],0,mix(q.start[2],q.board[2],.5)+this.off[1]],to=unit([mid[0]-e[0],0,mid[2]-e[2]]);return [add(mid,[-to[2],0,to[0]],this.pan),37,1.8]}
 track(dt){const [at,tall,quick]=this.subject(),want=2*Math.atan(tall/2/dist(this.spot.shore,at)),n=this.lens||(this.lens={at,fov:want}),k=1-Math.exp(-quick*dt);n.at=mix3(n.at,at,k);n.fov=Math.exp(mix(Math.log(n.fov),Math.log(want),k*.7));return n}
 away(){const r=this.ride;return [r.x+this.after*8,0,r.board.o[2]+this.after*5.6]}
 /* the surfer is drawn a little larger than life, so they read from this far off */
 stand(B,m){m.grow(B.loose?B.mid:B.B.o,BIG,()=>this.bodyDraw(B,m))}
 rider(){const r=this.ride,B=r.board;return {B,low:r.low,tip:r.tip+(r.brake||0)*-.25,tow:r.phase=='tow',tube:r.covered,stall:r.brake>.3,b:r.b,mid:add(B.o,B.y,.8)}}
 view_surf(){const r=this.ride,m=this.dyn,l=[],B=this.rider();m.clear();m.hi=true;this.skis(l,m,B,BIG);this.stand(B,m);this.fleetDraw(l,r.t);
  return {...this.shore(),draw:l,dyn:m,ghost:SHADOW}}
 view_fall(){const m=this.dyn,l=[],B=this.bodyAt(this.t);m.clear();m.hi=true;this.stand(B,m);this.fleetDraw(l,this.t);return {...this.shore(),draw:l,dyn:m,ghost:SHADOW,keep:[...B.mid,.13]}}
 view_ending(){const r=this.ride,t=this.t,m=this.dyn,l=[],[x,,z]=this.away(),F=this.float(x,z,t,[1,0,.35]);m.clear();m.hi=true;m.grow(F.o,BIG,()=>{m.surfer(stance(F,{goofy:r.s.goofy,low:.1,arms:'cheer',t:this.T}),this.surfer.look,{mood:1});m.board(F,this.surfer.board)});this.fleetDraw(l,t);return {...this.shore(),draw:l,dyn:m}}
 /* a surfer seen from outside, standing or falling */
 bodyDraw(B,m){if(B.loose){m.surfer(B.J,this.surfer.look,{mood:4});m.board(B.B,this.surfer.board)}else{m.surfer(stance(B.B,{goofy:this.surfer.goofy,low:B.low,tip:B.tip,arms:B.tow?'tow':Math.abs(B.b)>.6?'fall':B.tube||B.stall?'drag':'ride',grip:B.grip,t:this.t*1.2}),this.surfer.look,{mood:B.tube?1:3,look:B.B.z,grip:B.tow});m.board(B.B,this.surfer.board)}}
 /* the jet-ski and driver, with the rope while there is one */
 skis(l,m,B,big=1){if(!this.ski.F||this.ski.gone>5)return;const S=this.ski.F;this.skiDraw(l,S,big);m.grow(S.o,big,()=>m.surfer(seated(S),DRIVER,{grip:1,mood:3}));if(!B.tow)return;const b=B.B,hook=add(add(S.o,S.y,.72*big),S.z,-1.55*big),h=add(add(b.o,b.z,.62),b.y,1.0),out=add(b.o,sub(h,b.o),big);B.grip=[add(h,b.x,.13),add(h,b.x,-.13)];m.wire([out,mix3(out,hook,.5),hook],.02*big,5,6,'#ffd84d')}
 view_demo(){const r=this.ride,w=this.wave,m=this.dyn,l=[],B=this.rider(),mid=B.mid;m.clear();this.skis(l,m,B);this.bodyDraw(B,m);this.fleetDraw(l,r.t);let eye,fov;const c=this.demoCam;if(c==0){eye=[w.run*.5+r.x*.5+34,3.4,w.crest(r.t)+22];fov=.42}else if(c==1){eye=add(mid,[12+Math.sin(r.t*.3)*3,2.2,12]);fov=.8}else{eye=add(mid,[13,7,15]);fov=.72}eye[1]=Math.max(eye[1],w.surface(eye[0],eye[2],r.t)+1.4);if(!this.dl)this.dl=mid;this.dl=dist(this.dl,mid)>20?mid:mix3(this.dl,mid,.14);
  /* leaves the right side of the picture for the wave when a menu is over the left */
  const f=unit(sub(this.dl,eye));return {eye,fwd:f,fov,focus:r.x,draw:l,dyn:m,reefZ:-6}}
 view_replay(){const s=this.take,w=this.wave,t=this.t,B=this.bodyAt(t),m=this.dyn,l=[];m.clear();this.bodyDraw(B,m);this.fleetDraw(l,t);/* filmed from a boat that keeps pace with the wave, just out of its reach, and backs off as it closes out */
  const d=this.fell,L=this.made?0:d.land,back=this.made?0:smooth(L-.6,L+1.2,t),e=s.eye.slice();e[2]=w.crest(t)+s.off+9*back;e[1]=Math.max(2.4,w.surface(e[0],e[2],t)+2.9+3.2*back)+.25*Math.sin(t*1.3);e[0]+=.4*Math.sin(t*.8)+5*back;const D=dist(e,s.look),wide=1+.75*smooth(L-1,L+.3,t)*(this.made?0:1),want=clamp(13*wide/D,.24,.95);s.zoom=s.zoom==null?want:mix(s.zoom,want,.05);const j=this.jolt(.35+(this.made?0:.8*this.shake)),f=unit(add(sub(add(s.look,[0,.6,0]),e),j,D*.012));return {eye:e,fwd:f,up:unit([wobble(this.T*.7)*.03,1,0]),fov:s.zoom,focus:B.mid[0],span:.8,draw:l,dyn:m,bars:1,near:.3,close:9,keep:[...B.mid,t>this.ride.endT-.2&&!this.made?.17:.0001],reefZ:-6}}
 view_rescue(){const q=this.q,w=q.w,wt=q.wtime(),m=this.dyn,l=[];m.clear();m.hi=true;const y=w.surface(q.p[0],q.p[2],wt),k=2.3,bob=Math.sin(this.T*2.2)*.14;
  if(this.rise>.03&&!q.grab){const a=Math.sin(this.T*7),o=[q.p[0],y-.60*k+(this.rise-1)*2.6+bob,q.p[2]],O=(x,yy,z)=>[o[0]+x*k,o[1]+yy*k,o[2]+z*k],J=[O(0,.35,0),O(0,.80,.05),O(0,1.06,.08),O(-.18,.80,.05),O(-.40,1.02,.08),O(-.34+.12*a,1.30,.10),O(.18,.80,.05),O(.42,.72,.12),O(.62,.80+.05*a,.2),O(-.09,.30,0),O(-.12,.0,.12),O(-.12,-.34,0),O(.09,.30,0),O(.12,.0,.12),O(.12,-.34,0)];/* built full size, then grown about the hips so the bones stay in proportion */const small=J.map(p=>add(J[0],sub(p,J[0]),1/k));m.grow(J[0],k,()=>m.surfer(small,this.surfer.look,{mood:q.air<.4?2:4,look:unit([.2,.5,1])}));if(R()<.4)this.spray.burst(DROP,[q.p[0],y,q.p[2]],[0,3.6,0],2,6,.06,0,1,.7)}
  const b=q.board,F=this.float(b[0],b[2],wt,[Math.sin(this.T*.5+1),0,Math.cos(this.T*.5+1)],-.06);F.y=unit(add(F.y,[Math.sin(this.T*1.9)*.25,0,Math.cos(this.T*1.5)*.2]));F.z=unit(add(F.z,F.y,-dot(F.z,F.y)));F.x=cross(F.y,F.z);m.grow(F.o,1.7,()=>m.board(F,this.surfer.board));
  if(this.skiF){const S=this.skiF;this.skiDraw(l,S,1.6);m.grow(S.o,1.6,()=>{m.surfer(seated(S),DRIVER,{grip:1,mood:3});if(q.grab){const u=smooth(0,1.1,q.grab),P=(x,yy,z)=>add(add(add(S.o,S.x,x),S.y,yy),S.z,z),z0=mix(-4.2,-2.6,u),h=mix(-.1,.34,u),J=[P(0,h,z0-.1),P(0,h+.08,z0+.36),P(0,h+.24,z0+.60),P(.18,h+.06,z0+.36),P(.34,h+.04,z0+.52),P(.40,h+.02,z0+.78),P(-.18,h+.06,z0+.36),P(-.34,h+.04,z0+.52),P(-.40,h+.02,z0+.78),P(.09,h,z0-.15),P(.12,h+.02,z0-.55),P(.12,h,z0-.95),P(-.09,h,z0-.15),P(-.12,h+.02,z0-.55),P(-.12,h,z0-.95)];m.surfer(J,this.surfer.look,{mood:1,look:unit(add(S.z,S.y,.5)),grip:1})}})}
  for(const r of this.reefs){const c=Math.cos(r.a),s=Math.sin(r.a);l.push({b:r.b,m:frame([r.x,-.12*r.s,r.z],[c,0,s],[0,1,0],[-s,0,c],r.s)})}
  return {...this.shore(),swell:1,draw:l,dyn:m,chaos:.14+.58*q.mess,mess:[q.p[0],q.p[2]-3,95,60],t:this.t,wt,reefZ:q.start[2]-60}}}
