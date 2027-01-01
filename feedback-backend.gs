/**
 * Feedback store for "Columbia Heights 2050". Lives inside a Google Sheet.
 * One row per browser; sending again replaces the earlier row.
 * The public results view never includes district, connection or written answers.
 * Requests to raze or keep buildings are public by block only, never by lot.
 * The three District-owned sites are the exception: choices there are public by site.
 */
const SHEET = 'Responses';
const HEAD = ['id', 'received', 'language', 'view_of_draft', 'priorities', 'block_needs', 'district', 'connection', 'plan_json'];
const PRI = ['afford', 'stay', 'family', 'senior', 'parks', 'shops', 'transit', 'scale', 'jobs'];

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(SHEET);
  if (!s) { s = ss.insertSheet(SHEET); s.appendRow(HEAD); s.setFrozenRows(1); }
  return s;
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
// Stops text that starts like a formula from running in the sheet.
function text_(v, n) { const s = String(v == null ? '' : v).slice(0, n); return /^[=+\-@\t\r]/.test(s) ? "'" + s : s; }

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    if (!e.postData || e.postData.contents.length > 45000) return out_({ ok: false, error: 'size' });
    const d = JSON.parse(e.postData.contents);
    if (!/^[\w.-]{6,64}$/.test(d.id || '')) return out_({ ok: false, error: 'id' });
    const ops = (Array.isArray(d.ops) ? d.ops : []).slice(0, 150).filter(o => o && ['pt', 'b', 'g', 'c', 'x', 'h'].includes(o.k));
    const plan = JSON.stringify(ops);
    const draft = Number(d.draft) >= 1 && Number(d.draft) <= 5 ? Math.round(Number(d.draft)) : '';
    const row = ["'" + d.id, new Date(), d.lang === 'es' ? 'es' : 'en', draft,
      (Array.isArray(d.pri) ? d.pri : []).filter(p => PRI.includes(p)).slice(0, 3).join(', '),
      text_(d.need, 1000), text_(d.smd, 8), text_(d.tie, 12), plan];
    lock.waitLock(20000);
    const s = sheet_(), n = s.getLastRow();
    const ids = n > 1 ? s.getRange(2, 1, n - 1, 1).getValues().map(r => String(r[0])) : [];
    const i = ids.indexOf(d.id);
    if (i >= 0) s.getRange(i + 2, 1, 1, row.length).setValues([row]); else s.appendRow(row);
    SpreadsheetApp.flush();
    return out_({ ok: true });
  } catch (err) { return out_({ ok: false, error: 'failed' }); }
  finally { lock.releaseLock(); }
}

function doGet() {
  const s = sheet_(), n = s.getLastRow();
  if (n < 2) return out_({ rows: [] });
  const rows = s.getRange(2, 1, n - 1, HEAD.length).getValues().map(r => {
    let ops = []; try { ops = JSON.parse(r[8]).filter(o => o.k !== 'c')
      .map(o => o.k === 'x' || o.k === 'h' ? Object.assign({ k: o.k, n: o.n, c: (o.ls || []).length }, o.d ? { d: o.d } : {}) : o); } catch (e) {}
    return { draft: Number(r[3]) || 0, pri: String(r[4]).split(', ').filter(String), ops: ops };
  });
  return out_({ rows: rows });
}
