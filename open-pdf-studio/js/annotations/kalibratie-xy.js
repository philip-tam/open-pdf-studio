// De stappen van "Kalibreren per as" buiten de muis om: de maat vragen, vragen
// of de andere as ook moet, en de schaal toepassen (kalibratie-xy-tool).

import { openDialog } from '../solid/stores/dialogStore.js';
import { showConfirm } from '../ui/chrome/confirm-dialog.js';
import { showMessage } from '../solid/stores/dialogStore.js';
import i18next from '../i18n/config.js';
import { schaalUitAssen, schaalMetTweedeAs, isAnisotroop } from './schaal-xy.js';
import { schaalBronOpPunt } from './schaal-op-punt.js';
import { pixelsPerUnitFor } from './scale-region-scale.js';
import { cloneAnnotation } from './factory.js';
import { recalculateAllMeasurements, saveDocumentScale, formatMeasurement } from './measurement.js';
import { recordBulkModify, recordMeasureScale, beginUndoTransaction, endUndoTransaction } from '../core/undo-manager.js';

const t = (sleutel, opties) => i18next.t(`dialogs:calibrateXy.${sleutel}`, opties);

/**
 * Vraagt de echte maat van een getraceerde lijn.
 * @returns {Promise<{waarde:number, eenheid:string}|null>} null als de gebruiker annuleert
 */
export function vraagAsMaat(as, punten) {
  return new Promise((resolve) => {
    openDialog('calibrate-xy', { as, punten, resolve });
  });
}

/** Vraagt of ook de andere as gekalibreerd moet worden. */
export function vraagOokAndereAs(gedaan, andere) {
  return showConfirm({
    title: t('title'),
    message: t('askOther', {
      done: t(gedaan === 'x' ? 'axisX' : 'axisY'),
      other: t(andere === 'x' ? 'axisX' : 'axisY'),
    }),
  });
}

const MEETSOORTEN = ['measureDistance', 'measureArea', 'measurePerimeter', 'measureAngle'];

// Zet de documentschaal en herberekent alle metingen: één ongedaan-maken-stap.
function zetDocumentSchaal(doc, nieuw) {
  const oud = doc.measureScale == null ? doc.measureScale : JSON.parse(JSON.stringify(doc.measureScale));
  const metingen = doc.annotations.filter((a) => MEETSOORTEN.includes(a.type));
  const origineel = metingen.map((a) => cloneAnnotation(a));
  beginUndoTransaction();
  doc.measureScale = nieuw;
  saveDocumentScale(doc);
  recalculateAllMeasurements();
  recordBulkModify(metingen, origineel);
  recordMeasureScale(oud, nieuw);
  endUndoTransaction();
}

function meldResultaat(nieuw) {
  const maat = (ppu) => formatMeasurement({ value: 100 / ppu, unit: nieuw.unit });
  showMessage(isAnisotroop(nieuw)
    ? t('doneBoth', { x: maat(nieuw.pixelsPerUnit), y: maat(nieuw.pixelsPerUnitY) })
    : t('doneOne', { x: maat(nieuw.pixelsPerUnit) }));
}

/**
 * Zet de documentschaal uit de gemeten assen, herberekent alle metingen en
 * meldt het resultaat.
 */
export async function pasKalibratieToe(doc, gemeten) {
  if (!doc) return false;
  const nieuw = schaalUitAssen(gemeten);
  if (!nieuw) {
    showMessage(t('failed'));
    return false;
  }
  zetDocumentSchaal(doc, nieuw);
  meldResultaat(nieuw);
  return true;
}

/**
 * De schaal die op `punt` geldt als basis voor de tweede as, of de reden
 * waarom die niet aan te vullen is: 'none' (nog niet gekalibreerd) of 'other'
 * (een schaalgebied, schaalbalk, viewport of paginaschaal gaat daar voor).
 */
export function basisVoorTweedeAs(doc, page, punt) {
  const bron = schaalBronOpPunt(doc, page, punt.x, punt.y, pixelsPerUnitFor);
  if (!bron) return { reden: 'none' };
  const document = bron.method === 'document' && !bron.bron?.page;
  if (!document && bron.method !== 'pdfViewport') return { reden: 'other' };
  const override = bron.method === 'pdfViewport' || doc.measureScale?.overridePdfScale === true;
  return { basis: bron, override };
}

/** Kalibreert de tweede as bovenop de schaal die al gold. */
export function pasTweedeAsToe(doc, { basis, override }, as, meting) {
  const nieuw = doc && schaalMetTweedeAs(basis, as, meting);
  if (!nieuw) {
    showMessage(t('failed'));
    return false;
  }
  if (override) nieuw.overridePdfScale = true;
  zetDocumentSchaal(doc, nieuw);
  meldResultaat(nieuw);
  return true;
}
