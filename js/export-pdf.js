/* ==========================================================================
   CLIGHT OS — Official A4 Spec PDF & Architect Moodboard PDF Exporter
   ========================================================================== */
(function (root) {
  'use strict';

  function printHtmlDocument(title, bodyHtml, landscape) {
    var pageRule = landscape ? '@page { size: A4 landscape; margin: 12mm; }' : '@page { size: A4 portrait; margin: 14mm; }';
    var fullHtml = '<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="UTF-8">' +
      '<title>' + root.CLIGHT.esc(title) + '</title>' +
      '<style>' +
      pageRule +
      '*{box-sizing:border-box;}' +
      'body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Heebo","Assistant","Segoe UI",sans-serif;color:#231f20;background:#fff;line-height:1.45;}' +
      '.num-unit{direction:ltr;unicode-bidi:isolate;white-space:nowrap;display:inline-block;}' +
      '.doc-header{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #231f20;padding-bottom:12px;margin-bottom:18px;}' +
      '.doc-logo{height:44px;object-fit:contain;}' +
      '.doc-meta{text-align:left;font-size:12px;color:#555;}' +
      'h1{margin:0 0 4px;font-size:22px;} h2{margin:18px 0 8px;font-size:16px;border-bottom:1px solid #d8b693;padding-bottom:4px;}' +
      'table{width:100%;border-collapse:collapse;font-size:12px;margin-bottom:14px;}' +
      'thead{display:table-header-group;}' +
      'tr, .room-block, .mood-card, .appendix-box{break-inside:avoid;page-break-inside:avoid;}' +
      'th,td{border:1px solid #e2ddd5;padding:7px 8px;text-align:right;vertical-align:middle;}' +
      'th{background:#f7f5f2;font-weight:700;}' +
      '.thumb{width:42px;height:42px;object-fit:cover;border-radius:6px;border:1px solid #ddd;}' +
      '.mood-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:14px;}' +
      '.mood-card{border:1px solid #e2ddd5;border-radius:10px;padding:10px;background:#fcfbf9;text-align:center;}' +
      '.mood-card img{width:100%;height:110px;object-fit:contain;background:#fff;border-radius:6px;margin-bottom:6px;}' +
      '.swatch-row{display:flex;gap:12px;margin:12px 0;flex-wrap:wrap;}' +
      '.swatch{display:flex;align-items:center;gap:8px;padding:6px 12px;border:1px solid #e2ddd5;border-radius:999px;font-size:12px;}' +
      '.swatch-dot{width:18px;height:18px;border-radius:50%;border:1px solid rgba(0,0,0,0.18);}' +
      '.svg-print-wrap{max-width:520px;margin:10px auto;border:1px solid #e2ddd5;border-radius:8px;padding:6px;}' +
      '.svg-print-wrap svg{width:100%;height:auto;display:block;}' +
      '.footer-notes{margin-top:20px;padding:12px;background:#f7f5f2;border-radius:8px;font-size:12px;border-right:4px solid #d8b693;}' +
      '</style></head><body>' + bodyHtml + '</body></html>';

    // Use hidden iframe so Safari / iOS never gets blocked by popup blockers
    var iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    var doc = iframe.contentWindow.document;
    doc.open();
    doc.write(fullHtml);
    doc.close();

    setTimeout(function () {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      } catch (e) {
        root.CLIGHT.toast('לא ניתן לפתוח חלון הדפסה בדפדפן זה');
      }
      setTimeout(function () {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 2500);
    }, 450);
  }

  function buildConsolidatedBom(proj) {
    var map = {};
    var order = [];
    for (var r = 0; r < proj.rooms.length; r++) {
      var rm = proj.rooms[r];
      for (var i = 0; i < (rm.items || []).length; i++) {
        var it = rm.items[i];
        var key = (it.sku || it.id) + '__' + (it.finish || '');
        if (!map[key]) {
          map[key] = {
            name: it.name,
            sku: it.sku || '',
            finish: it.finish || 'שחור מט',
            unit: it.unitType === 'meter' ? 'מ\'' : 'יח\'',
            qty: 0,
            watt: Number(it.watt) || 0,
            driverType: it.driverType || 'AC_230V',
            imageUrl: it.imageUrl || ''
          };
          order.push(key);
        }
        map[key].qty += Number(it.qty) || 0;
      }
    }
    var list = order.map(function (k) { return map[k]; });
    var extras = Array.isArray(proj.bomExtras) ? proj.bomExtras : [];
    for (var e = 0; e < extras.length; e++) {
      list.push({
        name: extras[e].name,
        sku: extras[e].sku || 'TECH',
        finish: extras[e].note || 'טכני',
        unit: extras[e].unit || 'יח\'',
        qty: extras[e].qty || 1,
        watt: 0,
        driverType: 'TECH',
        imageUrl: ''
      });
    }
    return list;
  }

  function exportMoodboardPdf() {
    var C = root.CLIGHT;
    var proj = C.getActiveProject();
    var agent = C.state.agent;
    var logo = agent.customLogo || root.CLIGHT_LOGO || '';
    var bom = buildConsolidatedBom(proj);
    var finishesSet = {};
    var cardsHtml = '';

    for (var i = 0; i < bom.length; i++) {
      var b = bom[i];
      if (b.driverType === 'TECH') continue;
      finishesSet[b.finish] = true;
      var imgHtml = b.imageUrl ? '<img src="' + C.esc(b.imageUrl) + '" alt="' + C.esc(b.name) + '">' : '<div style="height:110px;display:flex;align-items:center;justify-content:center;background:#f7f5f2;border-radius:6px;margin-bottom:6px;font-size:28px;">💡</div>';
      cardsHtml +=
        '<div class="mood-card">' +
          imgHtml +
          '<div style="font-weight:800;font-size:12px;">' + C.esc(b.name) + '</div>' +
          '<div style="font-size:11px;color:#666;margin-top:2px;">מק"ט: ' + C.numUnit(b.sku, '') + ' • ' + C.esc(b.finish) + '</div>' +
          '<div style="font-size:11px;color:#8a6a44;font-weight:700;margin-top:3px;">כמות: ' + C.numUnit(b.qty, b.unit) + '</div>' +
        '</div>';
    }

    if (!cardsHtml) {
      cardsHtml = '<p>לא נבחרו עדיין גופי תאורה בפרויקט. הוסף מוצרים בתכנון החללים כדי למלא את גיליון ההשראה.</p>';
    }

    var finishSwatches = Object.keys(finishesSet).map(function (f) {
      var col = f.indexOf('שחור') !== -1 ? '#231f20' :
                f.indexOf('לבן') !== -1 ? '#f8f8f8' :
                f.indexOf('שמפניה') !== -1 ? '#d8b693' : '#b8bdc2';
      return '<span class="swatch"><span class="swatch-dot" style="background:' + col + ';"></span>' + C.esc(f) + '</span>';
    }).join('');

    var body =
      '<div class="doc-header">' +
        '<div>' +
          (logo ? '<img class="doc-logo" src="' + logo + '" alt="Logo">' : '') +
          '<h1>גיליון השראה לאדריכל — Moodboard</h1>' +
          '<div style="font-size:13px;color:#666;">פרויקט: <strong>' + C.esc(proj.name) + '</strong>' + (proj.clientName ? ' • לקוח: ' + C.esc(proj.clientName) : '') + '</div>' +
        '</div>' +
        '<div class="doc-meta">' +
          '<div><strong>' + C.esc(agent.name) + '</strong></div>' +
          '<div>' + C.esc(agent.phone) + ' • ' + C.esc(agent.email) + '</div>' +
          '<div>תאריך: ' + C.numUnit(C.formatDate(), '') + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="swatch-row">' +
        '<span class="swatch"><span class="swatch-dot" style="background:#ffcf87;"></span>2700K זהוב חם (אווירה)</span>' +
        '<span class="swatch"><span class="swatch-dot" style="background:#ffe4b5;"></span>3000K חם-טבעי (מגורים)</span>' +
        '<span class="swatch"><span class="swatch-dot" style="background:#f5f8ff;"></span>4000K טבעי נקי (עבודה)</span>' +
        finishSwatches +
      '</div>' +
      '<div class="mood-grid">' + cardsHtml + '</div>' +
      (agent.notes ? '<div class="footer-notes"><strong>הערות:</strong> ' + C.esc(agent.notes) + '</div>' : '');

    printHtmlDocument('CLIGHT Moodboard - ' + proj.name, body, true);
  }

  function exportSpecPdf(includeElectrician) {
    var C = root.CLIGHT;
    var proj = C.getActiveProject();
    var agent = C.state.agent;
    var logo = agent.customLogo || root.CLIGHT_LOGO || '';
    var bom = buildConsolidatedBom(proj);

    var roomsHtml = '';
    var electricalRows = '';

    for (var r = 0; r < proj.rooms.length; r++) {
      var rm = proj.rooms[r];
      var m = C.engine.calcRoomMetrics(rm);
      var rows = '';
      for (var i = 0; i < (rm.items || []).length; i++) {
        var it = rm.items[i];
        var imgCell = it.imageUrl ? '<img class="thumb" src="' + C.esc(it.imageUrl) + '" alt="">' : '💡';
        rows +=
          '<tr>' +
            '<td>' + imgCell + '</td>' +
            '<td><strong>' + C.esc(it.name) + '</strong><br><span style="color:#666;font-size:11px;">מק"ט: ' + C.numUnit(it.sku, '') + '</span></td>' +
            '<td>' + C.esc(it.finish || 'שחור מט') + '</td>' +
            '<td>' + C.numUnit(it.watt || 0, 'W') + ' / ' + C.numUnit(it.lumen || 0, 'lm') + '</td>' +
            '<td>' + C.esc(it.cct || '3000K') + ' • ' + C.esc(it.ip || 'IP20') + '</td>' +
            '<td><strong>' + C.numUnit(it.qty, it.unitType === 'meter' ? 'מ\'' : 'יח\'') + '</strong></td>' +
          '</tr>';

        if (includeElectrician && !it.isPassive && it.driverType && it.driverType !== 'AC_230V') {
          var loadW = C.round1((Number(it.watt) || 0) * (Number(it.qty) || 0));
          var v = it.driverType === 'CV_12V' ? 12 : (it.driverType === 'CV_48V' ? 48 : 24);
          var vd = C.engine.calcVoltageDrop(v, loadW, 6, 1.5);
          electricalRows +=
            '<tr>' +
              '<td>' + C.esc(rm.name) + '</td>' +
              '<td>' + C.esc(it.name) + '</td>' +
              '<td>' + C.esc(it.driverType) + '</td>' +
              '<td>' + C.numUnit(loadW, 'W') + ' (שנאי מומלץ ' + C.numUnit(Math.ceil(loadW * 1.2), 'W') + ')</td>' +
              '<td>כבל ' + C.numUnit(vd.recCable, 'mm²') + ' (מפל מתח ' + C.numUnit(vd.pct, '%') + ')</td>' +
            '</tr>';
        }
      }

      var svgHtml = (root.CLIGHT_SALES && root.CLIGHT_SALES.buildRoomSvg)
        ? '<div class="svg-print-wrap">' + root.CLIGHT_SALES.buildRoomSvg(rm) + '</div>'
        : '';

      roomsHtml +=
        '<div class="room-block">' +
          '<h2>' + C.esc(rm.name) + ' — ' + C.numUnit(rm.length + '×' + rm.width + '×' + rm.height, 'm') +
          ' | ' + C.numUnit(m.avgLux, 'Lux') + ' (יעד ' + C.numUnit(m.targetLux, 'Lux') + ')</h2>' +
          (rows
            ? '<table><thead><tr><th>תמונה</th><th>דגם ומק"ט</th><th>גימור</th><th>הספק / שטף</th><th>גוון / IP</th><th>כמות</th></tr></thead><tbody>' + rows + '</tbody></table>'
            : '<p style="color:#777;font-size:12px;">לא נוספו גופים בחלל זה.</p>') +
          svgHtml +
        '</div>';
    }

    var bomRows = bom.map(function (b, idx) {
      return '<tr>' +
        '<td>' + (idx + 1) + '</td>' +
        '<td><strong>' + C.esc(b.name) + '</strong></td>' +
        '<td>' + C.numUnit(b.sku, '') + '</td>' +
        '<td>' + C.esc(b.finish) + '</td>' +
        '<td><strong>' + C.numUnit(b.qty, b.unit) + '</strong></td>' +
      '</tr>';
    }).join('');

    var appendixHtml = '';
    if (includeElectrician) {
      appendixHtml =
        '<div class="appendix-box">' +
          '<h2>נספח חשמלאי — שנאים, הזנות וכבלים (מבוסס +20% מרווח ביטחון)</h2>' +
          (electricalRows
            ? '<table><thead><tr><th>חלל</th><th>גוף / פס</th><th>שיטת הזנה</th><th>עומס ושנאי מומלץ</th><th>המלצת כבל (6 מ\')</th></tr></thead><tbody>' + electricalRows + '</tbody></table>'
            : '<p style="font-size:12px;color:#555;">כל הגופים בפרויקט הם 230V AC ישיר או שלא הוזנו גופי מתח נמוך.</p>') +
        '</div>';
    }

    var body =
      '<div class="doc-header">' +
        '<div>' +
          (logo ? '<img class="doc-logo" src="' + logo + '" alt="Logo">' : '') +
          '<h1>מפרט תאורה והנדסת ביצוע — CLIGHT LED</h1>' +
          '<div style="font-size:13px;color:#555;">פרויקט: <strong>' + C.esc(proj.name) + '</strong>' + (proj.clientName ? ' • לקוח: ' + C.esc(proj.clientName) : '') + '</div>' +
        '</div>' +
        '<div class="doc-meta">' +
          '<div><strong>' + C.esc(agent.name) + '</strong></div>' +
          '<div>' + C.esc(agent.phone) + ' | ' + C.esc(agent.email) + '</div>' +
          '<div>תאריך: ' + C.numUnit(C.formatDate(), '') + ' • תוקף: ' + C.numUnit(agent.validityDays, 'ימים') + '</div>' +
        '</div>' +
      '</div>' +
      roomsHtml +
      '<div class="room-block">' +
        '<h2>כתב כמויות מרוכז (BOM)</h2>' +
        (bomRows
          ? '<table><thead><tr><th>#</th><th>תיאור פריט</th><th>מק"ט</th><th>גימור / הערה</th><th>כמות כוללת</th></tr></thead><tbody>' + bomRows + '</tbody></table>'
          : '<p style="font-size:12px;color:#666;">כתב הכמויות ריק.</p>') +
      '</div>' +
      appendixHtml +
      (agent.notes ? '<div class="footer-notes"><strong>הערות ותנאים:</strong> ' + C.esc(agent.notes) + '</div>' : '');

    printHtmlDocument('CLIGHT Spec - ' + proj.name, body, false);
  }

  root.CLIGHT_EXPORT = {
    exportMoodboardPdf: exportMoodboardPdf,
    exportSpecPdf: exportSpecPdf,
    buildConsolidatedBom: buildConsolidatedBom
  };
})(typeof window !== 'undefined' ? window : globalThis);
