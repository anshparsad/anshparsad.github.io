(async function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const enc = p => p.split('/').map(encodeURIComponent).join('/');
  const url = p => 'projects/' + enc(p);
  const ext = n => (n.split('.').pop() || '').toLowerCase();
  const KIND = { docx: 'Word', doc: 'Word', xlsx: 'Excel', xls: 'Excel', xlsm: 'Excel', csv: 'Excel', pptx: 'PowerPoint', ppt: 'PowerPoint', pdf: 'PDF', html: 'HTML', htm: 'HTML', md: 'Text', txt: 'Text', json: 'Code', py: 'Code', js: 'Code', ts: 'Code', ipynb: 'Code', sql: 'Code', css: 'Code', png: 'Image', jpg: 'Image', jpeg: 'Image', gif: 'Image', webp: 'Image', svg: 'Image', mp4: 'Video', webm: 'Video', mov: 'Video', mp3: 'Audio', wav: 'Audio', pbix: 'Power', pbip: 'Power' };
  const LAB = { Word: 'W', Excel: 'X', PowerPoint: 'P', HTML: '&lt;/&gt;', PDF: 'PDF', Power: 'BI', Image: 'IMG', Text: 'TXT', Code: '{ }', Video: '▶', Audio: '♪', Other: 'ZIP', Folder: '▤' };
  const kind = n => KIND[ext(n)] || 'Other';
  const CODE = new Set(['json', 'py', 'js', 'ts', 'sql', 'ipynb', 'css', 'xml', 'yml', 'yaml', 'log']);
  const sz = b => b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
  const get = async (u, j) => { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw new Error('HTTP ' + r.status); return j ? r.json() : r; };

  let site = { name: 'Portfolio', title: '', summary: '' }, projects = [], logos = {};
  try { site = await get('site.json', 1); } catch {}
  try { projects = await get('projects.json', 1); } catch {}
  try { logos = await get('logos.json', 1); } catch {}
  projects.sort((a, b) => (b.title === 'Resume') - (a.title === 'Resume'));
  document.title = site.name + ' | Portfolio';
  $('uname').textContent = site.name;

  // ---------- icons ----------
  const norm = s => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ');
  function brand(p) {
    if (p.logo && logos[p.logo]) return logos[p.logo];
    const words = norm(p.title + ' ' + p.id).split(/\s+/).filter(Boolean);
    for (const w of words) if (logos[w]) return logos[w];
    for (let i = 0; i < words.length - 1; i++) if (logos[words[i] + words[i + 1]]) return logos[words[i] + words[i + 1]];
    return null;
  }
  const svgLogo = b => `<svg viewBox="0 0 24 24" fill="#${b[1]}"><path d="${b[2]}"/></svg>`;
  function tile(p, cls = '') {
    const b = brand(p);
    if (p.logoFile) return `<div class="tile logo ${cls}"><img src="${url(p.logoFile)}" alt=""></div>`;
    if (p.logo && /\.(png|jpe?g|svg|webp)$/i.test(p.logo)) return `<div class="tile logo ${cls}"><img src="${url(p.id + '/' + p.logo)}" alt=""></div>`;
    if (b) return `<div class="tile logo ${cls}">${svgLogo(b)}</div>`;
    const k = p.files.length === 1 ? (KIND[ext(p.files[0].name)] || 'Other') : 'Folder';
    return `<div class="tile k-${k} ${cls}">${LAB[k]}</div>`;
  }
  const ftile = (f, cls = '') => { const k = kind(f.name) === 'Other' && !KIND[ext(f.name)] ? 'Other' : kind(f.name); return `<div class="tile k-${k} ${cls}">${LAB[k]}</div>`; };
  const coarse = matchMedia('(pointer:coarse)').matches;

  // ---------- desktop ----------
  const about = { id: '__about', title: 'About Me', special: 'about' };
  function drawDesk() {
    let h = `<button class="ic" data-about="1"><div class="tile k-Folder" style="background:#0078d4">i</div><span class="lbl">About Me</span></button>`;
    h += projects.map(p => `<button class="ic" data-id="${esc(p.id)}">${tile(p)}<span class="lbl">${esc(p.title)}</span></button>`).join('');
    $('desk').innerHTML = h;
  }
  drawDesk();
  $('desk').onclick = e => {
    const b = e.target.closest('.ic'); if (!b) return;
    document.querySelectorAll('.desk .ic').forEach(x => x.classList.toggle('sel', x === b));
    if (coarse) act(b);
  };
  $('desk').ondblclick = e => { const b = e.target.closest('.ic'); if (b) act(b); };
  document.body.addEventListener('click', e => { if (!e.target.closest('.ic,.win,.start,.tb')) document.querySelectorAll('.desk .ic.sel').forEach(x => x.classList.remove('sel')); });
  function act(b) { if (b.dataset.about) openAbout(); else openProject(projects.find(p => p.id === b.dataset.id)); closeStart(); }

  const _l = {}; const lib = async (...n) => { for (const s of n) await (_l[s] = _l[s] || new Promise((ok, no) => { const e = document.createElement('script'); e.src = s; e.onload = ok; e.onerror = no; document.head.appendChild(e); })); };
  // ---------- windows ----------
  let z = 10, n = 0; const wins = {};
  function mk(key, title, tileHtml, dl) {
    if (wins[key]) { show(wins[key]); return wins[key]; }
    const w = document.createElement('div'); w.className = 'win';
    const W = Math.min(key === 'about' ? 820 : 960, innerWidth - 120), H = Math.min(600, innerHeight - 130);
    w.style.cssText = `width:${W}px;height:${H}px;left:${Math.max(10, (innerWidth - W) / 2 + (n % 5) * 24 - 48)}px;top:${Math.max(10, (innerHeight - 48 - H) / 2 + (n % 5) * 24 - 48)}px`;
    n++;
    w.innerHTML = `<div class="wh">${tileHtml}<span class="ti">${esc(title)}</span><button class="mn" aria-label="Minimize">–</button><button class="mx" aria-label="Maximize">▢</button><button class="x" aria-label="Close">✕</button></div><div class="wb"></div>`;
    document.body.appendChild(w);
    const o = { key, el: w, body: w.querySelector('.wb'), title, tile: tileHtml };
    wins[key] = o;
    w.addEventListener('mousedown', () => show(o));
    w.querySelector('.x').onclick = () => { delete wins[key]; tbDraw(); w.classList.add('closing'); setTimeout(() => w.remove(), 130); };
    w.querySelector('.mn').onclick = () => minim(o);
    w.querySelector('.mx').onclick = () => w.classList.toggle('max');
    const hd = w.querySelector('.wh');
    hd.ondblclick = e => { if (!e.target.closest('button,a')) w.classList.toggle('max'); };
    hd.onpointerdown = e => {
      if (e.target.closest('button,a') || w.classList.contains('max')) return;
      const r = w.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      hd.setPointerCapture(e.pointerId);
      let raf = 0, mx = 0, my = 0; w.classList.add('drag');
      const apply = () => { raf = 0; w.style.left = Math.max(-r.width + 80, Math.min(innerWidth - 80, mx - dx)) + 'px'; w.style.top = Math.max(0, Math.min(innerHeight - 90, my - dy)) + 'px'; };
      hd.onpointermove = m => { mx = m.clientX; my = m.clientY; if (!raf) raf = requestAnimationFrame(apply); };
      hd.onpointerup = () => { hd.onpointermove = null; hd.onpointerup = null; w.classList.remove('drag'); };
    };
    show(o); return o;
  }
  function minim(o) { const w = o.el; o.min = true; const b = document.querySelector(`.tbi[data-k="${CSS.escape(o.key)}"]`), r = w.getBoundingClientRect(), t = b ? b.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight, width: 0 }; w.style.setProperty('--mx', (t.left + t.width / 2 - (r.left + r.width / 2)) + 'px'); w.style.setProperty('--my', (t.top - (r.top + r.height / 2)) + 'px'); w.classList.add('mining'); tbDraw(); setTimeout(() => { w.classList.remove('mining'); if (o.min) w.classList.add('hid'); }, 170); }
  function show(o) { o.el.classList.remove('hid', 'mining'); o.min = false; o.el.style.zIndex = ++z; Object.values(wins).forEach(x => x.act = x === o); tbDraw(); }
  function tbDraw() {
    $('tbapps').innerHTML = Object.values(wins).map(o => `<button class="tbi app ${o.act && !o.min ? 'act' : ''}" data-k="${esc(o.key)}" title="${esc(o.title)}">${o.tile}</button>`).join('');
  }
  $('tbapps').onclick = e => { const b = e.target.closest('.app'); if (!b) return; const o = wins[b.dataset.k]; if (o.act && !o.min) { minim(o); o.act = false; } else show(o); };

  function openAbout() {
    const o = mk('about', 'About Me', '<div class="tile" style="background:#0078d4">i</div>');
    const links = [['Email', site.email && 'mailto:' + site.email], ['LinkedIn', site.linkedin], ['GitHub', site.github]].filter(l => l[1]);
    const sec = (t, h) => `<h3 class="ab-h">${t}</h3>${h}`;
    o.body.innerHTML = `<div class="pad about"><div class="ab-head"><div class="ab-av">${site.photo ? `<img src="${esc(site.photo)}" alt="${esc(site.name)}">` : esc((site.name || '?').split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase())}</div><div><h1>${esc(site.name)}</h1><p class="ab-t">${esc(site.title || '')}</p>${site.location ? `<p class="ab-l">${esc(site.location)}</p>` : ''}</div></div>`
      + sec('Summary', `<p class="ab-p">${esc(site.summary || '')}</p>`)
      + ((site.skills || []).length ? sec('Skills', `<div class="ab-chips">${site.skills.map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div>`) : '')
      + ((site.experience || []).length ? sec('Experience', site.experience.map(x => `<div class="ab-x"><div class="ab-r"><strong>${esc(x.role)}</strong><span>${esc(x.dates || '')}</span></div><div class="ab-o">${esc(x.org || '')}</div><ul>${(x.points || []).map(q => `<li>${esc(q)}</li>`).join('')}</ul></div>`).join('')) : '')
      + (links.length ? `<p style="margin-top:20px">${links.map(l => `<a class="chip" style="text-decoration:none;margin-right:6px" target="_blank" rel="noopener" href="${esc(l[1])}">${l[0]}</a>`).join('')}</p>` : '')
      + (projects.length ? `<p class="note" style="padding:20px 0 0">${projects.length} project${projects.length === 1 ? '' : 's'} on this desktop.</p>` : '') + '</div>';
  }
  function openProject(p) { if (p) openCompany(p); }
  const CATICON = { Dashboard: 'icon-dash.svg', Excel: 'icon-excel.svg', Word: 'icon-word.svg', PowerPoint: 'icon-ppt.svg' };
  function openCompany(p) {
    const o = mk('p:' + p.id, p.title, tile(p));
    o.el.classList.add('max', 'cov');
    if (o._covInit) return;
    o._covInit = true;
    const catOf = f => f.cat || ((p.main === f.path || ['html', 'htm'].includes(ext(f.name))) ? 'Dashboard' : kind(f.name));
    const order = ['Dashboard', 'Excel', 'Word', 'PowerPoint'];
    const cats = {};
    p.files.forEach(f => { const c = catOf(f); (cats[c] = cats[c] || []).push(f); });
    const names = order.filter(c => cats[c]).concat(Object.keys(cats).filter(c => !order.includes(c)));
    o.body.innerHTML = '<div class="cov-bd"><div class="cov-list">'
      + names.map(c => `<div class="cov-grp">${CATICON[c] ? `<img src="${CATICON[c]}" alt="">` : ''}${esc(c === 'PowerPoint' ? 'PPT' : c)}<em>${cats[c].length}</em></div>`
        + cats[c].map(f => `<button class="cov-li" data-path="${esc(f.path)}">${CATICON[c] ? `<img src="${CATICON[c]}" alt="">` : ftile(f)}<span class="cov-tt"><b>${esc(p.main === f.path ? p.title : f.name)}</b><small>${esc(c)} · ${sz(f.size)}</small></span></button>`).join('')).join('')
      + '<div class="cov-note">View only. Files open inside this window, there are no download options.</div></div>'
      + '<div class="cov-pv"><div class="cov-ph"><span class="cov-pt"></span><button class="cov-open">Open</button></div><div class="cov-body"></div></div></div>';
    const body = o.body;
    const sel = f => {
      if (!f) return;
      body.querySelectorAll('.cov-li').forEach(x => x.classList.toggle('on', x.dataset.path === f.path));
      body.querySelector('.cov-pt').textContent = p.main === f.path ? p.title : f.name;
      body.querySelector('.cov-open').onclick = () => openFile(p, f);
      const tok = o._tok = (o._tok || 0) + 1;
      renderFile(body.querySelector('.cov-body'), p, f, () => wins[o.key] && o._tok === tok);
    };
    body.querySelector('.cov-list').onclick = e => { const b = e.target.closest('.cov-li'); if (b) sel(p.files.find(f => f.path === b.dataset.path)); };
    sel((p.main && p.files.find(f => f.path === p.main)) || p.files[0]);
    pushRecent(p, p.files[0]);
  }
  async function openFile(p, f) {
    const key = 'f:' + f.path, fresh = !wins[key];
    const o = mk(key, p.main === f.path ? p.title : f.name, p.files.length === 1 || p.main === f.path ? tile(p) : ftile(f));
    if (!fresh) return;
    if (p.main === f.path) {
      o.el.classList.add('max');
      if (p.files.length > 1) { const fb = document.createElement('button'); fb.className = 'fl'; fb.textContent = 'Files (' + (p.files.length - 1) + ')'; fb.onclick = () => openCompany(p); o.el.querySelector('.mn').before(fb); }
    }
    pushRecent(p, f);
    await renderFile(o.body, p, f, () => !!wins[key]);
  }
  async function renderFile(v, p, f, alive) {
    const u = url(f.path), e = ext(f.name);
    v.innerHTML = '<div class="msg">Loading…</div>';
    const buf = async () => (await get(u)).arrayBuffer(), txt = async () => (await get(u)).text();
    try {
      if (e === 'pdf') v.innerHTML = `<iframe src="${u}" title="${esc(f.name)}"></iframe>`;
      else if (e === 'html' || e === 'htm') v.innerHTML = `<iframe src="${u}" sandbox="allow-scripts allow-forms allow-popups allow-same-origin allow-modals" title="${esc(f.name)}"></iframe>`;
      else if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(e)) v.innerHTML = `<img class="pv" src="${u}" alt="${esc(f.name)}">`;
      else if (['mp4', 'webm', 'mov'].includes(e)) v.innerHTML = `<video src="${u}" controls></video>`;
      else if (['mp3', 'wav'].includes(e)) v.innerHTML = `<div class="msg"><audio src="${u}" controls></audio></div>`;
      else if (e === 'docx') { const b = await buf(); if (!alive()) return; v.innerHTML = '<div class="docwrap"></div>'; await lib('jszip.min.js','docx-preview.min.js'); await docx.renderAsync(b, v.firstChild, null, { inWrapper: true }); }
      else if (['xlsx', 'xls', 'xlsm', 'csv'].includes(e)) {
        const b = await buf(); if (!alive()) return;
        await lib('xlsx.full.min.js'); const wb = XLSX.read(b, { type: 'array' });
        const dr = s => { v.querySelector('.tbl').innerHTML = XLSX.utils.sheet_to_html(wb.Sheets[s]); v.querySelectorAll('.sheets .chip').forEach(c => c.classList.toggle('on', c.dataset.s === s)); };
        v.innerHTML = `<div class="sheets">${wb.SheetNames.map(s => `<button class="chip" data-s="${esc(s)}">${esc(s)}</button>`).join('')}</div><div class="tbl"></div>`;
        v.querySelector('.sheets').onclick = ev => { if (ev.target.dataset.s) dr(ev.target.dataset.s); };
        dr(wb.SheetNames[0]);
      } else if (e === 'pptx') {
        const b = await buf(); if (!alive()) return;
        v.innerHTML = '<div class="slides"></div>';
        const box = v.firstChild, w = Math.max(300, Math.min(960, v.clientWidth - 32));
        await lib('jszip.min.js','pptx-preview.umd.js'); await pptxPreview.init(box, { width: w, height: Math.round(w * 9 / 16) }).preview(b);
      } else if (e === 'md') { const t = await txt(); if (!alive()) return; await lib('marked.umd.js'); v.innerHTML = `<div class="pad">${marked.parse(t)}</div>`; }
      else if (e === 'txt' || CODE.has(e)) { const t = await txt(); if (!alive()) return; v.innerHTML = `<div class="pad"><pre>${esc(t)}</pre></div>`; }
      else v.innerHTML = `<div class="msg">No preview for .${esc(e)} files (${sz(f.size)}).</div>`;
    } catch (err) { if (alive()) v.innerHTML = `<div class="msg">Could not preview this file (${esc(err.message)}).</div>`; }
  }

  // ---------- start menu ----------
  const recents = [];
  function pushRecent(p, f) { const i = recents.findIndex(r => r.f.path === f.path); if (i >= 0) recents.splice(i, 1); recents.unshift({ p, f }); drawStart(); }
  function row(p, f, right) { return `<button class="row" data-pid="${esc(p.id)}" data-path="${esc(f.path)}">${p.files.length === 1 ? tile(p) : ftile(f)}<span>${esc(f.name)}</span><small>${right || ''}</small></button>`; }
  function drawStart() {
    $('pins').innerHTML = projects.slice(0, 6).map(p => `<button class="pin" data-pid="${esc(p.id)}">${tile(p)}<span>${esc(p.title)}</span></button>`).join('');
    const rec = recents.length ? recents.slice(0, 4).map(r => row(r.p, r.f, 'Opened')) : projects.slice(0, 4).map(p => row(p, p.files[0], p.date));
    $('recent').innerHTML = rec.join('');
  }
  drawStart();
  const closeStart = () => { $('start').hidden = true; $('q').value = ''; search(''); };
  const toggleStart = () => { $('start').hidden = !$('start').hidden; if (!$('start').hidden) $('q').focus(); };
  $('sbtn').onclick = toggleStart; $('sbtn2').onclick = toggleStart;
  document.addEventListener('mousedown', e => { if (!$('start').hidden && !e.target.closest('.start,.tb')) closeStart(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeStart(); });
  function search(t) {
    t = t.trim().toLowerCase(); $('spin').hidden = !!t;
    if (!t) { $('sres').innerHTML = ''; return; }
    const out = [];
    projects.forEach(p => p.files.forEach(f => { if ((p.title + ' ' + p.description + ' ' + (p.tags || []).join(' ') + ' ' + f.name).toLowerCase().includes(t)) out.push(row(p, f, esc(p.title))); }));
    $('sres').innerHTML = out.length ? out.join('') : '<p class="note">Nothing found.</p>';
  }
  $('q').oninput = e => search(e.target.value);
  $('start').onclick = e => {
    const b = e.target.closest('[data-pid]'); if (!b) return;
    const p = projects.find(x => x.id === b.dataset.pid); closeStart();
    if (b.dataset.path) openFile(p, p.files.find(f => f.path === b.dataset.path)); else openProject(p);
  };

  // ---------- clock ----------
  const tick = () => { const d = new Date(); $('clock').innerHTML = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + '<br>' + d.toLocaleDateString([], { day: '2-digit', month: '2-digit', year: 'numeric' }); };
  tick(); setInterval(tick, 1000);
  // nothing opens automatically on load
})();
