const formats = {
  json: ['JSON', '.json'], yaml: ['YAML', '.yaml,.yml'], xml: ['XML', '.xml'],
  csv: ['CSV', '.csv'], tsv: ['TSV', '.tsv'], md: ['Markdown', '.md,.markdown'],
  html: ['HTML', '.html,.htm'], txt: ['Text', '.txt'], docx: ['Word', '.docx'],
  xlsx: ['Excel', '.xlsx'], pdf: ['PDF', '.pdf'], jpg: ['JPG', '.jpg,.jpeg'],
  png: ['PNG', '.png'], webp: ['WebP', '.webp'], bmp: ['BMP', '.bmp'], ico: ['ICO', '.ico'],
  wav: ['WAV', '.wav'], mp3: ['MP3', '.mp3'], audio: ['Audio', '.wav,.mp3,.m4a,.aac,.ogg,.flac,.webm'],
  zip: ['ZIP', '.zip'], any: ['Files', '*']
};
const groups = [
  ['Data', 'json:yaml yaml:json json:xml xml:json csv:tsv tsv:csv tsv:json json:tsv yaml:csv csv:yaml yaml:tsv tsv:yaml xml:yaml yaml:xml'],
  ['Document', 'md:html html:md md:txt html:txt txt:html docx:txt docx:html docx:pdf docx:md html:pdf md:pdf'],
  ['Data', 'xlsx:csv xlsx:tsv xlsx:json csv:xlsx tsv:xlsx json:xlsx xlsx:html'],
  ['Image', 'jpg:png png:jpg jpg:webp png:webp webp:png webp:jpg png:bmp jpg:ico png:ico webp:ico bmp:png bmp:jpg bmp:webp'],
  ['Audio', 'audio:wav audio:mp3'],
  ['Archive', 'any:zip zip:any']
];
export const extraTools = groups.flatMap(([category, pairs]) => pairs.split(' ').map(pair => {
  const [from, to] = pair.split(':');
  const name = formats[from][0] + ' to ' + formats[to][0];
  const detail = from === 'xlsx' ? 'Convert the first worksheet.' :
    to === 'xlsx' ? 'Create an Excel workbook.' :
    from === 'docx' ? (to === 'html' || to === 'md' ? 'Convert document content with basic formatting.' : 'Extract document text into the new format.') :
    to === 'pdf' ? 'Create a text-based PDF. Complex layout is not preserved.' :
    from === 'audio' ? 'Decode supported audio in your browser.' :
    from === 'any' ? 'Package selected files into a ZIP archive.' :
    from === 'zip' ? 'Extract files from a ZIP archive.' :
    category === 'Image' ? 'Convert an image to ' + formats[to][0] + '.' :
    'Convert ' + formats[from][0] + ' content to ' + formats[to][0] + '.';
  return { id: 'extra-' + from + '-' + to, name, desc: detail, icon: category === 'Image' ? 'image' : category === 'Audio' ? 'swap' : 'file',
    color: ({ Data: 'mint', Document: 'violet', Image: 'blue', Audio: 'rose', Archive: 'amber' })[category],
    category, accept: formats[from][1], multiple: from === 'any', from, to };
}));

const baseName = name => name.replace(/\.[^.]+$/, '');
const asBlob = (text, type) => new Blob([text], { type });
const escapeHtml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function htmlText(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script,style').forEach(n => n.remove());
  doc.querySelectorAll('br').forEach(n => n.replaceWith('\n'));
  doc.querySelectorAll('p,div,li,h1,h2,h3,h4,h5,h6,tr').forEach(n => n.append('\n'));
  return (doc.body.textContent || '').replace(/\n{3,}/g, '\n\n').trim();
}
function readXml(text) {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('Invalid XML.');
  function read(el) {
    const children = [...el.children];
    const attrs = Object.fromEntries([...el.attributes].map(a => [a.name, a.value]));
    if (!children.length && !Object.keys(attrs).length) return el.textContent;
    const obj = {};
    if (Object.keys(attrs).length) obj['@attributes'] = attrs;
    const text = [...el.childNodes].filter(n => n.nodeType === 3 || n.nodeType === 4).map(n => n.textContent).join('').trim();
    if (text) obj['#text'] = text;
    for (const child of children) {
      const key = child.tagName, value = read(child);
      if (Object.hasOwn(obj, key)) obj[key] = Array.isArray(obj[key]) ? [...obj[key], value] : [obj[key], value];
      else Object.defineProperty(obj, key, { value, enumerable: true, writable: true, configurable: true });
    }
    return obj;
  }
  return { [doc.documentElement.tagName]: read(doc.documentElement) };
}
function writeXml(value) {
  const doc = document.implementation.createDocument(null, '', null);
  function add(parent, key, val) {
    if (!/^[A-Za-z_][\w.-]*$/.test(key)) throw new Error('Invalid XML element name: ' + key);
    if (Array.isArray(val)) { val.forEach(v => add(parent, key, v)); return; }
    const el = doc.createElement(key); parent.appendChild(el);
    if (val && typeof val === 'object') {
      for (const [k, v] of Object.entries(val)) {
        if (k === '@attributes') { for (const [a, b] of Object.entries(v)) el.setAttribute(a, String(b)); }
        else if (k === '#text') el.appendChild(doc.createTextNode(String(v)));
        else add(el, k, v);
      }
    } else if (val != null) el.textContent = String(val);
  }
  const entries = value && !Array.isArray(value) && typeof value === 'object' ? Object.entries(value) : [];
  if (entries.length === 1 && !Array.isArray(entries[0][1])) add(doc, entries[0][0], entries[0][1]);
  else add(doc, 'root', Array.isArray(value) ? { item: value } : value);
  return '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(doc);
}
function rowsToRecords(rows) {
  if (!rows.length) return [];
  const headers = rows[0].map(String);
  if (headers.some(h => !h) || new Set(headers).size !== headers.length) throw new Error('Column names must be unique and nonempty.');
  return rows.slice(1).map(row => {
    if (row.length > headers.length) throw new Error('A row has more fields than the header.');
    return Object.fromEntries(headers.map((h, i) => [h, row[i] ?? '']));
  });
}
function toRows(value) {
  if (!Array.isArray(value)) throw new Error('Provide an array of records or rows.');
  if (value.every(Array.isArray)) return value;
  if (value.some(v => !v || typeof v !== 'object' || Array.isArray(v))) throw new Error('Provide an array of records or rows.');
  const keys = [...new Set(value.flatMap(v => Object.keys(v)))];
  return [keys, ...value.map(v => keys.map(k => v[k] ?? ''))];
}
function cellText(v) { return v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); }
function writeDelimited(rows, delimiter) {
  return rows.map(row => row.map(v => '"' + cellText(v).replace(/"/g, '""') + '"').join(delimiter)).join('\r\n');
}
async function readWorkbook(file) {
  const module = await import('exceljs');
  const Excel = module.default || module;
  const book = new Excel.Workbook();
  await book.xlsx.load(await file.arrayBuffer());
  const sheet = book.worksheets[0];
  if (!sheet) throw new Error('The workbook has no worksheets.');
  const rows = [];
  for (let i = 1; i <= sheet.rowCount; i++) {
    const row = sheet.getRow(i), cells = [];
    for (let j = 1; j <= sheet.columnCount; j++) {
      let v = row.getCell(j).value;
      if (v instanceof Date) v = v.toISOString();
      else if (v && typeof v === 'object') v = v.result ?? v.text ?? v.richText?.map(x => x.text).join('') ?? '';
      cells.push(v ?? '');
    }
    rows.push(cells);
  }
  return rows;
}
async function writeWorkbook(rows) {
  const module = await import('exceljs');
  const Excel = module.default || module;
  const book = new Excel.Workbook(), sheet = book.addWorksheet('Sheet1');
  rows.forEach(row => sheet.addRow(row.map(v => typeof v === 'object' && v !== null ? JSON.stringify(v) : v)));
  return new Blob([await book.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
async function textPdf(text) {
  const { PDFDocument, StandardFonts } = await import('pdf-lib');
  const pdf = await PDFDocument.create(), font = await pdf.embedFont(StandardFonts.Helvetica);
  let page, y;
  function next() { page = pdf.addPage([595, 842]); y = 790; }
  function line(s) { if (y < 45) next(); page.drawText(s, { x: 45, y, size: 11, font }); y -= 15; }
  next();
  for (const raw of text.replace(/[^\x20-\x7e\n\r]/g, '?').split(/\r?\n/)) {
    let part = '';
    for (const c of raw) { if (font.widthOfTextAtSize(part + c, 11) > 505) { line(part); part = ''; } part += c; }
    line(part);
  }
  return new Blob([await pdf.save()], { type: 'application/pdf' });
}
async function imageFile(file, format) {
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    if (format === 'ico') {
      const scale = Math.min(1, 256 / bitmap.width, 256 / bitmap.height);
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    } else { canvas.width = bitmap.width; canvas.height = bitmap.height; }
    if (canvas.width * canvas.height > 64000000) throw new Error('Image is too large.');
    const ctx = canvas.getContext('2d');
    if (format === 'jpg' || format === 'bmp') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    if (format === 'bmp') {
      const { width: w, height: h } = canvas, pixels = ctx.getImageData(0, 0, w, h).data;
      const stride = (w * 3 + 3) & ~3, buffer = new ArrayBuffer(54 + stride * h), view = new DataView(buffer);
      view.setUint16(0, 0x4d42, true); view.setUint32(2, buffer.byteLength, true); view.setUint32(10, 54, true);
      view.setUint32(14, 40, true); view.setInt32(18, w, true); view.setInt32(22, h, true);
      view.setUint16(26, 1, true); view.setUint16(28, 24, true); view.setUint32(34, stride * h, true);
      const bytes = new Uint8Array(buffer);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const src = (y * w + x) * 4, dst = 54 + (h - 1 - y) * stride + x * 3;
        bytes[dst] = pixels[src + 2]; bytes[dst + 1] = pixels[src + 1]; bytes[dst + 2] = pixels[src];
      }
      return new Blob([buffer], { type: 'image/bmp' });
    }
    const type = format === 'jpg' ? 'image/jpeg' : format === 'ico' ? 'image/png' : 'image/' + format;
    const blob = await new Promise((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('Image export failed.')), type, .9));
    if (blob.type !== type) throw new Error('This image format is unavailable in your browser.');
    if (format !== 'ico') return blob;
    const header = new ArrayBuffer(22), v = new DataView(header);
    v.setUint16(2, 1, true); v.setUint16(4, 1, true);
    v.setUint8(6, canvas.width === 256 ? 0 : canvas.width); v.setUint8(7, canvas.height === 256 ? 0 : canvas.height);
    v.setUint16(10, 1, true); v.setUint16(12, 32, true); v.setUint32(14, blob.size, true); v.setUint32(18, 22, true);
    return new Blob([header, blob], { type: 'image/x-icon' });
  } finally { bitmap.close(); }
}
async function audioFile(file, format) {
  const context = new AudioContext({ sampleRate: 44100 });
  let audio;
  try { audio = await context.decodeAudioData(await file.arrayBuffer()); }
  finally { await context.close(); }
  const channels = Math.min(2, audio.numberOfChannels), rate = audio.sampleRate, length = audio.length;
  const samples = Array.from({ length: channels }, (_, i) => audio.getChannelData(i));
  const pcm = x => Math.max(-32768, Math.min(32767, Math.round(x * (x < 0 ? 32768 : 32767))));
  if (format === 'mp3') {
    const { Mp3Encoder } = await import('@breezystack/lamejs');
    const encoder = new Mp3Encoder(channels, rate, 128), chunks = [];
    for (let i = 0; i < length; i += 1152) {
      const blocks = samples.map(s => Int16Array.from(s.subarray(i, i + 1152), pcm));
      const chunk = channels === 1 ? encoder.encodeBuffer(blocks[0]) : encoder.encodeBuffer(blocks[0], blocks[1]);
      if (chunk.length) chunks.push(new Uint8Array(chunk));
    }
    chunks.push(new Uint8Array(encoder.flush()));
    return new Blob(chunks, { type: 'audio/mpeg' });
  }
  const buffer = new ArrayBuffer(44 + length * channels * 2), view = new DataView(buffer);
  function str(offset, s) { for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i)); }
  str(0, 'RIFF'); view.setUint32(4, buffer.byteLength - 8, true); str(8, 'WAVE'); str(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, channels, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * channels * 2, true);
  view.setUint16(32, channels * 2, true); view.setUint16(34, 16, true); str(36, 'data'); view.setUint32(40, buffer.byteLength - 44, true);
  let offset = 44;
  for (let i = 0; i < length; i++) for (let ch = 0; ch < channels; ch++) { view.setInt16(offset, pcm(samples[ch][i]), true); offset += 2; }
  return new Blob([buffer], { type: 'audio/wav' });
}
export async function processExtra(tool, files, parseCsv) {
  const { from, to } = tool, file = files[0], name = baseName(file.name) + '.' + to;
  const result = blob => [{ blob, name }];
  if (from === 'any') {
    const { default: JSZip } = await import('jszip');
    const zip = new JSZip();
    files.forEach(f => {
      let name = f.name, i = 2;
      while (zip.file(name)) { name = i++ + '-' + f.name; }
      zip.file(name, f);
    });
    return [{ blob: await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' }), name: 'files.zip' }];
  }
  if (from === 'zip') {
    const { default: JSZip } = await import('jszip');
    const zip = await JSZip.loadAsync(await file.arrayBuffer());
    const entries = Object.values(zip.files).filter(f => !f.dir);
    if (!entries.length) throw new Error('The archive has no files.');
    return Promise.all(entries.map(async entry => ({ blob: await entry.async('blob'), name: entry.name.split('/').pop() || 'file' })));
  }
  if (from === 'audio') return result(await audioFile(file, to));
  if (['jpg','png','webp','bmp'].includes(from)) return result(await imageFile(file, to));
  if (from === 'docx') {
    const module = await import('mammoth/mammoth.browser.js');
    const mammoth = module.default || module;
    const input = { arrayBuffer: await file.arrayBuffer() };
    if (to === 'html' || to === 'md') {
      const { value } = await mammoth.convertToHtml(input);
      if (to === 'md') {
        const { default: Turndown } = await import('turndown');
        return result(asBlob(new Turndown().turndown(value), 'text/markdown'));
      }
      return result(asBlob('<!doctype html><meta charset="utf-8">\n' + value, 'text/html'));
    }
    const { value } = await mammoth.extractRawText(input);
    return result(to === 'pdf' ? await textPdf(value) : asBlob(value, 'text/plain;charset=utf-8'));
  }
  let value;
  if (from === 'xlsx') value = await readWorkbook(file);
  else {
    const text = (await file.text()).replace(/^\uFEFF/, '');
    if (from === 'json') value = JSON.parse(text);
    else if (from === 'yaml') { const yaml = await import('yaml'); value = yaml.parse(text); }
    else if (from === 'xml') value = readXml(text);
    else if (from === 'csv') value = parseCsv(text);
    else if (from === 'tsv') value = parseCsv(text, '\t');
    else if (from === 'md') {
      const { marked } = await import('marked');
      const html = await marked.parse(text);
      if (to === 'pdf') return result(await textPdf(htmlText(html)));
      return result(asBlob(to === 'txt' ? htmlText(html) : '<!doctype html><meta charset="utf-8">\n' + html, to === 'txt' ? 'text/plain' : 'text/html'));
    } else if (from === 'html') {
      if (to === 'pdf') return result(await textPdf(htmlText(text)));
      if (to === 'txt') return result(asBlob(htmlText(text), 'text/plain'));
      const { default: Turndown } = await import('turndown');
      return result(asBlob(new Turndown().turndown(text), 'text/markdown'));
    } else if (from === 'txt') return result(asBlob('<!doctype html><meta charset="utf-8"><pre>' + escapeHtml(text) + '</pre>', 'text/html'));
  }
  if (to === 'json') {
    if (from === 'xlsx' || from === 'tsv') value = rowsToRecords(value);
    return result(asBlob(JSON.stringify(value, null, 2), 'application/json'));
  }
  if (to === 'yaml') {
    const yaml = await import('yaml');
    if (from === 'csv' || from === 'tsv') value = rowsToRecords(value);
    return result(asBlob(yaml.stringify(value), 'application/yaml'));
  }
  if (to === 'xml') return result(asBlob(writeXml(value), 'application/xml'));
  if (to === 'html' && from === 'xlsx') {
    const table = value.map(row => '<tr>' + row.map(cell => '<td>' + escapeHtml(cellText(cell)) + '</td>').join('') + '</tr>').join('\n');
    return result(asBlob('<!doctype html><meta charset="utf-8"><table>' + table + '</table>', 'text/html'));
  }
  let rows;
  if (from === 'xlsx' || from === 'csv' || from === 'tsv') rows = value;
  else rows = toRows(value);
  if (to === 'xlsx') return result(await writeWorkbook(rows));
  if (to === 'csv' || to === 'tsv') return result(asBlob(writeDelimited(rows, to === 'csv' ? ',' : '\t'), 'text/plain;charset=utf-8'));
  throw new Error('Unsupported conversion.');
}
