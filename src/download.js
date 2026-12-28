import { Capacitor } from '@capacitor/core';

export const isAndroidApp = () => Capacitor.getPlatform() === 'android';
export async function shareFile(blob, name) {
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([
    import('@capacitor/filesystem'), import('@capacitor/share')
  ]);
  const data = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  const safe = name.replace(/[\\/:*?"<>|]/g, '_');
  const file = await Filesystem.writeFile({
    path: 'exports/' + Date.now() + '-' + safe, data, directory: Directory.Cache, recursive: true
  });
  await Share.share({ title: 'Save or share file', url: file.uri, dialogTitle: 'Save or share file' });
}
export function downloadBlob(blob, name) {
  if (isAndroidApp()) return shareFile(blob, name);
  const url = URL.createObjectURL(blob), link = document.createElement('a');
  link.href = url; link.download = name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return Promise.resolve();
}
