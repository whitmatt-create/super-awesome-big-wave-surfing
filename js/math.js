/* Small helpers shared by everything. Vectors are plain arrays: x runs along the wave, y is up, z points at the shore. */
export const TAU=Math.PI*2,G=9.81;
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,u)=>a+(b-a)*u,smooth=(a,b,v)=>{const u=clamp((v-a)/(b-a));return u*u*(3-2*u)};
export const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],scale=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],
 dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 len=a=>Math.hypot(a[0],a[1],a[2]),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),unit=a=>{const n=len(a)||1;return [a[0]/n,a[1]/n,a[2]/n]},
 mix3=(a,b,u)=>[mix(a[0],b[0],u),mix(a[1],b[1],u),mix(a[2],b[2],u)],perp=(a,t)=>unit(add(a,t,-dot(a,t)));
/* moves a towards b, the same way at any frame rate. k is how many times a second it closes most of the gap */
export const chase=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
/* the same numbers every time for the same seed */
export function rng(seed){let h=2166136261;for(const c of String(seed))h=Math.imul(h^c.charCodeAt(0),16777619);return ()=>{h=Math.imul(h^h>>>15,2246822519);h=Math.imul(h^h>>>13,3266489917);h^=h>>>16;return (h>>>0)/4294967296}}
/* a smooth wobble between about -1 and 1 */
export const wobble=(t,s=0)=>Math.sin(t*1.31+s*7.1)*.5+Math.sin(t*2.17+s*3.7)*.3+Math.sin(t*3.73+s*11.3)*.2;
/* column-major 4x4 matrices for WebGL */
export function mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o}
export function perspective(fovY,asp,n,f){const t=1/Math.tan(fovY/2);return new Float32Array([t/asp,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0])}
/* a view from eye along fwd. Returns the matrix and the camera's own axes */
export function look(eye,fwd,up){const f=unit(fwd),r=unit(cross(f,up)),u=cross(r,f);return {m:new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dot(r,eye),-dot(u,eye),dot(f,eye),1]),f,r,u}}
/* a frame of axes as a model matrix: x right-hand side, y up, z forwards */
export const frame=(o,x,y,z,k=1)=>new Float32Array([x[0]*k,x[1]*k,x[2]*k,0,y[0]*k,y[1]*k,y[2]*k,0,z[0]*k,z[1]*k,z[2]*k,0,o[0],o[1],o[2],1]);
export const at=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
