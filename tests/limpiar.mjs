import { chromium } from 'playwright'
import assert from 'node:assert/strict'
 let browser
 try {
 browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-webgl']})
 const page=await browser.newPage({viewport:{width:1400,height:900}})
 const errors=[]
 function error(s){errors.push(s);console.log('ERROR',s.replace(/<.*|data:.*/g,'').slice(0,155))}
 page.on('pageerror',e=>error(e.stack||e.message))
 page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))error(m.text())})
 page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))error('http '+r.status()+' '+r.url().split('/').pop())})
 page.setDefaultTimeout(15000)
 const url=process.argv[2]||'http://localhost:5173/'
 await page.goto(url,{timeout:20000})
 await page.waitForSelector('#loading',{state:'hidden',timeout:12000})
 const click=async id=>{try{await page.locator('#'+id).click()}catch(e){console.log('click failed',id,await page.locator('#'+id).count(),await page.locator('#'+id).isVisible());throw e}}
 const state=async()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mas-casa-3d-v1')))
 const start=await state()
 console.log('inicio',start?.bays?.length,'imagenes',await page.evaluate(()=>[...document.images].filter(i=>i.src&&!i.naturalWidth).length),'canvas',await page.locator('canvas').count())
 assert(start.bays.length>0)
 await click('cleanRoom'); await click('keepRoom'); assert.deepStrictEqual(await state(),start)
 await click('cleanRoom'); await click('confirmClean');const clear=await state()
 assert.equal(clear.bays.length,0);assert.deepStrictEqual([clear.width,clear.depth,clear.height],[start.width,start.depth,start.height])
 await click('undo');assert.deepStrictEqual(await state(),start)
 await click('redo');assert.equal((await state()).bays.length,0)
 await click('cleanRoom');assert.match(await page.locator('#msg').innerText(),/vacía/)
 await click('undo'); console.log('Cancel, clean, dimensions, undo, redo, empty OK')
 await click('edit');await click('openingsTab');await click('addDoor');await click('apply')
 const door=await state();assert(door.openings.length>0)
 await click('cleanRoom');if(await page.locator('#cleanOpenings').isChecked())await click('cleanOpenings')
 await click('confirmClean');assert.deepStrictEqual((await state()).openings,door.openings)
 await click('undo');await click('cleanRoom');await page.locator('#cleanOpenings').check();await click('confirmClean')
 assert.equal((await state()).openings.length,0);await click('undo');assert.deepStrictEqual(await state(),door)
 await page.reload();await page.waitForSelector('#loading',{state:'hidden'});assert.deepStrictEqual(await state(),door)
 console.log('doors and persistence OK')
 await click('plan');await click('plan');await click('night');await click('wear');await click('ruler');await click('summary')
 await page.keyboard.press('Escape')
 await click('camera');await page.waitForSelector('#renderImg',{state:'attached'});await page.keyboard.press('Escape');await page.waitForTimeout(450)
 console.log('views OK. errors',errors.length);assert(!errors.length)
 } catch(e){console.log('FAIL',String(e.message).split('\n')[0].slice(0,95),e.stack.split('\n').find(l=>l.includes('test.cjs'))?.slice(-60));process.exitCode=1}
 finally{await browser?.close();}
