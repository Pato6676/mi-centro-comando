/* =========================================================================
 *  Núcleo: utilidades, fechas con zona horaria, estado, audio, logos y diálogos
 * ========================================================================= */
(() => {
  'use strict';
  const CC = (window.CC = { types: {}, state: null });

  /* ---------- DOM ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  /** Crea elementos sin innerHTML (evita inyección de HTML). */
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) e.append(c);
    return e;
  }
  Object.assign(CC, { $, h });

  /* ---------- Helpers de datos ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  const s = (v, max = 200) => (typeof v === 'string' ? v.slice(0, max) : '');
  const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
  const arr = (x, max = 1000) => (Array.isArray(x) ? x.filter(isObj).slice(0, max) : []);
  const num = (v, min, max, dflt) => (Number.isFinite(+v) && v !== null && v !== '' ? Math.min(max, Math.max(min, +v)) : dflt);
  const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  const color = (c, d = '#0a84ff') => (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? c : d);
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  Object.assign(CC, { pad, uid, s, isObj, arr, num, cap, color, DATE_RE });

  let toastTimer;
  CC.toast = (msg) => {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
  };

  CC.cleanUrl = (u) => {                 // '' = vacío, null = inválida
    u = String(u || '').trim();
    if (!u) return '';
    if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = 'https://' + u;
    try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : null; } catch { return null; }
  };
  CC.host = (u) => { try { return new URL(u).hostname; } catch { return ''; } };

  /* ---------- Fechas (respeta la zona horaria elegida; por defecto la del dispositivo) ---------- */
  const fmtCache = {};
  CC.tz = () => (CC.state && CC.state.settings.tz) || '';
  CC.now = (date = new Date()) => {
    const tz = CC.tz();
    let f = fmtCache[tz];
    if (!f) {
      const o = { hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short' };
      try { f = new Intl.DateTimeFormat('en-US', tz ? { ...o, timeZone: tz } : o); } catch { f = new Intl.DateTimeFormat('en-US', o); }
      fmtCache[tz] = f;
    }
    const p = {};
    for (const x of f.formatToParts(date)) p[x.type] = x.value;
    return {
      y: +p.year, m: +p.month, d: +p.day, h: +p.hour % 24, mi: +p.minute, s: +p.second,
      dow: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday),
      ymd: `${p.year}-${p.month}-${p.day}`, month: `${p.year}-${p.month}`,
      /** "ahora" como milisegundos en una línea de tiempo local, para comparar con fechas del usuario */
      ms: Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second),
    };
  };
  CC.today = () => CC.now().ymd;
  CC.monthKey = () => CC.now().month;
  CC.weekStart = () => {                 // lunes de la semana actual (YYYY-MM-DD)
    const n = CC.now();
    const d = new Date(Date.UTC(n.y, n.m - 1, n.d));
    d.setUTCDate(d.getUTCDate() - ((n.dow + 6) % 7));
    return d.toISOString().slice(0, 10);
  };
  CC.fmtNow = (opts) => {
    try { return new Date().toLocaleDateString('es-MX', { ...opts, timeZone: CC.tz() || undefined }); }
    catch { return new Date().toLocaleDateString('es-MX', opts); }
  };
  const utcDate = (ymd) => { const [y, m, d] = ymd.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
  CC.fmtYmd = (ymd, opts) => utcDate(ymd).toLocaleDateString('es-MX', { ...opts, timeZone: 'UTC' });
  CC.monthLabel = (key) => cap(CC.fmtYmd(key + '-01', { month: 'long', year: 'numeric' }));
  CC.addDays = (ymd, n) => { const d = utcDate(ymd); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

  /* ---------- Moneda ---------- */
  CC.CURRENCIES = ['MXN', 'USD', 'EUR', 'COP', 'ARS', 'CLP', 'PEN', 'BRL', 'GBP', 'CAD'];
  const moneyCache = {};
  CC.money = (n) => {
    const c = CC.state.settings.currency;
    try { return (moneyCache[c] = moneyCache[c] || new Intl.NumberFormat('es-MX', { style: 'currency', currency: c })).format(n); }
    catch { return '$' + n.toFixed(2); }
  };

  /* ---------- Persistencia ---------- */
  CC.KEY = 'centroComando.v2';
  CC.OLD_KEY = 'centroComando.v1';
  let warned = false, saveTimer = null;
  CC.flush = () => {
    clearTimeout(saveTimer); saveTimer = null;
    try { localStorage.setItem(CC.KEY, JSON.stringify(CC.state)); }
    catch { if (!warned) { warned = true; CC.toast('⚠️ No se puede guardar en este navegador (modo privado o lleno)'); } }
  };
  CC.save = () => { clearTimeout(saveTimer); saveTimer = setTimeout(CC.flush, 120); };
  addEventListener('pagehide', () => { if (saveTimer) CC.flush(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && saveTimer) CC.flush(); });

  /* ---------- Registro de secciones ---------- */
  CC.reg = (type, def) => {
    def.type = type;
    def.normalize = (d) => {
      const o = Object.assign(def.defaults(), isObj(d) ? d : {});
      return def.fix ? def.fix(o) : o;
    };
    CC.types[type] = def;
  };

  /* ---------- Temas y ajustes ---------- */
  CC.TZ = [['', 'Zona del dispositivo (recomendado)'], ['America/Mexico_City', 'Ciudad de México'], ['America/Cancun', 'Cancún'],
    ['America/Hermosillo', 'Hermosillo'], ['America/Tijuana', 'Tijuana'], ['America/Bogota', 'Bogotá'], ['America/Lima', 'Lima'],
    ['America/Santiago', 'Santiago'], ['America/Argentina/Buenos_Aires', 'Buenos Aires'], ['America/New_York', 'Nueva York'],
    ['America/Los_Angeles', 'Los Ángeles'], ['Europe/Madrid', 'Madrid'], ['UTC', 'UTC']];

  CC.defaultSettings = () => ({
    theme: 'midnight', custom: null, template: 'midnight', accent: CC.THEMES.midnight.accent, density: 'comfortable', cols: 'auto',
    cards: 'glass', radius: 'soft', font: 'system', saved: [], tz: '', name: '', currency: 'MXN', lastExport: '',
  });
  CC.blank = () => ({ version: 2, settings: CC.defaultSettings(), layout: [], data: {} });

  CC.addInst = (state, type, title = '') => {
    const t = CC.types[type];
    const id = uid();
    state.layout.push({ id, type, title, size: t.size || 1, hidden: false });
    state.data[id] = t.defaults();
    return id;
  };

  /** Valida cualquier objeto (localStorage o archivo importado) y devuelve un estado seguro. */
  CC.normalize = (raw) => {
    const st = CC.blank();
    if (!isObj(raw)) return null;
    if (!Array.isArray(raw.layout)) return CC.migrateV1 ? CC.migrateV1(raw) : null;
    const set = isObj(raw.settings) ? raw.settings : {};
    const d = st.settings;
    d.custom = CC.normPal(set.custom);
    if (set.theme === 'custom' ? d.custom : CC.THEMES[set.theme]) d.theme = set.theme;
    d.accent = color(set.accent, CC.THEMES[d.theme] ? CC.THEMES[d.theme].accent : d.accent);
    // datos de la versión anterior que nunca cambiaron el acento azul original: usar el acento del tema
    if (!('radius' in set) && set.accent === '#0a84ff' && d.theme === 'midnight') d.accent = CC.THEMES.midnight.accent;
    d.template = s(set.template, 24);
    if (['compact', 'comfortable', 'spacious'].includes(set.density)) d.density = set.density;
    if (['auto', '1', '2', '3', '4'].includes(String(set.cols))) d.cols = String(set.cols);
    if (['glass', 'solid'].includes(set.cards)) d.cards = set.cards;
    if (CC.RADII[set.radius]) d.radius = set.radius;
    if (CC.FONTS[set.font]) d.font = set.font;
    d.saved = arr(set.saved, 12).map((t) => {
      const pal = CC.normPal(t.pal);
      if (!pal) return null;
      return {
        id: s(t.id, 20) || uid(), name: s(t.name, 30) || 'Mi estilo', pal, accent: color(t.accent, '#a78bfa'),
        cards: ['glass', 'solid'].includes(t.cards) ? t.cards : 'glass',
        density: ['compact', 'comfortable', 'spacious'].includes(t.density) ? t.density : 'comfortable',
        radius: CC.RADII[t.radius] ? t.radius : 'soft', font: CC.FONTS[t.font] ? t.font : 'system',
        layout: Array.isArray(t.layout) ? t.layout.filter((k) => CC.types[k]).slice(0, 30) : [],
      };
    }).filter(Boolean);
    if (CC.TZ.some(([v]) => v === set.tz)) d.tz = set.tz;
    d.name = s(set.name, 30);
    if (CC.CURRENCIES.includes(set.currency)) d.currency = set.currency;
    d.lastExport = s(set.lastExport, 40);
    const seen = new Set();
    for (const l of arr(raw.layout, 200)) {
      const t = CC.types[l.type];
      const id = s(l.id, 20) || uid();
      if (!t || seen.has(id)) continue;
      seen.add(id);
      st.layout.push({ id, type: l.type, title: s(l.title, 40), size: [1, 2, 3].includes(l.size) ? l.size : t.size || 1, hidden: !!l.hidden });
      st.data[id] = t.normalize(isObj(raw.data) ? raw.data[id] : null);
    }
    return st;
  };

  /* ---------- Audio suave (Web Audio API) ---------- */
  let ctx = null;
  CC.audio = () => {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = ctx || new AC();
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch { return null; }
  };
  CC.chime = (kind) => {
    const a = CC.audio();
    if (!a) return;
    const notes = kind === 'down' ? [783.99, 659.25, 523.25] : [523.25, 659.25, 783.99, 1046.5];
    const t0 = a.currentTime + 0.05;
    notes.forEach((f, i) => {
      const o = a.createOscillator(), g = a.createGain(), t = t0 + i * 0.3;
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
      o.connect(g); g.connect(a.destination);
      o.start(t); o.stop(t + 1.6);
    });
  };

  /* ---------- Logo real del sitio con respaldo a monograma ---------- */
  CC.logo = (l) => {
    const name = (l.name || l.title || '?').trim() || '?';
    let hash = 0;
    for (const c of name) hash = (hash * 31 + c.codePointAt(0)) >>> 0;
    const wrap = h('span', { class: 'logo', style: `--lg:hsl(${hash % 360} 55% 46%)` }, h('span', { class: 'mono', text: [...name][0].toUpperCase() }));
    const host = CC.host(l.url || '');
    const srcs = [];
    if (l.img) srcs.push({ u: l.img, custom: true });
    if (host) {
      srcs.push({ u: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128` });
      srcs.push({ u: `https://icons.duckduckgo.com/ip3/${host}.ico` });
    }
    if (!srcs.length) return wrap;
    let i = 0, custom = false;
    const img = new Image();
    img.alt = ''; img.decoding = 'async'; img.referrerPolicy = 'no-referrer'; img.draggable = false;
    const next = () => {
      if (i >= srcs.length) { img.remove(); wrap.classList.remove('has-img'); return; }
      const src = srcs[i++];
      custom = !!src.custom;
      img.src = src.u;
    };
    img.onerror = next;
    img.onload = () => {
      if (!custom && img.naturalWidth <= 16 && i < srcs.length) return next();   // icono genérico → siguiente fuente
      wrap.classList.add('has-img');
    };
    wrap.append(img);
    next();
    return wrap;
  };

  /* ---------- Diálogo de formulario genérico ---------- */
  CC.form = ({ title, fields, submit = 'Guardar', onSubmit, onDelete }) => {
    const dlg = h('dialog', { class: 'dlg' });
    const err = h('p', { class: 'error', role: 'alert', hidden: true });
    const inputs = {};
    const form = h('form', { autocomplete: 'off' },
      h('h3', { text: title }),
      fields.map((f) => {
        const el = f.type === 'select'
          ? h('select', {}, f.options.map(([v, l]) => h('option', { value: v, text: l })))
          : h('input', { type: f.type || 'text', placeholder: f.placeholder || '', maxlength: f.max || 200, inputmode: f.inputmode, min: f.min, max: f.maxv });
        el.value = f.value ?? '';
        if (f.required) el.required = true;
        inputs[f.key] = el;
        return h('label', {}, f.label, el, f.hint ? h('small', { text: f.hint }) : null);
      }),
      err,
      h('div', { class: 'row end' },
        onDelete ? h('button', { class: 'btn danger', type: 'button', text: 'Eliminar', onclick: () => { if (confirm('¿Eliminar?')) { onDelete(); dlg.close(); } } }) : null,
        h('span', { class: 'grow' }),
        h('button', { class: 'btn', type: 'button', text: 'Cancelar', onclick: () => dlg.close() }),
        h('button', { class: 'btn primary', type: 'submit', text: submit })));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const vals = {};
      for (const k in inputs) vals[k] = inputs[k].value;
      const r = onSubmit(vals);
      if (typeof r === 'string') { err.textContent = r; err.hidden = false; return; }
      dlg.close();
    });
    dlg.append(form);
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => dlg.remove());
    document.body.append(dlg);
    dlg.showModal();
    const first = Object.values(inputs)[0];
    if (first) first.focus();
    return dlg;
  };

  CC.copy = async (text) => {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* respaldo */ }
    try {
      const ta = h('textarea', { style: 'position:fixed;opacity:0;top:0;left:0' });
      ta.value = text; document.body.append(ta); ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy'); ta.remove(); return ok;
    } catch { return false; }
  };
})();
