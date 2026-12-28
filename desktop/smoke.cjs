module.exports = async function smoke(window) {
  return window.webContents.executeJavaScript(`(async () => {
    const check = (ok, message) => { if (!ok) throw new Error(message); };
    const checks = [];
    const generated = new Map();
    const createUrl = URL.createObjectURL.bind(URL);
    URL.createObjectURL = blob => {
      const url = createUrl(blob);
      generated.set(url, blob);
      return url;
    };
    const section = name => {
      const button = [...document.querySelectorAll('[data-section]')].find(b => b.dataset.section === name);
      check(button, 'Missing section: ' + name); button.click();
    };
    check(document.querySelectorAll('[data-section]').length === 5, 'Expected five sections');
    section('Calculator');
    const panel = document.querySelector('.calculator.panel');
    check(panel && getComputedStyle(panel).backgroundImage.includes('linear-gradient'), 'Glass styling missing');
    checks.push('glass styling');
    const input = document.querySelector('#expression');
    input.value = '2+3*4'; input.dispatchEvent(new Event('input'));
    check(document.querySelector('#calc-result').textContent.includes('14'), 'Arithmetic failed');
    checks.push('calculator');
    section('Scientific Calculator');
    const sci = document.querySelector('#expression');
    sci.value = 'sin(30)'; sci.dispatchEvent(new Event('input'));
    check(document.querySelector('#calc-result').textContent.includes('0.5'), 'Scientific calculation failed');
    checks.push('scientific');
    section('Unit Converter');
    check(document.querySelector('#unit-result') || document.querySelector('.unit-result'), 'Unit converter missing');
    const unitType = document.querySelector('#unit-type');
    unitType.value = 'Storage'; unitType.dispatchEvent(new Event('change'));
    const from = document.querySelector('#unit-from'), to = document.querySelector('#unit-to');
    from.value = 'Gigabyte (GB)'; to.value = 'Megabyte (MB)'; to.dispatchEvent(new Event('change'));
    check(document.querySelector('.unit-result').textContent.includes('1,000'), 'Storage conversion failed');
    checks.push('units');
    section('File Converter');
    check(document.querySelectorAll('[data-tool]').length === 64, 'File catalog incomplete');
    document.querySelector('[data-tool]').click();
    check(document.querySelector('dialog').open, 'File dialog did not open');
    document.querySelector('.close').click();
    checks.push('file directory');
    async function convert(id, file) {
      const card = document.querySelector('[data-tool="' + id + '"]');
      check(card, 'Missing converter ' + id); card.click();
      const transfer = new DataTransfer(); transfer.items.add(file);
      const input = document.querySelector('dialog input[type=file]');
      input.files = transfer.files; input.dispatchEvent(new Event('change'));
      document.querySelector('dialog .run').click();
      let link;
      for (let i = 0; i < 500; i++) {
        link = document.querySelector('dialog .results a');
        if (link) break;
        const message = document.querySelector('dialog .results').textContent;
        if (message.startsWith('Could not')) throw new Error(id + ': ' + message);
        await new Promise(resolve => setTimeout(resolve, 30));
      }
      check(link, 'Conversion timed out: ' + id);
      const blob = generated.get(link.href);
      check(blob, 'Missing generated file: ' + id);
      generated.delete(link.href);
      const result = new File([blob], link.download, { type: blob.type });
      document.querySelector('dialog .close').click();
      return result;
    }
    const json = new File(['[{"name":"Ada","value":42}]'], 'sample.json');
    const xlsx = await convert('extra-json-xlsx', json);
    const csv = await convert('extra-xlsx-csv', xlsx);
    check((await csv.text()).includes('Ada'), 'Excel round trip failed');
    checks.push('Excel and CSV conversion');
    const pdf = await convert('text-pdf', new File(['Hello ConvertDesk'], 'sample.txt'));
    const txt = await convert('pdf-text', pdf);
    check((await txt.text()).includes('Hello ConvertDesk'), 'PDF text round trip failed');
    const png = await convert('pdf-images', pdf);
    check(png.size > 100 && png.name.endsWith('.png'), 'PDF image export failed');
    checks.push('PDF conversion');
    const jpg = await convert('extra-png-jpg', png);
    check(jpg.size > 100 && jpg.name.endsWith('.jpg'), 'Image conversion failed');
    checks.push('image conversion');
    section('Notes');
    document.querySelector('#new-note').click();
    check(document.querySelector('#note-content'), 'Note editor missing');
    checks.push('notes');
    const theme = document.querySelector('#theme');
    for (const choice of ['light', 'dark', 'system', 'midnight']) {
      theme.value = choice; theme.dispatchEvent(new Event('change'));
      check(document.documentElement.dataset.theme === choice, 'Theme failed: ' + choice);
      check(localStorage.getItem('convertdesk-theme') === choice, 'Theme preference was not saved');
    }
    checks.push('theme');
    return checks;
  })()`);
};
