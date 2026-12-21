"""Build a static article library with shared navigation and inline vector covers."""
from pathlib import Path
from html import escape as e
from math import sin,cos,pi
import re, json
root=Path(__file__).resolve().parents[1]
dist=root/'dist'
def art(n):
    # Flowing engraved lines around a different central object for each story.
    wave=''.join(f'<path d="M-5 {200+i*6} C180 {50+i*3} 355 {490-i*5} 650 {65+i*8}"/>' for i in range(36))
    pat=f'<g opacity=".23" stroke-width="1">{wave}</g>'
    def rings(x,y,r):
        return ''.join(f'<circle cx="{x}" cy="{y}" r="{r-i*7}" opacity="{1-i*.065}"/>' for i in range(12))
    def tile(x,y,r,body):
        return f'<g transform="translate({x} {y}) rotate({r})"><rect x="-123" y="-78" width="246" height="156" rx="18" fill="url(#ink{n})"/>{body}</g>'
    def disc(x,y,r):
        return f'<circle cx="{x}" cy="{y}" r="{r}" fill="url(#light{n})" stroke="#c8fff8"/>'
    check='<path stroke-width="8" stroke="#061917" d="M-19 1 -5 15 22-15"/>'
    if n==0:
        core=tile(270,138,-18,'<path stroke-width="28" d="M-122-31H122" opacity=".7"/>')
        core+=tile(353,216,10,'<rect x="-96" y="-31" width="47" height="36" rx="7" fill="#65f4cb"/><path stroke="#104037" d="M-96-13H-49M-73-31V5"/><path stroke-width="6" stroke="#b3ffee" d="M-94 43H-60M-44 43H-10M6 43H40M56 43H90"/>')
        core+='<g transform="translate(453 144)">'+disc(0,0,43)+check+'</g>'
    elif n==1:
        core='<path fill="url(#ink1)" d="M320 42L429 85V164Q429 268 320 318Q211 268 211 164V85Z"/>'
        core+='<path stroke-width="8" d="M290 177V146A30 30 0 0 1 350 146V177"/><rect x="268" y="167" width="104" height="70" rx="11" fill="url(#light1)"/><path stroke="#064136" stroke-width="10" d="M320 195V212"/>'
    elif n==2:
        core=''.join(f'<rect x="{150+i*58}" y="{292-h}" width="37" height="{h}" rx="7" fill="url(#ink2)"/>' for i,h in enumerate([75,125,89,168,131,211]))
        core+='<path stroke="#cfffee" stroke-width="4" d="M135 191L223 127 289 156 358 87 415 118 504 44"/>'+disc(504,44,12)
    elif n==3:
        core=rings(320,180,135)+'<path stroke-width="12" d="M200 153H440L402 115M440 207H200L238 245"/>'
    elif n==4:
        core=''.join(tile(305,135+i*48,-9,'<path stroke-width="5" d="M-90-39H10M-90-8H88M-90 23H41"/>') for i in range(3))
        core+='<circle cx="399" cy="189" r="60" fill="#0e3c39" fill-opacity=".83" stroke-width="8"/><path stroke-width="16" d="M441 231L487 277"/>'+disc(399,189,14)
    elif n==5:
        core=''.join(f'<path fill="url(#ink5)" d="M193 {y}v51a127 37 0 0 0 254 0v-51Z"/><ellipse cx="320" cy="{y}" rx="127" ry="37" fill="#155551"/>'+disc(234,y+57,6) for y in [217,154,91])
        core+='<path d="M487 235 A178 148 0 0 0 174 87L164 45M174 87L216 76" stroke-width="5"/>'
    elif n==6:
        core=rings(320,180,139)+'<path fill="url(#ink6)" d="M320 65L453 283H187Z"/><path stroke="#d1fff6" stroke-width="16" d="M320 145V207M320 241V242"/>'
    elif n==7:
        core=tile(321,180,-7,'<path stroke-width="9" d="M-51-26L-82 0 -51 26M51-26L82 0 51 26M12-40L-12 40"/>')
        core+='<g transform="translate(423 246)">'+disc(0,0,42)+check+'</g>'
    elif n==8:
        core=rings(320,180,136)+'<path stroke-width="6" stroke="#cefff7" d="M100 180H227L260 122 299 241 345 76 383 206 408 180H535"/>'+disc(535,180,11)
    else:
        core=disc(320,180,129)+'<g stroke="#063531" opacity=".7">'+''.join(f'<ellipse cx="320" cy="180" rx="{k}" ry="129"/><ellipse cx="320" cy="180" rx="129" ry="{k}"/>' for k in (35,75,112))+'</g><ellipse transform="rotate(-22 320 180)" cx="320" cy="180" rx="209" ry="51" stroke="#eefffd" stroke-width="3"/>'+disc(514,106,11)
    return f'''<svg class="jb-art" aria-hidden="true" viewBox="0 0 640 360" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
<defs><linearGradient id="ink{n}" x2=".86" y2="1"><stop stop-color="currentColor"/><stop offset=".38" stop-color="#115451"/><stop offset="1" stop-color="#021618"/></linearGradient>
<linearGradient id="light{n}" x2=".75" y2="1"><stop stop-color="#efffff"/><stop offset="1" stop-color="currentColor"/></linearGradient></defs>
{pat}<g class="jb-motion">{core}</g></svg>'''
def render(footer):
    shell=(dist/'contact.html').read_text()
    header=re.search('<header class="cm-header">.*?</header>',shell,re.S)[0]
    styles=''.join(re.findall('<link rel="stylesheet" href="/_next/[^>]*>',shell))
    def page(title,desc,body):
        return f'''<!doctype html>{re.search('<html [^>]*>',shell)[0]}
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)} | Code Matrixz</title><meta name="description" content="{e(desc)}">
<link rel="icon" href="/brand-icon.webp"><link rel="stylesheet" href="/_preview/preview.css">{styles}
<link rel="stylesheet" href="/_preview/blog.css"><script defer src="/_preview/controls.js"></script><script defer src="/_preview/blog.js"></script></head>
<body>{header}<main class="journal">{body}</main><footer class="cmf">{footer}</footer></body></html>'''
    posts=[]
    for file,topic in [('lead','Finance'),('ai','AI'),('it','IT'),('finance','Finance')]:
        for p in json.loads((root/'src/journal'/f'{file}.json').read_text()):
            p['topic']=topic
            posts.append(p)
    posts=[posts[i] for i in (0,1,4,7,2,5,8,3,6,9)]
    folder=dist/'blog'
    folder.mkdir(exist_ok=True)
    def label(p):
        return f'<small>{p["topic"]} <span>· &nbsp; 5 min read</span></small>'
    def card(i):
        p=posts[i]
        return f'''<a class="jb-card" data-topic="{p['topic']}" href="/blog/{p['slug']}">{art(i)}
<div>{label(p)}<h2>{e(p['title'])}</h2><p>{e(p['deck'])}</p><strong>Read article ↗</strong></div></a>'''
    filters=''.join(f'<button type="button" aria-pressed="{str(t=="All").lower()}">{t}</button>' for t in ['All','AI','IT','Finance'])
    index='''<div class="jb-wrap"><div class="jb-top"><h1>Engineering <em>blog</em></h1>
<div class="jb-filter" role="group" aria-label="Filter articles" hidden>'''+filters+'''</div></div>
<div class="jb-grid">'''+''.join(map(card,range(10)))+'</div></div>'
    (dist/'blog.html').write_text(page('Engineering blog','Explore open questions in AI, IT operations and financial software through ten practical engineering stories.',index))
    for i,p in enumerate(posts):
        toc=copy=''
        for j,s in enumerate(p['sections'],1):
            title=e(s['heading'])
            toc+=f'<a href="#part-{j}">{title}</a>'
            copy+=f'<section id="part-{j}"><h2>{title}</h2>'+''.join('<p>'+e(t)+'</p>' for t in s['paragraphs'])+'</section>'
        links=''.join(f'<a href="{e(s["url"])}" target="_blank" rel="noopener noreferrer">{e(s["title"])} ↗</a>' for s in p['sources'])
        following=next(q for q in posts[i+1:]+posts[:i] if q['topic']==p['topic'])
        story=f'''<div class="jb-meter" aria-hidden="true"></div><article class="jb-wrap">
<a class="jb-back" href="/blog">← All articles</a>
<div class="jb-head" data-topic="{p['topic']}"><div>{label(p)}<h1>{e(p['title'])}</h1><p>{e(p['deck'])}</p></div>{art(i)}</div>
<div class="jb-reading"><aside><nav aria-label="Article contents"><small>In this article</small>{toc}<a href="#sources">Further reading</a></nav></aside>
<div class="jb-body">{copy}<section id="sources"><h2>Further reading</h2>{links}</section>
<a class="jb-next" href="/blog/{following['slug']}"><small>More in {p['topic']}</small>{e(following['title'])} →</a>
<a class="jb-back" href="/blog">← All articles</a></div></div></article>'''
        (folder/(p['slug']+'.html')).write_text(page(p['title'],p['deck'],story))
