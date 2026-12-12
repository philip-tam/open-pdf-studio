import assert from 'node:assert/strict';
import test from 'node:test';
import { PDFDocument } from 'pdf-lib';
import { eigenSchalen, schrijfEigenViewports, leesDocumentSchaal } from './schaal-in-pdf.js';

test('een schaal per as komt terug uit het bestand', async () => {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([600, 800]);
  const schaal = { pixelsPerUnit: 2, pixelsPerUnitY: 4, unit: 'm', method: 'calibrate-xy', scaleRatio: 0 };
  schrijfEigenViewports(page, eigenSchalen([], schaal, { width: 600, height: 800 }));
  const terug = leesDocumentSchaal(await PDFDocument.load(await pdf.save()));
  assert.ok(Math.abs(terug.pixelsPerUnit - 2) < 1e-6);
  assert.ok(Math.abs(terug.pixelsPerUnitY - 4) < 1e-6);
});
