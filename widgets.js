/* =========================================================================
 *  Catálogo de secciones. Cada una: { name, icon, desc, size, defaults, fix, mount }
 *  mount({ body, head, data, save, inst }) pinta la sección y puede devolver { tick, destroy }
 * ========================================================================= */
(() => {
  'use strict';
  const { h, uid, pad, s: S, arr, num, color, isObj, DATE_RE, toast, reg } = CC;

  const ul = (empty) => h('ul', { class: 'list', 'data-empty': empty });
  const check = (done, fn, label = 'Hecho') =>
    h('button', { class: 'check', type: 'button', role: 'checkbox', 'aria-checked': String(done), 'aria-label': label, text: '✓', onclick: fn });
  const del = (fn, label = 'Eliminar') => h('button', { class: 'del', type: 'button', 'aria-label': label, text: '✕', onclick: fn });
  const btn = (text, cls, fn, extra) => h('button', { class: 'btn ' + (cls || ''), type: 'button', text, onclick: fn, ...extra });
  const field = (ph, extra) => h('input', { type: 'text', placeholder: ph, autocomplete: 'off', ...extra });
  const chipEl = (text, c) => h('span', { class: 'chip', style: `--c:${c}`, text });

  /* ───────────────────────── Saludo y reloj ───────────────────────── */
  const QUOTES = [
    'Un paso pequeño hoy vale más que un plan perfecto mañana.', 'La constancia le gana al talento cuando el talento no es constante.',
    'Hazlo simple, hazlo hoy, mejóralo después.', 'No tienes que ver toda la escalera, solo da el primer escalón.',
    'Lo que haces cada día importa más que lo que haces de vez en cuando.', 'Aprender es el único lujo que nadie te puede quitar.',
    'Enfócate en el progreso, no en la perfección.', 'Cada línea de código es una oportunidad de aprender algo nuevo.',
    'Descansar también es parte del trabajo.', 'Tu yo del futuro te agradecerá lo que hagas hoy.',
    'Empieza donde estás, usa lo que tienes, haz lo que puedas.', 'Los grandes proyectos son muchas tareas pequeñas terminadas.',
    'Hoy es un buen día para avanzar un poco más.', 'La disciplina es elegir lo que quieres más sobre lo que quieres ahora.',
  ];
  reg('hero', {
    name: 'Saludo y reloj', icon: '🕒', size: 3, bare: true,
    desc: 'Saludo según la hora real, reloj grande, fecha y frase del día.',
    defaults: () => ({}),
    mount({ body }) {
      const g = h('p', { class: 'greeting' }), dt = h('p', { class: 'date' }), q = h('p', { class: 'quote' });
      const hm = h('span'), sec = h('span', { class: 'sec' });
      body.classList.add('hero');
      body.append(h('div', { class: 'hero-text' }, g, dt, q), h('div', { class: 'clock', role: 'timer', 'aria-label': 'Hora actual' }, hm, sec));
      let lastDay = '';
      const tick = () => {
        const n = CC.now();
        hm.textContent = `${pad(n.h)}:${pad(n.mi)}`;
        sec.textContent = pad(n.s);
        const [emoji, word] = n.h >= 5 && n.h < 12 ? ['☀️', 'Buenos días'] : n.h >= 12 && n.h < 19 ? ['🌤️', 'Buenas tardes'] : ['🌙', 'Buenas noches'];
        const name = CC.state.settings.name;
        const txt = `${emoji} ${word}${name ? ', ' + name : ''}`;
        if (g.textContent !== txt) g.textContent = txt;
        if (n.ymd !== lastDay) {
          lastDay = n.ymd;
          dt.textContent = CC.cap(CC.fmtNow({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
          const doy = Math.floor((Date.UTC(n.y, n.m - 1, n.d) - Date.UTC(n.y, 0, 0)) / 864e5);
          q.textContent = `“${QUOTES[doy % QUOTES.length]}”`;
        }
      };
      tick();
      return { tick };
    },
  });

  /* ───────────────────────── Accesos rápidos ───────────────────────── */
  reg('links', {
    name: 'Accesos rápidos', icon: '🚀', size: 3,
    desc: 'Enlaces con el logo real de cada sitio (o monograma si no carga). Puedes poner tu propia imagen.',
    defaults: () => ({
      items: [['GitHub', 'https://github.com'], ['Claude', 'https://claude.ai'], ['freeCodeCamp', 'https://www.freecodecamp.org'],
        ['Portal Universitario', ''], ['Playdoit', 'https://www.playdoit.mx'], ['YouTube', 'https://www.youtube.com']]
        .map(([name, url]) => ({ id: uid(), name, url, img: '' })),
    }),
    fix(o) {
      o.items = arr(o.items, 150).map((i) => ({ id: S(i.id, 20) || uid(), name: S(i.name, 30), url: CC.cleanUrl(S(i.url, 600)) || '', img: CC.cleanUrl(S(i.img, 800)) || '' })).filter((i) => i.name);
      return o;
    },
    mount({ body, head, data: d, save }) {
      let editing = false;
      const grid = h('div', { class: 'links' });
      const edBtn = btn('✎ Editar', 'ghost', () => { editing = !editing; edBtn.textContent = editing ? '✓ Listo' : '✎ Editar'; edBtn.setAttribute('aria-pressed', String(editing)); render(); }, { 'aria-pressed': 'false' });
      head.append(edBtn);
      body.append(grid);

      function openEdit(item, hint) {
        CC.form({
          title: item ? 'Editar acceso' : 'Nuevo acceso',
          fields: [
            { key: 'name', label: 'Nombre', value: item?.name, max: 30, required: true },
            { key: 'url', label: 'Dirección (URL)', value: item?.url, placeholder: 'https://…', inputmode: 'url', max: 600, hint: hint || 'El logo se obtiene solo del sitio.' },
            { key: 'img', label: 'Imagen propia (opcional)', value: item?.img, placeholder: 'https://…/logo.png', inputmode: 'url', max: 800, hint: 'Pega la URL de una imagen para usarla en lugar del logo automático.' },
          ],
          onSubmit(v) {
            const url = CC.cleanUrl(v.url), img = CC.cleanUrl(v.img);
            if (url === null) return 'La dirección no es válida. Usa algo como https://ejemplo.com';
            if (img === null) return 'La URL de la imagen no es válida.';
            if (item) Object.assign(item, { name: v.name.trim(), url, img });
            else d.items.push({ id: uid(), name: v.name.trim(), url, img });
            save(); render();
          },
          onDelete: item ? () => { d.items = d.items.filter((x) => x !== item); save(); render(); } : null,
        });
      }

      function render() {
        grid.classList.toggle('editing', editing);
        grid.replaceChildren(
          ...d.items.map((l) => {
            const kids = [CC.logo(l), h('span', { class: 'nm', text: l.name })];
            const click = (e) => { if (editing) { e.preventDefault(); openEdit(l); } else if (!l.url) { e.preventDefault(); openEdit(l, 'Este acceso aún no tiene dirección: pega aquí el enlace.'); } };
            return l.url && !editing
              ? h('a', { class: 'tile', href: l.url, target: '_blank', rel: 'noopener noreferrer', title: l.name, onclick: click }, kids)
              : h('button', { class: 'tile', type: 'button', title: l.name, onclick: click }, kids);
          }),
          h('button', { class: 'tile add', type: 'button', 'aria-label': 'Agregar acceso', onclick: () => openEdit(null) },
            h('span', { class: 'logo plus', text: '+' }), h('span', { class: 'nm', text: 'Agregar' })));
      }
      render();
    },
  });

  /* ───────────────────────── Tareas del día ───────────────────────── */
  reg('tasks', {
    name: 'Tareas del día', icon: '✅', size: 1,
    desc: 'Lista con etiquetas editables, barra de progreso y traspaso automático de pendientes.',
    defaults: () => ({
      cats: [['c1', 'Universidad', '#8b5cf6'], ['c2', 'Trabajo', '#f59e0b'], ['c3', 'Proyectos', '#ec4899'], ['c4', 'Casa', '#10b981']].map(([id, name, c]) => ({ id, name, color: c })),
      items: [], filter: 'all',
    }),
    fix(o) {
      o.cats = arr(o.cats, 30).map((c) => ({ id: S(c.id, 20) || uid(), name: S(c.name, 24) || 'Etiqueta', color: color(c.color) }));
      o.items = arr(o.items, 1500).map((t) => ({ id: S(t.id, 20) || uid(), text: S(t.text, 140), cat: S(t.cat, 20), done: !!t.done, date: DATE_RE.test(t.date) ? t.date : CC.today() })).filter((t) => t.text);
      o.filter = S(o.filter, 20) || 'all';
      return o;
    },
    mount({ body, head, data: d, save }) {
      let editCats = false, day = CC.today();
      const roll = () => {            // pendientes de días anteriores pasan a hoy; completadas viejas se limpian
        const t = CC.today(); let ch = false;
        d.items = d.items.filter((x) => { if (x.date >= t) return true; ch = true; if (x.done) return false; x.date = t; return true; });
        if (ch) save();
      };
      roll();
      const bar = h('div', { class: 'progress-bar' }), prog = h('p', { class: 'muted small progress-text' });
      const chips = h('div', { class: 'chips' }), list = ul('Agrega tu primera tarea del día.'), ed = h('div', { class: 'cat-editor' });
      const input = field('Nueva tarea…', { maxlength: 140, 'aria-label': 'Nueva tarea' }), sel = h('select', { 'aria-label': 'Etiqueta' });
      head.append(btn('🏷 Etiquetas', 'ghost', () => { editCats = !editCats; render(); }));
      body.append(h('div', { class: 'progress', 'aria-hidden': 'true' }, bar), prog,
        h('form', { class: 'row wrap', autocomplete: 'off', onsubmit: (e) => {
          e.preventDefault();
          const text = input.value.trim();
          if (!text) return;
          d.items.push({ id: uid(), text, cat: sel.value, done: false, date: CC.today() });
          input.value = ''; save(); render(); input.focus();
        } }, input, sel, h('button', { class: 'btn primary', type: 'submit', 'aria-label': 'Agregar tarea', text: '+' })),
        chips, ed, list);

      const catOf = (id) => d.cats.find((c) => c.id === id);
      function render() {
        const done = d.items.filter((x) => x.done).length, pct = d.items.length ? Math.round((done / d.items.length) * 100) : 0;
        bar.style.width = pct + '%';
        prog.textContent = !d.items.length ? 'Sin tareas todavía' : done === d.items.length ? `🎉 ¡Todo listo! ${pct}%` : `${done} de ${d.items.length} · ${pct}% completado`;
        const prevSel = sel.dataset.init ? sel.value : (d.cats[0]?.id ?? '');
        sel.dataset.init = '1';
        sel.replaceChildren(...d.cats.map((c) => h('option', { value: c.id, text: c.name })), h('option', { value: '', text: 'Sin etiqueta' }));
        sel.value = d.cats.some((c) => c.id === prevSel) || prevSel === '' ? prevSel : (d.cats[0]?.id ?? '');
        if (d.filter !== 'all' && !catOf(d.filter)) d.filter = 'all';
        chips.hidden = d.cats.length < 1;
        chips.replaceChildren(...[{ id: 'all', name: 'Todas' }, ...d.cats].map((c) =>
          h('button', { type: 'button', class: 'fchip' + (d.filter === c.id ? ' on' : ''), style: c.color ? `--c:${c.color}` : undefined, text: c.name, onclick: () => { d.filter = c.id; save(); render(); } })));
        const order = (x) => { const i = d.cats.findIndex((c) => c.id === x.cat); return i < 0 ? 99 : i; };
        list.replaceChildren(...d.items.filter((x) => d.filter === 'all' || x.cat === d.filter).sort((a, b) => a.done - b.done || order(a) - order(b))
          .map((x) => h('li', { class: 'item' + (x.done ? ' done' : '') },
            check(x.done, () => { x.done = !x.done; save(); render(); }, 'Completada'),
            h('span', { class: 'txt', text: x.text }),
            catOf(x.cat) ? chipEl(catOf(x.cat).name, catOf(x.cat).color) : null,
            del(() => { d.items = d.items.filter((y) => y !== x); save(); render(); }, 'Eliminar tarea'))));
        ed.hidden = !editCats;
        if (editCats) {
          ed.replaceChildren(
            h('p', { class: 'muted small', text: 'Edita nombre y color de tus etiquetas (cambia al salir del campo).' }),
            ...d.cats.map((c) => h('div', { class: 'row cat-row' },
              h('input', { type: 'color', value: c.color, 'aria-label': 'Color', oninput: (e) => { c.color = e.target.value; save(); }, onchange: render }),
              h('input', { type: 'text', value: c.name, maxlength: 24, 'aria-label': 'Nombre de etiqueta', onchange: (e) => { c.name = e.target.value.trim() || c.name; save(); render(); } }),
              del(() => { d.cats = d.cats.filter((z) => z !== c); d.items.forEach((t) => { if (t.cat === c.id) t.cat = ''; }); save(); render(); }, 'Eliminar etiqueta'))),
            btn('+ Nueva etiqueta', '', () => { d.cats.push({ id: uid(), name: 'Nueva', color: CC.ACCENTS[d.cats.length % 8] }); save(); render(); }));
        }
      }
      render();
      return { tick() { if (CC.today() !== day) { day = CC.today(); roll(); render(); } } };
    },
  });

  /* ───────────────────────── Notas rápidas ───────────────────────── */
  reg('notes', {
    name: 'Notas rápidas', icon: '📝', size: 1,
    desc: 'Bloc de notas con autoguardado al escribir y botón para copiar con un clic.',
    defaults: () => ({ text: '' }),
    fix(o) { o.text = S(o.text, 200000); return o; },
    mount({ body, head, data: d, save }) {
      const status = h('span', { class: 'muted small', text: 'Autoguardado' });
      const ta = h('textarea', { placeholder: 'Escribe aquí… se guarda solo.', 'aria-label': 'Notas rápidas' });
      ta.value = d.text;
      ta.addEventListener('input', () => {
        d.text = ta.value; save();
        const n = CC.now();
        status.textContent = `Guardado ${pad(n.h)}:${pad(n.mi)}:${pad(n.s)}`;
      });
      head.append(status);
      body.append(ta, h('div', { class: 'row end' },
        btn('Borrar', 'ghost', () => { if (ta.value && confirm('¿Borrar todo el texto de esta nota?')) { ta.value = ''; ta.dispatchEvent(new Event('input')); } }),
        btn('Copiar texto', 'primary', async () => { if (!ta.value) return toast('No hay nada que copiar'); toast((await CC.copy(ta.value)) ? '📋 Texto copiado' : 'No se pudo copiar. Selecciónalo manualmente'); })));
    },
  });

  /* ───────────────────────── Temporizador y cronómetro ───────────────────────── */
  const TIMER_HELP = {
    timer: 'Cuenta regresiva: elige un tiempo y te avisa al terminar. Ideal para bloques de estudio o trabajo concentrado.',
    stopwatch: 'Cronómetro: mide cuánto tardas en algo. Usa “Vuelta” para marcar tiempos parciales.',
    break: 'Descanso: cuenta regresiva corta para pausas entre bloques. Levántate, toma agua y estírate.',
  };
  const PRESETS = { timer: [15, 25, 45, 60], break: [5, 10, 15, 20] };
  const fmtClock = (ms, up) => {
    const t = Math.max(0, up ? Math.floor(ms / 1000) : Math.ceil(ms / 1000));
    const hh = Math.floor(t / 3600), mm = Math.floor((t % 3600) / 60), ss = t % 60;
    return hh ? `${hh}:${pad(mm)}:${pad(ss)}` : `${pad(mm)}:${pad(ss)}`;
  };
  const CIRC = 2 * Math.PI * 54;

  reg('timer', {
    name: 'Temporizador y cronómetro', icon: '⏱️', size: 1,
    desc: 'Cuenta regresiva con atajos (15/25/45 min o libre), cronómetro con vueltas y modo descanso, con aviso sonoro.',
    defaults: () => ({ tab: 'timer', dur: { timer: 25 * 6e4, break: 5 * 6e4 }, left: 25 * 6e4, running: false, endAt: 0, sw: 0, swStart: 0, laps: [], sound: true }),
    fix(o) {
      o.tab = ['timer', 'stopwatch', 'break'].includes(o.tab) ? o.tab : 'timer';
      const dur = isObj(o.dur) ? o.dur : {};
      o.dur = { timer: num(dur.timer, 1000, 36e6, 25 * 6e4), break: num(dur.break, 1000, 36e6, 5 * 6e4) };
      o.left = num(o.left, 0, 36e6, o.dur.timer);
      o.running = !!o.running; o.endAt = num(o.endAt, 0, 9e15, 0);
      o.sw = num(o.sw, 0, 9e9, 0); o.swStart = num(o.swStart, 0, 9e15, 0);
      o.laps = (Array.isArray(o.laps) ? o.laps : []).map((x) => num(x, 0, 9e9, 0)).slice(-50);
      o.sound = o.sound !== false;
      return o;
    },
    mount({ body, head, data: d, save }) {
      const sw = () => d.tab === 'stopwatch';
      const leftNow = () => (d.running ? Math.max(0, d.endAt - Date.now()) : d.left);
      const swNow = () => d.sw + (d.swStart ? Date.now() - d.swStart : 0);
      let refs = {};

      const soundBtn = btn(d.sound ? '🔔' : '🔕', 'ghost icon', () => {
        d.sound = !d.sound; soundBtn.textContent = d.sound ? '🔔' : '🔕'; save();
        soundBtn.setAttribute('aria-label', d.sound ? 'Aviso sonoro activado' : 'Aviso sonoro desactivado');
        if (d.sound) CC.chime('down');
      }, { 'aria-label': d.sound ? 'Aviso sonoro activado' : 'Aviso sonoro desactivado', title: 'Aviso sonoro' });
      head.append(soundBtn);

      function pause() {
        if (sw()) { if (d.swStart) { d.sw += Date.now() - d.swStart; d.swStart = 0; } }
        else if (d.running) { d.left = Math.max(0, d.endAt - Date.now()); d.running = false; }
      }
      function setTab(t) { pause(); d.tab = t; if (t !== 'stopwatch') { d.left = d.dur[t]; } save(); build(); }
      function setDur(ms) { pause(); d.dur[d.tab] = ms; d.left = ms; save(); build(); }
      function start() {
        CC.audio();                                       // desbloquea el audio con un gesto del usuario (iOS)
        if (sw()) { if (!d.swStart) d.swStart = Date.now(); }
        else { if (d.left <= 0) d.left = d.dur[d.tab]; d.running = true; d.endAt = Date.now() + d.left; }
        save(); build();
      }
      function reset() {
        if (sw()) { d.sw = 0; d.swStart = 0; d.laps = []; } else { d.running = false; d.left = d.dur[d.tab]; }
        save(); build();
      }
      function finish(silent) {
        d.running = false; d.left = 0; save();
        if (!silent) {
          if (d.sound) CC.chime(d.tab === 'break' ? 'down' : 'up');
          if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
          toast(d.tab === 'break' ? '☕ Descanso terminado. ¡A enfocarse!' : '✅ ¡Tiempo cumplido! Toma un descanso');
        }
        build();
      }

      function build() {
        const running = sw() ? !!d.swStart : d.running;
        const tabs = h('div', { class: 'seg', role: 'tablist' }, [['timer', 'Temporizador'], ['stopwatch', 'Cronómetro'], ['break', 'Descanso']].map(([k, l]) =>
          h('button', { type: 'button', role: 'tab', 'aria-selected': String(d.tab === k), class: d.tab === k ? 'on' : '', text: l, onclick: () => setTab(k) })));
        const time = h('div', { class: 'pm-time' });
        const sub = h('div', { class: 'muted small' });
        refs = { time, sub, running };
        let display;
        if (sw()) {
          display = h('div', { class: 'swface' }, time, sub);
        } else {
          const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          svg.setAttribute('viewBox', '0 0 120 120'); svg.setAttribute('aria-hidden', 'true');
          const bg = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          for (const [k, v] of [['class', 'ring-bg'], ['cx', 60], ['cy', 60], ['r', 54]]) bg.setAttribute(k, v);
          const fgs = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          for (const [k, v] of [['class', 'ring-fg'], ['cx', 60], ['cy', 60], ['r', 54]]) fgs.setAttribute(k, v);
          svg.append(bg, fgs); refs.fg = fgs;
          display = h('div', { class: 'ring' + (d.tab === 'break' ? ' brk' : '') }, svg, h('div', { class: 'ring-center' }, time, sub));
        }
        const presets = sw() ? null : h('div', { class: 'chips center' },
          PRESETS[d.tab].map((m) => h('button', { type: 'button', class: 'fchip' + (d.dur[d.tab] === m * 6e4 ? ' on' : ''), text: m + ' min', onclick: () => setDur(m * 6e4) })),
          h('form', { class: 'free', onsubmit: (e) => { e.preventDefault(); const v = parseFloat(e.target.m.value); if (v > 0 && v <= 600) setDur(Math.round(v * 6e4)); else toast('Escribe entre 1 y 600 minutos'); } },
            h('input', { name: 'm', type: 'text', inputmode: 'decimal', placeholder: 'Libre (min)', 'aria-label': 'Minutos libres', maxlength: 5 }),
            h('button', { class: 'btn', type: 'submit', text: 'Fijar' })));
        const startLabel = running ? 'Pausar' : sw() ? (d.sw > 0 ? 'Continuar' : 'Iniciar') : d.left <= 0 ? 'Otra vez' : d.left < d.dur[d.tab] ? 'Continuar' : 'Iniciar';
        const controls = h('div', { class: 'row center' },
          h('button', { class: 'btn primary wide', type: 'button', text: startLabel, onclick: () => { if (running) { pause(); save(); build(); } else start(); } }),
          sw() ? h('button', { class: 'btn', type: 'button', text: 'Vuelta', disabled: !running, onclick: () => { d.laps.push(swNow()); save(); build(); } }) : null,
          h('button', { class: 'btn', type: 'button', text: 'Reiniciar', onclick: reset }));
        const laps = sw() && d.laps.length ? h('ol', { class: 'laps' }, d.laps.map((t, i) =>
          h('li', {}, h('span', { text: `Vuelta ${i + 1}` }), h('span', { class: 'amt', text: fmtClock(t, true) }), h('span', { class: 'muted', text: i ? '+' + fmtClock(t - d.laps[i - 1], true) : '' }))).reverse()) : null;
        body.replaceChildren(...[tabs, h('p', { class: 'muted small help', text: TIMER_HELP[d.tab] }), display, presets, controls, laps].filter(Boolean));
        update(true);
      }

      function update(silent) {
        if (!refs.time) return;
        if (sw()) {
          refs.time.textContent = fmtClock(swNow(), true);
          refs.sub.textContent = d.swStart ? 'Corriendo…' : d.sw ? 'En pausa' : 'Listo para iniciar';
          return;
        }
        const left = leftNow(), total = d.dur[d.tab];
        if (d.running && left <= 0) return finish(silent === true);
        refs.time.textContent = left <= 0 && !d.running ? '¡Listo!' : fmtClock(left);
        refs.sub.textContent = d.running ? (d.tab === 'break' ? 'Descansando… ☕' : 'Enfocado… 🎧') : left <= 0 ? 'Tiempo cumplido' : left < total ? 'En pausa' : d.tab === 'break' ? 'Hora de descansar' : 'Listo para iniciar';
        refs.fg.style.strokeDashoffset = String(CIRC * (1 - Math.min(1, left / total)));
      }
      build();
      return { tick: () => update(false) };
    },
  });

  /* ───────────────────────── Gastos rápidos ───────────────────────── */
  const sumCents = (a) => a.reduce((t, x) => t + Math.round(x.amount * 100), 0) / 100;
  reg('expenses', {
    name: 'Gastos rápidos', icon: '💸', size: 1,
    desc: 'Anota gastos con concepto y mira el total de hoy, la semana y el mes (moneda configurable en Personalizar).',
    defaults: () => ({ items: [] }),
    fix(o) {
      o.items = arr(o.items, 20000).filter((x) => Number.isFinite(+x.amount) && +x.amount > 0 && DATE_RE.test(x.date))
        .map((x) => ({ id: S(x.id, 20) || uid(), amount: Math.round(+x.amount * 100) / 100, concept: S(x.concept, 60), date: x.date }));
      return o;
    },
    mount({ body, head, data: d, save }) {
      const cur = h('span', { class: 'pill', text: CC.state.settings.currency });
      head.append(cur);
      const box = (label) => { const v = h('strong'); return [h('div', {}, h('span', { class: 'muted small', text: label }), v), v]; };
      const [b1, vDay] = box('Hoy'), [b2, vWeek] = box('Semana'), [b3, vMonth] = box('Mes');
      const amount = field('$ Monto', { inputmode: 'decimal', class: 'amount', 'aria-label': 'Monto', maxlength: 12 }), concept = field('Concepto', { maxlength: 60, 'aria-label': 'Concepto' });
      const list = ul('Sin gastos esta semana.'); list.classList.add('scroll');
      body.append(h('div', { class: 'totals' }, b1, b2, b3),
        h('form', { class: 'row', autocomplete: 'off', onsubmit: (e) => {
          e.preventDefault();
          const v = Math.round(parseFloat(amount.value.replace(/[$\s]/g, '').replace(/,/g, '.')) * 100) / 100;
          if (!Number.isFinite(v) || v <= 0 || v > 9999999) { toast('Escribe un monto válido, ej. 85.50'); amount.focus(); return; }
          d.items.push({ id: uid(), amount: v, concept: concept.value.trim(), date: CC.today() });
          amount.value = ''; concept.value = ''; save(); render(); amount.focus();
        } }, amount, concept, h('button', { class: 'btn primary', type: 'submit', 'aria-label': 'Agregar gasto', text: '+' })), list);
      let day = CC.today();
      function render() {
        const t = CC.today(), ws = CC.weekStart(), mk = CC.monthKey();
        const week = d.items.filter((x) => x.date >= ws && x.date <= t);
        vDay.textContent = CC.money(sumCents(week.filter((x) => x.date === t)));
        vWeek.textContent = CC.money(sumCents(week));
        vMonth.textContent = CC.money(sumCents(d.items.filter((x) => x.date.startsWith(mk))));
        cur.textContent = CC.state.settings.currency;
        list.replaceChildren(...week.slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)).map((x) =>
          h('li', { class: 'item' },
            h('span', { class: 'txt' }, x.concept || 'Gasto', h('div', { class: 'day', text: x.date === t ? 'Hoy' : CC.fmtYmd(x.date, { weekday: 'short', day: 'numeric' }) })),
            h('span', { class: 'amt', text: CC.money(x.amount) }),
            del(() => { d.items = d.items.filter((y) => y !== x); save(); render(); }, 'Eliminar gasto'))));
      }
      render();
      return { tick() { if (CC.today() !== day) { day = CC.today(); render(); } } };
    },
  });

  /* ───────────────────────── Checklist mensual ───────────────────────── */
  reg('monthly', {
    name: 'Checklist mensual', icon: '📅', size: 1,
    desc: 'Pagos y recordatorios recurrentes. Detecta el cambio de mes y se reinicia con un clic.',
    defaults: () => ({ month: CC.monthKey(), items: ['Internet', 'Luz', 'Plan Celular', 'Croquetas / Antipulgas'].map((name) => ({ id: uid(), name, done: false })) }),
    fix(o) {
      o.month = /^\d{4}-\d{2}$/.test(o.month) ? o.month : CC.monthKey();
      o.items = arr(o.items, 200).map((i) => ({ id: S(i.id, 20) || uid(), name: S(i.name, 60), done: !!i.done })).filter((i) => i.name);
      return o;
    },
    mount({ body, head, data: d, save }) {
      const label = h('p', { class: 'muted small progress-text' }), list = ul('Agrega tus pagos o pendientes del mes.');
      const reset = btn('Reiniciar mes', 'ghost', () => { d.items.forEach((i) => { i.done = false; }); d.month = CC.monthKey(); save(); render(); toast('🔄 Mes reiniciado'); });
      const input = field('Agregar recordatorio…', { maxlength: 60, 'aria-label': 'Nuevo recordatorio' });
      head.append(reset);
      body.append(label, list, h('form', { class: 'row', autocomplete: 'off', onsubmit: (e) => {
        e.preventDefault();
        const name = input.value.trim();
        if (!name) return;
        d.items.push({ id: uid(), name, done: false }); input.value = ''; save(); render();
      } }, input, h('button', { class: 'btn primary', type: 'submit', 'aria-label': 'Agregar', text: '+' })));
      function render() {
        const stale = d.month !== CC.monthKey(), done = d.items.filter((i) => i.done).length;
        label.textContent = stale ? `📅 ¡Cambió el mes! Esta lista es de ${CC.monthLabel(d.month)}. Toca “Reiniciar mes”.` : `${CC.monthLabel(d.month)} · ${done} de ${d.items.length} listos`;
        reset.classList.toggle('primary', stale); reset.classList.toggle('ghost', !stale);
        list.replaceChildren(...d.items.map((i) => h('li', { class: 'item' + (i.done ? ' done' : '') },
          check(i.done, () => { i.done = !i.done; save(); render(); }),
          h('span', { class: 'txt', text: i.name }),
          del(() => { d.items = d.items.filter((z) => z !== i); save(); render(); }, 'Eliminar'))));
      }
      render();
      let key = CC.monthKey();
      return { tick() { if (CC.monthKey() !== key) { key = CC.monthKey(); render(); } } };
    },
  });

  /* ───────────────────────── Cuenta regresiva / Fechas clave ───────────────────────── */
  const EV_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
  reg('countdown', {
    name: 'Cuenta regresiva', icon: '🎯', size: 1,
    desc: 'Fechas clave: entregas, exámenes, partidos o viajes con los días y horas que faltan.',
    defaults: () => ({ items: [] }),
    fix(o) {
      o.items = arr(o.items, 200).filter((e) => EV_RE.test(e.when)).map((e) => ({ id: S(e.id, 20) || uid(), name: S(e.name, 50) || 'Evento', icon: S(e.icon, 8) || '🎯', when: e.when }));
      return o;
    },
    mount({ body, head, data: d, save }) {
      const list = ul('Agrega un evento: examen, entrega, viaje, partido…');
      head.append(btn('+ Evento', 'ghost', () => openEdit(null)));
      body.append(list);
      function openEdit(ev) {
        const n = CC.now();
        CC.form({
          title: ev ? 'Editar evento' : 'Nuevo evento',
          fields: [
            { key: 'name', label: 'Nombre', value: ev?.name, max: 50, required: true, placeholder: 'Examen de cálculo' },
            { key: 'icon', label: 'Emoji (opcional)', value: ev?.icon, max: 8, placeholder: '🎯' },
            { key: 'when', label: 'Fecha y hora', type: 'datetime-local', value: ev?.when || `${n.ymd}T09:00`, required: true },
          ],
          onSubmit(v) {
            if (!EV_RE.test(v.when)) return 'Elige una fecha y hora válidas.';
            const icon = [...v.icon.trim()].slice(0, 2).join('') || '🎯';
            if (ev) Object.assign(ev, { name: v.name.trim(), icon, when: v.when });
            else d.items.push({ id: uid(), name: v.name.trim(), icon, when: v.when });
            save(); render();
          },
          onDelete: ev ? () => { d.items = d.items.filter((x) => x !== ev); save(); render(); } : null,
        });
      }
      const parts = (ms) => { const a = Math.abs(ms); return { d: Math.floor(a / 864e5), h: Math.floor((a % 864e5) / 36e5), m: Math.floor((a % 36e5) / 6e4) }; };
      function render() {
        const now = CC.now().ms;
        const rows = d.items.map((e) => ({ e, diff: Date.parse(e.when + ':00Z') - now }));
        rows.sort((a, b) => (a.diff >= 0 && b.diff < 0 ? -1 : a.diff < 0 && b.diff >= 0 ? 1 : a.diff >= 0 ? a.diff - b.diff : b.diff - a.diff));
        list.replaceChildren(...rows.map(({ e, diff }) => {
          const p = parts(diff);
          let big, small;
          if (diff >= 0) {
            if (diff < 6e4) { big = '¡Ahora!'; small = ''; }
            else if (p.d > 0) { big = `${p.d} ${p.d === 1 ? 'día' : 'días'}`; small = `${p.h} h ${p.m} min`; }
            else if (p.h > 0) { big = `${p.h} h`; small = `${p.m} min`; }
            else { big = `${p.m} min`; small = ''; }
          } else { big = 'Ya pasó'; small = p.d > 0 ? `hace ${p.d} ${p.d === 1 ? 'día' : 'días'}` : p.h > 0 ? `hace ${p.h} h` : `hace ${p.m} min`; }
          return h('li', { class: 'item cd' + (diff < 0 ? ' past' : '') },
            h('span', { class: 'cd-ico', text: e.icon }),
            h('button', { class: 'cd-main', type: 'button', onclick: () => openEdit(e), 'aria-label': 'Editar ' + e.name },
              h('span', { class: 'txt', text: e.name }),
              h('span', { class: 'day', text: `${CC.fmtYmd(e.when.slice(0, 10), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} · ${e.when.slice(11)}` })),
            h('span', { class: 'cd-time' }, h('strong', { text: big }), h('small', { class: 'muted', text: small })));
        }));
      }
      render();
      let last = -1;
      return { tick() { const m = Math.floor(CC.now().ms / 6e4); if (m !== last) { last = m; render(); } } };
    },
  });

  /* ───────────────────────── Lista de compras ───────────────────────── */
  reg('shopping', {
    name: 'Lista de compras', icon: '🛒', size: 1,
    desc: 'Checklist rápida para el súper o pendientes del hogar.',
    defaults: () => ({ items: [] }),
    fix(o) { o.items = arr(o.items, 500).map((i) => ({ id: S(i.id, 20) || uid(), text: S(i.text, 80), done: !!i.done })).filter((i) => i.text); return o; },
    mount({ body, head, data: d, save }) {
      const list = ul('Tu lista está vacía.'), cnt = h('span', { class: 'pill' });
      const input = field('Agregar producto…', { maxlength: 80, 'aria-label': 'Nuevo producto' });
      head.append(cnt, btn('Quitar comprados', 'ghost', () => { d.items = d.items.filter((i) => !i.done); save(); render(); }));
      body.append(h('form', { class: 'row', autocomplete: 'off', onsubmit: (e) => {
        e.preventDefault();
        const t = input.value.trim();
        if (!t) return;
        d.items.unshift({ id: uid(), text: t, done: false }); input.value = ''; save(); render(); input.focus();
      } }, input, h('button', { class: 'btn primary', type: 'submit', 'aria-label': 'Agregar', text: '+' })), list);
      function render() {
        cnt.textContent = `${d.items.filter((i) => i.done).length}/${d.items.length}`;
        list.replaceChildren(...d.items.slice().sort((a, b) => a.done - b.done).map((i) => h('li', { class: 'item' + (i.done ? ' done' : '') },
          check(i.done, () => { i.done = !i.done; save(); render(); }, 'Comprado'), h('span', { class: 'txt', text: i.text }),
          del(() => { d.items = d.items.filter((z) => z !== i); save(); render(); }))));
      }
      render();
    },
  });

  /* ───────────────────────── Hábitos diarios ───────────────────────── */
  reg('habits', {
    name: 'Hábitos diarios', icon: '🔥', size: 1,
    desc: 'Casillas de los últimos 7 días y racha de constancia para cada hábito.',
    defaults: () => ({ items: ['Tomar agua 💧', 'Estudiar 30 min', 'Ejercicio'].map((name) => ({ id: uid(), name, log: {} })) }),
    fix(o) {
      o.items = arr(o.items, 60).map((i) => ({
        id: S(i.id, 20) || uid(), name: S(i.name, 40),
        log: Object.fromEntries(Object.keys(isObj(i.log) ? i.log : {}).filter((k) => DATE_RE.test(k)).slice(-800).map((k) => [k, 1])),
      })).filter((i) => i.name);
      return o;
    },
    mount({ body, data: d, save }) {
      const list = ul('Agrega tu primer hábito.'), input = field('Nuevo hábito…', { maxlength: 40, 'aria-label': 'Nuevo hábito' });
      body.append(list, h('form', { class: 'row', autocomplete: 'off', onsubmit: (e) => {
        e.preventDefault();
        const t = input.value.trim();
        if (!t) return;
        d.items.push({ id: uid(), name: t, log: {} }); input.value = ''; save(); render();
      } }, input, h('button', { class: 'btn primary', type: 'submit', 'aria-label': 'Agregar hábito', text: '+' })));
      const streak = (log) => { let t = CC.today(), n = 0; if (!log[t]) t = CC.addDays(t, -1); while (log[t]) { n++; t = CC.addDays(t, -1); } return n; };
      function render() {
        const t = CC.today(), days = Array.from({ length: 7 }, (_, i) => CC.addDays(t, i - 6));
        list.replaceChildren(...d.items.map((hb) => {
          const s = streak(hb.log);
          return h('li', { class: 'item habit' },
            h('div', { class: 'habit-top' }, h('span', { class: 'txt', text: hb.name }),
              h('span', { class: 'streak' + (s ? ' on' : ''), text: s ? `🔥 ${s}` : '—', title: 'Racha de días seguidos' }),
              del(() => { if (confirm(`¿Eliminar "${hb.name}"?`)) { d.items = d.items.filter((z) => z !== hb); save(); render(); } }, 'Eliminar hábito')),
            h('div', { class: 'dots' }, days.map((day) => h('button', {
              type: 'button', class: 'dot' + (hb.log[day] ? ' on' : '') + (day === t ? ' today' : ''), 'aria-pressed': String(!!hb.log[day]),
              'aria-label': CC.fmtYmd(day, { weekday: 'long', day: 'numeric', month: 'long' }),
              onclick: () => { if (hb.log[day]) delete hb.log[day]; else hb.log[day] = 1; save(); render(); },
            }, h('small', { text: CC.fmtYmd(day, { weekday: 'narrow' }).toUpperCase() })))));
        }));
      }
      render();
      let day = CC.today();
      return { tick() { if (CC.today() !== day) { day = CC.today(); render(); } } };
    },
  });

  /* ───────────────────────── Marcadores por categoría ───────────────────────── */
  reg('bookmarks', {
    name: 'Enlaces guardados', icon: '🔖', size: 1,
    desc: 'Guarda artículos, videos, herramientas o recursos útiles y organízalos por categoría.',
    defaults: () => ({ items: [], filter: 'all' }),
    fix(o) {
      o.items = arr(o.items, 1000).map((b) => ({ id: S(b.id, 20) || uid(), title: S(b.title, 80), url: CC.cleanUrl(S(b.url, 800)) || '', cat: S(b.cat, 24) || 'General' })).filter((b) => b.title && b.url);
      o.filter = S(o.filter, 24) || 'all';
      return o;
    },
    mount({ body, head, data: d, save }) {
      const chips = h('div', { class: 'chips' }), list = ul('Aún no guardas enlaces.'), dl = h('datalist', { id: 'dl-' + uid() });
      head.append(btn('+ Enlace', 'ghost', () => openEdit(null)));
      body.append(chips, list, dl);
      function openEdit(b) {
        CC.form({
          title: b ? 'Editar enlace' : 'Guardar enlace',
          fields: [
            { key: 'title', label: 'Título', value: b?.title, max: 80, required: true },
            { key: 'url', label: 'Dirección (URL)', value: b?.url, inputmode: 'url', max: 800, required: true, placeholder: 'https://…' },
            { key: 'cat', label: 'Categoría', value: b?.cat || (d.filter !== 'all' ? d.filter : 'General'), max: 24, hint: 'Escribe una nueva o reutiliza una existente: ' + ([...new Set(d.items.map((i) => i.cat))].slice(0, 6).join(', ') || 'General') },
          ],
          onSubmit(v) {
            const url = CC.cleanUrl(v.url);
            if (!url) return 'La dirección no es válida.';
            const o = { title: v.title.trim(), url, cat: v.cat.trim() || 'General' };
            if (b) Object.assign(b, o); else d.items.unshift({ id: uid(), ...o });
            save(); render();
          },
          onDelete: b ? () => { d.items = d.items.filter((x) => x !== b); save(); render(); } : null,
        });
      }
      function render() {
        const cats = [...new Set(d.items.map((i) => i.cat))];
        if (d.filter !== 'all' && !cats.includes(d.filter)) d.filter = 'all';
        chips.hidden = cats.length < 2;
        chips.replaceChildren(...['all', ...cats].map((c) => h('button', { type: 'button', class: 'fchip' + (d.filter === c ? ' on' : ''), text: c === 'all' ? 'Todos' : c, onclick: () => { d.filter = c; save(); render(); } })));
        list.replaceChildren(...d.items.filter((i) => d.filter === 'all' || i.cat === d.filter).map((b) => h('li', { class: 'item bm' },
          h('a', { class: 'bm-link', href: b.url, target: '_blank', rel: 'noopener noreferrer' }, CC.logo({ name: b.title, url: b.url }),
            h('span', { class: 'txt' }, b.title, h('div', { class: 'day', text: CC.host(b.url).replace(/^www\./, '') }))),
          h('button', { class: 'del', type: 'button', 'aria-label': 'Editar', text: '✎', onclick: () => openEdit(b) }))));
      }
      render();
    },
  });

  /* ───────────────────────── Bloc de ideas ───────────────────────── */
  reg('ideas', {
    name: 'Bloc de ideas', icon: '💡', size: 1,
    desc: 'Lluvia de ideas: anota ideas sueltas, proyectos o inspiración sin mezclar con lo urgente.',
    defaults: () => ({ items: [] }),
    fix(o) { o.items = arr(o.items, 1000).map((i) => ({ id: S(i.id, 20) || uid(), text: S(i.text, 1000), star: !!i.star })).filter((i) => i.text); return o; },
    mount({ body, data: d, save }) {
      const ta = h('textarea', { class: 'short', placeholder: 'Una idea… (Ctrl/Cmd + Enter para guardar)', 'aria-label': 'Nueva idea', maxlength: 1000 }), list = ul('Aún no hay ideas. ¡Suelta la primera!');
      const add = () => { const t = ta.value.trim(); if (!t) return; d.items.unshift({ id: uid(), text: t, star: false }); ta.value = ''; save(); render(); ta.focus(); };
      ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); add(); } });
      body.append(ta, h('div', { class: 'row end' }, btn('Guardar idea', 'primary', add)), list);
      function render() {
        list.replaceChildren(...d.items.slice().sort((a, b) => b.star - a.star).map((i) => h('li', { class: 'item idea' },
          h('span', { class: 'txt', text: i.text }),
          h('button', { class: 'del' + (i.star ? ' starred' : ''), type: 'button', 'aria-label': 'Destacar', 'aria-pressed': String(i.star), text: i.star ? '★' : '☆', onclick: () => { i.star = !i.star; save(); render(); } }),
          h('button', { class: 'del', type: 'button', 'aria-label': 'Copiar', text: '⧉', onclick: async () => toast((await CC.copy(i.text)) ? '📋 Copiada' : 'No se pudo copiar') }),
          del(() => { d.items = d.items.filter((z) => z !== i); save(); render(); }))));
      }
      render();
    },
  });

  /* ───────────────────────── Enfoque del día ───────────────────────── */
  reg('focus', {
    name: 'Meta del día', icon: '🎯', size: 1,
    desc: 'Fija tu objetivo principal de hoy y una nota o frase motivacional propia.',
    defaults: () => ({ goal: '', note: '', doneDate: '' }),
    fix(o) { o.goal = S(o.goal, 160); o.note = S(o.note, 400); o.doneDate = DATE_RE.test(o.doneDate) ? o.doneDate : ''; return o; },
    mount({ body, data: d, save }) {
      const goal = h('input', { type: 'text', class: 'goal', placeholder: '¿Cuál es lo más importante hoy?', maxlength: 160, 'aria-label': 'Meta principal del día' });
      const note = h('textarea', { class: 'short', placeholder: 'Nota, frase o recordatorio personal…', maxlength: 400, 'aria-label': 'Nota' });
      const done = h('button', { class: 'btn', type: 'button' });
      goal.value = d.goal; note.value = d.note;
      goal.addEventListener('input', () => { d.goal = goal.value; save(); });
      note.addEventListener('input', () => { d.note = note.value; save(); });
      const paint = () => { const ok = d.doneDate === CC.today(); done.textContent = ok ? '✓ ¡Meta cumplida!' : 'Marcar como cumplida'; done.classList.toggle('primary', ok); goal.classList.toggle('is-done', ok); };
      done.addEventListener('click', () => { d.doneDate = d.doneDate === CC.today() ? '' : CC.today(); save(); paint(); if (d.doneDate) toast('🎉 ¡Bien hecho!'); });
      paint();
      body.append(h('label', { class: 'lbl', text: 'Mi meta de hoy' }), goal, done, h('label', { class: 'lbl', text: 'Nota' }), note);
      let day = CC.today();
      return { tick() { if (CC.today() !== day) { day = CC.today(); paint(); } } };
    },
  });

  /* ───────────────────────── Buscador ───────────────────────── */
  const ENGINES = {
    google: ['Google', 'https://www.google.com/search?q='], ddg: ['DuckDuckGo', 'https://duckduckgo.com/?q='], bing: ['Bing', 'https://www.bing.com/search?q='],
    youtube: ['YouTube', 'https://www.youtube.com/results?search_query='], github: ['GitHub', 'https://github.com/search?q='], wiki: ['Wikipedia', 'https://es.wikipedia.org/w/index.php?search='],
  };
  reg('search', {
    name: 'Buscador', icon: '🔍', size: 3,
    desc: 'Busca en Google (u otro motor) o filtra lo que tienes en tu panel.',
    defaults: () => ({ engine: 'google', mode: 'web' }),
    fix(o) { o.engine = ENGINES[o.engine] ? o.engine : 'google'; o.mode = o.mode === 'panel' ? 'panel' : 'web'; return o; },
    mount({ body, data: d, save, card }) {
      card.dataset.keep = '1';
      const input = h('input', { type: 'search', class: 'bigsearch', autocomplete: 'off', autocapitalize: 'off', enterkeyhint: 'search', 'aria-label': 'Buscar' });
      const sel = h('select', { 'aria-label': 'Motor de búsqueda' }, Object.entries(ENGINES).map(([k, [n]]) => h('option', { value: k, text: n })));
      sel.value = d.engine;
      const seg = h('div', { class: 'seg small-seg', role: 'tablist' }, [['web', 'Web'], ['panel', 'Mi panel']].map(([k, l]) => h('button', { type: 'button', role: 'tab', 'data-m': k, text: l, onclick: () => { d.mode = k; save(); paint(); } })));
      const paint = () => {
        seg.querySelectorAll('button').forEach((b) => { b.classList.toggle('on', b.dataset.m === d.mode); b.setAttribute('aria-selected', String(b.dataset.m === d.mode)); });
        input.placeholder = d.mode === 'web' ? `Buscar en ${ENGINES[d.engine][0]}…` : 'Filtrar secciones de mi panel…';
        sel.hidden = d.mode !== 'web';
        CC.filterBoard(d.mode === 'panel' ? input.value : '');
      };
      sel.addEventListener('change', () => { d.engine = sel.value; save(); paint(); });
      input.addEventListener('input', () => { if (d.mode === 'panel') CC.filterBoard(input.value); });
      body.append(h('form', { class: 'row wrap', role: 'search', onsubmit: (e) => {
        e.preventDefault();
        const q = input.value.trim();
        if (d.mode === 'web' && q) window.open(ENGINES[d.engine][1] + encodeURIComponent(q), '_blank', 'noopener');
      } }, input, sel, seg));
      paint();
      return { destroy() { CC.filterBoard(''); } };
    },
  });

  /* ───────────────────────── Respaldo y datos ───────────────────────── */
  reg('backup', {
    name: 'Respaldo y datos', icon: '💾', size: 1,
    desc: 'Exporta o importa todo en JSON para sincronizar dispositivos, o restablece con confirmación.',
    defaults: () => ({}),
    mount({ body }) {
      const last = h('p', { class: 'muted small' });
      const paint = () => { const t = CC.state.settings.lastExport; last.textContent = t ? `Último respaldo: ${new Date(t).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })}` : 'Aún sin respaldos'; };
      body.append(h('p', { class: 'muted small', text: 'Tus datos viven solo en este navegador. Exporta un archivo JSON e impórtalo en tu otro dispositivo para sincronizar.' }),
        h('div', { class: 'row wrap' }, btn('Exportar JSON', 'primary grow', () => { CC.exportData(); paint(); }), btn('Importar JSON', 'grow', () => CC.importPick())), last,
        h('div', { class: 'row wrap' }, btn('Restablecer apariencia', 'ghost grow', () => CC.resetSettings()), btn('Borrar todo', 'danger grow', () => CC.resetAll())));
      paint();
    },
  });

  CC.order = ['hero', 'links', 'tasks', 'notes', 'timer', 'expenses', 'monthly', 'countdown', 'shopping', 'habits', 'bookmarks', 'ideas', 'focus', 'search', 'backup'];
})();
