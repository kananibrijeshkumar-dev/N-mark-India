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
  initWhySplitInteractive();
  init3DAnimatedMap();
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

/* ---------- Bespoke Interactive 3D Canvas Showcase Engine ---------- */
function initSteel3DViewer() {
  const canvases = document.querySelectorAll('.steel-3d-canvas');
  if (!canvases.length) return;

  const READOUTS = {
    products: {
      bundle: '7-BAR BRIGHT BUNDLE • h9 TOLERANCE',
      coil: 'SLIT COIL 2B / BA • 0.5–6.0mm',
      flange: 'SEAMLESS FLANGE PIPE • ASTM A312',
      hex: 'COLD-DRAWN HEX BAR • ASTM A276'
    },
    grades: {
      '304': 'Cr 18% • Ni 8% • FCC • 7.93 g/cm³',
      '316L': 'Cr 16% • Ni 10% • Mo 2.2% • MARINE',
      '431': 'Cr 16% • Ni 2% • MARTENSITIC SHAFT',
      '416': 'Cr 13% • +S FREE-MACHINING CNC'
    },
    about: {
      iso: 'ISO 9001 • ZERO-DEFECT PROTOCOL',
      pmi: 'PMI SPECTROMETER • 100% ALLOY SCAN',
      mtc: 'EN 10204 3.1 • FULL HEAT TRACE',
      trust: '5.0 ★ JUSTDIAL • 16+ YRS EXCELLENCE'
    },
    contact: {
      india: 'AHMEDABAD → PAN-INDIA 24-HR DISPATCH',
      gujarat: 'NARODA • VATVA • RAJKOT • SURAT GIDC',
      plant: 'PLOT 1, KUBERJI IND. PARK • DASKROI'
    }
  };

  canvases.forEach(canvas => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scene = canvas.dataset.scene || 'bars';
    let mode = canvas.dataset.mode || canvas.dataset.shape || 'round';
    let angle = scene === 'contact' ? -0.18 : 0.55;
    let tilt = scene === 'contact' ? 0.22 : 0.28;
    let velX = 0;
    let velY = 0;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let time = 0;

    const stage = canvas.closest('.steel-3d-stage');
    const readoutEl = stage ? stage.querySelector('[data-hud-readout]') : null;

    if (stage) {
      stage.querySelectorAll('.steel-3d-pill').forEach(btn => {
        btn.addEventListener('click', () => {
          stage.querySelectorAll('.steel-3d-pill').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          mode = btn.dataset.mode || btn.dataset.shape || mode;
          if (readoutEl && READOUTS[scene] && READOUTS[scene][mode]) {
            readoutEl.textContent = READOUTS[scene][mode];
          }
        });
      });
    }

    canvas.addEventListener('pointerdown', (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      velX = 0;
      velY = 0;
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
    });
    window.addEventListener('pointerup', () => { dragging = false; });
    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      velX = dx * 0.011;
      velY = dy * 0.007;
      angle += velX;
      tilt = Math.max(-0.72, Math.min(0.72, tilt + velY));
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

    function project(x, y, z, w, h, fovDist = 440) {
      const cosA = Math.cos(angle), sinA = Math.sin(angle);
      const x1 = x * cosA - z * sinA;
      const z1 = x * sinA + z * cosA;
      const cosT = Math.cos(tilt), sinT = Math.sin(tilt);
      const y2 = y * cosT - z1 * sinT;
      const z2 = y * sinT + z1 * cosT;
      const scale = fovDist / (fovDist + z2);
      return { sx: w / 2 + x1 * scale, sy: h / 2 + y2 * scale, z: z2, scale };
    }

    function drawAmbientGrid(w, h, accentRgb = '249, 115, 22') {
      const glow = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.52);
      glow.addColorStop(0, `rgba(${accentRgb}, 0.22)`);
      glow.addColorStop(0.55, 'rgba(14, 165, 233, 0.06)');
      glow.addColorStop(1, 'rgba(6, 19, 37, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Subtle holographic CAD horizon grid
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.09)';
      ctx.lineWidth = 1;
      const floorY = 92;
      for (let g = -150; g <= 150; g += 30) {
        const a = project(g, floorY, -120, w, h);
        const b = project(g, floorY, 120, w, h);
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();

        const c = project(-150, floorY, g * 0.8, w, h);
        const d = project(150, floorY, g * 0.8, w, h);
        ctx.beginPath();
        ctx.moveTo(c.sx, c.sy);
        ctx.lineTo(d.sx, d.sy);
        ctx.stroke();
      }
      ctx.restore();
    }

    /* ----- Helper: Draw a 3D Metallic Prism/Cylinder ----- */
    function drawCylinderSegment(w, h, opts) {
      const { cx = 0, cy = 0, cz = 0, halfLen, radius, sides, rotOffset = 0, hollow = 0, orangeCap = true, bandColor = null } = opts;
      const faces = [];

      for (let i = 0; i < sides; i++) {
        const a1 = (i / sides) * Math.PI * 2 + rotOffset;
        const a2 = ((i + 1) / sides) * Math.PI * 2 + rotOffset;
        const y1 = cy + Math.cos(a1) * radius, z1 = cz + Math.sin(a1) * radius;
        const y2 = cy + Math.cos(a2) * radius, z2 = cz + Math.sin(a2) * radius;

        const p1 = project(cx - halfLen, y1, z1, w, h);
        const p2 = project(cx - halfLen, y2, z2, w, h);
        const p3 = project(cx + halfLen, y2, z2, w, h);
        const p4 = project(cx + halfLen, y1, z1, w, h);

        const ny = (Math.cos(a1) + Math.cos(a2)) / 2;
        const nz = (Math.sin(a1) + Math.sin(a2)) / 2;
        const avgZ = (p1.z + p2.z + p3.z + p4.z) / 4;
        const light = 0.42 + 0.58 * Math.max(-1, Math.min(1, -ny * 0.65 - nz * 0.75));
        faces.push({ pts: [p1, p2, p3, p4], z: avgZ, light });
      }

      faces.sort((a, b) => b.z - a.z);
      faces.forEach(f => {
        const shade = Math.round(115 + f.light * 135);
        const spec = f.light > 0.82 ? 26 : 0;
        ctx.beginPath();
        ctx.moveTo(f.pts[0].sx, f.pts[0].sy);
        ctx.lineTo(f.pts[1].sx, f.pts[1].sy);
        ctx.lineTo(f.pts[2].sx, f.pts[2].sy);
        ctx.lineTo(f.pts[3].sx, f.pts[3].sy);
        ctx.closePath();
        if (bandColor) {
          ctx.fillStyle = bandColor;
        } else {
          ctx.fillStyle = `rgb(${Math.min(255, shade + spec)}, ${Math.min(255, shade + 6 + spec * 0.4)}, ${Math.min(255, shade + 18)})`;
        }
        ctx.fill();
        if (sides <= 8 && !bandColor) {
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.3)';
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      });

      [-halfLen, halfLen].forEach(endX => {
        const sideSign = endX > 0 ? Math.sin(angle) : -Math.sin(angle);
        if (sideSign > 0.18) return;
        const capPts = [];
        for (let i = 0; i < sides; i++) {
          const a = (i / sides) * Math.PI * 2 + rotOffset;
          capPts.push(project(cx + endX, cy + Math.cos(a) * radius, cz + Math.sin(a) * radius, w, h));
        }
        const center = project(cx + endX, cy, cz, w, h);
        ctx.beginPath();
        capPts.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy));
        ctx.closePath();
        const grad = ctx.createRadialGradient(center.sx - radius * 0.22, center.sy - radius * 0.22, 2, center.sx, center.sy, radius * 1.15);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.55, '#94a3b8');
        grad.addColorStop(1, '#334155');
        ctx.fillStyle = grad;
        ctx.fill();
        if (orangeCap) {
          ctx.strokeStyle = '#f97316';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
        if (hollow > 0) {
          ctx.beginPath();
          for (let i = 0; i < sides; i++) {
            const a = (i / sides) * Math.PI * 2 + rotOffset;
            const innerPt = project(cx + endX, cy + Math.cos(a) * radius * hollow, cz + Math.sin(a) * radius * hollow, w, h);
            i === 0 ? ctx.moveTo(innerPt.sx, innerPt.sy) : ctx.lineTo(innerPt.sx, innerPt.sy);
          }
          ctx.closePath();
          ctx.fillStyle = '#071629';
          ctx.fill();
          ctx.strokeStyle = 'rgba(249, 115, 22, 0.55)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      });
    }

    /* ===== SCENE 1: PRODUCTS PAGE (Multi-Form CAD Steel Explorer) ===== */
    function drawProductsScene(w, h) {
      drawAmbientGrid(w, h, '249, 115, 22');

      if (mode === 'bundle') {
        // 7-bar hexagonal stacked steel bright bar bundle with orange industrial straps!
        const barR = Math.min(w, h) * 0.088;
        const halfLen = Math.min(w * 0.33, 138);
        const offsets = [{ y: 0, z: 0 }];
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
          offsets.push({ y: Math.cos(a) * barR * 2.12, z: Math.sin(a) * barR * 2.12 });
        }
        // Depth-sort bars back-to-front
        offsets
          .map(o => ({ ...o, depth: project(0, o.y, o.z, w, h).z }))
          .sort((a, b) => b.depth - a.depth)
          .forEach(o => {
            drawCylinderSegment(w, h, {
              cy: o.y, cz: o.z, halfLen, radius: barR, sides: 16, orangeCap: true
            });
          });

        // Glowing twin orange industrial strapping rings
        [-halfLen * 0.45, halfLen * 0.45].forEach(bx => {
          ctx.beginPath();
          for (let i = 0; i <= 36; i++) {
            const a = (i / 36) * Math.PI * 2;
            const rr = barR * 3.22;
            const pt = project(bx, Math.cos(a) * rr, Math.sin(a) * rr, w, h);
            i === 0 ? ctx.moveTo(pt.sx, pt.sy) : ctx.lineTo(pt.sx, pt.sy);
          }
          ctx.strokeStyle = 'rgba(249, 115, 22, 0.92)';
          ctx.lineWidth = 3.2;
          ctx.stroke();
        });
      } else if (mode === 'coil') {
        // 3D Rolled Stainless Steel Slit Coil with concentric metallic spiral layers
        const outerR = Math.min(w, h) * 0.34;
        const halfW = Math.min(w * 0.19, 76);
        drawCylinderSegment(w, h, { halfLen: halfW, radius: outerR, sides: 32, hollow: 0.44, orangeCap: true });

        // Concentric coil wrap rings on visible side face
        [-halfW, halfW].forEach(endX => {
          const sideSign = endX > 0 ? Math.sin(angle) : -Math.sin(angle);
          if (sideSign > 0.18) return;
          for (let layer = 0.52; layer <= 0.94; layer += 0.085) {
            ctx.beginPath();
            for (let i = 0; i <= 32; i++) {
              const a = (i / 32) * Math.PI * 2;
              const p = project(endX, Math.cos(a) * outerR * layer, Math.sin(a) * outerR * layer, w, h);
              i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy);
            }
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
            ctx.lineWidth = 1.1;
            ctx.stroke();
          }
        });
      } else if (mode === 'flange') {
        // 3D Seamless Pipe with Heavy Bolted Industrial Flange Collar
        const pipeR = Math.min(w, h) * 0.18;
        const halfLen = Math.min(w * 0.34, 136);
        drawCylinderSegment(w, h, { cx: 14, halfLen: halfLen * 0.85, radius: pipeR, sides: 24, hollow: 0.65, orangeCap: true });
        // Flange disc at front end
        const flangeX = -halfLen * 0.42;
        const flangeR = pipeR * 1.72;
        drawCylinderSegment(w, h, { cx: flangeX, halfLen: 11, radius: flangeR, sides: 28, hollow: 0.4, orangeCap: true });

        // 8 precision bolt holes around the visible flange face
        const boltRingR = pipeR * 1.38;
        [-11.5, 11.5].forEach(offset => {
          const faceSign = offset > 0 ? Math.sin(angle) : -Math.sin(angle);
          if (faceSign > 0.12) return;
          for (let b = 0; b < 8; b++) {
            const a = (b / 8) * Math.PI * 2;
            const bp = project(flangeX + offset, Math.cos(a) * boltRingR, Math.sin(a) * boltRingR, w, h);
            ctx.beginPath();
            ctx.arc(bp.sx, bp.sy, 4.2 * bp.scale, 0, Math.PI * 2);
            ctx.fillStyle = '#071629';
            ctx.fill();
            ctx.strokeStyle = '#fb923c';
            ctx.lineWidth = 1.1;
            ctx.stroke();
          }
        });
      } else {
        // Precision Hex Bar with animated laser caliper sweep
        const radius = Math.min(w, h) * 0.23;
        const halfLen = Math.min(w * 0.35, 146);
        drawCylinderSegment(w, h, { halfLen, radius, sides: 6, orangeCap: true });

        // Animated orange laser metrology sweep plane
        const scanX = Math.sin(time * 2.1) * halfLen * 0.85;
        ctx.beginPath();
        for (let i = 0; i <= 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const p = project(scanX, Math.cos(a) * radius * 1.24, Math.sin(a) * radius * 1.24, w, h);
          i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy);
        }
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.9)';
        ctx.lineWidth = 2;
        ctx.shadowColor = '#f97316';
        ctx.shadowBlur = 12;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
    }

    /* ===== SCENE 2: GRADES PAGE (3D Atomic Crystal Lattice & Alloy Matrix) ===== */
    const LATTICE_NODES = [];
    const LATTICE_EDGES = [];
    (() => {
      const s = 68;
      // 8 cube corners + 6 face centers (FCC Stainless Steel crystal structure!)
      const corners = [];
      for (let x of [-s, s]) for (let y of [-s, s]) for (let z of [-s, s]) {
        corners.push({ x, y, z, kind: 'corner' });
      }
      const faces = [
        { x: s, y: 0, z: 0, kind: 'face' }, { x: -s, y: 0, z: 0, kind: 'face' },
        { x: 0, y: s, z: 0, kind: 'face' }, { x: 0, y: -s, z: 0, kind: 'face' },
        { x: 0, y: 0, z: s, kind: 'face' }, { x: 0, y: 0, z: -s, kind: 'face' },
        { x: 0, y: 0, z: 0, kind: 'core' }
      ];
      LATTICE_NODES.push(...corners, ...faces);

      // Connect cube perimeter edges & core/face crystal bonds
      for (let i = 0; i < LATTICE_NODES.length; i++) {
        for (let j = i + 1; j < LATTICE_NODES.length; j++) {
          const a = LATTICE_NODES[i], b = LATTICE_NODES[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
          if ((a.kind === 'corner' && b.kind === 'corner' && Math.abs(dist - s * 2) < 2) ||
              (a.kind !== 'core' && b.kind === 'core') ||
              (a.kind === 'corner' && b.kind === 'face' && dist < s * 1.45)) {
            LATTICE_EDGES.push([i, j, a.kind === 'corner' && b.kind === 'corner' ? 'frame' : 'bond']);
          }
        }
      }
    })();

    const ALLOY_PALETTES = {
      '304': {
        glow: '249, 115, 22',
        atoms: [
          { sym: 'Fe', col: ['#f8fafc', '#94a3b8', '#334155'], r: 10 },
          { sym: 'Cr', col: ['#fed7aa', '#f97316', '#9a3412'], r: 12 },
          { sym: 'Ni', col: ['#bae6fd', '#38bdf8', '#0369a1'], r: 11 }
        ]
      },
      '316L': {
        glow: '16, 185, 129',
        atoms: [
          { sym: 'Fe', col: ['#f8fafc', '#94a3b8', '#334155'], r: 10 },
          { sym: 'Cr', col: ['#fed7aa', '#f97316', '#9a3412'], r: 11.5 },
          { sym: 'Mo', col: ['#a7f3d0', '#10b981', '#065f46'], r: 13.5 }
        ]
      },
      '431': {
        glow: '245, 158, 11',
        atoms: [
          { sym: 'Fe', col: ['#e2e8f0', '#64748b', '#1e293b'], r: 10 },
          { sym: 'Cr', col: ['#fde68a', '#f59e0b', '#92400e'], r: 12.5 },
          { sym: 'Ni', col: ['#fdba74', '#ea580c', '#7c2d12'], r: 11 }
        ]
      },
      '416': {
        glow: '56, 189, 248',
        atoms: [
          { sym: 'Fe', col: ['#f1f5f9', '#94a3b8', '#334155'], r: 10 },
          { sym: 'Cr', col: ['#bae6fd', '#0ea5e9', '#075985'], r: 11.5 },
          { sym: 'S', col: ['#fef08a', '#eab308', '#854d0e'], r: 12 }
        ]
      }
    };

    function drawGradesScene(w, h) {
      const pal = ALLOY_PALETTES[mode] || ALLOY_PALETTES['304'];
      drawAmbientGrid(w, h, pal.glow);

      // Orbiting electron quantum rings around the alloy lattice
      [0.35, -0.55].forEach((incl, idx) => {
        ctx.beginPath();
        const ringR = 112;
        for (let i = 0; i <= 64; i++) {
          const a = (i / 64) * Math.PI * 2;
          const rx = Math.cos(a) * ringR;
          const ry = Math.sin(a) * ringR * Math.sin(incl + idx * 0.4);
          const rz = Math.sin(a) * ringR * Math.cos(incl + idx * 0.4);
          const p = project(rx, ry, rz, w, h);
          i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy);
        }
        ctx.strokeStyle = `rgba(${pal.glow}, 0.24)`;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Orbiting electron spark
        const ea = time * (idx === 0 ? 2.2 : -1.8) + idx * 2.1;
        const ep = project(
          Math.cos(ea) * ringR,
          Math.sin(ea) * ringR * Math.sin(incl + idx * 0.4),
          Math.sin(ea) * ringR * Math.cos(incl + idx * 0.4),
          w, h
        );
        ctx.beginPath();
        ctx.arc(ep.sx, ep.sy, 3.8 * ep.scale, 0, Math.PI * 2);
        ctx.fillStyle = `rgb(${pal.glow})`;
        ctx.shadowColor = `rgb(${pal.glow})`;
        ctx.shadowBlur = 12;
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      const projected = LATTICE_NODES.map((n, idx) => {
        const pulse = 1 + Math.sin(time * 2.4 + idx * 0.5) * 0.03;
        const p = project(n.x * pulse, n.y * pulse, n.z * pulse, w, h);
        const atomType = n.kind === 'core' ? pal.atoms[2] : n.kind === 'face' ? pal.atoms[1] : pal.atoms[0];
        return { ...p, kind: n.kind, atom: atomType, idx };
      });

      // Draw crystal lattice bonds
      LATTICE_EDGES.forEach(([i, j, type]) => {
        const a = projected[i], b = projected[j];
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.strokeStyle = type === 'frame' ? 'rgba(226, 232, 240, 0.26)' : `rgba(${pal.glow}, 0.34)`;
        ctx.lineWidth = type === 'frame' ? 1.3 : 1.0;
        ctx.stroke();
      });

      // Depth-sorted metallic 3D atomic spheres
      projected
        .slice()
        .sort((a, b) => b.z - a.z)
        .forEach(node => {
          const r = node.atom.r * node.scale;
          const grad = ctx.createRadialGradient(node.sx - r * 0.35, node.sy - r * 0.35, r * 0.1, node.sx, node.sy, r);
          grad.addColorStop(0, node.atom.col[0]);
          grad.addColorStop(0.55, node.atom.col[1]);
          grad.addColorStop(1, node.atom.col[2]);

          ctx.beginPath();
          ctx.arc(node.sx, node.sy, r, 0, Math.PI * 2);
          ctx.fillStyle = grad;
          ctx.shadowColor = node.atom.col[1];
          ctx.shadowBlur = node.kind === 'core' ? 18 : 8;
          ctx.fill();
          ctx.shadowBlur = 0;

          if (r > 8.5) {
            ctx.fillStyle = '#071629';
            ctx.font = `700 ${Math.round(r * 0.78)}px "Exo 2", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(node.atom.sym, node.sx, node.sy + 0.5);
          }
        });
    }

    /* ===== SCENE 3: ABOUT & QUALITY PAGE (3D ISO Quality Gyroscope & PMI Scanner) ===== */
    function drawAboutScene(w, h) {
      const themeMap = {
        iso: { rgb: '249, 115, 22', sec: '#38bdf8', label: 'ISO 9001' },
        pmi: { rgb: '16, 185, 129', sec: '#f97316', label: 'PMI LASER' },
        mtc: { rgb: '56, 189, 248', sec: '#fb923c', label: 'MTC 3.1' },
        trust: { rgb: '245, 158, 11', sec: '#fde047', label: '5.0 ★' }
      };
      const th = themeMap[mode] || themeMap.iso;
      drawAmbientGrid(w, h, th.rgb);

      // 3 Opposing-Axis 3D Gimbal Rings with precision degree ticks
      const rings = [
        { r: 96, rx: time * 0.7, ry: 0.35, col: `rgba(${th.rgb}, 0.85)`, lw: 2.2, ticks: 24 },
        { r: 76, rx: -time * 1.05, ry: 1.15, col: 'rgba(226, 232, 240, 0.62)', lw: 1.7, ticks: 16 },
        { r: 58, rx: time * 1.45, ry: -0.75, col: th.sec, lw: 1.4, ticks: 0 }
      ];

      rings.forEach(ring => {
        ctx.beginPath();
        for (let i = 0; i <= 72; i++) {
          const a = (i / 72) * Math.PI * 2;
          let x = Math.cos(a) * ring.r;
          let y = Math.sin(a) * ring.r;
          let z = 0;
          // Local ring rotation
          const cy = Math.cos(ring.rx), sy = Math.sin(ring.rx);
          const y1 = y * cy - z * sy;
          const z1 = y * sy + z * cy;
          const cx = Math.cos(ring.ry), sx = Math.sin(ring.ry);
          const x2 = x * cx - z1 * sx;
          const z2 = x * sx + z1 * cx;
          const p = project(x2, y1, z2, w, h);
          i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy);
        }
        ctx.strokeStyle = ring.col;
        ctx.lineWidth = ring.lw;
        ctx.stroke();

        // Precision engraved dial ticks
        if (ring.ticks > 0) {
          for (let t = 0; t < ring.ticks; t++) {
            const a = (t / ring.ticks) * Math.PI * 2;
            const pts = [ring.r - 5, ring.r + 4].map(rr => {
              let x = Math.cos(a) * rr, y = Math.sin(a) * rr, z = 0;
              const cy = Math.cos(ring.rx), sy = Math.sin(ring.rx);
              const y1 = y * cy - z * sy, z1 = y * sy + z * cy;
              const cx = Math.cos(ring.ry), sx = Math.sin(ring.ry);
              return project(x * cx - z1 * sx, y1, x * sx + z1 * cx, w, h);
            });
            ctx.beginPath();
            ctx.moveTo(pts[0].sx, pts[0].sy);
            ctx.lineTo(pts[1].sx, pts[1].sy);
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      });

      // Faceted Metallic 3D Octahedron Quality Core
      const cs = 38;
      const verts = [
        [0, -cs * 1.25, 0], [0, cs * 1.25, 0],
        [cs, 0, 0], [-cs, 0, 0], [0, 0, cs], [0, 0, -cs]
      ].map(([x, y, z]) => project(x, y, z, w, h));

      const tris = [
        [0, 2, 4], [0, 4, 3], [0, 3, 5], [0, 5, 2],
        [1, 4, 2], [1, 3, 4], [1, 5, 3], [1, 2, 5]
      ].map(idx => {
        const pts = idx.map(i => verts[i]);
        const avgZ = (pts[0].z + pts[1].z + pts[2].z) / 3;
        return { pts, avgZ };
      }).sort((a, b) => b.avgZ - a.avgZ);

      tris.forEach((f, idx) => {
        ctx.beginPath();
        ctx.moveTo(f.pts[0].sx, f.pts[0].sy);
        ctx.lineTo(f.pts[1].sx, f.pts[1].sy);
        ctx.lineTo(f.pts[2].sx, f.pts[2].sy);
        ctx.closePath();
        const alpha = 0.25 + (idx / tris.length) * 0.55;
        ctx.fillStyle = mode === 'mtc'
          ? `rgba(56, 189, 248, ${alpha * 0.55})`
          : `rgba(${th.rgb}, ${alpha * 0.62})`;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      });

      // Live PMI Laser Scan Plane sweeping vertically
      if (mode === 'pmi' || mode === 'iso') {
        const sy = Math.sin(time * 2.5) * 48;
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const a = (i / 40) * Math.PI * 2;
          const p = project(Math.cos(a) * 52, sy, Math.sin(a) * 52, w, h);
          i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy);
        }
        ctx.strokeStyle = `rgba(${th.rgb}, 0.95)`;
        ctx.lineWidth = 2;
        ctx.shadowColor = `rgb(${th.rgb})`;
        ctx.shadowBlur = 14;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // Orbiting Certification Badges / Trust Particles
      const badges = mode === 'trust'
        ? ['5.0 ★', 'EST. 2010', 'JUSTDIAL', 'OEM TRUST']
        : ['ISO 9001', 'PMI ✓', 'EN 10204', 'EST. 2010'];
      badges.forEach((txt, i) => {
        const ba = time * 0.65 + (i / badges.length) * Math.PI * 2;
        const bp = project(Math.cos(ba) * 116, Math.sin(ba * 2) * 28, Math.sin(ba) * 116, w, h);
        const opacity = Math.max(0.28, Math.min(1, 0.75 - bp.z / 260));
        ctx.save();
        ctx.globalAlpha = opacity;
        ctx.fillStyle = 'rgba(7, 22, 41, 0.85)';
        ctx.strokeStyle = `rgba(${th.rgb}, 0.75)`;
        ctx.lineWidth = 1;
        const bw = 62, bh = 20;
        ctx.fillRect(bp.sx - bw / 2, bp.sy - bh / 2, bw, bh);
        ctx.strokeRect(bp.sx - bw / 2, bp.sy - bh / 2, bw, bh);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 9px "Exo 2", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(txt, bp.sx, bp.sy + 0.5);
        ctx.restore();
      });
    }

    /* ===== SCENE 4: CONTACT PAGE (3D Pan-India Logistics Globe & Ahmedabad Hub) ===== */
    const GLOBE_HUBS = [
      { name: 'AHMEDABAD HQ', lat: 0.32, lon: 0.0, primary: true, group: 'all' },
      { name: 'RAJKOT', lat: 0.25, lon: -0.32, group: 'gujarat' },
      { name: 'SURAT', lat: 0.12, lon: -0.08, group: 'gujarat' },
      { name: 'VADODARA', lat: 0.20, lon: 0.14, group: 'gujarat' },
      { name: 'MUMBAI', lat: -0.18, lon: -0.14, group: 'india' },
      { name: 'PUNE', lat: -0.26, lon: 0.18, group: 'india' },
      { name: 'DELHI NCR', lat: 0.72, lon: 0.36, group: 'india' },
      { name: 'BENGALURU', lat: -0.62, lon: 0.28, group: 'india' },
      { name: 'CHENNAI', lat: -0.58, lon: 0.65, group: 'india' }
    ];

    function spherePt(lat, lon, r) {
      return {
        x: r * Math.cos(lat) * Math.sin(lon),
        y: -r * Math.sin(lat),
        z: -r * Math.cos(lat) * Math.cos(lon)
      };
    }

    function drawContactScene(w, h) {
      drawAmbientGrid(w, h, '249, 115, 22');
      const R = Math.min(w, h) * 0.38;

      // Solid 3D shaded globe volume + atmospheric halo
      const center = project(0, 0, 0, w, h);
      const atm = ctx.createRadialGradient(center.sx, center.sy, R * 0.65, center.sx, center.sy, R * 1.24);
      atm.addColorStop(0, 'rgba(249, 115, 22, 0.16)');
      atm.addColorStop(0.65, 'rgba(14, 165, 233, 0.12)');
      atm.addColorStop(1, 'rgba(6, 19, 37, 0)');
      ctx.fillStyle = atm;
      ctx.beginPath();
      ctx.arc(center.sx, center.sy, R * 1.24, 0, Math.PI * 2);
      ctx.fill();

      const globeFill = ctx.createRadialGradient(center.sx - R * 0.3, center.sy - R * 0.3, R * 0.12, center.sx, center.sy, R);
      globeFill.addColorStop(0, 'rgba(30, 58, 95, 0.72)');
      globeFill.addColorStop(0.7, 'rgba(11, 31, 58, 0.86)');
      globeFill.addColorStop(1, 'rgba(4, 13, 26, 0.94)');
      ctx.beginPath();
      ctx.arc(center.sx, center.sy, R * 0.98, 0, Math.PI * 2);
      ctx.fillStyle = globeFill;
      ctx.fill();
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.38)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Wireframe latitude & longitude meridians
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
      ctx.lineWidth = 1;
      for (let lat = -1.0; lat <= 1.0; lat += 0.4) {
        ctx.beginPath();
        for (let i = 0; i <= 48; i++) {
          const lon = (i / 48) * Math.PI * 2;
          const s = spherePt(lat, lon, R);
          const p = project(s.x, s.y, s.z, w, h);
          i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy);
        }
        ctx.stroke();
      }
      for (let lon = 0; lon < Math.PI; lon += Math.PI / 6) {
        ctx.beginPath();
        for (let i = 0; i <= 48; i++) {
          const lat = (i / 48) * Math.PI * 2;
          const s = spherePt(lat, lon, R);
          const p = project(s.x, s.y, s.z, w, h);
          i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy);
        }
        ctx.stroke();
      }

      const hq = GLOBE_HUBS[0];
      const hq3 = spherePt(hq.lat, hq.lon, R);
      const hqP = project(hq3.x, hq3.y, hq3.z, w, h);

      // Animated dispatch arcs from Ahmedabad HQ
      const activeHubs = GLOBE_HUBS.filter(hub => {
        if (hub.primary) return false;
        if (mode === 'gujarat') return hub.group === 'gujarat';
        if (mode === 'plant') return hub.group === 'gujarat';
        return true;
      });

      activeHubs.forEach((hub, idx) => {
        const d3 = spherePt(hub.lat, hub.lon, R);
        const arcPts = [];
        const steps = 22;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const lift = 1 + Math.sin(t * Math.PI) * 0.28;
          const ax = (hq3.x * (1 - t) + d3.x * t) * lift;
          const ay = (hq3.y * (1 - t) + d3.y * t) * lift;
          const az = (hq3.z * (1 - t) + d3.z * t) * lift;
          arcPts.push(project(ax, ay, az, w, h));
        }
        ctx.beginPath();
        arcPts.forEach((p, i) => i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy));
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.55)';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Animated traveling freight pulse along arc
        const pulseIdx = Math.floor(((time * 0.9 + idx * 0.23) % 1) * steps);
        const pp = arcPts[pulseIdx];
        if (pp && pp.z < 55) {
          ctx.beginPath();
          ctx.arc(pp.sx, pp.sy, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = '#fde047';
          ctx.shadowColor = '#f97316';
          ctx.shadowBlur = 10;
          ctx.fill();
          ctx.shadowBlur = 0;
        }

        // Hub dot & label on front hemisphere
        const dp = project(d3.x, d3.y, d3.z, w, h);
        if (dp.z < 35) {
          ctx.beginPath();
          ctx.arc(dp.sx, dp.sy, 3.6 * dp.scale, 0, Math.PI * 2);
          ctx.fillStyle = '#38bdf8';
          ctx.fill();
          ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
          ctx.font = '600 9px "Exo 2", sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(hub.name, dp.sx + 7, dp.sy + 3);
        }
      });

      // Pulsing Ahmedabad HQ radar beacon
      const radar = ((time * 1.4) % 1);
      ctx.beginPath();
      ctx.arc(hqP.sx, hqP.sy, (6 + radar * 22) * hqP.scale, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(249, 115, 22, ${1 - radar})`;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(hqP.sx, hqP.sy, 5.5 * hqP.scale, 0, Math.PI * 2);
      ctx.fillStyle = '#f97316';
      ctx.shadowColor = '#f97316';
      ctx.shadowBlur = 14;
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 10px "Exo 2", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(mode === 'plant' ? 'KUBERJI PLANT • AHMEDABAD' : 'AHMEDABAD HQ', hqP.sx + 10, hqP.sy - 6);
    }

    /* ===== DEFAULT SCENE: HOMEPAGE 3D BAR PROFILE VIEWER ===== */
    function drawBarsScene(w, h) {
      drawAmbientGrid(w, h, '249, 115, 22');
      const sides = mode === 'hex' ? 6 : mode === 'square' ? 4 : 28;
      const rotOffset = mode === 'square' ? Math.PI / 4 : 0;
      const radius = Math.min(w, h) * 0.22;
      const halfLen = Math.min(w * 0.34, 150);
      drawCylinderSegment(w, h, {
        halfLen, radius, sides, rotOffset,
        hollow: mode === 'pipe' ? 0.62 : 0,
        orangeCap: true
      });
    }

    let isVisible = true;
    if ('IntersectionObserver' in window) {
      const visObs = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          isVisible = entry.isIntersecting;
        });
      }, { rootMargin: '120px' });
      visObs.observe(canvas);
    }

    function draw() {
      requestAnimationFrame(draw);
      if (!isVisible) return;

      const w = canvas.clientWidth || 360;
      const h = canvas.clientHeight || 256;
      ctx.clearRect(0, 0, w, h);

      time += 0.016;
      if (!dragging) {
        angle += scene === 'contact' ? 0.0065 : 0.011;
        angle += velX;
        velX *= 0.92;
      }

      if (scene === 'products') drawProductsScene(w, h);
      else if (scene === 'grades') drawGradesScene(w, h);
      else if (scene === 'about') drawAboutScene(w, h);
      else if (scene === 'contact') drawContactScene(w, h);
      else drawBarsScene(w, h);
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

/* ---------- Premium Editorial Scroll-Slide Motion System (Desktop & Mobile) ---------- */
function initRevealAnimations() {
  // Automatically apply sophisticated slide classes across typography, cards, and media on all pages
  const upTargets = document.querySelectorAll(
    '.section-header, .visual-intro, .why-header-row, .cta-banner, .calc-wrapper, .table-wrap, .map3d-shell, .carousel-shell, .infra-tabs-nav'
  );
  upTargets.forEach(el => {
    if (!el.classList.contains('reveal') && !el.classList.contains('slide-up')) {
      el.classList.add('slide-up');
    }
  });

  // Directional editorial glide for split pairs
  document.querySelectorAll('.brand-video-card, .video-reel-card').forEach(el => {
    el.classList.remove('reveal');
    el.classList.add('slide-left');
  });
  document.querySelectorAll('.plant-reel-card, .why-visual-sticky, .hero-spec-card').forEach(el => {
    el.classList.remove('reveal');
    el.classList.add('slide-right');
  });

  // Gentle staggered entrance for grid items, pillars, product cards & gallery images
  const staggerGroups = document.querySelectorAll(
    '.grid-2, .grid-3, .grid-4, .stats-grid, .why-pillar-list, .footer-contact-strip, .maps-dual-grid'
  );
  staggerGroups.forEach(group => {
    const children = Array.from(group.children);
    children.forEach((child, idx) => {
      if (
        !child.classList.contains('slide-left') &&
        !child.classList.contains('slide-right') &&
        !child.classList.contains('slide-up') &&
        !child.classList.contains('slide-scale') &&
        !child.classList.contains('reveal')
      ) {
        child.classList.add(child.querySelector('img') ? 'slide-scale' : 'slide-up');
      }
      child.style.transitionDelay = `${Math.min(idx % 4, 3) * 75}ms`;
    });
  });

  const els = document.querySelectorAll('.reveal, .slide-up, .slide-left, .slide-right, .slide-scale');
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
  }, { threshold: 0.1, rootMargin: '0px 0px -36px 0px' });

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
      if (show) {
        card.style.transitionDelay = '0ms';
        card.classList.add('visible');
        visibleCount++;
      }
    });

    if (emptyState) {
      emptyState.style.display = visibleCount === 0 ? 'block' : 'none';
    }
    return visibleCount;
  }

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      activeCat = tab.dataset.cat;

      // Clicking "All Products" resets grade & search; switching category clears stale search
      if (activeCat === 'all') {
        if (gradeSelect) gradeSelect.value = 'all';
        if (searchInput) searchInput.value = '';
      } else if (searchInput && searchInput.value.trim()) {
        searchInput.value = '';
      }

      const count = applyFilters();
      // If active grade has 0 items in the chosen category, reset grade so category shows cleanly
      if (count === 0 && gradeSelect && gradeSelect.value !== 'all') {
        gradeSelect.value = 'all';
        applyFilters();
      }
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

/* ---------- Brand & Plant Video Showcase Controls & Lazy Video Loader ---------- */
function initVideoShowcase() {
  const stages = document.querySelectorAll('[data-video-stage]');
  const lazyVideos = Array.from(document.querySelectorAll('video[data-lazy-video]'));
  if (!stages.length && !lazyVideos.length) return;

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

  const observedVideos = Array.from(new Set([...allVideos, ...lazyVideos]));

  const hydrateVideo = (video) => {
    const sources = video.querySelectorAll('source[data-src]');
    if (!sources.length) return;
    sources.forEach(src => {
      src.setAttribute('src', src.dataset.src);
      src.removeAttribute('data-src');
    });
    video.load();
  };

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        const video = entry.target;
        if (entry.isIntersecting) {
          hydrateVideo(video);
          if (video.dataset.userPaused !== 'true') {
            video.play().catch(() => {});
          }
        } else if (!video.paused) {
          video.pause();
        }
      });
    }, { rootMargin: '220px 0px', threshold: 0.05 });

    observedVideos.forEach(v => observer.observe(v));
  } else {
    observedVideos.forEach(v => {
      hydrateVideo(v);
      v.play().catch(() => {});
    });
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

/* ---------- Live 3D Animated MapLibre GL Explorer (Zero API Key) ---------- */
function init3DAnimatedMap() {
  const container = document.getElementById('nmark3DMap');
  if (!container) return;

  let initialized = false;
  const bootMap = () => {
    if (initialized || typeof maplibregl === 'undefined') return;
    initialized = true;
    startNMark3DMap(container);
  };

  if ('IntersectionObserver' in window) {
    const mapObs = new IntersectionObserver((entries) => {
      if (entries.some(e => e.isIntersecting)) {
        mapObs.disconnect();
        bootMap();
      }
    }, { rootMargin: '350px 0px' });
    mapObs.observe(container);
  } else {
    bootMap();
  }
}

function startNMark3DMap(container) {
  let mapVisible = true;
  if ('IntersectionObserver' in window) {
    const visObs = new IntersectionObserver((entries) => {
      entries.forEach(e => { mapVisible = e.isIntersecting; });
    }, { rootMargin: '120px' });
    visObs.observe(container);
  }

  const PLANT = [72.7395, 22.9922];   // Kuberji Industrial Park, Daskroi, Ahmedabad
  const OFFICE = [72.6462, 23.0478];  // Hirawadi Road, Near SBI & Pushpak Arcade
  const CENTER = [(PLANT[0] + OFFICE[0]) / 2, (PLANT[1] + OFFICE[1]) / 2];

  const map = new maplibregl.Map({
    container: 'nmark3DMap',
    style: 'https://tiles.openfreemap.org/styles/liberty',
    center: CENTER,
    zoom: 11.7,
    pitch: 58,
    bearing: -22,
    antialias: true
  });

  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');

  // Build smooth curved logistics route between Sales Office & Plant
  const routeSteps = 80;
  const routeCoords = [];
  for (let i = 0; i <= routeSteps; i++) {
    const t = i / routeSteps;
    const bend = Math.sin(t * Math.PI) * 0.012;
    const lng = OFFICE[0] + (PLANT[0] - OFFICE[0]) * t + bend * 0.45;
    const lat = OFFICE[1] + (PLANT[1] - OFFICE[1]) * t + bend;
    routeCoords.push([lng, lat]);
  }

  let orbiting = true;
  let pulseIdx = 0;
  const orbitBtn = document.getElementById('map3dOrbitBtn');
  const telemetryEl = document.getElementById('map3dTelemetry');
  const flyBtns = document.querySelectorAll('[data-map-fly]');

  const setTelemetry = (label, title) => {
    if (!telemetryEl) return;
    telemetryEl.innerHTML = `<span>${label}</span><strong>${title}</strong>`;
  };

  map.on('load', () => {
    // Add glowing industrial logistics route line
    map.addSource('nmark-route', {
      type: 'geojson',
      data: {
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: routeCoords }
      }
    });

    map.addLayer({
      id: 'nmark-route-glow',
      type: 'line',
      source: 'nmark-route',
      paint: {
        'line-color': '#f97316',
        'line-width': 10,
        'line-opacity': 0.25,
        'line-blur': 6
      }
    });

    map.addLayer({
      id: 'nmark-route-line',
      type: 'line',
      source: 'nmark-route',
      paint: {
        'line-color': '#f97316',
        'line-width': 3.5,
        'line-dasharray': [2, 1.5]
      }
    });

    // Moving live logistics beacon traveling between Office & Plant
    map.addSource('nmark-pulse', {
      type: 'geojson',
      data: {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: routeCoords[0] }
      }
    });

    map.addLayer({
      id: 'nmark-pulse-halo',
      type: 'circle',
      source: 'nmark-pulse',
      paint: {
        'circle-radius': 13,
        'circle-color': '#f97316',
        'circle-opacity': 0.35
      }
    });

    map.addLayer({
      id: 'nmark-pulse-core',
      type: 'circle',
      source: 'nmark-pulse',
      paint: {
        'circle-radius': 5.5,
        'circle-color': '#fde047',
        'circle-stroke-width': 2,
        'circle-stroke-color': '#071629'
      }
    });

    // Ensure 3D extruded buildings are crisp & highlighted
    if (map.getSource('openmaptiles') && !map.getLayer('nmark-3d-buildings')) {
      const layers = map.getStyle().layers || [];
      let labelLayerId;
      for (const l of layers) {
        if (l.type === 'symbol' && l.layout && l.layout['text-field']) {
          labelLayerId = l.id;
          break;
        }
      }
      if (!map.getLayer('building-3d')) {
        map.addLayer({
          id: 'nmark-3d-buildings',
          source: 'openmaptiles',
          'source-layer': 'building',
          type: 'fill-extrusion',
          minzoom: 13.5,
          paint: {
            'fill-extrusion-color': '#94a3b8',
            'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 14],
            'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
            'fill-extrusion-opacity': 0.82
          }
        }, labelLayerId);
      }
    }

    // Custom pulsing HTML markers with popups
    const makePin = (type, label) => {
      const el = document.createElement('div');
      el.className = `map3d-pin ${type}`;
      el.innerHTML = `<span class="map3d-pin-dot"></span><span class="map3d-pin-tag">${label}</span>`;
      return el;
    };

    new maplibregl.Marker({ element: makePin('plant', '🏭 N MARK PLANT • KUBERJI'), anchor: 'left' })
      .setLngLat(PLANT)
      .setPopup(new maplibregl.Popup({ offset: 24 }).setHTML(
        `<div style="min-width:210px;">
          <div style="font-size:0.68rem;color:#fb923c;font-weight:700;letter-spacing:0.08em;margin-bottom:4px;">MANUFACTURING WORKS</div>
          <strong style="font-size:0.95rem;display:block;margin-bottom:6px;">Kuberji Industrial Park</strong>
          <p style="font-size:0.78rem;color:#cbd5e1;margin:0 0 10px;line-height:1.45;">Plot No. 1, Dhamatwan – Bakrol Bujrang Rd, Daskroi, Ahmedabad</p>
          <a href="https://www.google.com/maps/search/?api=1&query=Plot+No+1+Kuberji+Industrial+Park+Dhamatwan+Bakrol+Bujrang+Road+Daskroi+Ahmedabad" target="_blank" rel="noopener" style="color:#fb923c;font-weight:700;font-size:0.78rem;text-decoration:none;">Open Google Maps GPS ↗</a>
        </div>`
      ))
      .addTo(map);

    new maplibregl.Marker({ element: makePin('office', '🏢 SALES OFFICE • HIRAWADI'), anchor: 'left' })
      .setLngLat(OFFICE)
      .setPopup(new maplibregl.Popup({ offset: 24 }).setHTML(
        `<div style="min-width:210px;">
          <div style="font-size:0.68rem;color:#38bdf8;font-weight:700;letter-spacing:0.08em;margin-bottom:4px;">SALES &amp; DISPATCH OFFICE</div>
          <strong style="font-size:0.95rem;display:block;margin-bottom:6px;">Hirawadi Road, Ahmedabad</strong>
          <p style="font-size:0.78rem;color:#cbd5e1;margin:0 0 10px;line-height:1.45;">Office No. 7, Krishna Apartment, Near SBI Bank &amp; Pushpak Arcade</p>
          <a href="https://www.google.com/maps/search/?api=1&query=Pushpak+Arcade+Near+SBI+Bank+Hirawadi+Road+Ahmedabad+382350" target="_blank" rel="noopener" style="color:#38bdf8;font-weight:700;font-size:0.78rem;text-decoration:none;">Open Google Maps GPS ↗</a>
        </div>`
      ))
      .addTo(map);

    // 60fps animation loop: route pulse + smooth 3D drone orbit
    let lastTs = 0;
    function animateMap(ts) {
      requestAnimationFrame(animateMap);
      if (!mapVisible) return;
      const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
      lastTs = ts;

      pulseIdx = (pulseIdx + dt * 22) % (routeCoords.length * 2 - 2);
      const idx = pulseIdx < routeCoords.length
        ? Math.floor(pulseIdx)
        : Math.max(0, routeCoords.length * 2 - 2 - Math.floor(pulseIdx));
      const pulseSrc = map.getSource('nmark-pulse');
      if (pulseSrc && routeCoords[idx]) {
        pulseSrc.setData({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: routeCoords[idx] }
        });
      }

      if (orbiting && !map.isMoving()) {
        map.setBearing((map.getBearing() + dt * 6.5) % 360);
      }
    }
    requestAnimationFrame(animateMap);
  });

  // Pause auto-orbit gracefully when user drags/zooms
  ['dragstart', 'zoomstart', 'pitchstart'].forEach(ev => {
    map.on(ev, () => {
      if (orbiting) {
        orbiting = false;
        if (orbitBtn) orbitBtn.classList.remove('active');
      }
    });
  });

  if (orbitBtn) {
    orbitBtn.classList.add('active');
    orbitBtn.addEventListener('click', () => {
      orbiting = !orbiting;
      orbitBtn.classList.toggle('active', orbiting);
    });
  }

  flyBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      flyBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const target = btn.dataset.mapFly;

      if (target === 'plant') {
        map.flyTo({ center: PLANT, zoom: 15.6, pitch: 64, bearing: 32, duration: 2200, essential: true });
        setTelemetry('MANUFACTURING PLANT', 'Plot No. 1, Kuberji Industrial Park, Daskroi');
      } else if (target === 'office') {
        map.flyTo({ center: OFFICE, zoom: 16.0, pitch: 62, bearing: -28, duration: 2200, essential: true });
        setTelemetry('SALES & HEAD OFFICE', 'Hirawadi Road, Near SBI & Pushpak Arcade');
      } else {
        map.flyTo({ center: CENTER, zoom: 11.7, pitch: 58, bearing: -22, duration: 2000, essential: true });
        setTelemetry('CORRIDOR ROUTE', 'Hirawadi Office ↔ Kuberji Plant (~11.5 km)');
      }
    });
  });
}

/* ---------- Interactive "Why Choose Us" Editorial Split ---------- */
function initWhySplitInteractive() {
  const list = document.getElementById('whyPillarList');
  const stageImg = document.getElementById('whyStageImg');
  const stageTag = document.getElementById('whyStageTag');
  const stageCap = document.getElementById('whyStageCaption');
  if (!list || !stageImg) return;

  const pillars = list.querySelectorAll('.why-pillar');
  let fadeTimer = null;

  const activate = (item) => {
    if (item.classList.contains('active')) return;
    pillars.forEach(p => p.classList.remove('active'));
    item.classList.add('active');

    const nextImg = item.dataset.whyImg;
    const nextTag = item.dataset.whyTag;
    const nextCap = item.dataset.whyCap;

    if (nextTag && stageTag) {
      const span = stageTag.querySelector('span:last-child');
      if (span) span.textContent = nextTag;
    }
    if (nextCap && stageCap) {
      stageCap.textContent = nextCap;
    }
    if (nextImg && stageImg.getAttribute('src') !== nextImg) {
      clearTimeout(fadeTimer);
      stageImg.classList.add('fading');
      fadeTimer = setTimeout(() => {
        stageImg.setAttribute('src', nextImg);
        stageImg.classList.remove('fading');
      }, 150);
    }
  };

  pillars.forEach(item => {
    item.addEventListener('mouseenter', () => activate(item));
    item.addEventListener('click', () => activate(item));
    item.addEventListener('focus', () => activate(item));
  });
}

