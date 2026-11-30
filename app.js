(() => {
  'use strict';

  /* =====================================================================
   *  Utilidades
   * ===================================================================== */
  const KEY = 'centroComando.v1';
  const $ = (s) => document.querySelector(s);
  const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  const str = (v, max = 200) => (typeof v === 'string' ? v.slice(0, max) : '');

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
    for (const c of kids.flat()) if (c != null) e.append(c);
    return e;
  }

  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => ymd(new Date());
  const monthKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const mxn = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });

  function weekStart(d = new Date()) {         // lunes de la semana actual
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
    return ymd(x);
  }

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  /* =====================================================================
   *  Estado y persistencia (localStorage)
   * ===================================================================== */
  const COLORS = ['#0a84ff', '#30d158', '#ff9f0a', '#ff453a', '#bf5af2', '#64d2ff', '#ffd60a', '#ff6482'];
  const CATS = ['Universidad', 'Trabajo', 'Proyectos', 'Casa'];

  function defaults() {
    return {
      version: 1,
      links: [
        { id: uid(), name: 'GitHub', url: 'https://github.com', icon: '🐙', color: '#3a3a3c' },
        { id: uid(), name: 'Claude', url: 'https://claude.ai', icon: '✨', color: '#d97757' },
        { id: uid(), name: 'freeCodeCamp', url: 'https://www.freecodecamp.org', icon: '🔥', color: '#0a0a23' },
        { id: uid(), name: 'Portal Universitario', url: '', icon: '🎓', color: '#0a84ff' },
        { id: uid(), name: 'Playdoit', url: 'https://www.playdoit.mx', icon: '🎮', color: '#bf5af2' },
        { id: uid(), name: 'YouTube', url: 'https://www.youtube.com', icon: '▶️', color: '#ff453a' },
      ],
      tasks: [],
      notes: '',
      expenses: [],
      monthly: {
        month: monthKey(),
        items: ['Internet', 'Luz', 'Plan Celular', 'Croquetas / Antipulgas'].map((name) => ({ id: uid(), name, done: false })),
      },
      pomo: { date: today(), count: 0, sound: true },
      lastExport: '',
    };
  }

  /** Devuelve una URL http(s) válida, '' si está vacía o null si es inválida. */
  function cleanUrl(u) {
    u = String(u || '').trim();
    if (!u) return '';
    if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = 'https://' + u;
    try {
      const x = new URL(u);
      return /^https?:$/.test(x.protocol) ? x.href : null;
    } catch { return null; }
  }

  /** Valida cualquier objeto (de localStorage o importado) y lo convierte en un estado seguro. */
  function normalize(raw) {
    const s = defaults();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return s;
    const isArr = Array.isArray;

    if (isArr(raw.links)) {
      s.links = raw.links.filter((l) => l && typeof l.name === 'string' && l.name.trim()).slice(0, 60).map((l, i) => ({
        id: str(l.id, 20) || uid(),
        name: str(l.name, 30),
        url: cleanUrl(str(l.url, 500)) || '',
        icon: str(l.icon, 8) || '🔗',
        color: /^#[0-9a-f]{6}$/i.test(l.color) ? l.color : COLORS[i % COLORS.length],
      }));
    }
    if (isArr(raw.tasks)) {
      s.tasks = raw.tasks.filter((t) => t && typeof t.text === 'string' && t.text.trim()).slice(0, 500).map((t) => ({
        id: str(t.id, 20) || uid(),
        text: str(t.text, 140),
        cat: CATS.includes(t.cat) ? t.cat : 'Proyectos',
        done: !!t.done,
        date: /^\d{4}-\d{2}-\d{2}$/.test(t.date) ? t.date : today(),
      }));
    } else s.tasks = [];
    if (typeof raw.notes === 'string') s.notes = raw.notes.slice(0, 200000); else s.notes = '';
    if (isArr(raw.expenses)) {
      s.expenses = raw.expenses.filter((x) => x && Number.isFinite(+x.amount) && +x.amount > 0 && /^\d{4}-\d{2}-\d{2}$/.test(x.date))
        .slice(0, 20000).map((x) => ({
          id: str(x.id, 20) || uid(),
          amount: Math.round(+x.amount * 100) / 100,
          concept: str(x.concept, 60),
          date: x.date,
        }));
    } else s.expenses = [];
    if (raw.monthly && typeof raw.monthly === 'object') {
      if (/^\d{4}-\d{2}$/.test(raw.monthly.month)) s.monthly.month = raw.monthly.month;
      if (isArr(raw.monthly.items)) {
        s.monthly.items = raw.monthly.items.filter((i) => i && typeof i.name === 'string' && i.name.trim()).slice(0, 60)
          .map((i) => ({ id: str(i.id, 20) || uid(), name: str(i.name, 60), done: !!i.done }));
      }
    }
    if (raw.pomo && typeof raw.pomo === 'object') {
      if (/^\d{4}-\d{2}-\d{2}$/.test(raw.pomo.date)) s.pomo.date = raw.pomo.date;
      s.pomo.count = Number.isInteger(raw.pomo.count) && raw.pomo.count >= 0 ? raw.pomo.count : 0;
      s.pomo.sound = raw.pomo.sound !== false;
    }
    s.lastExport = str(raw.lastExport, 40);
    return s;
  }

  let storageOK = true;
  function load() {
    try {
      const txt = localStorage.getItem(KEY);
      return normalize(txt ? JSON.parse(txt) : null);
    } catch { storageOK = false; return normalize(null); }
  }
  let warned = false;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); storageOK = true; }
    catch {
      storageOK = false;
      if (!warned) { warned = true; toast('⚠️ No se puede guardar en este navegador (modo privado o lleno)'); }
    }
  }

  let state = load();

  /** Mantenimiento diario: pendientes de días previos pasan a hoy; completadas viejas se limpian. */
  function rollover() {
    const t = today();
    let changed = false;
    state.tasks = state.tasks.filter((x) => {
      if (x.date >= t) return true;
      changed = true;
      if (x.done) return false;
      x.date = t;
      return true;
    });
    if (state.pomo.date !== t) { state.pomo.date = t; state.pomo.count = 0; changed = true; }
    return changed;
  }
  if (rollover()) save();

  /* =====================================================================
   *  Saludo, reloj, fecha y frase
   * ===================================================================== */
  const QUOTES = [
    'Un paso pequeño hoy vale más que un plan perfecto mañana.',
    'La constancia le gana al talento cuando el talento no es constante.',
    'Hazlo simple, hazlo hoy, mejóralo después.',
    'No tienes que ver toda la escalera, solo da el primer escalón.',
    'Lo que haces cada día importa más que lo que haces de vez en cuando.',
    'Aprender es el único lujo que nadie te puede quitar.',
    'Enfócate en el progreso, no en la perfección.',
    'Cada línea de código es una oportunidad de aprender algo nuevo.',
    'Descansar también es parte del trabajo.',
    'Tu yo del futuro te agradecerá lo que hagas hoy.',
    'Empieza donde estás, usa lo que tienes, haz lo que puedas.',
    'Los grandes proyectos son muchas tareas pequeñas terminadas.',
    'Hoy es un buen día para avanzar un poco más.',
    'La disciplina es elegir lo que quieres más sobre lo que quieres ahora.',
  ];

  function greetingFor(hour) {
    if (hour >= 5 && hour < 12) return '☀️ Buenos días';
    if (hour >= 12 && hour < 19) return '🌤️ Buenas tardes';
    return '🌙 Buenas noches';
  }

  let lastDay = '';
  function tickClock() {
    const d = new Date();
    $('#hm').textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    $('#sec').textContent = pad(d.getSeconds());
    const day = ymd(d);
    if (day !== lastDay) {                        // primer pintado y cambio de día
      const first = lastDay === '';
      lastDay = day;
      $('#date').textContent = cap(d.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
      const doy = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
      $('#quote').textContent = `“${QUOTES[doy % QUOTES.length]}”`;
      if (!first && rollover()) { save(); renderTasks(); renderExpenses(); renderPomoCount(); }
      renderMonthly();
    }
    if (d.getSeconds() === 0 || !tickClock.g) $('#greeting').textContent = greetingFor(d.getHours());
    tickClock.g = true;
  }

  /* =====================================================================
   *  Accesos rápidos
   * ===================================================================== */
  let editMode = false;
  let editingId = null;      // null = nuevo
  let pickedColor = COLORS[0];
  const linkDialog = $('#linkDialog');

  function renderLinks() {
    const box = $('#links');
    box.classList.toggle('editing', editMode);
    box.replaceChildren(
      ...state.links.map((l) => {
        const ico = h('span', { class: 'ico', text: l.icon, style: `background:linear-gradient(145deg, ${l.color}, ${l.color}cc)` });
        const nm = h('span', { class: 'nm', text: l.name });
        const open = (e) => {
          if (editMode || !l.url) { e.preventDefault(); openLinkDialog(l.id, !l.url && !editMode); }
        };
        return l.url && !editMode
          ? h('a', { class: 'tile', href: l.url, target: '_blank', rel: 'noopener noreferrer', title: l.name, onclick: open }, ico, nm)
          : h('button', { class: 'tile', type: 'button', title: l.name, onclick: open }, ico, nm);
      }),
      h('button', { class: 'tile add', type: 'button', 'aria-label': 'Agregar acceso', onclick: () => openLinkDialog(null) },
        h('span', { class: 'ico', text: '+' }), h('span', { class: 'nm', text: 'Agregar' })),
    );
  }

  function renderSwatches() {
    $('#lkColors').replaceChildren(...COLORS.map((c) => h('button', {
      type: 'button', class: 'swatch', role: 'radio', 'aria-label': c, 'aria-checked': String(c === pickedColor),
      style: `background:${c}`, onclick: () => { pickedColor = c; renderSwatches(); },
    })));
  }

  function openLinkDialog(id, needsUrl = false) {
    editingId = id;
    const l = id ? state.links.find((x) => x.id === id) : null;
    $('#linkDialogTitle').textContent = l ? 'Editar acceso' : 'Nuevo acceso';
    $('#lkName').value = l ? l.name : '';
    $('#lkUrl').value = l ? l.url : '';
    $('#lkIcon').value = l ? l.icon : '';
    pickedColor = l ? l.color : COLORS[state.links.length % COLORS.length];
    $('#lkDelete').hidden = !l;
    const err = $('#lkError');
    err.hidden = !needsUrl;
    err.textContent = needsUrl ? 'Este acceso aún no tiene dirección. Pega aquí el enlace de tu portal.' : '';
    renderSwatches();
    linkDialog.showModal();
    (needsUrl ? $('#lkUrl') : $('#lkName')).focus();
  }

  $('#linkForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#lkName').value.trim();
    const url = cleanUrl($('#lkUrl').value);
    const err = $('#lkError');
    if (!name) return;
    if (url === null) { err.hidden = false; err.textContent = 'La dirección no es válida. Usa algo como https://ejemplo.com'; return; }
    const icon = [...$('#lkIcon').value.trim()].slice(0, 2).join('') || '🔗';
    if (editingId) {
      Object.assign(state.links.find((x) => x.id === editingId), { name, url, icon, color: pickedColor });
    } else {
      state.links.push({ id: uid(), name, url, icon, color: pickedColor });
    }
    save(); renderLinks(); linkDialog.close();
  });
  $('#lkCancel').addEventListener('click', () => linkDialog.close());
  $('#lkDelete').addEventListener('click', () => {
    const l = state.links.find((x) => x.id === editingId);
    if (l && confirm(`¿Eliminar "${l.name}"?`)) {
      state.links = state.links.filter((x) => x.id !== editingId);
      save(); renderLinks(); linkDialog.close();
    }
  });
  linkDialog.addEventListener('click', (e) => { if (e.target === linkDialog) linkDialog.close(); });

  $('#editLinks').addEventListener('click', (e) => {
    editMode = !editMode;
    e.currentTarget.setAttribute('aria-pressed', String(editMode));
    e.currentTarget.textContent = editMode ? 'Listo' : 'Editar';
    renderLinks();
  });

  /* =====================================================================
   *  Tareas
   * ===================================================================== */
  function renderTasks() {
    const t = today();
    const mine = state.tasks.filter((x) => x.date === t)
      .sort((a, b) => a.done - b.done || CATS.indexOf(a.cat) - CATS.indexOf(b.cat));
    const done = mine.filter((x) => x.done).length;
    const pct = mine.length ? Math.round((done / mine.length) * 100) : 0;
    $('#taskBar').style.width = pct + '%';
    $('#taskCount').textContent = `${done}/${mine.length}`;
    $('#taskProgressText').textContent = mine.length
      ? (done === mine.length ? `🎉 ¡Todo listo! ${pct}%` : `${pct}% completado · faltan ${mine.length - done}`)
      : 'Sin tareas todavía';
    const ul = $('#taskList');
    ul.dataset.empty = 'Agrega tu primera tarea del día.';
    ul.replaceChildren(...mine.map((x) => h('li', { class: 'item' + (x.done ? ' done' : '') },
      h('button', {
        class: 'check', type: 'button', role: 'checkbox', 'aria-checked': String(x.done), 'aria-label': 'Completada', text: '✓',
        onclick: () => { x.done = !x.done; save(); renderTasks(); },
      }),
      h('span', { class: 'txt', text: x.text }),
      h('span', { class: `chip cat-${x.cat}`, text: x.cat }),
      h('button', {
        class: 'del', type: 'button', 'aria-label': 'Eliminar tarea', text: '✕',
        onclick: () => { state.tasks = state.tasks.filter((y) => y.id !== x.id); save(); renderTasks(); },
      }),
    )));
  }

  $('#taskForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const text = $('#taskText').value.trim();
    if (!text) return;
    state.tasks.push({ id: uid(), text, cat: $('#taskCat').value, done: false, date: today() });
    $('#taskText').value = '';
    save(); renderTasks();
    $('#taskText').focus();
  });

  /* =====================================================================
   *  Notas rápidas
   * ===================================================================== */
  const notes = $('#notes');
  function renderNotes() { notes.value = state.notes; }
  notes.addEventListener('input', () => {
    state.notes = notes.value;
    save();
    const d = new Date();
    $('#noteStatus').textContent = storageOK ? `Guardado ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}` : 'No se pudo guardar';
  });

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* fallback */ }
    try {
      const ta = h('textarea', { style: 'position:fixed;opacity:0;top:0;left:0' });
      ta.value = text;
      document.body.append(ta);
      ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch { return false; }
  }
  $('#notesCopy').addEventListener('click', async () => {
    if (!notes.value) return toast('No hay nada que copiar');
    toast((await copyText(notes.value)) ? '📋 Texto copiado' : 'No se pudo copiar. Selecciónalo manualmente');
  });
  $('#notesClear').addEventListener('click', () => {
    if (!notes.value || !confirm('¿Borrar todas las notas?')) return;
    notes.value = ''; notes.dispatchEvent(new Event('input')); notes.focus();
  });

  /* =====================================================================
   *  Gastos (MXN)
   * ===================================================================== */
  const sumCents = (arr) => arr.reduce((a, x) => a + Math.round(x.amount * 100), 0) / 100;
  const DAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

  function renderExpenses() {
    const t = today(), ws = weekStart();
    const week = state.expenses.filter((x) => x.date >= ws && x.date <= t);
    $('#expToday').textContent = mxn.format(sumCents(week.filter((x) => x.date === t)));
    $('#expWeek').textContent = mxn.format(sumCents(week));
    const ul = $('#expList');
    ul.dataset.empty = 'Sin gastos esta semana.';
    ul.replaceChildren(...week.slice().reverse().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)).map((x) => {
      const [y, m, d] = x.date.split('-').map(Number);
      const label = x.date === t ? 'Hoy' : `${DAYS[new Date(y, m - 1, d).getDay()]} ${d}`;
      return h('li', { class: 'item' },
        h('span', { class: 'txt' }, x.concept || 'Gasto', h('div', { class: 'day', text: label })),
        h('span', { class: 'amt', text: mxn.format(x.amount) }),
        h('button', {
          class: 'del', type: 'button', 'aria-label': 'Eliminar gasto', text: '✕',
          onclick: () => { state.expenses = state.expenses.filter((y2) => y2.id !== x.id); save(); renderExpenses(); },
        }));
    }));
  }

  $('#expForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = $('#expAmount').value.replace(/[$\s]/g, '').replace(/,/g, '.');
    const amount = Math.round(parseFloat(raw) * 100) / 100;
    if (!Number.isFinite(amount) || amount <= 0 || amount > 9999999) { toast('Escribe un monto válido, ej. 85.50'); $('#expAmount').focus(); return; }
    state.expenses.push({ id: uid(), amount, concept: $('#expConcept').value.trim(), date: today() });
    $('#expAmount').value = ''; $('#expConcept').value = '';
    save(); renderExpenses();
    $('#expAmount').focus();
  });

  /* =====================================================================
   *  Checklist mensual
   * ===================================================================== */
  function renderMonthly() {
    const m = state.monthly;
    const [y, mo] = m.month.split('-').map(Number);
    const label = cap(new Date(y, mo - 1, 1).toLocaleDateString('es-MX', { month: 'long', year: 'numeric' }));
    const stale = m.month !== monthKey();
    const done = m.items.filter((i) => i.done).length;
    const p = $('#monthLabel');
    p.textContent = stale
      ? `📅 Es un mes nuevo. Esta lista es de ${label}: toca “Reiniciar mes”.`
      : `${label} · ${done} de ${m.items.length} pagados`;
    $('#monthReset').classList.toggle('primary', stale);
    $('#monthReset').classList.toggle('ghost', !stale);
    const ul = $('#monthList');
    ul.dataset.empty = 'Agrega tus pagos o pendientes del mes.';
    ul.replaceChildren(...m.items.map((i) => h('li', { class: 'item' + (i.done ? ' done' : '') },
      h('button', {
        class: 'check', type: 'button', role: 'checkbox', 'aria-checked': String(i.done), 'aria-label': 'Hecho', text: '✓',
        onclick: () => { i.done = !i.done; save(); renderMonthly(); },
      }),
      h('span', { class: 'txt', text: i.name }),
      h('button', {
        class: 'del', type: 'button', 'aria-label': 'Eliminar recordatorio', text: '✕',
        onclick: () => { m.items = m.items.filter((z) => z.id !== i.id); save(); renderMonthly(); },
      }))));
  }
  $('#monthReset').addEventListener('click', () => {
    state.monthly.items.forEach((i) => { i.done = false; });
    state.monthly.month = monthKey();
    save(); renderMonthly(); toast('🔄 Mes reiniciado');
  });
  $('#monthForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#monthText').value.trim();
    if (!name) return;
    state.monthly.items.push({ id: uid(), name, done: false });
    $('#monthText').value = '';
    save(); renderMonthly();
  });

  /* =====================================================================
   *  Pomodoro + sonido suave (Web Audio API)
   * ===================================================================== */
  const DUR = { focus: 25 * 60e3, break: 5 * 60e3 };
  const CIRC = 2 * Math.PI * 54;
  const pm = { mode: 'focus', left: DUR.focus, running: false, endAt: 0, timer: null };
  const baseTitle = document.title;
  let audioCtx = null;

  function getAudio() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = audioCtx || new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      return audioCtx;
    } catch { return null; }
  }

  /** Campanita suave: tres notas senoidales con envolvente exponencial. */
  function chime(kind) {
    if (!state.pomo.sound) return;
    const ctx = getAudio();
    if (!ctx) return;
    const notes = kind === 'break' ? [783.99, 659.25, 523.25] : [523.25, 659.25, 783.99, 1046.5];
    const t0 = ctx.currentTime + 0.05;
    notes.forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      const t = t0 + i * 0.3;
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + 1.6);
    });
  }

  function renderPomoCount() { $('#pmCount').textContent = `Bloques de enfoque completados hoy: ${state.pomo.count}`; }

  function renderPomo() {
    const secs = Math.ceil(pm.left / 1000);
    const txt = `${pad(Math.floor(secs / 60))}:${pad(secs % 60)}`;
    $('#pmTime').textContent = txt;
    $('#pomo').dataset.mode = pm.mode;
    $('#ringFg').style.strokeDashoffset = String(CIRC * (1 - pm.left / DUR[pm.mode]));
    $('#pmFocus').classList.toggle('on', pm.mode === 'focus');
    $('#pmBreak').classList.toggle('on', pm.mode === 'break');
    $('#pmFocus').setAttribute('aria-selected', String(pm.mode === 'focus'));
    $('#pmBreak').setAttribute('aria-selected', String(pm.mode === 'break'));
    $('#pmLabel').textContent = pm.mode === 'focus' ? (pm.running ? 'Enfocado… 🎧' : 'Hora de enfocarse') : (pm.running ? 'Descansando… ☕' : 'Toca descansar');
    $('#pmStart').textContent = pm.running ? 'Pausar' : (pm.left < DUR[pm.mode] ? 'Continuar' : 'Iniciar');
    $('#pmSound').textContent = state.pomo.sound ? '🔔' : '🔕';
    $('#pmSound').setAttribute('aria-label', state.pomo.sound ? 'Sonido activado' : 'Sonido desactivado');
    document.title = pm.running ? `${txt} · ${pm.mode === 'focus' ? 'Enfoque' : 'Descanso'}` : baseTitle;
  }

  function pmPause() {
    if (!pm.running) return;
    pm.left = Math.max(0, pm.endAt - Date.now());
    clearInterval(pm.timer);
    pm.running = false;
  }
  function pmStart() {
    getAudio();                               // desbloquea el audio con un gesto del usuario (iOS)
    pm.running = true;
    pm.endAt = Date.now() + pm.left;
    pm.timer = setInterval(pmTick, 250);
    renderPomo();
  }
  function pmSetMode(mode) {
    pmPause();
    pm.mode = mode;
    pm.left = DUR[mode];
    renderPomo();
  }
  function pmTick() {
    pm.left = pm.endAt - Date.now();
    if (pm.left > 0) return renderPomo();
    const finished = pm.mode;
    pmPause();
    chime(finished);
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    if (finished === 'focus') { state.pomo.count++; save(); renderPomoCount(); }
    toast(finished === 'focus' ? '✅ ¡Bloque terminado! Toca descansar' : '☕ Descanso terminado. ¡A enfocarse!');
    pmSetMode(finished === 'focus' ? 'break' : 'focus');
  }

  $('#pmStart').addEventListener('click', () => { pm.running ? (pmPause(), renderPomo()) : pmStart(); });
  $('#pmReset').addEventListener('click', () => pmSetMode(pm.mode));
  $('#pmFocus').addEventListener('click', () => pmSetMode('focus'));
  $('#pmBreak').addEventListener('click', () => pmSetMode('break'));
  $('#pmSound').addEventListener('click', () => {
    state.pomo.sound = !state.pomo.sound;
    save(); renderPomo();
    if (state.pomo.sound) chime('break');
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && pm.running) pmTick(); });

  /* =====================================================================
   *  Respaldo: exportar / importar JSON
   * ===================================================================== */
  function renderBackup() {
    $('#lastBackup').textContent = state.lastExport
      ? `Último respaldo: ${new Date(state.lastExport).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })}`
      : 'Aún sin respaldos';
  }

  $('#exportBtn').addEventListener('click', () => {
    state.lastExport = new Date().toISOString();
    save();
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = h('a', { href: url, download: `centro-comando-${today()}.json` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    renderBackup();
    toast('💾 Respaldo exportado');
  });

  $('#importBtn').addEventListener('click', () => $('#importFile').click());
  $('#importFile').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error('grande');
      const data = JSON.parse(await file.text());
      if (!data || typeof data !== 'object' || Array.isArray(data) || data.version == null) throw new Error('formato');
      const next = normalize(data);
      const msg = `Se reemplazarán TODOS los datos actuales por los del archivo:\n\n` +
        `• ${next.links.length} accesos\n• ${next.tasks.length} tareas\n• ${next.expenses.length} gastos\n• ${next.monthly.items.length} recordatorios\n\n¿Continuar?`;
      if (!confirm(msg)) return;
      state = next;
      rollover(); save(); renderAll();
      toast('✅ Datos importados');
    } catch {
      toast('❌ Archivo no válido');
    }
  });

  /* =====================================================================
   *  Inicio
   * ===================================================================== */
  function renderAll() {
    renderLinks(); renderTasks(); renderNotes(); renderExpenses(); renderMonthly(); renderPomoCount(); renderPomo(); renderBackup();
  }

  // Sincroniza varias pestañas abiertas
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    state = load(); rollover();
    const typing = document.activeElement === notes;
    renderAll();
    if (typing) notes.value = state.notes;
  });

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }

  renderAll();
  tickClock();
  setInterval(tickClock, 1000);
})();
