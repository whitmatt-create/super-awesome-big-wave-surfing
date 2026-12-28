/* The shape of the breaking wave. It is worked out once into a table that both the picture (as a texture) and the game (here) read,
   so what the surfer hits is always what you see.
   phi is how many metres of wave have broken past a point: below 0 it is still standing up, above 0 the lip is throwing.
   psi is phi in face heights. s runs over the surface from out the back, over the crest and lip, in under it, down the wall and out over the flat. */
import {clamp,mix,smooth} from './math.js';
export const NP=640,NS=176,PSI0=-12,PSI1=60;
/* where each part of the surface starts, as rows of the table */
export const ROW={back:0,lip:36,tip:62,under:67,wall:92,flat:144,end:NS-1};
const keys=(k,v)=>{if(v<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(v<=k[i][0]){const [a,p]=k[i-1],[b,q]=k[i];return mix(p,q,smooth(0,1,(v-a)/(b-a)))}return k[k.length-1][1]};
const lin=(k,v)=>{if(v<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(v<=k[i][0]){const [a,p]=k[i-1],[b,q]=k[i];return mix(p,q,(v-a)/(b-a))}return k[k.length-1][1]};
/* one slice across the wave: NS points of [z,y] and how thick the water is there */
function slice(S,psi){
 const P=[],W=[],tr=S.trough,yc=keys([[-12,.3],[-6,.44],[-3,.6],[-1,.71],[0,.75],[S.fall,.74]],psi),yt=keys([[-12,-.05],[-6,-.09],[-3,tr*.6],[-1,tr*.9],[0,tr]],psi),zt=keys([[-12,2.1],[-6,1.7],[-3,1.25],[-1,.98],[0,.88],[2,.8]],psi);
 const u1=clamp(psi/S.fall),thr=smooth(0,.5,psi),shut=smooth(S.fall+S.hold*.62,S.fall+S.hold*1.55,psi),squeeze=smooth(S.fall,S.fall+S.hold,psi);
 const wr=S.lip*thr,L=keys([[-12,1.9],[-5,1.35],[0,.92],[4,1.1]],psi),far=4.2,back=z=>yc/(1+(z/L)**2)*(1-smooth(-2.2,-far,z)*.98);
 /* control points of the wall: a is how the top leaves the crest, forwards on a swell and backwards under a lip */
 const a=mix(keys([[-12,.95],[-6,.7],[-3,.42],[-1,.2],[0,.03]],psi),-S.hollow*.62,thr),b=mix(keys([[-12,1.0],[-6,.72],[-3,.3],[-1,.02],[0,-.12]],psi),-S.hollow,smooth(0,1.4,psi))+.12*squeeze;
 const land=[S.throwTo*(1-.12*squeeze),tr*.62],y0=yc-wr*.5,mid=u=>[land[0]*u,y0-(y0-land[1])*u*u],nrm=u=>{const tz=land[0],ty=-2*(y0-land[1])*u,n=Math.hypot(tz,ty);return [-ty/n,tz/n]},thick=u=>wr*mix(1,.27,(u/Math.max(u1,.001))**1.2);
 const put=(z,y,w)=>{P.push([z,y]);W.push(w)};
 const behind=(z,y)=>y<=.02?3:clamp(z+L*Math.sqrt(Math.max(0,yc/y-1)),0,3);
 const R=ROW;
 for(let i=R.back;i<R.lip;i++){const q=1-i/(R.lip-R.back),z=-far*q**1.7;put(z,back(z),Math.max(wr,.12+behind(0,back(z))*.6))}
 for(let i=R.lip;i<R.tip;i++){const u=u1*(i-R.lip)/(R.tip-R.lip),m=mid(u),n=nrm(u),w=thick(u)/2;put(m[0]+n[0]*w,m[1]+n[1]*w,w*2)}
 for(let i=R.tip;i<R.under;i++){const m=mid(u1),n=nrm(u1),w=thick(u1)/2,g=Math.PI*(i-R.tip)/(R.under-R.tip),c=Math.cos(g),k=Math.sin(g);put(m[0]+(n[0]*c+n[1]*k)*w,m[1]+(n[1]*c-n[0]*k)*w,w*1.4)}
 for(let i=R.under;i<R.wall;i++){const u=u1*(1-(i-R.under)/(R.wall-R.under)),m=mid(u),n=nrm(u),w=thick(u)/2;put(m[0]-n[0]*w,m[1]-n[1]*w,w*2)}
 const top=[0,yc-wr],B=[top,[a,top[1]],[b,yt],[zt,yt]];
 for(let i=R.wall;i<R.flat;i++){const u=(i-R.wall)/(R.flat-R.wall),v=1-u,c=[v*v*v,3*v*v*u,3*v*u*u,u*u*u],z=c[0]*B[0][0]+c[1]*B[1][0]+c[2]*B[2][0]+c[3]*B[3][0],y=c[0]*B[0][1]+c[1]*B[1][1]+c[2]*B[2][1]+c[3]*B[3][1];put(z,y,mix(Math.max(wr,.02),behind(z,y),1-thr*(1-smooth(0,.55,u))))}
 for(let i=R.flat;i<NS;i++){const u=(i-R.flat)/(R.end-R.flat),z=zt+(far-zt)*u**1.5;put(z,yt*(1-smooth(zt,far*.86,z)),3)}
 /* once the barrel has caved in, everything folds into a rolling bank of whitewater that shrinks as it runs in */
 if(shut>0){const hb=lin([[S.fall+S.hold,.66],[10,.5],[18,.3],[34,.15],[60,.04]],psi),front=1.3,edge=.34;
  const bank=i=>{if(i<R.lip){const q=1-(i-R.back)/(R.lip-R.back),z=-far*q**1.7;return [z,hb*(1-smooth(0,-far*.8,z))*.86]}
   if(i<R.tip){const u=(i-R.lip)/(R.tip-R.lip);return [u*(front-edge),hb*(.86+.14*Math.sin(u*Math.PI*.8))]}
   if(i<R.wall){const u=(i-R.tip)/(R.wall-R.tip),g=u*Math.PI/2;return [front-edge+edge*Math.sin(g)*(1+.25*Math.sin(g*2)),hb*.95*Math.cos(g)]}
   if(i<R.flat){const u=(i-R.wall)/(R.flat-R.wall);return [front+u*.25,-.01*u]}const u=(i-R.flat)/(R.end-R.flat);return [front+.25+(far-front-.25)*u**1.5,-.01*(1-u)]};
  for(let i=0;i<NS;i++){const q=bank(i);P[i]=[mix(P[i][0],q[0],shut),mix(P[i][1],q[1],shut)];W[i]=mix(W[i],1,shut)}}
 return {P,W}}
/* the whole table: z, y, thickness and the distance up the surface from the trough, four numbers a point */
export function buildTable(S){const T=new Float32Array(NP*NS*4);for(let i=0;i<NP;i++){const {P,W}=slice(S,mix(PSI0,PSI1,i/(NP-1))),A=new Float32Array(NS);for(let j=ROW.flat-1;j>=0;j--)A[j]=A[j+1]+Math.hypot(P[j][0]-P[j+1][0],P[j][1]-P[j+1][1]);for(let j=ROW.flat+1;j<NS;j++)A[j]=A[j-1]-Math.hypot(P[j][0]-P[j-1][0],P[j][1]-P[j-1][1]);
  for(let j=0;j<NS;j++){const e=(j*NP+i)*4;T[e]=P[j][0];T[e+1]=P[j][1];T[e+2]=W[j];T[e+3]=A[j]}}return T}
export class Wave{
 /* H is the face height in metres. t is seconds since the lip first threw at x=0 */
 constructor(spot,H,seed=0){this.spot=spot;this.S=spot.shape;this.H=H;this.seed=seed;this.T=spot.table||(spot.table=buildTable(spot.shape));this.run=spot.run;this.fade=1;this.z0=0}
 crest(t){return this.z0+this.spot.c*t}
 /* sections: the break surges and slows a little as it runs down the reef */
 peel(t){return this.spot.peel*t+2.1*Math.sin(t*.9+this.seed)-2.1*Math.sin(this.seed)}
 /* in the channel the water is too deep to break, so the wave stops standing up there */
 phi(x,t){const p=this.peel(t)-x,cap=mix(340,-26,1-(1-smooth(this.run-6,this.run+62,x))**2.5);return p<cap-12?p:cap-12*Math.exp(-(p-cap+12)/12)}
 size(x){return this.H*this.fade*(1-.45*smooth(this.run+10,this.run+120,x))*(1-.3*smooth(-60,-220,x))}
 bend(phi){const p=Math.max(-phi-4,0),q=Math.max(phi-30,0);return this.spot.bend*(p*p/(150+p*2.2)*.62+q*.06)}
 /* reads the table between points. row can be a fraction */
 read(phi,row,o=[0,0,0,0]){const T=this.T,u=clamp((phi/this.H-PSI0)/(PSI1-PSI0))*(NP-1),i=Math.min(NP-2,u|0),f=u-i,r=clamp(row,0,NS-1),j=Math.min(NS-2,r|0),g=r-j,a=(j*NP+i)*4,b=a+4,c=a+NP*4,d=c+4;for(let k=0;k<4;k++)o[k]=mix(mix(T[a+k],T[b+k],f),mix(T[c+k],T[d+k],f),g);return o}
 point(x,row,t){const p=this.phi(x,t),h=this.size(x),q=this.read(p,row);return [x,q[1]*h,this.crest(t)+this.bend(p)+q[0]*h]}
 /* the point of the wall that is a metres up from the trough. Below 0 is out on the flat */
 rowAt(phi,h,a){const v=a/h,q=[0,0,0,0];let lo=ROW.lip,hi=NS-1;for(let k=0;k<18;k++){const m=(lo+hi)/2;if(this.read(phi,m,q)[3]>v)lo=m;else hi=m}return (lo+hi)/2}
 /* how far up the wall goes before it turns into the lip, in metres */
 top(phi,h){return this.read(phi,ROW.wall)[3]*h}
 /* everything about a place on the wall: where it is, which way is up the wall, along it, and out of the water */
 face(x,a,t){const phi=this.phi(x,t),h=this.size(x),row=this.rowAt(phi,h,a),p=this.point(x,row,t),e=.18,q=this.point(x+e,this.rowAt(this.phi(x+e,t),this.size(x+e),a),t),r=this.point(x-e,this.rowAt(this.phi(x-e,t),this.size(x-e),a),t),
   u0=this.point(x,this.rowAt(phi,h,a-e),t),u1=this.point(x,this.rowAt(phi,h,a+e),t),n=v=>{const l=Math.hypot(...v)||1;return v.map(c=>c/l)},along=n(q.map((c,i)=>c-r[i])),up=n(u1.map((c,i)=>c-u0[i]));
  const N=n([along[1]*up[2]-along[2]*up[1],along[2]*up[0]-along[0]*up[2],along[0]*up[1]-along[1]*up[0]]);return {p,along,up,n:N,phi,h,row}}
 /* is this point under the surface? Counts how many times the slice crosses the line straight up from it. Also gives the nearest bit of surface */
 inside(p,t){const phi=this.phi(p[0],t),h=this.size(p[0]),z=(p[2]-this.crest(t)-this.bend(phi))/h,y=p[1]/h;if(z<-4.1||z>4.1)return {wet:y<0,phi,h,d:Math.abs(y)*h,row:z<0?0:NS-1,z,y};
  const u=clamp((phi/this.H-PSI0)/(PSI1-PSI0))*(NP-1),i=Math.min(NP-2,u|0),f=u-i,T=this.T;let n=0,best=1e9,row=0,z0=0,y0=0;for(let j=0;j<NS;j++){const e=(j*NP+i)*4,z1=mix(T[e],T[e+4],f),y1=mix(T[e+1],T[e+5],f);if(j){if((z0<=z)!=(z1<=z)&&y0+(y1-y0)*(z-z0)/(z1-z0)>y)n++;const dz=z1-z0,dy=y1-y0,l=dz*dz+dy*dy,k=l?clamp(((z-z0)*dz+(y-y0)*dy)/l):0,d=(z-z0-dz*k)**2+(y-y0-dy*k)**2;if(d<best){best=d;row=j-1+k}}z0=z1;y0=y1}
  return {wet:n%2==1,phi,h,d:Math.sqrt(best)*h,row,z,y}}
 /* the height of the water seen from above */
 surface(x,z,t){const phi=this.phi(x,t),h=this.size(x),v=(z-this.crest(t)-this.bend(phi))/h;if(v<-4.1||v>4.1)return 0;const u=clamp((phi/this.H-PSI0)/(PSI1-PSI0))*(NP-1),i=Math.min(NP-2,u|0),f=u-i,T=this.T;let top=-9,z0=0,y0=0;for(let j=0;j<NS;j++){const e=(j*NP+i)*4,z1=mix(T[e],T[e+4],f),y1=mix(T[e+1],T[e+5],f);if(j&&(z0<=v)!=(z1<=v))top=Math.max(top,y0+(y1-y0)*(v-z0)/(z1-z0));z0=z1;y0=y1}return top>-9?top*h:0}
 /* the height of the lowest water at a place: the flat under the lip, not the lip */
 surfaceUnder(x,z,t){const phi=this.phi(x,t),h=this.size(x),v=(z-this.crest(t)-this.bend(phi))/h;if(v<-4.1||v>4.1)return 0;let low=9;const a=[0,0,0,0],b=[0,0,0,0];this.read(phi,ROW.wall,a);for(let j=ROW.wall+1;j<NS;j++){this.read(phi,j,b);if((a[0]<=v)!=(b[0]<=v))low=Math.min(low,a[1]+(b[1]-a[1])*(v-a[0])/(b[0]-a[0]));a[0]=b[0];a[1]=b[1]}return low<9?low*h:0}
 /* how fast the water itself moves at a point in or near the wave. It is drawn up the wall, thrown with the lip, and churns once it has broken */
 flow(q,t){const psi=q.phi/this.H,h=q.h,c=this.spot.c,near=Math.exp(-q.d/(h*.22)),S=this.S,broke=smooth(S.fall*.9,S.fall+S.hold*.8,psi);if(q.z<-4.1||q.z>4.1)return [0,0,0];
  const a=this.read(q.phi,q.row-1),b=this.read(q.phi,q.row+1);let dz=a[0]-b[0],dy=a[1]-b[1];const l=Math.hypot(dz,dy)||1;dz/=l;dy/=l;const lip=q.row>ROW.lip-6&&q.row<ROW.wall+6?1:0,wall=q.row>=ROW.wall&&q.row<ROW.flat?1:0,k=lip?1:wall?.4+.6*smooth(-3,0,psi):q.row<ROW.lip?.15:.5;
  /* in the frame of the wave the water runs at c along the surface, so over the lip it goes forwards and down */
  let vz=lip?c+dz*c*(q.row<ROW.tip?-1:1):c*(1-k)+0*dz,vy=dy*c*k;if(lip){const m=q.row<ROW.tip?-1:1;vy=dy*m*Math.min(c*1.15,11)}if(wall)vz=c*(.35+.65*smooth(.1,.9,(ROW.flat-q.row)/(ROW.flat-ROW.wall)));
  const v=[0,vy*near,vz*near];if(broke>0&&q.z>-1.2&&q.z<1.5){v[2]=mix(v[2],c*.75,broke);v[1]=mix(v[1],0,broke)}return v}}
