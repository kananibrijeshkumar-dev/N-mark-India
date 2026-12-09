/* ==========================================================================
   N MARK INDIA — Interactive UI, RFQ Drawer, Catalog Filter & Weight Calculator
   ========================================================================== */

const NMARK_WA_NUMBER = '919979937222';
const RFQ_STORAGE_KEY = 'nmark_rfq_items_v1';

// Density in g/cm^3 for stainless steel grades
const GRADE_DENSITY = {
  'SS 304 / 304L': 7.93,
  'SS 316 / 316L': 7.98,
  'SS 410': 7.75,
  'SS 416': 7.75,
  'SS 420': 7.75,
  'SS 431': 7.75,
  'SS 202': 7.80
};

document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initScrollProgress();
  initHeroSlider();
  initAnimatedCounters();
  initInfraTabs();
  init3DTiltCards();
  initSteel3DViewer();
  initShowcaseCarousel();
  initVideoShowcase();
  initRevealAnimations();
  initRFQDrawer();
  initProductFilters();
  initWeightCalculator();
  initContactForm();
});

/* ---------- 3D Perspective Tilt on Cards ---------- */
function init3DTiltCards() {
  if (window.matchMedia('(pointer: coarse)').matches) return;
  const cards = document.querySelectorAll('.product-card, .feature-card, .gallery-tile, .stat-box, .review-card');
  cards.forEach(card => {
    card.classList.add('tilt-3d');
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(950px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg) translateY(-4px)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });
}

/* ---------- Interactive 3D Rotating Stainless Steel Bar Canvas ---------- */
function initSteel3DViewer() {
  const canvases = document.querySelectorAll('.steel-3d-canvas');
  if (!canvases.length) return;

  canvases.forEach(canvas => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let shape = canvas.dataset.shape || 'round';
    let angle = 0.4;
    let tilt = 0.28;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    // Wire up shape pills in the same stage container
    const stage = canvas.closest('.steel-3d-stage');
    if (stage) {
      stage.querySelectorAll('.steel-3d-pill[data-shape]').forEach(btn => {
        btn.addEventListener('click', () => {
          stage.querySelectorAll('.steel-3d-pill[data-shape]').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          shape = btn.dataset.shape;
        });
      });
    }

    canvas.addEventListener('pointerdown', (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    });
    window.addEventListener('pointerup', () => { dragging = false; });
    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      angle += (e.clientX - lastX) * 0.012;
      tilt = Math.max(-0.55, Math.min(0.65, tilt + (e.clientY - lastY) * 0.008));
      lastX = e.clientX;
      lastY = e.clientY;
    });

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width && rect.height) {
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
    resize();
    window.addEventListener('resize', resize);

    function project(x, y, z, w, h) {
      const cosA = Math.cos(angle), sinA = Math.sin(angle);
      const x1 = x * cosA - z * sinA;
      const z1 = x * sinA + z * cosA;
      const cosT = Math.cos(tilt), sinT = Math.sin(tilt);
      const y2 = y * cosT - z1 * sinT;
      const z2 = y * sinT + z1 * cosT;
      const fov = 420 / (420 + z2);
      return { sx: w / 2 + x1 * fov, sy: h / 2 + y2 * fov, z: z2, fov };
    }

    function draw() {
      const w = canvas.clientWidth || 360;
      const h = canvas.clientHeight || 260;
      ctx.clearRect(0, 0, w, h);

      if (!dragging) angle += 0.012;

      // Subtle glow behind bar
      const glow = ctx.createRadialGradient(w / 2, h / 2, 12, w / 2, h / 2, w * 0.48);
      glow.addColorStop(0, 'rgba(249, 115, 22, 0.22)');
      glow.addColorStop(1, 'rgba(7, 22, 41, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      const sides = shape === 'hex' ? 6 : shape === 'square' ? 4 : 24;
      const radius = Math.min(w, h) * 0.21;
      const halfLen = Math.min(w * 0.34, 155);
      const faces = [];

      for (let i = 0; i < sides; i++) {
        const a1 = (i / sides) * Math.PI * 2 + (shape === 'square' ? Math.PI / 4 : 0);
        const a2 = ((i + 1) / sides) * Math.PI * 2 + (shape === 'square' ? Math.PI / 4 : 0);
        const y1 = Math.cos(a1) * radius, z1 = Math.sin(a1) * radius;
        const y2 = Math.cos(a2) * radius, z2 = Math.sin(a2) * radius;

        const p1 = project(-halfLen, y1, z1, w, h);
        const p2 = project(-halfLen, y2, z2, w, h);
        const p3 = project(halfLen, y2, z2, w, h);
        const p4 = project(halfLen, y1, z1, w, h);

        const ny = (y1 + y2) / 2, nz = (z1 + z2) / 2;
        const avgZ = (p1.z + p2.z + p3.z + p4.z) / 4;
        const light = 0.48 + 0.52 * Math.max(-1, Math.min(1, (-ny * 0.65 - nz * 0.75) / radius));
        faces.push({ pts: [p1, p2, p3, p4], z: avgZ, light, idx: i });
      }

      faces.sort((a, b) => b.z - a.z);
      faces.forEach(f => {
        const shade = Math.round(135 + f.light * 115);
        const orangeMix = f.light > 0.76 ? 18 : 0;
        ctx.beginPath();
        ctx.moveTo(f.pts[0].sx, f.pts[0].sy);
        ctx.lineTo(f.pts[1].sx, f.pts[1].sy);
        ctx.lineTo(f.pts[2].sx, f.pts[2].sy);
        ctx.lineTo(f.pts[3].sx, f.pts[3].sy);
        ctx.closePath();
        ctx.fillStyle = `rgb(${Math.min(255, shade + orangeMix)}, ${Math.min(255, shade + 4)}, ${Math.min(255, shade + 12)})`;
        ctx.fill();
        if (sides <= 8) {
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      });

      // Draw machined end caps
      [-halfLen, halfLen].forEach(endX => {
        const capPts = [];
        let capZ = 0;
        for (let i = 0; i < sides; i++) {
          const a = (i / sides) * Math.PI * 2 + (shape === 'square' ? Math.PI / 4 : 0);
          const pt = project(endX, Math.cos(a) * radius, Math.sin(a) * radius, w, h);
          capPts.push(pt);
          capZ += pt.z;
        }
        capZ /= sides;
        const center = project(endX, 0, 0, w, h);
        const sideSign = endX > 0 ? Math.sin(angle) : -Math.sin(angle);
        if (sideSign <= 0.15) {
          ctx.beginPath();
          capPts.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy));
          ctx.closePath();
          const grad = ctx.createRadialGradient(center.sx - 6, center.sy - 6, 4, center.sx, center.sy, radius * 1.1);
          grad.addColorStop(0, '#f8fafc');
          grad.addColorStop(0.65, '#94a3b8');
          grad.addColorStop(1, '#475569');
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.strokeStyle = '#f97316';
          ctx.lineWidth = 1.6;
          ctx.stroke();

          if (shape === 'pipe') {
            ctx.beginPath();
            for (let i = 0; i < sides; i++) {
              const a = (i / sides) * Math.PI * 2;
              const innerPt = project(endX, Math.cos(a) * radius * 0.62, Math.sin(a) * radius * 0.62, w, h);
              i === 0 ? ctx.moveTo(innerPt.sx, innerPt.sy) : ctx.lineTo(innerPt.sx, innerPt.sy);
            }
            ctx.closePath();
            ctx.fillStyle = '#0b1c33';
            ctx.fill();
          }
        }
      });

      requestAnimationFrame(draw);
    }

    draw();
  });
}

/* ---------- Scroll Progress & Back-to-Top ---------- */
function initScrollProgress() {
  const bar = document.getElementById('scrollProgress');
  const btt = document.getElementById('backToTop');

  window.addEventListener('scroll', () => {
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docH > 0 ? Math.min(100, (window.scrollY / docH) * 100) : 0;
    if (bar) bar.style.width = `${pct}%`;
    if (btt) btt.classList.toggle('show', window.scrollY > 360);
  });

  if (btt) {
    btt.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
}

/* ---------- Cinematic Auto Hero Slider ---------- */
function initHeroSlider() {
  const slides = document.querySelectorAll('.cine-slide');
  const dots = document.querySelectorAll('.cine-dot');
  if (!slides.length) return;

  let current = 0;
  let timer = null;

  function goTo(index) {
    slides.forEach((s, i) => s.classList.toggle('active', i === index));
    dots.forEach((d, i) => d.classList.toggle('active', i === index));
    current = index;
  }

  function startAuto() {
    clearInterval(timer);
    timer = setInterval(() => {
      goTo((current + 1) % slides.length);
    }, 5200);
  }

  dots.forEach((dot, idx) => {
    dot.addEventListener('click', () => {
      goTo(idx);
      startAuto();
    });
  });

  startAuto();
}

/* ---------- Animated Number Counters ---------- */
function initAnimatedCounters() {
  const counters = document.querySelectorAll('.stat-value[data-target]');
  if (!counters.length) return;

  const animateOne = (el) => {
    const target = parseFloat(el.dataset.target);
    const suffix = el.dataset.suffix || '';
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const startVal = parseFloat(el.dataset.start || '0');
    const duration = 1200;
    const startTime = performance.now();

    function tick(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const val = startVal + (target - startVal) * eased;
      el.textContent = `${val.toFixed(decimals)}${suffix}`;
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  };

  if (!('IntersectionObserver' in window)) {
    counters.forEach(animateOne);
    return;
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateOne(entry.target);
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.35 });

  counters.forEach(c => io.observe(c));
}

/* ---------- Plant Infrastructure Interactive Tabs ---------- */
function initInfraTabs() {
  const btns = document.querySelectorAll('.infra-tab-btn[data-infra]');
  const panels = document.querySelectorAll('.infra-panel[data-infra-panel]');
  if (!btns.length || !panels.length) return;

  btns.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.infra;
      btns.forEach(b => b.classList.toggle('active', b === btn));
      panels.forEach(p => p.classList.toggle('active', p.dataset.infraPanel === target));
    });
  });
}

/* ---------- Navbar & Mobile Menu ---------- */
function initNavbar() {
  const navbar = document.querySelector('.navbar');
  const hamburger = document.getElementById('hamburgerBtn');
  const navLinks = document.getElementById('navLinks');

  window.addEventListener('scroll', () => {
    if (navbar) {
      navbar.classList.toggle('scrolled', window.scrollY > 30);
    }
  });

  if (hamburger && navLinks) {
    hamburger.addEventListener('click', () => {
      navLinks.classList.toggle('open');
      hamburger.setAttribute('aria-expanded', navLinks.classList.contains('open'));
    });

    navLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => navLinks.classList.remove('open'));
    });
  }
}

/* ---------- Featured Tall Photo Carousel ---------- */
function initShowcaseCarousel() {
  const track = document.getElementById('showcaseTrack');
  const prevBtn = document.getElementById('showcasePrev');
  const nextBtn = document.getElementById('showcaseNext');
  if (!track || !prevBtn || !nextBtn) return;

  const scrollStep = () => Math.max(280, track.clientWidth * 0.5);
  prevBtn.addEventListener('click', () => {
    track.scrollBy({ left: -scrollStep(), behavior: 'smooth' });
  });
  nextBtn.addEventListener('click', () => {
    track.scrollBy({ left: scrollStep(), behavior: 'smooth' });
  });
}

/* ---------- Scroll Reveal ---------- */
function initRevealAnimations() {
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    els.forEach(el => el.classList.add('visible'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  els.forEach(el => io.observe(el));
}

/* ---------- Toast Helper ---------- */
function showToast(message) {
  let toast = document.getElementById('globalToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'globalToast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(window.__nmarkToastTimer);
  window.__nmarkToastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 2800);
}

/* ---------- RFQ Quote Cart / Drawer ---------- */
function getRFQItems() {
  try {
    return JSON.parse(localStorage.getItem(RFQ_STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveRFQItems(items) {
  localStorage.setItem(RFQ_STORAGE_KEY, JSON.stringify(items));
  renderRFQDrawer();
}

window.addToRFQ = function (name, spec) {
  const items = getRFQItems();
  items.push({ id: Date.now() + Math.random(), name, spec });
  saveRFQItems(items);
  showToast(`Added "${name}" to your RFQ Quote List`);
};

window.removeFromRFQ = function (id) {
  const items = getRFQItems().filter(item => item.id !== id);
  saveRFQItems(items);
};

window.clearRFQ = function () {
  saveRFQItems([]);
  showToast('RFQ list cleared');
};

window.sendRFQWhatsApp = function () {
  const items = getRFQItems();
  let msg = 'Hello N Mark India,\nI would like a quotation for the following Stainless Steel items:\n\n';
  if (items.length === 0) {
    msg = 'Hello N Mark India,\nI would like to inquire about Stainless Steel Bars / Sheets / Pipes pricing and availability.';
  } else {
    items.forEach((it, i) => {
      msg += `${i + 1}. ${it.name} — ${it.spec}\n`;
    });
    msg += '\nPlease share your best rate, delivery timeline, and MTC details.';
  }
  const url = `https://wa.me/${NMARK_WA_NUMBER}?text=${encodeURIComponent(msg)}`;
  window.open(url, '_blank', 'noopener');
};

window.quickWhatsAppProduct = function (name, spec) {
  const msg = `Hello N Mark India,\nPlease share your best price and ready stock availability for:\n• Product: ${name}\n• Spec: ${spec}`;
  window.open(`https://wa.me/${NMARK_WA_NUMBER}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
};

function initRFQDrawer() {
  const trigger = document.getElementById('rfqTrigger');
  const drawer = document.getElementById('rfqDrawer');
  const backdrop = document.getElementById('drawerBackdrop');
  const closeBtn = document.getElementById('drawerClose');

  function openDrawer() {
    if (drawer && backdrop) {
      drawer.classList.add('open');
      backdrop.classList.add('open');
    }
  }

  function closeDrawer() {
    if (drawer && backdrop) {
      drawer.classList.remove('open');
      backdrop.classList.remove('open');
    }
  }

  if (trigger) trigger.addEventListener('click', openDrawer);
  if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
  if (backdrop) backdrop.addEventListener('click', closeDrawer);

  renderRFQDrawer();
}

function renderRFQDrawer() {
  const items = getRFQItems();
  const countEl = document.getElementById('rfqCount');
  const bodyEl = document.getElementById('rfqDrawerBody');

  if (countEl) countEl.textContent = items.length;
  if (!bodyEl) return;

  if (items.length === 0) {
    bodyEl.innerHTML = `
      <div style="text-align:center; padding: 48px 16px; color: var(--muted);">
        <div style="font-size: 2.4rem; margin-bottom: 12px;">📋</div>
        <p style="color:var(--text-dark); font-weight:700; margin-bottom:6px;">Your RFQ list is empty</p>
        <p style="font-size:0.85rem;">Add stainless steel bars, sheets, pipes, or calculated weights to send a single consolidated quote request.</p>
      </div>`;
    return;
  }

  bodyEl.innerHTML = items.map(item => `
    <div class="rfq-item">
      <div>
        <h5>${escapeHtml(item.name)}</h5>
        <p>${escapeHtml(item.spec)}</p>
      </div>
      <button class="rfq-remove" onclick="removeFromRFQ(${item.id})" title="Remove">✕</button>
    </div>
  `).join('');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ---------- Product Catalog Filter (products.html) ---------- */
function initProductFilters() {
  const tabs = document.querySelectorAll('.filter-tab[data-cat]');
  const searchInput = document.getElementById('catalogSearch');
  const gradeSelect = document.getElementById('catalogGrade');
  const cards = document.querySelectorAll('.catalog-item');
  const emptyState = document.getElementById('catalogEmpty');

  if (!cards.length) return;

  let activeCat = 'all';

  function applyFilters() {
    const query = (searchInput ? searchInput.value : '').trim().toLowerCase();
    const grade = gradeSelect ? gradeSelect.value : 'all';
    let visibleCount = 0;

    cards.forEach(card => {
      const cat = card.dataset.cat || '';
      const grades = (card.dataset.grades || '').toLowerCase();
      const text = card.textContent.toLowerCase();

      const matchCat = activeCat === 'all' || cat === activeCat;
      const matchGrade = grade === 'all' || grades.includes(grade.toLowerCase());
      const matchSearch = !query || text.includes(query);

      const show = matchCat && matchGrade && matchSearch;
      card.style.display = show ? 'flex' : 'none';
      if (show) visibleCount++;
    });

    if (emptyState) {
      emptyState.style.display = visibleCount === 0 ? 'block' : 'none';
    }
  }

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      activeCat = tab.dataset.cat;
      applyFilters();
    });
  });

  if (searchInput) searchInput.addEventListener('input', applyFilters);
  if (gradeSelect) gradeSelect.addEventListener('change', applyFilters);

  // Check URL hash/query for category pre-filter
  const params = new URLSearchParams(window.location.search);
  const initialCat = params.get('cat');
  if (initialCat) {
    const targetTab = document.querySelector(`.filter-tab[data-cat="${initialCat}"]`);
    if (targetTab) targetTab.click();
  }
}

/* ---------- Stainless Steel Weight Calculator ---------- */
function initWeightCalculator() {
  const form = document.getElementById('steelCalcForm');
  if (!form) return;

  const shapeEl = document.getElementById('calcShape');
  const gradeEl = document.getElementById('calcGrade');
  const dim1El = document.getElementById('calcDim1');
  const dim2El = document.getElementById('calcDim2');
  const dim2Wrap = document.getElementById('calcDim2Wrap');
  const dim1Label = document.getElementById('calcDim1Label');
  const dim2Label = document.getElementById('calcDim2Label');
  const lengthEl = document.getElementById('calcLength');
  const qtyEl = document.getElementById('calcQty');

  const totalWeightEl = document.getElementById('calcTotalWeight');
  const unitWeightEl = document.getElementById('calcUnitWeight');
  const densityEl = document.getElementById('calcDensity');
  const summaryEl = document.getElementById('calcSummaryText');
  const addCalcBtn = document.getElementById('addCalcToRFQ');

  function updateFieldLabels() {
    const shape = shapeEl.value;
    if (shape === 'round') {
      dim1Label.textContent = 'Diameter (mm)';
      dim2Wrap.style.display = 'none';
    } else if (shape === 'hex') {
      dim1Label.textContent = 'Across Flats A/F (mm)';
      dim2Wrap.style.display = 'none';
    } else if (shape === 'square') {
      dim1Label.textContent = 'Side Width (mm)';
      dim2Wrap.style.display = 'none';
    } else if (shape === 'flat') {
      dim1Label.textContent = 'Width (mm)';
      dim2Label.textContent = 'Thickness (mm)';
      dim2Wrap.style.display = 'flex';
    } else if (shape === 'sheet') {
      dim1Label.textContent = 'Sheet Width (mm)';
      dim2Label.textContent = 'Thickness (mm)';
      dim2Wrap.style.display = 'flex';
    } else if (shape === 'pipe') {
      dim1Label.textContent = 'Outer Diameter OD (mm)';
      dim2Label.textContent = 'Wall Thickness (mm)';
      dim2Wrap.style.display = 'flex';
    }
    calculate();
  }

  function calculate() {
    const shape = shapeEl.value;
    const grade = gradeEl.value;
    const density = GRADE_DENSITY[grade] || 7.93; // g/cm3 -> kg/m3 = density * 1000
    const d1 = Math.max(0, parseFloat(dim1El.value) || 0); // mm
    const d2 = Math.max(0, parseFloat(dim2El.value) || 0); // mm
    const lenM = Math.max(0, parseFloat(lengthEl.value) || 0); // meters
    const qty = Math.max(1, parseInt(qtyEl.value, 10) || 1);

    let areaMm2 = 0;
    let specDesc = '';

    if (shape === 'round') {
      areaMm2 = Math.PI * Math.pow(d1 / 2, 2);
      specDesc = `Round Bar Ø${d1}mm × ${lenM}m`;
    } else if (shape === 'hex') {
      areaMm2 = 0.866025 * d1 * d1;
      specDesc = `Hex Bar ${d1}mm A/F × ${lenM}m`;
    } else if (shape === 'square') {
      areaMm2 = d1 * d1;
      specDesc = `Square Bar ${d1}×${d1}mm × ${lenM}m`;
    } else if (shape === 'flat') {
      areaMm2 = d1 * d2;
      specDesc = `Flat Bar ${d1}×${d2}mm × ${lenM}m`;
    } else if (shape === 'sheet') {
      areaMm2 = d1 * d2;
      specDesc = `Sheet/Plate ${d1}mm W × ${d2}mm T × ${lenM}m L`;
    } else if (shape === 'pipe') {
      const inner = Math.max(0, d1 - 2 * d2);
      areaMm2 = Math.PI * (Math.pow(d1 / 2, 2) - Math.pow(inner / 2, 2));
      specDesc = `Pipe OD ${d1}mm × WT ${d2}mm × ${lenM}m`;
    }

    // Volume in cm3 = (areaMm2 / 100) * (lenM * 100) = areaMm2 * lenM
    // Mass in kg = (volumeCm3 * density) / 1000
    const unitKg = (areaMm2 * lenM * density) / 1000;
    const totalKg = unitKg * qty;

    if (totalWeightEl) totalWeightEl.textContent = `${totalKg.toFixed(2)} kg`;
    if (unitWeightEl) unitWeightEl.textContent = `${unitKg.toFixed(2)} kg / pc`;
    if (densityEl) densityEl.textContent = `${density.toFixed(2)} g/cm³`;
    if (summaryEl) summaryEl.textContent = `${grade} • ${specDesc} • Qty: ${qty}`;

    if (addCalcBtn) {
      addCalcBtn.dataset.name = `${grade} ${shapeEl.options[shapeEl.selectedIndex].text}`;
      addCalcBtn.dataset.spec = `${specDesc}, Qty: ${qty} (~${totalKg.toFixed(2)} kg)`;
    }
  }

  shapeEl.addEventListener('change', updateFieldLabels);
  [gradeEl, dim1El, dim2El, lengthEl, qtyEl].forEach(el => {
    el.addEventListener('input', calculate);
    el.addEventListener('change', calculate);
  });

  if (addCalcBtn) {
    addCalcBtn.addEventListener('click', () => {
      window.addToRFQ(addCalcBtn.dataset.name, addCalcBtn.dataset.spec);
    });
  }

  updateFieldLabels();
}

/* ---------- Brand & Plant Video Showcase Controls ---------- */
function initVideoShowcase() {
  const stages = document.querySelectorAll('[data-video-stage]');
  if (!stages.length) return;

  const allVideos = Array.from(document.querySelectorAll('[data-video-stage] video'));

  stages.forEach(stage => {
    const video = stage.querySelector('video');
    const playBtn = stage.querySelector('[data-video-play]');
    const muteBtn = stage.querySelector('[data-video-mute]');
    const fsBtn = stage.querySelector('[data-video-fs]');
    if (!video) return;

    const compact = stage.classList.contains('plant-reel-stage');

    const syncButtons = () => {
      if (playBtn) {
        playBtn.textContent = video.paused ? (compact ? '▶' : '▶ Play') : (compact ? '❚❚' : '❚❚ Pause');
        playBtn.setAttribute('aria-label', video.paused ? 'Play video' : 'Pause video');
      }
      if (muteBtn) {
        muteBtn.textContent = video.muted ? (compact ? '🔇' : '🔇 Sound') : (compact ? '🔊' : '🔊 Sound On');
        muteBtn.classList.toggle('is-unmuted', !video.muted);
        muteBtn.setAttribute('aria-label', video.muted ? 'Unmute video' : 'Mute video');
      }
    };

    const togglePlay = () => {
      if (video.paused) {
        video.dataset.userPaused = 'false';
        video.play().catch(() => {});
      } else {
        video.dataset.userPaused = 'true';
        video.pause();
      }
      syncButtons();
    };

    video.addEventListener('click', togglePlay);
    video.addEventListener('play', syncButtons);
    video.addEventListener('pause', syncButtons);
    video.addEventListener('volumechange', syncButtons);

    if (playBtn) {
      playBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        togglePlay();
      });
    }

    if (muteBtn) {
      muteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const nextMuted = !video.muted;
        if (!nextMuted) {
          allVideos.forEach(other => {
            if (other !== video) other.muted = true;
          });
          if (video.paused) {
            video.dataset.userPaused = 'false';
            video.play().catch(() => {});
          }
        }
        video.muted = nextMuted;
        syncButtons();
      });
    }

    if (fsBtn) {
      fsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (video.requestFullscreen) {
          video.requestFullscreen().catch(() => {});
        } else if (video.webkitEnterFullscreen) {
          video.webkitEnterFullscreen();
        }
      });
    }

    syncButtons();
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        const video = entry.target;
        if (entry.isIntersecting) {
          if (video.dataset.userPaused !== 'true') {
            video.play().catch(() => {});
          }
        } else if (!video.paused) {
          video.pause();
        }
      });
    }, { threshold: 0.25 });

    allVideos.forEach(v => observer.observe(v));
  }
}

/* ---------- Contact / RFQ Form Submission ---------- */
function initContactForm() {
  const form = document.getElementById('contactRfqForm');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('rfqName').value.trim();
    const company = document.getElementById('rfqCompany').value.trim();
    const phone = document.getElementById('rfqPhone').value.trim();
    const city = document.getElementById('rfqCity').value.trim();
    const product = document.getElementById('rfqProduct').value;
    const grade = document.getElementById('rfqGrade').value;
    const details = document.getElementById('rfqDetails').value.trim();

    const message =
      `Hello N Mark India,\n\n*New Website RFQ Inquiry*\n` +
      `• Name: ${name}\n` +
      (company ? `• Company: ${company}\n` : '') +
      `• Phone: ${phone}\n` +
      (city ? `• City: ${city}\n` : '') +
      `• Product: ${product}\n` +
      `• Grade: ${grade}\n` +
      `• Requirement: ${details || 'Please share best industrial rate & availability.'}`;

    const statusBox = document.getElementById('rfqFormStatus');
    if (statusBox) {
      statusBox.style.display = 'block';
      statusBox.innerHTML = `<strong>✅ RFQ Prepared!</strong> Opening WhatsApp Desk for N Mark India (+91 99799 37222).`;
    }

    window.open(`https://wa.me/${NMARK_WA_NUMBER}?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
    showToast('Opening WhatsApp with your RFQ details...');
  });
}

