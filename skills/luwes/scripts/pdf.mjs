// Prints the text of a PDF, or of a plain text file: node pdf.mjs FILE
import { openAsBlob } from 'node:fs';
import { readFile } from '../../../files.mjs';

try {
  const { text } = await readFile(await openAsBlob(process.argv[2] || ''), Infinity);
  console.log(text);
} catch (e) {
  const why = { locked: 'the PDF has a password', scan: 'the PDF has no text, it is probably a scan and needs OCR' };
  console.error(`Cannot read the file: ${why[e.kind] || e.kind || e.message}.`);
  process.exitCode = 1;
}
