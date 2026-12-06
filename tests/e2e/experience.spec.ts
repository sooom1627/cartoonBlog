import {test,expect,type Page,type TestInfo,type Locator} from '@playwright/test'
import {mkdirSync,writeFileSync} from 'node:fs'
import {dirname} from 'node:path'
const capture=async(page:Page,info:TestInfo,name:string)=>{
 if(process.env.CAPTURE_REVIEW==='1')await page.screenshot({path:info.outputPath(name)})
}
// Read the actual raster, not just the simulation's coordinates. Each tracked
// coloured shirt must be visible in the canvas near its projected location.
const renderedResidents=async(canvas:Locator,withPng=false)=>canvas.evaluate((el,png)=>{
 const src=el as HTMLCanvasElement,w=src.clientWidth,h=src.clientHeight
 const tmp=document.createElement('canvas');tmp.width=Math.min(640,w);tmp.height=Math.round(h*tmp.width/w)
 const ctx=tmp.getContext('2d',{willReadFrequently:true})!;ctx.drawImage(src,0,0,tmp.width,tmp.height)
 const k=tmp.width/w,rgba=ctx.getImageData(0,0,tmp.width,tmp.height).data
 const spots=JSON.parse(src.dataset.actorSpots||'[]') as {id:string;x:number;y:number;r:number;color:string}[]
 const visible=spots.flatMap(s=>{
  let xsum=0,ysum=0,count=0;const rad=Math.max(3,Math.ceil(s.r*k))
  for(let y=Math.max(0,Math.round(s.y*k)-rad);y<Math.min(tmp.height,Math.round(s.y*k)+rad);y++)for(let x=Math.max(0,Math.round(s.x*k)-rad);x<Math.min(tmp.width,Math.round(s.x*k)+rad);x++){
   const off=(y*tmp.width+x)*4,r=rgba[off],g=rgba[off+1],b=rgba[off+2]
   const matches=s.color==='blue'?b>r+32&&b>g+15:r>170&&g>125&&b<145&&r-g>12
   if(matches){xsum+=x;ysum+=y;count++}
  }
  return count>=5?[{id:s.id,x:xsum/count/k,y:ysum/count/k,px:s.x,py:s.y,count}]:[]
 })
 return{visible,png:png?tmp.toDataURL('image/png').split(',')[1]:''}
},withPng)
test('glyphs become a continuously drawn city, with the whole story and the ending',async({page},info)=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
 await page.goto('/?hour=13&debug=1',{waitUntil:'domcontentloaded'})
 await expect(page.getByRole('heading',{level:1})).toBeVisible()
 await expect(page.locator('.stage')).toHaveAttribute('data-motion','ink',{timeout:15000})
 const grainCount=Number(await page.locator('.ink-morph').getAttribute('data-grains'))
 expect(grainCount).toBeGreaterThan(500)
 await expect.poll(async()=>Number(await page.locator('.stage').getAttribute('data-intro-progress')),{timeout:7000}).toBeGreaterThan(.36)
 await capture(page,info,'01-morph.png')
 await expect(page.locator('.stage')).toHaveAttribute('data-ready','true',{timeout:30000})
 const canvas=page.locator('.city-stage canvas')
 await expect(canvas).toHaveAttribute('data-renderer','live-vector')
 await expect(page.locator('.build-debug')).toContainText('R4 / Living streets')
 await expect(canvas).toBeVisible()
 await expect(page.locator('.clock-stamp time')).toHaveText('13:00')
 const handle=await canvas.elementHandle()
 const pixelSignature=()=>canvas.evaluate(el=>{const tmp=document.createElement('canvas');tmp.width=120;tmp.height=75;const ctx=tmp.getContext('2d')!;ctx.drawImage(el as HTMLCanvasElement,0,0,120,75);const d=ctx.getImageData(0,0,120,75).data;let h=0;for(let i=0;i<d.length;i++)h=(Math.imul(31,h)+d[i])|0;return h})
 const pixels=await pixelSignature();await expect.poll(pixelSignature,{timeout:8000}).not.toBe(pixels)
 await capture(page,info,'02-overview.png')
 const move=async(p:number)=>{await page.evaluate(v=>window.scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*v),p);await expect.poll(async()=>Math.abs(Number(await page.locator('.stage').getAttribute('data-progress'))-p),{timeout:15000}).toBeLessThan(.02)}
 await move(.22)
 await expect(page.locator('.stage')).toHaveAttribute('data-phase','alley')
 // At a fixed scroll position, bystanders keep moving while the hero stays put.
 await expect.poll(async()=>Number(await page.locator('.stage').getAttribute('data-progress')),{timeout:5000}).toBeCloseTo(.22,3)
 await page.waitForTimeout(250)
 const heroBefore=(await canvas.getAttribute('data-hero'))!.split(',').map(Number)
 const ambientBefore=await canvas.getAttribute('data-ambient')
 expect(ambientBefore?.length).toBeGreaterThan(3)
 const positions=(s:string|null)=>new Map((s||'').split(';').filter(Boolean).map(v=>{const [id,xy]=v.split(':');return[id,xy.split(',').map(Number)] as const}))
 const displacement=(first:string|null,second:string|null)=>{const a=positions(first),b=positions(second);return Math.max(0,...[...a].filter(([id])=>b.has(id)).map(([id,p])=>Math.hypot(p[0]-b.get(id)![0],p[1]-b.get(id)![1])))}
 await expect.poll(async()=>displacement(ambientBefore,await canvas.getAttribute('data-ambient')),{timeout:8000}).toBeGreaterThan(12)
 const heroAfter=(await canvas.getAttribute('data-hero'))!.split(',').map(Number)
 expect(Math.hypot(heroAfter[0]-heroBefore[0],heroAfter[1]-heroBefore[1])).toBeLessThan(.5)
 await capture(page,info,'03-alley.png')
 const alleyZoom=Number(await canvas.getAttribute('data-zoom'))
 const crowdBefore=await canvas.getAttribute('data-greeters')
 await move(.53);await expect(page.locator('.stage')).toHaveAttribute('data-phase','opening')
 await capture(page,info,'04-opening.png')
 await move(.60)
 await expect(page.getByText('ファイト。',{exact:true})).toBeVisible()
 await move(.69)
 await expect(page.locator('.voice-warm').filter({hasText:'ファイト！'})).toBeVisible()
 await move(.80);await expect(page.locator('.stage')).toHaveAttribute('data-phase','cheer')
 await capture(page,info,'05-cheer.png')
 expect(Number(await canvas.getAttribute('data-zoom'))).toBeLessThan(alleyZoom*.82)
 expect(await canvas.getAttribute('data-greeters')).not.toBe(crowdBefore)
 await expect.poll(async()=>Number(await page.locator('.stage').getAttribute('data-progress')),{timeout:5000}).toBeCloseTo(.80,3)
 const plazaBefore=await canvas.getAttribute('data-ambient')
 await expect.poll(async()=>displacement(plazaBefore,await canvas.getAttribute('data-ambient')),{timeout:8000}).toBeGreaterThan(12)
 // Verify visible coloured clothing changed position with the actual actor, not
 // a hidden actor's simulation data or a fountain/tree animation.
 let imageA=await renderedResidents(canvas,info.project.name==='desktop')
 await expect.poll(async()=>{if(!imageA.visible.length)imageA=await renderedResidents(canvas,info.project.name==='desktop');return imageA.visible.length},{timeout:10000}).toBeGreaterThan(0)
 let imageB=imageA
 await expect.poll(async()=>{
  imageB=await renderedResidents(canvas,info.project.name==='desktop')
  return Math.max(0,...imageA.visible.flatMap(a=>imageB.visible.filter(b=>a.id===b.id&&Math.hypot(a.px-b.px,a.py-b.py)>10).map(b=>Math.hypot(a.x-b.x,a.y-b.y))))
 },{timeout:16000}).toBeGreaterThan(6)
 if(info.project.name==='desktop'){
  for(const [i,png] of [imageA.png,imageB.png].entries())if(png){const file=info.outputPath('visible-residents-'+i+'.png');mkdirSync(dirname(file),{recursive:true});writeFileSync(file,Buffer.from(png,'base64'))}
 }
 console.log('render diagnostics',info.project.name,{pixels:await canvas.evaluate(el=>({w:(el as HTMLCanvasElement).width,h:(el as HTMLCanvasElement).height})),renderMs:await canvas.getAttribute('data-render-ms'),drawHz:await canvas.getAttribute('data-draw-hz')})
 await move(1)
 await expect(page.locator('.stage')).toHaveAttribute('data-phase','final')
 await expect(page.locator('.finale')).toHaveAttribute('aria-hidden','false',{timeout:15000})
 await capture(page,info,'06-finale.png')
 expect(await canvas.evaluate((el,first)=>el===first,handle)).toBe(true)
 await move(0);await expect(page.locator('.finale')).toHaveAttribute('aria-hidden','true')
 expect(errors).toEqual([])
})
test('night and reduced motion preserve the same city and story',async({page},info)=>{
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.goto('/?hour=1',{waitUntil:'domcontentloaded'})
 await expect(page.getByRole('heading',{level:1})).toBeVisible()
 await expect(page.locator('.stage')).toHaveAttribute('data-ready','true',{timeout:15000})
 await expect(page.locator('.clock-stamp')).toHaveAttribute('data-phase','night')
 await expect(page.locator('.clock-stamp time')).toHaveText('01:00')
 await capture(page,info,'07-night.png')
 await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight))
 await expect(page.locator('.finale')).toHaveAttribute('aria-hidden','false',{timeout:15000})
 await expect(page.locator('.city-stage canvas')).toHaveAttribute('data-motion','reduced')
 await page.getByRole('button',{name:'街を動かす'}).click()
 await expect(page.locator('.city-stage canvas')).toHaveAttribute('data-motion','on')
})
