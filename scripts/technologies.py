"""Render standalone technology pages with the shared navigation and footer."""
from html import escape
from pathlib import Path
from math import sin, cos, pi
import re
dist=Path(__file__).resolve().parents[1]/'dist'
pages=[
('blockchain','Blockchain','software-development',
'Give suppliers, carriers and buyers a shared record of who approved each handoff. We connect that history to the systems your teams already use.',
[('Product traceability','Follow a batch from its origin to the receiving dock. Each partner signs its own handoff, so a disputed shipment has a clear sequence of events. During a recall, teams can quickly identify which locations received the affected batch.'),
('Document verification','Register a fingerprint of a certificate. A verifier can check whether their copy matches the issued version while the original stays in your document store. A QR code on the certificate can take reviewers straight to the verification page.'),
('Shared approvals','Write the conditions for releasing a purchase order into a smart contract. A missing signature keeps the order pending and shows the buyer what to resolve. For example, orders above a spending limit can require approval from both finance and purchasing.')],
'Tracing a shipment',
['Map the parties who can create, transfer and accept a batch. If one team controls every update, start with a conventional database.',
'Connect barcode scans to signed transfer events. Store the batch identifier and proof on the ledger while keeping invoices and personal data private.',
'Run a trial with two partners. Compare their records, test a rejected delivery and confirm that a correction leaves the original event visible.']),
('iot-development','IoT Development','iot',
'Connect equipment in the field to the people who maintain it. We build the software that takes a sensor reading all the way to a useful alert.',
[('Equipment monitoring','Track vibration, temperature and run time across machines. Give maintenance teams a history of changes before they inspect a fault. A rising vibration trend can prompt a bearing check during the next planned shutdown.'),
('Cold storage','See which room crossed its temperature limit and for how long. Route persistent exceptions to the shift supervisor and log the response. An escalation rule can notify a second operator if the first alert goes unanswered.'),
('Energy management','Compare meter readings with production schedules to find equipment that draws power between shifts. For example, an overnight spike could reveal a compressor running while the line is idle.')],
'Monitoring a cold room',
['Choose a sensor location, sampling interval and acceptable temperature range with the site operator. Check readings against a reference instrument.',
'Configure the gateway to send timestamped readings over MQTT. Buffer measurements locally during an outage and replay them when the connection returns.',
'Test an open door, a lost connection and a failing probe. Each needs a different alert so the operator knows what to check first.']),
('ar-vr-solutions','AR/VR Solutions','web-mobile',
'Let customers see a product in their own space or give teams a place to rehearse a task. We build augmented and virtual reality experiences for phones, browsers and headsets.',
[('Product previews','Place a true-scale model on a floor or countertop. Buyers can walk around it, change finishes and compare dimensions before ordering. A shopper can see whether a cabinet would block a doorway when fully open.'),
('Guided assembly','Overlay part names and fitting instructions on a physical demonstration unit. Technicians can repeat a step without going back to a printed manual. For example, a highlighted connector can show exactly where a cable belongs.'),
('Virtual walkthroughs','Explore a proposed showroom before construction. Review sight lines and fixture positions together, then mark changes for the design team. A reviewer can switch to a seated viewpoint to check whether signs remain visible.')],
'Placing a product in AR',
['Start with product dimensions and a design file. Simplify dense geometry and texture maps so the model loads quickly on the target phones.',
'Detect the floor, anchor the model and add gestures for rotation and placement. Keep the actual dimensions available beside the preview.',
'Compare scale and tracking in different rooms. Offer a rotatable 3D view when the device lacks AR support or the visitor declines camera access.']),
('computer-vision','Computer Vision','ai-automation',
'Turn camera images into inspection results. We build vision systems that locate defects, read labels and flag uncertain cases for a human reviewer.',
[('Visual inspection','Check a product for a missing component or a damaged seal. Highlight the area that needs a second look in the inspection image. Reviewers can tag a false alarm so engineers can investigate recurring issues like glare.'),
('Label reading','Extract batch numbers and expiry dates from packaging. Compare the text with the production order and send hard-to-read labels for review. A side-by-side view lets staff compare the original image with the extracted text.'),
('Inventory counts','Count visible items on a tray as it passes a camera. Save exceptions with the image so operators can investigate a mismatch. An overlay marks each counted item, making it easier to spot a missed or duplicate count.')],
'Checking a packaging line',
['Capture examples across shifts, including glare, motion blur and partially hidden labels. Define what counts as a defect with the inspection team.',
'Label a sample and test the detector on separate production runs. Compare missed defects with false alarms at several confidence thresholds.',
'Run alongside manual checks first. Review disagreements and record the camera position and lighting settings before rolling out to another line.']),
('machine-learning','Machine Learning','ai-automation',
'Use patterns in your operational data to forecast demand, spot unusual activity and plan the next decision. We build and monitor models inside your existing workflows.',
[('Demand forecasting','Estimate weekly orders by product and location. Show planners a likely range so they can adjust safety stock for uncertain periods. For a promotion, buyers can compare expected demand with stock already on order.'),
('Anomaly detection','Surface unusual changes in equipment data or transaction volumes. Group related signals so the team can investigate one event at a time. Show the usual range for that time of day alongside each flagged reading.'),
('Recommendations','Rank relevant products using recent interactions and availability. Apply catalogue rules before a suggestion reaches the shopper. For example, a camera shop can suggest only lenses that fit the selected camera body.')],
'Forecasting weekly orders',
['Combine past orders, promotions and stock levels. Flag stockouts so the model can distinguish low sales from a lack of inventory.',
'Test on later weeks that were held out of training. Compare predictions with a simple seasonal forecast by store and product category.',
'Send forecasts to the planning dashboard. Track errors after each week closes and review unexpected changes before retraining.'])]
def render(footer):
    shell=(dist/'contact.html').read_text()
    header=re.search('<header class="cm-header">.*?</header>',shell,re.S)[0]
    styles=''.join(re.findall('<link rel="stylesheet" href="/_next/[^>]*>',shell))
    folder=dist/'technologies'
    folder.mkdir(exist_ok=True)
    for i,(slug,name,service,intro,cases,title,steps) in enumerate(pages):
        href=f'/contact?service={service}&amp;technology={slug}'
        nextslug,nextname=pages[(i+1)%len(pages)][:2]
        items=''.join(f'<details {"open" if j==1 else ""} name="applications"><summary><small>0{j}</small>{heading}</summary><p>{copy}</p></details>' for j,(heading,copy) in enumerate(cases,1))
        flow=''.join(f'<li><b>{label}</b><p>{copy}</p></li>' for label,copy in zip(['01 / Define','02 / Build','03 / Validate'],steps))
        (folder/(slug+'.html')).write_text(f'''<!doctype html>{re.search('<html [^>]*>',shell)[0]}
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{name} | Code Matrixz</title><meta name="description" content="{escape(intro)}">
<link rel="icon" href="/brand-icon.webp"><link rel="stylesheet" href="/_preview/preview.css">{styles}
<link rel="stylesheet" href="/_preview/technology.css"><script defer src="/_preview/controls.js"></script></head>
<body>{header}<main class="technology">
<section class="tech-hero"><div><small>Technologies &nbsp; / &nbsp; 0{i+1}</small><h1>{name}</h1><p>{intro}</p>
<a class="tech-button" href="{href}">Discuss a project <span aria-hidden="true">↗</span></a></div>
{art(i)}</section>
<section class="applications"><h2>Where it <em>helps</em></h2><div>{items}</div></section>
<section class="example"><small>Example project</small><h2>{title}</h2><ol>{flow}</ol></section>
<section class="tech-end"><div><h2>What would you like to build?</h2><a class="tech-button" href="{href}">Get started <span aria-hidden="true">↗</span></a></div>
<a href="/technologies/{nextslug}"><small>Next technology</small>{nextname} →</a></section>
</main><footer class="cmf">{footer}</footer></body></html>''')

def art(index):
    def node(x,y,r=6):
        return f'<circle cx="{x}" cy="{y}" r="{r}" fill="#87ffec" stroke="#1dbda8" stroke-width="3"/>'
    def cube(x,y,k):
        return f'''<g transform="translate({x} {y}) scale({k})">
        <path fill="url(#face)" d="M0-94 82-47V47L0 94-82 47V-47Z"/>
        <path fill="#5fffd7" fill-opacity=".25" d="M0-94 82-47 0 0-82-47Z"/>
        <path fill="#022326" fill-opacity=".44" d="M0 0 82-47V47L0 94Z"/>
        <path d="M-82-47 0 0 82-47M0 0V94"/>
        <path opacity=".6" stroke-dasharray="5 6" d="M0-94V0M-82 47 0 0 82 47"/></g>'''
    if index==0:
        points=[(96,118),(424,118),(96,308),(424,308)]
        content='<path class="signal" d="M96 118 424 308M424 118 96 308M96 118V308H424V118Z"/>'
        content+=''.join(cube(x,y,.49) for x,y in points)+cube(260,213,1.09)
    elif index==1:
        content=''.join(f'<circle cx="260" cy="210" r="{r}" opacity=".4" class="echo" style="animation-delay:-{j}s"/>' for j,r in enumerate([78,130,179]))
        for j in range(6):
            x,y=round(260+162*cos(j*pi/3)),round(210+162*sin(j*pi/3))
            content+=f'<path class="signal" d="M260 210L{x} {y}"/><rect x="{x-22}" y="{y-22}" width="44" height="44" rx="10" fill="url(#face)"/>'+node(x,y)
        content+='<circle cx="260" cy="210" r="65" fill="url(#face)"/><path stroke-width="6" stroke-linecap="round" d="M222 202Q260 169 298 202M237 218Q260 198 283 218"/>'+node(260,232)
    elif index==2:
        content='<path fill="url(#face)" d="M42 295 260 194 478 295 260 397Z"/><path opacity=".55" d="M42 295H478M260 194V397M150 245 370 345M150 345 370 245"/>'
        content+='<ellipse cx="260" cy="297" rx="117" ry="51" class="signal"/><g class="float">'+cube(260,169,1.13)+'</g><path stroke-width="5" d="M74 127V70H131M389 70H446V127M446 294V351H389M131 351H74V294"/>'
    elif index==3:
        content='<rect x="60" y="57" width="400" height="306" rx="30" fill="url(#face)"/><path stroke-width="5" d="M116 149V111H154M366 111H404V149M404 271V309H366M154 309H116V271"/>'
        content+='<path d="M105 210Q260 38 415 210Q260 382 105 210Z" fill="#052321"/><circle cx="260" cy="210" r="66" fill="url(#face)"/><circle cx="260" cy="210" r="47" stroke-dasharray="2 5" stroke-width="12"/><circle cx="260" cy="210" r="27" fill="#061719"/>'+node(274,195,9)+'<path class="scan" stroke-width="4" d="M45 210H475"/>'
    else:
        layers=[[(68+i*96,210+(j-(k-1)/2)*50) for j in range(k)] for i,k in enumerate([3,5,7,5,2])]
        content=''.join(f'<path opacity=".25" d="M{x} {y}L{u} {v}"/>' for a,b in zip(layers,layers[1:]) for x,y in a for u,v in b)
        content+='<path class="signal" stroke-width="3" d="M68 160 164 260 260 110 356 210 452 185M68 260 164 160 260 310 356 260 452 235"/>'
        content+=''.join(node(x,y,9) for layer in layers for x,y in layer)
    return f'''<svg class="tech-art" viewBox="0 0 520 420" aria-hidden="true" fill="none" stroke="#5bedcf" stroke-width="1.8" stroke-linejoin="round">
    <defs><linearGradient id="face" x2=".65" y2="1"><stop stop-color="#1fae94"/><stop offset="1" stop-color="#032529"/></linearGradient></defs>
    {content}</svg>'''
