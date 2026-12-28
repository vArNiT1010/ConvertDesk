import './style.css';
import './glass.css';
import { mountCalculator, mountNotes } from './workspace.js';
import { extraTools, processExtra } from './converters.js';
import { isAndroidApp, shareFile } from './download.js';
import { initMotion } from './motion.js';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

const paths = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  file: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v6h5M9 14h7M9 17h5"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9" r="1.5"/><path d="m4 17 5-5 4 4 3-3 5 5"/>',
  merge: '<path d="M5 4v4c0 4 7 4 7 8v4M19 4v4c0 4-7 4-7 8"/><path d="m8 17 4 4 4-4"/>',
  split: '<path d="M12 21v-7c0-4-7-4-7-8V3m7 11c0-4 7-4 7-8V3M2 6l3-3 3 3m8 0 3-3 3 3"/>',
  rotate: '<path d="M20 8a9 9 0 1 0 1 7M20 3v6h-6"/>',
  swap: '<path d="M3 8h16l-4-4m4 4-4 4M21 16H5l4-4m-4 4 4 4"/>',
  text: '<path d="M4 6h16M12 6v14M8 20h8"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
  upload: '<path d="M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  layers: '<path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>'
  ,calc: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 6h8M8 11h2m4 0h2m-8 4h2m4 0h2m-8 4h2m4 0h2"/>'
  ,science: '<path d="M9 3h6m-5 0v7L4 19a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2l-6-9V3M7 16h10"/>'
  ,notes: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8m-8 4h8m-8 4h5"/>'
};
function icon(name, size = 24) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.file}</svg>`;
}
const tools = [
  { id: 'merge', name: 'Merge PDF', desc: 'Combine multiple PDFs into one file.', icon: 'merge', color: 'coral', category: 'PDF', accept: '.pdf', multiple: true },
  { id: 'split', name: 'Split PDF', desc: 'Save each page as a separate PDF.', icon: 'split', color: 'violet', category: 'PDF', accept: '.pdf' },
  { id: 'rotate', name: 'Rotate PDF', desc: 'Rotate every page of a PDF.', icon: 'rotate', color: 'blue', category: 'PDF', accept: '.pdf' },
  { id: 'images-pdf', name: 'Images to PDF', desc: 'Turn JPG and PNG images into a PDF.', icon: 'image', color: 'amber', category: 'PDF', accept: '.jpg,.jpeg,.png', multiple: true },
  { id: 'pdf-images', name: 'PDF to Images', desc: 'Export PDF pages as PNG images.', icon: 'file', color: 'rose', category: 'PDF', accept: '.pdf' },
  { id: 'text-pdf', name: 'Text to PDF', desc: 'Convert a plain text file to PDF.', icon: 'text', color: 'mint', category: 'PDF', accept: '.txt' },
  { id: 'image-convert', name: 'Convert Image', desc: 'Convert images to PNG, JPG or WebP.', icon: 'swap', color: 'violet', category: 'Image', accept: '.jpg,.jpeg,.png,.webp', multiple: true },
  { id: 'image-resize', name: 'Resize Image', desc: 'Set a new width while keeping proportions.', icon: 'image', color: 'blue', category: 'Image', accept: '.jpg,.jpeg,.png,.webp' },
  { id: 'extract-pages', name: 'Extract PDF Pages', desc: 'Save selected pages in a new PDF.', icon: 'layers', color: 'blue', category: 'PDF', accept: '.pdf' },
  { id: 'reorder', name: 'Reorder PDF', desc: 'Arrange pages in your preferred order.', icon: 'swap', color: 'amber', category: 'PDF', accept: '.pdf' },
  { id: 'pdf-text', name: 'PDF to Text', desc: 'Extract selectable text from a PDF.', icon: 'text', color: 'mint', category: 'PDF', accept: '.pdf' },
  { id: 'pdf-compress', name: 'Compress PDF', desc: 'Reduce PDF size using image-based compression.', icon: 'file', color: 'coral', category: 'PDF', accept: '.pdf' },
  { id: 'image-compress', name: 'Compress Image', desc: 'Reduce JPG or WebP file size with quality control.', icon: 'image', color: 'coral', category: 'Image', accept: '.jpg,.jpeg,.webp', multiple: true },
  { id: 'csv-json', name: 'CSV to JSON', desc: 'Convert tabular CSV files into JSON records.', icon: 'file', color: 'violet', category: 'Data', accept: '.csv' },
  { id: 'json-csv', name: 'JSON to CSV', desc: 'Turn an array of JSON records into a CSV file.', icon: 'swap', color: 'mint', category: 'Data', accept: '.json' },
  { id: 'units', name: 'Unit Converter', desc: 'Convert length, weight, volume and temperature.', icon: 'swap', color: 'amber', category: 'Everyday' }
  , ...extraTools
];
let category = 'All tools';
let query = '';
let section = 'Calculator';
let favorites = [];
try {
  const stored = JSON.parse(localStorage.getItem('convertdesk-favorites') || '[]');
  if (Array.isArray(stored)) favorites = stored.filter(id => typeof id === 'string');
} catch {}
function toggleFavorite(id) {
  favorites = favorites.includes(id) ? favorites.filter(x => x !== id) : [...favorites, id];
  try { localStorage.setItem('convertdesk-favorites', JSON.stringify(favorites)); } catch {}
  render();
}
const sections = [['Calculator','calc'], ['Scientific Calculator','science'], ['Unit Converter','swap'], ['File Converter','file'], ['Notes','notes']];
const app = document.querySelector('#app');
if (location.protocol === 'convertdesk:' && navigator.platform.startsWith('Mac')) {
  document.documentElement.classList.add('mac-desktop');
}
app.innerHTML = `
  <header class="topbar">
    <a class="brand" href="./" aria-label="ConvertDesk home"><img class="brandmark" src="./mark.svg" alt="" width="44" height="44">Convert<span>Desk</span></a>
    <div class="top-actions"><div class="top-note">${icon('lock', 16)} Private by design</div>
    <label class="theme-picker">Theme <select id="theme" aria-label="Color theme">
      <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option><option value="midnight">Midnight</option>
    </select></label></div>
  </header>
  <div class="shell">
    <aside class="sidebar">
      <div class="side-label">WORKSPACE</div>
      <nav id="nav" aria-label="Workspace sections"></nav>
      <label class="mobile-section">Workspace <select id="mobile-section" aria-label="Workspace section"></select></label>
      <div class="side-bottom"><div class="side-icon">${icon('lock', 20)}</div><strong>Your files stay yours</strong><p>Conversions happen in your browser. Your files are never uploaded.</p></div>
    </aside>
    <main>
      <section id="workspace" class="workspace"></section>
      <section id="file-panel" hidden>
      <section class="hero">
        <div class="hero-copy"><div class="eyebrow"><span></span> ONLINE FILE WORKSPACE</div>
          <h1>Everyday file tools,<br><em>all in one place.</em></h1>
          <p>Convert, combine and organize your files with simple tools that work right in your browser.</p>
        </div>
        <div class="hero-art" aria-hidden="true">
          <div class="orbit orbit-one"></div><div class="orbit orbit-two"></div>
          <div class="paper paper-back">${icon('image', 38)}</div>
          <div class="paper paper-front"><div class="paper-fold"></div>${icon('file', 42)}<b>PDF</b></div>
          <div class="art-spark">✦</div>
        </div>
      </section>
      <div class="directory-head"><div><div class="eyebrow dark">TOOL DIRECTORY</div><h2 id="section-title">All tools</h2></div><span id="count" class="count"></span></div>
      <label class="search">${icon('search', 20)}<input id="search" type="search" placeholder="Search tools, e.g. merge PDF" autocomplete="off"><kbd>/</kbd></label>
      <div id="file-filters" class="file-filters" aria-label="File tool categories"></div>
      <div id="cards" class="cards"></div>
      </section>
      <footer>ConvertDesk <span>•</span> Local utilities</footer>
    </main>
  </div>
  <dialog id="tool-dialog"><div id="dialog-content"></div></dialog>`;

const nav = document.querySelector('#nav');
const cards = document.querySelector('#cards');
const dialog = document.querySelector('#tool-dialog');
const theme = document.querySelector('#theme');
function applyTheme(value) {
  const valid = ['system', 'light', 'dark', 'midnight'].includes(value) ? value : 'system';
  document.documentElement.dataset.theme = valid;
  theme.value = valid;
  try { localStorage.setItem('convertdesk-theme', valid); } catch {}
}
let savedTheme = 'system';
try { savedTheme = localStorage.getItem('convertdesk-theme') || 'system'; } catch {}
applyTheme(savedTheme);
theme.addEventListener('change', () => applyTheme(theme.value));
let downloadUrls = [];
function clearUrls() { downloadUrls.forEach(URL.revokeObjectURL); downloadUrls = []; }
function render() {
  const mobileSection = document.querySelector('#mobile-section');
  mobileSection.replaceChildren(...sections.map(([name]) => {
    const option = document.createElement('option'); option.value = name; option.textContent = name; return option;
  }));
  mobileSection.value = section;
  nav.innerHTML = sections.map(([name, i]) =>
    `<button class="nav-item ${section === name ? 'active' : ''}" data-section="${name}" aria-pressed="${section === name}">${icon(i, 19)}<span>${name}</span></button>`).join('');
  document.querySelector('#file-filters').innerHTML = ['All tools','Favorites','PDF','Image','Document','Data','Audio','Archive'].map(name =>
    `<button class="filter ${category === name ? 'selected' : ''}" data-category="${name}" aria-pressed="${category === name}">${name}</button>`).join('');
  const visible = tools.filter(t => t.id !== 'units' && (category === 'All tools' || (category === 'Favorites' ? favorites.includes(t.id) : t.category === category)) &&
    `${t.name} ${t.desc} ${t.category} ${t.accept || ''}`.toLowerCase().includes(query));
  document.querySelector('#section-title').textContent = category === 'All tools' ? 'All tools' : category + ' tools';
  document.querySelector('#count').textContent = `${visible.length} tools`;
  cards.innerHTML = visible.length ? visible.map(t => `<button class="card" data-tool="${t.id}">
    <span class="tool-icon ${t.color}">${icon(t.icon, 25)}</span>
    <span class="card-arrow">${favorites.includes(t.id) ? '★' : icon('arrow', 18)}</span>
    <strong>${t.name}</strong><span class="desc">${t.desc}</span>
    <span class="tag">${t.category}</span></button>`).join('') : '<div class="empty">No matching tools. Try another search.</div>';
}
nav.addEventListener('click', e => {
  const button = e.target.closest('[data-section]');
  if (!button) return;
  section = button.dataset.section; showSection(); render();
  nav.querySelector('.active')?.focus({ preventScroll: true });
});
document.querySelector('#mobile-section').addEventListener('change', e => {
  section = e.target.value; showSection(); render();
});
document.querySelector('#file-filters').addEventListener('click', e => {
  const button = e.target.closest('[data-category]');
  if (button) {
    category = button.dataset.category; render();
    document.querySelector('#file-filters .selected')?.focus({ preventScroll: true });
  }
});
document.querySelector('#search').addEventListener('input', e => { query = e.target.value.trim().toLowerCase(); render(); });
document.addEventListener('keydown', e => {
  if (e.key === '/' && section === 'File Converter' && !dialog.open && !['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)) {
    e.preventDefault(); document.querySelector('#search').focus();
  }
});
cards.addEventListener('click', e => {
  const button = e.target.closest('[data-tool]');
  if (button) openTool(tools.find(t => t.id === button.dataset.tool));
});
dialog.addEventListener('close', clearUrls);
function openTool(t) {
  clearUrls();
  const content = document.querySelector('#dialog-content');
  if (t.id === 'units') { openUnits(t, content); return; }
  content.innerHTML = `<div class="dialog-head"><span class="tool-icon ${t.color}">${icon(t.icon, 25)}</span>
    <div class="dialog-actions"><button class="favorite-toggle subtle" aria-pressed="${favorites.includes(t.id)}">${favorites.includes(t.id) ? '★ Saved' : '☆ Save'}</button>
    <button class="close" aria-label="Close">${icon('close', 20)}</button></div></div>
    <h2>${t.name}</h2><p class="dialog-desc">${t.desc}</p>
    <label class="dropzone" tabindex="0">${icon('upload', 26)}<strong>Choose files</strong><span>or drag and drop here</span>
    <input type="file" ${t.accept === '*' ? '' : 'accept="' + t.accept + '"'} ${t.multiple ? 'multiple' : ''} hidden></label>
    <div class="file-list"></div><div class="options"></div>
    <button class="run" disabled>Process files ${icon('arrow', 18)}</button><div class="results" aria-live="polite"></div>`;
  const input = content.querySelector('input[type=file]');
  const zone = content.querySelector('.dropzone');
  const list = content.querySelector('.file-list');
  const run = content.querySelector('.run');
  const options = content.querySelector('.options');
  const favorite = content.querySelector('.favorite-toggle');
  favorite.onclick = () => {
    toggleFavorite(t.id);
    const saved = favorites.includes(t.id);
    favorite.textContent = saved ? '★ Saved' : '☆ Save';
    favorite.setAttribute('aria-pressed', String(saved));
  };
  if (t.id === 'rotate') options.innerHTML = '<label>Rotation <select id="angle"><option value="90">90° clockwise</option><option value="180">180°</option><option value="270">270° clockwise</option></select></label>';
  if (t.id === 'image-convert') options.innerHTML = '<label>Output format <select id="format"><option value="png">PNG</option><option value="jpeg">JPG</option><option value="webp">WebP</option></select></label>';
  if (t.id === 'image-resize') options.innerHTML = '<label>Width in pixels <input id="width" type="number" min="1" max="8192" value="1024"></label>';
  if (t.id === 'image-compress') options.innerHTML = '<label>Quality (%) <input id="quality" type="number" min="10" max="95" value="70"></label>';
  if (t.id === 'pdf-compress') options.innerHTML = '<label>Image quality (%) <input id="quality" type="number" min="10" max="95" value="65"></label><p class="hint">Pages become images. Selectable text, links and forms will be lost. The result may be larger.</p>';
  if (t.id === 'extract-pages' || t.id === 'reorder') options.innerHTML = '<label>Page numbers <input id="pages" type="text" placeholder="e.g. 3, 1, 2"></label><p class="hint">Use page numbers starting at 1. Separate them with commas.</p>';
  let files = [];
  function select(incoming) {
    const extensions = t.accept.split(',');
    const valid = [...incoming].filter(f => extensions.some(ext => ext === '*' || f.name.toLowerCase().endsWith(ext)));
    files = t.multiple ? valid : valid.slice(0, 1);
    list.replaceChildren();
    files.forEach((f, i) => {
      const row = document.createElement('div'); row.className = 'file-row';
      const name = document.createElement('span'); name.textContent = f.name;
      const remove = document.createElement('button'); remove.textContent = 'Remove'; remove.type = 'button';
      remove.onclick = () => select(files.filter((_, j) => i !== j));
      row.append(name, remove); list.append(row);
    });
    run.disabled = !files.length;
    content.querySelector('.results').textContent = valid.length < incoming.length ? 'Unsupported files were skipped.' : '';
  }
  input.onchange = () => select(input.files);
  zone.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } };
  zone.ondragover = e => { e.preventDefault(); zone.classList.add('over'); };
  zone.ondragleave = () => zone.classList.remove('over');
  zone.ondrop = e => { e.preventDefault(); zone.classList.remove('over'); select(e.dataTransfer.files); };
  content.querySelector('.close').onclick = () => dialog.close();
  run.onclick = async () => {
    const results = content.querySelector('.results');
    clearUrls(); results.textContent = 'Processing…'; run.disabled = true;
    try {
      const outputs = await processFiles(t.id, files, content);
      results.replaceChildren();
      outputs.forEach(({ blob, name }) => {
        if (isAndroidApp()) {
          const button = document.createElement('button');
          button.className = 'share-result'; button.textContent = 'Save or share ' + name;
          button.onclick = async () => {
            try { await shareFile(blob, name); }
            catch (error) { results.textContent = 'Could not share file. ' + (error.message || 'Try again.'); }
          };
          results.append(button); return;
        }
        const url = URL.createObjectURL(blob); downloadUrls.push(url);
        const a = document.createElement('a'); a.href = url; a.download = name; a.textContent = 'Download ' + name; results.append(a);
      });
    } catch (error) { results.textContent = 'Could not process files. ' + (error.message || 'Check the file and try again.'); }
    finally { run.disabled = !files.length; }
  };
  dialog.showModal();
}

async function processFiles(id, files, root) {
  const extra = extraTools.find(t => t.id === id);
  if (extra) return processExtra(extra, files, parseCsv);
  const stem = f => f.name.replace(/\.[^.]+$/, '');
  const pdfBlob = async doc => new Blob([await doc.save()], { type: 'application/pdf' });
  const loadPdf = async f => PDFDocument.load(await f.arrayBuffer());
  const results = [];
  if (id === 'extract-pages' || id === 'reorder') {
    const src = await loadPdf(files[0]);
    const count = src.getPageCount();
    const value = root.querySelector('#pages').value.trim();
    if (!value || !/^\d+(\s*,\s*\d+)*$/.test(value)) throw new Error('Enter comma-separated page numbers.');
    const indices = value.split(',').map(n => Number(n.trim()) - 1);
    if (indices.some(n => n < 0 || n >= count)) throw new Error(`Page numbers must be between 1 and ${count}.`);
    if (id === 'reorder' && (indices.length !== count || new Set(indices).size !== count)) throw new Error('Include every page exactly once.');
    const out = await PDFDocument.create();
    (await out.copyPages(src, indices)).forEach(p => out.addPage(p));
    return [{ blob: await pdfBlob(out), name: stem(files[0]) + (id === 'reorder' ? '-reordered.pdf' : '-extracted.pdf') }];
  }
  if (id === 'csv-json') {
    const rows = parseCsv((await files[0].text()).replace(/^\uFEFF/, ''));
    if (!rows.length) throw new Error('The CSV file is empty.');
    const headers = rows.shift();
    if (headers.some(h => !h) || new Set(headers).size !== headers.length) throw new Error('Column names must be unique and nonempty.');
    const records = rows.map(row => {
      if (row.length > headers.length) throw new Error('A row has more fields than the header.');
      return Object.fromEntries(headers.map((h, i) => [h, row[i] ?? '']));
    });
    return [{ blob: new Blob([JSON.stringify(records, null, 2)], { type: 'application/json' }), name: stem(files[0]) + '.json' }];
  }
  if (id === 'json-csv') {
    const records = JSON.parse(await files[0].text());
    if (!Array.isArray(records) || !records.length || records.some(r => !r || typeof r !== 'object' || Array.isArray(r))) throw new Error('Provide a nonempty array of objects.');
    const keys = [...new Set(records.flatMap(r => Object.keys(r)))];
    if (!keys.length) throw new Error('No columns found.');
    const escape = value => '"' + String(value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : value).replace(/"/g, '""') + '"';
    const csv = [keys.map(escape).join(','), ...records.map(r => keys.map(k => escape(r[k])).join(','))].join('\r\n');
    return [{ blob: new Blob([csv], { type: 'text/csv;charset=utf-8' }), name: stem(files[0]) + '.csv' }];
  }
  if (id === 'merge') {
    if (files.length < 2) throw new Error('Choose at least two PDFs.');
    const out = await PDFDocument.create();
    for (const file of files) {
      const src = await loadPdf(file);
      const pages = await out.copyPages(src, src.getPageIndices());
      pages.forEach(p => out.addPage(p));
    }
    return [{ blob: await pdfBlob(out), name: 'merged.pdf' }];
  }
  if (id === 'split') {
    const src = await loadPdf(files[0]);
    for (const i of src.getPageIndices()) {
      const out = await PDFDocument.create();
      const [page] = await out.copyPages(src, [i]); out.addPage(page);
      results.push({ blob: await pdfBlob(out), name: `${stem(files[0])}-page-${i + 1}.pdf` });
    }
    return results;
  }
  if (id === 'rotate') {
    const doc = await loadPdf(files[0]);
    const angle = Number(root.querySelector('#angle').value);
    doc.getPages().forEach(p => p.setRotation(degrees((p.getRotation().angle + angle) % 360)));
    return [{ blob: await pdfBlob(doc), name: stem(files[0]) + '-rotated.pdf' }];
  }
  if (id === 'images-pdf') {
    const doc = await PDFDocument.create();
    for (const f of files) {
      const bytes = await f.arrayBuffer();
      const img = /\.png$/i.test(f.name) ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
      const page = doc.addPage([img.width, img.height]);
      page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
    }
    return [{ blob: await pdfBlob(doc), name: 'images.pdf' }];
  }
  if (id === 'text-pdf') {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const text = (await files[0].text()).replace(/\t/g, '    ').replace(/[^\x20-\x7E\n\r]/g, '?');
    let page, y;
    function newPage() { page = doc.addPage([595, 842]); y = 790; }
    newPage();
    for (const line of text.split(/\r?\n/)) {
      let part = '';
      const write = s => {
        if (y < 45) newPage();
        page.drawText(s, { x: 45, y, size: 11, font, color: rgb(0.12, 0.16, 0.22) }); y -= 15;
      };
      for (const ch of line) {
        if (font.widthOfTextAtSize(part + ch, 11) > 505) { write(part); part = ''; }
        part += ch;
      }
      write(part);
    }
    return [{ blob: await pdfBlob(doc), name: stem(files[0]) + '.pdf' }];
  }
  if (id === 'pdf-images' || id === 'pdf-text' || id === 'pdf-compress') {
    const quality = id === 'pdf-compress' ? Number(root.querySelector('#quality').value) / 100 : 0.65;
    if (!Number.isFinite(quality) || quality < 0.1 || quality > 0.95) throw new Error('Enter a quality from 10 to 95.');
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
    const loadingTask = pdfjs.getDocument({ data: await files[0].arrayBuffer() });
    const doc = await loadingTask.promise;
    try {
      if (id === 'pdf-compress') {
        const out = await PDFDocument.create();
        for (let i = 1; i <= doc.numPages; i++) {
          const page = await doc.getPage(i);
          const original = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: 1.25 });
          if (viewport.width * viewport.height > 64000000) throw new Error('A page is too large to render.');
          const canvas = document.createElement('canvas');
          canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
          await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport, background: '#ffffff' }).promise;
          const jpeg = await canvasBlob(canvas, 'image/jpeg', quality);
          const image = await out.embedJpg(await jpeg.arrayBuffer());
          const target = out.addPage([original.width, original.height]);
          target.drawImage(image, { x: 0, y: 0, width: original.width, height: original.height });
          canvas.width = canvas.height = 0;
        }
        return [{ blob: await pdfBlob(out), name: stem(files[0]) + '-compressed.pdf' }];
      }
      if (id === 'pdf-text') {
        const pages = [];
        for (let i = 1; i <= doc.numPages; i++) {
          const page = await doc.getPage(i);
          const text = await page.getTextContent();
          pages.push(text.items.filter(item => 'str' in item).map(item => item.str + (item.hasEOL ? '\n' : ' ')).join(''));
        }
        return [{ blob: new Blob([pages.join('\n\n')], { type: 'text/plain;charset=utf-8' }), name: stem(files[0]) + '.txt' }];
      }
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
        await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport }).promise;
        results.push({ blob: await canvasBlob(canvas, 'image/png'), name: `${stem(files[0])}-page-${i}.png` });
        canvas.width = canvas.height = 0;
      }
    } finally { await loadingTask.destroy(); }
    return results;
  }
  if (id === 'image-convert' || id === 'image-resize' || id === 'image-compress') {
    const quality = id === 'image-compress' ? Number(root.querySelector('#quality').value) / 100 : 0.9;
    if (quality < 0.1 || quality > 0.95 || !Number.isFinite(quality)) throw new Error('Enter a quality from 10 to 95.');
    const format = id === 'image-convert' ? root.querySelector('#format').value : 'png';
    const width = id === 'image-resize' ? Number(root.querySelector('#width').value) : 0;
    if (id === 'image-resize' && (!Number.isInteger(width) || width < 1 || width > 8192)) throw new Error('Enter a width from 1 to 8192.');
    for (const file of files) {
      const bitmap = await createImageBitmap(file);
      try {
        const outputFormat = id === 'image-compress' ? (/\.webp$/i.test(file.name) ? 'webp' : 'jpeg') : format;
        const canvas = document.createElement('canvas');
        canvas.width = width || bitmap.width;
        canvas.height = Math.max(1, Math.round(bitmap.height * canvas.width / bitmap.width));
        if (canvas.height > 16384 || canvas.width * canvas.height > 64000000) throw new Error('Image dimensions are too large.');
        const ctx = canvas.getContext('2d');
        if (outputFormat === 'jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const blob = await canvasBlob(canvas, 'image/' + outputFormat, quality);
        if (blob.type !== 'image/' + outputFormat) throw new Error('This browser does not support the selected format.');
        results.push({ blob, name: stem(file) + (width ? '-resized' : id === 'image-compress' ? '-compressed' : '') + '.' + (outputFormat === 'jpeg' ? 'jpg' : outputFormat) });
      } finally { bitmap.close(); }
    }
    return results;
  }
  throw new Error('Unknown tool.');
}
function canvasBlob(canvas, type, quality = 0.9) {
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Image export failed.')), type, quality));
}
function parseCsv(text, delimiter = ',') {
  const rows = []; let row = [], field = '', quoted = false, started = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"' && !started) { quoted = true; started = true; }
    else if (c === delimiter) { row.push(field); field = ''; started = false; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = ''; started = false;
    } else { field += c; started = true; }
  }
  if (quoted) throw new Error('CSV contains an unclosed quoted field.');
  if (started || row.length) { row.push(field); rows.push(row); }
  return rows;
}
function openUnits(t, content, embedded = false) {
  const units = {
    Length: { Meter: 1, Kilometer: 1000, Centimeter: .01, Millimeter: .001, Inch: .0254, Foot: .3048, Yard: .9144, Mile: 1609.344 },
    Weight: { Gram: 1, Kilogram: 1000, Milligram: .001, Ounce: 28.349523125, Pound: 453.59237, Tonne: 1000000 },
    Volume: { Milliliter: 1, Liter: 1000, 'US teaspoon': 4.92892159375, 'US tablespoon': 14.78676478125, 'US cup': 236.5882365, 'US gallon': 3785.411784 },
    Temperature: { Celsius: 1, Fahrenheit: 1, Kelvin: 1 },
    Time: { Second: 1, Minute: 60, Hour: 3600, Day: 86400, Week: 604800 },
    Area: { 'Square meter': 1, 'Square kilometer': 1000000, 'Square foot': .09290304, Acre: 4046.8564224, Hectare: 10000 },
    Speed: { 'Meters per second': 1, 'Kilometers per hour': 1 / 3.6, 'Miles per hour': .44704 }
    ,Storage: { 'Byte (B)': 1, 'Kilobyte (KB)': 1000, 'Megabyte (MB)': 1000000, 'Gigabyte (GB)': 1000000000,
      'Terabyte (TB)': 1000000000000, 'Petabyte (PB)': 1000000000000000, 'Kibibyte (KiB)': 1024,
      'Mebibyte (MiB)': 1048576, 'Gibibyte (GiB)': 1073741824, 'Tebibyte (TiB)': 1099511627776,
      'Bit (b)': .125, 'Kilobit (kb)': 125, 'Megabit (Mb)': 125000, 'Gigabit (Gb)': 125000000 }
    , 'Data rate': { 'Bits per second': 1, 'Kilobits per second': 1000, 'Megabits per second': 1000000,
      'Gigabits per second': 1000000000, 'Bytes per second': 8, 'Megabytes per second': 8000000 }
  };
  content.innerHTML = `<div class="dialog-head"><span class="tool-icon ${t.color}">${icon(t.icon, 25)}</span><button class="close" aria-label="Close">${icon('close', 20)}</button></div>
    <h2>Unit Converter</h2><p class="dialog-desc">Convert common measurements instantly.</p>
    <div class="unit-fields">
      <label>Measurement <select id="unit-type"></select></label>
      <label>Value <input id="unit-value" type="number" step="any" value="1"></label>
      <label>From <select id="unit-from"></select></label>
      <label>To <select id="unit-to"></select></label>
      <output class="unit-result" aria-live="polite"></output>
    </div>`;
  const type = content.querySelector('#unit-type');
  const from = content.querySelector('#unit-from');
  const to = content.querySelector('#unit-to');
  const value = content.querySelector('#unit-value');
  const output = content.querySelector('output');
  function fill(select, names) {
    select.replaceChildren(...names.map(name => { const option = document.createElement('option'); option.value = name; option.textContent = name; return option; }));
  }
  function convert() {
    const n = value.valueAsNumber;
    if (!Number.isFinite(n)) { output.textContent = 'Enter a number.'; return; }
    let result;
    if (type.value === 'Temperature') {
      const c = from.value === 'Fahrenheit' ? (n - 32) * 5 / 9 : from.value === 'Kelvin' ? n - 273.15 : n;
      result = to.value === 'Fahrenheit' ? c * 9 / 5 + 32 : to.value === 'Kelvin' ? c + 273.15 : c;
    } else result = n * units[type.value][from.value] / units[type.value][to.value];
    output.textContent = Number.isFinite(result) ? `${n} ${from.value} = ${new Intl.NumberFormat(undefined, { maximumSignificantDigits: 10 }).format(result)} ${to.value}` : 'Result is out of range.';
  }
  function changeType() {
    const names = Object.keys(units[type.value]); fill(from, names); fill(to, names); to.selectedIndex = 1; convert();
  }
  fill(type, Object.keys(units)); changeType();
  type.onchange = changeType; from.onchange = to.onchange = value.oninput = convert;
  if (embedded) {
    content.querySelector('.dialog-head').remove();
  } else {
    content.querySelector('.close').onclick = () => dialog.close();
    dialog.showModal();
  }
}
const workspace = document.querySelector('#workspace');
function showSection() {
  const filePanel = document.querySelector('#file-panel');
  const isFile = section === 'File Converter';
  filePanel.hidden = !isFile;
  workspace.hidden = isFile;
  const enter = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const panel = isFile ? filePanel : workspace;
    if (!panel.animate || !panel.getAnimations) return;
    panel.getAnimations().forEach(animation => animation.cancel());
    panel.animate([
      { opacity: 0, transform: 'translateY(8px)' },
      { opacity: 1, transform: 'translateY(0)' }
    ], { duration: 230, easing: 'cubic-bezier(.2,.7,.2,1)' });
  };
  if (isFile) { enter(); return; }
  workspace.className = 'workspace';
  workspace.replaceChildren();
  if (section === 'Calculator' || section === 'Scientific Calculator') {
    mountCalculator(workspace, section === 'Scientific Calculator');
  } else if (section === 'Unit Converter') {
    workspace.className = 'workspace unit-workspace';
    openUnits(tools.find(t => t.id === 'units'), workspace, true);
    workspace.querySelector('h2').textContent = 'Unit Converter';
  } else if (section === 'Notes') {
    mountNotes(workspace);
  }
  enter();
}
showSection();
render();
initMotion();
