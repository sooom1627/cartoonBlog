export type Point={x:number;y:number}
export type Cue={id:string;text:string;at:Point;start:number;end:number;kind:'doubt'|'cheer'}
export const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x))
export const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
export const smooth=(a:number,b:number,x:number)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export const heroPath:Point[]=[{x:-850,y:3},{x:-720,y:12},{x:-590,y:-8},{x:-470,y:8},{x:-330,y:-14},{x:-205,y:2},{x:-70,y:0},{x:35,y:20},{x:140,y:58},{x:235,y:103},{x:305,y:95}]
export const crowd=[
{x:92,y:-78,at:.68,color:'blue',seed:1},
{x:175,y:-125,at:.72,color:'yellow',seed:2},
{x:260,y:-156,at:.75,color:'white',seed:3},
{x:354,y:-122,at:.78,color:'blue',seed:4},
{x:426,y:-48,at:.8,color:'white',seed:5},
{x:430,y:70,at:.82,color:'yellow',seed:6},
{x:391,y:157,at:.84,color:'blue',seed:7},
{x:300,y:198,at:.85,color:'white',seed:8},
{x:198,y:181,at:.86,color:'yellow',seed:9},
{x:107,y:133,at:.87,color:'white',seed:10},
{x:38,y:74,at:.885,color:'blue',seed:11},
{x:480,y:147,at:.89,color:'white',seed:12},
{x:328,y:247,at:.9,color:'yellow',seed:13},
{x:145,y:245,at:.91,color:'blue',seed:14},
]
export const doubts=[{x:-690,y:-56},{x:-498,y:59},{x:-320,y:-52},{x:-165,y:53}]
export const cues:Cue[]=[
{id:'d1',text:'どうせ無理だよ。',at:doubts[0],start:.145,end:.254,kind:'doubt'},
{id:'d2',text:'何の意味があるの？',at:doubts[1],start:.246,end:.352,kind:'doubt'},
{id:'d3',text:'まだやってるの？',at:doubts[2],start:.34,end:.458,kind:'doubt'},
{id:'d4',text:'普通にすれば？',at:doubts[3],start:.44,end:.56,kind:'doubt'},
...crowd.filter((_,i)=>i%2===0).map((p,i):Cue=>({id:'c'+i,text:'ファイト！',at:p,start:p.at-.012,end:Math.min(.965,p.at+.16),kind:'cheer'}))
]
export function route(points:Point[],t:number):Point {
 const n=points.length-1,q=clamp(t)*n,i=Math.min(n-1,Math.floor(q)),f=q-i
 const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(n,i+2)]
 const spline=(v0:number,v1:number,v2:number,v3:number)=>.5*((2*v1)+(-v0+v2)*f+(2*v0-5*v1+4*v2-v3)*f*f+(-v0+3*v1-3*v2+v3)*f*f*f)
 return{x:spline(a.x,b.x,c.x,d.x),y:spline(a.y,b.y,c.y,d.y)}
}
export function localHour(){const r=new URLSearchParams(location.search).get('hour');if(r!==null&&r.trim()!==''&&Number.isFinite(+r))return ((+r%24)+24)%24;const d=new Date();return d.getHours()+d.getMinutes()/60}
export function lightAt(h:number){const day=smooth(.01,.55,Math.max(0,Math.sin((h-6)*Math.PI/12))),dusk=Math.exp(-Math.pow((h-18)/1.8,2))*.25;return{day,night:1-day,dusk,dawn:Math.exp(-Math.pow((h-6)/1.5,2))}}
