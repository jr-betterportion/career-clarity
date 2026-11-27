/** Saves text as a file from the browser. Nothing leaves the device. */
export function downloadText(filename: string, text: string, type = 'application/json'): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** `career-clarity-backup-2026-11-27.json` */
export const backupFilename = (kind = 'backup', extension = 'json') => `career-clarity-${kind}-${new Date().toISOString().slice(0, 10)}.${extension}`;
