(() => {
  const filters = document.querySelector('.jb-filter')
  if (filters) {
    const cards = [...document.querySelectorAll('.jb-card')]
    const buttons = [...filters.querySelectorAll('button')]
    const apply = () => {
      const selected = buttons.find(b => b.textContent === location.hash.slice(1)) || buttons[0]
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b === selected)))
      cards.forEach(c => c.hidden = selected !== buttons[0] && c.dataset.topic !== selected.textContent)
    }
    buttons.forEach(b => b.onclick = () => {location.hash = b.textContent})
    window.addEventListener('hashchange', apply)
    apply()
    filters.hidden = false
    return
  }
  const meter = document.querySelector('.jb-meter')
  const sections = [...document.querySelectorAll('.jb-body section')]
  const nav = [...document.querySelectorAll('.jb-reading nav a')]
  let scheduled = false, active = -1
  function update() {
    scheduled = false
    const end = sections.at(-1).getBoundingClientRect().bottom + scrollY - innerHeight
    const i = Math.max(0, sections.filter(el => el.getBoundingClientRect().top < innerHeight * .33).length - 1)
    meter.style.transform = 'scaleX(' + Math.min(1,scrollY / Math.max(1,end)) + ')'
    if (active !== i) {
      active = i
      nav.forEach((a,j) => j === i ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'))
    }
  }
  function queue() {
    if (!scheduled) requestAnimationFrame(update)
    scheduled = true
  }
  window.addEventListener('scroll', queue, {passive:true})
  window.addEventListener('resize', queue)
  window.addEventListener('load', queue)
  update()
})()
