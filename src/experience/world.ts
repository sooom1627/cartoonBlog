import {clamp,lerp,smooth,heroPath,heroTravel,route,crowd,doubts,cues,witness,returningFriend,greetingPose,walkCircuit,alleyLoops,plazaLoops,localHour,lightAt} from './story'
import type {Point,Cue} from './story'

/* Every visible line is drawn here, in one persistent, animated world.
   No background images, camera cuts, or scenery swaps. */
type V=[number,number]
type Face='front'|'side'
type Palette={paper:string;ground:string;stone:string;wall:string;side:string;roof:string;ink:string;muted:string;blue:string;yellow:string;window:string;shadow:string;water:string}
type Building={x:number;y:number;w:number;d:number;h:number;style:number;seed:number;accent:number;shop:boolean}
type Entity={depth:number;draw:()=>void}
export type Frame={intro:number;progress:number;hour:number;final:number;voices:{cue:Cue;x:number;y:number;alpha:number}[]}
const TAU=Math.PI*2, ISO=.866, SLOPE=.46
const iso=(x:number,y:number,z=0):V=>[(x-y)*ISO,(x+y)*SLOPE-z]
const hash=(n:number)=>{const q=Math.sin(n*127.1+311.7)*43758.5453;return q-Math.floor(q)}
const mix=(a:number[],b:number[],k:number)=>'rgb('+a.map((v,i)=>Math.round(lerp(v,b[i],k))).join(',')+')'
const palette=(h:number):Palette=>{const {night,dusk,dawn}=lightAt(h);return{
 paper:mix([250,249,245],[207,216,229],night*.86),ground:mix([239,238,232],[180,194,210],night*.8),stone:mix([247,246,241],[207,217,227],night*.8),
 wall:mix([253,252,247],[210,219,230],night*.7),side:mix([225,225,219],[166,180,200],night*.8),roof:mix([231,230,222],[164,178,196],night),
 ink:mix([30,31,32],[37,48,64],night),muted:mix([136,136,130],[104,120,139],night),
 blue:mix([62,112,184],[55,91,148],night*.7),yellow:mix([243,201,67],[250,216,112],night*.65),window:mix([243,241,225],[255,222,119],night),
 shadow:'rgba(35,43,57,'+(.085+night*.08+dusk*.035+dawn*.02)+')',water:mix([186,211,226],[117,153,181],night*.76)
}}
function polygon(c:CanvasRenderingContext2D,p:V[],fill:string,stroke:string,width=1.65){c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function path(c:CanvasRenderingContext2D,p:V[],stroke:string,width=1.4){c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
function oval(c:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,fill:string,stroke='',width=1.5){c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
const rect=(c:CanvasRenderingContext2D,x:number,y:number,w:number,d:number,p:Palette,fill=p.stone,z=0,outline='')=>polygon(c,[iso(x,y,z),iso(x+w,y,z),iso(x+w,y+d,z),iso(x,y+d,z)],fill,outline)
const buildings:Building[]=[]
function block(x:number,y:number,w:number,d:number,h:number,style:number,seed:number,shop=false,accent=0){buildings.push({x,y,w,d,h,style,seed,shop,accent})}
// Individually composed street fronts at eye level; shorter houses on the near edge.
block(-950,-235,137,164,152,1,1,true,1);block(-795,-255,125,176,197,2,2,true,2)
block(-654,-240,132,161,174,0,3,true,1);block(-505,-245,124,165,203,1,4,true,0)
block(-365,-232,121,153,165,3,5,true,2);block(-228,-244,129,166,191,2,6,true,1)
block(-932,125,140,112,98,1,8,true,0);block(-759,141,121,103,91,0,9,true,2)
block(-603,127,119,112,108,3,10,true,1);block(-438,139,119,105,91,1,11,true,0)
block(-289,126,125,110,106,2,12,true,1);block(-136,151,87,94,77,0,13,true,2)
// Town square, framed with a bookstore, the curved café, a small clock hall and terraces.
block(-70,-425,176,171,174,0,20,true,0);block(126,-437,148,181,214,1,21,false,2)
block(297,-430,185,177,212,3,22,true,1);block(535,-248,134,175,146,0,23,true,1)
block(565,-35,129,152,140,2,24,true,0);block(560,309,139,136,102,1,25,true,2)
block(350,382,155,121,85,0,26,true,1);block(110,375,174,125,72,3,27,true,0)
block(-128,363,145,119,89,1,28,true,0)
// Outer neighborhoods, all belong to the same geometry.
const treeAtPlaceholder:{x:number;y:number;r:number;s:number}[]=[]
let n=100
for(const y of [-665,-498,502,673])for(let x=-965;x<910;x+=168){
 if(y===-498&&x>-170&&x<500)continue
 if(y===502&&x>450&&x<700)continue
 const k=n++;if(hash(k+3)>.12)block(x+hash(k)*19,y+hash(k+11)*22,107+hash(k+4)*38,100+hash(k+5)*37,85+hash(k+9)*191,Math.floor(hash(k+2)*4),k,hash(k+3)>.68,hash(k+7)>.83?1:0);else treeAtPlaceholder.push({x:x+55,y:y+62,r:1.3,s:k})
}
for(const y of [-287,-110,72,250])block(817,y,135,134,151+hash(n)*85,n%4,n++,true,n%3)
for(const y of [-357,-163,50,274])block(-1125,y,133,148,155+hash(n)*66,n%4,n++,false,0)

const inFace=(b:Building,f:Face,u:number,z:number):V=>f==='front'?iso(b.x+u,b.y+b.d,z):iso(b.x+b.w,b.y+u,z)
function face(c:CanvasRenderingContext2D,b:Building,f:Face,u:number,z:number,w:number,h:number,fill:string,stroke:string,width=1.3){polygon(c,[inFace(b,f,u,z),inFace(b,f,u+w,z),inFace(b,f,u+w,z+h),inFace(b,f,u,z+h)],fill,stroke,width)}
function arched(c:CanvasRenderingContext2D,b:Building,f:Face,u:number,z:number,w:number,h:number,fill:string,stroke:string,width=1.3){
 const a=inFace(b,f,u,z),bb=inFace(b,f,u+w,z),r=inFace(b,f,u+w,z+h*.67),l=inFace(b,f,u,z+h*.67),peak=inFace(b,f,u+w*.5,z+h*1.14)
 c.beginPath();c.moveTo(...a);c.lineTo(...bb);c.lineTo(...r);c.quadraticCurveTo(...peak,...l);c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=width;c.stroke()
}
function balcony(c:CanvasRenderingContext2D,b:Building,u:number,z:number,w:number,p:Palette){
 const x=b.x+u,y=b.y+b.d,edge=y+9
 polygon(c,[iso(x,y,z),iso(x+w,y,z),iso(x+w,edge,z),iso(x,edge,z)],p.roof,p.ink,1.35)
 path(c,[iso(x,edge,z),iso(x,edge,z+13),iso(x+w,edge,z+13),iso(x+w,edge,z)],p.ink,1.8)
 for(let i=1;i<6;i++)path(c,[iso(x+w*i/6,edge,z),iso(x+w*i/6,edge,z+13)],p.ink,.95)
 path(c,[iso(x,y,z+13),iso(x,edge,z+13)],p.ink,1.4)
 path(c,[iso(x+w,y,z+13),iso(x+w,edge,z+13)],p.ink,1.4)
}
function windowArt(c:CanvasRenderingContext2D,b:Building,f:Face,u:number,z:number,w:number,h:number,p:Palette,t:number,id:number,lower=false){
 const lit=hash(id)>.34, floral=hash(id+79)>.65
 const arch=(b.style===2||b.seed%5===1)&&!lower
 if(arch){arched(c,b,f,u-2,z-2,w+4,h+4,p.side,p.ink);arched(c,b,f,u,z,w,h,lit?p.window:p.paper,p.ink,1.35)}
 else {face(c,b,f,u-2,z-2,w+4,h+4,p.side,p.ink,1);face(c,b,f,u,z,w,h,lit?p.window:p.paper,p.ink,1.45)}
 if(!lower&&b.style===1&&hash(id+27)>.45){for(const side of [-1,1]){const xx=side<0?u-8:u+w+2;face(c,b,f,xx,z,6,h,p.roof,p.ink,1);for(let j=1;j<5;j++)path(c,[inFace(b,f,xx+1,z+h*j/5),inFace(b,f,xx+5,z+h*j/5)],p.muted,.7)}}
 if(lower&&w>18){
  if(b.seed%3===0){for(let i=1;i<4;i++){path(c,[inFace(b,f,u+2,z+h*i/4),inFace(b,f,u+w-2,z+h*i/4)],p.ink,1);for(let j=0;j<5;j++){const ww=w/9,uu=u+2+j*w/6;face(c,b,f,uu,z+h*i/4+1,ww,h*.14,j%4===1?p.blue:j%3===0?p.yellow:p.paper,p.ink,.55)}}}
  else{const [lx,ly]=inFace(b,f,u+w*.75,z+h*.81);path(c,[[lx,ly-5],[lx,ly]],p.ink,.9);polygon(c,[[lx-4,ly+1],[lx+4,ly+1],[lx+6,ly+6],[lx-6,ly+6]],p.yellow,p.ink,.7)}
  // miniature silhouettes inside shop windows; motion remains attached to the building.
  const [cx,cy]=inFace(b,f,u+w*.55,z+h*.27)
  c.save();c.translate(cx,cy);c.scale(.27,.27);miniPerson(c,p,id,t,.2,hash(id+3)>.5?'yellow':'white',f==='side'?-1:1);c.restore()
 }else{
  const a=inFace(b,f,u+3,z+h*.76),d=inFace(b,f,u+w-3,z+h*.35)
  if(lit)path(c,[a,d],p.paper,1.4)
  if(hash(id+5)>.72){const [x,y]=inFace(b,f,u+w*.68,z+h*.37);oval(c,x,y,2.8,4.1,p.ink);path(c,[[x-4,y+9],[x,y+4],[x+4,y+9]],p.ink,2)}
 }
 path(c,[inFace(b,f,u+w*.5,z),inFace(b,f,u+w*.5,z+h)],p.ink,1.2)
 path(c,[inFace(b,f,u,z+h*.58),inFace(b,f,u+w,z+h*.58)],p.ink,1.05)
 path(c,[inFace(b,f,u-4,z-4),inFace(b,f,u+w+4,z-4)],p.ink,2.9)
 if(floral&&w>=15){const [x,y]=inFace(b,f,u+w*.5,z-5);polygon(c,[[x-w*.41,y-1],[x+w*.41,y+(f==='front'?w*.22:-w*.22)-1],[x+w*.38,y+(f==='front'?w*.22:-w*.22)+6],[x-w*.35,y+6]],p.paper,p.ink,1);for(let i=0;i<6;i++){const [xx,yy]=inFace(b,f,u+w*(i+.5)/6,z+1);oval(c,xx,yy-2,4,3.5,i===2?p.yellow:p.paper,p.ink,.9)}}
}
function roofArt(c:CanvasRenderingContext2D,b:Building,p:Palette){
 const {x,y,w,d,h,style}=b
 if(style===1||style===2){
  const peak=style===1?28:37, a=iso(x-5,y-5,h),bb=iso(x+w+5,y-5,h),cc=iso(x+w+5,y+d+5,h),dd=iso(x-5,y+d+5,h)
  const l=iso(x-5,y+d*.5,h+peak),r=iso(x+w+5,y+d*.5,h+peak)
  polygon(c,[dd,cc,r,l],p.roof,p.ink,2.2);polygon(c,[bb,cc,r],p.side,p.ink,1.9)
  for(let k=1;k<Math.ceil(w/11);k++){const xx=x+w*k/Math.ceil(w/11);path(c,[iso(xx,y+d+4,h),iso(xx,y+d*.5,h+peak)],p.muted,.8)}
  if(style===2){const xx=x+w*.48;polygon(c,[iso(xx-17,y+d*.75,h+peak*.5),iso(xx+17,y+d*.75,h+peak*.5),iso(xx+17,y+d*.75,h+peak*.5+21),iso(xx,y+d*.75,h+peak*.5+34),iso(xx-17,y+d*.75,h+peak*.5+21)],p.wall,p.ink,1.6);path(c,[iso(xx-22,y+d*.75,h+peak*.5+20),iso(xx,y+d*.75,h+peak*.5+39),iso(xx+22,y+d*.75,h+peak*.5+20)],p.ink,2)}
  path(c,[a,l],p.ink,1.4)
 }else{
  polygon(c,[iso(x-3,y-3,h+8),iso(x+w+3,y-3,h+8),iso(x+w+3,y+d+3,h+8),iso(x-3,y+d+3,h+8)],p.roof,p.ink,1.8)
  // Repaint the vertical faces below: the roof is a thin parapet, not another building.
  polygon(c,[iso(x-3,y+d+3,h),iso(x+w+3,y+d+3,h),iso(x+w+3,y+d+3,h+8),iso(x-3,y+d+3,h+8)],p.wall,p.ink)
  polygon(c,[iso(x+w+3,y-3,h),iso(x+w+3,y+d+3,h),iso(x+w+3,y+d+3,h+8),iso(x+w+3,y-3,h+8)],p.side,p.ink)
  rect(c,x+14,y+14,w-28,d-28,p,p.paper,h+9,p.ink)
  if(style===3){const qx=x+w*.25,qy=y+d*.28;polygon(c,[iso(qx,qy,h+9),iso(qx+38,qy,h+9),iso(qx+38,qy,h+41),iso(qx,qy,h+41)],p.wall,p.ink);polygon(c,[iso(qx,qy,h+41),iso(qx+38,qy,h+41),iso(qx+38,qy+31,h+41),iso(qx,qy+31,h+41)],p.roof,p.ink)}
 }
 if(hash(b.seed+12)>.32){const xx=x+w*.77,yy=y+d*.3,zz=h+(style===1||style===2?22:9)
  polygon(c,[iso(xx,yy,zz),iso(xx+13,yy,zz),iso(xx+13,yy,zz+25),iso(xx,yy,zz+25)],p.wall,p.ink,1.45)
  polygon(c,[iso(xx+13,yy,zz),iso(xx+13,yy+13,zz),iso(xx+13,yy+13,zz+25),iso(xx+13,yy,zz+25)],p.side,p.ink,1.45)
  polygon(c,[iso(xx-2,yy-2,zz+25),iso(xx+15,yy-2,zz+25),iso(xx+15,yy+15,zz+25),iso(xx-2,yy+15,zz+25)],p.roof,p.ink,1.3)
 }
}
const curvedIds=new Set([22,23,9])
function drawCurved(c:CanvasRenderingContext2D,b:Building,p:Palette){
 const {x,y,w,d,h}=b,r=Math.min(w,d)*.44,cx=x+w-r,cy=y+d-r,v:Point[]=[]
 const append=(a:Point,b:Point,n:number)=>{for(let i=0;i<n;i++)v.push({x:lerp(a.x,b.x,i/n),y:lerp(a.y,b.y,i/n)})}
 append({x:x+w,y},{x:x+w,y:cy},Math.max(3,Math.round((d-r)/24)))
 for(let i=0;i<10;i++){const a=i*Math.PI/20;v.push({x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r})}
 append({x:cx,y:y+d},{x,y:y+d},Math.max(3,Math.round((w-r)/25)));v.push({x,y:y+d})
 const panel=(a:Point,b:Point,z:number,hh:number,fill:string,stroke=p.ink,sw=1.35)=>polygon(c,[iso(a.x,a.y,z),iso(b.x,b.y,z),iso(b.x,b.y,z+hh),iso(a.x,a.y,z+hh)],fill,stroke,sw)
 const outward=(pt:Point,dist:number)=>{const dx=Math.max(0,pt.x-cx),dy=Math.max(0,pt.y-cy),n=Math.max(1,Math.hypot(dx,dy));return{x:pt.x+dx/n*dist,y:pt.y+dy/n*dist}}
 const floors=Math.max(2,Math.floor(h/48)),roof=[{x,y},...v,{x,y:y+d}]
 polygon(c,[...roof.map(q=>iso(q.x+15,q.y+16)),...roof.slice().reverse().map(q=>iso(q.x,q.y))],p.shadow,'')
 for(let i=0;i<v.length-1;i++){
  const a=v[i],b=v[i+1],shade=i<v.length*.34?p.side:p.wall
  panel(a,b,0,h,shade,p.ink,1.35)
  for(let f=0;f<floors;f++){const fh=(h-11)/floors,z=7+f*fh,wa={x:lerp(a.x,b.x,.1),y:lerp(a.y,b.y,.1)},wb={x:lerp(a.x,b.x,.9),y:lerp(a.y,b.y,.9)};panel(wa,wb,z+2,fh*.65,f===0||i%5===0?p.window:p.paper,p.ink,.8);path(c,[iso(wa.x,wa.y,z+fh*.37),iso(wb.x,wb.y,z+fh*.37)],p.ink,.85)
   if(i%4===0){const pt=iso(lerp(wa.x,wb.x,.5),lerp(wa.y,wb.y,.5),z+fh*.27);oval(c,pt[0],pt[1],2.5,3.5,p.ink);path(c,[[pt[0]-3,pt[1]+8],[pt[0],pt[1]+4],[pt[0]+3,pt[1]+8]],p.ink,1.6)}
  }
  const aa=outward(a,13),bb=outward(b,13)
  polygon(c,[iso(a.x,a.y,43),iso(b.x,b.y,43),iso(bb.x,bb.y,37),iso(aa.x,aa.y,37)],i%3===0?p.paper:p.blue,p.ink,1.25)
  path(c,[iso(aa.x,aa.y,37),iso(bb.x,bb.y,37)],p.ink,2.1)
  if(floors>2){const z=h-47;polygon(c,[iso(a.x,a.y,z),iso(b.x,b.y,z),iso(bb.x,bb.y,z),iso(aa.x,aa.y,z)],p.roof,p.ink,1);path(c,[iso(aa.x,aa.y,z),iso(aa.x,aa.y,z+12),iso(bb.x,bb.y,z+12),iso(bb.x,bb.y,z)],p.ink,1.15)}
 }
 polygon(c,roof.map(q=>iso(q.x,q.y,h+3)),p.roof,p.ink,2.3)
 const inner=roof.map(q=>({x:lerp(q.x,x+w*.5,.13),y:lerp(q.y,y+d*.5,.13)}));polygon(c,inner.map(q=>iso(q.x,q.y,h+4)),p.stone,p.ink,1.35)
 path(c,v.map(q=>iso(q.x,q.y,h+7)),p.ink,2.2)
 // A continuous wrapping façade, not a rectangular building with a curved image applied.
}
function hallFront(c:CanvasRenderingContext2D,b:Building,p:Palette){
 const f='front',w=b.w,h=b.h
 face(c,b,f,0,0,w,h,p.wall,p.ink,2)
 for(let i=0;i<3;i++){const u=13+i*(w-26)/3,ww=(w-26)/3-7;arched(c,b,f,u,4,ww,65,p.window,p.ink,2);path(c,[inFace(b,f,u+ww*.5,4),inFace(b,f,u+ww*.5,53)],p.ink,1.4);for(let j=0;j<2;j++)arched(c,b,f,u+ww*.12,91+j*43,ww*.76,31,p.paper,p.ink,1.55)}
 for(let i=0;i<=3;i++){const u=6+i*(w-12)/3;face(c,b,f,u,0,5,h-10,p.roof,p.ink,1.4);path(c,[inFace(b,f,u-3,6),inFace(b,f,u+8,6)],p.ink,2.1);path(c,[inFace(b,f,u-3,h-16),inFace(b,f,u+8,h-16)],p.ink,2.1)}
 for(const z of [72,82,h-13])path(c,[inFace(b,f,0,z),inFace(b,f,w,z)],p.ink,2.1)
 for(let i=0;i<4;i++){const a=iso(b.x-1,b.y+b.d+7+i*5,8-i*2),q=iso(b.x+w+1,b.y+b.d+7+i*5,8-i*2);path(c,[a,q],p.muted,1.4)}
}
const roomIds=new Set([2,3,5,20,24,27,12])
function cutaway(c:CanvasRenderingContext2D,b:Building,p:Palette){
 if(!roomIds.has(b.seed))return
 const f='front',u=10,w=b.w-20,z=49,h=Math.min(65,b.h-57)
 if(h<28)return
 // Each cutaway is an actual façade opening, with its own tiny inhabited interior.
 face(c,b,f,u-2,z-2,w+4,h+4,p.side,p.ink,2)
 face(c,b,f,u,z,w,h,b.seed%3===0?p.window:p.stone,p.ink,1.65)
 const a=inFace(b,f,u,z),bb=inFace(b,f,u+w,z),aa=inFace(b,f,u,z+h)
 path(c,[a,aa],p.ink,3);path(c,[aa,inFace(b,f,u+w,z+h)],p.ink,3)
 // Recess, interior floorboards and book-lined or tiled walls.
 polygon(c,[a,bb,[bb[0]-9,bb[1]-7],[a[0]-9,a[1]-7]],p.roof,p.ink,1)
 const book=b.seed%3===0
 if(book){
  for(let i=0;i<7;i++){const ui=u+4+w*.05+i*w*.047;face(c,b,f,ui,z+9,w*.035,h*.3,i%4===1?p.blue:i%3===0?p.yellow:p.paper,p.ink,.65);face(c,b,f,ui,z+h*.54,w*.035,h*.25,i%3===0?p.yellow:p.paper,p.ink,.65)}
  for(const yy of [z+7,z+h*.49,z+h*.84])path(c,[inFace(b,f,u+3,yy),inFace(b,f,u+w*.45,yy)],p.ink,1.4)
 }else{
  const [,ly]=inFace(b,f,u,z+h)
  const [lx]=inFace(b,f,u+w*.45,z+h)
  path(c,[[lx,ly+3],[lx,ly+12]],p.ink,1.4);oval(c,lx,ly+16,8,4,p.yellow,p.ink,1.2)
  face(c,b,f,u+6,z+h*.55,w*.18,h*.23,p.paper,p.ink,1);path(c,[inFace(b,f,u+9,z+h*.59),inFace(b,f,u+w*.17,z+h*.7)],p.blue,1)
 }
 const [tx,ty]=inFace(b,f,u+w*.63,z+15);oval(c,tx,ty,15,6,p.paper,p.ink,1.35);path(c,[[tx,ty],[tx,ty+12]],p.ink,2.2)

 oval(c,tx-6,ty-2,3.1,2.4,p.yellow,p.ink,.9);oval(c,tx+7,ty+1,3,2,p.paper,p.ink,.9)
 path(c,[a,bb],p.ink,2.7)
}
function roomResidents(c:CanvasRenderingContext2D,b:Building,p:Palette,t:number){
 if(!roomIds.has(b.seed))return
 const f='front',u=10,w=b.w-20,z=49,h=Math.min(65,b.h-57)
 if(h<28)return
 for(const side of [-1,1]){
  const [px,py]=inFace(b,f,u+w*(side===1?.79:.48),z+3)
  c.save();c.translate(px,py);const scale=Math.min(.55,h/75);c.scale(scale,scale)
  miniPerson(c,p,b.seed*2+side+1000,t,0,side===1?'yellow':'blue',-side,0,.9,.45*Math.max(0,Math.sin(t*1.15+b.seed+side)))
  c.restore()
 }
}
function roofArtDetails(c:CanvasRenderingContext2D,b:Building,p:Palette){
 const {x,y,w,d,h,style}=b
 if(style===0||style===3){
  if(b.seed%2===0){
   for(const off of [0,1,2]){const [px,py]=iso(x+26+off*24,y+d-25,h+9);polygon(c,[[px-8,py-8],[px+8,py-8],[px+5,py],[px-5,py]],p.paper,p.ink,1.1);for(let j=0;j<4;j++){const a=j*1.1+off,xx=px+Math.sin(a)*8,yy=py-13-Math.cos(a)*4;path(c,[[px,py-5],[xx,yy]],p.ink,.8);oval(c,xx,yy,3.3,3,p.paper,p.ink,.8)}}

  }else{
   const [px,py]=iso(x+w*.52,y+d*.55,h+9);oval(c,px,py,19,10,p.paper,p.ink,1.4);path(c,[[px,py],[px,py-26]],p.ink,1.7);polygon(c,[[px-22,py-22],[px,py-38],[px+22,py-22],[px,py-15]],b.accent===1?p.blue:p.paper,p.ink,1.35)
  }
 }
 if(b.seed===21){
  const xx=x+w*.42,yy=y+d*.4,zz=h+25
  polygon(c,[iso(xx-19,yy,zz),iso(xx+23,yy,zz),iso(xx+23,yy,zz+59),iso(xx-19,yy,zz+59)],p.wall,p.ink,1.9)
  polygon(c,[iso(xx+23,yy,zz),iso(xx+23,yy+32,zz),iso(xx+23,yy+32,zz+59),iso(xx+23,yy,zz+59)],p.side,p.ink,1.7)
  const [px,py]=iso(xx+2,yy,zz+37);oval(c,px,py,14,19,p.paper,p.ink,2);path(c,[[px,py-10],[px,py],[px+7,py+3]],p.ink,1.8)
  polygon(c,[iso(xx-28,yy-6,zz+59),iso(xx+30,yy-6,zz+59),iso(xx+30,yy+38,zz+59),iso(xx-28,yy+38,zz+59)],p.roof,p.ink,1.5)
  polygon(c,[iso(xx-28,yy+38,zz+59),iso(xx+30,yy+38,zz+59),iso(xx,yy+16,zz+94)],p.roof,p.ink,1.7)
 }
}
function roofResident(c:CanvasRenderingContext2D,b:Building,p:Palette,t:number){
 if((b.style!==0&&b.style!==3)||b.seed%2!==0)return
 const pace=Math.sin(t*.21+b.seed),px=b.x+b.w*.56+pace*15,py=b.y+b.d*.4+Math.sin(t*.31+b.seed)*7
 const [x,y]=iso(px,py,b.h+9);c.save();c.translate(x,y);c.scale(.53,.53)
 miniPerson(c,p,b.seed+2000,t,.25*Math.abs(Math.cos(t*.21+b.seed)),'yellow',Math.cos(t*.21+b.seed)>0?1:-1,0,.9,.24*Math.max(0,Math.sin(t*.9+b.seed)))
 c.restore()
}
function drawBuilding(c:CanvasRenderingContext2D,b:Building,p:Palette,t:number,lod:number){
 const {x,y,w,d,h}=b
 if(curvedIds.has(b.seed)){drawCurved(c,b,p);return}
 // Ground shadow, wall and roof. The near wall can never hide the entire street.
 polygon(c,[iso(x+9,y+13),iso(x+w+28,y+15),iso(x+w+36,y+d+30),iso(x+4,y+d+22)],p.shadow,'')
 polygon(c,[iso(x,y+d),iso(x+w,y+d),iso(x+w,y+d,h),iso(x,y+d,h)],p.wall,p.ink,2.5)
 polygon(c,[iso(x+w,y),iso(x+w,y+d),iso(x+w,y+d,h),iso(x+w,y,h)],p.side,p.ink,2.35)
 // Roof geometry first, then architectural elevations so windows stay crisp.
 roofArt(c,b,p)
 for(const f of ['front','side'] as Face[]){
  if(b.seed===21&&f==='front'){hallFront(c,b,p);continue}
  const len=f==='front'?w:d,levels=Math.max(2,Math.floor(h/(b.style===0?49:b.style===2?44:40))),count=Math.max(2,Math.floor(len/(b.style===0?47:b.style===2?38:32))),cell=len/count
  for(let j=1;j<levels;j++){
   const z=j*(h-12)/levels+9
   path(c,[inFace(b,f,0,z-7),inFace(b,f,len,z-7)],p.muted,lod>.65?.85:.6)
   for(let i=0;i<count;i++){const u=i*cell+cell*(b.style===0?.09:.20),ww=cell*(b.style===0?.8:.59),hh=Math.min(b.style===0?32:26,(h-12)/levels-10);windowArt(c,b,f,u,z,ww,hh,p,t,b.seed*101+j*17+i*3+(f==='side'?500:0));if(f==='front'&&j===1&&(b.style===0||b.style===3)&&i%2===0)balcony(c,b,u-3,z-6,ww+6,p)}
  }
  const isShop=b.shop&&f==='front',lowerCount=isShop?Math.max(2,count-1):count
  for(let i=0;i<lowerCount;i++){const cw=len/lowerCount,u=i*cw+5,ww=cw-10
   if(i===0&&!isShop){face(c,b,f,u,0,ww,32,b.accent===2?p.yellow:p.side,p.ink,1.7);face(c,b,f,u+4,8,ww-8,18,p.paper,p.ink);const a=inFace(b,f,u+ww-4,13);oval(c,a[0],a[1],1.5,1.5,p.ink)}
   else windowArt(c,b,f,u,5,ww,29,p,t,b.seed*100+i*6+300,true)
  }
  if(lod>.7)for(let i=1;i<7;i++){const u=hash(b.seed*21+i)*len,z=6+hash(b.seed*51+i)*(h-16);path(c,[inFace(b,f,u,z),inFace(b,f,Math.min(len-1,u+11),z)],p.muted,.65)}
 }
 if(b.shop&&b.seed%5!==4){
  const z=45,d2=d+21
  polygon(c,[iso(x+3,y+d,z+10),iso(x+w-3,y+d,z+10),iso(x+w-3,y+d2,z),iso(x+3,y+d2,z)],b.accent===2?p.yellow:b.accent===1?p.blue:p.paper,p.ink,1.9)
  for(let i=1;i<7;i++){const xx=x+3+(w-6)*i/7;path(c,[iso(xx,y+d,z+10),iso(xx,y+d2,z)],p.paper,2)}
  for(let i=0;i<8;i++){const a=iso(x+3+(w-6)*i/8,y+d2,z),q=iso(x+3+(w-6)*(i+1)/8,y+d2,z);c.beginPath();c.moveTo(...a);c.quadraticCurveTo((a[0]+q[0])/2,(a[1]+q[1])/2+8,...q);c.strokeStyle=p.ink;c.lineWidth=1.8;c.stroke()}
  // A few books, café signs, and plant pots under the striped canvas.
  for(let i=0;i<3;i++){const [px,py]=iso(x+w*.2+i*18,y+d+16,3);polygon(c,[[px-5,py-9],[px+5,py-7],[px+4,py],[px-4,py-2]],p.yellow,p.ink,1);oval(c,px,py-12,5,4,p.paper,p.ink,1)}
 }
}
function drawMiniPerson(c:CanvasRenderingContext2D,p:Palette,seed:number,t:number,walk:number,color:string,dir=1,cheer=0,mood=1,gesture=0){
 const cloth=color==='blue'?p.blue:color==='yellow'?p.yellow:p.paper,coat=seed%6===3,skirt=seed%7===2
 const phase=t*7.5+seed*1.83,stride=Math.sin(phase)*walk,bob=Math.abs(Math.sin(phase))*walk*2+Math.sin(t*1.7+seed*.61)*.35+Math.max(0,Math.sin(t*4.5+seed))*cheer*2.5
 c.save();c.scale(dir,1);c.translate(0,-bob);if(seed===4)c.rotate(-.095*(1-mood));c.lineCap='round';c.lineJoin='round'
 // The outline follows articulated limbs instead of sliding the body as a single sticker.
 const leg=(side:number)=>{const z=side*stride,hip=side*5,knee=hip+z*7,foot=hip+z*12;path(c,[[hip,-22],[knee,-11],[foot,-.5]],p.ink,5.3);path(c,[[foot-1,-.5],[foot+5,-.2]],p.ink,5)}
 leg(-1);leg(1);if(skirt)polygon(c,[[-7,-27],[8,-27],[12,-12],[-12,-12]],p.roof,p.ink,1.6)
 const arm=(side:number)=>{const swing=side*stride,shoulder=side*8,up=side===1?Math.max(cheer,gesture*.49):Math.max(cheer*(seed%3===0?.85:.31),gesture*.17),ex=shoulder+side*(5+up*5),ey=-27+Math.abs(swing)*3-up*19+gesture*Math.sin(t*2.25+seed)*2,hx=ex+side*(3+up*4+gesture*4),hy=ey+5-up*13+swing*5;path(c,[[shoulder,-36],[ex,ey],[hx,hy]],p.ink,6.8);path(c,[[shoulder,-36],[ex,ey],[hx,hy]],cloth,3.7);oval(c,hx,hy,2.65,2.8,p.paper,p.ink,1.2)}
 arm(-1)
 c.beginPath();c.moveTo(-7,-39);c.quadraticCurveTo(-11,-37,-10,-27);c.lineTo(coat?-12:-8,coat?-13:-20);c.quadraticCurveTo(0,coat?-11:-17,coat?12:9,coat?-13:-20);c.lineTo(11,-33);c.quadraticCurveTo(10,-40,4,-40);c.closePath();c.fillStyle=cloth;c.fill();c.strokeStyle=p.ink;c.lineWidth=1.65;c.stroke()
 if(seed%4===0){path(c,[[-8,-39],[5,-21]],p.ink,1.6);polygon(c,[[5,-32],[15,-31],[15,-20],[5,-21]],p.yellow,p.ink,1.5)}
 arm(1)
 // Varied haircuts, blinking eyes, an expressive small face.
 c.save();c.translate(mood<.25?1.8*(.25-mood)*4:0,Math.max(0,.35-mood)*5+gesture*Math.sin(t*2.2+seed)*.7);
 oval(c,-1,-47,11,12,p.ink,p.ink,1)
 if(seed%3===0)oval(c,-10,-48,6,6,p.ink)
 if(seed%3===1)oval(c,-9,-55,6,6,p.ink)
 if(seed%3===2){oval(c,-7,-57,5,5,p.ink);oval(c,1,-58,5,5,p.ink)}
 c.beginPath();c.moveTo(-5,-55);c.quadraticCurveTo(8,-58,9,-48);c.quadraticCurveTo(14,-46,9,-43);c.quadraticCurveTo(7,-36,-2,-37);c.quadraticCurveTo(-8,-39,-8,-46);c.quadraticCurveTo(-13,-46,-11,-50);c.quadraticCurveTo(-8,-50,-7,-48);c.lineTo(-5,-55);c.fillStyle=p.paper;c.fill();c.strokeStyle=p.ink;c.lineWidth=1.5;c.stroke()
 c.beginPath();c.moveTo(-10,-50);c.quadraticCurveTo(-15,-61,-2,-61);c.quadraticCurveTo(8,-62,9,-54);c.quadraticCurveTo(0,-56,-5,-51);c.closePath();c.fillStyle=p.ink;c.fill()
 if((t+seed*.36)%4.1<.105)path(c,[[3,-49],[6,-49]],p.ink,1.1);else oval(c,5,-49,1.1,1.55,p.ink)
 c.beginPath();c.moveTo(4,-43);c.quadraticCurveTo(7,-43+mood*3,9,-44);c.strokeStyle=p.ink;c.lineWidth=1.1;c.stroke()
 if(seed%8===3){oval(c,4,-49,5,3.7,'',p.ink,1.15);path(c,[[-8,-49],[-1,-49]],p.ink,1)}
 if(seed%9===5){polygon(c,[[-12,-53],[-11,-61],[5,-64],[9,-55]],p.blue,p.ink,1.35);path(c,[[-12,-53],[13,-55]],p.ink,2.4)}
 c.restore()
 if(coat){path(c,[[0,-36],[0,-17]],p.ink,1.25);oval(c,3,-27,1,1,p.ink);oval(c,3,-22,1,1,p.ink)}
 c.restore()
}
// Cache compact vector-generated pose frames per resident. Position, depth, and camera
// still update on every rendered frame; only tiny limb/face poses use a staggered cadence.
type PoseTile={canvas:HTMLCanvasElement;ctx:CanvasRenderingContext2D;pose:string}
const poseBanks=new WeakMap<Palette,Map<string,PoseTile>>()
function miniPerson(c:CanvasRenderingContext2D,p:Palette,seed:number,t:number,walk:number,color:string,dir=1,cheer=0,mood=1,gesture=0){
 if(t===0){drawMiniPerson(c,p,seed,t,walk,color,dir,cheer,mood,gesture);return}
 let bank=poseBanks.get(p);if(!bank){bank=new Map();poseBanks.set(p,bank)}
 const key=seed+':'+color,rate=seed===4?24:walk>.15||cheer>.1?14:8
 const offset=hash(seed+41),step=Math.floor(t*rate+offset),qt=t===0?0:(step-offset)/rate
 const qw=Math.round(walk*12)/12,qc=Math.round(cheer*16)/16,qm=Math.round(mood*12)/12,qg=Math.round(gesture*12)/12
 const pose=[rate,step,qw,qc,qm,qg].join(':')
 let tile=bank.get(key)
 if(!tile){
  const canvas=document.createElement('canvas');canvas.width=152;canvas.height=176
  tile={canvas,ctx:canvas.getContext('2d')!,pose:''};bank.set(key,tile)
 }
 if(tile.pose!==pose){
  const ctx=tile.ctx;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,152,176);ctx.setTransform(2,0,0,2,76,158)
  drawMiniPerson(ctx,p,seed,qt,qw,color,1,qc,qm,qg);tile.pose=pose
 }
 c.save();c.scale(dir,1);c.drawImage(tile.canvas,-38,-79,76,88);c.restore()
}
function person(c:CanvasRenderingContext2D,x:number,y:number,p:Palette,seed:number,t:number,walk:number,color:string,dir:number,cheer=0,mood=1,sz=1,gesture=0){
 const [px,py]=iso(x,y);oval(c,px+2,py,12*sz,4.5*sz,p.shadow);c.save();c.translate(px,py);c.scale(sz,sz);miniPerson(c,p,seed,t,walk,color,dir,cheer,mood,gesture);c.restore()
}
function tree(c:CanvasRenderingContext2D,x:number,y:number,p:Palette,t:number,seed:number,r=1){
 const [px,py]=iso(x,y);oval(c,px,py+2,31*r,13*r,p.shadow)
 c.save();c.translate(px,py);c.scale(r,r);c.lineJoin='round';c.lineCap='round'
 path(c,[[0,0],[-1,-36],[-4,-67]],p.ink,7.5)
 path(c,[[-1,-28],[-20,-49],[-29,-63]],p.ink,4.2);path(c,[[0,-42],[20,-59],[30,-74]],p.ink,4.2)
 // Small independent clusters create an engraved, scalloped silhouette.
 const sway=Math.sin(t*.6+seed)*2
 const clusters=[[-23,-67,20],[-13,-86,22],[10,-88,24],[27,-73,21],[2,-64,25],[-32,-51,16],[28,-51,16]]
 for(const [i,[cx,cy,rr]] of clusters.entries()){
  c.beginPath();const n=13;for(let j=0;j<=n;j++){const a=j/n*TAU,rad=rr*(.82+.17*hash(seed+i*31+j)),xx=cx+Math.cos(a)*rad+sway*(1+cy/110),yy=cy+Math.sin(a)*rad; if(j===0)c.moveTo(xx,yy);else{const prev=(j-.5)/n*TAU;c.quadraticCurveTo(cx+Math.cos(prev)*rr*1.08+sway,cy+Math.sin(prev)*rr*1.08,xx,yy)}}c.closePath();c.fillStyle=p.paper;c.fill();c.strokeStyle=p.ink;c.lineWidth=1.8;c.stroke()
  for(let j=0;j<3;j++){const a=hash(seed+i*9+j)*TAU,xx=cx+Math.cos(a)*rr*.53,yy=cy+Math.sin(a)*rr*.53;c.beginPath();c.moveTo(xx-3,yy+2);c.quadraticCurveTo(xx,yy-5,xx+3,yy+1);c.strokeStyle=p.ink;c.lineWidth=1.1;c.stroke()}
 }
 c.restore()
}
function lamp(c:CanvasRenderingContext2D,x:number,y:number,p:Palette,t:number,seed:number,hour:number){
 const [px,py]=iso(x,y),night=lightAt(hour).night
 if(night>.06){const g=c.createRadialGradient(px,py-61,0,px,py-61,38);g.addColorStop(0,'rgba(255,220,108,'+(.28*night*(.95+.05*Math.sin(t+seed)))+')');g.addColorStop(1,'rgba(255,220,108,0)');c.fillStyle=g;c.fillRect(px-38,py-99,76,76)}
 oval(c,px,py,6,3,p.ink);path(c,[[px,py],[px,py-54]],p.ink,2.9)
 polygon(c,[[px-7,py-71],[px+7,py-71],[px+4,py-54],[px-4,py-54]],p.yellow,p.ink,1.7)
 polygon(c,[[px-9,py-71],[px,py-79],[px+9,py-71]],p.ink,'');path(c,[[px,py-71],[px,py-54]],p.ink,1.1)
}
function potted(c:CanvasRenderingContext2D,x:number,y:number,p:Palette,seed:number,t:number){
 const [px,py]=iso(x,y);oval(c,px,py,11,4,p.shadow);polygon(c,[[px-10,py-13],[px+10,py-13],[px+7,py],[px-7,py]],p.paper,p.ink,1.5);oval(c,px,py-13,10,3,p.side,p.ink)
 for(let i=0;i<6;i++){const xx=px+(hash(seed+i)-.5)*24+Math.sin(t*.5+i)*1.3,yy=py-22-hash(seed+i+12)*16;path(c,[[px,py-13],[xx,yy]],p.ink,1.2);oval(c,xx,yy,4.8,4.4,i===1?p.yellow:p.paper,p.ink,1.1)}
}
function bench(c:CanvasRenderingContext2D,x:number,y:number,p:Palette){
 const [a,b]=iso(x,y,11),[d,e]=iso(x+43,y,11),[f,g]=iso(x+43,y+13,11),[h,i]=iso(x,y+13,11)
 path(c,[[a,b+11],[a,b],[a,b-15]],p.ink,2.6);path(c,[[d,e+11],[d,e],[d,e-15]],p.ink,2.6)
 polygon(c,[[a,b],[d,e],[f,g],[h,i]],p.wall,p.ink,1.6);polygon(c,[[a,b-14],[d,e-14],[d,e-5],[a,b-5]],p.wall,p.ink,1.5);path(c,[[f,g],[f,g+11]],p.ink,2.6);path(c,[[h,i],[h,i+11]],p.ink,2.6)
}
function cafe(c:CanvasRenderingContext2D,x:number,y:number,p:Palette,seed:number,t:number){
 // A small gathering, cups with steam, and a wind-animated umbrella.
 person(c,x-18,y-17,p,seed*2+200,t,0,'white',1,0,1,.72,.75*Math.max(0,Math.sin(t*.85+seed)));person(c,x+20,y+10,p,seed*2+201,t,0,seed%2?'yellow':'blue',-1,0,1,.72,.65*Math.max(0,Math.sin(t*.85+seed+Math.PI)))
 const [px,py]=iso(x,y,18);path(c,[[px,py],[px,py+20]],p.ink,2.6);oval(c,px,py,25,12,p.paper,p.ink,1.7)
 for(const side of [-1,1]){const xx=px+side*9;oval(c,xx,py-1,4,2.2,p.yellow,p.ink,1);c.beginPath();c.moveTo(xx-3,py-2);c.lineTo(xx-2,py+2);c.quadraticCurveTo(xx,py+5,xx+3,py+2);c.lineTo(xx+4,py-2);c.strokeStyle=p.ink;c.lineWidth=1;c.stroke();for(let i=0;i<2;i++){const a=(t*.42+i*.5+seed*.1)%1;c.globalAlpha=(1-a)*.55;c.beginPath();c.moveTo(xx,py-5-a*17);c.quadraticCurveTo(xx+5,py-12-a*17,xx+1,py-16-a*17);c.strokeStyle=p.ink;c.lineWidth=.9;c.stroke();c.globalAlpha=1}}
 const [ux,uy]=iso(x,y,59),wind=Math.sin(t*.6+seed)*1.4
 path(c,[[px,py],[ux+wind,uy-7]],p.ink,2)
 oval(c,ux+wind,uy,38,15,seed%3===0?p.blue:p.paper,p.ink,1.8)
 polygon(c,[[ux-38+wind,uy],[ux+wind,uy-22],[ux+38+wind,uy],[ux+wind,uy+12]],seed%3===0?p.blue:p.paper,p.ink,1.6)
 path(c,[[ux+wind,uy-22],[ux-13+wind,uy+10]],p.ink,1.2);path(c,[[ux+wind,uy-22],[ux+13+wind,uy+10]],p.ink,1.2)
}
function fountain(c:CanvasRenderingContext2D,x:number,y:number,p:Palette,t:number){
 const [px,py]=iso(x,y);oval(c,px,py+3,86,40,p.shadow);oval(c,px,py,82,35,p.stone,p.ink,2.3)
 oval(c,px,py-8,82,35,p.wall,p.ink,2);oval(c,px,py-8,70,27,p.water,p.ink,1.6)
 for(let i=0;i<5;i++){const f=(t*.25+i*.2)%1;c.globalAlpha=(1-f)*.65;oval(c,px,py-9,12+57*f,5+20*f,'',p.blue,.85);c.globalAlpha=1}
 polygon(c,[[px-13,py-13],[px+13,py-13],[px+7,py-46],[px-7,py-46]],p.wall,p.ink,1.7);oval(c,px,py-49,26,8,p.wall,p.ink,1.9);oval(c,px,py-52,23,6,p.water,p.ink,1.4)
 path(c,[[px,py-52],[px,py-76]],p.ink,2.6)
 for(let i=0;i<12;i++){const f=(t*.7+i/12)%1,s=i%2?1:-1,xx=px+s*(8+f*32),yy=py-75-16*Math.sin(f*Math.PI)+f*65;oval(c,xx,yy,1.6,2.3,p.blue)}
 for(const side of [-1,1]){c.beginPath();c.moveTo(px,py-76);c.quadraticCurveTo(px+side*28,py-105,px+side*44,py-14);c.strokeStyle=p.blue;c.lineWidth=1.2;c.stroke()}
}
function dog(c:CanvasRenderingContext2D,x:number,y:number,p:Palette,t:number){
 const [px,py]=iso(x,y);c.save();c.translate(px,py)
 oval(c,0,0,12,4,p.shadow);const run=Math.sin(t*9)*2
 for(let i=0;i<4;i++){const xx=-8+i*5;path(c,[[xx,-9],[xx+run*(i%2===0?1:-1),-2]],p.ink,2.5)}
 oval(c,-2,-12,11,7,p.paper,p.ink,1.7);oval(c,8,-17,6,6,p.paper,p.ink,1.55);oval(c,11,-16,2.5,2.5,p.ink);oval(c,5,-21,3,4,p.ink)
 c.beginPath();c.moveTo(-12,-13);c.quadraticCurveTo(-22,-16+Math.sin(t*5)*4,-17,-23+Math.cos(t*5)*4);c.strokeStyle=p.ink;c.lineWidth=2;c.stroke();c.restore()
}
function musician(c:CanvasRenderingContext2D,x:number,y:number,p:Palette,t:number){
 const [px,py]=iso(x,y);person(c,x,y,p,29,t,0,'white',1,0,1,.88)
 c.save();c.translate(px,py);oval(c,8,-22,10,8,p.yellow,p.ink,1.5);oval(c,12,-22,4,4,p.ink);path(c,[[13,-23],[29,-32]],p.ink,3.3);path(c,[[1,-27],[10+Math.sin(t*5)*4,-20]],p.paper,3);oval(c,-9,11,15,5,p.ink);oval(c,-9,9,13,3.5,p.side,p.ink,1)
 for(let i=0;i<3;i++){const f=(t*.27+i*.33)%1,xx=26+f*14,yy=-42-f*28;c.globalAlpha=Math.sin(f*Math.PI)*.6;oval(c,xx,yy,2.5,1.7,p.ink);path(c,[[xx+2,yy],[xx+2,yy-9],[xx+7,yy-8]],p.ink,1.2)}c.globalAlpha=1;c.restore()
}
function bicycle(c:CanvasRenderingContext2D,x:number,y:number,p:Palette,t:number){
 const [px,py]=iso(x,y);c.save();c.translate(px,py);c.scale(.83,.83);oval(c,0,0,29,4,p.shadow)
 for(const xx of [-17,20]){oval(c,xx,-12,11,11,p.paper,p.ink,1.8);for(let j=0;j<6;j++){const a=j*TAU/6+t*5;path(c,[[xx,-12],[xx+Math.cos(a)*10,-12+Math.sin(a)*10]],p.ink,.7)}}
 path(c,[[-17,-12],[-3,-33],[7,-12],[-17,-12],[20,-12],[11,-32],[7,-35]],p.blue,2.6)
 c.save();c.translate(0,-19);c.scale(.72,.72);miniPerson(c,p,42,t,1,'yellow',1);c.restore();c.restore()
}
function tram(c:CanvasRenderingContext2D,x:number,y:number,p:Palette,t:number){
 const w=105,d=53,h=48,xx=x-w/2,yy=y-d/2
 rect(c,xx+4,yy+4,w,d,p,p.shadow)
 polygon(c,[iso(xx,yy+d,3),iso(xx+w,yy+d,3),iso(xx+w,yy+d,h),iso(xx,yy+d,h)],p.blue,p.ink,2.2)
 polygon(c,[iso(xx+w,yy,3),iso(xx+w,yy+d,3),iso(xx+w,yy+d,h),iso(xx+w,yy,h)],p.blue,p.ink,2.2)
 polygon(c,[iso(xx,yy,h),iso(xx+w,yy,h),iso(xx+w,yy+d,h),iso(xx,yy+d,h)],p.paper,p.ink,2.2)
 const b={x:xx,y:yy,w,d,h,style:0,seed:89,accent:0,shop:false}
 for(let i=0;i<4;i++)windowArt(c,b,'front',6+i*25,20,20,21,p,t,101+i,true)
 face(c,b,'side',8,16,37,27,p.window,p.ink,1.6)
 for(const q of [12,w-15]){const a=iso(xx+q,yy+d,4);oval(c,a[0],a[1]+3,6,6,p.ink)}
 for(const q of [10,d-8]){const a=iso(xx+w,yy+q,10);oval(c,a[0],a[1],3.5,3.5,p.yellow,p.ink)}
 path(c,[iso(xx+31,yy+12,h+1),iso(xx+51,yy+27,h+12),iso(xx+68,yy+12,h+1)],p.ink,2)
}

const trees: {x:number;y:number;r:number;s:number}[]=[...treeAtPlaceholder]
const treeAt=(x:number,y:number,r:number,s:number)=>trees.push({x,y,r,s})
for(let i=0;i<12;i++){const x=-940+i*79;treeAt(x,-85,.66+hash(i)*.26,70+i);if(i%2===0)treeAt(x+35,88,.71,120+i)}
for(const [i,[x,y,r]] of [[-15,-216,1],[60,-207,1.08],[180,-211,.9],[321,-223,1.1],[450,-212,.92],[470,-110,.9],[475,198,1],[408,264,.93],[239,283,1.07],[75,265,.95],[-45,250,.85],[-65,155,.68],[680,-350,1.2],[684,230,1.0],[763,290,1],[-560,288,1],[-840,291,1.1],[-370,287,.9],[-850,-307,.9],[-511,-322,.95],[-201,-331,1.1]] .entries())treeAt(x,y,r,200+i)
for(const y of [-730,-300,464,620])for(let x=-990;x<960;x+=145)if(hash(x+y)>.35)treeAt(x,y,.65+hash(x+y+5)*.33,Math.round(x+y+2000))

export class CityEngine{
 canvas=document.createElement('canvas')
 private ctx:CanvasRenderingContext2D
 private raf=0;private observer?:ResizeObserver;private destroyed=false
 private intro=0;private progress=0;private target=0;private time=0;private last=0;private width=1;private height=1;private dpr=1;private hour=localHour();private clockSample=0
 private center:V=[0,0];private zoom=1;private offset:V=[0,0];private p:Palette=palette(this.hour)
 private lastRender=0;private renderCost=14;private frameInterval=33;private paintedProgress=0
 private buildingCache=new Map<number,{canvas:HTMLCanvasElement;left:number;top:number;width:number;height:number;quality:number}>()
 private treeCache=new Map<number,HTMLCanvasElement>()
 private groundTile?:{canvas:HTMLCanvasElement;q:number}
 private qualityScale=1;private slowFrames=0;private lastScaleChange=0;private adaptive=new URLSearchParams(location.search).get('quality')!=='high'
 private debug=new URLSearchParams(location.search).has('debug')
 private previousVoiceProgress=-1;private previousVoiceIntro=-1;private previousVoiceHour=-1;private previousVoiceWidth=0
 private host:HTMLElement;private paint:(f:Frame)=>void;private reduced:boolean
 constructor(host:HTMLElement,paint:(f:Frame)=>void,reduced:boolean){this.host=host;this.paint=paint;this.reduced=reduced;this.ctx=this.canvas.getContext('2d',{alpha:false})!;if(!this.ctx)throw new Error('Canvas 2D is unavailable')}
 async init(){this.host.appendChild(this.canvas);this.canvas.setAttribute('aria-hidden','true');this.canvas.dataset.renderer='live-vector';this.canvas.dataset.revision='r4';this.canvas.dataset.motion=this.reduced?'reduced':'on';this.observer=new ResizeObserver(()=>{if(this.resize())this.render()});this.observer.observe(this.host);this.resize();this.render();this.raf=requestAnimationFrame(this.tick)}
 enableAmbient(){this.reduced=false;this.last=performance.now();this.canvas.dataset.motion='on'}
 setIntro(v:number){this.intro=clamp(v);if(this.intro>=1&&this.reduced)this.render()}
 setProgress(v:number){this.target=clamp(v);if(this.reduced&&this.progress!==this.target){this.progress=this.target;this.render()}}
 capture(){return this.canvas}
 private resize(){
  const w=Math.max(1,this.host.clientWidth),h=Math.max(1,this.host.clientHeight),mobile=w/h<.85
  // Constrain high-DPI raster work, rather than reducing the number of living details.
  const dpr=Math.max(.72,Math.min(devicePixelRatio||1,mobile?1.4:1.55,Math.sqrt((mobile?1.05e6:2.25e6)/(w*h)))*this.qualityScale)
  if(this.width===w&&this.height===h&&this.dpr===dpr&&this.canvas.width===Math.round(w*dpr))return false
  if((this.width/this.height<.85)!==mobile)this.groundTile=undefined
  this.width=w;this.height=h;this.dpr=dpr;this.canvas.width=Math.round(w*dpr);this.canvas.height=Math.round(h*dpr)
  this.canvas.style.width=w+'px';this.canvas.style.height=h+'px';this.previousVoiceWidth=0
  if(this.debug)this.canvas.dataset.pixelScale=dpr.toFixed(2)
  return true
 }
 private tick=(now:number)=>{
  if(this.destroyed)return
  const elapsed=this.last?Math.min(.5,(now-this.last)/1000):0;this.last=now
  if(this.intro<.97||document.hidden){this.raf=requestAnimationFrame(this.tick);return}
  // Ambient life runs on wall-clock time, independent of scroll and camera smoothing.
  if(!this.reduced)this.time+=elapsed
  const old=this.progress;this.progress=this.reduced?this.target:lerp(old,this.target,1-Math.exp(-Math.max(elapsed,.015)*11))
  if(Math.abs(this.target-this.progress)<.00015)this.progress=this.target
  let lightChanged=false
  if(now-this.clockSample>2000){const hour=localHour();if(hour!==this.hour){this.hour=hour;this.p=palette(this.hour);this.buildingCache.clear();this.treeCache.clear();this.groundTile=undefined;lightChanged=true}this.clockSample=now}
  if(this.reduced&&!lightChanged){this.raf=requestAnimationFrame(this.tick);return}
  const moving=Math.abs(this.target-this.progress)>.0002||Math.abs(this.paintedProgress-this.progress)>.0002
  const frameBudget=Math.max(moving?0:31,Math.min(50,this.renderCost*1.15))
  if(now-this.lastRender>=frameBudget||lightChanged){
   // Use end-to-end draw cadence, not just CPU command submission cost.
   this.slowFrames=this.frameInterval>54?this.slowFrames+1:Math.max(0,this.slowFrames-2)
   if(this.adaptive&&this.slowFrames>11&&this.qualityScale>.73&&this.dpr>.76&&now-this.lastScaleChange>1800){
    this.qualityScale=Math.max(.72,this.qualityScale*.86);this.slowFrames=0;this.lastScaleChange=now;this.resize()
   }
   const start=performance.now();this.render(Math.min(1,Math.abs(heroTravel(this.progress)-heroTravel(this.paintedProgress))*1300))
   this.renderCost=lerp(this.renderCost,performance.now()-start,.17);this.frameInterval=lerp(this.frameInterval,Math.min(250,Math.max(1,now-this.lastRender)),.15);this.lastRender=now;this.paintedProgress=this.progress
   if(this.debug){this.canvas.dataset.renderMs=this.renderCost.toFixed(2);this.canvas.dataset.drawHz=(1000/this.frameInterval).toFixed(1)}
  }
  this.raf=requestAnimationFrame(this.tick)
 }
 private worldToScreen(x:number,y:number,z=0):V{const a=iso(x,y,z);return[a[0]*this.zoom+this.offset[0],a[1]*this.zoom+this.offset[1]]}
 private visible(x:number,y:number,r=160){const [px,py]=this.worldToScreen(x,y);return px>-r*this.zoom&&px<this.width+r*this.zoom&&py>-r*this.zoom&&py<this.height+r*this.zoom}
 private camera(v:number,hero:Point){
  const mobile=this.width/this.height<.85,base=mobile?Math.max(.67,this.width/570):Math.max(.72,Math.min(this.width/1220,this.height/790))
  const approach=smooth(0,.17,v),open=smooth(.49,.64,v),ending=smooth(.76,1,v)
  const tension=smooth(.13,.24,v)*(1-smooth(.46,.57,v))
  // The alley is a close conversational frame; then the lens opens into the very same square.
  const overall=iso(-45,18,62),heroFocus=iso(hero.x+lerp(42,94,open),hero.y-lerp(18,0,open),lerp(52,72,open)),plaza=iso(235,44,70)
  let sx=0,sy=0,weight=0
  for(const cue of cues){
   if(cue.kind==='cheer')continue
   const a=smooth(cue.start-.025,cue.start+.02,v)*(1-smooth(cue.end-.035,cue.end+.015,v))
   if(a>.001){const q=iso(cue.at.x,cue.at.y,42);sx+=q[0]*a;sy+=q[1]*a;weight+=a}
  }
  const blend=Math.min(.58,weight*(mobile?.58:.39)),focus=[lerp(heroFocus[0],weight?sx/weight:heroFocus[0],blend),lerp(heroFocus[1],weight?sy/weight:heroFocus[1],blend)]
  this.center=[lerp(overall[0],lerp(focus[0],plaza[0],ending*.98),approach),lerp(overall[1],lerp(focus[1],plaza[1],ending*.98),approach)]
  this.zoom=base*lerp(mobile?.75:.73,lerp(mobile?1.64:1.83,mobile?.97:1.06,open),approach)*(1-ending*.19)*(1+tension*.045)
  this.offset=[this.width*.5-this.center[0]*this.zoom,this.height*(.47+approach*.07)-this.center[1]*this.zoom]
 }
 private livingTree(c:CanvasRenderingContext2D,tr:{x:number;y:number;r:number;s:number},t:number){
  // Keep the crown vector tile separate; it rocks in wind around its rooted trunk.
  let tile=this.treeCache.get(tr.s)
  if(!tile){const q=1.75;tile=document.createElement('canvas');tile.width=Math.ceil(152*q);tile.height=Math.ceil(148*q);const tc=tile.getContext('2d')!;tc.setTransform(q,0,0,q,76*q,126*q);tree(tc,0,0,this.p,0,tr.s);this.treeCache.set(tr.s,tile)}
  const [px,py]=iso(tr.x,tr.y);c.save();c.translate(px,py);c.scale(tr.r,tr.r);c.rotate(Math.sin(t*.6+tr.s)*.018);c.drawImage(tile,-76,-126,152,148);c.restore()
 }
 private architecture(c:CanvasRenderingContext2D,b:Building,t:number){
  // Cache each building's static vector paths separately at the current pixel density.
  // The world never becomes a single flattened plate; inhabitants, awnings and roofs remain live.
  const p=this.p,quality=Math.min(1.65,Math.max(1.25,this.dpr*1.05))
  let tile=this.buildingCache.get(b.seed)
  if(!tile||tile.quality<quality){
   const {x,y,w,d,h}=b,topHeight=h+(b.seed===21?124:60),points=[iso(x,y),iso(x+w+36,y+15),iso(x+w+36,y+d+36),iso(x,y+d+30),iso(x,y,topHeight),iso(x+w,y,topHeight),iso(x+w,y+d,topHeight),iso(x,y+d,topHeight)]
   const left=Math.floor(Math.min(...points.map(v=>v[0]))-14),right=Math.ceil(Math.max(...points.map(v=>v[0]))+14),top=Math.floor(Math.min(...points.map(v=>v[1]))-8),bottom=Math.ceil(Math.max(...points.map(v=>v[1]))+12)
   const canvas=document.createElement('canvas'),width=right-left,height=bottom-top;canvas.width=Math.ceil(width*quality);canvas.height=Math.ceil(height*quality)
   const ctx=canvas.getContext('2d')!;ctx.setTransform(quality,0,0,quality,-left*quality,-top*quality);ctx.lineJoin='round';ctx.lineCap='round';drawBuilding(ctx,b,p,0,1);roofArtDetails(ctx,b,p);cutaway(ctx,b,p)
   tile={canvas,left,top,width,height,quality};this.buildingCache.set(b.seed,tile)
  }
  c.drawImage(tile.canvas,tile.left,tile.top,tile.width,tile.height)
  // Front-room inhabitants, rooftop gardens and the clock tower are part of the live geometry.
  roofResident(c,b,p,t);roomResidents(c,b,p,t)
  if(b.shop&&this.zoom>.73&&b.seed%2===0&&!curvedIds.has(b.seed)){
   const count=Math.max(2,Math.floor(b.w/(b.style===0?47:b.style===2?38:32))),n=Math.max(2,count-1),cw=b.w/n,u=cw+5
   // Keep the motion inside the shop's actual window rather than drawing over its awning.
   const [px,py]=inFace(b,'front',u+(cw-10)*.52,11)
   c.save();c.translate(px,py);c.scale(.24,.24);miniPerson(c,p,b.seed+3000,t,.12,'yellow',1);c.restore()
  }
 }
 private drawGround(c:CanvasRenderingContext2D,p:Palette){
  // Continuous block grid, paving on an actual plane; foreground and background meet naturally.
  rect(c,-1210,-950,2300,1990,p,p.ground)
  for(const y of [-720,-320,303,465,635]){rect(c,-1170,y-26,2230,52,p,p.stone);for(const dy of [-26,26])path(c,[iso(-1170,y+dy),iso(1060,y+dy)],p.muted,1.2)}
  for(const x of [-1002,-58,704,971]){rect(c,x-27,-900,54,1860,p,p.stone);for(const dx of [-27,27])path(c,[iso(x+dx,-900),iso(x+dx,960)],p.muted,1)}
  rect(c,-1100,-70,1025,140,p,p.stone,0,p.ink)
  polygon(c,[iso(-1100,-70),iso(-78,-70),iso(-78,-44),iso(-235,12),iso(-560,30),iso(-1100,43)],p.shadow,'')
  polygon(c,[iso(-1100,-70),iso(-105,-70),iso(-165,-24),iso(-1100,-2)],p.shadow,'')
  for(let x=-1090;x<-70;x+=39){for(let y=-70;y<70;y+=23){const a=x+((Math.floor((y+70)/23)%2)*19);path(c,[iso(a,y),iso(a,y+23)],p.muted,.65)}}
  for(let y=-47;y<70;y+=23)path(c,[iso(-1100,y),iso(-75,y)],p.muted,.65)
  for(const y of [-77,77])path(c,[iso(-1090,y),iso(-73,y)],p.ink,1.8)
  for(const x of [-790,-525,-265,-105])for(let i=0;i<5;i++)rect(c,x-9,-39+i*17,19,9,p,p.paper,0,p.muted)
  rect(c,-82,-232,590,487,p,p.stone,0,p.ink)
  // Square with engraved diamond paving; visible around the fountain.
  for(let x=-82;x<508;x+=53)path(c,[iso(x,-232),iso(x,255)],p.muted,.72)
  for(let y=-232;y<255;y+=39)path(c,[iso(-82,y),iso(508,y)],p.muted,.72)
  for(const [x,y,ww,dd] of [[-38,-230,96,39],[356,-230,93,37],[431,175,68,64],[1,189,75,57]]){rect(c,x,y,ww,dd,p,p.ground,0,p.ink);for(let i=0;i<8;i++){const q=iso(x+9+hash(x+y+i)*Math.max(1,ww-18),y+7+hash(x-y+i)*Math.max(1,dd-14));oval(c,q[0],q[1],3,2,i%5===0?p.yellow:p.paper,p.ink,.7)}}
  const [cx,cy]=iso(250,3)
  for(const r of [132,143,158])oval(c,cx,cy,r*1.225,r*.65,'',p.muted,.85)
  // A canal and stone bridge, both in the same map.
  rect(c,693,-850,81,1870,p,p.water,0,p.ink)

  rect(c,675,-58,117,101,p,p.stone,5,p.ink)
  for(let i=0;i<5;i++)path(c,[iso(675+i*23,-58,5),iso(675+i*23,43,5)],p.muted,1)
  for(const y of [-58,43]){path(c,[iso(675,y,17),iso(792,y,17)],p.ink,3);for(let x=675;x<=792;x+=19)path(c,[iso(x,y,5),iso(x,y,17)],p.ink,1.65)}
  // Tram tracks and a small garden.
  for(const y of [440,462]){path(c,[iso(-1150,y),iso(1040,y)],p.muted,2);path(c,[iso(-1150,y+3),iso(1040,y+3)],p.paper,1)}
  for(let x=-1120;x<1030;x+=30)path(c,[iso(x,437),iso(x,469)],p.muted,1)
 }
 private ground(c:CanvasRenderingContext2D,p:Palette,t:number){
  // One runtime-generated terrain surface; only the visible crop is composited.
  // Water is still live. Buildings/people retain individual depth and occlusion.
  const left=-2010,top=-1030,right=1800,bottom=1030,q=this.width/this.height<.85?.8:1
  if(!this.groundTile){
   const tile=document.createElement('canvas');tile.width=Math.ceil((right-left)*q);tile.height=Math.ceil((bottom-top)*q)
   const ctx=tile.getContext('2d')!;ctx.setTransform(q,0,0,q,-left*q,-top*q);ctx.lineJoin='round';ctx.lineCap='round';this.drawGround(ctx,p);this.groundTile={canvas:tile,q}
  }
  const tile=this.groundTile,k=tile.q,l=Math.max(left,-this.offset[0]/this.zoom-2),r=Math.min(right,(this.width-this.offset[0])/this.zoom+2),u=Math.max(top,-this.offset[1]/this.zoom-2),b=Math.min(bottom,(this.height-this.offset[1])/this.zoom+2)
  if(r>l&&b>u)c.drawImage(tile.canvas,(l-left)*k,(u-top)*k,(r-l)*k,(b-u)*k,l,u,r-l,b-u)
  // Avoid painting over the stone bridge.
  for(let i=0;i<40;i++){const x=700+hash(i+14)*60,y=-850+((i*47+t*14)%1820)
   if(y>-69&&y<56||!this.visible(x,y,20))continue
   const a=iso(x,y);path(c,[[a[0]-9,a[1]],[a[0]+9,a[1]-2]],p.paper,1.15)
  }
 }
 private render(walk=0){
  if(this.destroyed)return
  const v=this.progress,t=this.time,p=this.p,c=this.ctx
  const heroT=heroTravel(v),hero=route(heroPath,heroT),heroNext=route(heroPath,Math.min(1,heroT+.004))
  this.camera(v,hero)
  c.setTransform(this.dpr,0,0,this.dpr,0,0);c.fillStyle=p.paper;c.fillRect(0,0,this.width,this.height)
  c.translate(...this.offset);c.scale(this.zoom,this.zoom);c.lineJoin='round';c.lineCap='round'
  this.ground(c,p,t)
  const items:Entity[]=[]
  const add=(x:number,y:number,r:number,draw:()=>void,depth=x+y)=>{if(this.visible(x,y,r))items.push({depth,draw})}
  for(const b of buildings)add(b.x+b.w/2,b.y+b.d/2,Math.max(b.h+90,250),()=>this.architecture(c,b,t),b.x+b.y+b.w+b.d)
  for(const tr of trees)add(tr.x,tr.y,100,()=>this.livingTree(c,tr,t))
  for(let i=0;i<13;i++){const x=-1020+i*79,y=i%2===0?-62:65;add(x,y,90,()=>lamp(c,x,y,p,t,i,this.hour))}
  for(let i=0;i<7;i++){const a=i*TAU/7,x=241+Math.cos(a)*245,y=6+Math.sin(a)*209;add(x,y,85,()=>lamp(c,x,y,p,t,30+i,this.hour))}
  for(let i=0;i<11;i++){const x=-944+i*89,y=i%2?-76:79;add(x,y,55,()=>potted(c,x,y,p,i,t))}
  for(const [x,y] of [[-890,87],[-550,-75],[-230,78],[-15,-187],[130,236],[394,218],[440,-182],[630,225]])add(x,y,70,()=>bench(c,x,y,p))
  for(const [i,[x,y]] of [[-690,-94],[-366,-95],[-128,-88],[15,-181],[97,-190],[441,-182],[453,205],[54,227],[490,112]].entries())add(x,y,95,()=>cafe(c,x,y,p,i+17,t))
  add(246,-24,120,()=>fountain(c,246,-24,p,t),222)
  add(116,-163,80,()=>musician(c,116,-163,p,t))
  const dogX=388+Math.sin(t*.045)*48,dogY=218+Math.cos(t*.045)*13;add(dogX,dogY,85,()=>{person(c,dogX-22,dogY+8,p,23,t,.45,'white',1,0,1,.89);dog(c,dogX+12,dogY-7,p,t)})
  // Walkers cross the lane, stop beside a window, and turn along different sidewalks.
  let ambientSignature=''
  const spots:{id:string;x:number;y:number;r:number;color:string}[]=[]
  const track=(id:string,q:Point,color:string,size:number)=>{
   if(!this.debug||!this.visible(q.x,q.y,5))return
   ambientSignature+=id+':'+q.x.toFixed(2)+','+q.y.toFixed(2)+';'
   if(color==='white')return
   const [x,y]=this.worldToScreen(q.x,q.y,30*size)
   if(x>14&&x<this.width-14&&y>14&&y<this.height-14)spots.push({id,x,y,r:Math.max(6,11*size*this.zoom),color})
  }
  for(let i=0;i<16;i++){
   const q=walkCircuit(alleyLoops[i%alleyLoops.length],t,23+hash(i+13)*13,i*3+7)
   const color=i%4===0?'blue':i%5===0?'yellow':'white',size=.88+hash(i+64)*.15
   track(String(i),q,color,size)
   add(q.x,q.y,70,()=>person(c,q.x,q.y,p,60+i,t,q.walk,color,q.dir,0,.85,size,(1-q.walk)*.4))
  }
  for(let i=0;i<8;i++){
   const q=walkCircuit(plazaLoops[i%plazaLoops.length],t,23+hash(i+861)*14,i*4+32)
   const color=i%3===0?'yellow':i%4===1?'blue':'white',size=.98
   track('p'+i,q,color,size)
   add(q.x,q.y,80,()=>person(c,q.x,q.y,p,80+i,t,q.walk,color,q.dir,0,.9,size,(1-q.walk)*.45))
  }
  for(const [i,d] of doubts.entries()){
   const cue=cues[i],talk=smooth(cue.start,cue.start+.025,v)*(1-smooth(cue.end-.02,cue.end,v))
   add(d.x,d.y,72,()=>person(c,d.x,d.y,p,31+i,t,0,i%2?'white':'blue',i%2?-1:1,0,.04,.94,.16+.63*talk*(.6+.4*Math.sin(t*2.4+i))))
  }
  const greeters=[witness,returningFriend,...crowd]
  const actorPositions=new Map<string,Point>()
  for(const [i,d] of greeters.entries()){
   const pos=greetingPose(d,v),response=smooth(d.at,d.at+.035,v)
   actorPositions.set(i===0?'witness':i===1?'friend':'c'+(i-2),pos)
   const lift=response*(.66+.32*Math.sin(t*2.7+d.seed)),step=smooth(d.at-.075,d.at-.04,v)*(1-smooth(d.at+.065,d.at+.105,v))
   const dir=(305-pos.x)-(95-pos.y)>0?1:-1
   add(pos.x,pos.y,90,()=>person(c,pos.x,pos.y,p,d.seed+4000,t,walk*step,d.color,dir,Math.max(0,lift),.76+.24*response,i===0?1.16:1.05,.28+.30*Math.max(0,Math.sin(t*.8+d.seed))))
  }
  if(this.debug){this.canvas.dataset.ambient=ambientSignature;this.canvas.dataset.hero=hero.x.toFixed(2)+','+hero.y.toFixed(2);this.canvas.dataset.greeters=[...actorPositions.values()].map(q=>q.x.toFixed(1)+','+q.y.toFixed(1)).join(';');this.canvas.dataset.zoom=this.zoom.toFixed(3);this.canvas.dataset.actorSpots=JSON.stringify(spots)}
  const bikePhase=(t*.026+.22)%1,bx=-1050+bikePhase*920;add(bx,-28,80,()=>bicycle(c,bx,-28,p,t))
  const trX=-1150+((t*29+850)%2190);add(trX,450,135,()=>tram(c,trX,450,p,t))
  add(hero.x,hero.y,100,()=>person(c,hero.x,hero.y,p,4,t,walk*(1-.38*smooth(.16,.3,v)*(1-smooth(.49,.57,v))),'blue',(v>.57&&v<.63)?-1:heroNext.x-heroNext.y>=hero.x-hero.y?1:-1,.54*smooth(.61,.70,v)*(1-smooth(.86,1,v)),lerp(.07,1,smooth(.52,.72,v)),1.15),hero.x+hero.y+.3)
  items.sort((a,b)=>a.depth-b.depth);for(const e of items)e.draw()
  // Fine living details above the geometry: birds, a few windblown petals and drawn movement lines.
  for(let i=0;i<9;i++){const f=(t*.036+i/9)%1,x=-880+f*1520,y=-350+hash(i+22)*530,z=220+hash(i+62)*55;if(!this.visible(x,y,300))continue;const [px,py]=iso(x,y,z),flap=3+Math.sin(t*6+i)*2;c.beginPath();c.moveTo(px-8,py-flap);c.quadraticCurveTo(px-3,py-flap-1,px,py);c.quadraticCurveTo(px+4,py-flap-1,px+8,py-flap);c.strokeStyle=p.ink;c.lineWidth=1.5;c.stroke()}
  for(let i=0;i<18;i++){const f=(t*.08+hash(i))%1,tr=trees[i*3%trees.length];if(!this.visible(tr.x,tr.y,100))continue;const a=iso(tr.x+Math.sin(f*5+i)*20+f*29,tr.y+f*2,70*tr.r*(1-f));c.globalAlpha=Math.sin(f*Math.PI)*.65;oval(c,a[0],a[1],2.7,1.4,p.paper,p.ink,.9);c.globalAlpha=1}
  // All DOM callouts track actual world positions, not screen percentages.
  if(this.previousVoiceProgress!==v||this.previousVoiceIntro!==this.intro||this.previousVoiceHour!==this.hour||this.previousVoiceWidth!==this.width){
   const voices=cues.map(cue=>{const at=actorPositions.get(cue.id)||cue.at,[x,y]=this.worldToScreen(at.x,at.y,66),a=smooth(cue.start,cue.start+.027,v)*(1-smooth(cue.end-.03,cue.end,v))*smooth(.65,1,this.intro);const visibility=smooth(-35,20,x)*(1-smooth(this.width-20,this.width+35,x));return{cue,x,y,alpha:a*visibility*(1-smooth(.925,.963,v))}})
   this.paint({intro:this.intro,progress:v,hour:this.hour,final:smooth(.92,.995,v),voices})
   this.previousVoiceProgress=v;this.previousVoiceIntro=this.intro;this.previousVoiceHour=this.hour;this.previousVoiceWidth=this.width
  }

 }
 destroy(){this.destroyed=true;cancelAnimationFrame(this.raf);this.observer?.disconnect();this.buildingCache.clear();this.treeCache.clear();this.groundTile=undefined;this.canvas.remove()}
}
