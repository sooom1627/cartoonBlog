export type Point={x:number;y:number}
export type Cue={id:string;text:string;at:Point;start:number;end:number;kind:'doubt'|'warm'|'cheer'}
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
export const doubts=[{x:-690,y:-56},{x:-498,y:59},{x:-384,y:-52},{x:-320,y:-52},{x:-235,y:47},{x:-165,y:53}]
// The small first greeting is the hinge of the story, not another title card.
export const witness={x:-17,y:65,seed:157,color:'yellow',at:.555}
export const returningFriend={x:55,y:116,seed:161,color:'white',at:.635}
export const cues:Cue[]=[
{id:'d1',text:'どうせ無理だよ。',at:doubts[0],start:.145,end:.244,kind:'doubt'},
{id:'d2',text:'何の意味があるの？',at:doubts[1],start:.255,end:.385,kind:'doubt'},
{id:'d3',text:'何がしたいの？',at:doubts[2],start:.33,end:.46,kind:'doubt'},
{id:'d4',text:'まだやってるの？',at:doubts[3],start:.365,end:.475,kind:'doubt'},
{id:'d5',text:'もういいじゃん。',at:doubts[4],start:.41,end:.51,kind:'doubt'},
{id:'d6',text:'普通にすれば？',at:doubts[5],start:.455,end:.535,kind:'doubt'},
{id:'witness',text:'ファイト。',at:witness,start:.558,end:.67,kind:'warm'},
{id:'friend',text:'ファイト！',at:returningFriend,start:.638,end:.758,kind:'warm'},
...crowd.map((p,i):Cue=>({id:'c'+i,text:'ファイト！',at:p,start:p.at+.008,end:Math.min(.965,p.at+.12),kind:'cheer'}))
]
// Progress keeps its reversible scroll relationship, with brief, expressive pauses.
// These knots are intentionally aligned to the positions of the speakers.
const beats=[{p:0,v:0},{p:.075,v:0},{p:.17,v:.12},{p:.214,v:.143},{p:.29,v:.272},{p:.325,v:.32},{p:.38,v:.395},{p:.43,v:.505},{p:.484,v:.57},{p:.515,v:.57},{p:.552,v:.63},{p:.58,v:.655},{p:.613,v:.663},{p:.67,v:.80},{p:.754,v:1},{p:1,v:1}]
export function heroTravel(p:number){
 const i=Math.min(beats.length-2,Math.max(0,beats.findIndex((b,j)=>j<beats.length-1&&p>=b.p&&p<=beats[j+1].p)))
 const a=beats[i],b=beats[i+1],u=clamp((p-a.p)/(b.p-a.p))
 // Mostly linear travel avoids the stop-start feeling of easing every scroll interval.
 return lerp(a.v,b.v,lerp(u,u*u*(3-2*u),.62))
}
export type Resident={x:number;y:number;at:number;color:string;seed:number}
export function greetingPose(d:Resident,p:number):Point{
 // Residents physically leave their original places and converge, rather than waving in place.
 const approach=smooth(d.at-.075,d.at+.105,p),dx=305-d.x,dy=95-d.y,n=Math.max(1,Math.hypot(dx,dy))
 const distance=d.seed>100?Math.min(32,n*.22):Math.min(78,n*.46)
 let x=d.x+dx/n*distance*approach,y=d.y+dy/n*distance*approach
 // The fountain stays between the northern walk and the open gathering area.
 if(d.y< -105&&d.x>135&&d.x<380)y=Math.min(y,-105)
 return{x,y}
}
export type WalkPose=Point&{walk:number;dir:number}
// Natural routes have corners and dwell beats. Each clock advances separately
// from the scroll timeline; residents never reset when the camera stops.
export function walkCircuit(points:Point[],time:number,speed:number,seed:number):WalkPose{
 const lengths=points.map((a,i)=>Math.hypot(points[(i+1)%points.length].x-a.x,points[(i+1)%points.length].y-a.y))
 const durations=lengths.map((length,i)=>length/speed+((i+seed)%3===0?.85:.18))
 const total=durations.reduce((a,b)=>a+b,0)
 let q=((time+seed*1.731)%total+total)%total
 let i=0;while(i<durations.length-1&&q>=durations[i]){q-=durations[i];i++}
 const a=points[i],b=points[(i+1)%points.length],travel=lengths[i]/speed,f=clamp(q/travel)
 const u=lerp(f,f*f*(3-2*f),.26)
 return{x:lerp(a.x,b.x,u),y:lerp(a.y,b.y,u),dir:(b.x-b.y)>(a.x-a.y)?1:-1,walk:q<travel?smooth(0,.08,f)*(1-smooth(.92,1,f)):0}
}
export const alleyLoops=Array.from({length:8},(_,i)=>{
 const x=-1015+i*125,y=30+(i%3)*5,w=105+(i%2)*17
 return [{x,y:-y},{x:x+w,y:-y},{x:x+w+8,y:y},{x:x+8,y:y}]
})
export const plazaLoops:Point[][]=[
 [{x:-35,y:-145},{x:92,y:-155},{x:125,y:-112},{x:5,y:-96}],
 [{x:4,y:12},{x:84,y:53},{x:52,y:157},{x:-16,y:118}],
 [{x:111,y:139},{x:272,y:214},{x:416,y:168},{x:314,y:123}],
 [{x:404,y:-139},{x:475,y:-73},{x:466,y:78},{x:383,y:127},{x:399,y:28}]
]
export function route(points:Point[],t:number):Point {
 const n=points.length-1,q=clamp(t)*n,i=Math.min(n-1,Math.floor(q)),f=q-i
 const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(n,i+2)]
 const spline=(v0:number,v1:number,v2:number,v3:number)=>.5*((2*v1)+(-v0+v2)*f+(2*v0-5*v1+4*v2-v3)*f*f+(-v0+3*v1-3*v2+v3)*f*f*f)
 return{x:spline(a.x,b.x,c.x,d.x),y:spline(a.y,b.y,c.y,d.y)}
}
export function localHour(){const r=new URLSearchParams(location.search).get('hour');if(r!==null&&r.trim()!==''&&Number.isFinite(+r))return ((+r%24)+24)%24;const d=new Date();return d.getHours()+d.getMinutes()/60}
export function lightAt(h:number){const day=smooth(.01,.55,Math.max(0,Math.sin((h-6)*Math.PI/12))),dusk=Math.exp(-Math.pow((h-18)/1.8,2))*.25;return{day,night:1-day,dusk,dawn:Math.exp(-Math.pow((h-6)/1.5,2))}}
