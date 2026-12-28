import { evaluate, formatNumber } from './math.js';
import { downloadBlob } from './download.js';

const calculators = {
  basic: { expression: '', result: '', history: [], memory: 0, degrees: true },
  scientific: { expression: '', result: '', history: [], memory: 0, degrees: true }
};
export function mountCalculator(root, scientific) {
  const state = calculators[scientific ? 'scientific' : 'basic'];
  root.className = 'workspace calculator-workspace';
  root.innerHTML = '<div class="workspace-heading"><div class="eyebrow dark">CALCULATIONS</div><h1>' +
    (scientific ? 'Scientific Calculator' : 'Calculator') + '</h1><p>' +
    (scientific ? 'Functions, powers and trigonometry with keyboard support.' : 'Everyday arithmetic with a calculation history.') +
    '</p></div><div class="calc-layout"><div class="panel calculator">' +
    '<div class="calc-display"><label for="expression">Expression</label><input id="expression" type="text" autocomplete="off" spellcheck="false" placeholder="0"><output id="calc-result" aria-live="polite"></output></div>' +
    (scientific ? '<div class="angle-switch"><button data-angle="deg">DEG</button><button data-angle="rad">RAD</button></div>' : '') +
    '<div class="keypad"></div><p class="hint">Type an expression or use the keys. Press Enter to calculate.</p></div>' +
    '<aside class="panel history"><div class="panel-title"><h2>History</h2><button class="subtle" id="clear-history">Clear</button></div><div id="history-list"></div></aside></div>';
  const input = root.querySelector('#expression');
  const result = root.querySelector('#calc-result');
  const keypad = root.querySelector('.keypad');
  input.value = state.expression;
  const keys = scientific
    ? ['sin','cos','tan','ln','log','asin','acos','atan','sqrt','cbrt','π','e','^','!','(',')','AC','⌫','%','÷','7','8','9','×','4','5','6','−','1','2','3','+','0','.','=','MC','MR','M+','M−']
    : ['AC','⌫','%','÷','7','8','9','×','4','5','6','−','1','2','3','+','(',')','0','.','=','MC','MR','M+','M−'];
  const inserts = { 'π': 'pi', '−': '-', '×': '*', '÷': '/', sqrt: 'sqrt(', cbrt: 'cbrt(', sin: 'sin(', cos: 'cos(', tan: 'tan(', ln: 'ln(', log: 'log(', asin: 'asin(', acos: 'acos(', atan: 'atan(' };
  function preview() {
    state.expression = input.value;
    if (!input.value.trim()) { result.textContent = ''; state.result = ''; return; }
    try { state.result = formatNumber(evaluate(input.value, state.degrees, scientific)); result.textContent = '= ' + state.result; }
    catch { state.result = ''; result.textContent = ''; }
  }
  function history() {
    const list = root.querySelector('#history-list'); list.replaceChildren();
    if (!state.history.length) { const p = document.createElement('p'); p.className = 'muted'; p.textContent = 'Your completed calculations appear here.'; list.append(p); }
    for (const item of state.history) {
      const button = document.createElement('button'); button.className = 'history-item';
      const expr = document.createElement('span'); expr.textContent = item.expression;
      const val = document.createElement('strong'); val.textContent = '= ' + item.result;
      button.append(expr, val); button.onclick = () => { input.value = item.expression; preview(); }; list.append(button);
    }
  }
  function calculate() {
    try {
      const value = formatNumber(evaluate(input.value, state.degrees, scientific));
      state.history.unshift({ expression: input.value, result: value });
      state.history = state.history.slice(0, 50); state.result = value;
      result.textContent = '= ' + value; history();
    } catch (error) { result.textContent = error.message; state.result = ''; }
  }
  function insert(text) {
    input.focus(); input.setRangeText(text, input.selectionStart, input.selectionEnd, 'end'); preview();
  }
  function press(key) {
    if (key === '=') { calculate(); return; }
    if (key === 'AC') { input.value = ''; preview(); return; }
    if (key === '⌫') {
      input.focus(); const start = input.selectionStart, end = input.selectionEnd;
      input.setRangeText('', start === end ? Math.max(0, start - 1) : start, end, 'end'); preview(); return;
    }
    if (key === 'MC') { state.memory = 0; return; }
    if (key === 'MR') { insert(String(state.memory)); return; }
    if (key === 'M+' || key === 'M−') {
      try {
        const value = evaluate(input.value, state.degrees, scientific);
        const next = state.memory + (key === 'M+' ? value : -value);
        if (Number.isFinite(next)) state.memory = next;
      } catch { result.textContent = 'Enter a valid expression first.'; }
      return;
    }
    insert(inserts[key] || key);
  }
  for (const key of keys) {
    const button = document.createElement('button'); button.textContent = key;
    button.className = key === '=' ? 'equals' : ['AC','⌫','MC','MR','M+','M−'].includes(key) ? 'utility-key' : '';
    button.onclick = () => press(key); keypad.append(button);
  }
  function angleButtons() {
    root.querySelectorAll('[data-angle]').forEach(b => {
      const selected = (b.dataset.angle === 'deg') === state.degrees;
      b.classList.toggle('selected', selected); b.setAttribute('aria-pressed', String(selected));
      b.onclick = () => { state.degrees = b.dataset.angle === 'deg'; angleButtons(); preview(); };
    });
  }
  angleButtons();
  input.oninput = preview;
  input.onkeydown = e => { if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); calculate(); } };
  root.querySelector('#clear-history').onclick = () => { state.history = []; history(); };
  preview(); history();
}

const notesKey = 'convertdesk-notes-v1';
let notes = [];
let active = null;
let loaded = false;
function loadNotes() {
  if (loaded) return;
  loaded = true;
  try {
    const data = JSON.parse(localStorage.getItem(notesKey) || '[]');
    if (Array.isArray(data)) notes = data.filter(n => n && typeof n.id === 'string' && typeof n.title === 'string' && typeof n.body === 'string');
  } catch {}
  active = notes[0]?.id || null;
}
function saveNotes() {
  try { localStorage.setItem(notesKey, JSON.stringify(notes)); return true; } catch { return false; }
}
export function mountNotes(root) {
  loadNotes(); root.className = 'workspace notes-workspace';
  root.innerHTML = '<div class="workspace-heading"><div class="eyebrow dark">PERSONAL WORKSPACE</div><h1>Notes</h1><p>Write and organize notes on this device. Export a copy whenever you need it.</p></div>' +
    '<div class="notes-layout"><aside class="panel notes-sidebar"><div class="panel-title"><h2>Notes</h2><button id="new-note" class="primary">+ New</button></div>' +
    '<input id="note-search" type="search" placeholder="Search notes" aria-label="Search notes"><div id="note-list"></div></aside>' +
    '<div class="panel note-editor"><div id="editor-body"></div></div></div>';
  const list = root.querySelector('#note-list');
  const editor = root.querySelector('#editor-body');
  const search = root.querySelector('#note-search');
  function showList() {
    list.replaceChildren();
    const q = search.value.toLowerCase();
    const matches = [...notes].sort((a,b) => b.updated - a.updated).filter(n => (n.title + ' ' + n.body).toLowerCase().includes(q));
    if (!matches.length) { const p = document.createElement('p'); p.className = 'muted'; p.textContent = 'No notes found.'; list.append(p); }
    for (const note of matches) {
      const b = document.createElement('button'); b.className = 'note-item' + (note.id === active ? ' selected' : '');
      const title = document.createElement('strong'); title.textContent = note.title || 'Untitled note';
      const date = document.createElement('span'); date.textContent = new Date(note.updated).toLocaleString();
      b.append(title, date); b.onclick = () => { active = note.id; showList(); showEditor(); }; list.append(b);
    }
  }
  function showEditor() {
    editor.replaceChildren();
    const note = notes.find(n => n.id === active);
    if (!note) { const p = document.createElement('p'); p.className = 'muted'; p.textContent = 'Create a note to start writing.'; editor.append(p); return; }
    editor.innerHTML = '<label class="editor-label">Title<input id="note-title" maxlength="200" placeholder="Note title"></label>' +
      '<label class="editor-label">Content<textarea id="note-content" placeholder="Write your note here…"></textarea></label>' +
      '<div class="editor-actions"><span id="save-status" role="status"></span><button id="export-note" class="subtle">Export .txt</button><button id="delete-note" class="subtle danger">Delete</button></div>';
    const title = editor.querySelector('#note-title'), body = editor.querySelector('#note-content'), status = editor.querySelector('#save-status');
    title.value = note.title; body.value = note.body; status.textContent = 'Saved locally';
    function update() {
      note.title = title.value; note.body = body.value; note.updated = Date.now();
      status.textContent = saveNotes() ? 'Saved locally' : 'Storage unavailable. Export to keep a copy.';
      showList();
    }
    title.oninput = body.oninput = update;
    editor.querySelector('#delete-note').onclick = () => {
      if (!confirm('Delete this note?')) return;
      notes = notes.filter(n => n.id !== note.id); active = notes[0]?.id || null; saveNotes(); showList(); showEditor();
    };
    editor.querySelector('#export-note').onclick = () => {
      const blob = new Blob([note.title + '\n\n' + note.body], { type: 'text/plain;charset=utf-8' });
      downloadBlob(blob, (note.title || 'note').replace(/[\\/:*?"<>|]/g, '_') + '.txt')
        .catch(() => { status.textContent = 'Could not export the note. Try again.'; });
    };
  }
  root.querySelector('#new-note').onclick = () => {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2);
    notes.unshift({ id, title: '', body: '', updated: Date.now() }); active = id; search.value = ''; saveNotes(); showList(); showEditor();
    editor.querySelector('#note-title')?.focus();
  };
  search.oninput = showList; showList(); showEditor();
}
