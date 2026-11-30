// Scans /projects and writes projects.json. Runs automatically on GitHub; locally: node scripts/build-index.js
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'projects');
const skip = new Set(['.DS_Store', 'Thumbs.db', 'project.json', 'README.txt']);
const pretty = s => s.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
const projects = [];
function files(dir, base = '') {
  let out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skip.has(e.name) || e.name.startsWith('.') || e.name.startsWith('~$')) continue;
    const rel = base ? base + '/' + e.name : e.name, full = path.join(dir, e.name);
    if (e.isDirectory()) out = out.concat(files(full, rel));
    else { const st = fs.statSync(full); out.push({ name: e.name, path: rel, size: st.size, modified: st.mtime.toISOString() }); }
  }
  return out;
}
const loose = [];
for (const e of fs.readdirSync(root, { withFileTypes: true })) {
  if (e.name.startsWith('.')) continue;
  const full = path.join(root, e.name);
  if (e.isDirectory()) {
    let meta = {};
    try { meta = JSON.parse(fs.readFileSync(path.join(full, 'project.json'), 'utf8')); } catch {}
    let fl = files(full).map(f => ({ ...f, path: e.name + '/' + f.path }));
    const lg = fl.find(f => /^(logo|icon)\.(png|jpe?g|svg|webp)$/i.test(f.name) && f.path.split('/').length === 2);
    if (lg) fl = fl.filter(f => f !== lg);
    fl = fl.filter(f => !/\.jpg64$/i.test(f.name));
    const fm = meta.fileMeta || {};
    fl = fl.map(f => { const o = fm[f.path.slice(e.name.length + 1)]; return o ? { ...f, ...o } : f; });
    if (!fl.length) continue;
    const newest = fl.map(f => f.modified).sort().pop();
    projects.push({ id: e.name, logoFile: lg ? lg.path : '', logo: meta.logo || '', title: meta.title || pretty(e.name), main: (() => { const m = meta.main ? fl.find(f => f.path === e.name + '/' + meta.main) : fl.find(f => f.path.split('/').length === 2 && /^(index|dashboard)\.html?$/i.test(f.name)); return m ? m.path : ''; })(), description: meta.description || '', tags: meta.tags || [], date: meta.date || newest.slice(0, 10), files: fl });
  } else if (!skip.has(e.name) && !e.name.startsWith('~$')) {
    const st = fs.statSync(full);
    loose.push({ id: e.name, logoFile: '', logo: '', title: pretty(e.name), description: '', tags: [], date: st.mtime.toISOString().slice(0, 10), files: [{ name: e.name, path: e.name, size: st.size, modified: st.mtime.toISOString() }] });
  }
}
const all = projects.concat(loose).sort((a, b) => b.date.localeCompare(a.date));
fs.writeFileSync(path.join(__dirname, '..', 'projects.json'), JSON.stringify(all, null, 1));
console.log('projects.json:', all.length, 'projects');
