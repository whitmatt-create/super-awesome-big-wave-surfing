/* Keyboard, controller, mouse and touch, turned into the same few numbers. Menus are walked with a controller the way they are in Super Awesome Golf. */
import {clamp} from './math.js';
const $=id=>document.getElementById(id);
const PAD={go:.5,stop:.3,dead:.14,first:420,again:130};
const keys=new Set(),TAPS={go:false,pause:false,skip:false};
export const input={kind:matchMedia('(pointer:coarse)').matches?'touch':'keys',pointer:null,buzz:true};
const curve=v=>Math.abs(v)<PAD.dead?0:Math.sign(v)*((Math.abs(v)-PAD.dead)/(1-PAD.dead))**1.5;
const setKind=k=>{if(input.kind==k)return;input.kind=k;document.documentElement.classList.toggle('pad',k=='pad');document.documentElement.classList.toggle('touch',k=='touch');input.onkind&&input.onkind()};
/* --- controller --- */
let main=null,was=[],goWay=null,goAt=0,last={};
const live=p=>p.buttons.some(q=>q.pressed)||p.axes.slice(0,4).some(v=>Math.abs(v)>PAD.go);
function pads(){let q;try{q=[...navigator.getGamepads()].filter(p=>p&&p.connected&&p.axes.length>1)}catch(e){return null}const m=q.find(p=>p.index===main);if(m&&live(m))return m;const o=q.find(live);if(o){if(o.index!==main)was=o.buttons.map(b=>b.pressed);main=o.index;return o}return m||q[0]||null}
export const page=()=>['menu','board'].map($).find(e=>!e.hidden)||null;
const picks=()=>{const c=page();return c?[...c.querySelectorAll('button,input')].filter(e=>!e.disabled&&e.offsetParent):[]};
const focus=e=>{if(!e)return;e.focus({preventScroll:true});e.scrollIntoView({block:'nearest'})};
export const home=()=>{if(input.kind!='pad')return;const l=picks();focus(l.find(e=>e.classList.contains('first'))||l[0])};
function walk(k){const l=picks(),a=document.activeElement;if(!l.includes(a))return home();if(!$('how').hidden&&(k=='up'||k=='down')){const m=$('menu'),y=m.scrollTop;m.scrollTop+=(k=='up'?-1:1)*innerHeight*.35;if(Math.abs(m.scrollTop-y)>1)return}
 const c=a.getBoundingClientRect(),up=k=='up'||k=='down',s=k=='down'||k=='right'?1:-1;let best=null,min=1e9;for(const e of l){if(e==a)continue;const r=e.getBoundingClientRect(),along=up?(s>0?r.top-c.bottom:c.top-r.bottom):(s>0?r.left-c.right:c.left-r.right);if(along<-4)continue;const over=up?Math.max(0,Math.max(r.left,c.left)-Math.min(r.right,c.right)):Math.max(0,Math.max(r.top,c.top)-Math.min(r.bottom,c.bottom));if(!up&&over)continue;const d=along+over*2;if(d<min){min=d;best=e}}focus(best)}
function padTick(now){const p=pads();last={};if(!p)return;const ax=p.axes,B=p.buttons.map(b=>b.pressed||b.value>.4),fresh=i=>B[i]&&!was[i],any=B.some((v,i)=>v&&!was[i]);if(any||ax.slice(0,4).some(v=>Math.abs(v)>PAD.go)){setKind('pad');input.onwake&&any&&input.onwake()}
 const [lx=0,ly=0,,ry=0]=ax;
 if($('splash')){if(any)$('splash').click()}
 else if(page()){const d=['up','down','left','right'].find((k,i)=>B[12+i]),m=Math.max(Math.abs(lx),Math.abs(ly));let w=d||null;if(!w&&m>(goWay?PAD.stop:PAD.go))w=Math.abs(ly)>=Math.abs(lx)?(ly<0?'up':'down'):lx<0?'left':'right';if(!w)goWay=null;else if(w!=goWay){goWay=w;goAt=now+PAD.first;walk(w)}else if(now>goAt){goAt=now+PAD.again;walk(w)}
  if(Math.abs(ry)>PAD.dead)$('menu').scrollTop+=ry*14;if(fresh(0)){const a=document.activeElement;if(picks().includes(a))a.click();else home()}if(fresh(1)||fresh(9)){const b=picks().find(e=>e.classList.contains('back'));if(b)b.click()}}
 else{if(fresh(0))TAPS.go=true;if(fresh(9))TAPS.pause=true;if(fresh(0)||fresh(1))TAPS.skip=true;last={x:clamp(curve(lx)+(B[15]?1:0)-(B[14]?1:0),-1,1),y:clamp(curve(ly)+(B[13]?1:0)-(B[12]?1:0),-1,1),ry:curve(ry),fwd:p.buttons[7]?Math.max(p.buttons[7].value,+p.buttons[7].pressed):0,back:p.buttons[6]?Math.max(p.buttons[6].value,+p.buttons[6].pressed):0}}
 was=B}
/* --- keyboard --- */
const TYPED={ArrowLeft:'l',KeyA:'a',ArrowRight:'r',KeyD:'d',ArrowUp:'u',KeyW:'u',ArrowDown:'dn',KeyS:'dn',Space:'go',Enter:'go'};
addEventListener('keydown',e=>{if(e.target.matches&&e.target.matches('input'))return;input.onwake&&input.onwake();if(e.code=='Escape'||e.code=='KeyP'){e.preventDefault();const b=page()&&picks().find(x=>x.classList.contains('back'));if(b)b.click();else if(!page())TAPS.pause=true;return}const k=TYPED[e.code];if(!k)return;setKind('keys');if(page())return;e.preventDefault();if(!e.repeat&&k=='go')TAPS.go=TAPS.skip=true;keys.add(k)});
addEventListener('keyup',e=>{const k=TYPED[e.code];if(k)keys.delete(k)});addEventListener('blur',()=>keys.clear());
/* --- touch: a thumb slides up, down, left or right from wherever it lands. Mouse and touch both mark places in the rescue --- */
const sticks=new Map();let stage=null;export const touch={x:0,y:0,back:false,fwd:false};
export function bind(el){stage=el;const at=e=>{const r=el.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};
 el.addEventListener('pointerdown',e=>{input.onwake&&input.onwake();setKind(e.pointerType=='touch'?'touch':'keys');const p=at(e);input.pointer=p;TAPS.tap=p;TAPS.skip=true;if(e.pointerType=='touch'){sticks.set(e.pointerId,{x:e.clientX,y:e.clientY});try{el.setPointerCapture(e.pointerId)}catch(_){}}});
 el.addEventListener('pointermove',e=>{input.pointer=at(e);if(e.pointerType=='mouse'&&Math.abs(e.movementX)+Math.abs(e.movementY)>2&&input.kind=='pad')setKind('keys');const s=sticks.get(e.pointerId);if(s)for(const [k,c] of [['x',e.clientX],['y',e.clientY]]){const d=c-s[k];if(Math.abs(d)>75)s[k]=c-Math.sign(d)*75;touch[k]=Math.abs(d)<12?0:clamp(d/58,-1,1)}});
 const off=e=>{const s=sticks.get(e.pointerId);if(s){touch.x=touch.y=0;sticks.delete(e.pointerId)}};el.addEventListener('pointerup',off);el.addEventListener('pointercancel',off);
 for(const k of ['back','fwd']){const b=$('b'+k),set=v=>e=>{e.preventDefault();touch[k]=v;b.classList.toggle('on',v)};b.addEventListener('pointerdown',set(true));for(const x of ['pointerup','pointercancel','pointerleave'])b.addEventListener(x,set(false))}
 $('bgo').addEventListener('pointerdown',e=>{e.preventDefault();TAPS.go=true})}
export const tapGo=()=>{TAPS.go=true};
/* what is being asked for right now. Single presses are handed over once. climb, pace and lean are for riding, x and y for pointing */
export function read(now){padTick(now);const k=v=>keys.has(v)?1:0,x=clamp(k('r')-k('l')+(last.x||0)+touch.x,-1,1),y=clamp(k('dn')-k('u')+(last.y||0)+touch.y,-1,1),o={x,y,aim:clamp(x+k('d')-k('a'),-1,1),climb:-y,pace:x,lean:clamp(k('d')-k('a')+(last.fwd||0)-(last.back||0)+(+touch.fwd)-(+touch.back),-1,1),...TAPS};for(const n in TAPS)TAPS[n]=false;return o}
export const flush=()=>{for(const n in TAPS)TAPS[n]=false};
export function buzz(ms,hard=.6){if(!input.buzz)return;try{if(input.kind=='pad'){const p=pads(),v=p&&p.vibrationActuator;if(v)v.playEffect('dual-rumble',{duration:ms,weakMagnitude:hard,strongMagnitude:hard*.8}).catch(()=>{})}else if(input.kind=='touch'&&navigator.vibrate)navigator.vibrate(ms)}catch(e){}}
