import { Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { exportZip, importZip, importFiles } from '../core/export';

const stamp = () => new Date().toISOString().slice(0, 10);

/** Share (native) or download (web) every note as a zip of Markdown files. */
export async function exportAll(notes) {
  const bytes = exportZip(notes);
  const name = `leaf-notes-${stamp()}.zip`;
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/zip' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  const { File, Paths } = await import('expo-file-system');
  const Sharing = await import('expo-sharing');
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  await file.write(bytes);
  await Sharing.shareAsync(file.uri, { mimeType: 'application/zip', dialogTitle: 'Export notes' });
}

async function readBytes(asset) {
  if (Platform.OS === 'web') return new Uint8Array(await asset.file.arrayBuffer());
  const { File } = await import('expo-file-system');
  return new File(asset.uri).bytes();
}

/** Pick a Leaf export (.zip) or Markdown files; returns the new notes (duplicates skipped). */
export async function pickImport(existing) {
  const res = await DocumentPicker.getDocumentAsync({ type: ['application/zip', 'text/markdown', 'text/plain', '*/*'], multiple: true, copyToCacheDirectory: true });
  if (res.canceled) return [];
  const out = [];
  for (const asset of res.assets) {
    const bytes = await readBytes(asset);
    if (/\.zip$/i.test(asset.name)) out.push(...importZip(bytes, [...existing, ...out]));
    else out.push(...importFiles([{ name: asset.name, content: new TextDecoder().decode(bytes) }], [...existing, ...out]));
  }
  return out;
}
