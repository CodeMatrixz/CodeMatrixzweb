/* Serve client navigation and data from this Site's packaged frontend. */
(() => {
  "use strict";

  const networkFetch = window.fetch.bind(window);
  function requestUrl(input) {
    return new URL(input instanceof Request ? input.url : input, location.href);
  }

  function localResponse(body, originalUrl, status, headers) {
    const response = new Response(body, { status, headers });
    Object.defineProperty(response, "url", { value: originalUrl.href });
    return response;
  }

  async function loadFlight(url, signal) {
    const route = url.pathname.split("/").filter(Boolean).join("--") || "home";
    const response = await networkFetch(
      "/_preview/flight/" + encodeURIComponent(route) + ".txt",
      { mode: "same-origin", signal },
    );
    const headers = new Headers(response.headers);
    if (response.ok) {
      headers.set("Content-Type", "text/x-component; charset=utf-8");
      headers.set("x-nextjs-stale-time", "300");
    }
    return localResponse(response.body, url, response.status, headers);
  }

  window.fetch = (input, options) => {
    const url = requestUrl(input);
    if (url.protocol === "data:") return networkFetch(input, options);
    if (url.origin !== location.origin) {
      return Promise.reject(new TypeError("External data requests are disabled."));
    }

    const request = input instanceof Request ? input : undefined;
    const headers = new Headers(options?.headers ?? request?.headers);
    if (headers.has("RSC") && url.searchParams.has("_rsc")) {
      return loadFlight(url, options?.signal ?? request?.signal);
    }
    return networkFetch(input, { ...options, mode: "same-origin" });
  };
})();

/* Home hero. Cache the glyphs so the moving light trails only need a few draws per column. */
customElements.define('matrix-field',class extends HTMLElement {
  connectedCallback() {
    this.init=requestAnimationFrame(()=>this.mount());
  }
  disconnectedCallback() {
    cancelAnimationFrame(this.init);
    this.dispose?.();
  }
  mount(){
    const canvas=this.querySelector('canvas'), ctx=canvas?.getContext('2d');
    if(!ctx)return;
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const mouse={x:0,y:0,on:false};
    const source=document.createElement('canvas'), ink=source.getContext('2d');
    const glyphs='01ABCDEF0123456789アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホ';
    const random=n=>Math.random()*n;
    let width,height,nodes=[],columns=[],last=0,frame,visible=false,light=0;
    // Restore the original spring-based wordmark above the network. Cache its resting frame.
    const title=this.querySelector('h1'), lettering=this.querySelector('.mx-particles');
    const typeContext=lettering.getContext('2d');
    let points=[],started=false,alive=true,activeUntil=0;
    const sampleTitle=()=>{
      if(!alive||!width||!height||!typeContext)return;
      const area=canvas.getBoundingClientRect();
      lettering.width=canvas.width;lettering.height=canvas.height;
      typeContext.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
      const mask=document.createElement('canvas');
      const pen=mask.getContext('2d',{willReadFrequently:true});
      points=[];
      title.querySelectorAll('span').forEach((span,index)=>{
        const box=span.getBoundingClientRect(), style=getComputedStyle(span);
        const size=parseFloat(style.fontSize);
        mask.width=Math.ceil(box.width+size*.4);mask.height=Math.ceil(size*1.4);
        pen.font=style.fontWeight+' '+size+'px '+style.fontFamily;
        if('letterSpacing' in pen) pen.letterSpacing=style.letterSpacing;
        const metric=pen.measureText(span.textContent);
        const baseline=(mask.height+metric.actualBoundingBoxAscent-metric.actualBoundingBoxDescent)/2;
        pen.fillText(span.textContent,size*.15,baseline,box.width+size*.08);
        const pixels=pen.getImageData(0,0,mask.width,mask.height).data;
        const step=Math.max(1.28,Math.min(4.2,size/40));
        for(let y=0;y<mask.height;y+=step) for(let x=0;x<mask.width;x+=step){
          if(pixels[4*(Math.floor(y)*mask.width+Math.floor(x))+3]<105) continue;
          const tx=box.left-area.left+box.width/2+x-size*.15-(metric.actualBoundingBoxRight-metric.actualBoundingBoxLeft)/2, ty=box.top-area.top+y-mask.height/2+box.height/2;
          const drift=motion.matches||started?0:Math.random()**3*Math.min(94,size*.8);
          points.push({tx,ty,x:tx+(Math.random()-.5)*drift,y:ty-drift,vx:0,vy:0,
            ink:index?'#54ffda':'#efffff',r:step*(.32+Math.random()*.14),alpha:.71+Math.random()*.29});
        }
      });
      activeUntil=started||motion.matches?0:1.6;
      started=true;
      paintTitle(0);
      this.toggleAttribute('data-ready',points.length>50);
    };
    function paintTitle(dt){
      const ctx=typeContext,pointer=mouse;
      ctx.clearRect(0,0,width,height);
      const t=Math.min(2,dt*60),radius=Math.min(112,width*.126);
      for(const p of points){
        if(t){
          const dx=p.x-pointer.x,dy=p.y-pointer.y,dist=Math.hypot(dx,dy);
          const push=pointer.on&&dist<radius?5*(1-dist/radius)**2/(dist||1):0;
          p.vx=(p.vx+((p.tx-p.x)*.052+dx*push)*t)*(.81**t);
          p.vy=(p.vy+((p.ty-p.y)*.052+dy*push)*t)*(.81**t);
          p.x+=p.vx*t;p.y+=p.vy*t;
        }
        ctx.globalAlpha=p.alpha;ctx.fillStyle=p.ink;
        ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();
      }
      ctx.globalAlpha=1;
    }
    function resize(){
      width=canvas.clientWidth;height=canvas.clientHeight;
      if(!width||!height)return;
      const scale=Math.min(devicePixelRatio||1,2);
      canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
      ctx.setTransform(scale,0,0,scale,0,0);
      source.width=Math.ceil(width/14)*14;source.height=Math.ceil(height/14)*14;
      ink.font='12px monospace';ink.textAlign='center';ink.fillStyle='#32c9b9';
      columns=[];
      for(let x=0;x<width;x+=14){
        columns.push({x,y:random(height+360),v:40+random(84),a:.035+random(.13)});
        const word=['CODE','MATRIXZ','CLOUD','BUILD','AI','DATA'][Math.floor(random(6))];
        const start=Math.floor(random(Math.max(1,height/14-8)));
        for(let row=0;row<source.height/14;row++){
          ink.globalAlpha=.38+random(.6);
          ink.fillText(word[row-start]||glyphs[Math.floor(random(glyphs.length))],x+7,row*14+12);
        }
      }
      nodes=Array.from({length:Math.max(42,Math.min(165,Math.round(width*height/8700)))},()=>{
        const a=random(2*Math.PI),v=12+random(23);
        return {x:random(width),y:random(height),vx:v*Math.cos(a),vy:v*Math.sin(a),r:1.7+random(2.6)};
      });
      sampleTitle();
      draw(0);
    }
    function draw(dt){
      if(!width||!height)return;
      ctx.clearRect(0,0,width,height);
      ctx.globalAlpha=.035;
      ctx.drawImage(source,0,0);
      for(const col of columns){
        col.y=(col.y+dt*col.v)%(height+360);
        for(let j=0;j<7;j++){
          const end=Math.floor(col.y/14)*14-j*42;
          const top=Math.max(0,end-42), h=Math.min(height,end)-top;
          if(h<=0)continue;
          ctx.globalAlpha=col.a*(1-j/7);
          ctx.drawImage(source,col.x,top,14,h,col.x,top,14,h);
        }
      }
      light+=((mouse.on&&!motion.matches?1:0)-light)*Math.min(1,dt*8);
      if(light>.001){
        const halo=ctx.createRadialGradient(mouse.x,mouse.y,0,mouse.x,mouse.y,230);
        halo.addColorStop(0,'#13b4a426');halo.addColorStop(1,'#13b4a400');
        ctx.globalAlpha=light;ctx.fillStyle=halo;ctx.fillRect(mouse.x-230,mouse.y-230,460,460);
      }
      const reach=Math.min(138,width*.24);
      for(const n of nodes){
        const dx=mouse.x-n.x,dy=mouse.y-n.y,d=Math.hypot(dx,dy);
        const pull=light*Math.max(0,1-d/175)*1.45;
        n.x+=dt*(n.vx+pull*dx);n.y+=dt*(n.vy+pull*dy);
        if(n.x<0||n.x>width)n.vx*=-1;
        if(n.y<0||n.y>height)n.vy*=-1;
        n.x=Math.min(width,Math.max(0,n.x));n.y=Math.min(height,Math.max(0,n.y));
      }
      ctx.lineWidth=1;ctx.strokeStyle='#2ad8c2';
      for(let i=0;i<nodes.length;i++){
        const n=nodes[i];
        for(let j=i+1;j<nodes.length;j++){
          const p=nodes[j],dx=n.x-p.x,dy=n.y-p.y,d2=dx*dx+dy*dy;
          if(d2>=reach*reach)continue;
          ctx.globalAlpha=.35*(1-Math.sqrt(d2)/reach);
          ctx.beginPath();ctx.moveTo(n.x,n.y);ctx.lineTo(p.x,p.y);ctx.stroke();
        }
      }
      ctx.fillStyle='#13beab';ctx.shadowColor='#0bcdb8';ctx.shadowBlur=9;ctx.globalAlpha=.88;
      for(const n of nodes){
        ctx.beginPath();ctx.arc(n.x,n.y,n.r,0,Math.PI*2);ctx.fill();
      }
      ctx.shadowBlur=0;ctx.globalAlpha=1;
      if(activeUntil>0 && dt>0){
        activeUntil=Math.max(0,activeUntil-dt);
        paintTitle(dt);
      }
    }
    function tick(now){
      if(now-last>=1000/48){draw(Math.min(.05,(now-last)/1000));last=now}
      frame=requestAnimationFrame(tick);
    }
    function sync(){
      cancelAnimationFrame(frame);
      if(motion.matches){light=0;mouse.on=false;sampleTitle();draw(0)}
      else if(visible&&!document.hidden){last=performance.now();frame=requestAnimationFrame(tick)}
    }
    function track(e){
      const rect=canvas.getBoundingClientRect();
      if(mouse.on&&activeUntil<.1&&Math.abs(mouse.y-height*.4)<height*.35)activeUntil=1.6;
      mouse.x=e.clientX-rect.left;mouse.y=e.clientY-rect.top;mouse.on=true;
      const bounds=title.getBoundingClientRect();
      if(e.clientY>bounds.top-110&&e.clientY<bounds.bottom+110)activeUntil=2;
    }
    const abort=new AbortController(),opts={signal:abort.signal,passive:true};
    for(const e of ['pointermove','pointerdown'])this.addEventListener(e,track,opts);
    for(const e of ['pointerleave','pointerup','pointercancel'])this.addEventListener(e,()=>{mouse.on=false;activeUntil=1.6},opts);
    motion.addEventListener('change',sync,opts);
    document.addEventListener('visibilitychange',sync,opts);
    const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()});
    const ro=new ResizeObserver(resize);
    io.observe(this);ro.observe(this);ro.observe(title);
    document.fonts.ready.then(()=>{if(!started)sampleTitle()});
    this.dispose=()=>{alive=false;abort.abort();cancelAnimationFrame(frame);io.disconnect();ro.disconnect()};
  }
});
