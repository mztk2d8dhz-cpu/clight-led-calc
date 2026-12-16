/* ==========================================================================
   CLIGHT OS — Sales Showroom Module (Room Studio, Visualizer, Presentation)
   ========================================================================== */
(function (root) {
  'use strict';

  var searchQuery = '';
  var searchCat = 'ALL';
  var roiState = {
    oldWattsPerFixture: 50,
    hoursPerDay: 10,
    daysPerYear: 300,
    kwhPrice: 0.64,
    investmentNis: 6500
  };

  function getC() { return root.CLIGHT; }

  // =========================================================================
  // Smart Auto-Designer (Updates ONLY the active room, never duplicates!)
  // =========================================================================
  function runSmartAutoDesign(room) {
    var C = getC();
    var cat = C.getCatalog();
    var L = Math.max(1, Number(room.length) || 4);
    var W = Math.max(1, Number(room.width) || 3);
    var area = L * W;
    var targetLux = Number(room.targetLux) || 200;
    var neededLumens = Math.round((targetLux * area) / 0.72);
    var needWaterproof = (room.type === 'bathroom' || room.type === 'outdoor');

    // Helper to pick best non-passive product matching predicate
    function pickProduct(pred, fallbackPred) {
      var list = cat.filter(function (p) { return !p.isPassive && p.lumen > 0 && pred(p); });
      if (!list.length && fallbackPred) {
        list = cat.filter(function (p) { return !p.isPassive && p.lumen > 0 && fallbackPred(p); });
      }
      if (!list.length) return null;
      // Prefer items with imageUrl and 3000K
      list.sort(function (a, b) {
        var sa = (a.imageUrl ? 2 : 0) + (String(a.cct).indexOf('3000') !== -1 ? 1 : 0);
        var sb = (b.imageUrl ? 2 : 0) + (String(b.cct).indexOf('3000') !== -1 ? 1 : 0);
        return sb - sa;
      });
      return list[0];
    }

    var newItems = [];
    var rationale = [];

    // Layer 1: Ambient Perimeter / Work Strip (LED Strip)
    var strip = pickProduct(
      function (p) {
        return p.category === 'פסי לד' && p.driverType === 'CV_24V' &&
          (needWaterproof ? /IP65|IP67|IP54/i.test(p.ip || '') : true);
      },
      function (p) { return p.category === 'פסי לד'; }
    );
    var stripMeters = 0;
    if (strip) {
      stripMeters = room.type === 'kitchen' ? Math.max(2, Math.round(L * 0.85)) : Math.max(3, Math.round((L + W) * 1.1));
      newItems.push(makeRoomItem(strip, stripMeters, 'אלומיניום', 'ambient'));
      rationale.push('שכבת אווירה היקפית (' + stripMeters + ' מ\') עם ' + strip.name + ' לריכוך צללים ותחושת מרחב.');
    }

    var stripLumens = strip ? (strip.lumen * stripMeters) : 0;

    // Layer 2: Pendant / Feature Fixture (for living, kitchen, bedroom, retail)
    var pendantLumens = 0;
    if (room.type === 'kitchen' || room.type === 'living' || room.type === 'retail') {
      var pendant = pickProduct(
        function (p) { return p.category === 'גופים תלויים' && p.watt >= 5 && p.watt <= 40; },
        function (p) { return p.category === 'גופים תלויים'; }
      );
      if (pendant) {
        var pQty = room.type === 'kitchen' ? (L >= 4 ? 3 : 2) : (room.type === 'retail' ? 3 : 1);
        newItems.push(makeRoomItem(pendant, pQty, 'שחור מט', 'pendant'));
        pendantLumens = pendant.lumen * pQty;
        rationale.push('מוקד עיצובי (' + pQty + ' יח\') מעל אי / שולחן מרכזי עם ' + pendant.name + '.');
      }
    }

    // Layer 3: Central Architectural Spots / Ceiling Flux
    var remLumens = Math.max(800, neededLumens - stripLumens - pendantLumens);
    var spot = pickProduct(
      function (p) {
        if (room.type === 'outdoor') return p.category === 'תאורת חוץ';
        if (needWaterproof) return /IP44|IP54|IP65/i.test(p.ip || '') && (p.category === 'ספוטים ושקועים' || p.category === 'צמודי תקרה וקיר');
        return p.category === 'ספוטים ושקועים' && p.watt >= 7 && p.watt <= 18;
      },
      function (p) { return p.category === 'ספוטים ושקועים' || p.category === 'צמודי תקרה וקיר'; }
    );

    if (spot) {
      var rawCount = Math.ceil(remLumens / Math.max(250, spot.lumen));
      // Round to clean architectural grid (even numbers when >= 4)
      var spotCount = Math.max(2, Math.min(24, rawCount >= 4 && rawCount % 2 !== 0 ? rawCount + 1 : rawCount));
      newItems.push(makeRoomItem(spot, spotCount, 'לבן', 'spot'));
      rationale.push('תאורת שטף מרכזית (' + spotCount + ' יח\' בפריסה סימטרית) עם ' + spot.name + ' להשגת יעד ' + targetLux + ' Lux.');
    }

    // Mutate ONLY active room
    room.items = newItems;
    room.designNote = rationale.join(' ');
    C.saveState();
    C.toast('התכנון האוטומטי עודכן בחלל "' + room.name + '"');
    C.renderApp();
  }

  function makeRoomItem(prod, qty, finish, layer) {
    return {
      id: prod.id,
      sku: prod.sku,
      name: prod.name,
      category: prod.category,
      unitType: prod.unitType || 'unit',
      isPassive: Boolean(prod.isPassive),
      driverType: prod.driverType || 'AC_230V',
      watt: Number(prod.watt) || 0,
      lumen: Number(prod.lumen) || 0,
      cct: prod.cct || '3000K',
      ip: prod.ip || 'IP20',
      imageUrl: prod.imageUrl || '',
      productUrl: prod.productUrl || '',
      qty: qty || 1,
      finish: finish || 'שחור מט',
      layer: layer || inferLayer(prod)
    };
  }

  function inferLayer(prod) {
    if (prod.unitType === 'meter' || prod.category === 'פסי לד' || prod.category === 'פרופילים') return 'ambient';
    if (prod.category === 'גופים תלויים') return 'pendant';
    return 'spot';
  }

  // =========================================================================
  // Architectural SVG Room Layout Generator (No '...' label truncation!)
  // =========================================================================
  function buildRoomSvg(room) {
    var C = getC();
    var L = Math.max(1.5, Number(room.length) || 5);
    var W = Math.max(1.5, Number(room.width) || 4);
    var padX = 56, padY = 48;
    var maxW = 460, maxH = 290;
    var scale = Math.min(maxW / L, maxH / W);
    var rw = Math.round(L * scale);
    var rh = Math.round(W * scale);
    var svgW = rw + padX * 2;
    var svgH = rh + padY * 2 + 54; // extra room for clear legend below

    var ox = padX;
    var oy = padY;

    var spots = [];
    var pendants = [];
    var strips = [];
    var items = room.items || [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var layer = it.layer || inferLayer(it);
      if (layer === 'ambient') strips.push(it);
      else if (layer === 'pendant') pendants.push(it);
      else spots.push(it);
    }

    var svg = [];
    svg.push('<svg viewBox="0 0 ' + svgW + ' ' + svgH + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="פריסת תאורה אדריכלית">');
    // Background & grid
    svg.push('<rect x="0" y="0" width="' + svgW + '" height="' + svgH + '" fill="#fcfbf9"/>');
    svg.push('<rect x="' + ox + '" y="' + oy + '" width="' + rw + '" height="' + rh + '" fill="#ffffff" stroke="#231f20" stroke-width="2.5" rx="3"/>');

    // Subtle 1m architectural grid
    for (var gx = 1; gx < L; gx++) {
      var xPos = ox + Math.round(gx * scale);
      svg.push('<line x1="' + xPos + '" y1="' + oy + '" x2="' + xPos + '" y2="' + (oy + rh) + '" stroke="#efeae2" stroke-width="1" stroke-dasharray="3 3"/>');
    }
    for (var gy = 1; gy < W; gy++) {
      var yPos = oy + Math.round(gy * scale);
      svg.push('<line x1="' + ox + '" y1="' + yPos + '" x2="' + (ox + rw) + '" y2="' + yPos + '" stroke="#efeae2" stroke-width="1" stroke-dasharray="3 3"/>');
    }

    // Dimension lines
    svg.push('<text x="' + (ox + rw / 2) + '" y="' + (oy - 14) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#231f20" direction="ltr">' + C.round1(L) + ' m</text>');
    svg.push('<text x="' + (ox - 16) + '" y="' + (oy + rh / 2) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#231f20" direction="ltr" transform="rotate(-90 ' + (ox - 16) + ' ' + (oy + rh / 2) + ')">' + C.round1(W) + ' m</text>');

    // Layer 1: LED Strips (along work wall or perimeter)
    if (strips.length) {
      var isKitchen = room.type === 'kitchen';
      if (isKitchen) {
        svg.push('<line x1="' + (ox + 10) + '" y1="' + (oy + 8) + '" x2="' + (ox + rw - 10) + '" y2="' + (oy + 8) + '" stroke="#d8b693" stroke-width="6" stroke-linecap="round"/>');
      } else {
        svg.push('<rect x="' + (ox + 7) + '" y="' + (oy + 7) + '" width="' + (rw - 14) + '" height="' + (rh - 14) + '" fill="none" stroke="#d8b693" stroke-width="5" stroke-dasharray="10 4" rx="2"/>');
      }
      var stripSku = strips[0].sku || 'LED';
      svg.push('<text x="' + (ox + rw / 2) + '" y="' + (oy + 22) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#8f6a40">פס לד ' + C.esc(stripSku) + '</text>');
    }

    // Layer 2: Island / Table + Pendants centered
    var totalPendants = 0;
    for (var p = 0; p < pendants.length; p++) totalPendants += Math.max(1, Math.round(pendants[p].qty || 1));
    if (totalPendants > 0) {
      var islW = Math.round(rw * 0.44);
      var islH = Math.round(rh * 0.24);
      var islX = ox + Math.round((rw - islW) / 2);
      var islY = oy + Math.round((rh - islH) / 2);
      svg.push('<rect x="' + islX + '" y="' + islY + '" width="' + islW + '" height="' + islH + '" fill="#f4efe8" stroke="#b89167" stroke-width="1.5" rx="6"/>');
      svg.push('<text x="' + (islX + islW / 2) + '" y="' + (islY + islH - 6) + '" text-anchor="middle" font-size="10" fill="#7a6855">' + (room.type === 'kitchen' ? 'אי מטבח' : 'אזור מרכזי / שולחן') + '</text>');

      var pSku = pendants[0].sku || 'PND';
      for (var pi = 0; pi < totalPendants; pi++) {
        var px = islX + Math.round(((pi + 1) / (totalPendants + 1)) * islW);
        var py = islY + Math.round(islH / 2) - 4;
        svg.push('<circle cx="' + px + '" cy="' + py + '" r="10" fill="#d8b693" stroke="#231f20" stroke-width="1.8"/>');
        svg.push('<circle cx="' + px + '" cy="' + py + '" r="3" fill="#231f20"/>');
        if (pi === 0) {
          svg.push('<text x="' + px + '" y="' + (py - 14) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#231f20">' + C.esc(pSku) + '</text>');
        }
      }
    }

    // Layer 3: Spots in symmetric grid with spacing calculation
    var totalSpots = 0;
    for (var s = 0; s < spots.length; s++) totalSpots += Math.max(1, Math.round(spots[s].qty || 1));
    var spacingInfo = '';
    if (totalSpots > 0) {
      var cols = Math.max(1, Math.round(Math.sqrt(totalSpots * (L / W))));
      var rows = Math.max(1, Math.ceil(totalSpots / cols));
      var stepX = rw / (cols + 1);
      var stepY = rh / (rows + 1);
      spacingInfo = 'מרווח ספוטים: ' + C.round2(L / (cols + 1)) + '×' + C.round2(W / (rows + 1)) + ' m';
      var sSku = spots[0].sku || 'SPOT';
      var drawn = 0;

      for (var rr = 0; rr < rows; rr++) {
        for (var cc = 0; cc < cols; cc++) {
          if (drawn >= totalSpots) break;
          var cx = Math.round(ox + stepX * (cc + 1));
          var cy = Math.round(oy + stepY * (rr + 1));
          svg.push('<circle cx="' + cx + '" cy="' + cy + '" r="12" fill="rgba(216,182,147,0.22)"/>');
          svg.push('<circle cx="' + cx + '" cy="' + cy + '" r="6" fill="#231f20" stroke="#ffffff" stroke-width="1.5"/>');
          if (drawn === 0) {
            svg.push('<text x="' + cx + '" y="' + (cy + 19) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#231f20">' + C.esc(sSku) + '</text>');
          }
          drawn++;
        }
      }
    }

    // Clear Legend bar at bottom (no text overflow)
    var ly = oy + rh + 22;
    svg.push('<rect x="' + ox + '" y="' + ly + '" width="' + rw + '" height="40" fill="#f7f5f2" stroke="#e2ddd5" rx="6"/>');
    svg.push('<circle cx="' + (ox + rw - 16) + '" cy="' + (ly + 14) + '" r="5" fill="#231f20"/>');
    svg.push('<text x="' + (ox + rw - 26) + '" y="' + (ly + 18) + '" text-anchor="end" font-size="11" fill="#231f20">ספוטים (' + totalSpots + ')</text>');
    svg.push('<circle cx="' + (ox + rw - 120) + '" cy="' + (ly + 14) + '" r="6" fill="#d8b693" stroke="#231f20" stroke-width="1"/>');
    svg.push('<text x="' + (ox + rw - 131) + '" y="' + (ly + 18) + '" text-anchor="end" font-size="11" fill="#231f20">תלויים (' + totalPendants + ')</text>');
    svg.push('<line x1="' + (ox + rw - 220) + '" y1="' + (ly + 14) + '" x2="' + (ox + rw - 242) + '" y2="' + (ly + 14) + '" stroke="#d8b693" stroke-width="4"/>');
    svg.push('<text x="' + (ox + rw - 248) + '" y="' + (ly + 18) + '" text-anchor="end" font-size="11" fill="#231f20">פסי לד (' + strips.length + ')</text>');
    if (spacingInfo) {
      svg.push('<text x="' + (ox + rw / 2) + '" y="' + (ly + 34) + '" text-anchor="middle" font-size="10" fill="#5c5652">' + C.esc(spacingInfo) + '</text>');
    }

    svg.push('</svg>');
    return svg.join('');
  }

  // =========================================================================
  // Live Mood & Beam Simulator SVG (2700K / 3000K / 4000K, Dim, Beam Angle)
  // =========================================================================
  function buildMoodBeamSvg(room, vis) {
    var C = getC();
    var cct = Number(vis.cct) || 3000;
    var dim = Math.max(10, Math.min(100, Number(vis.dim) || 85));
    var beam = Number(vis.beam) || 36;
    var H = Math.max(2.0, Number(room.height) || 2.8);
    var dist = Math.max(1.2, H - 0.8); // distance to work plane (0.8m)

    // Beam diameter on target surface: D = 2 * dist * tan(beam/2)
    var rad = (beam * Math.PI) / 180;
    var beamDiamM = C.round2(2 * dist * Math.tan(rad / 2));
    var beamArea = Math.PI * Math.pow(beamDiamM / 2, 2);
    var baseLumens = 900 * (dim / 100);
    var centerLux = Math.round(baseLumens / Math.max(0.25, beamArea));

    var colorHex = cct <= 2700 ? '#ffbe6b' : (cct <= 3000 ? '#ffdfa8' : '#eef5ff');
    var opacity = (0.18 + (dim / 100) * 0.68).toFixed(2);

    var svgW = 420, svgH = 250;
    var topX = svgW / 2, topY = 30;
    var floorY = 208;
    var spreadPx = Math.min(185, Math.max(26, Math.round(Math.tan(rad / 2) * 160)));

    var svg = '' +
      '<svg viewBox="0 0 ' + svgW + ' ' + svgH + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="סימולטור אווירה ואלומה">' +
        '<defs>' +
          '<linearGradient id="clightBeamGrad" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="' + colorHex + '" stop-opacity="' + opacity + '"/>' +
            '<stop offset="100%" stop-color="' + colorHex + '" stop-opacity="0.06"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<rect x="0" y="0" width="' + svgW + '" height="' + svgH + '" fill="#1b1a19"/>' +
        '<rect x="0" y="0" width="' + svgW + '" height="28" fill="#2d2b29"/>' +
        '<rect x="0" y="' + floorY + '" width="' + svgW + '" height="42" fill="#2c2825"/>' +
        /* Light cone */
        '<polygon points="' + (topX - 10) + ',' + topY + ' ' + (topX + 10) + ',' + topY + ' ' + (topX + spreadPx) + ',' + floorY + ' ' + (topX - spreadPx) + ',' + floorY + '" fill="url(#clightBeamGrad)"/>' +
        /* Floor pool of light */
        '<ellipse cx="' + topX + '" cy="' + floorY + '" rx="' + spreadPx + '" ry="11" fill="' + colorHex + '" fill-opacity="' + (opacity * 0.85).toFixed(2) + '"/>' +
        /* Recessed fixture housing */
        '<rect x="' + (topX - 16) + '" y="22" width="32" height="10" rx="3" fill="#d8b693"/>' +
        /* Labels */
        '<text x="16" y="52" font-size="12" font-weight="700" fill="#f5f3ef" direction="ltr">' + cct + 'K • ' + dim + '% • ' + beam + '°</text>' +
        '<text x="16" y="234" font-size="11" fill="#d8b693">קוטר אלומה בגובה עבודה: ' + beamDiamM + ' m | עוצמה במרכז: ~' + centerLux + ' Lux</text>' +
      '</svg>';

    return { svg: svg, beamDiamM: beamDiamM, centerLux: centerLux };
  }

  // =========================================================================
  // Tab 1: Room Studio
  // =========================================================================
  function renderStudioTab(proj, room) {
    var C = getC();
    var m = C.engine.calcRoomMetrics(room);

    // Room selector pills
    var pills = proj.rooms.map(function (r) {
      return '<button type="button" class="room-pill' + (r.id === room.id ? ' active' : '') + '" data-select-room="' + r.id + '">' +
        '<span>' + C.esc(r.name) + '</span>' +
        '<span class="small">(' + (r.items ? r.items.length : 0) + ')</span>' +
      '</button>';
    }).join('');

    var presetOpts = Object.keys(C.engine.ROOM_PRESETS).map(function (k) {
      return '<option value="' + k + '"' + (room.type === k ? ' selected' : '') + '>' + C.esc(C.engine.ROOM_PRESETS[k].label) + '</option>';
    }).join('');

    // Room items list
    var itemsHtml = '';
    if (!room.items || !room.items.length) {
      itemsHtml = '<div class="card-soft muted" style="text-align:center;padding:22px;">טרם נבחרו גופים לחלל זה. לחץ על <strong>"תכנון אוטומטי חכם ועיצובי ✨"</strong> או חפש בקטלוג CLIGHT למטה.</div>';
    } else {
      itemsHtml = room.items.map(function (it, idx) {
        var finOpts = C.engine.FINISH_OPTIONS.map(function (f) {
          return '<option value="' + C.esc(f) + '"' + (it.finish === f ? ' selected' : '') + '>' + C.esc(f) + '</option>';
        }).join('');
        var linkHtml = it.productUrl
          ? '<a href="' + C.esc(it.productUrl) + '" target="_blank" rel="noopener noreferrer" class="small">צפה בקטלוג ↗</a>'
          : '';
        return '<div class="prod-item">' +
          C.imgTag(it.imageUrl, it.name, 'prod-thumb') +
          '<div class="prod-info">' +
            '<div class="prod-name">' + C.esc(it.name) + '</div>' +
            '<div class="prod-meta">' +
              '<span>מק"ט ' + C.numUnit(it.sku, '') + '</span>' +
              '<span>• ' + C.numUnit(it.watt, 'W') + '</span>' +
              '<span>• ' + C.numUnit(it.lumen, 'lm') + '</span>' +
              '<span>• ' + C.esc(it.cct || '3000K') + '</span>' +
              linkHtml +
            '</div>' +
            '<div style="display:flex;align-items:center;gap:8px;margin-top:8px;flex-wrap:wrap;">' +
              '<select data-item-finish="' + idx + '" style="width:auto;padding:5px 8px;font-size:14px;">' + finOpts + '</select>' +
              '<div class="qty-ctrl">' +
                '<button type="button" data-item-dec="' + idx + '">−</button>' +
                '<span>' + C.numUnit(it.qty, it.unitType === 'meter' ? 'מ\'' : '') + '</span>' +
                '<button type="button" data-item-inc="' + idx + '">+</button>' +
              '</div>' +
              '<button type="button" class="btn btn-sm btn-danger" data-item-del="' + idx + '">הסר</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      }).join('');
    }

    // Catalog search results
    var cat = C.getCatalog();
    var q = searchQuery.trim().toLowerCase();
    var filtered = cat.filter(function (p) {
      if (searchCat !== 'ALL' && p.category !== searchCat) return false;
      if (!q) return !p.isPassive;
      var hay = ((p.name || '') + ' ' + (p.sku || '') + ' ' + (p.watt || '') + 'w ' + (p.category || '')).toLowerCase();
      return hay.indexOf(q) !== -1;
    }).slice(0, 24);

    var catCategories = ['ALL', 'ספוטים ושקועים', 'גופים תלויים', 'צמודי תקרה וקיר', 'פסי לד', 'פרופילים', 'תאורת חוץ', 'שנאים ודרייברים', 'אביזרים'];
    var catOpts = catCategories.map(function (c) {
      return '<option value="' + C.esc(c) + '"' + (searchCat === c ? ' selected' : '') + '>' + (c === 'ALL' ? 'כל הקטגוריות (' + cat.length + ')' : C.esc(c)) + '</option>';
    }).join('');

    var searchHtml = filtered.map(function (p) {
      var link = p.productUrl ? '<a href="' + C.esc(p.productUrl) + '" target="_blank" rel="noopener noreferrer" class="small">צפה בקטלוג ↗</a>' : '';
      return '<div class="prod-item">' +
        C.imgTag(p.imageUrl, p.name, 'prod-thumb') +
        '<div class="prod-info">' +
          '<div class="prod-name">' + C.esc(p.name) + '</div>' +
          '<div class="prod-meta">' +
            '<span class="badge badge-neutral">' + C.esc(p.category) + '</span>' +
            '<span>מק"ט ' + C.numUnit(p.sku, '') + '</span>' +
            (p.watt ? '<span>' + C.numUnit(p.watt, 'W') + '</span>' : '') +
            (p.lumen ? '<span>' + C.numUnit(p.lumen, 'lm') + '</span>' : '') +
            link +
          '</div>' +
        '</div>' +
        '<button type="button" class="btn btn-sm btn-primary" data-add-prod="' + C.esc(p.id) + '">+ הוסף</button>' +
      '</div>';
    }).join('');

    return '' +
      '<div class="card">' +
        '<div class="card-header">' +
          '<div>' +
            '<h2 class="card-title">🏛️ חללי הפרויקט</h2>' +
            '<p class="card-sub">בחר חלל לעריכה או הוסף חלל חדש לפרויקט</p>' +
          '</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-sm btn-primary" id="btn-add-room">+ חלל חדש</button>' +
            '<button type="button" class="btn btn-sm" id="btn-dup-room">שכפל חלל</button>' +
            (proj.rooms.length > 1 ? '<button type="button" class="btn btn-sm btn-danger" id="btn-del-room">מחק חלל</button>' : '') +
          '</div>' +
        '</div>' +
        '<div class="room-pills">' + pills + '</div>' +
        '<div class="grid-4">' +
          '<div class="field"><label>סוג חלל</label><select id="room-type">' + presetOpts + '</select></div>' +
          '<div class="field"><label>שם החלל</label><input id="room-name" type="text" value="' + C.esc(room.name) + '"></div>' +
          '<div class="field"><label>אורך (מ\')</label><input id="room-len" type="number" step="0.1" min="0.5" max="100" value="' + room.length + '"></div>' +
          '<div class="field"><label>רוחב (מ\')</label><input id="room-wid" type="number" step="0.1" min="0.5" max="100" value="' + room.width + '"></div>' +
        '</div>' +
        '<div class="grid-3" style="margin-top:10px;">' +
          '<div class="field"><label>גובה תקרה (מ\')</label><input id="room-hgt" type="number" step="0.1" min="2" max="15" value="' + room.height + '"></div>' +
          '<div class="field"><label>יעד הארה (Lux)</label><input id="room-lux" type="number" step="10" min="20" max="2000" value="' + room.targetLux + '"></div>' +
          '<div class="field" style="justify-content:flex-end;">' +
            '<button type="button" class="btn btn-accent" id="btn-auto-design" style="width:100%;height:43px;">✨ תכנון אוטומטי חכם ועיצובי</button>' +
          '</div>' +
        '</div>' +
        (room.designNote ? '<div class="alert-box alert-info" style="margin-top:12px;"><strong>הסבר עיצובי:</strong> ' + C.esc(room.designNote) + '</div>' : '') +
        '<div class="kpi-grid" style="margin-top:12px;">' +
          '<div class="kpi-box"><div class="kpi-label">שטח החלל</div><div class="kpi-val">' + C.numUnit(m.area, 'm²') + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">עוצמת הארה ממוצעת</div><div class="kpi-val">' + C.numUnit(m.avgLux, 'Lux') + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">הספק כולל</div><div class="kpi-val">' + C.numUnit(m.totalWatts, 'W') + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">סטטוס תקן</div><div style="margin-top:4px;"><span class="badge badge-' + m.status + '">' + C.esc(m.statusText) + '</span></div></div>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-header"><h3 class="card-title">💡 גופי תאורה נבחרים בחלל (' + (room.items ? room.items.length : 0) + ')</h3></div>' +
        '<div style="display:grid;gap:8px;">' + itemsHtml + '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-header"><h3 class="card-title">🔍 חיפוש מהיר בקטלוג CLIGHT</h3></div>' +
        '<div class="grid-2" style="margin-bottom:10px;">' +
          '<input id="catalog-search-input" type="search" value="' + C.esc(searchQuery) + '" placeholder="חפש לפי דגם, מק&quot;ט או הספק (לדוגמה: 15560, COB, 12W)...">' +
          '<select id="catalog-cat-select">' + catOpts + '</select>' +
        '</div>' +
        '<div class="catalog-results">' + (searchHtml || '<div class="muted small">לא נמצאו מוצרים תואמים.</div>') + '</div>' +
      '</div>';
  }

  // =========================================================================
  // Tab 2: Client Show & Visualizer
  // =========================================================================
  function renderVisualizerTab(room) {
    var C = getC();
    var vis = C.state.visualizer;
    var sim = buildMoodBeamSvg(room, vis);

    var cctBtns = [
      { v: 2700, lbl: '2700K זהוב חם' },
      { v: 3000, lbl: '3000K חם-טבעי' },
      { v: 4000, lbl: '4000K טבעי נקי' }
    ].map(function (b) {
      return '<button type="button" class="seg-btn' + (Number(vis.cct) === b.v ? ' active' : '') + '" data-vis-cct="' + b.v + '">' + b.lbl + '</button>';
    }).join('');

    var beamBtns = [15, 24, 36, 60, 120].map(function (ang) {
      return '<button type="button" class="seg-btn' + (Number(vis.beam) === ang ? ' active' : '') + '" data-vis-beam="' + ang + '">' + C.numUnit(ang + '°', '') + '</button>';
    }).join('');

    return '' +
      '<div class="card">' +
        '<div class="card-header">' +
          '<div><h2 class="card-title">📐 פריסה אדריכלית חיה — ' + C.esc(room.name) + '</h2>' +
          '<p class="card-sub">מיקום שכבות אוטומטי: ספוטים ברשת סימטרית, תלויים מעל אי/שולחן ופסי לד היקפיים</p></div>' +
        '</div>' +
        '<div class="svg-stage">' + buildRoomSvg(room) + '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-header">' +
          '<div><h2 class="card-title">✨ סימולטור אווירה ואלומות חי מול הלקוח</h2>' +
          '<p class="card-sub">הדגם ללקוח בזמן אמת את ההבדל בין גווני אור, עמעום וזוויות אלומה</p></div>' +
        '</div>' +
        '<div class="svg-stage" style="margin-bottom:14px;">' + sim.svg + '</div>' +
        '<div class="field" style="margin-bottom:12px;">' +
          '<label>גוון אור (Kelvin)</label>' +
          '<div class="seg-group">' + cctBtns + '</div>' +
        '</div>' +
        '<div class="field" style="margin-bottom:12px;">' +
          '<label>עוצמת עמעום: ' + C.numUnit(vis.dim, '%') + '</label>' +
          '<input id="vis-dim-range" type="range" min="10" max="100" step="5" value="' + vis.dim + '">' +
        '</div>' +
        '<div class="field" style="margin-bottom:12px;">' +
          '<label>זווית אלומה (Beam Angle)</label>' +
          '<div class="seg-group">' + beamBtns + '</div>' +
        '</div>' +
        '<div class="kpi-grid">' +
          '<div class="kpi-box"><div class="kpi-label">קוטר אלומה בגובה עבודה</div><div class="kpi-val">' + C.numUnit(sim.beamDiamM, 'm') + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">עוצמת אור במרכז האלומה</div><div class="kpi-val">' + C.numUnit(sim.centerLux, 'Lux') + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">גובה תקרה</div><div class="kpi-val">' + C.numUnit(room.height, 'm') + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">גוון פעיל</div><div class="kpi-val">' + C.numUnit(vis.cct, 'K') + '</div></div>' +
        '</div>' +
      '</div>';
  }

  // =========================================================================
  // Tab 3: Presentation, Moodboard, PDF & Commercial ROI
  // =========================================================================
  function renderExportTab(proj) {
    var C = getC();
    var totalW = 0, totalFixtures = 0, totalArea = 0;
    var roomRows = proj.rooms.map(function (r) {
      var m = C.engine.calcRoomMetrics(r);
      totalW += m.totalWatts;
      totalFixtures += m.fixtureCount;
      totalArea += m.area;
      return '<tr>' +
        '<td><strong>' + C.esc(r.name) + '</strong></td>' +
        '<td>' + C.numUnit(m.area, 'm²') + '</td>' +
        '<td>' + C.numUnit(m.fixtureCount, 'גופים') + '</td>' +
        '<td>' + C.numUnit(m.avgLux, 'Lux') + '</td>' +
        '<td>' + C.numUnit(m.totalWatts, 'W') + '</td>' +
      '</tr>';
    }).join('');

    // Commercial ROI math
    var oldTotalW = Math.max(totalW * 2.5, totalFixtures * roiState.oldWattsPerFixture);
    var savedKw = Math.max(0, (oldTotalW - totalW) / 1000);
    var annualSavedKwh = Math.round(savedKw * roiState.hoursPerDay * roiState.daysPerYear);
    var annualSavedNis = Math.round(annualSavedKwh * roiState.kwhPrice);
    var paybackMonths = annualSavedNis > 0 ? Math.round((roiState.investmentNis / annualSavedNis) * 12) : 0;

    return '' +
      '<div class="card">' +
        '<div class="card-header">' +
          '<div><h2 class="card-title">📄 הצגת פרויקט וייצוא ללקוח</h2>' +
          '<p class="card-sub">סיכום אדריכלי נקי (ללא רעש טכני מיותר) עם ייצוא PDF וואטסאפ</p></div>' +
        '</div>' +
        '<div class="grid-2" style="margin-bottom:12px;">' +
          '<div class="field"><label>שם הפרויקט</label><input id="exp-proj-name" type="text" value="' + C.esc(proj.name) + '"></div>' +
          '<div class="field"><label>שם הלקוח / אדריכל</label><input id="exp-client-name" type="text" value="' + C.esc(proj.clientName || '') + '" placeholder="לדוגמה: משפחת כהן / סטודיו אדריכלות"></div>' +
        '</div>' +
        '<div class="kpi-grid" style="margin-bottom:14px;">' +
          '<div class="kpi-box"><div class="kpi-label">חללים בפרויקט</div><div class="kpi-val">' + C.numUnit(proj.rooms.length, '') + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">שטח כולל</div><div class="kpi-val">' + C.numUnit(C.round1(totalArea), 'm²') + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">סה"כ גופים / קווים</div><div class="kpi-val">' + C.numUnit(totalFixtures, '') + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">הספק תאורה כולל</div><div class="kpi-val">' + C.numUnit(C.round1(totalW), 'W') + '</div></div>' +
        '</div>' +
        '<div class="table-wrap" style="margin-bottom:14px;">' +
          '<table class="data-table"><thead><tr><th>חלל</th><th>שטח</th><th>גופים</th><th>הארה ממוצעת</th><th>הספק</th></tr></thead><tbody>' + roomRows + '</tbody></table>' +
        '</div>' +
        '<label style="display:flex;align-items:center;gap:8px;margin-bottom:14px;font-size:14px;font-weight:700;cursor:pointer;">' +
          '<input id="chk-include-elec" type="checkbox" style="width:20px;height:20px;"' + (C.state.includeElectricianPdf ? ' checked' : '') + '>' +
          'כלול נספח חשמלאי במפרט ה-PDF (שנאים, מפל מתח והמלצות כבלים)' +
        '</label>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-accent" id="btn-pdf-moodboard">🎨 גיליון השראה לאדריכל (Moodboard PDF)</button>' +
          '<button type="button" class="btn btn-primary" id="btn-pdf-spec">📄 מפרט והנדסת ביצוע (PDF רשמי)</button>' +
          '<button type="button" class="btn btn-wa" id="btn-wa-client">💬 העתק סיכום מעוצב לוואטסאפ</button>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-header"><h3 class="card-title">💰 מחשבון חיסכון והחזר השקעה (ROI) ללקוחות מסחריים</h3></div>' +
        '<div class="grid-4">' +
          '<div class="field"><label>הספק גוף ישן (W)</label><input id="roi-old-w" type="number" value="' + roiState.oldWattsPerFixture + '"></div>' +
          '<div class="field"><label>שעות עבודה ליום</label><input id="roi-hrs" type="number" value="' + roiState.hoursPerDay + '"></div>' +
          '<div class="field"><label>תעריף קוט"ש (₪)</label><input id="roi-kwh" type="number" step="0.02" value="' + roiState.kwhPrice + '"></div>' +
          '<div class="field"><label>עלות שדרוג (₪)</label><input id="roi-inv" type="number" step="100" value="' + roiState.investmentNis + '"></div>' +
        '</div>' +
        '<div class="kpi-grid" style="margin-top:12px;">' +
          '<div class="kpi-box"><div class="kpi-label">חיסכון חשמל שנתי</div><div class="kpi-val">' + C.numUnit(annualSavedKwh, 'kWh') + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">חיסכון כספי שנתי</div><div class="kpi-val">' + C.numUnit('₪' + annualSavedNis.toLocaleString('he-IL'), '') + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">החזר השקעה משוער</div><div class="kpi-val">' + C.numUnit(paybackMonths, 'חודשים') + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">חיסכון ב-5 שנים</div><div class="kpi-val">' + C.numUnit('₪' + (annualSavedNis * 5).toLocaleString('he-IL'), '') + '</div></div>' +
        '</div>' +
      '</div>';
  }

  function buildClientWhatsAppText(proj) {
    var C = getC();
    var a = C.state.agent;
    var lines = [];
    lines.push('✨ *הצעת תכנון תאורה — CLIGHT LED*');
    lines.push('פרויקט: *' + proj.name + '*' + (proj.clientName ? ' | לקוח: ' + proj.clientName : ''));
    lines.push('תאריך: ' + C.formatDate());
    lines.push('');

    for (var r = 0; r < proj.rooms.length; r++) {
      var rm = proj.rooms[r];
      var m = C.engine.calcRoomMetrics(rm);
      lines.push('▪️ *' + rm.name + '* (' + rm.length + '×' + rm.width + ' מ\', ~' + m.avgLux + ' Lux):');
      if (!rm.items || !rm.items.length) {
        lines.push('   - טרם נבחרו גופים');
      } else {
        for (var i = 0; i < rm.items.length; i++) {
          var it = rm.items[i];
          lines.push('   • ' + it.name + ' (מק"ט ' + it.sku + ') — ' + it.qty + ' ' + (it.unitType === 'meter' ? 'מ\'' : 'יח\'') + ' | גימור: ' + (it.finish || 'שחור מט'));
        }
      }
      lines.push('');
    }

    if (a.notes) {
      lines.push('📌 ' + a.notes);
      lines.push('');
    }
    lines.push('בברכה,');
    lines.push('*' + a.name + '*');
    if (a.phone) lines.push('📞 ' + a.phone);
    if (a.email) lines.push('✉️ ' + a.email);
    return lines.join('\n');
  }

  // =========================================================================
  // Sticky Desktop Side Panel (Live SVG Preview + Quick Mood Card)
  // =========================================================================
  function renderSidePreview(room) {
    var C = getC();
    var m = C.engine.calcRoomMetrics(room);
    var sim = buildMoodBeamSvg(room, C.state.visualizer);
    return '' +
      '<div class="card">' +
        '<div class="card-header">' +
          '<h3 class="card-title">👁️ תצוגה חיה — ' + C.esc(room.name) + '</h3>' +
          '<span class="badge badge-' + m.status + '">' + C.numUnit(m.avgLux, 'Lux') + '</span>' +
        '</div>' +
        '<div class="svg-stage" style="margin-bottom:12px;">' + buildRoomSvg(room) + '</div>' +
        '<div class="svg-stage">' + sim.svg + '</div>' +
      '</div>';
  }

  // =========================================================================
  // Main Render & Event Binding
  // =========================================================================
  function render(mainEl, sideEl) {
    var C = getC();
    var proj = C.getActiveProject();
    var room = C.getActiveRoom();
    var tab = C.state.salesTab || 'studio';

    if (tab === 'studio') mainEl.innerHTML = renderStudioTab(proj, room);
    else if (tab === 'visualizer') mainEl.innerHTML = renderVisualizerTab(room);
    else mainEl.innerHTML = renderExportTab(proj);

    if (sideEl) sideEl.innerHTML = renderSidePreview(room);

    bindEvents(mainEl, proj, room);
  }

  function bindEvents(mainEl, proj, room) {
    var C = getC();

    // Room selection
    mainEl.querySelectorAll('[data-select-room]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        proj.activeRoomId = btn.getAttribute('data-select-room');
        C.saveState();
        C.renderApp();
      });
    });

    var addRoomBtn = mainEl.querySelector('#btn-add-room');
    if (addRoomBtn) {
      addRoomBtn.addEventListener('click', function () {
        var r = C.createDefaultRoom('kitchen');
        r.name = 'חלל ' + (proj.rooms.length + 1);
        proj.rooms.push(r);
        proj.activeRoomId = r.id;
        C.saveState();
        C.renderApp();
      });
    }

    var dupRoomBtn = mainEl.querySelector('#btn-dup-room');
    if (dupRoomBtn) {
      dupRoomBtn.addEventListener('click', function () {
        var copy = JSON.parse(JSON.stringify(room));
        copy.id = C.uid('room');
        copy.name = room.name + ' (עותק)';
        proj.rooms.push(copy);
        proj.activeRoomId = copy.id;
        C.saveState();
        C.renderApp();
      });
    }

    var delRoomBtn = mainEl.querySelector('#btn-del-room');
    if (delRoomBtn) {
      delRoomBtn.addEventListener('click', function () {
        if (proj.rooms.length <= 1) return;
        proj.rooms = proj.rooms.filter(function (r) { return r.id !== room.id; });
        proj.activeRoomId = proj.rooms[0].id;
        C.saveState();
        C.renderApp();
      });
    }

    // Room property inputs
    var rType = mainEl.querySelector('#room-type');
    if (rType) {
      rType.addEventListener('change', function () {
        var preset = C.engine.ROOM_PRESETS[rType.value];
        room.type = rType.value;
        if (preset) {
          room.name = preset.label;
          room.length = preset.length;
          room.width = preset.width;
          room.height = preset.height;
          room.targetLux = preset.targetLux;
        }
        C.saveState();
        C.renderApp();
      });
    }

    function bindNumInput(sel, key) {
      var el = mainEl.querySelector(sel);
      if (!el) return;
      el.addEventListener('change', function () {
        room[key] = key === 'name' ? el.value : (Number(el.value) || room[key]);
        C.saveState();
        C.renderApp();
      });
    }
    bindNumInput('#room-name', 'name');
    bindNumInput('#room-len', 'length');
    bindNumInput('#room-wid', 'width');
    bindNumInput('#room-hgt', 'height');
    bindNumInput('#room-lux', 'targetLux');

    var autoBtn = mainEl.querySelector('#btn-auto-design');
    if (autoBtn) {
      autoBtn.addEventListener('click', function () { runSmartAutoDesign(room); });
    }

    // Room item controls
    mainEl.querySelectorAll('[data-item-inc]').forEach(function (b) {
      b.addEventListener('click', function () {
        var idx = Number(b.getAttribute('data-item-inc'));
        if (room.items[idx]) {
          room.items[idx].qty = C.round1((Number(room.items[idx].qty) || 1) + 1);
          C.saveState();
          C.renderApp();
        }
      });
    });

    mainEl.querySelectorAll('[data-item-dec]').forEach(function (b) {
      b.addEventListener('click', function () {
        var idx = Number(b.getAttribute('data-item-dec'));
        if (room.items[idx]) {
          var next = C.round1((Number(room.items[idx].qty) || 1) - 1);
          if (next <= 0) room.items.splice(idx, 1);
          else room.items[idx].qty = next;
          C.saveState();
          C.renderApp();
        }
      });
    });

    mainEl.querySelectorAll('[data-item-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        var idx = Number(b.getAttribute('data-item-del'));
        room.items.splice(idx, 1);
        C.saveState();
        C.renderApp();
      });
    });

    mainEl.querySelectorAll('[data-item-finish]').forEach(function (s) {
      s.addEventListener('change', function () {
        var idx = Number(s.getAttribute('data-item-finish'));
        if (room.items[idx]) {
          room.items[idx].finish = s.value;
          C.saveState();
        }
      });
    });

    // Catalog search
    var sInput = mainEl.querySelector('#catalog-search-input');
    if (sInput) {
      sInput.addEventListener('input', function () {
        searchQuery = sInput.value;
        C.renderApp();
        var ref = document.getElementById('catalog-search-input');
        if (ref) { ref.focus(); ref.setSelectionRange(ref.value.length, ref.value.length); }
      });
    }

    var sCat = mainEl.querySelector('#catalog-cat-select');
    if (sCat) {
      sCat.addEventListener('change', function () {
        searchCat = sCat.value;
        C.renderApp();
      });
    }

    mainEl.querySelectorAll('[data-add-prod]').forEach(function (b) {
      b.addEventListener('click', function () {
        var prod = C.getProductById(b.getAttribute('data-add-prod'));
        if (!prod) return;
        var existing = room.items.find(function (x) { return x.id === prod.id; });
        if (existing) existing.qty = C.round1((Number(existing.qty) || 1) + 1);
        else room.items.push(makeRoomItem(prod, prod.unitType === 'meter' ? 3 : 2, 'שחור מט'));
        C.saveState();
        C.toast('נוסף לחלל: ' + prod.name);
        C.renderApp();
      });
    });

    // Visualizer controls
    mainEl.querySelectorAll('[data-vis-cct]').forEach(function (b) {
      b.addEventListener('click', function () {
        C.state.visualizer.cct = Number(b.getAttribute('data-vis-cct'));
        C.saveState();
        C.renderApp();
      });
    });

    mainEl.querySelectorAll('[data-vis-beam]').forEach(function (b) {
      b.addEventListener('click', function () {
        C.state.visualizer.beam = Number(b.getAttribute('data-vis-beam'));
        C.saveState();
        C.renderApp();
      });
    });

    var dimSlider = mainEl.querySelector('#vis-dim-range');
    if (dimSlider) {
      dimSlider.addEventListener('input', function () {
        C.state.visualizer.dim = Number(dimSlider.value);
        C.saveState();
        C.renderApp();
      });
    }

    // Export tab controls
    var expProj = mainEl.querySelector('#exp-proj-name');
    if (expProj) {
      expProj.addEventListener('change', function () {
        proj.name = expProj.value.trim() || proj.name;
        C.saveState();
        C.renderApp();
      });
    }

    var expClient = mainEl.querySelector('#exp-client-name');
    if (expClient) {
      expClient.addEventListener('change', function () {
        proj.clientName = expClient.value.trim();
        C.saveState();
      });
    }

    var chkElec = mainEl.querySelector('#chk-include-elec');
    if (chkElec) {
      chkElec.addEventListener('change', function () {
        C.state.includeElectricianPdf = chkElec.checked;
        C.saveState();
      });
    }

    var btnMood = mainEl.querySelector('#btn-pdf-moodboard');
    if (btnMood) btnMood.addEventListener('click', function () { root.CLIGHT_EXPORT.exportMoodboardPdf(); });

    var btnSpec = mainEl.querySelector('#btn-pdf-spec');
    if (btnSpec) btnSpec.addEventListener('click', function () { root.CLIGHT_EXPORT.exportSpecPdf(C.state.includeElectricianPdf); });

    var btnWa = mainEl.querySelector('#btn-wa-client');
    if (btnWa) btnWa.addEventListener('click', function () { C.openWhatsApp(buildClientWhatsAppText(proj)); });

    // ROI inputs
    function bindRoi(sel, key) {
      var el = mainEl.querySelector(sel);
      if (!el) return;
      el.addEventListener('change', function () {
        roiState[key] = Math.max(0.01, Number(el.value) || roiState[key]);
        C.renderApp();
      });
    }
    bindRoi('#roi-old-w', 'oldWattsPerFixture');
    bindRoi('#roi-hrs', 'hoursPerDay');
    bindRoi('#roi-kwh', 'kwhPrice');
    bindRoi('#roi-inv', 'investmentNis');
  }

  root.CLIGHT_SALES = {
    render: render,
    buildRoomSvg: buildRoomSvg
  };
})(typeof window !== 'undefined' ? window : globalThis);
