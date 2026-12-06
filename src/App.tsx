import {useEffect,useRef,useState} from 'react'
import {cues,clamp,smooth} from './experience/story'
import type {CityEngine,Frame} from './experience/world'
import {InkMorph} from './experience/inkMorph'
import './App.css'
const lines=['戦う君の歌を、','戦わない奴らが笑うだろう。'],title=lines.join(''),finalChars=[...'ファイト！']
const params=new URLSearchParams(location.search),debug=params.has('debug'),revision='R4 / Living streets'
const fmt=(v:number)=>{const m=Math.floor(v*60);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
function App(){
 const journey=useRef<HTMLElement>(null),stage=useRef<HTMLDivElement>(null),host=useRef<HTMLDivElement>(null),article=useRef<HTMLElement>(null),ink=useRef<HTMLCanvasElement>(null),hint=useRef<HTMLButtonElement>(null),final=useRef<HTMLDivElement>(null),clock=useRef<HTMLDivElement>(null),bar=useRef<HTMLDivElement>(null)
 const diagnostics=useRef<HTMLOutputElement>(null)
 const voiceRefs=useRef(new Map<string,HTMLDivElement>()),engineRef=useRef<CityEngine|null>(null)
 const [failed,setFailed]=useState(false),[finished,setFinished]=useState(false)
 const [offerMotion,setOfferMotion]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches&&params.get('motion')!=='1')
 useEffect(()=>{
  let disposed=false,animation=0,timeout:number|undefined,morph:InkMorph|undefined,done=false,lastMinute=-1,lastFinal=false,layoutW=0,layoutH=0
  const voiceSizes=new Map<string,{w:number;h:number}>()
  const finalLetters=Array.from(final.current?.querySelectorAll<HTMLElement>('.final-char')||[])
  const mount=performance.now(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches&&params.get('motion')!=='1'
  const debugTimer=debug?window.setInterval(()=>{const d=host.current?.querySelector('canvas')?.dataset;if(diagnostics.current)diagnostics.current.textContent=revision+' · '+('motion '+(d?.motion??(reduced?'reduced':'on')))+' · '+(d?.drawHz??'–')+' draws/s · '+(d?.pixelScale??'–')+'×'},500):undefined
  const measure=()=>{if(done)engineRef.current?.setProgress(clamp(window.scrollY/Math.max(1,document.documentElement.scrollHeight-window.innerHeight)))}
  function paint(f:Frame){
   if(disposed||!stage.current)return
   const p=f.progress,w=stage.current.clientWidth,h=stage.current.clientHeight
   if(w!==layoutW||h!==layoutH){voiceSizes.clear();layoutW=w;layoutH=h}
   stage.current.dataset.progress=p.toFixed(3);stage.current.dataset.phase=p<.46?'alley':p<.605?'opening':p<.66?'plaza':p<.885?'cheer':'final'
   // Keep the dialogue attached to the residents, while gently separating overlapping callouts.
   const live:{el:HTMLDivElement;left:number;top:number;w:number;h:number;a:number;anchor:number}[]=[]
   for(const {cue,x,y,alpha} of f.voices){const el=voiceRefs.current.get(cue.id);if(!el)continue
    if(alpha<=.004){el.style.visibility='hidden';el.style.opacity='0';continue}
    let sz=voiceSizes.get(cue.id);if(!sz){sz={w:el.offsetWidth,h:el.offsetHeight};voiceSizes.set(cue.id,sz)}
    const ew=sz.w,eh=sz.h,left=clamp(x-ew*.48,10,Math.max(10,w-ew-10)),top=clamp(y-eh-16,18,Math.max(18,h-eh-85))
    live.push({el,left,top,w:ew,h:eh,a:alpha,anchor:x})
   }
   for(let pass=0;pass<3;pass++)for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){
    const a=live[i],b=live[j],overlapX=Math.min(a.left+a.w,b.left+b.w)-Math.max(a.left,b.left)+8,overlapY=Math.min(a.top+a.h,b.top+b.h)-Math.max(a.top,b.top)+9
    if(overlapX>0&&overlapY>0){const sign=a.top<=b.top?-1:1,mag=overlapY*.52*Math.min(a.a,b.a);a.top=clamp(a.top+sign*mag,14,Math.max(14,h-a.h-90));b.top=clamp(b.top-sign*mag,14,Math.max(14,h-b.h-90))}
   }
   for(const a of live){a.el.style.transform='translate3d('+a.left+'px,'+(a.top+(1-a.a)*10)+'px,0) scale('+(.93+.07*a.a)+')';a.el.style.setProperty('--tail',clamp(a.anchor-a.left,12,a.w-18)+'px');a.el.style.opacity=String(a.a);a.el.style.visibility='visible'}
   if(final.current){final.current.style.opacity=String(f.final);final.current.setAttribute('aria-hidden',String(f.final<.8));finalLetters.forEach((el,i)=>{const k=smooth(.905+i*.009,.974+i*.004,p);el.style.opacity=String(k);el.style.transform='translate3d('+((i-2)*14*(1-k))+'px,'+(30*(1-k))+'px,0) scale('+(.86+.14*k)+')'})}
   const isFinal=f.final>.95;if(lastFinal!==isFinal){lastFinal=isFinal;setFinished(isFinal)}
   if(hint.current){const a=done?1-smooth(.006,.075,p):0;hint.current.style.opacity=String(a);hint.current.style.pointerEvents=a>.7?'auto':'none';hint.current.disabled=a<.7}
   if(bar.current)bar.current.style.transform='scaleX('+p+')'
   if(clock.current){const m=Math.floor(f.hour*60);if(m!==lastMinute){lastMinute=m;const el=clock.current.querySelector('time');if(el)el.textContent=fmt(f.hour);clock.current.dataset.phase=f.hour>=6&&f.hour<18?'day':'night'}clock.current.style.opacity=String(smooth(.72,1,f.intro)*(1-smooth(.88,.97,p)))}
  }
  async function begin(e:CityEngine){
   if(disposed||!article.current||!ink.current)return
   const complete=()=>{if(disposed)return;done=true;e.setIntro(1);article.current!.style.display='none';ink.current!.style.display='none';stage.current?.setAttribute('data-ready','true');measure()}
   // Give the ordinary article title its own beat. The city is already rendered underneath.
   await Promise.race([document.fonts.ready,new Promise<void>(resolve=>setTimeout(resolve,650))])
   if(disposed)return
   voiceSizes.clear()
   const delay=Math.max(0,1180-(performance.now()-mount))
   if(reduced){timeout=window.setTimeout(complete,delay);return}
   morph=new InkMorph(ink.current,article.current,e.capture());morph.draw(0)
   const heading=article.current.querySelector('h1')!,meta=Array.from(article.current.querySelectorAll<HTMLElement>('.eyebrow,.article-meta'))
   const start=performance.now()+delay
   const animate=(now:number)=>{
    if(disposed)return
    if(now<start){animation=requestAnimationFrame(animate);return}
    // Wall-clock time preserves the intended duration even on a heavily loaded device.
    const p=clamp((now-start)/2700)
    stage.current?.setAttribute('data-motion','ink');stage.current?.setAttribute('data-intro-progress',p.toFixed(3))
    heading.style.opacity=String(1-smooth(.05,.19,p));for(const el of meta)el.style.opacity=String(1-smooth(0,.14,p))
    if(p>=1){morph?.destroy();complete();return}
    morph?.draw(p);e.setIntro(p);animation=requestAnimationFrame(animate)
   }
   animation=requestAnimationFrame(animate)
  }
  window.addEventListener('scroll',measure,{passive:true});window.addEventListener('resize',measure,{passive:true})
  ;(async()=>{try{const {CityEngine:Engine}=await import('./experience/world');if(disposed||!host.current)return;const e=new Engine(host.current,paint,reduced);engineRef.current=e;await e.init();if(disposed){e.destroy();return}measure();await begin(e)}catch(error){console.error('City renderer failed',error);if(!disposed){engineRef.current?.destroy();engineRef.current=null;setFailed(true)}}})()
  return()=>{disposed=true;if(debugTimer!==undefined)clearInterval(debugTimer);cancelAnimationFrame(animation);morph?.destroy();if(timeout!==undefined)clearTimeout(timeout);window.removeEventListener('scroll',measure);window.removeEventListener('resize',measure);engineRef.current?.destroy();engineRef.current=null}
 },[])
 const scrollIntoStory=()=>{const j=journey.current,s=stage.current;if(j&&s)window.scrollTo({top:(document.documentElement.scrollHeight-innerHeight)*.155,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
 return <main className="journey" ref={journey}>
  <div className="stage" ref={stage} data-ready="false" data-phase="intro" data-revision="r4">
   {debug&&<output ref={diagnostics} className="build-debug">{revision}</output>}
   <div ref={host} className="city-stage" aria-hidden="true"/>
   <div className="voice-layer" aria-hidden="true">{cues.map(c=><div key={c.id} ref={el=>{if(el)voiceRefs.current.set(c.id,el);else voiceRefs.current.delete(c.id)}} className={'voice voice-'+c.kind}>{c.text}</div>)}</div>
   <div ref={final} className="finale" aria-hidden="true"><div className="final-word" aria-label="ファイト！">{finalChars.map((c,i)=><span key={i} className="final-char" aria-hidden="true">{c}</span>)}</div></div>
   {offerMotion&&<button className="ambient-opt-in" onClick={()=>{engineRef.current?.enableAmbient();setOfferMotion(false)}}>街を動かす</button>}
   <div className="clock-stamp" ref={clock} aria-hidden="true"><svg className="sun" viewBox="0 0 20 20"><circle cx="10" cy="10" r="3.4"/><path d="M10 1v2m0 14v2M1 10h2m14 0h2M3.6 3.6 5 5m10 10 1.4 1.4M16.4 3.6 15 5M5 15l-1.4 1.4"/></svg><svg className="moon" viewBox="0 0 20 20"><path d="M14.8 13.7A7 7 0 0 1 6.2 5.1 7.4 7.4 0 1 0 14.8 13.7Z"/></svg><time/></div>
   <button className="scroll-hint" ref={hint} onClick={scrollIntoStory} disabled>スクロール<span aria-hidden="true"/></button><div className="progress-line" ref={bar} aria-hidden="true"/>
   <canvas className="ink-morph" ref={ink} aria-hidden="true"/>
   <article className="article" ref={article}><div className="article-inner"><div className="eyebrow">エッセイ</div><h1 aria-label={title}>{lines.map((line,i)=><span className="title-line" key={i}>{[...line].map((c,j)=><span className="title-char" key={j} aria-hidden="true">{c}</span>)}</span>)}</h1><div className="article-meta"><time dateTime="2026-12-06">2026年12月6日</time></div>{failed&&<div className="fallback"><p>この端末では街のアニメーションを表示できませんでした。</p><img src={import.meta.env.BASE_URL+'assets/plaza.webp'} alt="人々が集まる街の広場"/><strong>ファイト！</strong></div>}</div></article>
   <div className="sr-only"><p>街を歩き、人々からさまざまな言葉を聞きながら、広場へ向かう。</p><p role="status">{finished?'ファイト！':''}</p></div>
  </div>
 </main>
}
export default App
