'use strict';
(function () {
  const C = globalThis.MSC;
  const $ = (id) => document.getElementById(id);
  const EXAMPLE = `sequenceDiagram
    autonumber
    actor U as User
    participant W as Web app
    participant A as API
    participant D as Database
    U->>W: Sign in
    W->>A: POST /session
    A->>D: look up user
    D-->>A: user row
    %% color: red
    A-->>W: 401 wrong password
    W-->>U: Try again
    %% color: green
    U->>W: Sign in again
    %% color: yellow
    Note over W,A: rate limit is 5 tries a minute
%% color D violet
%% color A blue`;
  let picked = null; // { kind, key, label }

  window.mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', suppressErrorRendering: true });

  const paint = (nodes, styles) => { for (const n of nodes) Object.assign(n.style, styles); };

  /* Colour the drawn diagram and mark what can be clicked. Returns false if messages can't be matched. */
  function dress(svg) {
    const set = C.read($('source').value);
    for (const g of svg.querySelectorAll('g.participant[data-id], g.actor-bottom[data-id], g.actor-top[data-id]')) {
      const id = g.dataset.id;
      g.dataset.pick = `participant ${id}`;
      const color = C.COLORS[set.participants.get(id)];
      if (!color) continue;
      const [soft, strong] = color;
      paint(g.querySelectorAll('rect.actor, g.actor-man > g, .actor-man circle'), { fill: soft, stroke: strong });
      paint(g.querySelectorAll('line.actor-line, g.actor-man line'), { stroke: strong });
    }
    // A participant group contains its own top and bottom boxes: one click target is enough.
    for (const g of svg.querySelectorAll('[data-pick] [data-pick]')) delete g.dataset.pick;
    let matched = true;
    for (const [kind, selector] of [['message', 'g.message'], ['note', 'g[data-id^="note:"]']]) {
      const drawn = svg.querySelectorAll(selector);
      if (drawn.length !== set[kind].length) { if (drawn.length) matched = false; continue; }
      drawn.forEach((g, i) => {
        g.dataset.pick = `${kind} ${i}`;
        const color = C.COLORS[set[kind][i]];
        if (!color) return;
        const [soft, strong] = color;
        if (kind === 'note') {
          paint(g.querySelectorAll('rect'), { fill: soft, stroke: strong });
          paint(g.querySelectorAll('text, tspan'), { fill: strong });
        } else {
          paint(g.querySelectorAll('line, path, polyline'), { stroke: strong });
          paint(g.querySelectorAll('polygon, circle'), { fill: strong, stroke: strong });
          paint(g.querySelectorAll('text.messageText, text.messageText tspan'), { fill: strong });
        }
      });
    }
    return matched;
  }

  function show() {
    for (const n of $('preview').querySelectorAll('.on')) n.classList.remove('on');
    const node = picked && [...$('preview').querySelectorAll('[data-pick]')].find((n) => n.dataset.pick === `${picked.kind} ${picked.key}`);
    if (!node) picked = null;
    node?.classList.add('on');
    $('picked').textContent = picked ? `Selected: ${picked.label}` : 'Nothing selected.';
    for (const b of $('palette').querySelectorAll('button')) b.disabled = !picked;
  }

  let turn = 0;
  async function update() {
    const mine = ++turn;
    const source = $('source').value;
    $('png').disabled = $('svg').disabled = true;
    $('status').className = '';
    $('status').textContent = '';
    if (!source.trim()) { $('preview').replaceChildren(); show(); return; }
    try {
      if (!/^\s*(%%.*\n\s*)*sequenceDiagram\b/.test(source.replace(/^\s*---\n[\s\S]*?\n---\n/, ''))) throw new Error('This page is for sequence diagrams: the text should start with "sequenceDiagram".');
      const { svg } = await window.mermaid.render(`d${mine}`, source);
      if (mine !== turn) return;
      const parsed = new DOMParser().parseFromString(svg, 'text/html').querySelector('svg');
      $('preview').replaceChildren(document.importNode(parsed, true));
      if (!dress($('preview').firstChild)) $('status').textContent = 'Some messages could not be matched to lines, so only participants can be coloured. Put each message on its own line.';
      $('png').disabled = $('svg').disabled = false;
    } catch (e) {
      if (mine !== turn) return;
      $('preview').replaceChildren();
      $('status').className = 'error';
      $('status').textContent = e.message;
    }
    show();
  }

  function colour(name) {
    if (!picked) return;
    const box = $('source');
    box.value = picked.kind === 'participant' ? C.setParticipant(box.value, picked.key, name) : C.setStatement(box.value, picked.kind, Number(picked.key), name);
    update();
  }

  /* A copy of the drawing that stands on its own, at its natural size. */
  function standalone() {
    const svg = $('preview').querySelector('svg').cloneNode(true);
    for (const n of svg.querySelectorAll('[data-pick]')) { n.classList.remove('on'); delete n.dataset.pick; }
    const [, , width, height] = svg.getAttribute('viewBox').split(/[\s,]+/).map(Number);
    svg.setAttribute('width', width);
    svg.setAttribute('height', height);
    svg.style.maxWidth = '';
    return { text: new XMLSerializer().serializeToString(svg), width, height };
  }

  function save(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function png() {
    const { text, width, height } = standalone();
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(2, 8000 / Math.max(width, height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      const context = canvas.getContext('2d');
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => save(blob, 'sequence.png'), 'image/png');
    };
    image.onerror = () => { $('status').className = 'error'; $('status').textContent = 'The browser could not draw the PNG. Save SVG instead.'; };
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
  }

  for (const [name, [soft, strong]] of Object.entries(C.COLORS)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.title = name;
    button.setAttribute('aria-label', name);
    button.style.background = soft;
    button.style.borderColor = strong;
    button.addEventListener('click', () => colour(name));
    $('palette').append(button);
  }
  const none = document.createElement('button');
  none.type = 'button';
  none.className = 'none';
  none.textContent = 'No colour';
  none.addEventListener('click', () => colour(null));
  $('palette').append(none);

  $('preview').addEventListener('click', (e) => {
    const node = e.target.closest('[data-pick]');
    if (!node) return;
    const [, kind, key] = /^(\w+) (.*)$/.exec(node.dataset.pick);
    const text = node.querySelector('text')?.textContent.trim();
    picked = { kind, key, label: kind === 'participant' ? text || key : `${kind} “${text}”` };
    show();
  });
  let timer;
  $('source').addEventListener('input', () => { picked = null; clearTimeout(timer); timer = setTimeout(update, 300); });
  $('svg').addEventListener('click', () => save(new Blob([standalone().text], { type: 'image/svg+xml' }), 'sequence.svg'));
  $('png').addEventListener('click', png);
  $('copy').addEventListener('click', async (e) => {
    try { await navigator.clipboard.writeText($('source').value); e.target.textContent = 'Copied'; } catch { e.target.textContent = 'Copy blocked by the browser'; }
    setTimeout(() => (e.target.textContent = 'Copy text'), 1800);
  });
  $('example').addEventListener('click', () => { $('source').value = EXAMPLE; picked = null; update(); });
  if (location.hash === '#example') $('source').value = EXAMPLE;
  update();
})();
