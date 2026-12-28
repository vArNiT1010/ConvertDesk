const { app, BrowserWindow, protocol } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');
const smokeTest = process.argv.includes('--smoke-test');
if (smokeTest) {
  const dir = path.join(app.getPath('temp'), 'convertdesk-smoke-' + process.pid);
  require('node:fs').mkdirSync(dir, { recursive: true });
  app.setPath('userData', dir);
}

protocol.registerSchemesAsPrivileged([{ scheme: 'convertdesk', privileges: {
  standard: true, secure: true, supportFetchAPI: true, corsEnabled: true
} }]);

const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json',
  '.wasm': 'application/wasm'
};
async function createWindow() {
  const window = new BrowserWindow({
    width: 1280, height: 850, minWidth: 360, minHeight: 500,
    ...(process.platform === 'darwin' ? { titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 18, y: 25 } } : {}),
    show: !smokeTest, title: 'ConvertDesk', icon: path.join(app.getAppPath(), 'dist', 'icons', 'icon-512.png')
  });
  await window.loadURL('convertdesk://app/');
  return window;
}
app.whenReady().then(async () => {
  protocol.handle('convertdesk', async request => {
    const pathname = decodeURIComponent(new URL(request.url).pathname);
    const root = path.join(app.getAppPath(), 'dist');
    const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(root + path.sep)) return new Response('Not found', { status: 404 });
    try {
      const data = await fs.readFile(file);
      return new Response(data, { headers: { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' } });
    } catch { return new Response('Not found', { status: 404 }); }
  });
  const { session } = require('electron');
  session.defaultSession.on('will-download', (_event, item) => {
    item.setSaveDialogOptions({ defaultPath: item.getFilename() });
  });
  const window = await createWindow();
  if (smokeTest) {
    try {
      const checks = await require('./smoke.cjs')(window);
      console.log('ConvertDesk smoke test:', JSON.stringify(checks));
      app.exit(0);
    } catch (error) { console.error(error); app.exit(1); }
    return;
  }
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
