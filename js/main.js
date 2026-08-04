// smooth wheel scroll — eases toward target instead of jumping per tick
(function(){
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let current = window.scrollY;
  let target = window.scrollY;
  let raf = null;
  const ease = 0.16;

  function maxScroll(){
    return document.documentElement.scrollHeight - window.innerHeight;
  }

  function tick(){
    current += (target - current) * ease;
    if (Math.abs(target - current) < 0.4) {
      current = target;
      window.scrollTo(0, current);
      raf = null;
      return;
    }
    window.scrollTo(0, current);
    raf = requestAnimationFrame(tick);
  }

  window.addEventListener('wheel', (e) => {
    if (e.ctrlKey) return;
    e.preventDefault();
    if (!raf) { current = window.scrollY; target = window.scrollY; }
    target = Math.max(0, Math.min(maxScroll(), target + e.deltaY));
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: false });
})();

// hero video: plays once on click, stops on the last frame, can't be restarted until the page reloads
(function(){
  const video = document.getElementById('heroVideo');
  const wrap = document.getElementById('heroVideoWrap');
  const hero = document.querySelector('.hero');
  if (!video || !wrap || !hero) return;

  let started = false;

  wrap.addEventListener('click', () => {
    if (started) return;
    started = true;
    wrap.classList.add('playing');
    hero.classList.add('played');
    video.currentTime = 0;
    video.play();
  });
})();

// hidden tuning tool for hero video crop position + size — add ?tune=1 to the URL to show it
// note: the source video is already ~16:9, matching the box, so object-position has no crop
// margin to work with — scale (zoom in) creates overflow, then translateX pans within it.
(function(){
  if (new URLSearchParams(location.search).get('tune') !== '1') return;
  const wrap = document.getElementById('heroVideoWrap');
  if (!wrap) return;

  const savedTx = localStorage.getItem('heroVideoTx');
  const savedScale = localStorage.getItem('heroVideoScale');
  let tx = savedTx !== null ? parseInt(savedTx, 10) : -12;
  let scale = savedScale !== null ? parseInt(savedScale, 10) : 130;
  document.documentElement.style.setProperty('--hero-video-tx', tx + '%');
  document.documentElement.style.setProperty('--hero-video-scale', scale / 100);

  const panel = document.createElement('div');
  panel.style.cssText = 'position:fixed; left:12px; right:12px; bottom:12px; z-index:99999; background:rgba(10,11,16,.95); border:1px solid rgba(255,255,255,.2); border-radius:14px; padding:14px 16px; font-family:sans-serif; color:#fff; box-shadow:0 10px 30px rgba(0,0,0,.5);';
  panel.innerHTML =
    '<div style="font-size:13px; margin-bottom:6px; display:flex; justify-content:space-between;">' +
      '<span>Размер (зум) — сначала увеличьте</span><span id="tuneValScale">' + scale + '%</span>' +
    '</div>' +
    '<input type="range" id="tuneSliderScale" min="100" max="220" value="' + scale + '" style="width:100%;">' +
    '<div style="font-size:13px; margin:12px 0 6px; display:flex; justify-content:space-between;">' +
      '<span>Положение (влево/вправо)</span><span id="tuneValTx">' + tx + '%</span>' +
    '</div>' +
    '<input type="range" id="tuneSliderTx" min="-40" max="40" value="' + tx + '" style="width:100%;">' +
    '<div style="font-size:11px; opacity:.6; margin-top:8px;">Сначала зум, потом сдвиг — без зума сдвигать некуда. Значения сохранятся на этом телефоне.</div>';
  document.body.appendChild(panel);

  const sliderScale = panel.querySelector('#tuneSliderScale');
  const valLabelScale = panel.querySelector('#tuneValScale');
  sliderScale.addEventListener('input', () => {
    scale = sliderScale.value;
    document.documentElement.style.setProperty('--hero-video-scale', scale / 100);
    valLabelScale.textContent = scale + '%';
    localStorage.setItem('heroVideoScale', scale);
  });

  const sliderTx = panel.querySelector('#tuneSliderTx');
  const valLabelTx = panel.querySelector('#tuneValTx');
  sliderTx.addEventListener('input', () => {
    tx = sliderTx.value;
    document.documentElement.style.setProperty('--hero-video-tx', tx + '%');
    valLabelTx.textContent = tx + '%';
    localStorage.setItem('heroVideoTx', tx);
  });
})();

// nav shrink on scroll + orb parallax
const nav = document.getElementById('nav');
const orbWraps = document.querySelectorAll('.orb-wrap');
let ticking = false;
function onScroll(){
  nav.classList.toggle('scrolled', window.scrollY > 20);
  orbWraps.forEach(el => {
    const factor = parseFloat(el.dataset.parallax) || 0;
    el.style.transform = `translateY(${window.scrollY * factor}px)`;
  });
  updateStageScroll();
  updatePricingConverge();
  ticking = false;
}
window.addEventListener('scroll', () => {
  if (!ticking) {
    requestAnimationFrame(onScroll);
    ticking = true;
  }
}, { passive: true });

// scroll reveal for cards/steps — bidirectional fade (fades back out on scroll-up too)
const revealTargets = document.querySelectorAll('[data-reveal]');
const io = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    entry.target.classList.toggle('in', entry.isIntersecting);
  });
}, { threshold: 0.15 });
revealTargets.forEach(el => io.observe(el));

// stages block: sticky-pinned panel that swaps as you scroll through the tall wrapper
const stageScrollEl = document.getElementById('process');
const stagePanels = stageScrollEl ? Array.from(stageScrollEl.querySelectorAll('.stage-panel')) : [];
const stageDotsWrap = document.getElementById('stageDots');
if (stageDotsWrap) {
  stagePanels.forEach((_, i) => {
    const dot = document.createElement('span');
    dot.className = 'stage-dot' + (i === 0 ? ' active' : '');
    stageDotsWrap.appendChild(dot);
  });
}
const stageDots = stageDotsWrap ? Array.from(stageDotsWrap.children) : [];
const stageMobileQuery = window.matchMedia('(max-width:980px)');
function updateStageScroll(){
  if (!stageScrollEl || !stagePanels.length || stageMobileQuery.matches) return;
  const rect = stageScrollEl.getBoundingClientRect();
  const scrollable = rect.height - window.innerHeight;
  let progress = scrollable > 0 ? -rect.top / scrollable : 0;
  progress = Math.max(0, Math.min(1, progress));
  let idx = Math.floor(progress * stagePanels.length);
  if (idx >= stagePanels.length) idx = stagePanels.length - 1;
  stagePanels.forEach((p, i) => p.classList.toggle('active', i === idx));
  stageDots.forEach((d, i) => d.classList.toggle('active', i === idx));
}

// pricing cards fly together as you scroll in, drift apart scrolling back up
const pricingGrid = document.querySelector('.pricing-grid');
const priceCards = pricingGrid ? pricingGrid.querySelectorAll('.price-card') : [];
function updatePricingConverge(){
  if (!pricingGrid || !priceCards.length) return;
  const rect = pricingGrid.getBoundingClientRect();
  const vh = window.innerHeight;
  let progress = (vh - rect.top) / (rect.height + vh * 0.4);
  progress = Math.max(0, Math.min(1, progress));
  const pull = (1 - progress) * 240;
  priceCards.forEach((card, i) => {
    if (i === 0) card.style.setProperty('--px', (-pull) + 'px');
    if (i === 2) card.style.setProperty('--px', pull + 'px');
  });
}

// radar visual: soft glow that follows the cursor
(function(){
  const radar = document.querySelector('.visual-radar');
  if (!radar) return;
  radar.addEventListener('mousemove', (e) => {
    const rect = radar.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    radar.style.setProperty('--mx', x + '%');
    radar.style.setProperty('--my', y + '%');
  });
})();

// animated dashed "cut line" connecting the feature card icons
(function(){
  const wrap = document.querySelector('.feature-wrap');
  const svg = document.querySelector('.feature-path');
  const pathEl = document.getElementById('featurePathLine');
  const grid = document.getElementById('featureGrid');
  if (!wrap || !svg || !pathEl || !grid) return;

  function draw(){
    const cards = Array.from(grid.querySelectorAll('.feature-card'));
    const wrapRect = wrap.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${wrapRect.width} ${wrapRect.height}`);
    svg.setAttribute('width', wrapRect.width);
    svg.setAttribute('height', wrapRect.height);
    const points = cards.map(card => {
      const target = card.querySelector('.icon-box') || card;
      const r = target.getBoundingClientRect();
      const x = r.left + r.width / 2 - wrapRect.left;
      const y = r.top + r.height / 2 - wrapRect.top;
      return x.toFixed(1) + ',' + y.toFixed(1);
    });
    pathEl.setAttribute('d', 'M ' + points.join(' L '));
  }

  draw();
  window.addEventListener('load', draw);
  window.addEventListener('resize', () => requestAnimationFrame(draw));
  setTimeout(draw, 300);
})();

// SEO 12-step coverflow carousel (drag / arrows / dots)
(function(){
  const track = document.getElementById('seoTrack');
  if (!track) return;
  const cards = Array.from(track.querySelectorAll('.seo-card'));
  const prevBtn = document.getElementById('seoPrev');
  const nextBtn = document.getElementById('seoNext');
  const dotsWrap = document.getElementById('seoDots');
  const total = cards.length;
  let active = 0;

  cards.forEach((_, i) => {
    const dot = document.createElement('button');
    dot.className = 'seo-dot' + (i === 0 ? ' active' : '');
    dot.setAttribute('aria-label', 'Перейти к этапу ' + (i + 1));
    dot.addEventListener('click', () => setActive(i));
    dotsWrap.appendChild(dot);
  });
  const dots = Array.from(dotsWrap.children);

  function spacing(){ return window.matchMedia('(min-width: 641px)').matches ? 230 : 150; }

  function layout(){
    cards.forEach((card, i) => {
      const o = i - active;
      const abs = Math.abs(o);
      card.classList.toggle('active', o === 0);
      if (abs > 2) {
        card.style.setProperty('--op', 0);
        card.style.pointerEvents = 'none';
        return;
      }
      card.style.pointerEvents = 'auto';
      card.style.setProperty('--tx', (o * spacing()) + 'px');
      card.style.setProperty('--ty', (abs === 0 ? 0 : 16 + abs * 6) + 'px');
      card.style.setProperty('--rot', (o === 0 ? 0 : (o < 0 ? 10 : -10)) + 'deg');
      card.style.setProperty('--sc', o === 0 ? 1 : abs === 1 ? .85 : .7);
      card.style.setProperty('--op', o === 0 ? 1 : abs === 1 ? .85 : .45);
      card.style.setProperty('--z', 10 - abs);
    });
    dots.forEach((d, i) => d.classList.toggle('active', i === active));
    prevBtn.disabled = active === 0;
    nextBtn.disabled = active === total - 1;
  }

  function setActive(i){
    active = Math.max(0, Math.min(total - 1, i));
    layout();
  }

  prevBtn.addEventListener('click', () => setActive(active - 1));
  nextBtn.addEventListener('click', () => setActive(active + 1));

  let dragging = false, startX = 0, dragX = 0, dragMoved = false;
  track.addEventListener('pointerdown', (e) => {
    dragging = true;
    dragMoved = false;
    startX = e.clientX;
    track.classList.add('dragging');
    track.setPointerCapture(e.pointerId);
  });
  track.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    dragX = e.clientX - startX;
    if (Math.abs(dragX) > 4) dragMoved = true;
    track.style.setProperty('--dragX', dragX + 'px');
  });
  function endDrag(){
    if (!dragging) return;
    dragging = false;
    track.classList.remove('dragging');
    const steps = Math.round(-dragX / spacing());
    dragX = 0;
    track.style.setProperty('--dragX', '0px');
    if (steps !== 0) setActive(active + steps);
  }
  track.addEventListener('pointerup', endDrag);
  track.addEventListener('pointercancel', endDrag);

  cards.forEach((card, i) => card.addEventListener('click', () => {
    if (dragMoved) { dragMoved = false; return; }
    if (i !== active) setActive(i);
  }));

  window.addEventListener('resize', layout);
  layout();
})();

// FAQ accordion — types the answer out on open, fast regardless of length
document.querySelectorAll('.faq-item').forEach(item => {
  const btn = item.querySelector('.faq-q');
  const answerWrap = item.querySelector('.faq-a');
  const p = answerWrap.querySelector('p');
  const fullText = p.textContent.trim();
  let typeTimer = null;

  function stopTyping(){
    if (typeTimer) { clearInterval(typeTimer); typeTimer = null; }
  }

  function closeItem(){
    stopTyping();
    item.classList.remove('open');
    answerWrap.style.maxHeight = null;
  }

  function openItem(){
    p.textContent = fullText;
    answerWrap.style.maxHeight = answerWrap.scrollHeight + 'px';
    stopTyping();
    p.textContent = '';
    let i = 0;
    const chunk = Math.max(1, Math.ceil(fullText.length / 24));
    typeTimer = setInterval(() => {
      i += chunk;
      p.textContent = fullText.slice(0, i);
      if (i >= fullText.length) stopTyping();
    }, 16);
  }

  item._faqClose = closeItem;

  btn.addEventListener('click', () => {
    const isOpen = item.classList.contains('open');
    document.querySelectorAll('.faq-item.open').forEach(open => {
      if (open !== item && open._faqClose) open._faqClose();
    });
    if (isOpen) { closeItem(); } else { item.classList.add('open'); openItem(); }
  });
});

onScroll();
