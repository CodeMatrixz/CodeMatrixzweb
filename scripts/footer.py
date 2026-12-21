"""Render the shared static footer for initial page loads and client navigation."""
from pathlib import Path
from html import escape
import json, re
from datetime import date
from urllib.parse import quote

site=Path(__file__).resolve().parents[1]
dist=site/'dist'
business=json.loads((site/'src/business.json').read_text())
social=business['social']
public=business['source'].rstrip('/')
icons={
 'Instagram':'<g fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.3"/></g><circle cx="17.5" cy="6.5" r="1.3"/>',
 'Facebook':'<path d="M14 23V13h3.5l.6-4H14V6.6c0-1.2.4-2.1 2.1-2.1h2.2V1.1C17.5 1 16.3.8 15 .8c-3.5 0-5.6 2-5.6 5.6V9H6v4h3.4v10Z"/>',
 'YouTube':'<path fill-rule="evenodd" d="M12 4C2 4 1 4 1 12s1 8 11 8 11 0 11-8S22 4 12 4ZM10 8.5v7l6-3.5Z"/>',
 'LinkedIn':'<circle cx="4.5" cy="4.5" r="2.4"/><path d="M2.4 8h4.2v14H2.4ZM9 8h4v2c1-1.5 2.5-2.4 4.3-2.4 4 0 4.9 2.6 4.9 6.4v8H18v-7.3c0-1.8-.3-3.4-2.3-3.4-2.2 0-2.5 1.7-2.5 3.4V22H9Z"/>',
 'Twitter':'<path d="M22.8 5.8a9 9 0 0 1-2.5.7 4.5 4.5 0 0 0 2-2.5 9 9 0 0 1-2.9 1.1 4.5 4.5 0 0 0-7.7 4.1A12.8 12.8 0 0 1 2.4 4.5a4.5 4.5 0 0 0 1.4 6 4.5 4.5 0 0 1-2-.6 4.5 4.5 0 0 0 3.6 4.5 4.6 4.6 0 0 1-2 .1 4.5 4.5 0 0 0 4.2 3.1A9.1 9.1 0 0 1 1 19.5 12.8 12.8 0 0 0 20.7 8.7v-.6a9 9 0 0 0 2.1-2.3Z"/>'
}
def link(url,label,attrs=''):
    new=' target="_blank" rel="noopener noreferrer"' if url.startswith('https://') else ''
    return f'<a href="{escape(url)}"{new}{attrs}>{label}</a>'
def column(name,items):
    links=''.join('<li>'+link(url,escape(label))+'</li>' for label,url in items)
    return f'<nav aria-label="Footer {name}"><h2>{name}</h2><ul>{links}</ul></nav>'
services=[(name,'/services/'+slug) for slug,name in list(business['services'].items())[:5]]
import runpy
tech=runpy.run_path(str(site/'scripts/technologies.py'))
technologies=[(name,'/technologies/'+slug) for slug,name,*_ in tech['pages']]
company=[('About Us','/about'),('Case Studies','/case-studies'),('Blog','/blog'),('Careers','/careers'),('Contact','/contact')]
profiles=[]
for name,path in icons.items():
    label=name
    url=social.get(name.lower())
    if name=='Twitter' and not url:
        profiles.append(f'<a role="link" aria-disabled="true" aria-label="Twitter / X" title="Twitter / X"><svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="currentColor">{path}</svg></a>')
        continue
    profiles.append(link(url,'<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="currentColor">'+path+'</svg>',f' aria-label="{label}" title="{label}"'))
def contact(href,label,path):
    icon=f'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{path}</svg>'
    return link(href,icon+escape(label))
email=contact('mailto:'+business['email'],business['email'],'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/>')
phone=contact('tel:'+business['phone'],business['phoneDisplay'],'<path d="M5 3h3l2 5-2 2a15 15 0 0 0 6 6l2-2 5 2v3c0 1.2-1 2.1-2.2 2C10 20 4 14 3 5.2 2.9 4 3.8 3 5 3Z"/>')
logo=link('/','<img src="/brand-logo.svg" alt="Code Matrixz home" width="512" height="145">')
content='<div class="cmf-wrap"><div class="cmf-grid"><div class="cmf-brand">'+logo
content+='<p>Code Matrixz builds custom software, AI automation, cloud infrastructure and enterprise solutions for businesses.</p><div class="cmf-contact">'+email+phone+'</div></div>'
content+=column('Quick Links',company)+column('Our Expertise',services)+column('Technologies',technologies)
content+='<div class="cmf-connect"><h2>Connect With Us</h2><div class="cmf-social">'+''.join(profiles)+'</div></div></div>'
content+='<div class="cmf-base">© '+str(date.today().year)+' Code Matrixz. All rights reserved.</div></div>'
layout=next(dist.glob('_next/static/chunks/app/layout-*.js'))
js=layout.read_text()
if 'var E=r(8731),F=r(33276),L=r(13692);let z=' in js:
    i=js.index('var E=r(8731),F=r(33276),L=r(13692);let z=')
    j=js.index('M=["/","/about","/services"',i)
    js=js[:i]+'let '+js[j:]
i=js.index('(0,s.jsx)("footer",{className:')
j=js.index(']})}}},e=>',i)
layout.write_text(js[:i]+'(0,s.jsx)("footer",{className:"cmf",dangerouslySetInnerHTML:{__html:'+json.dumps(content)+'}})'+js[j:])
for page in dist.rglob('*.html'):
    text=page.read_text()
    result=re.sub(r'<footer class="(?:relative z-10 bg-\[#0B1F2E\] overflow-hidden|cmf)">.*?</footer>',lambda m:'<footer class="cmf">'+content+'</footer>',text,flags=re.S)
    if text!=result:page.write_text(result)

tech['render'](content)
runpy.run_path(str(site/'scripts/blog.py'))['render'](content)
