import {Application,Assets,Container,Graphics,Sprite,Texture} from 'pixi.js'
import {alleyRoute,plazaRoute,people,cues,clamp,lerp,smooth,route,localHour,lightAt} from './story'
import type {Point,SceneId,Cue} from './story'
const W=1600,H=900,INK=0x171717,BLUE=0x4877c2,GOLD=0xf2c743,WHITE=0xfafafa
const outline={color:INK,width:3.2,cap:'round' as const,join:'round' as const}
const line=(g:Graphics,width=3.2,color=INK)=>g.stroke({color,width,cap:'round',join:'round'})
const rgb=(r:number,g:number,b:number)=>((clamp(r,0,255)|0)<<16)|((clamp(g,0,255)|0)<<8)|(clamp(b,0,255)|0)
class Actor{
 root=new Container();body=new Container();head=new Container();legs:Graphics[]=[];arms:Graphics[]=[];eyes=new Graphics();blink=new Graphics();smile=new Graphics();neutral=new Graphics()
 constructor(color=BLUE,hair=0,bag=false){
  this.root.addChild(new Graphics().ellipse(0,0,20,5).fill({color:INK,alpha:.11}),this.body)
  for(const side of [-1,1]){const leg=new Graphics().moveTo(0,0).lineTo(side*2,21).lineTo(side*4,40);line(leg,8);leg.moveTo(side*4,40).lineTo(side*4+9,41);line(leg,9);leg.position.set(side*9,-43);this.legs.push(leg);this.body.addChild(leg)}
  this.body.addChild(new Graphics().moveTo(-17,-83).quadraticCurveTo(-4,-91,12,-84).quadraticCurveTo(21,-77,22,-66).lineTo(19,-43).quadraticCurveTo(0,-38,-18,-43).lineTo(-20,-65).quadraticCurveTo(-21,-77,-17,-83).closePath().fill(color).stroke(outline))
  for(const side of [-1,1]){const g=new Graphics().moveTo(0,0).quadraticCurveTo(side*5,12,side*5,25);line(g,12);g.moveTo(0,0).quadraticCurveTo(side*5,12,side*5,25);line(g,7,color);g.circle(side*5,27,4.4).fill(WHITE).stroke({color:INK,width:2.3});g.position.set(side*17,-76);this.arms.push(g);this.body.addChild(g)}
  if(bag){const g=new Graphics().moveTo(-13,-82).lineTo(12,-47);line(g,3);g.roundRect(7,-60,24,22,3).fill(GOLD).stroke(outline);g.moveTo(9,-54).lineTo(29,-54);line(g,1.5);this.body.addChild(g)}
  const hairShape=new Graphics().circle(-5,-107,22).fill(INK)
  if(hair===0)hairShape.circle(-22,-105,11).circle(-21,-91,9).fill(INK)
  else if(hair===1)hairShape.circle(-17,-121,13).fill(INK)
  else hairShape.circle(-19,-119,9).circle(-2,-127,9).fill(INK)
  const face=new Graphics().moveTo(-12,-125).quadraticCurveTo(10,-130,17,-113).lineTo(18,-108).quadraticCurveTo(25,-106,20,-101).lineTo(16,-100).quadraticCurveTo(13,-85,-3,-86).quadraticCurveTo(-13,-87,-17,-96).quadraticCurveTo(-25,-95,-25,-103).quadraticCurveTo(-24,-111,-17,-108).lineTo(-13,-118).closePath().fill(WHITE).stroke(outline)
  const fringe=new Graphics().moveTo(-19,-110).quadraticCurveTo(-25,-126,-6,-133).quadraticCurveTo(10,-135,17,-121).quadraticCurveTo(6,-118,0,-123).quadraticCurveTo(-7,-113,-17,-115).closePath().fill(INK)
  this.eyes.ellipse(10,-110,2,3.1).fill(INK);this.blink.moveTo(7,-109).lineTo(13,-109);line(this.blink,1.8)
  this.smile.moveTo(7,-98).quadraticCurveTo(12,-94,16,-99);line(this.smile,1.8);this.neutral.moveTo(9,-98).lineTo(15,-98);line(this.neutral,1.8)
  this.head.addChild(hairShape,face,fringe,this.eyes,this.blink,this.smile,this.neutral);this.body.addChild(this.head)
 }
 update(x:number,y:number,size:number,flip:number,t:number,walk:number,cheer:number,mood:number,seed=0){
  const phase=t*5.9+seed*2.13,stride=Math.sin(phase)*walk;this.root.position.set(x,y);this.root.scale.set(size/134*flip,size/134);this.root.zIndex=y
  this.body.y=-Math.abs(stride)*3.2+Math.sin(t*1.6+seed)*.85;this.legs[0].rotation=stride*.32;this.legs[1].rotation=-stride*.32
  this.arms[0].rotation=-stride*.3;this.arms[1].rotation=stride*.3-cheer*(2.5+Math.sin(t*5+seed)*.23)
  this.head.rotation=(1-mood)*.045+Math.sin(t*1.2+seed)*.018;this.smile.alpha=mood;this.neutral.alpha=1-mood
  const blink=(t+seed*.73)%4.3<.105;this.eyes.visible=!blink;this.blink.visible=blink
 }
}
class Bike{
 root=new Container();rider=new Actor(BLUE,1);wheels:Graphics[]=[]
 constructor(){for(const x of [-25,29]){const w=new Graphics().circle(0,0,17).stroke({color:INK,width:3});for(let i=0;i<8;i++){const a=i*Math.PI/4;w.moveTo(0,0).lineTo(Math.cos(a)*15,Math.sin(a)*15)}line(w,1);w.position.set(x,-17);this.wheels.push(w);this.root.addChild(w)}const f=new Graphics().moveTo(-25,-17).lineTo(-5,-47).lineTo(7,-17).lineTo(-25,-17).lineTo(29,-17).lineTo(16,-50).lineTo(8,-54);line(f,3.3);this.root.addChild(f,this.rider.root)}
 update(x:number,y:number,scale:number,t:number){this.root.position.set(x,y);this.root.scale.set(scale);this.root.zIndex=y;this.rider.update(0,-26,68,1,t,1,0,1,31);this.wheels.forEach(w=>w.rotation=t*4)}
}
type Scene={root:Container;world:Container;bg:Sprite;lights:Sprite[];fx:Graphics;actors:Container;x:number;y:number;scale:number}
export type Frame={intro:number;progress:number;hour:number;final:number;voices:{cue:Cue;x:number;y:number;alpha:number}[]}
const windows:Record<SceneId,Point[]>={
 overview:[{x:864,y:75},{x:409,y:438},{x:701,y:632},{x:1400,y:854}],
 alley:[{x:130,y:145},{x:289,y:492},{x:467,y:161},{x:630,y:211},{x:779,y:135},{x:899,y:158},{x:1098,y:303},{x:1275,y:425},{x:1482,y:379},{x:1510,y:426}],
 plaza:[{x:112,y:160},{x:360,y:223},{x:546,y:286},{x:930,y:156},{x:999,y:156},{x:1064,y:156},{x:1311,y:177},{x:1376,y:325},{x:1515,y:468}]
}
function glowTexture(){const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d')!;const g=ctx.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,224,134,.85)');g.addColorStop(.4,'rgba(255,212,98,.32)');g.addColorStop(1,'rgba(255,216,112,0)');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);return Texture.from(c)}
export class CityEngine{
 app=new Application();private scenes!:Record<SceneId,Scene>;private hero!:Actor;private hero2!:Actor;private passer!:Actor;private bike!:Bike;private crowd:Actor[]=[];private maskA=new Graphics();private maskP=new Graphics();private observer?:ResizeObserver;private ready=false;private destroyed=false;private initialized=false;private intro=0;private progress=0;private target=0;private t=0;private width=1;private height=1;private hour=localHour();private lastTime=0
 private host:HTMLElement;private paint:(f:Frame)=>void;private reduced:boolean
 constructor(host:HTMLElement,paint:(f:Frame)=>void,reduced:boolean){this.host=host;this.paint=paint;this.reduced=reduced}
 async init(){
  await this.app.init({background:0xffffff,antialias:true,resolution:Math.min(devicePixelRatio||1,1.65),autoDensity:true,width:Math.max(this.host.clientWidth,1),height:Math.max(this.host.clientHeight,1),preference:'webgl',powerPreference:'high-performance'});this.initialized=true
  if(this.destroyed){this.app.destroy(true,{children:true});return}
  this.host.appendChild(this.app.canvas);this.app.canvas.setAttribute('aria-hidden','true')
  const base=import.meta.env.BASE_URL+'assets/';const [a,b,c]=await Promise.all(['overview','alley','plaza'].map(s=>Assets.load<Texture>(base+s+'.webp')))
  if(this.destroyed)return
  const make=(tex:Texture):Scene=>{const root=new Container(),world=new Container(),bg=new Sprite(tex),lights:Sprite[]=[],fx=new Graphics(),actors=new Container();bg.width=W;bg.height=H;world.addChild(bg,fx,actors);root.addChild(world);this.app.stage.addChild(root);actors.sortableChildren=true;return{root,world,bg,lights,fx,actors,x:0,y:0,scale:1}}
  this.scenes={overview:make(a),alley:make(b),plaza:make(c)};this.app.stage.addChild(this.maskA,this.maskP);this.scenes.alley.root.mask=this.maskA;this.scenes.plaza.root.mask=this.maskP
  const glow=glowTexture();for(const id of ['overview','alley','plaza'] as SceneId[]){for(const [i,p] of windows[id].entries()){const s=new Sprite(glow);s.anchor.set(.5);s.position.set(p.x,p.y);s.width=s.height=68+i%3*12;s.blendMode='screen';this.scenes[id].world.addChildAt(s,1);this.scenes[id].lights.push(s)}}
  this.hero=new Actor(BLUE,0,true);this.hero2=new Actor(BLUE,0,true);this.passer=new Actor(0xeeeeee,2);this.bike=new Bike()
  this.scenes.alley.actors.addChild(this.hero.root,this.passer.root,this.bike.root);this.scenes.plaza.actors.addChild(this.hero2.root)
  this.crowd=people.map(p=>{const a=new Actor(p.color,p.kind);this.scenes.plaza.actors.addChild(a.root);return a})
  this.ready=true;this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(this.host);this.resize();this.app.ticker.maxFPS=60;this.app.ticker.add(t=>this.tick(t.deltaMS/1000));this.tick(0)
 }
 setIntro(p:number){this.intro=clamp(p)}
 setProgress(p:number){this.target=clamp(p)}
 private resize(){if(!this.ready)return;this.width=Math.max(1,this.host.clientWidth);this.height=Math.max(1,this.host.clientHeight);this.app.renderer.resize(this.width,this.height)}
 private cam(s:Scene,p:Point,z:number){const k=Math.max(this.width/W,this.height/H)*z;s.scale=k;s.x=clamp(this.width/2-p.x*k,this.width-W*k,0);s.y=clamp(this.height/2-p.y*k,this.height-H*k,0);s.world.position.set(s.x,s.y);s.world.scale.set(k)}
 private mask(g:Graphics,p:number){g.clear();if(p<=.0001){g.rect(this.width+8,0,1,1).fill(0xffffff);return}if(p>=.9999){g.rect(0,0,this.width,this.height).fill(0xffffff);return}const x=this.width*(1-p),s=Math.min(88,this.width*.12);g.poly([x-s,0,this.width,0,this.width,this.height,x+s,this.height]).fill(0xffffff)}
 private lighting(){const l=lightAt(this.hour),{r,g,b}=l;this.scenes.overview.bg.tint=rgb(r,g,b);this.scenes.alley.bg.tint=rgb(r*.91,g*.92,b*.93);this.scenes.plaza.bg.tint=rgb(lerp(r,255,.23),lerp(g,251,.19),lerp(b,241,.16));for(const id of ['overview','alley','plaza'] as SceneId[])for(const [i,s] of this.scenes[id].lights.entries())s.alpha=l.night*(.45+.07*Math.sin(i*2.4+this.t*.6))+(id==='plaza'?.055:0)}
 private effects(id:SceneId,t:number){
  const g=this.scenes[id].fx;g.clear()
  if(id==='plaza'){for(let i=0;i<9;i++){const f=(t*.46+i/9)%1,x=968+Math.sin(i*1.75)*39*f,y=286-47*Math.sin(f*Math.PI)+f*50;g.circle(x,y,2).fill({color:BLUE,alpha:(1-f)*.8})}for(let i=0;i<3;i++){const f=(t*.32+i/3)%1;g.ellipse(968,375,23+58*f,3+8*f).stroke({color:BLUE,width:1.6,alpha:(1-f)*.56})}}
  const cups:Point[]=id==='alley'?[{x:1472,y:540},{x:1520,y:537}]:id==='plaza'?[{x:431,y:486},{x:578,y:437},{x:1274,y:479}]:[{x:147,y:701},{x:502,y:498},{x:1440,y:426}]
  for(const [i,c] of cups.entries())for(let j=0;j<2;j++){const f=(t*.4+j*.5+i*.21)%1,x=c.x+Math.sin(t*1.8+j)*3;g.moveTo(x,c.y-4-f*26).quadraticCurveTo(x+9,c.y-14-f*26,x+1,c.y-21-f*26).stroke({color:INK,width:1.6,alpha:(1-f)*.55,cap:'round'})}
  const trees:Point[]=id==='alley'?[{x:50,y:65},{x:1170,y:85}]:id==='plaza'?[{x:572,y:234},{x:800,y:190}]:[{x:1170,y:130},{x:812,y:410}]
  for(const [i,c] of trees.entries())for(let j=0;j<4;j++){const f=(t*.1+j*.249+i*.21)%1;g.ellipse(c.x+Math.sin(f*8+j)*28+f*29,c.y+f*82,3.1,1.6).stroke({color:INK,width:1.3,alpha:Math.sin(Math.PI*f)*.48})}
 }
 private tick(dt:number){
  if(this.destroyed||!this.ready)return;if(!this.reduced)this.t+=Math.min(.06,dt)
  const prior=this.progress, p=this.reduced?this.target:lerp(prior,this.target,1-Math.exp(-Math.max(dt,.018)*11));this.progress=Math.abs(p-this.target)<.00015?this.target:p
  const v=this.progress,t=this.t,walk=Math.min(1,Math.abs(v-prior)*720),mobile=this.width/this.height<.9
  if(performance.now()-this.lastTime>2000){this.lastTime=performance.now();this.hour=localHour()}
  const introTurn=smooth(.45,1,this.intro),turn=smooth(.46,.605,v),a=route(alleyRoute,smooth(0,.53,v)),q=route(plazaRoute,smooth(.55,.77,v))
  this.cam(this.scenes.overview,{x:lerp(800,490,introTurn),y:lerp(450,630,introTurn)},lerp(1.015,1.42,introTurn))
  this.cam(this.scenes.alley,{x:a.x+lerp(125,20,smooth(.1,.48,v)),y:a.y-105},mobile?1.01:lerp(1.08,1.38,smooth(0,.16,v)))
  this.cam(this.scenes.plaza,{x:lerp(q.x+40,800,smooth(.75,.95,v)),y:lerp(q.y-155,575,smooth(.72,.95,v))},mobile?1.02:lerp(1.18,1.015,smooth(.66,.94,v)))
  this.mask(this.maskA,introTurn);this.mask(this.maskP,introTurn*turn);this.scenes.overview.root.visible=introTurn<.999;this.scenes.alley.root.visible=introTurn>.001&&turn<.999;this.scenes.plaza.root.visible=turn>.001
  this.hero.update(a.x,a.y,lerp(170,52,smooth(.1,.53,v)),1,t,walk,0,.12+smooth(.39,.53,v)*.8)
  const phase=(t*.025+.48)%1,b=route(alleyRoute,1-phase);this.passer.update(b.x+35,b.y-20,lerp(50,129,phase),-1,t,1,0,1,7)
  const bi=route(alleyRoute,(t*.052+.18)%1);this.bike.root.visible=v<.38;this.bike.update(bi.x+28,bi.y-20,lerp(1.26,.52,(t*.052+.18)%1),t)
  this.hero2.update(q.x,q.y,135,1,t,walk,0,smooth(.62,.77,v))
  this.crowd.forEach((actor,i)=>{const c=people[i],response=smooth(c.at,c.at+.038,v);actor.update(c.x+Math.sin(t*.37+i)*2.5,c.y,c.size,c.flip,t,0,response,lerp(.78,1,response),i+1)})
  this.lighting();for(const id of ['overview','alley','plaza'] as SceneId[])if(this.scenes[id].root.visible)this.effects(id,t)
  const speech=cues.map(cue=>{const s=this.scenes[cue.scene],x=cue.at.x*s.scale+s.x,y=cue.at.y*s.scale+s.y,alpha=smooth(cue.start,cue.start+.035,v)*(1-smooth(cue.end-.04,cue.end,v))*introTurn*(cue.scene==='plaza'?turn:1-turn);return{cue,x:clamp(x,this.width*.19,this.width*.81),y:clamp(y,90,this.height*.75),alpha}})
  this.paint({intro:this.intro,progress:v,hour:this.hour,final:smooth(.885,.975,v),voices:speech})
 }
 destroy(){this.destroyed=true;this.observer?.disconnect();if(this.initialized){try{this.app.destroy(true,{children:true})}catch{/* partial init */}}}
}
