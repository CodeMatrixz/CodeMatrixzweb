(() => {
  const one = selector => document.querySelector(selector)
  let previous = [], controller
  function connect() {
  const current = [one('.cm-menu-toggle'),one('.folio-leaf'),one('#cm-enquiry')]
  if (current.every((el,i) => el === previous[i])) return
  previous = current
  controller?.abort()
  controller = new AbortController()
  const {signal} = controller
  const menu = one('.cm-menu-toggle')
  const services = one('.cm-services-menu button')
  const options = one('#cm-options')
  const desktop = matchMedia('(min-width: 1024px)')
  const expanded = button => button.getAttribute('aria-expanded') === 'true'
  function dropdown(open) {
    services.setAttribute('aria-expanded', String(open))
    options.hidden = !open
  }
  function close() {
    menu.setAttribute('aria-expanded','false')
    dropdown(false)
  }
  if (menu) {
    for (const a of document.querySelectorAll('#cm-menu a')) {
      const path = location.pathname.replace(/\/$/, '') || '/'
      if (path === a.pathname) a.setAttribute('aria-current','page')
      if (path.startsWith('/services/') && a.pathname === '/services') a.setAttribute('aria-current','location')
    }
    menu.setAttribute('aria-label','Main menu')
    menu.onclick = () => expanded(menu) ? close() : menu.setAttribute('aria-expanded','true')
    services.onclick = () => dropdown(!expanded(services))
    desktop.addEventListener('change',close,{signal})
    for (const type of ['pointerdown','focusin']) document.addEventListener(type, e => {
      if (!e.target.closest('.cm-header')) close()
      else if (!e.target.closest('.cm-services-menu')) dropdown(false)
    },{signal})
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return
      if (expanded(services)) { dropdown(false); services.focus() }
      else if (expanded(menu)) { close(); menu.focus() }
    },{signal})
  }
  // Each route has a complete HTML document and its own animation lifecycle.
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]')
    if (!a || a.target || a.hasAttribute('download') || a.origin !== location.origin ||
        e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.defaultPrevented) return
    if (menu) close()
    e.stopPropagation()
    if (a.pathname === location.pathname && a.search === location.search && a.hash) {
      const section = document.getElementById(a.hash.slice(1))
      if (section) {
        e.preventDefault()
        history.pushState(null,'',a.href)
        section.tabIndex = -1
        section.focus({preventScroll:true})
        section.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
      }
    }
  }, {capture:true,signal})

  const motionOK = () => !matchMedia('(prefers-reduced-motion: reduce)').matches
  const scrollCards = [
    [...document.querySelectorAll('.ai-steps > div > div')],
    [...document.querySelectorAll('#how-we-work :is(.card1,.card2,.card3)')]
  ].filter(group=>group.length)
  if(scrollCards.length){
    let raf=0
    const highlight=()=>{
      raf=0
      for(const rows of scrollCards){
        const mobile=innerWidth<(rows[0].closest('.ai-steps')?1024:768)
        const middle=(innerHeight+86)/2
        const distances=rows.map(row=>{
          const box=row.getBoundingClientRect()
          return Math.abs((box.top+box.bottom)/2-middle)
        })
        const nearest=mobile?distances.indexOf(Math.min(...distances)):-1
        rows.forEach((r,i)=>{
          if(r.hasAttribute('data-glow')!==(i===nearest))r.toggleAttribute('data-glow',i===nearest)
        })
      }
    }
    const queue=()=>{if(!raf)raf=requestAnimationFrame(highlight)}
    for(const evt of ['scroll','resize','pageshow','load']) addEventListener(evt,queue,{passive:true,signal})
    signal.addEventListener('abort',()=>cancelAnimationFrame(raf),{once:true})
    queue()
  }

  const book = one('.cm-folio')
  if (book) {
    const pages=[...book.querySelectorAll('.folio-leaf')]
    const frame=book.querySelector('.folio-frame')
    const counter=book.querySelector('output')
    let index=0, pin=0, step=1, overhang=0, pinned=false, startTouch, raf=0
    const clamp=n=>Math.max(0,Math.min(n,pages.length-1))
    let overlay
    function flip(from,to,forward){
      overlay?.remove()
      if(!motionOK() || !from.cloneNode)return
      const layer=document.createElement('div')
      overlay=layer
      layer.className='page-motion'+(forward?'':' backwards')
      layer.setAttribute('aria-hidden','true')
      layer.inert=true
      function face(page,side){
        const copy=page.cloneNode(true)
        copy.hidden=false
        copy.removeAttribute('id')
        copy.classList.add(side)
        return copy
      }
      const sheet=document.createElement('div')
      sheet.className='turn-sheet'
      if(matchMedia('(max-width:680px)').matches){
        if(!forward)layer.append(face(from,'rest-page'))
        sheet.append(face(forward?from:to,'turn-front'))
      }else{
        layer.append(face(from,'rest-page'))
        sheet.append(face(from,'turn-front'),face(to,'turn-back'))
      }
      layer.append(sheet)
      sheet.onanimationend=e=>{if(e.target===sheet)layer.remove()}
      sheet.onanimationcancel=()=>layer.remove()
      from.parentElement.append(layer)
    }
    function turn(n, manual=false) {
      const next=clamp(n)
      if(next===index)return
      book.dataset.direction=next>index?'next':'previous'
      const before=pages[index],forward=next>index
      pages[index].hidden=true
      index=next
      pages[index].hidden=false
      flip(before,pages[index],forward)
      counter.textContent=(index+1)+' / '+pages.length
      book.style.setProperty('--read',(index+1)/pages.length)
      if(manual && pinned){
        const start=scrollY+book.getBoundingClientRect().top+36-pin
        scrollTo({top:Math.round(start+step*index),behavior:'instant'})
      }
    }
    function follow(){
      raf=0
      if(!pinned)return
      const position=(pin-36-book.getBoundingClientRect().top)/step
      if(overhang){
        // Read the bottom of a tall page before lifting the next page into view.
        const page=clamp(Math.floor(position+1/step))
        const offset=Math.min(overhang,Math.max(0,(position-page)*step-42))
        book.style.setProperty('--pin',(pin-offset)+'px')
        turn(page)
      }else turn(Math.round(position))
    }
    function measure(){
      const h=frame.offsetHeight
      const viewport=innerHeight
      const head=one('.cm-header').offsetHeight
      const shortPhone=innerWidth<=680 && h+head+24>viewport && viewport>=320
      overhang=shortPhone?Math.max(0,h+head+24-viewport):0
      pinned=motionOK() && (shortPhone || h+head+24<=viewport)
      pin=shortPhone?head+12:Math.round((viewport-h+head)/2)
      step=Math.round(Math.min(460,Math.max(230,viewport*.46)))+overhang
      book.toggleAttribute('data-pinned',pinned)
      book.style.setProperty('--frame-height',h+'px')
      book.style.setProperty('--pin',pin+'px')
      book.style.setProperty('--travel',step*(pages.length-1)+'px')
      follow()
    }
    const observer=new ResizeObserver(measure)
    observer.observe(frame)
    signal.addEventListener('abort',()=>{observer.disconnect();cancelAnimationFrame(raf)},{once:true})
    addEventListener('scroll',()=>{if(pinned&&!raf)raf=requestAnimationFrame(follow)},{signal,passive:true})
    for(const event of ['resize','pageshow','load'])addEventListener(event,measure,{signal})
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',measure,{signal})
    book.onclick=e=>{
      const button=e.target.closest('[data-step]')
      if(button)turn((index+Number(button.dataset.step)+pages.length)%pages.length,true)
    }
    book.onkeydown=e=>{
      if(['ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault()
        turn(index+(e.key==='ArrowLeft'?-1:1),true)
      }
    }
    book.ontouchstart=e=>{startTouch=e.touches.length===1?e.touches[0]:null}
    book.ontouchcancel=()=>{startTouch=null}
    book.ontouchend=e=>{
      if(!startTouch)return
      const end=e.changedTouches[0],dx=end.clientX-startTouch.clientX
      if(Math.abs(dx)>Math.max(38,Math.abs(end.clientY-startTouch.clientY)*1.5))turn(index+(dx<0?1:-1),true)
      startTouch=null
    }
    measure()
  }
  const form = one('#cm-enquiry')
  if (form) {
    const service = new URLSearchParams(location.search).get('service')
    if (service && [...form.elements.service.options].some(o=>o.value===service)) form.elements.service.value = service
    const technology = new URLSearchParams(location.search).get('technology')
    const topic = [...document.querySelectorAll('.cmf a[href^="/technologies/"]')].find(a=>a.pathname === '/technologies/'+technology)
    if (topic && !form.elements.message.value) form.elements.message.value = 'I’m interested in ' + topic.textContent + '. '
    const status = form.querySelector('[role=status]')
    const send = form.querySelector('button')
    form.onsubmit = async event => {
      event.preventDefault()
      if (send.disabled) return
      const fields = Object.fromEntries(new FormData(form))
      const digits = fields.phone.replace(/\D/g,'')
      if (fields.phone.trim() && (digits.length < 10 || digits.length > 15)) {
        status.textContent = 'Enter a phone number with 10 to 15 digits.'
        form.elements.phone.focus()
        return
      }
      send.disabled = true
      status.textContent = 'Sending…'
      try {
        const response = await fetch('/api/contact',{method:'POST', headers:{'Content-Type':'application/json'},body:JSON.stringify(fields)})
        const result = await response.json()
        if (response.ok && result.received && result.id) return location.assign('/thank-you')
        status.textContent = result.message || 'Could not save your enquiry. Please try again.'
      } catch {
        status.textContent = 'Unable to confirm delivery. Check your connection and try again.'
      }
      send.disabled = false
    }
  }
  }
  connect()
  new MutationObserver(records => {
    if (records.some(r => [...r.addedNodes].some(n=>n.nodeType===1 &&
      (n.matches('.cm-header,.cm-bar,.cm-folio,.folio-frame,.cm-composer,#cm-enquiry') ||
       n.querySelector('.cm-menu-toggle,.folio-leaf,#cm-enquiry'))))) connect()
  }).observe(document.body,{childList:true,subtree:true})
})()
