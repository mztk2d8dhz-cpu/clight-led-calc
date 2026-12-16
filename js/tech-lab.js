/* ==========================================================================
   CLIGHT OS — Tech Lab Module (Bi-Directional Matcher, Troubleshooter,
   Electrical/Smart Home, Cut-List & Emergency)
   ========================================================================== */
(function (root) {
  'use strict';

  function getC() { return root.CLIGHT; }

  // Local Tech UI state
  var techState = {
    // Tab 1: Bi-directional Matcher
    matcherDir: 'led2drv', // 'led2drv' | 'drv2led' | 'crossref'
    fwdType: 'CV',         // 'CV' | 'CC'
    fwdVoltage: 24,
    fwdWattPerM: 10,
    fwdMeters: 8,
    fwdCableM: 6,
    fwdMa: 350,
    fwdQty: 4,
    fwdVf: 12,
    fwdW: 4.2,
    fwdWiring: 'series',
    fwdIp: 'IP20',
    fwdDim: 'DALI',
    fwdCatalogId: '',

    // Reverse engine (Driver -> LED)
    revType: 'CV',
    revVoltage: 24,
    revWatt: 100,
    revCustomWm: 10,
    revMa: 350,
    revVfMin: 18,
    revVfMax: 54,
    revCcWatt: 20,
    revCustomVf: 12,
    revCustomW: 0,

    // Cross-Ref
    xrefType: 'CC',
    xrefVoltage: 24,
    xrefWatt: 100,
    xrefMa: 350,
    xrefVfMin: 20,
    xrefVfMax: 45,

    // Tab 2: Troubleshooter
    tsSystem: 'strip_cv', // 'strip_cv' | 'cc_ma' | 'ac_dim'
    tsSymptom: 'flicker',

    // Tab 3: Electrical & Smart Home
    vdVoltage: 24,
    vdWatts: 96,
    vdMeters: 10,
    vdCable: 1.5,
    brkCount: 10,
    brkAvgW: 45,
    brkAmps: 16,
    brkType: 'C',
    smartProto: 'DALI',

    // Tab 4: Cut-List & Emergency
    cutBarLen: 2,
    cutKerfMm: 3,
    newCutLabel: '',
    newCutLen: 1.8,
    newCutQty: 1,
    emWatts: 12,
    emHours: 3,
    emMode: 'Maintained'
  };

  // =========================================================================
  // Troubleshooter Knowledge Base (8 symptoms x 3 systems)
  // =========================================================================
  var SYMPTOMS = [
    { id: 'flicker',   ico: '⚡', title: 'הבהוב / ריצוד' },
    { id: 'dim_end',   ico: '📉', title: 'החלשות בקצה הפס' },
    { id: 'hiccup',    ico: '🔄', title: 'הדלקה וכיבוי (Hiccup)' },
    { id: 'heat_buzz', ico: '🔥', title: 'התחממות / זמזום' },
    { id: 'breaker',   ico: '🔌', title: 'קפיצת מא"ז / פחת' },
    { id: 'ghosting',  ico: '👻', title: 'אור חלש בכבוי (Ghosting)' },
    { id: 'cct_shift', ico: '🎨', title: 'חוסר אחידות גוון' },
    { id: 'no_light',  ico: '⬛', title: 'אין הדלקה כלל' }
  ];

  function getDiagnosis(sys, sym) {
    var db = {
      flicker: {
        causes: [
          'חוסר תאימות בין דימר (Leading/Trailing Edge) לדרייבר או מינימום עומס לא מספק.',
          sys === 'cc_ma' ? 'מתח הטור של הלדים (Vf) נמוך מ-Vmin של הדרייבר.' : 'מגע רופף במהדקי המתח או שנאי איכות ירודה עם Ripple גבוה.',
          'עומס יתר רגעי או חימום תרמי של השנאי.'
        ],
        meter: sys === 'ac_dim'
          ? 'מדוד AC בכניסת הגוף (טווח 600V AC): צריך להיות יציב ~230V AC בעוצמה מלאה. בדוק יציבות מתח פאזה-אפס.'
          : (sys === 'cc_ma'
            ? 'מדוד DC ביציאת הדרייבר תחת עומס (טווח 200V DC): ודא שהמתח נמצא בתוך חלון Vmin–Vmax הרשום על גב הדרייבר.'
            : 'מדוד DC ביציאת השנאי (טווח 200V DC): צריך להיות יציב 12.0V או 24.0V (±0.5V). נפילות מתח מחזוריות מעידות על עומס יתר.'),
        fix: sys === 'ac_dim'
          ? 'החלף לדימר Trailing Edge (RC) תואם לד או כוון בורג Min-Dim. בדוק חיבור אפס.'
          : (sys === 'cc_ma'
            ? 'ודא שסכום Vf של הגופים בטור נמצא בתוך טווח הדרייבר, או החלף לדרייבר מתאים (בדוק בלשונית שנאי⇄לד).'
            : 'הדק מהדקים, ודא שעומס הפס אינו עולה על 80% מהשנאי, ובמידת הצורך החלף לשנאי Flicker-Free.')
      },
      dim_end: {
        causes: [
          'מפל מתח לאורך פס הלד עקב אורך הזנה חד-צדדי ארוך מדי (מעל 5 מ\' ב-12V או מעל 10 מ\' ב-24V).',
          'חתך כבל הזנה דק מדי מהשנאי עד לפס הלד.'
        ],
        meter: 'מדוד מתח DC בתחילת הפס ובקצה הרחוק של הפס (טווח 200V DC): פער גדול מ-1.5V (ב-24V) או 0.8V (ב-12V) מאשר מפל מתח.',
        fix: 'בצע הזנה משני הקצוות (חיבור כבל חוזר מהשנאי לקצה הפס) והגדל חתך כבל ל-1.5–2.5 מ"מ² לפי מחשבון מפל המתח.'
      },
      hiccup: {
        causes: [
          'הגנת עומס-יתר (OCP) או קצר חלקי (SCP) בדרייבר מופעלת שוב ושוב.',
          sys === 'cc_ma' ? 'מתח הטור חורג מ-Vmax של הדרייבר (או גוף אחד מנותק חלקית).' : 'הספק פס הלד גבוה מהספק השנאי (עובר 100%).'
        ],
        meter: 'נתק את העומס ומדוד DC ביציאת השנאי בריקם — אם המתח מתייצב, הבעיה בעומס או קצר בקו. בדוק רציפות (Ω) בקו הלד (לא אמור לצפצף קצר).',
        fix: 'בדוק נקודות הלחמה/מחברים לקצר עם פרופיל האלומיניום, פצל את העומס לשני שנאים או הגדל את הספק השנאי (+20% ביטחון).'
      },
      heat_buzz: {
        causes: [
          'השנאי מותקן בתוך תקרה אטומה ללא אוורור או צמוד לבידוד תרמי.',
          'עומס עבודה קרוב ל-100% או דימר Triac לא תואם הגורם לזמזום סליל.'
        ],
        meter: 'מדוד זרם או הספק בפועל (או מתח יציאה) וודא שהשנאי אינו מעל 80% מהספקו הנקוב. טמפ\' גוף שנאי מעל 70°C מסוכנת.',
        fix: 'העבר את השנאי לאזור מאוורר (פתח שירות), הגדל הספק שנאי למרווח 20%+, ואם יש זמזום מדימר — החלף לדימר Trailing Edge.'
      },
      breaker: {
        causes: [
          'זרם התנעה רגעי (Inrush Current) גבוה מדי של מספר רב של דרייברים על מא"ז Type B.',
          'קצר בין פאזה להארקה או זליגה בלחות (גופי חוץ / אמבטיה) המקפיצה פחת.'
        ],
        meter: 'במצב מנותק מחשמל: בדוק בידוד/רציפות בין L/N ל-PE (הארקה). אם אין קצר — הבעיה היא זרם התנעה (Inrush).',
        fix: 'החלף מא"ז ל-Type C (באישור חשמלאי מוסמך), פצל את הדרייברים לשני מעגלים או התקן מגביל זרם התנעה (Inrush Limiter).'
      },
      ghosting: {
        causes: [
          'מתג מואר (עם נורת חיווי) או דימר דו-גידי ללא אפס מעביר זרם זליגה זעיר אל הדרייבר.',
          'השראה קיבולית מכבלים מקבילים ארוכים בתעלה.'
        ],
        meter: 'מדוד מתח AC בין פאזה לאפס בכניסת הגוף כשהמתג כבוי: קריאה של 15V–80V AC מאשרת מתח מושרה/זליגה.',
        fix: 'התקן קבל מדכא / Bypass (כגון 0.1µF–0.47µF X2 עם נגד) במקביל לכניסת ה-230V של הגוף הראשון, או נתק את נורת החיווי במפסק.'
      },
      cct_shift: {
        causes: [
          'ערבוב סדרות ייצור שונות (Binning שונה) או שילוב 2700K עם 3000K.',
          'פס לד באיכות נמוכה או מפל מתח חריף הגורם לשינוי גוון בקצה הפס.'
        ],
        meter: 'בדוק מתח DC בנקודת השינוי. אם המתח תקין (24V±0.5V), בדוק מק"ט ו-Kelvin המודפסים על ה-PCB של הפס.',
        fix: 'הקפד על פסים מאותו גליל/אצווה (SDCM<3), ואם יש מפל מתח — הוסף הזנה נוספת.'
      },
      no_light: {
        causes: [
          'היפוך קוטביות (+/-) בחיבור DC (12V/24V/48V או CC).',
          'אין הזנת 230V לכניסת השנאי, נתק במעגל טורי (ב-CC גוף אחד שרוף מנתק את כל השרשרת), או שנאי תקול.'
        ],
        meter: '1) מדוד 230V AC בכניסת השנאי (L-N). 2) מדוד DC ביציאת השנאי: ב-CV צריך 12/24/48V; ב-CC בריקם יופיע מתח Vmax. 3) בדוק קוטביות (+ ל-+).',
        fix: 'תקן קוטביות, ודא הזנת 230V, ובמערכת CC טורית — בדוק איזה גוף מנותק בשרשרת (הימנע מקיצור חי תחת מתח — כבה חשמל לפני בדיקה!).'
      }
    };
    return db[sym] || db.flicker;
  }

  // =========================================================================
  // Smart Home Protocols & SVG Wiring Schematics
  // =========================================================================
  var SMART_PROTOCOLS = {
    DALI:    { title: 'DALI / DALI-2', wires: '5 גידים (L, N, PE + DA+, DA-)', cable: '5×1.5 מ"מ² (או 3×1.5 + 2×1.5)', maxNodes: 'עד 64 כתובות לקו (Bus)', desc: 'התקן האדריכלי המדויק ביותר — שליטה אינדיבידואלית, עמעום חלק עד 0.1%, ללא תלות בקוטביות של DA+/DA-.' },
    Triac:   { title: 'Triac / Phase-Cut', wires: '3 גידים (L ממותג/מעומעם, N, PE)', cable: '3×1.5 מ"מ² רגיל', maxNodes: 'עד 200W–300W לדימר', desc: 'מתאים לשיפוצים ללא תשתית נוספת. חובה לבחור דרייבר Triac תואם ודימר Trailing Edge (RC).' },
    '0-10V': { title: '0-10V / 1-10V', wires: '5 גידים (L, N, PE + V+ סגול, V- אפור)', cable: '3×1.5 + כבל פיקוד 2×0.75', maxNodes: 'שליטה קבוצתית (Broadcast)', desc: 'עמעום אנלוגי חלק ואמין. רגיש לקוטביות (+/-) ומפל מתח בקווי פיקוד ארוכים.' },
    Casambi: { title: 'Casambi (Bluetooth Mesh)', wires: '3 גידים (L קבוע, N, PE)', cable: '3×1.5 מ"מ² (מתח קבוע!)', maxNodes: 'עד 250 יחידות ברשת Mesh', desc: 'שליטה אלחוטית מהנייד וממפסקים אלחוטיים — דורש מתח 230V קבוע ליחידת ה-Casambi ללא צורך בכבלי פיקוד.' },
    KNX:     { title: 'KNX (באמצעות Gateway DALI)', wires: 'כבל KNX ירוק בלוח + 5 גידים לגופים', cable: 'J-Y(ST)Y 2×2×0.8 + DALI', maxNodes: 'פרויקטי יוקרה ומגדלים', desc: 'שילוב מלא עם מיזוג, תריסים ואזעקה. מומלץ לחבר גופי תאורה דרך Gateway KNX-to-DALI.' },
    Lutron:  { title: 'Lutron (HomeWorks / RA2)', wires: 'תלוי מודול (Phase-Adaptive / DALI / 0-10V)', cable: 'לפי מפרט לוח Lutron', maxNodes: 'מערכת יוקרה אמריקאית', desc: 'נדרש אימות עקומת עמעום מראש מול דרייבר CLIGHT (מומלץ DALI או 0-10V דרך ממשק Lutron).' },
    Zigbee:  { title: 'Zigbee 3.0 / Matter', wires: '3 גידים (L קבוע, N, PE)', cable: '3×1.5 מ"מ² (מתח קבוע)', maxNodes: 'רשת Mesh חכמה לבית', desc: 'פתרון אלחוטי משתלם לבית חכם (Home Assistant / Hue / Tuya) עם דרייבר Zigbee תואם.' }
  };

  function buildWiringSvg(protoKey) {
    var p = SMART_PROTOCOLS[protoKey] || SMART_PROTOCOLS.DALI;
    var is5Wire = (protoKey === 'DALI' || protoKey === '0-10V' || protoKey === 'KNX');
    var ctrlLabel = protoKey === 'DALI' ? 'DA+ / DA-' : (protoKey === '0-10V' ? '0-10V (+ / -)' : 'KNX / DALI Bus');
    return '' +
      '<svg viewBox="0 0 480 185" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="סכמת חיווט">' +
        '<rect x="0" y="0" width="480" height="185" fill="#1d1e20" rx="8"/>' +
        /* Panel Box */
        '<rect x="18" y="32" width="110" height="118" fill="#2c3035" stroke="#5ba4cf" stroke-width="2" rx="8"/>' +
        '<text x="73" y="64" text-anchor="middle" font-size="12" font-weight="700" fill="#ffffff">לוח / בקר</text>' +
        '<text x="73" y="84" text-anchor="middle" font-size="11" fill="#d8b693">' + getC().esc(protoKey) + '</text>' +
        '<text x="73" y="132" text-anchor="middle" font-size="10" fill="#aab3bd">230V AC</text>' +
        /* Driver Box */
        '<rect x="200" y="32" width="124" height="118" fill="#2c3035" stroke="#d8b693" stroke-width="2" rx="8"/>' +
        '<text x="262" y="64" text-anchor="middle" font-size="12" font-weight="700" fill="#ffffff">דרייבר CLIGHT</text>' +
        '<text x="262" y="84" text-anchor="middle" font-size="11" fill="#d8b693">' + (is5Wire ? 'כניסת 5 גידים' : 'כניסת 3 גידים') + '</text>' +
        /* Fixture Box */
        '<rect x="378" y="46" width="84" height="90" fill="#2c3035" stroke="#46c481" stroke-width="2" rx="8"/>' +
        '<text x="420" y="86" text-anchor="middle" font-size="12" font-weight="700" fill="#ffffff">גוף LED</text>' +
        '<text x="420" y="106" text-anchor="middle" font-size="10" fill="#46c481">DC + / -</text>' +
        /* Power Wires L, N, PE */
        '<line x1="128" y1="54" x2="200" y2="54" stroke="#a86432" stroke-width="3"/>' +
        '<text x="164" y="48" text-anchor="middle" font-size="10" fill="#e6b085">L (חום)</text>' +
        '<line x1="128" y1="76" x2="200" y2="76" stroke="#3b82f6" stroke-width="3"/>' +
        '<text x="164" y="70" text-anchor="middle" font-size="10" fill="#93c5fd">N (כחול)</text>' +
        '<line x1="128" y1="98" x2="200" y2="98" stroke="#eab308" stroke-width="2.5" stroke-dasharray="6 3"/>' +
        '<text x="164" y="92" text-anchor="middle" font-size="10" fill="#fde047">PE</text>' +
        /* Control Bus if 5-wire */
        (is5Wire
          ? '<line x1="128" y1="126" x2="200" y2="126" stroke="#c084fc" stroke-width="3"/>' +
            '<line x1="128" y1="138" x2="200" y2="138" stroke="#94a3b8" stroke-width="3"/>' +
            '<text x="164" y="121" text-anchor="middle" font-size="9" fill="#d8b4fe">' + ctrlLabel + '</text>'
          : '<text x="164" y="132" text-anchor="middle" font-size="10" fill="#94a3b8">ללא כבל פיקוד</text>') +
        /* DC Output */
        '<line x1="324" y1="74" x2="378" y2="74" stroke="#ef4444" stroke-width="3"/>' +
        '<text x="351" y="68" text-anchor="middle" font-size="10" fill="#fca5a5">DC +</text>' +
        '<line x1="324" y1="108" x2="378" y2="108" stroke="#cbd5e1" stroke-width="3"/>' +
        '<text x="351" y="102" text-anchor="middle" font-size="10" fill="#cbd5e1">DC -</text>' +
        /* Footer caption */
        '<text x="240" y="172" text-anchor="middle" font-size="11" fill="#d8b693">' + getC().esc(p.wires) + '</text>' +
      '</svg>';
  }

  // =========================================================================
  // Tab 1: Bi-Directional Matcher (LED->Driver | Driver->LED | Cross-Ref)
  // =========================================================================
  function renderMatcherTab() {
    var C = getC();
    var E = C.engine;
    var cat = C.getCatalog();

    var dirBtns = [
      { id: 'led2drv',  lbl: '💡 התאמת שנאי ללד (LED → Driver)' },
      { id: 'drv2led',  lbl: '🔄 התאמת לד לשנאי קיים (Driver → LED)' },
      { id: 'crossref', lbl: '🛠️ מאתר דרייבר חלופי (Cross-Ref)' }
    ].map(function (b) {
      return '<button type="button" class="seg-btn' + (techState.matcherDir === b.id ? ' active' : '') + '" data-matcher-dir="' + b.id + '">' + b.lbl + '</button>';
    }).join('');

    var body = '';

    // -----------------------------------------------------------------------
    // MODE A: LED -> Driver
    // -----------------------------------------------------------------------
    if (techState.matcherDir === 'led2drv') {
      var strips = cat.filter(function (p) { return !p.isPassive && (p.category === 'פסי לד' || p.driverType === 'CC'); }).slice(0, 60);
      var catOpts = '<option value="">— הזנה ידנית / בחירה מהירה מקטלוג CLIGHT —</option>' +
        strips.map(function (p) {
          return '<option value="' + C.esc(p.id) + '"' + (techState.fwdCatalogId === p.id ? ' selected' : '') + '>' +
            C.esc(p.name) + ' (' + p.driverType + (p.watt ? ' • ' + p.watt + 'W' : '') + (p.ma ? ' • ' + p.ma + 'mA' : '') + ')</option>';
        }).join('');

      var resFwd = E.calcDriverForLed({
        mode: techState.fwdType,
        voltage: techState.fwdVoltage,
        wattPerM: techState.fwdWattPerM,
        meters: techState.fwdMeters,
        cableMeters: techState.fwdCableM,
        ma: techState.fwdMa,
        qty: techState.fwdQty,
        vfSingle: techState.fwdVf,
        wSingle: techState.fwdW,
        wiring: techState.fwdWiring,
        ip: techState.fwdIp,
        dim: techState.fwdDim
      });

      var inputsHtml = techState.fwdType === 'CV'
        ? '<div class="grid-4">' +
            '<div class="field"><label>מתח פס לד</label><select id="fwd-voltage">' +
              [12, 24, 48].map(function (v) { return '<option value="' + v + '"' + (Number(techState.fwdVoltage) === v ? ' selected' : '') + '>' + v + 'V DC</option>'; }).join('') +
            '</select></div>' +
            '<div class="field"><label>הספק למטר (W/m)</label><input id="fwd-wm" type="number" step="0.2" value="' + techState.fwdWattPerM + '"></div>' +
            '<div class="field"><label>אורך כולל (מ\')</label><input id="fwd-m" type="number" step="0.5" value="' + techState.fwdMeters + '"></div>' +
            '<div class="field"><label>אורך כבל מהשנאי (מ\')</label><input id="fwd-cable" type="number" step="0.5" value="' + techState.fwdCableM + '"></div>' +
          '</div>'
        : '<div class="grid-4">' +
            '<div class="field"><label>זרם עבודה (mA)</label><input id="fwd-ma" type="number" step="50" value="' + techState.fwdMa + '"></div>' +
            '<div class="field"><label>מתח גוף יחיד (Vf)</label><input id="fwd-vf" type="number" step="0.5" value="' + techState.fwdVf + '"></div>' +
            '<div class="field"><label>כמות גופים</label><input id="fwd-qty" type="number" min="1" value="' + techState.fwdQty + '"></div>' +
            '<div class="field"><label>שיטת חיבור</label><select id="fwd-wiring">' +
              '<option value="series"' + (techState.fwdWiring === 'series' ? ' selected' : '') + '>בטור (מומלץ ל-CC)</option>' +
              '<option value="parallel"' + (techState.fwdWiring === 'parallel' ? ' selected' : '') + '>במקביל</option>' +
            '</select></div>' +
          '</div>';

      var drvSummary = resFwd.driver
        ? '<div class="alert-box alert-ok">' +
            '<strong>דרייבר מומלץ מקטלוג CLIGHT:</strong> ' + C.esc(resFwd.driver.name) +
            ' (מק"ט ' + C.numUnit(resFwd.driver.sku, '') + ') × ' + C.numUnit(resFwd.driverCount, 'יח\'') +
            '<div class="small" style="margin-top:4px;">עמעום: ' + C.esc(resFwd.driver.dim) + ' • הגנה: ' + C.esc(resFwd.driver.ip) + '</div>' +
          '</div>'
        : '<div class="alert-box alert-warn">לא נמצא דרייבר יחיד במאגר לערכים אלו — יש להזמין שנאי ייעודי לפי ההספק הנדרש (' + C.numUnit(resFwd.requiredW, 'W') + ').</div>';

      body =
        '<div class="card">' +
          '<div class="seg-group" style="margin-bottom:12px;">' +
            '<button type="button" class="seg-btn' + (techState.fwdType === 'CV' ? ' active' : '') + '" data-fwd-type="CV">מתח קבוע (CV — פסי לד 12/24/48V)</button>' +
            '<button type="button" class="seg-btn' + (techState.fwdType === 'CC' ? ' active' : '') + '" data-fwd-type="CC">זרם קבוע (CC — ספוטים mA)</button>' +
          '</div>' +
          '<div class="field" style="margin-bottom:12px;"><label>טעינה מהירה מקטלוג CLIGHT (אופציונלי)</label><select id="fwd-cat-pick">' + catOpts + '</select></div>' +
          inputsHtml +
          '<div class="grid-2" style="margin-top:10px;">' +
            '<div class="field"><label>עמעום נדרש</label><select id="fwd-dim">' +
              ['ON/OFF', 'Triac', 'DALI', '0-10V', 'Casambi'].map(function (d) { return '<option value="' + d + '"' + (techState.fwdDim === d ? ' selected' : '') + '>' + d + '</option>'; }).join('') +
            '</select></div>' +
            '<div class="field"><label>דרגת אטימות (IP)</label><select id="fwd-ip">' +
              ['IP20', 'IP44', 'IP65', 'IP67'].map(function (ip) { return '<option value="' + ip + '"' + (techState.fwdIp === ip ? ' selected' : '') + '>' + ip + '</option>'; }).join('') +
            '</select></div>' +
          '</div>' +
          '<div class="kpi-grid" style="margin-top:14px;">' +
            '<div class="kpi-box"><div class="kpi-label">עומס בפועל</div><div class="kpi-val">' + C.numUnit(resFwd.mode === 'CV' ? resFwd.loadW : resFwd.totalW, 'W') + '</div></div>' +
            '<div class="kpi-box"><div class="kpi-label">הספק נדרש (+20%)</div><div class="kpi-val">' + C.numUnit(resFwd.requiredW, 'W') + '</div></div>' +
            '<div class="kpi-box"><div class="kpi-label">כמות שנאים</div><div class="kpi-val">' + C.numUnit(resFwd.driverCount, 'יח\'') + '</div></div>' +
            '<div class="kpi-box"><div class="kpi-label">' + (resFwd.mode === 'CV' ? 'כבל מומלץ' : 'מתח טור כולל') + '</div><div class="kpi-val">' +
              (resFwd.mode === 'CV' ? C.numUnit(resFwd.voltageDrop.recCable, 'mm²') : C.numUnit(resFwd.totalVf, 'V')) +
            '</div></div>' +
          '</div>' +
          drvSummary +
          (resFwd.mode === 'CV' ? '<div class="alert-box alert-info">' + C.esc(resFwd.feedNote) + '</div>' : '') +
          (resFwd.mode === 'CC' && resFwd.splitNote ? '<div class="alert-box alert-warn">' + C.esc(resFwd.splitNote) + '</div>' : '') +
          (resFwd.mode === 'CC' ? '<div class="alert-box ' + (resFwd.wiring === 'parallel' ? 'alert-danger' : 'alert-info') + '">' + C.esc(resFwd.parallelWarning) + '</div>' : '') +
          '<div class="btn-row" style="margin-top:12px;">' +
            '<button type="button" class="btn btn-tech" id="btn-matcher-add-bom">+ הוסף למפרט הפרויקט</button>' +
            '<button type="button" class="btn btn-wa" id="btn-matcher-wa">💬 העתק מפרט התאמה לוואטסאפ</button>' +
          '</div>' +
        '</div>';
    }

    // -----------------------------------------------------------------------
    // MODE B: Reverse Engine (Driver -> LED)
    // -----------------------------------------------------------------------
    else if (techState.matcherDir === 'drv2led') {
      var resRev = E.calcLedForDriver({
        mode: techState.revType,
        voltage: techState.revVoltage,
        watt: techState.revType === 'CV' ? techState.revWatt : techState.revCcWatt,
        customWm: techState.revCustomWm,
        ma: techState.revMa,
        vfMin: techState.revVfMin,
        vfMax: techState.revVfMax,
        customVf: techState.revCustomVf,
        customW: techState.revCustomW
      }, cat);

      if (techState.revType === 'CV') {
        var cvRows = resRev.matches.map(function (m) {
          var p = m.product;
          var capTxt = m.unitType === 'meter'
            ? '<strong>עד ' + C.numUnit(m.maxMeters, 'מ\'') + '</strong>'
            : '<strong>עד ' + C.numUnit(m.maxUnits, 'יח\'') + '</strong>';
          return '<tr>' +
            '<td><strong>' + C.esc(p.name) + '</strong><br><span class="small muted">מק"ט ' + C.numUnit(p.sku, '') + ' • ' + C.esc(p.cct) + '</span></td>' +
            '<td>' + C.numUnit(p.watt, m.unitType === 'meter' ? 'W/m' : 'W') + '</td>' +
            '<td>' + capTxt + '</td>' +
          '</tr>';
        }).join('');

        body =
          '<div class="card">' +
            '<div class="seg-group" style="margin-bottom:12px;">' +
              '<button type="button" class="seg-btn active" data-rev-type="CV">שנאי מתח קבוע (CV — 12/24/48V)</button>' +
              '<button type="button" class="seg-btn" data-rev-type="CC">שנאי זרם קבוע (CC — mA + Vmin–Vmax)</button>' +
            '</div>' +
            '<div class="grid-3">' +
              '<div class="field"><label>מתח השנאי הקיים</label><select id="rev-voltage">' +
                [12, 24, 48].map(function (v) { return '<option value="' + v + '"' + (Number(techState.revVoltage) === v ? ' selected' : '') + '>' + v + 'V DC</option>'; }).join('') +
              '</select></div>' +
              '<div class="field"><label>הספק השנאי הקיים (W)</label><input id="rev-watt" type="number" min="1" value="' + techState.revWatt + '"></div>' +
              '<div class="field"><label>בדיקה לפס מותאם (W/m)</label><input id="rev-custom-wm" type="number" step="0.5" value="' + techState.revCustomWm + '"></div>' +
            '</div>' +
            '<div class="kpi-grid" style="margin-top:12px;">' +
              '<div class="kpi-box"><div class="kpi-label">הספק עבודה בטוח (80%)</div><div class="kpi-val">' + C.numUnit(resRev.safeW, 'W') + '</div></div>' +
              '<div class="kpi-box"><div class="kpi-label">אורך מרבי לפס מותאם</div><div class="kpi-val">' + C.numUnit(resRev.customMaxMeters, 'מ\'') + '</div></div>' +
              '<div class="kpi-box"><div class="kpi-label">מוצרי CLIGHT תואמים</div><div class="kpi-val">' + C.numUnit(resRev.totalMatches, '') + '</div></div>' +
              '<div class="kpi-box"><div class="kpi-label">מתח הזנה</div><div class="kpi-val">' + C.numUnit(resRev.voltage, 'V DC') + '</div></div>' +
            '</div>' +
            '<div class="divider"></div>' +
            '<h3 class="card-title" style="margin-bottom:8px;">📋 פסי לד וגופים תואמים מקטלוג CLIGHT (' + C.numUnit(resRev.voltage, 'V') + ')</h3>' +
            (cvRows
              ? '<div class="table-wrap"><table class="data-table"><thead><tr><th>מוצר מקטלוג CLIGHT</th><th>הספק</th><th>מקסימום מותר לשנאי (80%)</th></tr></thead><tbody>' + cvRows + '</tbody></table></div>'
              : '<div class="alert-box alert-info">אין פסי לד במתח ' + resRev.voltage + 'V בקטלוג — השתמש במחשבון המותאם למעלה (עד ' + resRev.customMaxMeters + ' מ\' לפס של ' + resRev.customWm + 'W/m).</div>') +
            '<div class="btn-row" style="margin-top:12px;">' +
              '<button type="button" class="btn btn-tech" id="btn-matcher-add-bom">+ הוסף למפרט הפרויקט</button>' +
              '<button type="button" class="btn btn-wa" id="btn-matcher-wa">💬 העתק מפרט התאמה לוואטסאפ</button>' +
            '</div>' +
          '</div>';
      } else {
        var ccRows = resRev.matches.map(function (m) {
          var p = m.product;
          return '<tr>' +
            '<td><strong>' + C.esc(p.name) + '</strong><br><span class="small muted">מק"ט ' + C.numUnit(p.sku, '') + ' • ' + C.numUnit(p.ma, 'mA') + '</span></td>' +
            '<td>' + C.numUnit(m.itemVf, 'V') + ' / ' + C.numUnit(m.itemW, 'W') + '</td>' +
            '<td><span class="badge badge-ok">' + C.numUnit(m.minSeries + '–' + m.maxSeries, 'גופים בטור') + '</span></td>' +
          '</tr>';
        }).join('');

        body =
          '<div class="card">' +
            '<div class="seg-group" style="margin-bottom:12px;">' +
              '<button type="button" class="seg-btn" data-rev-type="CV">שנאי מתח קבוע (CV — 12/24/48V)</button>' +
              '<button type="button" class="seg-btn active" data-rev-type="CC">שנאי זרם קבוע (CC — mA + Vmin–Vmax)</button>' +
            '</div>' +
            '<div class="grid-4">' +
              '<div class="field"><label>זרם השנאי (mA)</label><input id="rev-ma" type="number" step="50" value="' + techState.revMa + '"></div>' +
              '<div class="field"><label>מתח מינימום Vmin (V)</label><input id="rev-vfmin" type="number" value="' + techState.revVfMin + '"></div>' +
              '<div class="field"><label>מתח מקסימום Vmax (V)</label><input id="rev-vfmax" type="number" value="' + techState.revVfMax + '"></div>' +
              '<div class="field"><label>הספק מרבי (W)</label><input id="rev-ccw" type="number" value="' + techState.revCcWatt + '"></div>' +
            '</div>' +
            '<div class="grid-2" style="margin-top:10px;">' +
              '<div class="field"><label>בדיקת גוף מותאם: מתח Vf (וולט)</label><input id="rev-cust-vf" type="number" step="0.5" value="' + techState.revCustomVf + '"></div>' +
              '<div class="field"><label>או הספק גוף יחיד W (אופציונלי)</label><input id="rev-cust-w" type="number" step="0.5" value="' + techState.revCustomW + '"></div>' +
            '</div>' +
            '<div class="alert-box ' + (resRev.custom.valid ? 'alert-ok' : 'alert-danger') + '" style="margin-top:12px;">' +
              (resRev.custom.valid
                ? '<strong>חישוב לגוף מותאם (' + C.numUnit(resRev.custom.vf, 'V') + ' / ' + C.numUnit(resRev.custom.w, 'W') + '):</strong> מותר לחבר בין <strong>' + C.numUnit(resRev.custom.minSeries, '') + ' ל-' + C.numUnit(resRev.custom.maxSeries, 'גופים בטור') + '</strong> — בטוח ללא הבהוב וללא שריפה.'
                : '<strong>אין חפיפת מתח!</strong> גוף של ' + C.numUnit(resRev.custom.vf, 'V') + ' אינו נכנס בחלון המתח ' + C.numUnit(resRev.vfMin + '–' + resRev.vfMax, 'V') + ' של דרייבר זה.') +
            '</div>' +
            '<div class="divider"></div>' +
            '<h3 class="card-title" style="margin-bottom:8px;">📋 גופי CLIGHT תואמים ל-' + C.numUnit(resRev.ma, 'mA') + ' (±5%)</h3>' +
            (ccRows
              ? '<div class="table-wrap"><table class="data-table"><thead><tr><th>גוף מקטלוג CLIGHT</th><th>Vf / הספק</th><th>כמות בטור מותרת</th></tr></thead><tbody>' + ccRows + '</tbody></table></div>'
              : '<div class="alert-box alert-info">לא נמצאו גופי CC בקטלוג התואמים בדיוק ל-' + resRev.ma + 'mA בחלון המתח שנבחר.</div>') +
            '<div class="btn-row" style="margin-top:12px;">' +
              '<button type="button" class="btn btn-tech" id="btn-matcher-add-bom">+ הוסף למפרט הפרויקט</button>' +
              '<button type="button" class="btn btn-wa" id="btn-matcher-wa">💬 העתק מפרט התאמה לוואטסאפ</button>' +
            '</div>' +
          '</div>';
      }
    }

    // -----------------------------------------------------------------------
    // MODE C: Cross-Reference (Faulty Driver Replacement)
    // -----------------------------------------------------------------------
    else {
      var resX = E.calcDriverCrossRef({
        mode: techState.xrefType,
        voltage: techState.xrefVoltage,
        watt: techState.xrefWatt,
        ma: techState.xrefMa,
        vfMin: techState.xrefVfMin,
        vfMax: techState.xrefVfMax
      });

      var xInputs = techState.xrefType === 'CV'
        ? '<div class="grid-2">' +
            '<div class="field"><label>מתח הדרייבר התקול</label><select id="xref-voltage">' +
              [12, 24, 48].map(function (v) { return '<option value="' + v + '"' + (Number(techState.xrefVoltage) === v ? ' selected' : '') + '>' + v + 'V DC</option>'; }).join('') +
            '</select></div>' +
            '<div class="field"><label>הספק הדרייבר התקול (W)</label><input id="xref-watt" type="number" value="' + techState.xrefWatt + '"></div>' +
          '</div>'
        : '<div class="grid-3">' +
            '<div class="field"><label>זרם הדרייבר התקול (mA)</label><input id="xref-ma" type="number" step="50" value="' + techState.xrefMa + '"></div>' +
            '<div class="field"><label>Vmin (וולט)</label><input id="xref-vfmin" type="number" value="' + techState.xrefVfMin + '"></div>' +
            '<div class="field"><label>Vmax (וולט)</label><input id="xref-vfmax" type="number" value="' + techState.xrefVfMax + '"></div>' +
          '</div>';

      var candHtml = resX.candidates.map(function (c) {
        return '<div class="prod-item" style="flex-direction:column;align-items:stretch;gap:6px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
            '<strong>' + C.esc(c.driver.name) + ' (' + C.numUnit(c.driver.sku, '') + ')</strong>' +
            '<span class="badge badge-' + c.level + '">' + C.esc(c.badge) + '</span>' +
          '</div>' +
          '<div class="small muted">' + C.esc(c.note) + '</div>' +
        '</div>';
      }).join('');

      body =
        '<div class="card">' +
          '<div class="seg-group" style="margin-bottom:12px;">' +
            '<button type="button" class="seg-btn' + (techState.xrefType === 'CV' ? ' active' : '') + '" data-xref-type="CV">דרייבר תקול — מתח קבוע (CV)</button>' +
            '<button type="button" class="seg-btn' + (techState.xrefType === 'CC' ? ' active' : '') + '" data-xref-type="CC">דרייבר תקול — זרם קבוע (CC)</button>' +
          '</div>' +
          xInputs +
          '<div style="display:grid;gap:8px;margin-top:14px;">' +
            (candHtml || '<div class="alert-box alert-warn">לא נמצאה חלופה ישירה במאגר עבור נתונים אלו.</div>') +
          '</div>' +
          '<div class="btn-row" style="margin-top:12px;">' +
            '<button type="button" class="btn btn-tech" id="btn-matcher-add-bom">+ הוסף חלופה למפרט</button>' +
            '<button type="button" class="btn btn-wa" id="btn-matcher-wa">💬 העתק מפרט חלופה לוואטסאפ</button>' +
          '</div>' +
        '</div>';
    }

    return '' +
      '<div class="card">' +
        '<div class="card-header">' +
          '<div><h2 class="card-title">⚡ מתאם דו-כיווני — שנאי ⇄ לד</h2>' +
          '<p class="card-sub">התאמה הנדסית מדויקת מקטלוג CLIGHT בשלושה מצבי עבודה</p></div>' +
        '</div>' +
        '<div class="seg-group">' + dirBtns + '</div>' +
      '</div>' + body;
  }

  // =========================================================================
  // Tab 2: 3-Click Field Troubleshooter
  // =========================================================================
  function renderTroubleshooterTab() {
    var C = getC();
    var sysBtns = [
      { id: 'strip_cv', lbl: 'פס לד 12/24V (CV)' },
      { id: 'cc_ma',    lbl: 'גופי זרם קבוע (mA)' },
      { id: 'ac_dim',   lbl: '230V AC / דימר' }
    ].map(function (s) {
      return '<button type="button" class="seg-btn' + (techState.tsSystem === s.id ? ' active' : '') + '" data-ts-sys="' + s.id + '">' + s.lbl + '</button>';
    }).join('');

    var symCards = SYMPTOMS.map(function (s) {
      return '<button type="button" class="symptom-card' + (techState.tsSymptom === s.id ? ' active' : '') + '" data-ts-sym="' + s.id + '">' +
        '<span class="symptom-ico">' + s.ico + '</span>' +
        '<span class="symptom-title">' + C.esc(s.title) + '</span>' +
      '</button>';
    }).join('');

    var diag = getDiagnosis(techState.tsSystem, techState.tsSymptom);
    var causesList = diag.causes.map(function (c, idx) {
      return '<li><strong>סיבה ' + (idx + 1) + ':</strong> ' + C.esc(c) + '</li>';
    }).join('');

    return '' +
      '<div class="card">' +
        '<div class="card-header">' +
          '<div><h2 class="card-title">🩺 פותר תקלות שטח מהיר (3 לחיצות)</h2>' +
          '<p class="card-sub">1. בחר סוג מערכת ← 2. בחר סימפטום ← 3. קבל בדיקת רב-מודד ופתרון</p></div>' +
        '</div>' +
        '<div class="seg-group" style="margin-bottom:14px;">' + sysBtns + '</div>' +
        '<div class="symptom-grid">' + symCards + '</div>' +
      '</div>' +

      '<div class="card">' +
        '<h3 class="card-title" style="margin-bottom:10px;">📋 אבחנה מדורגת ובדיקת שטח</h3>' +
        '<ul style="margin:0 0 12px;padding-inline-start:20px;display:grid;gap:6px;">' + causesList + '</ul>' +
        '<div class="alert-box alert-info">' +
          '<strong>📟 בדיקת רב-מודד מדויקת בשטח:</strong><br>' + C.esc(diag.meter) +
        '</div>' +
        '<div class="alert-box alert-ok">' +
          '<strong>🛠️ פתרון מיידי מומלץ:</strong><br>' + C.esc(diag.fix) +
        '</div>' +
        '<div class="btn-row" style="margin-top:14px;">' +
          '<button type="button" class="btn btn-wa" id="btn-ts-wa">💬 שלח הנחיות תיקון לוואטסאפ לחשמלאי</button>' +
        '</div>' +
      '</div>';
  }

  // =========================================================================
  // Tab 3: Electrical, Voltage Drop, Breakers & Smart Home
  // =========================================================================
  function renderElectricalTab(proj) {
    var C = getC();
    var E = C.engine;
    var vd = E.calcVoltageDrop(techState.vdVoltage, techState.vdWatts, techState.vdMeters, techState.vdCable);
    var brk = E.calcBreakers(techState.brkCount, techState.brkAvgW, techState.brkAmps, techState.brkType);
    var proto = SMART_PROTOCOLS[techState.smartProto] || SMART_PROTOCOLS.DALI;

    var protoBtns = Object.keys(SMART_PROTOCOLS).map(function (k) {
      return '<button type="button" class="seg-btn' + (techState.smartProto === k ? ' active' : '') + '" data-smart-proto="' + k + '">' + k + '</button>';
    }).join('');

    return '' +
      '<div class="card">' +
        '<div class="card-header">' +
          '<h2 class="card-title">🔌 מחשבון מפל מתח וחתך כבלים (mm²)</h2>' +
          '<button type="button" class="btn btn-sm btn-tech" id="btn-sync-vd-proj">ייבא עומס מהחלל הפעיל</button>' +
        '</div>' +
        '<div class="grid-4">' +
          '<div class="field"><label>מתח מערכת</label><select id="vd-v">' +
            [12, 24, 48].map(function (v) { return '<option value="' + v + '"' + (Number(techState.vdVoltage) === v ? ' selected' : '') + '>' + v + 'V DC</option>'; }).join('') +
          '</select></div>' +
          '<div class="field"><label>עומס (W)</label><input id="vd-w" type="number" value="' + techState.vdWatts + '"></div>' +
          '<div class="field"><label>אורך כבל צד אחד (מ\')</label><input id="vd-m" type="number" step="0.5" value="' + techState.vdMeters + '"></div>' +
          '<div class="field"><label>חתך כבל קיים (mm²)</label><select id="vd-c">' +
            [0.75, 1.0, 1.5, 2.5, 4.0, 6.0].map(function (c) { return '<option value="' + c + '"' + (Number(techState.vdCable) === c ? ' selected' : '') + '>' + c + ' mm²</option>'; }).join('') +
          '</select></div>' +
        '</div>' +
        '<div class="kpi-grid" style="margin-top:12px;">' +
          '<div class="kpi-box"><div class="kpi-label">זרם בקו</div><div class="kpi-val">' + C.numUnit(vd.currentA, 'A') + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">מפל מתח</div><div class="kpi-val">' + C.numUnit(vd.vDrop, 'V') + ' (' + C.numUnit(vd.pct, '%') + ')</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">מתח בקצה הפס</div><div class="kpi-val">' + C.numUnit(vd.endVoltage, 'V') + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">כבל מומלץ (≤3%)</div><div class="kpi-val">' + C.numUnit(vd.recCable, 'mm²') + '</div></div>' +
        '</div>' +
        '<div class="alert-box alert-' + vd.status + '">' + C.esc(vd.advice) + '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-header">' +
          '<h2 class="card-title">⚡ מחשבון מא"זים וזרם התנעה (Inrush Current)</h2>' +
          '<button type="button" class="btn btn-sm btn-tech" id="btn-sync-brk-proj">ייבא מהפרויקט (' + proj.rooms.length + ' חללים)</button>' +
        '</div>' +
        '<div class="grid-4">' +
          '<div class="field"><label>כמות דרייברים במעגל</label><input id="brk-cnt" type="number" min="1" value="' + techState.brkCount + '"></div>' +
          '<div class="field"><label>הספק ממוצע לדרייבר (W)</label><input id="brk-avgw" type="number" min="1" value="' + techState.brkAvgW + '"></div>' +
          '<div class="field"><label>זרם מא"ז</label><select id="brk-amps">' +
            '<option value="10"' + (Number(techState.brkAmps) === 10 ? ' selected' : '') + '>10A</option>' +
            '<option value="16"' + (Number(techState.brkAmps) === 16 ? ' selected' : '') + '>16A</option>' +
          '</select></div>' +
          '<div class="field"><label>אופיין מא"ז</label><select id="brk-type">' +
            '<option value="B"' + (techState.brkType === 'B' ? ' selected' : '') + '>Type B</option>' +
            '<option value="C"' + (techState.brkType === 'C' ? ' selected' : '') + '>Type C (מומלץ ללד)</option>' +
          '</select></div>' +
        '</div>' +
        '<div class="kpi-grid" style="margin-top:12px;">' +
          '<div class="kpi-box"><div class="kpi-label">זרם עבודה קבוע</div><div class="kpi-val">' + C.numUnit(brk.steadyAmps, 'A') + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">מקסימום דרייברים למא"ז</div><div class="kpi-val">' + C.numUnit(brk.maxByInrush, 'יח\'') + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">מעגלים נדרשים</div><div class="kpi-val">' + C.numUnit(brk.circuitsNeeded, '') + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">הספק AC כולל</div><div class="kpi-val">' + C.numUnit(brk.steadyWatts, 'W') + '</div></div>' +
        '</div>' +
        '<div class="alert-box alert-' + brk.status + '">' + C.esc(brk.advice) + '</div>' +
      '</div>' +

      '<div class="card">' +
        '<h2 class="card-title" style="margin-bottom:10px;">🏠 יועץ בית חכם ועמעום + סכמת חיווט לחשמלאי</h2>' +
        '<div class="seg-group" style="margin-bottom:12px;">' + protoBtns + '</div>' +
        '<div class="svg-stage" style="margin-bottom:12px;">' + buildWiringSvg(techState.smartProto) + '</div>' +
        '<div class="card-soft">' +
          '<div style="font-weight:800;font-size:15px;margin-bottom:6px;">' + C.esc(proto.title) + '</div>' +
          '<div class="small" style="margin-bottom:4px;"><strong>גידים נדרשים לחשמלאי:</strong> ' + C.esc(proto.wires) + '</div>' +
          '<div class="small" style="margin-bottom:4px;"><strong>סוג כבל:</strong> ' + C.esc(proto.cable) + ' • <strong>קיבולת:</strong> ' + C.esc(proto.maxNodes) + '</div>' +
          '<div class="small muted">' + C.esc(proto.desc) + '</div>' +
        '</div>' +
      '</div>';
  }

  // =========================================================================
  // Tab 4: Cut-List Optimizer & Emergency Lighting
  // =========================================================================
  function renderCutListTab(proj) {
    var C = getC();
    var E = C.engine;
    if (!Array.isArray(proj.cutList)) proj.cutList = [];

    var cutRes = E.calcCutList(proj.cutList, techState.cutBarLen, techState.cutKerfMm);
    var emRes = E.calcEmergency(techState.emWatts, techState.emHours, techState.emMode);

    var pieceRows = proj.cutList.map(function (it, idx) {
      return '<tr>' +
        '<td>' + C.esc(it.label || ('מקטע ' + (idx + 1))) + '</td>' +
        '<td>' + C.numUnit(it.length, 'm') + '</td>' +
        '<td>' + C.numUnit(it.qty, 'יח\'') + '</td>' +
        '<td><button type="button" class="btn btn-sm btn-danger" data-cut-del="' + idx + '">✕</button></td>' +
      '</tr>';
    }).join('');

    var barsHtml = cutRes.bars.map(function (b) {
      var segs = b.cuts.map(function (c) {
        var pct = Math.max(4, (c.len / cutRes.barLength) * 100);
        return '<div class="cut-seg" style="width:' + pct.toFixed(1) + '%;" title="' + C.esc(c.label) + ' (' + c.len + 'm)">' + c.len + 'm</div>';
      }).join('');
      var wastePct = (b.waste / cutRes.barLength) * 100;
      var wasteSeg = b.waste > 0.01
        ? '<div class="cut-waste" style="width:' + wastePct.toFixed(1) + '%;" title="פחת ' + b.waste + 'm">' + (wastePct > 10 ? (b.waste + 'm') : '') + '</div>'
        : '';
      return '<div class="cut-bar-row">' +
        '<div class="small muted" style="margin-bottom:3px;">מוט #' + b.index + ' (' + C.numUnit(b.used, 'm') + ' מנוצל • פחת ' + C.numUnit(b.waste, 'm') + ')</div>' +
        '<div class="cut-bar-track">' + segs + wasteSeg + '</div>' +
      '</div>';
    }).join('');

    var warnHtml = cutRes.warnings.length
      ? '<div class="alert-box alert-warn">' + cutRes.warnings.map(C.esc).join('<br>') + '</div>'
      : '';

    return '' +
      '<div class="card">' +
        '<div class="card-header">' +
          '<div><h2 class="card-title">📏 אופטימיזציית חיתוך פרופילים (Cut-List)</h2>' +
          '<p class="card-sub">פיצול בטוח למקטעים ארוכים ממוט סטנדרטי + ספירת מחברים ישרים, פקקים, קליפסים וכיסוי</p></div>' +
        '</div>' +
        '<div class="grid-2" style="margin-bottom:12px;">' +
          '<div class="field"><label>אורך מוט פרופיל סטנדרטי</label><select id="cut-bar-len">' +
            '<option value="2"' + (Number(techState.cutBarLen) === 2 ? ' selected' : '') + '>2 מטרים (2.0m)</option>' +
            '<option value="3"' + (Number(techState.cutBarLen) === 3 ? ' selected' : '') + '>3 מטרים (3.0m)</option>' +
          '</select></div>' +
          '<div class="field"><label>רוחב חיתוך מסור (Kerf mm)</label><input id="cut-kerf" type="number" min="0" max="15" value="' + techState.cutKerfMm + '"></div>' +
        '</div>' +
        '<div class="grid-4" style="align-items:end;margin-bottom:12px;">' +
          '<div class="field"><label>תיאור מקטע</label><input id="new-cut-lbl" type="text" value="' + C.esc(techState.newCutLabel) + '" placeholder="לדוגמה: נישה סלון"></div>' +
          '<div class="field"><label>אורך (מ\')</label><input id="new-cut-len" type="number" step="0.05" min="0.05" max="500" value="' + techState.newCutLen + '"></div>' +
          '<div class="field"><label>כמות</label><input id="new-cut-qty" type="number" min="1" max="200" value="' + techState.newCutQty + '"></div>' +
          '<button type="button" class="btn btn-tech" id="btn-add-cut" style="height:43px;">+ הוסף מקטע</button>' +
        '</div>' +
        (pieceRows
          ? '<div class="table-wrap" style="margin-bottom:12px;"><table class="data-table"><thead><tr><th>תיאור</th><th>אורך</th><th>כמות</th><th></th></tr></thead><tbody>' + pieceRows + '</tbody></table></div>'
          : '') +
        warnHtml +
        '<div class="kpi-grid" style="margin:12px 0;">' +
          '<div class="kpi-box"><div class="kpi-label">מוטות נדרשים</div><div class="kpi-val">' + C.numUnit(cutRes.totalBars, 'מוטות') + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">פחת כולל</div><div class="kpi-val">' + C.numUnit(cutRes.wastePct, '%') + ' (' + C.numUnit(cutRes.totalWasteMeters, 'm') + ')</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">מחברים ישרים</div><div class="kpi-val">' + C.numUnit(cutRes.straightConnectors, 'יח\'') + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">פקקים / קליפסים</div><div class="kpi-val">' + C.numUnit(cutRes.endCaps, '') + ' / ' + C.numUnit(cutRes.mountingClips, '') + '</div></div>' +
        '</div>' +
        '<div style="margin-bottom:12px;">' + (barsHtml || '<div class="muted small">הוסף מקטעים כדי לראות פריסת חיתוך.</div>') + '</div>' +
        '<button type="button" class="btn btn-tech" id="btn-cut-add-bom">+ הוסף פרופילים ואביזרים ל-BOM של הפרויקט</button>' +
      '</div>' +

      '<div class="card">' +
        '<h2 class="card-title" style="margin-bottom:10px;">🔋 מחשבון תאורת חירום וגיבוי סוללה</h2>' +
        '<div class="grid-3">' +
          '<div class="field"><label>הספק גוף החירום (W)</label><input id="em-w" type="number" min="1" value="' + techState.emWatts + '"></div>' +
          '<div class="field"><label>משך גיבוי תקני</label><select id="em-h">' +
            '<option value="1"' + (Number(techState.emHours) === 1 ? ' selected' : '') + '>1 שעה</option>' +
            '<option value="3"' + (Number(techState.emHours) === 3 ? ' selected' : '') + '>3 שעות (תקן ישראלי מלא)</option>' +
          '</select></div>' +
          '<div class="field"><label>מצב עבודה</label><select id="em-mode">' +
            '<option value="Maintained"' + (techState.emMode === 'Maintained' ? ' selected' : '') + '>Maintained (דולק קבוע + חירום)</option>' +
            '<option value="Non-Maintained"' + (techState.emMode === 'Non-Maintained' ? ' selected' : '') + '>Non-Maintained (נדלק רק בהפסקת חשמל)</option>' +
          '</select></div>' +
        '</div>' +
        '<div class="kpi-grid" style="margin-top:12px;">' +
          '<div class="kpi-box"><div class="kpi-label">אנרגיית גיבוי נדרשת</div><div class="kpi-val">' + C.numUnit(emRes.requiredWh, 'Wh') + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">קיבולת סוללה (12V)</div><div class="kpi-val">' + C.numUnit(emRes.requiredAh, 'Ah') + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">משך גיבוי</div><div class="kpi-val">' + C.numUnit(emRes.hours, 'שעות') + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">מצב</div><div class="kpi-val" style="font-size:14px;">' + C.esc(emRes.mode) + '</div></div>' +
        '</div>' +
        '<div class="alert-box alert-info"><strong>המלצת מארז חירום:</strong> ' + C.esc(emRes.recPack) + '</div>' +
      '</div>';
  }

  // =========================================================================
  // Sticky Side Panel for Tech Mode (Quick Field Reference)
  // =========================================================================
  function renderTechSide(proj) {
    var C = getC();
    var totalW = 0;
    for (var i = 0; i < proj.rooms.length; i++) {
      totalW += C.engine.calcRoomMetrics(proj.rooms[i]).totalWatts;
    }
    return '' +
      '<div class="card">' +
        '<div class="card-header">' +
          '<h3 class="card-title">🛠️ כרטיס מעבדה מהיר</h3>' +
          '<span class="badge badge-tech">TECH LAB</span>' +
        '</div>' +
        '<div class="kpi-grid" style="grid-template-columns:1fr 1fr;margin-bottom:12px;">' +
          '<div class="kpi-box"><div class="kpi-label">הספק הפרויקט</div><div class="kpi-val">' + C.numUnit(C.round1(totalW), 'W') + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">פריטים טכניים ב-BOM</div><div class="kpi-val">' + C.numUnit((proj.bomExtras || []).length, '') + '</div></div>' +
        '</div>' +
        '<div class="card-soft small" style="display:grid;gap:6px;">' +
          '<div><strong>כלל אצבע שנאי CV:</strong> העמסה מקסימלית ' + C.numUnit('80%', '') + ' (מרווח ביטחון 20%).</div>' +
          '<div><strong>הזנה חד-צדדית מקסימלית:</strong> 12V עד ' + C.numUnit('5 m', '') + ' | 24V עד ' + C.numUnit('10 m', '') + '.</div>' +
          '<div><strong>גופי זרם קבוע (CC):</strong> חבר תמיד <strong>בטור</strong> ושמור על מתח Vf בתוך חלון Vmin–Vmax של הדרייבר.</div>' +
          '<div><strong>מא"ז מומלץ לתאורת LED:</strong> ' + C.numUnit('16A Type C', '') + ' למניעת קפיצות Inrush.</div>' +
        '</div>' +
      '</div>';
  }

  // =========================================================================
  // Main Render & Event Binding
  // =========================================================================
  function render(mainEl, sideEl) {
    var C = getC();
    var proj = C.getActiveProject();
    var tab = C.state.techTab || 'matcher';

    if (tab === 'matcher') mainEl.innerHTML = renderMatcherTab();
    else if (tab === 'troubleshooter') mainEl.innerHTML = renderTroubleshooterTab();
    else if (tab === 'electrical') mainEl.innerHTML = renderElectricalTab(proj);
    else mainEl.innerHTML = renderCutListTab(proj);

    if (sideEl) sideEl.innerHTML = renderTechSide(proj);

    bindEvents(mainEl, proj);
  }

  function bindEvents(mainEl, proj) {
    var C = getC();
    var E = C.engine;

    function bindVal(sel, key, isNum) {
      var el = mainEl.querySelector(sel);
      if (!el) return;
      el.addEventListener('change', function () {
        techState[key] = isNum ? (Number(el.value) || 0) : el.value;
        C.renderApp();
      });
    }

    // Tab 1: Matcher buttons & inputs
    mainEl.querySelectorAll('[data-matcher-dir]').forEach(function (b) {
      b.addEventListener('click', function () { techState.matcherDir = b.getAttribute('data-matcher-dir'); C.renderApp(); });
    });
    mainEl.querySelectorAll('[data-fwd-type]').forEach(function (b) {
      b.addEventListener('click', function () { techState.fwdType = b.getAttribute('data-fwd-type'); C.renderApp(); });
    });
    mainEl.querySelectorAll('[data-rev-type]').forEach(function (b) {
      b.addEventListener('click', function () { techState.revType = b.getAttribute('data-rev-type'); C.renderApp(); });
    });
    mainEl.querySelectorAll('[data-xref-type]').forEach(function (b) {
      b.addEventListener('click', function () { techState.xrefType = b.getAttribute('data-xref-type'); C.renderApp(); });
    });

    var catPick = mainEl.querySelector('#fwd-cat-pick');
    if (catPick) {
      catPick.addEventListener('change', function () {
        techState.fwdCatalogId = catPick.value;
        var p = C.getProductById(catPick.value);
        if (p) {
          if (p.driverType === 'CC') {
            techState.fwdType = 'CC';
            techState.fwdMa = p.ma || 350;
            techState.fwdVf = (p.vfMin && p.vfMax) ? C.round1((p.vfMin + p.vfMax) / 2) : 36;
            techState.fwdW = p.watt || C.round1(techState.fwdVf * (techState.fwdMa / 1000));
          } else {
            techState.fwdType = 'CV';
            techState.fwdVoltage = p.driverType === 'CV_12V' ? 12 : (p.driverType === 'CV_48V' ? 48 : 24);
            techState.fwdWattPerM = p.watt || 10;
          }
        }
        C.renderApp();
      });
    }

    bindVal('#fwd-voltage', 'fwdVoltage', true);
    bindVal('#fwd-wm', 'fwdWattPerM', true);
    bindVal('#fwd-m', 'fwdMeters', true);
    bindVal('#fwd-cable', 'fwdCableM', true);
    bindVal('#fwd-ma', 'fwdMa', true);
    bindVal('#fwd-vf', 'fwdVf', true);
    bindVal('#fwd-qty', 'fwdQty', true);
    bindVal('#fwd-wiring', 'fwdWiring', false);
    bindVal('#fwd-dim', 'fwdDim', false);
    bindVal('#fwd-ip', 'fwdIp', false);

    bindVal('#rev-voltage', 'revVoltage', true);
    bindVal('#rev-watt', 'revWatt', true);
    bindVal('#rev-custom-wm', 'revCustomWm', true);
    bindVal('#rev-ma', 'revMa', true);
    bindVal('#rev-vfmin', 'revVfMin', true);
    bindVal('#rev-vfmax', 'revVfMax', true);
    bindVal('#rev-ccw', 'revCcWatt', true);
    bindVal('#rev-cust-vf', 'revCustomVf', true);
    bindVal('#rev-cust-w', 'revCustomW', true);

    bindVal('#xref-voltage', 'xrefVoltage', true);
    bindVal('#xref-watt', 'xrefWatt', true);
    bindVal('#xref-ma', 'xrefMa', true);
    bindVal('#xref-vfmin', 'xrefVfMin', true);
    bindVal('#xref-vfmax', 'xrefVfMax', true);

    var btnAddBom = mainEl.querySelector('#btn-matcher-add-bom');
    if (btnAddBom) {
      btnAddBom.addEventListener('click', function () {
        if (techState.matcherDir === 'led2drv') {
          var r = E.calcDriverForLed({
            mode: techState.fwdType, voltage: techState.fwdVoltage, wattPerM: techState.fwdWattPerM,
            meters: techState.fwdMeters, ma: techState.fwdMa, qty: techState.fwdQty, vfSingle: techState.fwdVf
          });
          C.addBomExtra({
            name: r.driver ? r.driver.name : ('שנאי ' + r.requiredW + 'W'),
            sku: r.driver ? r.driver.sku : 'DRV',
            qty: r.driverCount,
            unit: 'יח\'',
            note: 'הותאם ב-Tech Lab (' + techState.fwdDim + ' / ' + techState.fwdIp + ')'
          });
        } else if (techState.matcherDir === 'drv2led') {
          C.addBomExtra({
            name: 'התאמת לד לשנאי קיים (' + (techState.revType === 'CV' ? (techState.revVoltage + 'V ' + techState.revWatt + 'W') : (techState.revMa + 'mA')) + ')',
            sku: 'REV-MATCH',
            qty: 1,
            unit: 'סט',
            note: 'התאמה הפוכה Driver→LED'
          });
        } else {
          var rx = E.calcDriverCrossRef({
            mode: techState.xrefType, voltage: techState.xrefVoltage, watt: techState.xrefWatt,
            ma: techState.xrefMa, vfMin: techState.xrefVfMin, vfMax: techState.xrefVfMax
          });
          var top = rx.candidates[0];
          C.addBomExtra({
            name: top ? top.driver.name : 'דרייבר חלופי',
            sku: top ? top.driver.sku : 'XREF',
            qty: 1,
            unit: 'יח\'',
            note: 'החלפת דרייבר תקול'
          });
        }
        C.renderApp();
      });
    }

    var btnMatcherWa = mainEl.querySelector('#btn-matcher-wa');
    if (btnMatcherWa) {
      btnMatcherWa.addEventListener('click', function () {
        var msg = '⚡ *מפרט התאמת שנאי ⇄ לד — CLIGHT Tech Lab*\n';
        if (techState.matcherDir === 'led2drv') {
          var r = E.calcDriverForLed({
            mode: techState.fwdType, voltage: techState.fwdVoltage, wattPerM: techState.fwdWattPerM,
            meters: techState.fwdMeters, ma: techState.fwdMa, qty: techState.fwdQty, vfSingle: techState.fwdVf
          });
          msg += 'סוג: ' + r.mode + ' | עומס: ' + (r.loadW || r.totalW) + 'W | נדרש (+20%): ' + r.requiredW + 'W\n';
          if (r.driver) msg += 'דרייבר מומלץ: ' + r.driver.name + ' (מק"ט ' + r.driver.sku + ') × ' + r.driverCount + ' יח\'\n';
          if (r.voltageDrop) msg += 'כבל מומלץ: ' + r.voltageDrop.recCable + ' mm²\n';
        } else if (techState.matcherDir === 'drv2led') {
          msg += 'מנוע הפוך (Driver → LED): ' + (techState.revType === 'CV'
            ? (techState.revVoltage + 'V / ' + techState.revWatt + 'W — הספק בטוח ' + C.round1(techState.revWatt * 0.8) + 'W')
            : (techState.revMa + 'mA (' + techState.revVfMin + '–' + techState.revVfMax + 'V)'));
        } else {
          msg += 'איתור דרייבר חלופי (Cross-Ref) ל-' + (techState.xrefType === 'CV' ? (techState.xrefVoltage + 'V ' + techState.xrefWatt + 'W') : (techState.xrefMa + 'mA'));
        }
        C.openWhatsApp(msg);
      });
    }

    // Tab 2: Troubleshooter
    mainEl.querySelectorAll('[data-ts-sys]').forEach(function (b) {
      b.addEventListener('click', function () { techState.tsSystem = b.getAttribute('data-ts-sys'); C.renderApp(); });
    });
    mainEl.querySelectorAll('[data-ts-sym]').forEach(function (b) {
      b.addEventListener('click', function () { techState.tsSymptom = b.getAttribute('data-ts-sym'); C.renderApp(); });
    });
    var btnTsWa = mainEl.querySelector('#btn-ts-wa');
    if (btnTsWa) {
      btnTsWa.addEventListener('click', function () {
        var diag = getDiagnosis(techState.tsSystem, techState.tsSymptom);
        var symObj = SYMPTOMS.find(function (s) { return s.id === techState.tsSymptom; });
        var txt = '🩺 *הנחיות איתור ותיקון תקלה — CLIGHT Tech Lab*\n' +
          'סימפטום: ' + (symObj ? symObj.title : techState.tsSymptom) + '\n\n' +
          '📟 *בדיקת רב-מודד:*\n' + diag.meter + '\n\n' +
          '🛠️ *פתרון מיידי:*\n' + diag.fix;
        C.openWhatsApp(txt);
      });
    }

    // Tab 3: Electrical & Smart Home
    bindVal('#vd-v', 'vdVoltage', true);
    bindVal('#vd-w', 'vdWatts', true);
    bindVal('#vd-m', 'vdMeters', true);
    bindVal('#vd-c', 'vdCable', true);
    bindVal('#brk-cnt', 'brkCount', true);
    bindVal('#brk-avgw', 'brkAvgW', true);
    bindVal('#brk-amps', 'brkAmps', true);
    bindVal('#brk-type', 'brkType', false);

    mainEl.querySelectorAll('[data-smart-proto]').forEach(function (b) {
      b.addEventListener('click', function () { techState.smartProto = b.getAttribute('data-smart-proto'); C.renderApp(); });
    });

    var btnSyncVd = mainEl.querySelector('#btn-sync-vd-proj');
    if (btnSyncVd) {
      btnSyncVd.addEventListener('click', function () {
        var rm = C.getActiveRoom();
        var m = E.calcRoomMetrics(rm);
        techState.vdWatts = Math.max(10, m.totalWatts || 60);
        C.toast('יובא עומס מ-' + rm.name + ' (' + techState.vdWatts + 'W)');
        C.renderApp();
      });
    }

    var btnSyncBrk = mainEl.querySelector('#btn-sync-brk-proj');
    if (btnSyncBrk) {
      btnSyncBrk.addEventListener('click', function () {
        var totalDrv = 0, totalW = 0;
        for (var r = 0; r < proj.rooms.length; r++) {
          var items = proj.rooms[r].items || [];
          for (var i = 0; i < items.length; i++) {
            if (!items[i].isPassive) {
              totalDrv += items[i].unitType === 'meter' ? 1 : Math.max(1, Math.round(items[i].qty || 1));
              totalW += (Number(items[i].watt) || 0) * (Number(items[i].qty) || 0);
            }
          }
        }
        techState.brkCount = Math.max(1, totalDrv);
        techState.brkAvgW = Math.max(10, Math.round(totalW / techState.brkCount));
        C.toast('יובאו ' + techState.brkCount + ' דרייברים מהפרויקט');
        C.renderApp();
      });
    }

    // Tab 4: Cut-List & Emergency
    bindVal('#cut-bar-len', 'cutBarLen', true);
    bindVal('#cut-kerf', 'cutKerfMm', true);
    bindVal('#em-w', 'emWatts', true);
    bindVal('#em-h', 'emHours', true);
    bindVal('#em-mode', 'emMode', false);

    var btnAddCut = mainEl.querySelector('#btn-add-cut');
    if (btnAddCut) {
      btnAddCut.addEventListener('click', function () {
        var lbl = (mainEl.querySelector('#new-cut-lbl').value || '').trim() || ('מקטע ' + (proj.cutList.length + 1));
        var len = Number(mainEl.querySelector('#new-cut-len').value);
        var qty = Math.floor(Number(mainEl.querySelector('#new-cut-qty').value));
        if (!Number.isFinite(len) || len < 0.05 || len > 500) {
          C.toast('אורך חייב להיות בין 0.05 ל-500 מטר');
          return;
        }
        if (!Number.isFinite(qty) || qty < 1) {
          C.toast('כמות חייבת להיות 1 ומעלה');
          return;
        }
        proj.cutList.push({ label: lbl, length: len, qty: qty });
        techState.newCutLabel = '';
        C.saveState();
        C.renderApp();
      });
    }

    mainEl.querySelectorAll('[data-cut-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        var idx = Number(b.getAttribute('data-cut-del'));
        proj.cutList.splice(idx, 1);
        C.saveState();
        C.renderApp();
      });
    });

    var btnCutBom = mainEl.querySelector('#btn-cut-add-bom');
    if (btnCutBom) {
      btnCutBom.addEventListener('click', function () {
        var res = E.calcCutList(proj.cutList, techState.cutBarLen, techState.cutKerfMm);
        C.addBomExtra({
          name: 'מוט פרופיל אלומיניום (' + res.barLength + ' מ\') + כיסוי',
          sku: 'PROF-' + res.barLength + 'M',
          qty: res.totalBars,
          unit: 'מוטות',
          note: 'כולל ' + res.endCaps + ' פקקים, ' + res.mountingClips + ' קליפסים' + (res.straightConnectors ? (', ' + res.straightConnectors + ' מחברים ישרים') : '')
        });
        C.renderApp();
      });
    }
  }

  root.CLIGHT_TECH = {
    render: render
  };
})(typeof window !== 'undefined' ? window : globalThis);
