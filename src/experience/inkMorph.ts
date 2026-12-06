import {clamp,lerp,smooth} from './story'
type InkPoint={x:number;y:number;dark:number;group:number}
type Grain={sx:number;sy:number;x:number;y:number;curve:number;delay:number;phase:number;group:number;weight:number}
const random=(n:number)=>{const s=Math.sin(n*75.127+21.375)*47236.43;return s-Math.floor(s)}
const source=(article:HTMLElement,w:number,h:number)=>{
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const c=canvas.getContext('2d',{willReadFrequently:true})!,root=article.getBoundingClientRect()
 c.fillStyle='#222';c.textAlign='left';c.textBaseline='alphabetic'
 for(const ch of article.querySelectorAll<HTMLElement>('.title-char')){
  const b=ch.getBoundingClientRect(),css=getComputedStyle(ch)
  c.font=css.fontWeight+' '+css.fontSize+' '+css.fontFamily
  const m=c.measureText(ch.textContent||''),ascent=m.fontBoundingBoxAscent||parseFloat(css.fontSize)*.85,descent=m.fontBoundingBoxDescent||parseFloat(css.fontSize)*.15
  c.fillText(ch.textContent||'',b.left-root.left,b.top-root.top+(b.height-ascent-descent)*.5+ascent)
 }
 const d=c.getImageData(0,0,w,h).data,points:InkPoint[]=[]
 for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){const i=(y*w+x)*4;if(d[i+3]>80)points.push({x,y,dark:d[i+3]/255,group:0})}
 if(points.length<10){const b=article.querySelector('h1')!.getBoundingClientRect();for(let y=b.top-root.top+8;y<b.bottom-root.top;y+=5)for(let x=b.left-root.left+5;x<b.right-root.left;x+=5)if(random(x+y)>.55)points.push({x,y,dark:1,group:0})}
 return points
}
const target=(scene:HTMLCanvasElement,w:number,h:number)=>{
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const c=canvas.getContext('2d',{willReadFrequently:true})!
 c.drawImage(scene,0,0,w,h)
 const d=c.getImageData(0,0,w,h).data,points:InkPoint[]=[],step=Math.max(2,Math.round(Math.sqrt(w*h/95000)))
 for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){const i=(y*w+x)*4,r=d[i],g=d[i+1],b=d[i+2],light=r*.2126+g*.7152+b*.0722
  const blue=b-r>30&&b-g>12,yellow=r-b>45&&g-b>22,dark=clamp(1-light/255)
  if(light<170||blue||yellow||(light<213&&random(i)>.91)){
   points.push({x,y,dark:Math.max(.32,dark),group:blue?1:yellow?2:light<120?0:3})
  }
 }
 const max=w<600?9500:21000
 return {points:points.length>max?points.filter((_,i)=>Math.floor(i*max/points.length)!==Math.floor((i-1)*max/points.length)):points,step}
}
const ordering=(p:InkPoint,q:InkPoint)=>Math.floor(p.x/12)-Math.floor(q.x/12)||p.y-q.y
// Each glyph grain lives in a vertex buffer. The GPU computes its flight and final ink colour.
class GrainGPU{
 private gl:WebGL2RenderingContext;private program:WebGLProgram;private buffer:WebGLBuffer;private count:number;private progress:WebGLUniformLocation
 constructor(gl:WebGL2RenderingContext,grains:Grain[],w:number,h:number,dpr:number,step:number){
  this.gl=gl;this.count=grains.length
  const vs=`#version 300 es
  precision highp float;
  layout(location=0) in vec2 aFrom;
  layout(location=1) in vec2 aTo;
  layout(location=2) in vec4 aMotion;
  layout(location=3) in float aWeight;
  uniform vec2 uView;
  uniform float uP,uDpr,uStep;
  out vec3 vInk;
  out float vAlpha,vArch;
  void main(){
   float k=uP;
   float t=smoothstep(aMotion.y*.7,.90+aMotion.y*.45,k);
   float arch=sin(t*3.14159265),f=arch*arch;
   vec2 p=mix(aFrom,aTo,t)+vec2(sin(aMotion.z+t*4.5)*aMotion.x*.38*f,aMotion.x*f+sin(aMotion.z+t*5.)*26.*f);
   float r=mix(mix(1.65,.8,smoothstep(.05,.7,k)),uStep*.75,smoothstep(.54,.95,k))*mix(.75,1.05,aWeight);
   gl_Position=vec4(p.x/uView.x*2.-1.,1.-p.y/uView.y*2.,0.,1.);
   gl_PointSize=max(1.,r*(1.+arch*.9)*uDpr);
   vec3 ink=vec3(.125,.129,.133),col=ink;
   if(aMotion.w>.5&&aMotion.w<1.5)col=vec3(.243,.439,.722);
   else if(aMotion.w>1.5&&aMotion.w<2.5)col=vec3(.906,.741,.224);
   else if(aMotion.w>2.5)col=vec3(.455,.459,.455);
   vInk=mix(ink,col,smoothstep(.39,.83,k));vAlpha=smoothstep(.02,.13,k);vArch=arch;
  }`
  const fs=`#version 300 es
  precision mediump float;
  in vec3 vInk;in float vAlpha,vArch;out vec4 outColor;
  void main(){vec2 q=abs(gl_PointCoord-.5);float a=1.-smoothstep(.29,.5,max(q.x,q.y*(1.+vArch*.7)));outColor=vec4(vInk,a*vAlpha);}
  `
  const compile=(kind:number,src:string)=>{const shader=gl.createShader(kind)!;gl.shaderSource(shader,src);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader)||'Ink shader compilation failed');return shader}
  const vert=compile(gl.VERTEX_SHADER,vs),frag=compile(gl.FRAGMENT_SHADER,fs),program=gl.createProgram()!;gl.attachShader(program,vert);gl.attachShader(program,frag);gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program)||'Ink shader link failed')
  gl.deleteShader(vert);gl.deleteShader(frag);this.program=program;gl.useProgram(program)
  const data=new Float32Array(grains.length*9)
  for(const [i,g] of grains.entries())data.set([g.sx,g.sy,g.x,g.y,g.curve,g.delay,g.phase,g.group,g.weight],i*9)
  const buffer=gl.createBuffer()!;this.buffer=buffer;gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
  for(const [location,size,offset] of [[0,2,0],[1,2,2],[2,4,4],[3,1,8]]){gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,size,gl.FLOAT,false,36,offset*4)}
  gl.uniform2f(gl.getUniformLocation(program,'uView'),w,h);gl.uniform1f(gl.getUniformLocation(program,'uDpr'),dpr);gl.uniform1f(gl.getUniformLocation(program,'uStep'),step)
  this.progress=gl.getUniformLocation(program,'uP')!;gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);gl.clearColor(1,1,1,1);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
 }
 draw(p:number){const gl=this.gl;gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(this.program);gl.uniform1f(this.progress,p);gl.drawArrays(gl.POINTS,0,this.count)}
 destroy(){this.gl.deleteBuffer(this.buffer);this.gl.deleteProgram(this.program)}
}
export class InkMorph{
 private w:number;private h:number;private dpr:number;private ctx:CanvasRenderingContext2D|null=null;private gpu:GrainGPU|null=null;private grains:Grain[]=[];private groups:Grain[][]=[[],[],[],[]];private step:number;private canvas:HTMLCanvasElement
 constructor(canvas:HTMLCanvasElement,article:HTMLElement,scene:HTMLCanvasElement){
  this.canvas=canvas;this.w=Math.max(1,Math.round(article.clientWidth));this.h=Math.max(1,Math.round(article.clientHeight));this.dpr=Math.min(devicePixelRatio||1,1.5)
  canvas.width=Math.round(this.w*this.dpr);canvas.height=Math.round(this.h*this.dpr)
  const from=source(article,this.w,this.h).sort(ordering),to=target(scene,this.w,this.h);this.step=to.step
  const ordered=to.points.sort(ordering)
  for(const [i,p] of ordered.entries()){
   const f=from[Math.min(from.length-1,Math.floor(i/ordered.length*from.length))]||{x:this.w*.5,y:this.h*.25}
   const way=(random(i+11)-.5)*Math.min(this.w,this.h)
   this.grains.push({sx:f.x,sy:f.y,x:p.x,y:p.y,curve:way*.63,delay:.08*random(i+3)+.09*p.x/this.w,phase:random(i+45)*6.28,group:p.group,weight:p.dark})
  }
  for(const p of this.grains)this.groups[p.group].push(p)
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'})
  if(gl){this.gpu=new GrainGPU(gl,this.grains,this.w,this.h,this.dpr,this.step);canvas.dataset.engine='webgl-points'}
  else{this.ctx=canvas.getContext('2d',{alpha:false});canvas.dataset.engine='canvas-points'}
  canvas.dataset.grains=String(this.grains.length)
 }
 draw(v:number){
  const k=clamp(v);this.canvas.style.opacity=String(1-smooth(.81,1,k));if(this.gpu){this.gpu.draw(k);return}
  const c=this.ctx,{w,h}=this;if(!c)return;c.setTransform(this.dpr,0,0,this.dpr,0,0);c.fillStyle='#fff';c.fillRect(0,0,w,h)
  // Actual glyph ink expands in coherent, curving streams; all endpoints were sampled from the live drawing.
  const form=smooth(.54,.95,k),appear=smooth(.02,.13,k),r0=lerp(1.55,.68,smooth(.05,.7,k)),sizeEnd=this.step*.66
  const ink=[32,33,34],colors=[[32,33,34],[62,112,184],[231,189,57],[116,117,116]].map(rgb=>'rgb('+rgb.map((v,i)=>Math.round(lerp(ink[i],v,smooth(.39,.83,k)))).join(',')+')')
  c.globalAlpha=appear
  for(let color=0;color<4;color++){
   c.fillStyle=colors[color];c.beginPath()
   for(const p of this.groups[color]){
    const t=smooth(p.delay*.7,.9+p.delay*.45,k),arch=Math.sin(t*Math.PI),f=arch*arch
    const x=lerp(p.sx,p.x,t)+Math.sin(p.phase+t*4.5)*p.curve*.38*f,y=lerp(p.sy,p.y,t)+p.curve*f+Math.sin(p.phase+t*5)*26*f
    const r=lerp(r0,sizeEnd,form)*lerp(.75,1.05,p.weight)
    c.rect(x-r*.5,y-r*.5,r*(1+arch*.9),r)
   }
   c.fill()
  }
  // A sparse set of tapered strokes follows the same motion as the dots, like ink dragged over paper.
  const trail=Math.sin(smooth(.14,.83,k)*Math.PI)
  if(trail>.03){c.globalAlpha=trail*.28;c.strokeStyle='#323233';c.lineWidth=.8;c.beginPath()
   for(let i=0;i<this.grains.length;i+=15){const p=this.grains[i],t=smooth(p.delay*.7,.9+p.delay*.45,k),f=Math.sin(t*Math.PI)**2,x=lerp(p.sx,p.x,t)+Math.sin(p.phase+t*4.5)*p.curve*.38*f,y=lerp(p.sy,p.y,t)+p.curve*f+Math.sin(p.phase+t*5)*26*f;c.moveTo(x,y);c.lineTo(x-(p.x-p.sx)*.014*trail,y-(p.y-p.sy)*.014*trail)}c.stroke()
  }
  c.globalAlpha=1
 }
 destroy(){this.gpu?.destroy()}
}
