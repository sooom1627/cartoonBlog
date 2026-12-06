export type Point={x:number;y:number}
export type SceneId='overview'|'alley'|'plaza'
export type Cue={id:string;scene:SceneId;text:string;at:Point;start:number;end:number;kind:'doubt'|'cheer'}
export const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x))
export const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
export const smooth=(a:number,b:number,x:number)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export const route=(ps:Point[],t:number):Point=>{const d=ps.slice(1).map((p,i)=>Math.hypot(p.x-ps[i].x,p.y-ps[i].y));let v=clamp(t)*d.reduce((a,b)=>a+b,0);for(let i=0;i<d.length;i++){if(v<=d[i]||i===d.length-1){const f=d[i]?clamp(v/d[i]):0;return{x:lerp(ps[i].x,ps[i+1].x,f),y:lerp(ps[i].y,ps[i+1].y,f)}}v-=d[i]}return ps.at(-1)!}
export const alleyRoute=[{x:475,y:890},{x:662,y:823},{x:824,y:739},{x:1000,y:656},{x:1090,y:575},{x:1112,y:484},{x:1176,y:400},{x:1235,y:327},{x:1259,y:270},{x:1303,y:221}]
export const plazaRoute=[{x:800,y:878},{x:802,y:797},{x:805,y:720},{x:805,y:643}]
export const people=[
{x:490,y:622,size:108,color:0xffffff,kind:0,flip:1,at:.69},
{x:604,y:568,size:91,color:0xf2c743,kind:1,flip:1,at:.73},
{x:705,y:533,size:83,color:0x547ac1,kind:2,flip:1,at:.76},
{x:911,y:535,size:84,color:0xffffff,kind:0,flip:-1,at:.745},
{x:1015,y:570,size:92,color:0x547ac1,kind:1,flip:-1,at:.78},
{x:1121,y:619,size:106,color:0xf2c743,kind:2,flip:-1,at:.81},
{x:1190,y:715,size:130,color:0xffffff,kind:0,flip:-1,at:.84},
{x:398,y:728,size:132,color:0x547ac1,kind:1,flip:1,at:.82},
{x:569,y:786,size:142,color:0xffffff,kind:2,flip:1,at:.855},
{x:1005,y:812,size:148,color:0xf2c743,kind:0,flip:-1,at:.87},
]
export const cues:Cue[]=[
{id:'d1',scene:'alley',text:'どうせ無理。',at:{x:145,y:267},start:.075,end:.19,kind:'doubt'},
{id:'d2',scene:'alley',text:'何の意味があるの？',at:{x:852,y:478},start:.16,end:.28,kind:'doubt'},
{id:'d3',scene:'alley',text:'まだやってるの？',at:{x:1470,y:478},start:.26,end:.385,kind:'doubt'},
{id:'d4',scene:'alley',text:'普通にすれば？',at:{x:1150,y:285},start:.35,end:.46,kind:'doubt'},
...people.filter((_,i)=>i!==2&&i!==7).map((p,i):Cue=>({id:'c'+i,scene:'plaza',text:'ファイト！',at:{x:p.x,y:p.y-p.size},start:p.at-.015,end:Math.min(.955,p.at+.16),kind:'cheer'}))
]
export function localHour(){const r=new URLSearchParams(location.search).get('hour');if(r!==null&&r.trim()!==''&&Number.isFinite(+r))return ((+r%24)+24)%24;const d=new Date();return d.getHours()+d.getMinutes()/60}
export function lightAt(h:number){const day=smooth(.03,.6,Math.max(0,Math.sin((h-6)*Math.PI/12))),dusk=Math.exp(-Math.pow((h-18)/1.8,2))*.25;return{night:1-day,r:lerp(184,255,day)+dusk*24,g:lerp(194,255,day),b:lerp(210,255,day)-dusk*15}}
