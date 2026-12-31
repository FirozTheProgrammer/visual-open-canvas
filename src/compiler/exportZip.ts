import JSZip from 'jszip';
import type { ProjectDocument } from '../types/builder';
import { slugifyName } from './compilerShared';
import { compileSiteFiles } from './exportHtml';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Packages all pages (`index.html`, `<slug>.html`, `styles.css`, and `motion.js`)
 * into a ready-to-deploy static site ZIP archive.
 */
export async function exportSiteZip(doc: ProjectDocument): Promise<void> {
  const site = compileSiteFiles(doc);
  const zip = new JSZip();

  for (const page of site.pages) {
    zip.file(page.filename, page.html);
  }
  zip.file('styles.css', site.css);
  if (site.motionJs) {
    zip.file('motion.js', site.motionJs);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const zipName = `${slugifyName(doc.name, 'visual-open-canvas-site')}.zip`;
  triggerDownload(blob, zipName);
}

/**
 * Downloads the full ProjectDocument AST as a portable `.json` file.
 */
export function downloadProjectJson(doc: ProjectDocument): void {
  const json = JSON.stringify(doc, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const filename = `${slugifyName(doc.name, 'visual-open-canvas-project')}.visual-open-canvas.json`;
  triggerDownload(blob, filename);
}
