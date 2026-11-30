/* =========================================================================
 *  Temas y plantillas. Una "paleta" define el aspecto; el CSS deriva el resto
 *  (tarjetas, bordes, sombras, tintes) a partir de estas variables.
 *  paleta = { mode:'dark'|'light', base, g:[brillo1, brillo2, brillo3], surface, text, border? }
 * ========================================================================= */
(() => {
  'use strict';
  const CC = window.CC;
  const P = (mode, base, g, surface, text, border = '') => ({ mode, base, g, surface, text, border });
  const T = (id, name, desc, pal, accent, extra = {}) => ({
    id, name, desc, pal, accent, cards: 'glass', density: 'comfortable', radius: 'soft', font: 'system', layout: [], group: 'base', ...extra,
  });

  /** Plantillas completas (estilo + distribución sugerida) y temas base (solo estilo). */
  CC.TEMPLATES = [
    T('rose', 'Rosa Cuarzo', 'Femenino y delicado: rosa suave, rubí y magenta cálido con bordes finos.',
      P('light', '#fff0f4', ['#f9a8c9', '#fcd1c8', '#e6b8ff'], '#fff7f9', '#4a2233', '#e8a0bb'), '#e0457b',
      { group: 'full', radius: 'round', font: 'rounded', layout: ['hero', 'focus', 'habits', 'tasks', 'links', 'notes', 'shopping', 'monthly'] }),
    T('ruby', 'Rubí Noche', 'Oscuro con rosa rubí y magenta; elegante y cálido.',
      P('dark', '#17070f', ['#be185d', '#f472b6', '#7e22ce'], '#2a1020', '#ffeef4', '#f472b6'), '#ff4f93',
      { group: 'full', font: 'rounded', layout: ['hero', 'links', 'tasks', 'habits', 'notes', 'ideas', 'countdown'] }),
    T('lavender', 'Lila & Lavanda', 'Violetas suaves con acento ciruela, calmado y ordenado.',
      P('light', '#f4f0fe', ['#c4b5fd', '#e9d5ff', '#fbcfe8'], '#fbf9ff', '#2f2350', '#b9a5ee'), '#7b4fd0',
      { group: 'full', radius: 'round', layout: ['hero', 'focus', 'tasks', 'notes', 'ideas', 'habits', 'links'] }),
    T('sage', 'Menta & Salvia', 'Verdes frescos y relajantes, ideal para constancia y hogar.',
      P('light', '#eff6f1', ['#a7d7bf', '#d5e8c8', '#b6e3dc'], '#fbfefc', '#1f3a2e', '#93c4aa'), '#3f9b73',
      { group: 'full', layout: ['hero', 'habits', 'tasks', 'shopping', 'monthly', 'notes', 'links'] }),
    T('coral', 'Coral & Durazno', 'Tonos cálidos y amigables en coral y durazno.',
      P('light', '#fff2e9', ['#ffb199', '#ffd7a8', '#ffc0c8'], '#fffaf6', '#4a2a1c', '#f0b49c'), '#f2603f',
      { group: 'full', radius: 'round', font: 'rounded', layout: ['hero', 'links', 'tasks', 'countdown', 'shopping', 'notes', 'expenses'] }),
    T('mono', 'Minimalista Blanco', 'Blancos y grises limpios, sin color dominante.',
      P('light', '#f5f5f6', ['#e4e4e7', '#d4d4d8', '#fafafa'], '#ffffff', '#18181b', '#d4d4d8'), '#27272a',
      { group: 'full', cards: 'solid', radius: 'square', layout: ['hero', 'search', 'tasks', 'notes', 'timer', 'monthly'] }),
    T('carbon', 'Carbón Monocromo', 'Gris carbón neutro de alto contraste, sobrio.',
      P('dark', '#101012', ['#3f3f46', '#27272a', '#52525b'], '#1a1a1d', '#ececee', '#3f3f46'), '#e4e4e7',
      { group: 'full', cards: 'solid', layout: ['hero', 'links', 'tasks', 'notes', 'timer', 'expenses', 'monthly'] }),
    T('gaming', 'Nocturno Gaming', 'Oscuro de alto contraste con morado y esmeralda vibrantes.',
      P('dark', '#07030d', ['#7c3aed', '#059669', '#be123c'], '#120a1f', '#f3eeff', '#a855f7'), '#a855f7',
      { group: 'full', cards: 'solid', radius: 'square', density: 'compact', font: 'mono', layout: ['hero', 'timer', 'tasks', 'habits', 'countdown', 'links', 'bookmarks'] }),
    T('fire', 'Arcade Fuego', 'Rojo y naranja intensos sobre negro; energía pura.',
      P('dark', '#0d0606', ['#dc2626', '#ea580c', '#f59e0b'], '#1c0c0b', '#fff1ec', '#f97316'), '#ff5a1f',
      { group: 'full', cards: 'solid', radius: 'square', density: 'compact', layout: ['hero', 'timer', 'tasks', 'countdown', 'links', 'ideas'] }),
    // Temas base (solo colores y estilo)
    T('midnight', 'Medianoche', 'Violeta profundo con brillos turquesa y magenta.',
      P('dark', '#0b0816', ['#6d28d9', '#0f766e', '#be185d'], '#171227', '#f5f3ff', ''), '#a78bfa'),
    T('graphite', 'Grafito', 'Gris oscuro neutro con acento menta.',
      P('dark', '#0e0f11', ['#52525b', '#3f3f46', '#71717a'], '#1c1d21', '#f4f4f5', ''), '#34d399'),
    T('sunset', 'Atardecer', 'Naranjas y ciruelas cálidos al caer el sol.',
      P('dark', '#1a0b12', ['#f97316', '#be123c', '#f59e0b'], '#2c1420', '#fff1e8', '#fdba74'), '#fb923c'),
    T('forest', 'Bosque', 'Verdes profundos y naturales.',
      P('dark', '#06120c', ['#16a34a', '#0f766e', '#65a30d'], '#102a1d', '#ecfdf3', ''), '#4ade80'),
    T('light', 'Claro', 'Claro y limpio con acento turquesa.',
      P('light', '#f3f4f7', ['#d9dde8', '#e8e4f3', '#dcefe6'], '#ffffff', '#1c1d22', ''), '#0d9488'),
    T('sand', 'Arena', 'Beige cálido con acento terracota.',
      P('light', '#f5eee2', ['#f5c58a', '#f1e0a0', '#efb8b0'], '#fffbf3', '#2b2218', '#d9b98f'), '#c2410c'),
  ];
  CC.THEMES = Object.fromEntries(CC.TEMPLATES.map((t) => [t.id, t]));

  CC.ACCENTS = ['#e0457b', '#ff4f93', '#d946ef', '#a855f7', '#8b5cf6', '#6366f1', '#3b82f6', '#06b6d4',
    '#10b981', '#84cc16', '#eab308', '#f97316', '#f2603f', '#ef4444', '#94a3b8', '#27272a'];
  CC.RADII = { square: ['Recto', '10px', '6px'], soft: ['Suave', '22px', '12px'], round: ['Redondeado', '32px', '16px'] };
  CC.FONTS = {
    system: ['Sistema', '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif'],
    rounded: ['Redondeada', 'ui-rounded, "SF Pro Rounded", "Nunito", "Quicksand", "Segoe UI", system-ui, sans-serif'],
    serif: ['Serif', 'ui-serif, "New York", Georgia, "Times New Roman", serif'],
    mono: ['Mono', 'ui-monospace, "SF Mono", Menlo, Consolas, "Courier New", monospace'],
  };

  /* ---------- Validación y utilidades ---------- */
  CC.normPal = (p) => {
    if (!CC.isObj(p)) return null;
    const light = p.mode === 'light';
    const g = Array.isArray(p.g) ? p.g : [];
    return {
      mode: light ? 'light' : 'dark',
      base: CC.color(p.base, light ? '#f4f4f5' : '#101012'),
      g: [0, 1, 2].map((i) => CC.color(g[i], '#777777')),
      surface: CC.color(p.surface, light ? '#ffffff' : '#1b1b1e'),
      text: CC.color(p.text, light ? '#1b1b1f' : '#f4f4f6'),
      border: p.border ? CC.color(p.border, '#888888') : '',
    };
  };
  CC.clonePal = (p) => JSON.parse(JSON.stringify(p));
  CC.palette = () => {
    const s = CC.state.settings;
    return s.theme === 'custom' && s.custom ? s.custom : (CC.THEMES[s.theme] || CC.THEMES.midnight).pal;
  };
  CC.onAccent = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return 0.299 * r + 0.587 * g + 0.114 * b > 165 ? '#111111' : '#ffffff';
  };

  /** Variables CSS completas del estilo. Valor null = quitar la variable (usa el cálculo automático). */
  CC.styleVars = (pal, accent, radius = 'soft', font = 'system') => {
    const light = pal.mode === 'light';
    const r = CC.RADII[radius] || CC.RADII.soft;
    return {
      '--base': pal.base, '--g1': pal.g[0], '--g2': pal.g[1], '--g3': pal.g[2], '--surface': pal.surface, '--text': pal.text,
      '--hi': light ? '#ffffff' : pal.text,
      '--card-a': light ? '86%' : '72%', '--card-hi-a': light ? '96%' : '66%', '--glow-a': light ? '55%' : '40%',
      '--shadow-c': light ? '#3d2f4d' : '#000000', '--safe-top': light ? '#1c1c1e' : 'transparent',
      '--border': pal.border ? `color-mix(in srgb, ${pal.border} ${light ? '60%' : '45%'}, transparent)` : null,
      '--accent': accent, '--on-accent': CC.onAccent(accent),
      '--r': r[1], '--rs': r[2], '--font': (CC.FONTS[font] || CC.FONTS.system)[1],
    };
  };
})();
