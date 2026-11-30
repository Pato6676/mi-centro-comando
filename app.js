/* =========================================================================
 *  Shell: tablero, organizador, gestor de secciones/apariencia/datos y arranque
 * ========================================================================= */
(() => {
  'use strict';
  const { $, h, uid, s: S, arr, isObj, toast } = CC;
  const FIRST_RUN = ['hero', 'links', 'tasks', 'timer', 'notes', 'monthly', 'expenses'];
  const SIZES = [[1, 'Normal'], [2, 'Ancho'], [3, 'Completo']];

  /* ---------- Estado inicial y migración desde la versión 1 ---------- */
  function firstRun() {
    const st = CC.blank();
    FIRST_RUN.forEach((t) => CC.addInst(st, t));
    return st;
  }

  CC.migrateV1 = (raw) => {
    if (!isObj(raw) || !(Array.isArray(raw.links) || Array.isArray(raw.tasks) || typeof raw.notes === 'string')) return null;
    const st = firstRun();
    const data = (t) => st.data[st.layout.find((l) => l.type === t).id];
    const dflt = { Universidad: 'c1', Trabajo: 'c2', Proyectos: 'c3', Casa: 'c4' };
    if (Array.isArray(raw.links)) data('links').items = arr(raw.links).map((l) => ({ name: l.name, url: l.url, img: '' }));
    if (Array.isArray(raw.tasks)) data('tasks').items = arr(raw.tasks).map((t) => ({ text: t.text, cat: dflt[t.cat] || '', done: t.done, date: t.date }));
    if (typeof raw.notes === 'string') data('notes').text = raw.notes;
    if (Array.isArray(raw.expenses)) data('expenses').items = arr(raw.expenses);
    if (isObj(raw.monthly)) Object.assign(data('monthly'), raw.monthly);
    for (const l of st.layout) st.data[l.id] = CC.types[l.type].normalize(st.data[l.id]);
    return st;
  };

  function load() {
    try {
      const cur = localStorage.getItem(CC.KEY);
      if (cur) { const st = CC.normalize(JSON.parse(cur)); if (st) return st; }
      const old = localStorage.getItem(CC.OLD_KEY);
      if (old) { const st = CC.migrateV1(JSON.parse(old)); if (st) return st; }
    } catch { /* datos corruptos o sin acceso: empezar limpio */ }
    return firstRun();
  }

  /* ---------- Apariencia ---------- */
  function onAccent(hex) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return 0.299 * r + 0.587 * g + 0.114 * b > 165 ? '#111111' : '#ffffff';
  }
  function applyAppearance() {
    const st = CC.state.settings, root = document.documentElement, th = CC.THEMES[st.theme];
    root.dataset.theme = st.theme; root.dataset.density = st.density; root.dataset.cols = st.cols; root.dataset.cards = st.cards;
    root.style.setProperty('--accent', st.accent);
    root.style.setProperty('--on-accent', onAccent(st.accent));
    root.style.colorScheme = th.dark ? 'dark' : 'light';
    for (const [name, val] of [['theme-color', th.meta], ['color-scheme', th.dark ? 'dark' : 'light']]) {
      const m = document.querySelector(`meta[name="${name}"]`);
      if (m) m.setAttribute('content', val);
    }
  }

  /* ---------- Tablero ---------- */
  let live = [], organizing = false, query = '';
  const board = $('#board');

  function commit() { CC.save(); renderBoard(); refreshSheet(); }
  function idx(id) { return CC.state.layout.findIndex((l) => l.id === id); }
  function move(id, dir, onlyVisible) {
    const L = CC.state.layout;
    let i = idx(id), j = i + dir;
    while (onlyVisible && L[j] && L[j].hidden) j += dir;
    if (!L[j]) return;
    [L[i], L[j]] = [L[j], L[i]];
    commit();
  }
  const get = (id) => CC.state.layout[idx(id)];
  const hide = (id) => { const l = get(id); l.hidden = !l.hidden; commit(); };
  function remove(id) {
    const l = get(id), t = CC.types[l.type];
    if (!confirm(`¿Quitar "${l.title || t.name}" y borrar sus datos?\n\nSi solo quieres esconderla, usa “ocultar”.`)) return;
    CC.state.layout.splice(idx(id), 1);
    delete CC.state.data[id];
    commit();
  }
  function rename(id) {
    const l = get(id), t = CC.types[l.type];
    CC.form({
      title: 'Renombrar sección',
      fields: [{ key: 'title', label: 'Nombre', value: l.title || t.name, max: 40, required: true, hint: 'Deja el nombre original para restaurarlo.' }],
      onSubmit(v) { const n = v.title.trim(); l.title = n === t.name ? '' : n; commit(); },
    });
  }
  function setSize(id, n) { get(id).size = n; commit(); }
  const cycleSize = (id) => setSize(id, (get(id).size % 3) + 1);

  function ctrlBar(inst) {
    const b = (text, label, fn, cls) => h('button', { type: 'button', class: 'cbtn ' + (cls || ''), 'aria-label': label, title: label, text, onclick: fn });
    return h('div', { class: 'ctrl' },
      b('←', 'Mover antes', () => move(inst.id, -1, true)), b('→', 'Mover después', () => move(inst.id, 1, true)),
      b('↔', 'Cambiar ancho', () => cycleSize(inst.id)), b('✎', 'Renombrar', () => rename(inst.id)),
      b('🙈', 'Ocultar', () => hide(inst.id)), b('🗑', 'Quitar', () => remove(inst.id), 'danger'));
  }

  function renderBoard() {
    for (const l of live) { try { l.destroy && l.destroy(); } catch { /* */ } }
    live = [];
    const frag = document.createDocumentFragment();
    const visible = CC.state.layout.filter((l) => !l.hidden);
    for (const inst of visible) {
      const T = CC.types[inst.type];
      const card = h('section', { class: `card w${inst.size} t-${inst.type}`, 'data-id': inst.id });
      if (organizing) card.append(ctrlBar(inst));
      const actions = h('div', { class: 'head-actions' }), bodyEl = h('div', { class: 'card-body' });
      if (!T.bare) card.append(h('div', { class: 'card-head' }, h('h2', { text: inst.title || T.name }), actions));
      card.append(bodyEl);
      try {
        const api = T.mount({ body: bodyEl, head: actions, data: CC.state.data[inst.id], save: CC.save, inst, card }) || {};
        live.push(api);
      } catch (e) {
        console.error(e);
        bodyEl.textContent = 'No se pudo mostrar esta sección.';
      }
      frag.append(card);
    }
    if (!visible.length) {
      frag.append(h('div', { class: 'card empty w3' },
        h('h2', { text: 'Tu panel está vacío' }),
        h('p', { class: 'muted', text: 'Agrega las secciones que quieras desde el catálogo.' }),
        h('button', { class: 'btn primary', type: 'button', text: '+ Agregar sección', onclick: () => openSheet('catalog') })));
    }
    board.replaceChildren(frag);
    document.body.classList.toggle('organizing', organizing);
    if (query) applyFilter();
  }

  /* Filtro del buscador en modo "Mi panel" */
  function applyFilter() {
    board.querySelectorAll('.card').forEach((c) => {
      if (c.dataset.keep) { c.hidden = false; return; }
      const hay = (c.textContent + ' ' + [...c.querySelectorAll('textarea,input[type=text]')].map((x) => x.value).join(' ')).toLowerCase();
      c.hidden = !!query && !hay.includes(query);
    });
  }
  CC.filterBoard = (q) => { query = String(q || '').trim().toLowerCase(); applyFilter(); };

  /* ---------- Exportar / importar / restablecer ---------- */
  CC.exportData = () => {
    CC.state.settings.lastExport = new Date().toISOString();
    CC.flush();
    const url = URL.createObjectURL(new Blob([JSON.stringify(CC.state, null, 2)], { type: 'application/json' }));
    const a = h('a', { href: url, download: `centro-comando-${CC.today()}.json` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast('💾 Respaldo exportado');
    refreshSheet();
  };
  CC.importPick = () => $('#importFile').click();
  $('#importFile').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      if (file.size > 20 * 1024 * 1024) throw new Error('grande');
      const next = CC.normalize(JSON.parse(await file.text()));
      if (!next) throw new Error('formato');
      const names = next.layout.map((l) => CC.types[l.type].name);
      if (!confirm(`Se reemplazarán TODOS los datos actuales por los del archivo (${next.layout.length} secciones${names.length ? ': ' + [...new Set(names)].slice(0, 6).join(', ') : ''}).\n\n¿Continuar?`)) return;
      CC.state = next; applyAppearance(); CC.flush(); renderBoard(); refreshSheet();
      toast('✅ Datos importados');
    } catch { toast('❌ Archivo no válido'); }
  });
  CC.resetSettings = () => {
    if (!confirm('¿Restablecer tema, color, densidad y demás ajustes de apariencia? Tus secciones y datos no se tocan.')) return;
    const last = CC.state.settings.lastExport;
    CC.state.settings = { ...CC.defaultSettings(), lastExport: last };
    applyAppearance(); commit(); toast('Apariencia restablecida');
  };
  CC.resetAll = () => {
    if (!confirm('⚠️ Esto BORRA todos tus datos y secciones y vuelve al inicio. ¿Seguro?')) return;
    if (!confirm('Última confirmación: no se puede deshacer (a menos que tengas un respaldo JSON). ¿Borrar todo?')) return;
    CC.state = firstRun(); applyAppearance(); CC.flush(); renderBoard(); refreshSheet();
    toast('Todo restablecido');
  };

  /* ---------- Gestor "Personalizar" ---------- */
  const sheet = $('#sheet'), sheetBody = $('#sheetBody');
  let tab = 'sections';
  const TABS = [['sections', 'Secciones'], ['catalog', 'Catálogo'], ['look', 'Apariencia'], ['data', 'Datos']];

  function openSheet(t) {
    tab = t || tab;
    if (!sheet.open) sheet.showModal();
    refreshSheet(true);
  }
  function refreshSheet(top) {
    if (!sheet.open) return;
    const y = top ? 0 : sheetBody.scrollTop;
    $('#sheetTabs').replaceChildren(...TABS.map(([k, l]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(tab === k), class: tab === k ? 'on' : '', text: l, onclick: () => { tab = k; refreshSheet(true); } })));
    sheetBody.replaceChildren({ sections: panelSections, catalog: panelCatalog, look: panelLook, data: panelData }[tab]());
    sheetBody.scrollTop = y;
  }
  $('#sheetClose').addEventListener('click', () => sheet.close());
  sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });

  function panelSections() {
    const L = CC.state.layout;
    const wrap = h('div', {}, h('p', { class: 'muted small', text: 'Reordena (arrastra ⠿ o usa las flechas), cambia el ancho, oculta o quita secciones. Al ocultar, tus datos se conservan.' }));
    if (!L.length) wrap.append(h('p', { class: 'muted', text: 'No tienes secciones. Ve al Catálogo para agregar.' }));
    const ulEl = h('ul', { class: 'seclist' });
    let dragId = null;
    L.forEach((inst, i) => {
      const T = CC.types[inst.type];
      const ib = (text, label, fn, dis) => h('button', { type: 'button', class: 'cbtn', 'aria-label': label, title: label, text, disabled: dis, onclick: fn });
      const li = h('li', { class: 'secrow' + (inst.hidden ? ' off' : ''), draggable: 'true' },
        h('span', { class: 'grip', 'aria-hidden': 'true', text: '⠿' }),
        h('button', { type: 'button', class: 'secname', onclick: () => rename(inst.id), title: 'Renombrar' }, h('span', { text: T.icon }), ' ', inst.title || T.name),
        h('select', { 'aria-label': 'Ancho', onchange: (e) => setSize(inst.id, +e.target.value) }, SIZES.map(([v, l]) => h('option', { value: v, text: l, selected: inst.size === v }))),
        ib('↑', 'Subir', () => move(inst.id, -1), i === 0), ib('↓', 'Bajar', () => move(inst.id, 1), i === L.length - 1),
        ib(inst.hidden ? '👁‍🗨' : '👁', inst.hidden ? 'Mostrar' : 'Ocultar', () => hide(inst.id)), ib('🗑', 'Quitar', () => remove(inst.id)));
      li.addEventListener('dragstart', (e) => { dragId = inst.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', inst.id); li.classList.add('dragging'); });
      li.addEventListener('dragend', () => li.classList.remove('dragging'));
      li.addEventListener('dragover', (e) => { e.preventDefault(); });
      li.addEventListener('drop', (e) => {
        e.preventDefault();
        if (!dragId || dragId === inst.id) return;
        const from = idx(dragId), to = idx(inst.id);
        const [m] = CC.state.layout.splice(from, 1);
        CC.state.layout.splice(to, 0, m);
        commit();
      });
      ulEl.append(li);
    });
    wrap.append(ulEl, h('button', { class: 'btn primary', type: 'button', text: '+ Agregar sección', onclick: () => { tab = 'catalog'; refreshSheet(true); } }));
    return wrap;
  }

  function panelCatalog() {
    const wrap = h('div', {}, h('p', { class: 'muted small', text: 'Agrega las secciones que quieras. Puedes tener varias del mismo tipo (por ejemplo, dos listas de tareas o dos cuentas regresivas).' }));
    const grid = h('div', { class: 'catalog' });
    for (const type of CC.order.filter((k) => CC.types[k])) {
      const T = CC.types[type], n = CC.state.layout.filter((l) => l.type === type).length;
      grid.append(h('div', { class: 'cat-card' },
        h('div', { class: 'cat-ico', text: T.icon }),
        h('div', { class: 'cat-info' }, h('strong', { text: T.name }), h('span', { class: 'muted small', text: T.desc }), n ? h('span', { class: 'pill', text: `${n} en uso` }) : null),
        h('button', { type: 'button', class: 'btn primary', text: '+ Agregar', onclick: () => {
          const id = CC.addInst(CC.state, type);
          CC.save(); renderBoard(); refreshSheet();
          toast(`✅ “${T.name}” agregada`);
          if (window.matchMedia('(max-width: 700px)').matches) { /* en móvil el sheet cubre todo; se ve al cerrar */ }
          setTimeout(() => board.querySelector(`[data-id="${id}"]`)?.scrollIntoView?.({ block: 'nearest' }), 50);
        } })));
    }
    wrap.append(grid);
    return wrap;
  }

  function seg(opts, cur, pick, label) {
    return h('div', { class: 'seg', role: 'radiogroup', 'aria-label': label }, opts.map(([v, l]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(cur === v), class: cur === v ? 'on' : '', text: l, onclick: () => pick(v) })));
  }
  function panelLook() {
    const st = CC.state.settings;
    const set = (k, v) => { st[k] = v; applyAppearance(); CC.save(); renderBoard(); refreshSheet(); };
    const sec = (title, ...kids) => h('div', { class: 'opt' }, h('h4', { text: title }), kids);
    return h('div', {},
      sec('Tema', h('div', { class: 'themes' }, Object.entries(CC.THEMES).map(([k, t]) =>
        h('button', { type: 'button', class: 'theme' + (st.theme === k ? ' on' : ''), 'aria-pressed': String(st.theme === k), onclick: () => set('theme', k) },
          h('span', { class: 'sw', style: `background:linear-gradient(135deg, ${t.sw[0]}, ${t.sw[1]}), ${t.meta}` }), h('span', { text: t.name }))))),
      sec('Color de acento', h('div', { class: 'swatches' },
        CC.ACCENTS.map((c) => h('button', { type: 'button', class: 'swatch', 'aria-label': c, 'aria-pressed': String(st.accent === c), style: `background:${c}`, onclick: () => set('accent', c) })),
        h('label', { class: 'custom-color', title: 'Color personalizado' }, h('input', { type: 'color', value: st.accent, 'aria-label': 'Color personalizado', onchange: (e) => set('accent', e.target.value) }), h('span', { text: '＋' })))),
      sec('Densidad de espacio', seg([['compact', 'Compacta'], ['comfortable', 'Cómoda'], ['spacious', 'Amplia']], st.density, (v) => set('density', v), 'Densidad')),
      sec('Columnas (en pantallas grandes)', seg([['auto', 'Auto'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']], st.cols, (v) => set('cols', v), 'Columnas'),
        h('p', { class: 'muted small', text: 'En iPad y celular el diseño se adapta solo a menos columnas.' })),
      sec('Estilo de tarjetas', seg([['glass', 'Cristal'], ['solid', 'Sólido']], st.cards, (v) => set('cards', v), 'Estilo')),
      sec('Tu nombre (para el saludo)', h('input', { type: 'text', value: st.name, maxlength: 30, placeholder: 'Opcional', 'aria-label': 'Nombre', oninput: (e) => { st.name = e.target.value.trim(); CC.save(); } })),
      sec('Zona horaria', h('select', { 'aria-label': 'Zona horaria', onchange: (e) => set('tz', e.target.value) }, CC.TZ.map(([v, l]) => h('option', { value: v, text: l, selected: st.tz === v }))),
        h('p', { class: 'muted small', text: 'Define el saludo, la fecha y el cambio de día/mes. Por defecto usa la hora de tu dispositivo.' })),
      sec('Moneda de gastos', h('select', { 'aria-label': 'Moneda', onchange: (e) => set('currency', e.target.value) }, CC.CURRENCIES.map((c) => h('option', { value: c, text: c, selected: st.currency === c })))));
  }

  function panelData() {
    const last = CC.state.settings.lastExport;
    return h('div', { class: 'opt' },
      h('p', { class: 'muted small', text: 'Tus datos viven solo en este navegador. Exporta un archivo JSON e impórtalo en tu otro dispositivo para sincronizar.' }),
      h('div', { class: 'row wrap' }, h('button', { class: 'btn primary grow', type: 'button', text: 'Exportar JSON', onclick: CC.exportData }), h('button', { class: 'btn grow', type: 'button', text: 'Importar JSON', onclick: CC.importPick })),
      h('p', { class: 'muted small', text: last ? `Último respaldo: ${new Date(last).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })}` : 'Aún sin respaldos' }),
      h('hr'),
      h('div', { class: 'row wrap' }, h('button', { class: 'btn grow', type: 'button', text: 'Restablecer apariencia', onclick: CC.resetSettings }), h('button', { class: 'btn danger grow', type: 'button', text: 'Borrar todo', onclick: CC.resetAll })));
  }

  /* ---------- Barra superior ---------- */
  $('#addSec').addEventListener('click', () => openSheet('catalog'));
  $('#custBtn').addEventListener('click', () => openSheet('sections'));
  $('#orgBtn').addEventListener('click', (e) => {
    organizing = !organizing;
    e.currentTarget.setAttribute('aria-pressed', String(organizing));
    e.currentTarget.textContent = organizing ? '✓ Listo' : '↕ Organizar';
    renderBoard();
  });

  /* ---------- Arranque ---------- */
  CC.state = load();
  applyAppearance();
  if (!localStorage.getItem(CC.KEY)) CC.flush();
  renderBoard();

  setInterval(() => { for (const l of live) { if (l.tick) { try { l.tick(); } catch (e) { console.error(e); } } } }, 250);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) for (const l of live) l.tick && l.tick(); });

  // Sincroniza varias pestañas abiertas
  window.addEventListener('storage', (e) => {
    if (e.key !== CC.KEY || !e.newValue) return;
    let st = null;
    try { st = CC.normalize(JSON.parse(e.newValue)); } catch { /* ignorar */ }
    if (!st || board.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    CC.state = st; applyAppearance(); renderBoard(); refreshSheet();
  });

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
