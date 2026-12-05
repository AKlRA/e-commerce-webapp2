/* Mitti Kiln: storefront behaviour. No dependencies. */
(() => {
  const M = window.Mitti || {}
  const $ = (s, el = document) => el.querySelector(s)
  const $$ = (s, el = document) => [...el.querySelectorAll(s)]
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

  /* ------------------------------------------------------------------ */
  /* Money                                                              */
  /* ------------------------------------------------------------------ */
  function formatMoney(cents, format = M.moneyFormat || '{{amount}}') {
    const n = Number(cents) / 100
    const fmt = (num, dec, th = ',', d = '.') => {
      const [i, f] = num.toFixed(dec).split('.')
      return i.replace(/\B(?=(\d{3})+(?!\d))/g, th) + (f ? d + f : '')
    }
    return format.replace(/\{\{\s*(\w+)\s*\}\}/, (_, k) => {
      switch (k) {
        case 'amount_no_decimals': return fmt(n, 0)
        case 'amount_with_comma_separator': return fmt(n, 2, '.', ',')
        case 'amount_no_decimals_with_comma_separator': return fmt(n, 0, '.')
        case 'amount_with_apostrophe_separator': return fmt(n, 2, "'")
        default: return fmt(n, 2)
      }
    })
  }

  /* ------------------------------------------------------------------ */
  /* Toast                                                              */
  /* ------------------------------------------------------------------ */
  let toastTimer
  function toast(msg) {
    const el = $('[data-toast]')
    if (!el) return
    el.textContent = msg
    el.classList.add('is-on')
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.remove('is-on'), 2600)
  }

  /* ------------------------------------------------------------------ */
  /* Drawers: cart, menu, search (focus trap, Esc, scroll lock)         */
  /* ------------------------------------------------------------------ */
  let lastFocus = null
  const focusables = (el) => $$('a[href], button:not([disabled]), input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])', el).filter((n) => n.offsetParent !== null)

  function openDrawer(name) {
    const d = $(`[data-drawer="${name}"]`)
    if (!d) return false
    closeDrawers()
    lastFocus = document.activeElement
    d.classList.add('is-open')
    d.setAttribute('aria-hidden', 'false')
    document.body.classList.add('is-locked')
    $$(`[data-drawer-open="${name}"]`).forEach((b) => b.setAttribute('aria-expanded', 'true'))
    const panel = $('.drawer__panel', d)
    setTimeout(() => {
      const input = $('input[type="search"]', d)
      ;(input || panel).focus({ preventScroll: true })
    }, 60)
    return true
  }
  function closeDrawers() {
    $$('.drawer.is-open').forEach((d) => {
      d.classList.remove('is-open')
      d.setAttribute('aria-hidden', 'true')
      $$(`[data-drawer-open="${d.dataset.drawer}"]`).forEach((b) => b.setAttribute('aria-expanded', 'false'))
    })
    document.body.classList.remove('is-locked')
    if (lastFocus) { lastFocus.focus({ preventScroll: true }); lastFocus = null }
  }
  document.addEventListener('click', (e) => {
    const open = e.target.closest('[data-drawer-open]')
    if (open) {
      if (open.dataset.drawerOpen === 'cart' && M.cartType === 'page') return
      if (openDrawer(open.dataset.drawerOpen)) e.preventDefault()
      return
    }
    if (e.target.closest('[data-drawer-close]')) closeDrawers()
  })
  document.addEventListener('keydown', (e) => {
    const d = $('.drawer.is-open')
    if (!d) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openDrawer('search') }
      return
    }
    if (e.key === 'Escape') closeDrawers()
    if (e.key === 'Tab') {
      const f = focusables($('.drawer__panel', d))
      if (!f.length) return
      const first = f[0]
      const last = f[f.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
  })

  /* ------------------------------------------------------------------ */
  /* Cart (AJAX + Section Rendering API)                                */
  /* ------------------------------------------------------------------ */
  const cartSections = () => {
    const ids = ['cart-drawer']
    if ($('[data-cart-page]')) ids.push($('[data-cart-page]').closest('[id^="shopify-section-"]')?.id.replace('shopify-section-', ''))
    return ids.filter(Boolean)
  }

  function renderCart(sections) {
    if (!sections) return
    const parse = (html) => new DOMParser().parseFromString(html, 'text/html')
    if (sections['cart-drawer']) {
      const doc = parse(sections['cart-drawer'])
      const next = $('[data-cart-inner]', doc)
      const cur = $('[data-cart-inner]')
      if (next && cur) {
        cur.replaceWith(next)
        updateCount(Number(next.dataset.count))
      }
    }
    const page = $('[data-cart-page]')
    if (page) {
      const id = page.closest('[id^="shopify-section-"]')?.id.replace('shopify-section-', '')
      if (sections[id]) {
        const next = $('[data-cart-page-inner]', parse(sections[id]))
        const cur = $('[data-cart-page-inner]')
        if (next && cur) cur.replaceWith(next)
      }
    }
  }

  function updateCount(n) {
    $$('[data-cart-count]').forEach((b) => {
      b.textContent = n
      b.classList.toggle('is-empty', n === 0)
      b.classList.remove('is-bump')
      void b.offsetWidth
      b.classList.add('is-bump')
    })
  }

  async function cartFetch(url, body) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ ...body, sections: cartSections(), sections_url: window.location.pathname }),
    })
    const data = await res.json()
    if (!res.ok || data.status) throw new Error(data.description || data.message || M.strings?.error || 'Error')
    return data
  }

  // add to cart: product page form and card quick-add
  document.addEventListener('submit', async (e) => {
    const form = e.target.closest('[data-product-form]')
    if (!form || M.cartType === 'page') return
    e.preventDefault()
    const btn = $('[type="submit"]', form)
    const err = $('[data-form-error]', form)
    if (err) err.hidden = true
    btn?.classList.add('is-loading')
    btn?.setAttribute('aria-busy', 'true')
    try {
      const fd = new FormData(form)
      const items = [{ id: Number(fd.get('id')), quantity: Number(fd.get('quantity') || 1) }]
      const data = await cartFetch(`${M.routes.cartAdd}.js`.replace('.js.js', '.js'), { items })
      renderCart(data.sections)
      if (!openDrawer('cart')) toast(M.strings?.added || 'Added')
    } catch (ex) {
      if (err) { err.textContent = ex.message; err.hidden = false } else toast(ex.message)
    } finally {
      btn?.classList.remove('is-loading')
      btn?.removeAttribute('aria-busy')
    }
  })

  // quantity change / remove in drawer and cart page
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-qty-change]')
    if (!b) return
    const line = b.closest('[data-line]')
    if (!line) return
    const list = line.closest('.lines')
    list?.classList.add('is-busy')
    try {
      const data = await cartFetch(`${M.routes.cartChange}.js`.replace('.js.js', '.js'), { line: Number(line.dataset.line), quantity: Number(b.dataset.qtyChange) })
      renderCart(data.sections)
    } catch (ex) {
      toast(ex.message)
      list?.classList.remove('is-busy')
    }
  })

  // gift note: save after typing stops
  let noteTimer
  document.addEventListener('input', (e) => {
    if (!e.target.matches('[data-cart-note]')) return
    clearTimeout(noteTimer)
    const note = e.target.value
    noteTimer = setTimeout(() => fetch(`${M.routes.cart}/update.js`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ note }) }), 500)
  })

  /* ------------------------------------------------------------------ */
  /* Product: variant picker, quantity, gallery dots, 3D glaze          */
  /* ------------------------------------------------------------------ */
  function initProduct(root = document) {
    $$('[data-product-section]', root).forEach((sec) => {
      const json = $('[data-product-json]', sec)
      const form = $('[data-product-form]', sec)
      if (!json || !form) return
      const product = JSON.parse(json.textContent)
      const idInput = $('[data-variant-id]', form)
      const addBtn = $('[data-add]', form)
      const addLabel = $('[data-add-label]', form)
      const addPrice = $('[data-add-price]', form)
      const priceWrap = $('[data-price-wrap] [data-price]', sec)

      const selected = () => $$('fieldset[data-option-index]', form).map((fs) => $('input:checked', fs)?.value)
      const glazeIndex = product.options.findIndex((o) => (M.glazeOptions || []).includes(String(o.name || o).toLowerCase()))

      function markAvailability(opts) {
        $$('fieldset[data-option-index]', form).forEach((fs) => {
          const i = Number(fs.dataset.optionIndex)
          $$('input[data-option]', fs).forEach((inp) => {
            const test = [...opts]
            test[i] = inp.value
            const v = product.variants.find((x) => x.options.every((o, k) => o === test[k]))
            inp.closest('.opt__value')?.classList.toggle('is-unavailable', !v || !v.available)
          })
        })
      }

      function update() {
        const opts = selected()
        const v = product.variants.find((x) => x.options.every((o, i) => o === opts[i]))
        $$('fieldset[data-option-index]', form).forEach((fs, i) => { const s = $('[data-option-value]', fs); if (s) s.textContent = opts[i] })
        markAvailability(opts)
        if (!v) {
          addBtn.disabled = true
          addLabel.textContent = M.strings?.unavailable || 'Unavailable'
          return
        }
        idInput.value = v.id
        addBtn.disabled = !v.available
        addLabel.textContent = v.available ? M.strings?.addToCart : M.strings?.soldOut
        if (addPrice) addPrice.textContent = formatMoney(v.price)
        if (priceWrap) {
          const now = $('.price__now', priceWrap)
          if (now) now.textContent = formatMoney(v.price)
          let was = $('.price__was', priceWrap)
          priceWrap.classList.toggle('price--sale', v.compare_at_price > v.price)
          if (v.compare_at_price > v.price) {
            if (!was) { was = document.createElement('s'); was.className = 'price__was'; priceWrap.append(was) }
            was.textContent = formatMoney(v.compare_at_price)
          } else if (was) was.remove()
        }
        const url = new URL(window.location.href)
        url.searchParams.set('variant', v.id)
        window.history.replaceState({}, '', url)
        if (v.featured_media) {
          const target = $(`[data-media-id="${v.featured_media.id}"]`, sec)
          const track = $('[data-gallery-track]', sec)
          if (target && track) {
            if (track.scrollWidth > track.clientWidth + 4) track.scrollTo({ left: target.offsetLeft, behavior: reduce.matches ? 'auto' : 'smooth' })
          }
        }
        if (glazeIndex > -1) {
          const name = String(opts[glazeIndex]).toLowerCase()
          const hex = (M.glazes || {})[name]
          document.dispatchEvent(new CustomEvent('kiln:glaze', { detail: name === 'raw' || !hex ? { raw: true, hex } : { hex } }))
        }
      }
      form.addEventListener('change', (e) => { if (e.target.matches('[data-option]')) update() })
      markAvailability(selected())

      // quantity stepper
      $$('[data-qty]', sec).forEach((q) => {
        const input = $('input', q)
        q.addEventListener('click', (e) => {
          const b = e.target.closest('[data-qty-step]')
          if (!b) return
          input.value = Math.max(1, Number(input.value || 1) + Number(b.dataset.qtyStep))
        })
      })

      // mobile gallery dots
      const track = $('[data-gallery-track]', sec)
      const dots = $('[data-gallery-dots]', sec)
      if (track && dots) {
        const items = [...track.children]
        dots.innerHTML = items.map(() => '<span></span>').join('')
        const spans = [...dots.children]
        const mark = () => {
          const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth))
          spans.forEach((s, k) => s.classList.toggle('is-active', k === i))
        }
        track.addEventListener('scroll', mark, { passive: true })
        mark()
      }
    })
  }

  // related products load after the page
  function initRecommendations(root = document) {
    $$('[data-recommendations]', root).forEach((el) => {
      if (el.children.length) return
      const io = new IntersectionObserver(async ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        try {
          const html = await (await fetch(el.dataset.url)).text()
          const next = $('[data-recommendations]', new DOMParser().parseFromString(html, 'text/html'))
          if (next && next.children.length) { el.innerHTML = next.innerHTML; initReveals(el); initSplit(el) }
        } catch { /* recommendations are optional */ }
      }, { rootMargin: '600px' })
      io.observe(el)
    })
  }

  /* ------------------------------------------------------------------ */
  /* Collection: filters + sort without full reloads                    */
  /* ------------------------------------------------------------------ */
  function initCollection() {
    const sec = $('[data-collection]')
    if (!sec) return
    const id = sec.closest('[id^="shopify-section-"]')?.id.replace('shopify-section-', '')
    const go = async (params) => {
      const url = `${window.location.pathname}?${params.toString()}`
      const res = $('[data-plp-results]')
      res?.classList.add('is-loading')
      try {
        const html = await (await fetch(`${url}${url.includes('?') ? '&' : '?'}section_id=${id}`)).text()
        const doc = new DOMParser().parseFromString(html, 'text/html')
        const next = $('[data-plp-results]', doc)
        const nextFilters = $('[data-filters]', doc)
        if (next && res) { res.replaceWith(next); initReveals(next) }
        const curFilters = $('[data-filters]')
        if (nextFilters && curFilters) curFilters.replaceWith(nextFilters)
        window.history.replaceState({}, '', url)
        bind()
      } catch {
        window.location.href = url
      }
    }
    const bind = () => {
      const filters = $('[data-filters]')
      filters?.addEventListener('change', () => {
        const p = new URLSearchParams(new FormData(filters))
        for (const [k, v] of [...p]) if (v === '') p.delete(k)
        go(p)
      })
      $('[data-sort]')?.addEventListener('change', (e) => {
        const p = new URLSearchParams(window.location.search)
        p.set('sort_by', e.target.value)
        go(p)
      })
    }
    bind()
  }

  /* ------------------------------------------------------------------ */
  /* Predictive search                                                  */
  /* ------------------------------------------------------------------ */
  function initSearch() {
    const input = $('[data-search-input]')
    const out = $('[data-search-results]')
    if (!input || !out) return
    let timer
    let ctrl
    input.addEventListener('input', () => {
      clearTimeout(timer)
      const q = input.value.trim()
      if (!q) { out.innerHTML = ''; return }
      timer = setTimeout(async () => {
        ctrl?.abort()
        ctrl = new AbortController()
        try {
          const res = await fetch(`${M.routes.search}?q=${encodeURIComponent(q)}&resources[type]=product&resources[limit]=6&section_id=predictive-search`, { signal: ctrl.signal })
          const html = await res.text()
          const doc = new DOMParser().parseFromString(html, 'text/html')
          const sec = $('.shopify-section', doc) || doc.body
          out.innerHTML = sec.innerHTML
        } catch { /* typing faster than the network */ }
      }, 180)
    })
  }

  /* ------------------------------------------------------------------ */
  /* Header: hide on scroll down, solid after leaving the top           */
  /* ------------------------------------------------------------------ */
  function initHeader() {
    const h = $('[data-header]')
    if (!h) return
    const first = $('#main > .shopify-section:first-child [data-header-overlay]')
    if (first && h.classList.contains('header--overlay')) {
      h.classList.add('is-over-hero')
      h.classList.toggle('is-light', first.dataset.headerTone === 'light')
    }
    else h.classList.remove('header--overlay')
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      h.classList.toggle('is-scrolled', y > 8)
      const goingDown = y > last && y > 240
      if (!$('.drawer.is-open')) h.classList.toggle('is-hidden', goingDown)
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
  }

  /* ------------------------------------------------------------------ */
  /* Reveals, split headings, counters, line drawings                    */
  /* ------------------------------------------------------------------ */
  let revealIO
  function initReveals(root = document) {
    const els = $$('[data-reveal], [data-split]', root)
    if (!document.documentElement.classList.contains('has-reveals') || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'))
      return
    }
    revealIO = revealIO || new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return
        e.target.classList.add('is-in')
        revealIO.unobserve(e.target)
        $$('[data-count]', e.target).forEach(countUp)
      })
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' })
    els.forEach((el) => revealIO.observe(el))
  }

  function initSplit(root = document) {
    $$('[data-split]', root).forEach((el) => {
      if (el.dataset.splitDone) return
      el.dataset.splitDone = '1'
      let wi = 0
      const walk = (node) => {
        ;[...node.childNodes].forEach((child) => {
          if (child.nodeType === 3) {
            const parts = child.textContent.split(/(\s+)/)
            const frag = document.createDocumentFragment()
            parts.forEach((p) => {
              if (!p) return
              if (/^\s+$/.test(p)) { frag.append(p); return }
              const w = document.createElement('span')
              w.className = 'w'
              const inner = document.createElement('span')
              inner.style.setProperty('--wi', wi++)
              inner.textContent = p
              w.append(inner)
              frag.append(w)
            })
            child.replaceWith(frag)
          } else if (child.nodeType === 1 && child.tagName !== 'BR') {
            if (child.tagName === 'EM') {
              // keep italic letters inside their word: wrap the em itself
              const w = document.createElement('span')
              w.className = 'w'
              const inner = document.createElement('span')
              inner.style.setProperty('--wi', wi++)
              child.replaceWith(w)
              inner.append(child)
              w.append(inner)
            } else walk(child)
          }
        })
      }
      walk(el)
      // re-join words split around an italic letter: "N" + <em>o</em> must stay together
      $$('.w + .w', el).forEach((w) => {
        const prev = w.previousSibling
        if (prev && prev.nodeType === 1 && prev.classList.contains('w')) {
          prev.firstChild.append(...w.firstChild.childNodes)
          w.remove()
        }
      })
    })
  }

  function countUp(el) {
    const raw = el.dataset.count
    const target = Number(String(raw).replace(/[^\d.]/g, ''))
    if (!isFinite(target) || reduce.matches) return
    const dur = 1400
    const t0 = performance.now()
    const fmt = (n) => (raw.includes(',') || target >= 1000 ? Math.round(n).toLocaleString('en-IN') : Math.round(n))
    const step = (t) => {
      const k = clamp((t - t0) / dur, 0, 1)
      el.textContent = fmt(target * (1 - Math.pow(1 - k, 4)))
      if (k < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }

  /* ------------------------------------------------------------------ */
  /* Scroll scenes: --p progress on pinned sections, parallax           */
  /* ------------------------------------------------------------------ */
  const scenes = []
  function initScenes(root = document) {
    $$('[data-scene]', root).forEach((el) => {
      if (el.__scene) return
      el.__scene = true
      scenes.push(el)
    })
    $$('[data-parallax]', root).forEach((el) => { if (!el.__px) { el.__px = true; scenes.push(el) } })
    tickScenes()
  }

  const fmtClock = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(Math.floor(min % 60)).padStart(2, '0')}`
  function processState(el, p) {
    const peak = Number($('[data-temp]', el)?.dataset.peak || 1280)
    // room temperature until the fire step, ramp to peak, then cool
    let temp = 24
    if (p > 0.42 && p < 0.58) temp = 24 + (p - 0.42) * 100 // drying warmth, up to 40
    if (p >= 0.58 && p < 0.76) temp = 40 - (p - 0.58) * (16 / 0.18) // back to room temperature
    if (p >= 0.76) {
      const up = clamp((p - 0.76) / 0.12, 0, 1)
      const down = clamp((p - 0.9) / 0.1, 0, 1)
      temp = 24 + (peak - 24) * Math.sin(up * Math.PI / 2) * (1 - down * 0.93)
    }
    const heat = clamp(1 - Math.abs(p - 0.86) / 0.12, 0, 1)
    el.style.setProperty('--heat', heat.toFixed(3))
    const t = $('[data-temp]', el)
    if (t && !el.__tempW) {
      // reserve the width of the widest reading so the layout never shifts as digits are added
      t.textContent = peak.toLocaleString('en-IN')
      t.style.minWidth = '0'
      const fs = parseFloat(getComputedStyle(t).fontSize) || 16
      el.__tempW = t.getBoundingClientRect().width / fs + 0.04
      t.style.minWidth = ''
      el.style.setProperty('--temp-w', `${el.__tempW.toFixed(3)}em`)
    }
    if (t) t.textContent = Math.round(temp).toLocaleString('en-IN')
    const c = $('[data-clock]', el)
    if (c) c.textContent = fmtClock(p * 36 * 60)
    const steps = $$('.pstep', el)
    const n = steps.length || 1
    // the engine's stages: 0-.18 wedge, .18-.40 throw, .40-.58 dry, .58-.76 glaze, .76-1 fire
    const bounds = n === 5 ? [0.18, 0.4, 0.58, 0.76, 1.01] : steps.map((_, i) => (i + 1) / n + 0.001)
    const active = bounds.findIndex((b) => p < b)
    if (el.__active !== active) {
      el.__active = active
      steps.forEach((s, i) => s.classList.toggle('is-active', i === active))
      $$('.pphoto', el).forEach((ph, i) => {
        ph.classList.toggle('was-active', i < active)
        ph.classList.toggle('is-active', i === active)
      })
    }
  }

  let ticking = false
  function tickScenes() {
    if (ticking) return
    ticking = true
    requestAnimationFrame(() => {
      ticking = false
      const vh = window.innerHeight
      scenes.forEach((el) => {
        const r = el.getBoundingClientRect()
        if (r.bottom < -vh || r.top > vh * 2) return
        if (el.hasAttribute('data-scene')) {
          const p = clamp(-r.top / Math.max(1, r.height - vh), 0, 1)
          el.style.setProperty('--p', p.toFixed(4))
          if (el.dataset.scene === 'process') processState(el, p)
        } else if (!reduce.matches) {
          const p = (r.top + r.height / 2 - vh / 2) / vh
          el.style.setProperty('--py', `${clamp(-p * 5, -6, 6).toFixed(2)}%`)
        }
      })
    })
  }
  window.addEventListener('scroll', tickScenes, { passive: true })
  window.addEventListener('resize', tickScenes)

  /* ------------------------------------------------------------------ */
  /* Marquee: seamless loop, leans with scroll speed                    */
  /* ------------------------------------------------------------------ */
  function initMarquees(root = document) {
    $$('[data-marquee]', root).forEach((track) => {
      if (track.__m) return
      track.__m = true
      const group = track.firstElementChild
      if (!group) return
      // repeat until one group is wider than the screen, then duplicate for the loop
      let guard = 0
      while (group.scrollWidth < window.innerWidth * 1.1 && guard++ < 6) group.append(...[...group.children].map((c) => c.cloneNode(true)))
      const copy = group.cloneNode(true)
      copy.setAttribute('aria-hidden', 'true')
      track.append(copy)
    })
    const leaners = $$('[data-marquee-velocity]', root)
    if (!leaners.length || reduce.matches) return
    let lastY = window.scrollY
    let v = 0
    const loop = () => {
      const y = window.scrollY
      v += ((y - lastY) - v) * 0.15
      lastY = y
      const skew = clamp(v * -0.25, -10, 10)
      leaners.forEach((t) => t.style.setProperty('--skew', `${skew.toFixed(2)}deg`))
      requestAnimationFrame(loop)
    }
    requestAnimationFrame(loop)
  }

  /* ------------------------------------------------------------------ */
  /* Draggable rails                                                    */
  /* ------------------------------------------------------------------ */
  function initRails(root = document) {
    $$('[data-rail]', root).forEach((rail) => {
      if (rail.__r) return
      rail.__r = true
      const sec = rail.closest('section')
      const bar = $('[data-rail-bar]', sec)
      const update = () => {
        const max = rail.scrollWidth - rail.clientWidth
        const share = rail.clientWidth / rail.scrollWidth
        const pos = max > 0 ? rail.scrollLeft / max : 0
        if (bar) { bar.style.setProperty('--share', Math.min(1, share).toFixed(3)); bar.style.setProperty('--pos', pos.toFixed(3)) }
      }
      rail.addEventListener('scroll', update, { passive: true })
      update()
      const step = () => (rail.firstElementChild?.getBoundingClientRect().width || 300) + 24
      $('[data-rail-prev]', sec)?.addEventListener('click', () => rail.scrollBy({ left: -step() * 2, behavior: 'smooth' }))
      $('[data-rail-next]', sec)?.addEventListener('click', () => rail.scrollBy({ left: step() * 2, behavior: 'smooth' }))
      // mouse drag (touch scrolls natively)
      let down = false, x0 = 0, s0 = 0, moved = 0
      rail.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; down = true; moved = 0; x0 = e.clientX; s0 = rail.scrollLeft })
      window.addEventListener('pointermove', (e) => {
        if (!down) return
        const dx = e.clientX - x0
        moved = Math.max(moved, Math.abs(dx))
        if (moved > 4) rail.classList.add('is-dragging')
        rail.scrollLeft = s0 - dx
      })
      window.addEventListener('pointerup', () => { down = false; setTimeout(() => rail.classList.remove('is-dragging'), 0) })
      rail.addEventListener('click', (e) => { if (moved > 4) { e.preventDefault(); e.stopPropagation() } }, true)
    })
  }

  /* ------------------------------------------------------------------ */
  /* Testimonials                                                       */
  /* ------------------------------------------------------------------ */
  function initQuotes(root = document) {
    $$('[data-quotes]', root).forEach((list) => {
      const sec = list.closest('section')
      const quotes = $$('[data-quote]', list)
      const dots = $$('[data-quote-go]', sec)
      if (quotes.length < 2) return
      let i = 0
      let timer
      const ms = 6000
      sec.style.setProperty('--quote-ms', `${ms}ms`)
      const go = (n) => {
        i = (n + quotes.length) % quotes.length
        quotes.forEach((q, k) => q.classList.toggle('is-active', k === i))
        dots.forEach((d, k) => d.setAttribute('aria-selected', String(k === i)))
        clearTimeout(timer)
        if (!reduce.matches) timer = setTimeout(() => go(i + 1), ms)
      }
      dots.forEach((d) => d.addEventListener('click', () => go(Number(d.dataset.quoteGo))))
      const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { go(i); io.disconnect() } })
      io.observe(sec)
    })
  }

  /* ------------------------------------------------------------------ */
  /* 3D vessels: load the engine only on pages that have one            */
  /* ------------------------------------------------------------------ */
  function initKiln() {
    if (!$('[data-kiln]')) return
    if (!M.kiln) { $$('[data-kiln]').forEach((el) => el.classList.add('kiln-fallback')); return }
    import(new URL(M.kiln, window.location.href).href).catch(() => $$('[data-kiln]').forEach((el) => el.classList.add('kiln-fallback')))
  }

  /* ------------------------------------------------------------------ */
  /* Hero: the wordmark sinks behind the piece as you scroll, and the   */
  /* layers shift apart a little with the pointer                       */
  /* ------------------------------------------------------------------ */
  function initHero(root = document) {
    $$('[data-hero]', root).forEach((h) => {
      if (h.__hero || reduce.matches) return
      h.__hero = true
      let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0
      const frame = () => {
        raf = 0
        cx += (tx - cx) * 0.08
        cy += (ty - cy) * 0.08
        const r = h.getBoundingClientRect()
        const hs = clamp(-r.top / Math.max(1, r.height), 0, 1)
        h.style.setProperty('--hs', hs.toFixed(4))
        h.style.setProperty('--px', `${(cx * -8).toFixed(2)}px`)
        h.style.setProperty('--mx', `${(cx * 16).toFixed(2)}px`)
        h.style.setProperty('--my', `${(cy * 8).toFixed(2)}px`)
        if (Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002) raf = requestAnimationFrame(frame)
      }
      const kick = () => { if (!raf) raf = requestAnimationFrame(frame) }
      window.addEventListener('scroll', kick, { passive: true })
      if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        h.addEventListener('pointermove', (e) => {
          const r = h.getBoundingClientRect()
          tx = ((e.clientX - r.left) / r.width) * 2 - 1
          ty = ((e.clientY - r.top) / r.height) * 2 - 1
          kick()
        })
        h.addEventListener('pointerleave', () => { tx = 0; ty = 0; kick() })
      }
      kick()
    })
  }

  /* ------------------------------------------------------------------ */
  /* Boot + theme editor support                                        */
  /* ------------------------------------------------------------------ */
  function initAll(root = document) {
    initHero(root)
    initSplit(root)
    initReveals(root)
    initScenes(root)
    initMarquees(root)
    initRails(root)
    initQuotes(root)
    initProduct(root)
    initRecommendations(root)
  }
  const boot = () => {
    initHeader()
    initAll()
    initCollection()
    initSearch()
    initKiln()
    $('[data-toggle-recover]')?.addEventListener('click', (e) => { e.preventDefault(); $('#RecoverEmail')?.focus() })
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot)
  else boot()

  document.addEventListener('shopify:section:load', (e) => { initAll(e.target); if (e.target.querySelector('[data-header]')) initHeader() })
  window.Mitti = Object.assign(M, { formatMoney, openDrawer, closeDrawers, toast })
})()
