/* ==========================================================================
   CLIGHT OS — Core State, Engineering Engines & Shell Controller
   ========================================================================== */
(function (root) {
  'use strict';

  var STORAGE_KEY = 'clight_os_v3_state';
  var THEME_KEY = 'clight_os_v3_theme';

  // Standard room presets with Israeli/EN-12464 lighting targets
  var ROOM_PRESETS = {
    living:   { label: 'סלון',        length: 6.0, width: 4.5, height: 2.8, targetLux: 180 },
    kitchen:  { label: 'מטבח',        length: 4.5, width: 3.5, height: 2.7, targetLux: 350 },
    bedroom:  { label: 'חדר שינה',    length: 4.0, width: 3.5, height: 2.7, targetLux: 150 },
    bathroom: { label: 'חדר רחצה',    length: 2.8, width: 2.2, height: 2.6, targetLux: 300 },
    office:   { label: 'משרד',        length: 5.0, width: 4.0, height: 2.8, targetLux: 450 },
    retail:   { label: 'חנות / תצוגה', length: 8.0, width: 5.0, height: 3.2, targetLux: 500 },
    outdoor:  { label: 'חוץ / מרפסת', length: 6.0, width: 3.0, height: 3.0, targetLux: 80  }
  };

  var FINISH_OPTIONS = ['שחור מט', 'לבן', 'שמפניה', 'אלומיניום'];

  // Standard CLIGHT / Field Driver catalog supplement (combined with window.CLIGHT_CATALOG drivers)
  var STANDARD_DRIVERS = [
    { sku: 'CL-CV24-30W',   name: 'CLIGHT Driver 24V 30W Slim IP20',     type: 'CV', voltage: 24, watt: 30,  ma: 0,    vfMin: 24, vfMax: 24, ip: 'IP20', dim: 'ON/OFF' },
    { sku: 'CL-CV24-60W',   name: 'CLIGHT Driver 24V 60W IP20',          type: 'CV', voltage: 24, watt: 60,  ma: 0,    vfMin: 24, vfMax: 24, ip: 'IP20', dim: 'ON/OFF / Triac' },
    { sku: 'CL-CV24-100W',  name: 'CLIGHT Driver 24V 100W IP20',         type: 'CV', voltage: 24, watt: 100, ma: 0,    vfMin: 24, vfMax: 24, ip: 'IP20', dim: 'DALI / 0-10V' },
    { sku: 'CL-CV24-150W',  name: 'CLIGHT Driver 24V 150W IP20',         type: 'CV', voltage: 24, watt: 150, ma: 0,    vfMin: 24, vfMax: 24, ip: 'IP20', dim: 'DALI / 0-10V' },
    { sku: 'CL-CV24-200W',  name: 'CLIGHT Driver 24V 200W IP67',         type: 'CV', voltage: 24, watt: 200, ma: 0,    vfMin: 24, vfMax: 24, ip: 'IP67', dim: 'ON/OFF / DALI' },
    { sku: 'CL-CV24-300W',  name: 'CLIGHT Driver 24V 300W IP67',         type: 'CV', voltage: 24, watt: 300, ma: 0,    vfMin: 24, vfMax: 24, ip: 'IP67', dim: 'ON/OFF' },
    { sku: 'CL-CV12-60W',   name: 'CLIGHT Driver 12V 60W IP20',          type: 'CV', voltage: 12, watt: 60,  ma: 0,    vfMin: 12, vfMax: 12, ip: 'IP20', dim: 'ON/OFF' },
    { sku: 'CL-CV12-100W',  name: 'CLIGHT Driver 12V 100W IP67',         type: 'CV', voltage: 12, watt: 100, ma: 0,    vfMin: 12, vfMax: 12, ip: 'IP67', dim: 'ON/OFF' },
    { sku: 'CL-CV12-150W',  name: 'CLIGHT Driver 12V 150W IP67',         type: 'CV', voltage: 12, watt: 150, ma: 0,    vfMin: 12, vfMax: 12, ip: 'IP67', dim: 'ON/OFF' },
    { sku: '15573',         name: 'CLIGHT DRIVER 48V 100W 15573',        type: 'CV', voltage: 48, watt: 100, ma: 0,    vfMin: 48, vfMax: 48, ip: 'IP20', dim: 'DALI / ON-OFF' },
    { sku: '15671',         name: 'CLIGHT Driver Box 48V 150W 15671',    type: 'CV', voltage: 48, watt: 150, ma: 0,    vfMin: 48, vfMax: 48, ip: 'IP20', dim: 'DALI / ON-OFF' },
    { sku: '15428',         name: 'CLIGHT DRIVER 48V 250W 15428',        type: 'CV', voltage: 48, watt: 250, ma: 0,    vfMin: 48, vfMax: 48, ip: 'IP20', dim: 'DALI / ON-OFF' },
    { sku: 'CL-CC-200-12W', name: 'CLIGHT CC Driver 200mA 20–48V 12W',   type: 'CC', voltage: 0,  watt: 12,  ma: 200,  vfMin: 20, vfMax: 48, ip: 'IP20', dim: 'Triac / DALI' },
    { sku: 'CL-CC-250-15W', name: 'CLIGHT CC Driver 250mA 24–54V 15W',   type: 'CC', voltage: 0,  watt: 15,  ma: 250,  vfMin: 24, vfMax: 54, ip: 'IP20', dim: 'Triac / DALI' },
    { sku: 'CL-CC-300-25W', name: 'CLIGHT CC Driver 300mA 30–85V 25W',   type: 'CC', voltage: 0,  watt: 25,  ma: 300,  vfMin: 30, vfMax: 85, ip: 'IP20', dim: 'Triac / DALI' },
    { sku: 'CL-CC-350-20W', name: 'CLIGHT CC Driver 350mA 18–54V 20W',   type: 'CC', voltage: 0,  watt: 20,  ma: 350,  vfMin: 18, vfMax: 54, ip: 'IP20', dim: 'Triac / DALI / 0-10V' },
    { sku: 'CL-CC-350-40W', name: 'CLIGHT CC Driver 350mA 40–110V 40W',  type: 'CC', voltage: 0,  watt: 40,  ma: 350,  vfMin: 40, vfMax: 110,ip: 'IP20', dim: 'DALI / 0-10V' },
    { sku: 'CL-CC-500-25W', name: 'CLIGHT CC Driver 500mA 18–48V 25W',   type: 'CC', voltage: 0,  watt: 25,  ma: 500,  vfMin: 18, vfMax: 48, ip: 'IP20', dim: 'Triac / DALI' },
    { sku: 'CL-CC-500-45W', name: 'CLIGHT CC Driver 500mA 30–88V 45W',   type: 'CC', voltage: 0,  watt: 45,  ma: 500,  vfMin: 30, vfMax: 88, ip: 'IP20', dim: 'DALI / 0-10V' },
    { sku: 'CL-CC-700-35W', name: 'CLIGHT CC Driver 700mA 18–48V 35W',   type: 'CC', voltage: 0,  watt: 35,  ma: 700,  vfMin: 18, vfMax: 48, ip: 'IP20', dim: 'Triac / DALI' },
    { sku: 'CL-CC-700-50W', name: 'CLIGHT CC Driver 700mA 28–70V 50W',   type: 'CC', voltage: 0,  watt: 50,  ma: 700,  vfMin: 28, vfMax: 70, ip: 'IP20', dim: 'DALI / 0-10V' },
    { sku: 'CL-CC-1050-45W',name: 'CLIGHT CC Driver 1050mA 18–42V 45W',  type: 'CC', voltage: 0,  watt: 45,  ma: 1050, vfMin: 18, vfMax: 42, ip: 'IP20', dim: 'DALI / 0-10V' }
  ];

  // =========================================================================
  // Utility Helpers
  // =========================================================================
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function numUnit(val, unit) {
    var txt = unit ? (String(val) + ' ' + String(unit)) : String(val);
    return '<span dir="ltr" class="num-unit">' + esc(txt) + '</span>';
  }

  function round1(n) { return Math.round((Number(n) || 0) * 10) / 10; }
  function round2(n) { return Math.round((Number(n) || 0) * 100) / 100; }

  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function formatDate(d) {
    var dt = d ? new Date(d) : new Date();
    var dd = String(dt.getDate()).padStart(2, '0');
    var mm = String(dt.getMonth() + 1).padStart(2, '0');
    var yyyy = dt.getFullYear();
    return dd + '/' + mm + '/' + yyyy;
  }

  function getCatalog() {
    return Array.isArray(root.CLIGHT_CATALOG) ? root.CLIGHT_CATALOG : [];
  }

  function getProductById(id) {
    var cat = getCatalog();
    for (var i = 0; i < cat.length; i++) {
      if (cat[i].id === id || cat[i].sku === id) return cat[i];
    }
    return null;
  }

  function imgTag(url, alt, cls) {
    if (url && typeof url === 'string' && url.trim()) {
      return '<img src="' + esc(url) + '" alt="' + esc(alt || '') + '" class="' + esc(cls || 'prod-thumb') + '" loading="lazy" onerror="this.style.display=\'none\'">';
    }
    return '<div class="prod-thumb-placeholder">💡</div>';
  }

  // =========================================================================
  // Pure Engineering Calculation Engines (also testable in Node)
  // =========================================================================
  function calcRoomMetrics(room) {
    var L = Math.max(0.5, Number(room.length) || 4);
    var W = Math.max(0.5, Number(room.width) || 3);
    var H = Math.max(2.0, Number(room.height) || 2.7);
    var area = round2(L * W);
    var targetLux = Math.max(20, Number(room.targetLux) || 200);
    var totalWatts = 0;
    var totalLumens = 0;
    var fixtureCount = 0;

    var items = Array.isArray(room.items) ? room.items : [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var qty = Math.max(0, Number(it.qty) || 0);
      if (!it.isPassive) {
        totalWatts += (Number(it.watt) || 0) * qty;
        totalLumens += (Number(it.lumen) || 0) * qty;
      }
      fixtureCount += (it.unitType === 'meter' ? 1 : qty);
    }

    // Utilization factor & maintenance factor (architectural indoor average ~0.72)
    var ufMf = H > 3.5 ? 0.65 : 0.72;
    var avgLux = area > 0 ? Math.round((totalLumens * ufMf) / area) : 0;
    var ratio = targetLux > 0 ? avgLux / targetLux : 0;
    var status = 'ok';
    var statusText = 'תאורה מאוזנת לפי התקן';
    if (avgLux === 0) {
      status = 'neutral';
      statusText = 'טרם נוספו גופי תאורה';
    } else if (ratio < 0.78) {
      status = 'warn';
      statusText = 'עוצמת אור נמוכה מהיעד';
    } else if (ratio > 1.38) {
      status = 'warn';
      statusText = 'עוצמת אור גבוהה (מומלץ עמעום)';
    }

    return {
      area: area,
      totalWatts: round1(totalWatts),
      totalLumens: Math.round(totalLumens),
      avgLux: avgLux,
      targetLux: targetLux,
      wattsPerSqm: area > 0 ? round1(totalWatts / area) : 0,
      fixtureCount: fixtureCount,
      status: status,
      statusText: statusText
    };
  }

  function calcVoltageDrop(voltage, watts, oneWayMeters, cableMm2) {
    var V = Math.max(1, Number(voltage) || 24);
    var P = Math.max(0, Number(watts) || 0);
    var L = Math.max(0, Number(oneWayMeters) || 0);
    var A = Math.max(0.25, Number(cableMm2) || 1.5);
    var rho = 0.0175; // Copper resistivity Ohm*mm²/m
    var I = P / V;
    var vDrop = (2 * L * I * rho) / A;
    var pct = (vDrop / V) * 100;

    // Recommend minimum standard cable size for <= 3% drop
    var stdSizes = [0.75, 1.0, 1.5, 2.5, 4.0, 6.0, 10.0, 16.0];
    var recCable = stdSizes[stdSizes.length - 1];
    for (var i = 0; i < stdSizes.length; i++) {
      var testDropPct = (((2 * L * I * rho) / stdSizes[i]) / V) * 100;
      if (testDropPct <= 3.0) {
        recCable = stdSizes[i];
        break;
      }
    }

    var status = pct <= 3 ? 'ok' : (pct <= 5 ? 'warn' : 'danger');
    var advice = status === 'ok'
      ? 'מפל מתח תקין — אין ירידת בהירות מורגשת.'
      : (status === 'warn'
        ? 'מפל מתח גבולי (3%–5%) — מומלץ להגדיל חתך כבל ל-' + recCable + ' מ"מ² או לקרב את השנאי.'
        : 'מפל מתח גבוה מדי (>5%)! חובה להגדיל כבל ל-' + recCable + ' מ"מ² או לבצע הזנה משני קצוות / קירוב שנאי.');

    return {
      voltage: V,
      watts: round1(P),
      meters: round1(L),
      cableMm2: A,
      currentA: round2(I),
      vDrop: round2(vDrop),
      pct: round2(pct),
      endVoltage: round2(Math.max(0, V - vDrop)),
      recCable: recCable,
      status: status,
      advice: advice
    };
  }

  // Forward Engine: LED -> Driver
  function calcDriverForLed(params) {
    var mode = params.mode || 'CV'; // 'CV' or 'CC'
    var ipNeed = params.ip || 'IP20';
    var dimNeed = params.dim || 'ON/OFF';

    if (mode === 'CV') {
      var voltage = Number(params.voltage) || 24;
      var wattPerM = Math.max(0.5, Number(params.wattPerM) || 10);
      var meters = Math.max(0.1, Number(params.meters) || 5);
      var cableM = Math.max(0.5, Number(params.cableMeters) || 5);

      var loadW = round1(wattPerM * meters);
      var requiredW = round1(loadW * 1.2); // +20% safety headroom

      var pool = STANDARD_DRIVERS.filter(function (d) { return d.type === 'CV' && d.voltage === voltage; })
        .sort(function (a, b) { return a.watt - b.watt; });

      var maxSingle = pool.length ? pool[pool.length - 1].watt : 250;
      var driverCount = 1;
      var chosen = null;

      for (var i = 0; i < pool.length; i++) {
        if (pool[i].watt >= requiredW) {
          chosen = pool[i];
          break;
        }
      }

      if (!chosen && pool.length) {
        driverCount = Math.ceil(requiredW / maxSingle);
        var perDriverReq = requiredW / driverCount;
        chosen = pool[pool.length - 1];
        for (var j = 0; j < pool.length; j++) {
          if (pool[j].watt >= perDriverReq) {
            chosen = pool[j];
            break;
          }
        }
      }

      var perDriverLoad = round1(loadW / driverCount);
      var vd = calcVoltageDrop(voltage, perDriverLoad, cableM, 1.5);
      var feedNote = (voltage === 12 && meters > 5) || (voltage === 24 && meters > 10)
        ? 'שים לב: אורך הפס עולה על האורך המומלץ להזנה חד-צדדית — יש להזין משני קצוות או לפצל ל-' + Math.ceil(meters / (voltage === 12 ? 5 : 10)) + ' הזנות מקבילות.'
        : 'ניתן להזין מקצה אחד (הקפד על כבל ' + vd.recCable + ' מ"מ² לפחות).';

      return {
        mode: 'CV',
        voltage: voltage,
        loadW: loadW,
        requiredW: requiredW,
        driverCount: driverCount,
        driver: chosen,
        utilizationPct: chosen ? Math.round((perDriverLoad / chosen.watt) * 100) : 0,
        voltageDrop: vd,
        feedNote: feedNote,
        ipNeed: ipNeed,
        dimNeed: dimNeed
      };
    }

    // Constant Current (CC)
    var ma = Math.max(50, Number(params.ma) || 350);
    var qty = Math.max(1, Math.round(Number(params.qty) || 1));
    var vfSingle = Number(params.vfSingle) || 0;
    var wSingle = Number(params.wSingle) || 0;
    if (vfSingle <= 0 && wSingle > 0) {
      vfSingle = round1(wSingle / (ma / 1000));
    }
    if (wSingle <= 0 && vfSingle > 0) {
      wSingle = round1(vfSingle * (ma / 1000));
    }
    if (vfSingle <= 0) { vfSingle = 36; wSingle = round1(36 * (ma / 1000)); }

    var wiring = params.wiring || 'series'; // 'series' recommended for CC
    var totalVf = wiring === 'series' ? round1(vfSingle * qty) : round1(vfSingle);
    var totalMa = wiring === 'series' ? ma : Math.round(ma * qty);
    var totalW = round1(wSingle * qty);
    var requiredW = round1(totalW * 1.2);

    var ccPool = STANDARD_DRIVERS.filter(function (d) {
      return d.type === 'CC' && Math.abs(d.ma - totalMa) / totalMa <= 0.06;
    }).sort(function (a, b) { return a.watt - b.watt; });

    var matched = null;
    for (var k = 0; k < ccPool.length; k++) {
      if (totalVf >= ccPool[k].vfMin && totalVf <= ccPool[k].vfMax && ccPool[k].watt >= totalW) {
        matched = ccPool[k];
        break;
      }
    }

    var splitCount = 1;
    var splitNote = '';
    if (!matched && ccPool.length && wiring === 'series') {
      var best = ccPool[ccPool.length - 1];
      var maxPerDriver = Math.max(1, Math.floor(best.vfMax / vfSingle));
      splitCount = Math.ceil(qty / maxPerDriver);
      matched = best;
      splitNote = 'מתח הטור הכולל (' + totalVf + 'V) חורג מדרייבר יחיד — יש לפצל ל-' + splitCount + ' דרייברים (עד ' + maxPerDriver + ' גופים בטור בכל דרייבר).';
    }

    var parallelWarning = wiring === 'parallel'
      ? 'אזהרה הנדסית: חיבור גופי זרם קבוע (CC) במקביל עלול לגרום לחוסר איזון זרם ושריפת לדים (Thermal Runaway). מומלץ בחום לחבר בטור!'
      : 'חיבור בטור תקני לגופי זרם קבוע — כל הגופים מקבלים בדיוק ' + ma + 'mA.';

    return {
      mode: 'CC',
      ma: ma,
      totalMa: totalMa,
      qty: qty,
      vfSingle: vfSingle,
      wSingle: wSingle,
      totalVf: totalVf,
      totalW: totalW,
      requiredW: requiredW,
      driverCount: splitCount,
      driver: matched,
      wiring: wiring,
      splitNote: splitNote,
      parallelWarning: parallelWarning,
      ipNeed: ipNeed,
      dimNeed: dimNeed
    };
  }

  // Reverse Engine: Driver -> LED (CV & CC)
  function calcLedForDriver(params, catalog) {
    var cat = Array.isArray(catalog) ? catalog : getCatalog();
    var mode = params.mode || 'CV';

    if (mode === 'CV') {
      var voltage = Number(params.voltage) || 24;
      var driverW = Math.max(1, Number(params.watt) || 100);
      var safeW = round1(driverW * 0.8); // 80% safe continuous load
      var customWm = Math.max(0.5, Number(params.customWm) || 10);
      var customMaxMeters = round2(safeW / customWm);
      var targetDt = voltage === 12 ? 'CV_12V' : (voltage === 48 ? 'CV_48V' : 'CV_24V');

      var matches = [];
      for (var i = 0; i < cat.length; i++) {
        var p = cat[i];
        if (p.isPassive || !p.watt || p.watt <= 0) continue;
        if (p.driverType !== targetDt) continue;
        if (p.unitType === 'meter' || p.category === 'פסי לד') {
          var maxM = round2(safeW / p.watt);
          matches.push({
            product: p,
            unitType: 'meter',
            maxMeters: maxM,
            maxUnits: 0,
            wattPerUnit: p.watt
          });
        } else {
          var maxU = Math.floor(safeW / p.watt);
          if (maxU >= 1) {
            matches.push({
              product: p,
              unitType: 'unit',
              maxMeters: 0,
              maxUnits: maxU,
              wattPerUnit: p.watt
            });
          }
        }
      }

      // Put strips first, then sort by wattage
      matches.sort(function (a, b) {
        if (a.unitType !== b.unitType) return a.unitType === 'meter' ? -1 : 1;
        return a.wattPerUnit - b.wattPerUnit;
      });

      return {
        mode: 'CV',
        voltage: voltage,
        driverW: driverW,
        safeW: safeW,
        customWm: customWm,
        customMaxMeters: customMaxMeters,
        matches: matches.slice(0, 40),
        totalMatches: matches.length
      };
    }

    // Reverse Engine CC: Driver (mA, Vf min-max, W) -> compatible CC fixtures & min/max series count
    var drvMa = Math.max(50, Number(params.ma) || 350);
    var vfMin = Math.max(1, Number(params.vfMin) || 18);
    var vfMax = Math.max(vfMin + 1, Number(params.vfMax) || 54);
    var drvW = Math.max(1, Number(params.watt) || round1((drvMa / 1000) * vfMax));
    var safeWcc = round1(drvW * 0.9); // CC drivers can run up to ~90% within Vf window

    // Custom fixture calculation
    var customVf = Number(params.customVf) || 0;
    var customW = Number(params.customW) || 0;
    if (customVf <= 0 && customW > 0) {
      customVf = round1(customW / (drvMa / 1000));
    }
    if (customW <= 0 && customVf > 0) {
      customW = round1(customVf * (drvMa / 1000));
    }
    if (customVf <= 0) {
      customVf = 12;
      customW = round1(12 * (drvMa / 1000));
    }

    var customMin = Math.max(1, Math.ceil(vfMin / customVf));
    var customMaxByVf = Math.floor(vfMax / customVf);
    var customMaxByW = Math.floor(safeWcc / Math.max(0.1, customW));
    var customMax = Math.min(customMaxByVf, customMaxByW);
    var customValid = customMax >= customMin && customMax >= 1;

    var ccMatches = [];
    for (var j = 0; j < cat.length; j++) {
      var item = cat[j];
      if (item.isPassive || item.driverType !== 'CC' || !item.ma) continue;
      var diffRatio = Math.abs(item.ma - drvMa) / drvMa;
      if (diffRatio > 0.05) continue; // ±5% tolerance

      var itemVf = (item.vfMin && item.vfMax)
        ? (item.vfMin + item.vfMax) / 2
        : (item.watt > 0 ? (item.watt / (item.ma / 1000)) : 36);
      var itemW = item.watt > 0 ? item.watt : round1(itemVf * (item.ma / 1000));
      if (itemVf <= 0) continue;

      var minSeries = Math.max(1, Math.ceil(vfMin / itemVf));
      var maxSeries = Math.min(
        Math.floor(vfMax / itemVf),
        Math.floor(safeWcc / Math.max(0.1, itemW))
      );

      if (maxSeries >= minSeries && maxSeries >= 1) {
        ccMatches.push({
          product: item,
          itemVf: round1(itemVf),
          itemW: round1(itemW),
          minSeries: minSeries,
          maxSeries: maxSeries
        });
      }
    }

    ccMatches.sort(function (a, b) { return a.itemW - b.itemW; });

    return {
      mode: 'CC',
      ma: drvMa,
      vfMin: vfMin,
      vfMax: vfMax,
      driverW: drvW,
      safeW: safeWcc,
      custom: {
        vf: round1(customVf),
        w: round1(customW),
        minSeries: customMin,
        maxSeries: customMax,
        valid: customValid
      },
      matches: ccMatches.slice(0, 40),
      totalMatches: ccMatches.length
    };
  }

  // Cross-Reference Engine: Faulty driver -> Replacement
  function calcDriverCrossRef(params) {
    var mode = params.mode || 'CV';
    var origV = Number(params.voltage) || 24;
    var origW = Math.max(1, Number(params.watt) || 60);
    var origMa = Math.max(50, Number(params.ma) || 350);
    var origVfMin = Math.max(1, Number(params.vfMin) || 20);
    var origVfMax = Math.max(origVfMin + 1, Number(params.vfMax) || 45);

    var candidates = [];
    for (var i = 0; i < STANDARD_DRIVERS.length; i++) {
      var d = STANDARD_DRIVERS[i];
      if (d.type !== mode) continue;

      if (mode === 'CV') {
        if (d.voltage !== origV) continue;
        if (d.watt >= origW) {
          var headroom = Math.round(((d.watt - origW) / origW) * 100);
          candidates.push({
            driver: d,
            level: 'ok',
            badge: 'התאמה בטוחה (ירוק)',
            note: 'מתח זהה (' + origV + 'V DC) והספק שווה או גבוה ב-' + headroom + '% — ללא שינוי בבהירות, אורך חיים משופר.'
          });
        } else if (d.watt >= origW * 0.85) {
          candidates.push({
            driver: d,
            level: 'warn',
            badge: 'גבולי (כתום)',
            note: 'הספק נמוך מהדרייבר המקורי — יש לוודא שהעומס האמיתי בשטח קטן מ-' + round1(d.watt * 0.8) + 'W.'
          });
        }
      } else {
        var maDiffPct = ((d.ma - origMa) / origMa) * 100;
        var absDiff = Math.abs(maDiffPct);
        var vfOverlap = d.vfMin <= origVfMax && d.vfMax >= origVfMin;
        if (!vfOverlap || absDiff > 30) continue;

        var level = 'ok';
        var badge = 'התאמה מדויקת (ירוק)';
        var note = 'זרם זהה וטווח מתח תואם — הבהירות ואורך החיים נשמרים במלואם.';

        if (maDiffPct < -5 && maDiffPct >= -20) {
          level = 'warn';
          badge = 'התאמה בטוחה — מעט חלש יותר (כתום)';
          note = 'זרם נמוך ב-' + Math.abs(Math.round(maDiffPct)) + '% — הבהירות תרד מעט אך אורך חיי הלד יתארך.';
        } else if (maDiffPct > 5 && maDiffPct <= 15) {
          level = 'warn';
          badge = 'זהירות — זרם גבוה מעט (כתום)';
          note = 'זרם גבוה ב-' + Math.round(maDiffPct) + '% — בהירות מעט גבוהה יותר אך ייתכן חימום יתר וקיצור אורך חיים.';
        } else if (maDiffPct > 15 || absDiff > 20) {
          level = 'danger';
          badge = 'לא מומלץ / סכנת שריפה (אדום)';
          note = 'פער זרם גדול (' + Math.round(maDiffPct) + '%) — עלול לשרוף את הלד או לגרום להבהוב.';
        }

        candidates.push({ driver: d, level: level, badge: badge, note: note, score: absDiff });
      }
    }

    candidates.sort(function (a, b) {
      var rank = { ok: 0, warn: 1, danger: 2 };
      if (rank[a.level] !== rank[b.level]) return rank[a.level] - rank[b.level];
      return (a.score || a.driver.watt) - (b.score || b.driver.watt);
    });

    return { mode: mode, candidates: candidates.slice(0, 6) };
  }

  // Bulletproof 1D Cut-List Optimizer (Zero infinite loops!)
  function calcCutList(rawPieces, barLengthM, kerfMm) {
    var MAX_PIECES = 1000;
    var barLen = Number(barLengthM);
    if (!Number.isFinite(barLen) || barLen < 0.5 || barLen > 12) barLen = 2.0;
    var kerfM = Number(kerfMm);
    if (!Number.isFinite(kerfM) || kerfM < 0 || kerfM > 20) kerfM = 3;
    kerfM = kerfM / 1000;

    var expanded = [];
    var warnings = [];
    var straightConnectors = 0;
    var originalRunCount = 0;

    var list = Array.isArray(rawPieces) ? rawPieces : [];
    for (var i = 0; i < list.length; i++) {
      var item = list[i] || {};
      var len = Number(item.length);
      var qty = Math.floor(Number(item.qty));

      if (!Number.isFinite(len) || len < 0.05 || len > 500) {
        warnings.push('שורה ' + (i + 1) + ' דולגה: אורך לא תקין (' + item.length + ' מ\' — מותר 0.05–500 מ\').');
        continue;
      }
      if (!Number.isFinite(qty) || qty < 1) {
        warnings.push('שורה ' + (i + 1) + ' דולגה: כמות חייבת להיות 1 ומעלה.');
        continue;
      }

      for (var q = 0; q < qty; q++) {
        if (expanded.length >= MAX_PIECES) {
          warnings.push('הגעת למגבלת הבטיחות של ' + MAX_PIECES + ' מקטעים.');
          break;
        }
        originalRunCount++;
        if (len <= barLen) {
          expanded.push({ len: round2(len), label: item.label || (round2(len) + 'm') });
        } else {
          // Mathematically split runs longer than barLen without any while-loop risk
          var fullBars = Math.floor(len / barLen);
          var remainder = round2(len - fullBars * barLen);
          var partsCount = fullBars + (remainder >= 0.05 ? 1 : 0);
          straightConnectors += Math.max(0, partsCount - 1);

          for (var f = 0; f < fullBars; f++) {
            if (expanded.length >= MAX_PIECES) break;
            expanded.push({ len: round2(barLen), label: (item.label || 'מקטע') + ' (מלא)' });
          }
          if (remainder >= 0.05 && expanded.length < MAX_PIECES) {
            expanded.push({ len: remainder, label: (item.label || 'מקטע') + ' (השלמה)' });
          }
        }
      }
      if (expanded.length >= MAX_PIECES) break;
    }

    // First-Fit Decreasing (FFD) bin packing
    expanded.sort(function (a, b) { return b.len - a.len; });

    var bars = [];
    for (var p = 0; p < expanded.length; p++) {
      var piece = expanded[p];
      var placed = false;
      for (var b = 0; b < bars.length; b++) {
        var extraKerf = bars[b].cuts.length > 0 ? kerfM : 0;
        if (bars[b].used + extraKerf + piece.len <= barLen + 0.0001) {
          bars[b].cuts.push(piece);
          bars[b].used = round2(bars[b].used + extraKerf + piece.len);
          placed = true;
          break;
        }
      }
      if (!placed) {
        bars.push({
          index: bars.length + 1,
          cuts: [piece],
          used: round2(piece.len)
        });
      }
    }

    var totalCutMeters = 0;
    for (var m = 0; m < bars.length; m++) {
      bars[m].waste = round2(Math.max(0, barLen - bars[m].used));
      totalCutMeters += bars[m].used;
    }

    var totalStockMeters = round2(bars.length * barLen);
    var totalWasteMeters = round2(Math.max(0, totalStockMeters - totalCutMeters));
    var wastePct = totalStockMeters > 0 ? round1((totalWasteMeters / totalStockMeters) * 100) : 0;

    return {
      barLength: barLen,
      totalBars: bars.length,
      totalPieces: expanded.length,
      totalCutMeters: round2(totalCutMeters),
      totalStockMeters: totalStockMeters,
      totalWasteMeters: totalWasteMeters,
      wastePct: wastePct,
      straightConnectors: straightConnectors,
      endCaps: originalRunCount * 2,
      mountingClips: Math.max(originalRunCount * 2, Math.ceil(totalCutMeters * 2)),
      diffuserMeters: round1(totalStockMeters),
      bars: bars,
      warnings: warnings
    };
  }

  function calcBreakers(driverCount, avgWattPerDriver, breakerAmps, breakerType) {
    var count = Math.max(1, Math.round(Number(driverCount) || 1));
    var avgW = Math.max(1, Number(avgWattPerDriver) || 50);
    var amps = Number(breakerAmps) === 10 ? 10 : 16;
    var bType = breakerType === 'B' ? 'B' : 'C';

    // Typical LED driver inrush limit per MCB (conservative field guide)
    var maxByInrush;
    if (amps === 10 && bType === 'B') maxByInrush = 8;
    else if (amps === 10 && bType === 'C') maxByInrush = 14;
    else if (amps === 16 && bType === 'B') maxByInrush = 12;
    else maxByInrush = 22; // 16A Type C

    // Adjust slightly for high-wattage drivers (>100W have higher inrush capacitance)
    if (avgW >= 150) maxByInrush = Math.max(4, Math.floor(maxByInrush * 0.65));
    else if (avgW >= 100) maxByInrush = Math.max(6, Math.floor(maxByInrush * 0.8));

    var steadyWatts = round1(count * avgW / 0.88); // include ~88% driver efficiency
    var steadyAmps = round2(steadyWatts / 230);
    var maxSteadyAmps = round1(amps * 0.8);
    var circuitsByInrush = Math.ceil(count / maxByInrush);
    var circuitsBySteady = Math.ceil(steadyAmps / maxSteadyAmps);
    var circuitsNeeded = Math.max(1, circuitsByInrush, circuitsBySteady);

    var status = circuitsNeeded === 1 ? 'ok' : 'warn';
    var advice = circuitsNeeded === 1
      ? 'תקין! ניתן לחבר את כל ' + count + ' הדרייברים על מא"ז יחיד ' + amps + 'A Type ' + bType + '.'
      : 'חריגת זרם התנעה (Inrush)! יש לפצל ל-' + circuitsNeeded + ' מעגלים נפרדים (' + amps + 'A Type ' + bType + ') או להתקין ממסר השהיה (Inrush Limiter).';

    return {
      driverCount: count,
      steadyWatts: steadyWatts,
      steadyAmps: steadyAmps,
      maxByInrush: maxByInrush,
      circuitsNeeded: circuitsNeeded,
      breakerAmps: amps,
      breakerType: bType,
      status: status,
      advice: advice
    };
  }

  function calcEmergency(watts, hours, mode) {
    var w = Math.max(1, Number(watts) || 10);
    var h = Number(hours) === 1 ? 1 : 3;
    var batteryV = 12; // standard 12V LiFePO4 / NiCd pack equivalent
    var eff = 0.82;
    var requiredWh = round1((w * h) / eff);
    var requiredAh = round2(requiredWh / batteryV);
    return {
      watts: w,
      hours: h,
      mode: mode || 'Maintained',
      batteryV: batteryV,
      requiredWh: requiredWh,
      requiredAh: requiredAh,
      recPack: requiredAh <= 2.5 ? 'סוללת LiFePO4 3Ah / 12V (מודול חירום משולב)' :
               requiredAh <= 5.0 ? 'מארז חירום LiFePO4 6Ah / 12V' :
               'מערכת חירום מרכזית / ממיר ייעודי ' + Math.ceil(requiredAh) + 'Ah'
    };
  }

  // Export engines immediately for Node simulation tests
  var ENGINE = {
    calcRoomMetrics: calcRoomMetrics,
    calcVoltageDrop: calcVoltageDrop,
    calcDriverForLed: calcDriverForLed,
    calcLedForDriver: calcLedForDriver,
    calcDriverCrossRef: calcDriverCrossRef,
    calcCutList: calcCutList,
    calcBreakers: calcBreakers,
    calcEmergency: calcEmergency,
    STANDARD_DRIVERS: STANDARD_DRIVERS,
    ROOM_PRESETS: ROOM_PRESETS,
    FINISH_OPTIONS: FINISH_OPTIONS
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ENGINE;
  }

  // If running in Node without DOM, stop here
  if (typeof document === 'undefined') {
    return;
  }

  // =========================================================================
  // Browser State & Persistence (try/catch safe + ?reset=1)
  // =========================================================================
  function createDefaultRoom(presetKey) {
    var p = ROOM_PRESETS[presetKey] || ROOM_PRESETS.living;
    return {
      id: uid('room'),
      type: presetKey || 'living',
      name: p.label,
      length: p.length,
      width: p.width,
      height: p.height,
      targetLux: p.targetLux,
      designNote: '',
      items: []
    };
  }

  function createDefaultProject(name) {
    var r1 = createDefaultRoom('living');
    return {
      id: uid('proj'),
      name: name || 'פרויקט חדש',
      clientName: '',
      createdAt: new Date().toISOString(),
      activeRoomId: r1.id,
      rooms: [r1],
      bomExtras: [],
      cutList: [
        { label: 'נישת סלון', length: 3.4, qty: 2 },
        { label: 'מעל שיש מטבח', length: 2.2, qty: 1 },
        { label: 'מסדרון', length: 4.6, qty: 1 }
      ]
    };
  }

  function createDefaultState() {
    var proj = createDefaultProject('דירת דוגמה — CLIGHT');
    return {
      mode: 'launcher', // 'launcher' | 'sales' | 'tech'
      salesTab: 'studio', // 'studio' | 'visualizer' | 'export'
      techTab: 'matcher', // 'matcher' | 'troubleshooter' | 'electrical' | 'cutlist'
      activeProjectId: proj.id,
      projects: [proj],
      agent: {
        name: 'צוות תאורה CLIGHT LED',
        phone: '050-0000000',
        email: 'sales@clight-led.com',
        validityDays: 14,
        customLogo: '',
        notes: 'המחירים אינם כוללים התקנה. אחריות יצרן מלאה בהתאם למפרט CLIGHT LED.'
      },
      visualizer: {
        cct: 3000,
        dim: 85,
        beam: 36
      },
      includeElectricianPdf: true
    };
  }

  function safeReadStorage(key) {
    try {
      return root.localStorage ? root.localStorage.getItem(key) : null;
    } catch (e) {
      return null;
    }
  }

  function safeWriteStorage(key, val) {
    try {
      if (root.localStorage) root.localStorage.setItem(key, val);
    } catch (e) {
      // Ignore quota / Safari private mode errors
    }
  }

  function safeRemoveStorage(key) {
    try {
      if (root.localStorage) root.localStorage.removeItem(key);
    } catch (e) {}
  }

  function loadState() {
    try {
      if (root.location && root.location.search && root.location.search.indexOf('reset=1') !== -1) {
        safeRemoveStorage(STORAGE_KEY);
        safeRemoveStorage(THEME_KEY);
      }
      var raw = safeReadStorage(STORAGE_KEY);
      if (!raw) return createDefaultState();
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.projects) || !parsed.projects.length) {
        return createDefaultState();
      }
      var def = createDefaultState();
      parsed.agent = Object.assign({}, def.agent, parsed.agent || {});
      parsed.visualizer = Object.assign({}, def.visualizer, parsed.visualizer || {});
      if (!parsed.mode) parsed.mode = 'launcher';
      if (!parsed.salesTab) parsed.salesTab = 'studio';
      if (!parsed.techTab) parsed.techTab = 'matcher';
      return parsed;
    } catch (e) {
      return createDefaultState();
    }
  }

  var state = loadState();

  function saveState() {
    try {
      safeWriteStorage(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function getActiveProject() {
    for (var i = 0; i < state.projects.length; i++) {
      if (state.projects[i].id === state.activeProjectId) return state.projects[i];
    }
    state.activeProjectId = state.projects[0].id;
    return state.projects[0];
  }

  function getActiveRoom() {
    var proj = getActiveProject();
    if (!proj.rooms || !proj.rooms.length) {
      proj.rooms = [createDefaultRoom('living')];
    }
    for (var i = 0; i < proj.rooms.length; i++) {
      if (proj.rooms[i].id === proj.activeRoomId) return proj.rooms[i];
    }
    proj.activeRoomId = proj.rooms[0].id;
    return proj.rooms[0];
  }

  function addBomExtra(entry) {
    var proj = getActiveProject();
    if (!Array.isArray(proj.bomExtras)) proj.bomExtras = [];
    proj.bomExtras.push({
      id: uid('bom'),
      name: entry.name || 'פריט טכני',
      sku: entry.sku || 'TECH',
      qty: Number(entry.qty) || 1,
      unit: entry.unit || 'יח\'',
      note: entry.note || ''
    });
    saveState();
    toast('נוסף לכתב הכמויות (BOM) של הפרויקט');
  }

  // =========================================================================
  // Toast, Clipboard & WhatsApp Helpers
  // =========================================================================
  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById('clight-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('show');
    }, 2600);
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        toast(successMsg || 'הועתק ללוח!');
      }).catch(function () {
        fallbackCopy(text, successMsg);
      });
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      toast(successMsg || 'הועתק ללוח!');
    } catch (e) {
      toast('לא ניתן להעתיק אוטומטית');
    }
  }

  function openWhatsApp(text) {
    copyText(text, 'הטקסט הועתק לוואטסאפ!');
  }

  // =========================================================================
  // Theme (Light Architectural Gallery / Dark Showroom)
  // =========================================================================
  function applyTheme(theme) {
    var t = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    safeWriteStorage(THEME_KEY, t);
    var btn = document.getElementById('btn-theme-toggle');
    if (btn) btn.textContent = t === 'dark' ? '☀️' : '🌙';
  }

  function toggleTheme() {
    var cur = document.documentElement.getAttribute('data-theme') || 'light';
    applyTheme(cur === 'dark' ? 'light' : 'dark');
  }

  // =========================================================================
  // Navigation & Rendering
  // =========================================================================
  var SALES_TABS = [
    { id: 'studio',     icon: '🏛️', label: 'תכנון חללים' },
    { id: 'visualizer', icon: '✨', label: 'הדמיה ותאורה' },
    { id: 'export',     icon: '📄', label: 'הצגה ו-PDF' }
  ];

  var TECH_TABS = [
    { id: 'matcher',        icon: '⚡', label: 'שנאי ⇄ לד' },
    { id: 'troubleshooter', icon: '🩺', label: 'פותר תקלות' },
    { id: 'electrical',     icon: '🔌', label: 'חשמל ובית חכם' },
    { id: 'cutlist',        icon: '📏', label: 'פרופילים וחירום' }
  ];

  function setMode(newMode) {
    state.mode = newMode;
    saveState();
    renderApp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function setTab(tabId) {
    if (state.mode === 'sales') state.salesTab = tabId;
    else if (state.mode === 'tech') state.techTab = tabId;
    saveState();
    renderApp();
  }

  function renderHeader() {
    var logoEl = document.getElementById('header-logo-img');
    if (logoEl) {
      logoEl.src = (state.agent && state.agent.customLogo) || root.CLIGHT_LOGO || '';
    }

    var pillSales = document.getElementById('mode-pill-sales');
    var pillTech = document.getElementById('mode-pill-tech');
    if (pillSales && pillTech) {
      pillSales.className = 'mode-pill' + (state.mode === 'sales' ? ' active-sales' : '');
      pillTech.className = 'mode-pill' + (state.mode === 'tech' ? ' active-tech' : '');
    }

    var sel = document.getElementById('project-picker');
    if (sel) {
      var opts = '';
      for (var i = 0; i < state.projects.length; i++) {
        var pr = state.projects[i];
        opts += '<option value="' + esc(pr.id) + '"' + (pr.id === state.activeProjectId ? ' selected' : '') + '>' + esc(pr.name) + '</option>';
      }
      opts += '<option value="__NEW__">+ פרויקט חדש...</option>';
      sel.innerHTML = opts;
    }

    document.body.classList.remove('mode-sales', 'mode-tech', 'mode-launcher');
    document.body.classList.add('mode-' + state.mode);
  }

  function renderLauncher() {
    var catCount = getCatalog().length;
    var proj = getActiveProject();
    return '' +
      '<div class="launcher-wrap">' +
        '<div class="launcher-hero">' +
          '<div class="launcher-badge">CLIGHT LED • ARCHITECTURAL OS</div>' +
          '<h1>בחר את סביבת העבודה שלך</h1>' +
          '<p>פלטפורמה אחת מפוצלת לשני ממשקים ממוקדים: חוויית תצוגה ומכירה נקייה מול הלקוח, ומעבדה הנדסית מהירה לטכנאים וחשמלאים.</p>' +
        '</div>' +
        '<div class="launcher-grid">' +
          '<div class="launcher-card sales-card" data-launch="sales" role="button" tabindex="0">' +
            '<div>' +
              '<span class="launcher-card-tag">SHOWROOM & DESIGN</span>' +
              '<h2>עולם מכירות ואולם תצוגה</h2>' +
              '<p>תכנון חדרים אוטומטי, הדמיית אווירה ואלומות חיה מול הלקוח, Moodboard ומפרטי PDF רשמיים.</p>' +
              '<ul class="launcher-features">' +
                '<li>✨ תכנון חללים אוטומטי חכם מקטלוג CLIGHT (' + numUnit(catCount, 'מוצרים') + ')</li>' +
                '<li>📐 פריסת SVG אדריכלית + סימולטור גוון אור (2700K–4000K) ואלומות חי</li>' +
                '<li>📄 גיליון השראה Moodboard PDF, מפרט A4 רשמי וסיכום לוואטסאפ</li>' +
              '</ul>' +
            '</div>' +
            '<button type="button" class="launcher-cta" data-launch="sales">כניסה לעולם המכירות ←</button>' +
          '</div>' +
          '<div class="launcher-card tech-card" data-launch="tech" role="button" tabindex="0">' +
            '<div>' +
              '<span class="launcher-card-tag">ENGINEERING & TECH LAB</span>' +
              '<h2>עולם טכנאים ומעבדה</h2>' +
              '<p>מתאם דו-כיווני שנאי⇄לד, פותר תקלות שטח ב-3 לחיצות, מפל מתח, מא"זים, בית חכם וחיתוך פרופילים.</p>' +
              '<ul class="launcher-features">' +
                '<li>⚡ מתאם דו-כיווני: LED → שנאי וגם מנוע הפוך שנאי → לד (CV/CC) + Cross-Ref</li>' +
                '<li>🩺 פותר תקלות ב-3 לחיצות עם ערכי בדיקת רב-מודד ושליחה לחשמלאי</li>' +
                '<li>📏 מפל מתח, מא"זים, סכמות בית חכם (DALI/KNX/Casambi) וחיתוך פרופילים</li>' +
              '</ul>' +
            '</div>' +
            '<button type="button" class="launcher-cta" data-launch="tech">כניסה למעבדת הטכנאים ←</button>' +
          '</div>' +
        '</div>' +
        '<div class="launcher-footer-bar">' +
          '<span>פרויקט פעיל: <strong>' + esc(proj.name) + '</strong> (' + numUnit(proj.rooms.length, 'חללים') + ')</span>' +
          '<span>•</span>' +
          '<span>ניתן להחליף בין מכירות לטכנאים בכל רגע מהסרגל העליון</span>' +
        '</div>' +
      '</div>';
  }

  function renderTabs(tabs, activeId) {
    var desktopHtml = '';
    var mobileHtml = '';
    for (var i = 0; i < tabs.length; i++) {
      var t = tabs[i];
      var act = t.id === activeId ? ' active' : '';
      desktopHtml += '<button type="button" class="desktop-tab-btn' + act + '" data-tab="' + t.id + '"><span>' + t.icon + '</span><span>' + esc(t.label) + '</span></button>';
      mobileHtml += '<button type="button" class="mobile-nav-btn' + act + '" data-tab="' + t.id + '"><span class="nav-ico">' + t.icon + '</span><span>' + esc(t.label) + '</span></button>';
    }
    var dtEl = document.getElementById('desktop-tabs-bar');
    var mbEl = document.getElementById('mobile-bottom-nav');
    if (dtEl) dtEl.innerHTML = desktopHtml;
    if (mbEl) {
      mbEl.innerHTML = mobileHtml;
      mbEl.style.display = state.mode === 'launcher' ? 'none' : '';
    }
  }

  function renderApp() {
    renderHeader();
    var rootEl = document.getElementById('app-root');
    var mbEl = document.getElementById('mobile-bottom-nav');
    if (!rootEl) return;

    if (state.mode === 'launcher') {
      if (mbEl) mbEl.style.display = 'none';
      rootEl.innerHTML = renderLauncher();
      rootEl.querySelectorAll('[data-launch]').forEach(function (el) {
        el.addEventListener('click', function (e) {
          e.stopPropagation();
          setMode(el.getAttribute('data-launch'));
        });
      });
      return;
    }

    rootEl.innerHTML =
      '<div class="workspace-shell">' +
        '<div id="desktop-tabs-bar" class="desktop-tabs"></div>' +
        '<div class="split-layout">' +
          '<main id="main-col"></main>' +
          '<aside id="side-col" class="sticky-preview-col"></aside>' +
        '</div>' +
      '</div>';

    if (state.mode === 'sales') {
      renderTabs(SALES_TABS, state.salesTab);
      if (root.CLIGHT_SALES && root.CLIGHT_SALES.render) {
        root.CLIGHT_SALES.render(
          document.getElementById('main-col'),
          document.getElementById('side-col')
        );
      }
    } else if (state.mode === 'tech') {
      renderTabs(TECH_TABS, state.techTab);
      if (root.CLIGHT_TECH && root.CLIGHT_TECH.render) {
        root.CLIGHT_TECH.render(
          document.getElementById('main-col'),
          document.getElementById('side-col')
        );
      }
    }

    // Bind tab clicks
    document.querySelectorAll('[data-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setTab(btn.getAttribute('data-tab'));
      });
    });
  }

  // =========================================================================
  // Agent Settings Modal & Project Management
  // =========================================================================
  function openAgentModal() {
    var m = document.getElementById('agent-modal');
    if (!m) return;
    var a = state.agent;
    document.getElementById('agent-name').value = a.name || '';
    document.getElementById('agent-phone').value = a.phone || '';
    document.getElementById('agent-email').value = a.email || '';
    document.getElementById('agent-validity').value = a.validityDays || 14;
    document.getElementById('agent-notes').value = a.notes || '';
    var prev = document.getElementById('agent-logo-preview');
    if (prev) prev.src = a.customLogo || root.CLIGHT_LOGO || '';
    m.classList.add('open');
  }

  function closeAgentModal() {
    var m = document.getElementById('agent-modal');
    if (m) m.classList.remove('open');
  }

  function bindGlobalUI() {
    var brand = document.getElementById('header-brand');
    if (brand) brand.addEventListener('click', function () { setMode('launcher'); });

    var pillSales = document.getElementById('mode-pill-sales');
    if (pillSales) pillSales.addEventListener('click', function () { setMode('sales'); });

    var pillTech = document.getElementById('mode-pill-tech');
    if (pillTech) pillTech.addEventListener('click', function () { setMode('tech'); });

    var themeBtn = document.getElementById('btn-theme-toggle');
    if (themeBtn) themeBtn.addEventListener('click', toggleTheme);

    var settingsBtn = document.getElementById('btn-agent-settings');
    if (settingsBtn) settingsBtn.addEventListener('click', openAgentModal);

    var closeBtn = document.getElementById('btn-close-agent-modal');
    if (closeBtn) closeBtn.addEventListener('click', closeAgentModal);

    var modalBg = document.getElementById('agent-modal');
    if (modalBg) {
      modalBg.addEventListener('click', function (e) {
        if (e.target === modalBg) closeAgentModal();
      });
    }

    var logoInput = document.getElementById('agent-logo-file');
    if (logoInput) {
      logoInput.addEventListener('change', function () {
        var file = logoInput.files && logoInput.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function (ev) {
          state.agent.customLogo = ev.target.result;
          var prev = document.getElementById('agent-logo-preview');
          if (prev) prev.src = state.agent.customLogo;
        };
        reader.readAsDataURL(file);
      });
    }

    var clearLogoBtn = document.getElementById('btn-clear-agent-logo');
    if (clearLogoBtn) {
      clearLogoBtn.addEventListener('click', function () {
        state.agent.customLogo = '';
        var prev = document.getElementById('agent-logo-preview');
        if (prev) prev.src = root.CLIGHT_LOGO || '';
      });
    }

    var saveAgentBtn = document.getElementById('btn-save-agent');
    if (saveAgentBtn) {
      saveAgentBtn.addEventListener('click', function () {
        state.agent.name = document.getElementById('agent-name').value.trim() || 'צוות תאורה CLIGHT LED';
        state.agent.phone = document.getElementById('agent-phone').value.trim();
        state.agent.email = document.getElementById('agent-email').value.trim();
        state.agent.validityDays = Math.max(1, Number(document.getElementById('agent-validity').value) || 14);
        state.agent.notes = document.getElementById('agent-notes').value.trim();
        saveState();
        closeAgentModal();
        renderHeader();
        toast('הגדרות הסוכן נשמרו');
      });
    }

    var projSel = document.getElementById('project-picker');
    if (projSel) {
      projSel.addEventListener('change', function () {
        if (projSel.value === '__NEW__') {
          var newName = root.prompt('שם הפרויקט החדש:', 'פרויקט ' + (state.projects.length + 1));
          if (newName && newName.trim()) {
            var p = createDefaultProject(newName.trim());
            state.projects.push(p);
            state.activeProjectId = p.id;
            saveState();
            renderApp();
            toast('נוצר פרויקט חדש: ' + p.name);
          } else {
            renderHeader();
          }
        } else {
          state.activeProjectId = projSel.value;
          saveState();
          renderApp();
        }
      });
    }
  }

  // Expose CLIGHT global API
  root.CLIGHT = {
    state: state,
    saveState: saveState,
    getActiveProject: getActiveProject,
    getActiveRoom: getActiveRoom,
    createDefaultRoom: createDefaultRoom,
    addBomExtra: addBomExtra,
    setMode: setMode,
    setTab: setTab,
    renderApp: renderApp,
    esc: esc,
    numUnit: numUnit,
    round1: round1,
    round2: round2,
    uid: uid,
    formatDate: formatDate,
    getCatalog: getCatalog,
    getProductById: getProductById,
    imgTag: imgTag,
    toast: toast,
    copyText: copyText,
    openWhatsApp: openWhatsApp,
    engine: ENGINE
  };

  document.addEventListener('DOMContentLoaded', function () {
    applyTheme(safeReadStorage(THEME_KEY) || 'light');
    bindGlobalUI();
    renderApp();
  });
})(typeof window !== 'undefined' ? window : globalThis);
