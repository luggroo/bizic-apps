(() => {
    const PERSON_ERAS = [
      { key: 'pre_song',   short: '五代前', label: '南北朝—五代 (≤959)', color: '#253c6b', lo: 470,  hi: 959  },
      { key: 'song',       short: '宋',     label: '宋代 (960–1278)',     color: '#365e96', lo: 960,  hi: 1278 },
      { key: 'yuan',       short: '元',     label: '元代 (1279–1367)',    color: '#1e7a78', lo: 1279, hi: 1367 },
      { key: 'ming_early', short: '明前',   label: '明前期 (1368–1449)',  color: '#4d7c3f', lo: 1368, hi: 1449 },
      { key: 'ming_mid',   short: '明中',   label: '明中期 (1450–1521)',  color: '#b0731e', lo: 1450, hi: 1521 },
      { key: 'ming_late',  short: '明后',   label: '明后期 (1522–1644)',  color: '#c45328', lo: 1522, hi: 1644 },
      { key: 'qing',       short: '清',     label: '清代 (1645–1838)',    color: '#a82438', lo: 1645, hi: 1838 },
      { key: 'undated',    short: '未详',   label: '年代未详／谱传',      color: '#727d78', lo: null, hi: null }
    ];

    const RECORD_ERAS = [
      { key: 'rec_pre_yuan',   short: '宋及以前', label: '宋及以前正史／墓志', color: '#253c6b' },
      { key: 'rec_yuan',       short: '元代文献', label: '元代（招捕总录／元史）', color: '#1e7a78' },
      { key: 'rec_ming_early', short: '明初实录', label: '明前中期实录 (1371–1509)', color: '#4d7c3f' },
      { key: 'rec_ming_late',  short: '明后碑录', label: '明中后期碑铭与实录', color: '#b0731e' },
      { key: 'rec_qing_early', short: '清康乾志', label: '清康乾碑铭与志书', color: '#c45328' },
      { key: 'rec_qing_late',  short: '清嘉道志', label: '清嘉道同光方志／碑刻', color: '#a82438' },
      { key: 'rec_modern',     short: '现代辑录', label: '近现代辑录与谱传', color: '#727d78' }
    ];

    const PE_MAP = Object.fromEntries(PERSON_ERAS.map(e => [e.key, e]));
    const RE_MAP = Object.fromEntries(RECORD_ERAS.map(e => [e.key, e]));

    const MAJOR_LABELS = [
      ['石柱', 108.28, 30.14], ['彭水', 108.20, 29.36], ['黔江', 108.71, 29.52],
      ['酉阳', 108.78, 28.92], ['秀山', 109.00, 28.45], ['利川', 108.82, 30.34],
      ['恩施', 109.56, 30.45], ['建始', 109.75, 30.62], ['巴东', 110.34, 30.68],
      ['秭归', 110.68, 30.79], ['五峰', 110.72, 30.06], ['长阳', 110.95, 30.48],
      ['咸丰', 108.86, 29.62], ['宣恩', 109.68, 29.85], ['来凤', 109.22, 29.36],
      ['鹤峰', 110.21, 29.93], ['龙山', 109.49, 29.30], ['桑植', 110.20, 29.46],
      ['石门', 111.02, 29.82], ['慈利', 110.95, 29.29], ['永定', 110.47, 29.01],
      ['永顺', 110.14, 28.96], ['保靖', 109.58, 28.66], ['古丈', 110.03, 28.58],
      ['花垣', 109.46, 28.42], ['泸溪', 110.02, 28.20]
    ];

    const $ = id => document.getElementById(id);

    const state = {
      view: 'map',           // map | contraction | table | matrix
      mapMode: 'scatter_p',  // scatter_p | scatter_r | heatmap | contraction
      rankBy: 'county',      // county | town
      tableScope: 'all',     // all | located | unlocated
      tableSort: 'py_asc',
      peKey: 'all',          // 'all' or one PERSON_ERAS key
      reKey: 'all',
      tier: 'all',           // all | ab | cn | u
      glossSub: 'all',
      topic: 'all',
      loc: 'all_loc',
      yrLo: 470,
      yrHi: 1840,
      exactYrOnly: false,
      noLegend: false,
      q: '',
      kdeMethod: 'm1',
      kdeSigma: 15,
      useDenom: true,
      lyrTusi: false,
      lyrLbl: true,
      pinnedId: null,
      pinnedClusterKey: null,
      hlTownIds: new Set(),
      hlCountyIdx: -1,
      zoom: { k: 1, tx: 0, ty: 0 }
    };

    let DATA = null;
    let townById = new Map();
    let townElById = new Map();
    let countyElByIdx = new Map();
    let countyFillElByIdx = new Map();
    let countyCenterByIdx = new Map();
    let activeTownStats = new Map();
    let activeHanOnlyTowns = new Map();
    let lastMatched = [];

    function esc(s) {
      return String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
    }

    function shortCounty(name) {
      if (!name) return '';
      const s = name.replace(/(?:土家族苗族|苗族土家族|仡佬族苗族|土家族|苗族)自治县$/, '');
      return s.length > 2 ? s.replace(/[县市区]$/, '') : s;
    }

    function horizonColor(yr) {
      if (yr <= 1449) return '#6889b5';
      if (yr <= 1525) return '#4ca397';
      if (yr <= 1644) return '#d4943a';
      return '#be3b4e';
    }

    function proj(lon, lat) {
      const [lonMin, latMin, lonMax, latMax] = DATA.bbox;
      const [gx, gy] = DATA.grid;
      return [(lon - lonMin) / (lonMax - lonMin) * gx, (latMax - lat) / (latMax - latMin) * gy];
    }

    async function decodePayload() {
      const b64 = (window.NAMES_GIS_B64 || '').trim().replace(/\s+/g, '');
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      return await new Response(stream).json();
    }

    function unpackRecord(a) {
      return {
        id: a[0], name: a[1], alt: a[2], dateStr: a[3],
        py: a[4], pe: a[5], exactYr: a[6] === 1,
        ry: a[7], rSrc: a[8], re: a[9],
        status: a[10], isLegend: a[11] === 1,
        role: a[12], tusi: a[13], origPlace: a[14], modPlace: a[15],
        locCert: a[16], locLevel: a[17],
        cIdxs: a[18], tids: a[19],
        lon: a[20], lat: a[21],
        gRaw: a[22], gTier: a[23], gGroup: a[24],
        gloss: a[25], ipa: a[26], mIpa: a[27], proto: a[28],
        weather: a[29], sfx: a[30],
        source: a[31], quote: a[32], url: a[33], note: a[34],
        evIdx: a[35]
      };
    }

    function unpackNeg(a) {
      return { y0: a[0], y1: a[1], tid: a[2], cIdxs: a[3], label: a[4], source: a[5], nNames: a[6], nEvents: a[7], kind: a[8] };
    }

    function tierBucket(r) {
      if (r.gTier === 'A' || r.gTier === 'B') return 'ab';
      if (r.gTier === 'C' || r.gTier === 'P') return 'cn';
      return 'u';
    }

    function matchesFilter(r, opts = {}) {
      if (!opts.ignorePe && state.peKey !== 'all' && r.pe !== state.peKey) return false;
      if (!opts.ignoreRe && state.reKey !== 'all' && r.re !== state.reKey) return false;
      if (state.exactYrOnly && !r.exactYr) return false;
      if (state.noLegend && (r.isLegend || r.re === 'rec_modern')) return false;

      if (!opts.ignoreYr) {
        if (r.py !== null) {
          if (r.py < state.yrLo || r.py > state.yrHi) return false;
        } else if (state.yrLo > 470 || state.yrHi < 1840) {
          return false;
        }
      }

      if (!opts.ignoreTier && state.tier !== 'all' && tierBucket(r) !== state.tier) return false;
      if (state.glossSub === 'ab_tujia' && r.gGroup !== 'glossed_strong') return false;
      if (state.glossSub === 'ab_han' && r.gGroup !== 'glossed_han') return false;
      if (state.glossSub === 'morph_only' && !String(r.gRaw).includes('词素')) return false;
      if (state.glossSub === 'u_pure' && r.gTier !== 'U') return false;

      if (state.topic === 'sfx_a' && r.sfx !== 'A_fric') return false;
      if (state.topic === 'sfx_b' && r.sfx !== 'B_affr') return false;
      if (state.topic === 'sfx_ab' && !(r.sfx === 'A_fric' || r.sfx === 'B_affr')) return false;
      if (state.topic === 'sfx_bi' && r.sfx !== 'bi') return false;
      if (state.topic === 'weather' && !r.weather) return false;

      if (state.q) {
        const q = state.q.toLowerCase();
        const cNames = r.cIdxs.map(i => DATA.cntyNames[i] || '').join(' ');
        const hay = [r.id, r.name, r.alt, r.dateStr, r.tusi, r.origPlace, r.modPlace, cNames, r.gloss, r.ipa, r.mIpa, r.weather, r.source, r.quote].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }

    function matchesLoc(r) {
      if (r.lon === null || r.lat === null) return false;
      if (state.loc === 'single_cnty') return r.locLevel === 'exact_town' || r.locLevel === 'tusi_seat' || r.locLevel === 'single_county';
      if (state.loc === 'exact_town') return r.locLevel === 'exact_town' || r.locLevel === 'tusi_seat';
      return true;
    }

    function negMatchesEra(nc) {
      let effLo = state.yrLo, effHi = state.yrHi;
      if (state.peKey !== 'all') {
        const pe = PE_MAP[state.peKey];
        if (!pe || pe.lo === null) return false;
        effLo = Math.max(effLo, pe.lo);
        effHi = Math.min(effHi, pe.hi);
      }
      return Math.max(nc.y0, effLo) <= Math.min(nc.y1, effHi);
    }

    /* ── Build Static SVG Map Base ── */
    function buildVectorBase() {
      const NS = 'http://www.w3.org/2000/svg';
      const gCountyFill = $('g-county-fill'), gTowns = $('g-towns'), gCounties = $('g-counties');
      const gTusi = $('g-tusi'), gLabels = $('g-labels');

      gTowns.innerHTML = '';
      for (const [tid, ci, tname, cx, cy, d] of DATA.towns) {
        townById.set(tid, { tid, ci, county: DATA.cntyNames[ci], town: tname, cx, cy });
        if (!d) continue;
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', d);
        p.setAttribute('stroke', 'none');
        p.addEventListener('mouseenter', ev => showTownHover(ev, tid));
        p.addEventListener('mousemove', moveHover);
        p.addEventListener('mouseleave', hideHover);
        gTowns.appendChild(p);
        townElById.set(tid, p);
      }

      gCountyFill.innerHTML = '';
      gCounties.innerHTML = '';
      for (const [ci, zh, cx, cy, d] of DATA.counties) {
        if (ci >= 0) countyCenterByIdx.set(ci, [cx, cy]);
        if (!d) continue;
        if (ci >= 0) {
          const cf = document.createElementNS(NS, 'path');
          cf.setAttribute('d', d);
          cf.setAttribute('fill', 'transparent');
          cf.setAttribute('stroke', 'none');
          cf.setAttribute('pointer-events', 'none');
          gCountyFill.appendChild(cf);
          countyFillElByIdx.set(ci, cf);
        }
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', d);
        p.setAttribute('fill', 'none');
        if (ci < 0) {
          p.setAttribute('stroke', '#e3e9e5');
          p.setAttribute('stroke-width', '0.65');
        }
        p.setAttribute('pointer-events', 'none');
        gCounties.appendChild(p);
        if (ci >= 0) countyElByIdx.set(ci, p);
      }

      gTusi.innerHTML = '';
      for (const [tzh, tcnty, ttown, lon, lat] of DATA.tusi) {
        const [x, y] = proj(lon, lat);
        const rect = document.createElementNS(NS, 'rect');
        rect.setAttribute('x', (x - 4.5).toFixed(1));
        rect.setAttribute('y', (y - 4.5).toFixed(1));
        rect.setAttribute('width', '9');
        rect.setAttribute('height', '9');
        rect.setAttribute('fill', '#fff');
        rect.setAttribute('fill-opacity', '0.85');
        rect.setAttribute('stroke', '#702a65');
        rect.setAttribute('stroke-width', '1.9');
        rect.addEventListener('mouseenter', ev => showSimpleHover(ev, `土司治所 · ${tzh}`, `${tcnty} ${ttown}`));
        rect.addEventListener('mousemove', moveHover);
        rect.addEventListener('mouseleave', hideHover);
        gTusi.appendChild(rect);
      }

      gLabels.innerHTML = '';
      for (const [cname, lon, lat] of MAJOR_LABELS) {
        const [x, y] = proj(lon, lat);
        const txt = document.createElementNS(NS, 'text');
        txt.setAttribute('x', x.toFixed(1));
        txt.setAttribute('y', y.toFixed(1));
        txt.setAttribute('text-anchor', 'middle');
        txt.setAttribute('dominant-baseline', 'central');
        txt.setAttribute('font-size', '18');
        txt.setAttribute('font-weight', '600');
        txt.setAttribute('fill', '#465450');
        txt.setAttribute('fill-opacity', '0.82');
        txt.setAttribute('stroke', '#ffffff');
        txt.setAttribute('stroke-width', '3.6');
        txt.setAttribute('paint-order', 'stroke');
        txt.setAttribute('pointer-events', 'none');
        txt.textContent = cname;
        gLabels.appendChild(txt);
      }
    }

    /* ── Hover Card & Pinned Evidence Card (#detail) ── */
    function isPinned() { return state.pinnedId !== null; }

    function positionHover(ev) {
      const box = $('detail');
      if (box.hidden || box.classList.contains('pin')) return;
      const bw = box.offsetWidth || 310, bh = box.offsetHeight || 140;
      let left = ev.clientX + 16, top = ev.clientY + 14;
      if (left + bw > window.innerWidth - 12) left = Math.max(10, ev.clientX - bw - 14);
      if (top + bh > window.innerHeight - 12) top = Math.max(10, ev.clientY - bh - 12);
      box.style.left = `${left}px`;
      box.style.top = `${top}px`;
    }

    function moveHover(ev) { if (!isPinned()) positionHover(ev); }
    function hideHover() { if (!isPinned()) $('detail').hidden = true; }

    function showSimpleHover(ev, title, sub) {
      if (isPinned()) return;
      const box = $('detail');
      box.classList.remove('pin');
      box.innerHTML = `<div class="tt-name">${esc(title)}</div><div class="tt-row">${esc(sub)}</div>`;
      box.hidden = false;
      positionHover(ev);
    }

    function showTownHover(ev, tid) {
      if (isPinned()) return;
      const info = townById.get(tid);
      if (!info) return;
      const st = activeTownStats.get(tid);
      const han = activeHanOnlyTowns.get(tid);
      const showThree = state.mapMode === 'heatmap' && state.useDenom;
      if (!st && !han) return;

      const box = $('detail');
      box.classList.remove('pin');
      let html = `<div class="tt-name">${esc(shortCounty(info.county))} · ${esc(info.town)}</div>`;
      if (st) {
        const span = st.minY < 9999 ? `${st.minY}—${st.maxY}` : '未详';
        html += `<div class="tt-row"><b>${st.count}</b> 条土家语人名（独立事件 ${st.evSet.size} 次 · ${span}）</div>`;
        html += `<div class="tt-row">${esc(st.names.slice(0, 5).join('、'))}${st.names.length > 5 ? ' 等' : ''}</div>`;
      } else if (han && showThree) {
        html += `<div class="tt-row" style="color:#253c6b"><b>确有人名记载但全为汉名</b>（${han.y0}—${han.y1}）</div>`;
        html += `<div class="tt-row">${esc(han.label)}</div>`;
      }
      box.innerHTML = html;
      box.hidden = false;
      positionHover(ev);
    }

    function showRecordHover(ev, r) {
      if (isPinned()) return;
      const box = $('detail');
      box.classList.remove('pin');
      const place = r.modPlace || r.cIdxs.map(i => shortCounty(DATA.cntyNames[i])).join('／') || r.origPlace || '地望待考';
      let html = `<div><span class="tt-name">${esc(r.name)}</span>${r.ipa ? `<span class="tt-ipa">${esc(r.ipa)}</span>` : ''}</div>`;
      html += `<div class="tt-row"><b>${esc(r.dateStr || '年代未详')}</b>　${esc(r.rSrc || '')}</div>`;
      html += `<div class="tt-row">${esc(place)}</div>`;
      if (r.gloss && r.gloss !== '未释') html += `<div class="tt-row">释读：<b>${esc(r.gloss)}</b>（${esc(r.gRaw)}）</div>`;
      box.innerHTML = html;
      box.hidden = false;
      positionHover(ev);
    }

    function showClusterHover(ev, cl) {
      if (isPinned()) return;
      if (cl.recs.length === 1) { showRecordHover(ev, cl.recs[0]); return; }
      const box = $('detail');
      box.classList.remove('pin');
      const yrs = cl.recs.map(r => r.py).filter(y => y !== null);
      const span = yrs.length ? (Math.min(...yrs) === Math.max(...yrs) ? `${yrs[0]}` : `${Math.min(...yrs)}—${Math.max(...yrs)}`) : '年代未详';
      const ab = cl.recs.filter(r => tierBucket(r) === 'ab').length;
      const cn = cl.recs.filter(r => tierBucket(r) === 'cn').length;
      const u = cl.recs.length - ab - cn;
      const names = cl.recs.slice(0, 6).map(r => r.name).join('、') + (cl.recs.length > 6 ? ' 等' : '');
      box.innerHTML = `
        <div class="tt-name">${esc(cl.label)}</div>
        <div class="tt-row"><b>${cl.recs.length}</b> 条人名 · ${esc(span)}（可信 ${ab} / 候选 ${cn} / 未释 ${u}）</div>
        <div class="tt-row">${esc(names)}</div>
        <div class="tt-row" style="color:var(--teal)">点击查看该地全部条目录证</div>`;
      box.hidden = false;
      positionHover(ev);
    }

    function openClusterDetail(cl) {
      if (cl.recs.length === 1) { openDetail(cl.recs[0]); return; }
      state.pinnedId = null;
      state.pinnedClusterKey = cl.key;
      state.hlTownIds = new Set(cl.tids || []);
      state.hlCountyIdx = (cl.tids.length === 0 && cl.cIdxs.length === 1) ? cl.cIdxs[0] : -1;

      const sorted = [...cl.recs].sort((a, b) => (a.py ?? 9999) - (b.py ?? 9999));
      const yrs = sorted.map(r => r.py).filter(y => y !== null);
      const span = yrs.length ? (Math.min(...yrs) === Math.max(...yrs) ? `${yrs[0]}` : `${Math.min(...yrs)}—${Math.max(...yrs)}`) : '年代未详';

      const box = $('detail');
      box.style.left = '';
      box.style.top = '';
      box.classList.add('pin');
      box.innerHTML = `
        <div class="drawer-head">
          <div>
            <h2>${esc(cl.label)}</h2>
            <span class="sub-meta">共 ${sorted.length} 条人名 · ${esc(span)}</span>
          </div>
          <button type="button" id="detailClose" class="drawer-close" aria-label="关闭列表">
            <svg class="icon" aria-hidden="true"><use href="#ic-close"/></svg>
          </button>
        </div>
        <ul class="cluster-list">
          ${sorted.map(r => {
            const b = tierBucket(r);
            const cls = b === 'ab' ? 'tb-ab' : (b === 'cn' ? 'tb-cn' : 'tb-u');
            return `<li data-rid="${esc(r.id)}">
              <div><span class="cl-name">${esc(r.name)}</span>${r.ipa ? `<span class="cl-ipa">${esc(r.ipa)}</span>` : ''}</div>
              <div class="cl-yr">${esc(r.dateStr || '未详')} <span class="tier-badge ${cls}">${esc(r.gTier)}</span></div>
              <div class="cl-sub">${esc(r.gloss && r.gloss !== '未释' ? r.gloss : (r.rSrc || '—'))}${r.gloss && r.gloss !== '未释' && r.rSrc ? ` · ${esc(r.rSrc)}` : ''}</div>
            </li>`;
          }).join('')}
        </ul>`;
      box.hidden = false;
      $('curtain').hidden = false;
      $('detailClose').onclick = closeAllOverlays;
      box.querySelectorAll('li[data-rid]').forEach(li => {
        li.onclick = () => {
          const rec = sorted.find(x => x.id === li.dataset.rid);
          if (rec) openDetail(rec, cl);
        };
      });
      $('detailClose').focus();
      renderAll();
    }

    function openDetail(r, fromCluster = null) {
      state.pinnedId = r.id;
      state.pinnedClusterKey = fromCluster ? fromCluster.key : null;
      state.hlTownIds = new Set(r.tids || []);
      state.hlCountyIdx = (r.tids.length === 0 && r.cIdxs.length === 1) ? r.cIdxs[0] : -1;

      const cNames = r.cIdxs.map(i => shortCounty(DATA.cntyNames[i])).join('、') || '宏地域／县级未定';
      const tNames = (r.tids || []).map(tid => {
        const t = townById.get(tid);
        return t ? `${shortCounty(t.county)} · ${t.town}` : '';
      }).filter(Boolean).join('、');

      const box = $('detail');
      box.style.left = '';
      box.style.top = '';
      box.classList.add('pin');
      box.innerHTML = `
        <div class="drawer-head">
          <div>
            ${fromCluster ? `<button type="button" id="detailBack" class="drawer-back">← 返回 ${esc(fromCluster.label)}（${fromCluster.recs.length} 条）</button>` : ''}
            <h2>${esc(r.name)}${r.ipa ? `<span class="sub-ipa">${esc(r.ipa)}</span>` : ''}</h2>
            <span class="sub-meta">${esc(r.id)}${r.alt ? ` · 异写：${esc(r.alt)}` : ''} · ${esc(r.gRaw)}</span>
          </div>
          <button type="button" id="detailClose" class="drawer-close" aria-label="关闭证据卡">
            <svg class="icon" aria-hidden="true"><use href="#ic-close"/></svg>
          </button>
        </div>
        <section>
          <h3>年代与史源</h3>
          <dl class="kv-list">
            <dt>人物年代</dt><dd>${esc(r.dateStr || '年代未详')}（${esc(PE_MAP[r.pe]?.label || r.pe)}）</dd>
            <dt>最早文献</dt><dd>${esc(r.rSrc || '未详')}（${esc(RE_MAP[r.re]?.label || r.re)}）</dd>
            <dt>身份建置</dt><dd>${esc(r.role || '未载')}　${esc(r.tusi || '')}</dd>
            <dt>原始出处</dt><dd>${esc(r.source || '—')}${r.url ? `　<a href="${esc(r.url)}" target="_blank" rel="noopener">原典链接</a>` : ''}</dd>
          </dl>
          ${r.quote ? `<div class="quote-block">${esc(r.quote)}</div>` : ''}
        </section>
        <section>
          <h3>古今地望</h3>
          <dl class="kv-list">
            <dt>原载地名</dt><dd>${esc(r.origPlace || '—')}</dd>
            <dt>现代县域</dt><dd>${esc(cNames)}（${esc(r.locCert || '—')}）</dd>
            <dt>乡镇落点</dt><dd>${esc(tNames || r.modPlace || '未落具体乡镇')}</dd>
          </dl>
        </section>
        <section>
          <h3>释读与构拟</h3>
          <dl class="kv-list">
            <dt>词义候选</dt><dd>${esc(r.gloss || '未释')}${r.weather ? `　［天象：${esc(r.weather)}］` : ''}</dd>
            ${r.mIpa ? `<dt>词素分析</dt><dd>${esc(r.mIpa)}</dd>` : ''}
            ${r.proto ? `<dt>祖语构拟</dt><dd>${esc(r.proto)}</dd>` : ''}
            ${r.note ? `<dt>校勘备注</dt><dd>${esc(r.note)}</dd>` : ''}
          </dl>
        </section>
      `;
      box.hidden = false;
      $('curtain').hidden = false;
      $('detailClose').onclick = closeAllOverlays;
      if (fromCluster && $('detailBack')) $('detailBack').onclick = () => openClusterDetail(fromCluster);
      $('detailClose').focus();
      renderAll();
    }

    function openRef(subId) {
      closeAllOverlays();
      $('reference').hidden = false;
      $('curtain').hidden = false;
      if (subId && $(subId)) {
        $(subId).open = true;
        $(subId).scrollIntoView({ block: 'start' });
      }
      $('refClose').focus();
    }

    function closeAllOverlays() {
      state.pinnedId = null;
      state.pinnedClusterKey = null;
      $('detail').hidden = true;
      $('detail').classList.remove('pin');
      $('reference').hidden = true;
      $('curtain').hidden = true;
      document.body.classList.remove('filter-open');
      renderAll();
    }

    /* ── KDE Engine (Method 1 / Method 3 / Case-Control Denominator) ── */
    function evalGaussian(pts, W, H, sigma) {
      const grid = new Float32Array(W * H);
      const [lonMin, latMin, lonMax, latMax] = DATA.bbox;
      const rad = Math.ceil(sigma * 3.15);
      const inv2s2 = 1 / (2 * sigma * sigma);
      const grouped = new Map();
      for (const [lon, lat, wt] of pts) {
        if (wt <= 0) continue;
        const gx = Math.round((lon - lonMin) / (lonMax - lonMin) * (W - 1));
        const gy = Math.round((latMax - lat) / (latMax - latMin) * (H - 1));
        const k = gy * W + gx;
        grouped.set(k, (grouped.get(k) || 0) + wt);
      }
      for (const [k, wt] of grouped.entries()) {
        const gx = k % W, gy = (k / W) | 0;
        const x0 = Math.max(0, gx - rad), x1 = Math.min(W - 1, gx + rad);
        const y0 = Math.max(0, gy - rad), y1 = Math.min(H - 1, gy + rad);
        for (let y = y0; y <= y1; y++) {
          const dy = y - gy, wy = wt * Math.exp(-(dy * dy) * inv2s2), rowOff = y * W;
          for (let x = x0; x <= x1; x++) {
            const dx = x - gx;
            grid[rowOff + x] += wy * Math.exp(-(dx * dx) * inv2s2);
          }
        }
      }
      return grid;
    }

    function interpStops(stops, t) {
      const cl = Math.max(0, Math.min(1, t));
      for (let s = 0; s < stops.length - 1; s++) {
        if (cl <= stops[s + 1][0]) {
          const u = (cl - stops[s][0]) / (stops[s + 1][0] - stops[s][0] + 1e-9);
          const c0 = stops[s][1], c1 = stops[s + 1][1];
          return c0.map((v, i) => Math.round(v + u * (c1[i] - v)));
        }
      }
      return stops[stops.length - 1][1];
    }

    function siteWeight(nVal, evMap) {
      if (state.kdeMethod === 'raw') return nVal;
      if (state.kdeMethod === 'm1') return nVal >= 1 ? (1 + Math.log(nVal)) : nVal;
      let evSum = 0;
      for (const v of evMap.values()) evSum += v;
      if (state.kdeMethod === 'm3') return evSum;
      return evSum >= 1 ? (1 + Math.log(evSum)) : evSum;
    }

    function renderKde(locatedRecs, negPts) {
      const img = $('kde-img');
      if (state.mapMode !== 'heatmap') { img.style.display = 'none'; return; }
      const canvas = $('kde-canvas'), W = canvas.width, H = canvas.height;
      const ctx = canvas.getContext('2d');
      const sigma = state.kdeSigma * (W / 380);

      const siteMap = new Map();
      for (const r of locatedRecs) {
        if (r.tids.length > 0 && (r.locLevel === 'exact_town' || r.locLevel === 'tusi_seat')) {
          const w = 1 / r.tids.length;
          for (const tid of r.tids) {
            const t = townById.get(tid); if (!t) continue;
            const k = `T:${tid}`;
            if (!siteMap.has(k)) siteMap.set(k, { lon: t.cx, lat: t.cy, n: 0, evs: new Map() });
            const s = siteMap.get(k); s.n += w; s.evs.set(r.evIdx, Math.max(s.evs.get(r.evIdx) || 0, w));
          }
        } else if (r.cIdxs.length > 0) {
          const w = 1 / r.cIdxs.length;
          for (const ci of r.cIdxs) {
            const cc = countyCenterByIdx.get(ci); if (!cc) continue;
            const k = `C:${ci}`;
            if (!siteMap.has(k)) siteMap.set(k, { lon: cc[0], lat: cc[1], n: 0, evs: new Map() });
            const s = siteMap.get(k); s.n += w; s.evs.set(r.evIdx, Math.max(s.evs.get(r.evIdx) || 0, w));
          }
        }
      }

      const posPts = [...siteMap.values()].map(s => [s.lon, s.lat, siteWeight(s.n, s.evs)]);
      const gPos = evalGaussian(posPts, W, H, sigma);
      let maxPos = 0;
      for (let i = 0; i < gPos.length; i++) if (gPos[i] > maxPos) maxPos = gPos[i];
      if (maxPos <= 1e-9) maxPos = 1;

      const imgData = ctx.createImageData(W, H), out = imgData.data;
      if (state.useDenom) {
        const gNeg = evalGaussian(negPts, W, H, sigma);
        const stops = [
          [0.00, [71, 108, 155]], [0.18, [116, 148, 178]], [0.36, [238, 198, 108]],
          [0.62, [244, 122, 38]], [0.84, [212, 42, 26]], [1.00, [132, 4, 16]]
        ];
        for (let i = 0; i < gPos.length; i++) {
          const p = gPos[i], n = gNeg[i], tot = p + n;
          if (tot < 0.045) continue;
          const rShare = p / tot;
          const magPos = p > 0 ? Math.pow(p / maxPos, 0.45) : 0;
          const [rc, gc, bc] = interpStops(stops, rShare * (0.62 + 0.38 * magPos));
          const alpha = rShare < 0.25
            ? Math.round(Math.min(155, 145 * Math.pow(Math.min(1, tot / 1.1), 0.55)))
            : Math.round(Math.min(238, 198 * Math.pow(Math.min(1, tot / 0.95), 0.50) + 38 * magPos));
          if (alpha > 8) {
            const o = i * 4;
            out[o] = rc; out[o+1] = gc; out[o+2] = bc; out[o+3] = alpha;
          }
        }
      } else {
        const stops = [
          [0.00, [255, 247, 188, 0]], [0.12, [254, 224, 130, 95]], [0.32, [254, 186, 68, 155]],
          [0.55, [249, 132, 34, 192]], [0.76, [228, 66, 25, 218]], [0.90, [190, 24, 24, 234]],
          [1.00, [127, 0, 13, 245]]
        ];
        const gamma = state.kdeMethod === 'raw' ? 0.68 : 0.56;
        for (let i = 0; i < gPos.length; i++) {
          const v = gPos[i] / maxPos;
          if (v <= 0.016) continue;
          const rgba = interpStops(stops, Math.pow(v, gamma));
          const o = i * 4;
          out[o] = rgba[0]; out[o+1] = rgba[1]; out[o+2] = rgba[2]; out[o+3] = rgba[3];
        }
      }
      ctx.putImageData(imgData, 0, 0);
      const url = canvas.toDataURL('image/png');
      img.setAttribute('href', url);
      img.setAttributeNS('http://www.w3.org/1999/xlink', 'href', url);
      img.style.display = '';
    }

    /* ── Render Top Era Band Strip, Modes, Facet Counts, and Active View ── */
    function renderBands() {
      const base = DATA.records.filter(r => matchesFilter(r, { ignorePe: true }));
      const cnts = {};
      for (const e of PERSON_ERAS) cnts[e.key] = 0;
      for (const r of base) cnts[r.pe] = (cnts[r.pe] || 0) + 1;
      const maxC = Math.max(1, ...Object.values(cnts));

      const items = [{ key: 'all', short: '全', n: base.length }, ...PERSON_ERAS.map(e => ({ key: e.key, short: e.short, n: cnts[e.key] }))];
      $('bands').innerHTML = items.map(it => {
        const part = it.key === 'all' ? 0 : Math.round((it.n / maxC) * 100);
        return `<button type="button" data-pe="${it.key}" aria-pressed="${state.peKey === it.key}" style="--part:${part}%"><b>${it.short}</b><span>${it.n}</span></button>`;
      }).join('');
      $('bands').querySelectorAll('button').forEach(b => {
        b.onclick = () => {
          const k = b.dataset.pe;
          state.peKey = (k !== 'all' && state.peKey === k) ? 'all' : k;
          renderAll();
        };
      });
    }

    function renderTierCounts(extraOpts = {}) {
      const base = DATA.records.filter(r => matchesFilter(r, { ...extraOpts, ignoreTier: true }));
      let ab = 0, cn = 0, u = 0;
      for (const r of base) {
        const b = tierBucket(r);
        if (b === 'ab') ab++; else if (b === 'cn') cn++; else u++;
      }
      $('tc-all').textContent = base.length;
      $('tc-ab').textContent = ab;
      $('tc-cn').textContent = cn;
      $('tc-u').textContent = u;
      $('tier-grid').querySelectorAll('button').forEach(b => {
        b.setAttribute('aria-pressed', String(b.dataset.tier === state.tier));
      });
    }

    function renderModeBar() {
      const el = $('modes');
      if (state.view === 'map') {
        const mm = [
          ['scatter_p', '散点·人物'],
          ['scatter_r', '散点·史源'],
          ['heatmap', '核密度热力']
        ];
        const showDenom = state.mapMode === 'heatmap';
        el.innerHTML = mm.map(([k, lbl]) =>
          `<button type="button" data-mm="${k}" class="${state.mapMode === k ? 'on' : ''}">${lbl}</button>`
        ).join('') + (showDenom
          ? `<button type="button" id="denom-btn" class="pill-switch ${state.useDenom ? 'on' : ''}">汉名分母</button>`
          : '');
        el.querySelectorAll('[data-mm]').forEach(b => {
          b.onclick = () => { state.mapMode = b.dataset.mm; renderAll(); };
        });
        const db = $('denom-btn');
        if (db) db.onclick = () => { state.useDenom = !state.useDenom; renderAll(); };
      } else if (state.view === 'contraction') {
        el.innerHTML = `
          <button type="button" data-rb="county" class="${state.rankBy === 'county' ? 'on' : ''}">按县域</button>
          <button type="button" data-rb="town" class="${state.rankBy === 'town' ? 'on' : ''}">按确指乡镇</button>
        `;
        el.querySelectorAll('[data-rb]').forEach(b => { b.onclick = () => { state.rankBy = b.dataset.rb; renderAll(); }; });
      } else if (state.view === 'table') {
        el.innerHTML = `
          <button type="button" data-ts="all" class="${state.tableScope === 'all' ? 'on' : ''}">全部</button>
          <button type="button" data-ts="located" class="${state.tableScope === 'located' ? 'on' : ''}">已落点</button>
          <button type="button" data-ts="unlocated" class="${state.tableScope === 'unlocated' ? 'on' : ''}">宏地域／待考</button>
          <select id="tbl-sort" aria-label="排序" style="margin-left:8px;min-height:31px;padding:3px 24px 3px 8px">
            <option value="py_asc" ${state.tableSort === 'py_asc' ? 'selected' : ''}>人物年代：早→晚</option>
            <option value="py_desc" ${state.tableSort === 'py_desc' ? 'selected' : ''}>人物年代：晚→早</option>
            <option value="ry_asc" ${state.tableSort === 'ry_asc' ? 'selected' : ''}>文献年代：早→晚</option>
            <option value="tier" ${state.tableSort === 'tier' ? 'selected' : ''}>释读等级：高→低</option>
          </select>
        `;
        el.querySelectorAll('[data-ts]').forEach(b => { b.onclick = () => { state.tableScope = b.dataset.ts; renderAll(); }; });
        $('tbl-sort').onchange = e => { state.tableSort = e.target.value; renderAll(); };
      } else {
        el.innerHTML = '';
      }
    }

    function renderAll() {
      if (!DATA) return;

      const hideEra = state.view === 'contraction';
      const filterOpts = hideEra ? { ignorePe: true, ignoreRe: true, ignoreYr: true } : {};

      // Sync nav tabs & sidebar visibility
      $('nav').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.view === state.view));
      ['map', 'contraction', 'table', 'matrix'].forEach(v => { $('view-' + v).hidden = state.view !== v; });
      $('bands').hidden = hideEra;
      $('era-facet').hidden = hideEra;
      $('kde-facet').hidden = !(state.view === 'map' && state.mapMode === 'heatmap');
      $('layer-facet').hidden = state.view !== 'map';

      // Sync quick filter highlights & active select styling
      const isDefaultQuick = !state.exactYrOnly && !state.noLegend && state.loc === 'all_loc';
      $('quick').querySelectorAll('button').forEach(b => {
        const k = b.dataset.qk;
        const on = (k === 'all' && isDefaultQuick) || (k === 'exact_yr' && state.exactYrOnly) || (k === 'no_legend' && state.noLegend) || (k === 'exact_town' && state.loc === 'exact_town');
        b.classList.toggle('on', on);
      });
      ['gloss-sub', 'topic-sel', 'loc-sel', 'rec-era-sel'].forEach(id => {
        const s = $(id);
        s.classList.toggle('active-sel', s.selectedIndex > 0);
      });
      $('yr-lo').classList.toggle('active-sel', state.yrLo > 470);
      $('yr-hi').classList.toggle('active-sel', state.yrHi < 1840);

      if (!hideEra) renderBands();
      renderTierCounts(filterOpts);
      renderModeBar();

      const matched = DATA.records.filter(r => matchesFilter(r, filterOpts));
      lastMatched = matched;
      const located = matched.filter(matchesLoc);
      const unlocatedCount = matched.length - located.length;

      // Compute township & county horizon statistics
      activeTownStats = new Map();
      const cntyStats = new Map();
      for (const r of located) {
        if (r.locLevel === 'exact_town' || r.locLevel === 'tusi_seat') {
          for (const tid of r.tids) {
            if (!activeTownStats.has(tid)) activeTownStats.set(tid, { count: 0, minY: 9999, maxY: -1, names: [], latestRec: null, evSet: new Set() });
            const st = activeTownStats.get(tid);
            st.count += 1; st.names.push(r.name); st.evSet.add(r.evIdx);
            if (!r.isLegend && r.py !== null) {
              if (r.py < st.minY) st.minY = r.py;
              if (r.py >= st.maxY) { st.maxY = r.py; st.latestRec = r; }
            }
          }
        }
        if (r.cIdxs.length > 0) {
          const w = 1 / r.cIdxs.length;
          for (const ci of r.cIdxs) {
            if (!cntyStats.has(ci)) cntyStats.set(ci, { ci, name: DATA.cntyNames[ci], minY: 9999, maxYSingle: -1, maxYAll: -1, nWeighted: 0, nRaw: 0, latestRec: null, latestAllRec: null });
            const cs = cntyStats.get(ci);
            cs.nWeighted += w; cs.nRaw += 1;
            if (!r.isLegend && r.py !== null) {
              if (r.py < cs.minY) cs.minY = r.py;
              if (r.py >= cs.maxYAll) { cs.maxYAll = r.py; cs.latestAllRec = r; }
              if (r.cIdxs.length === 1 && r.py >= cs.maxYSingle) { cs.maxYSingle = r.py; cs.latestRec = r; }
            }
          }
        }
      }

      $('count').textContent = `${matched.length} 条 · ${located.length} 落点 · ${activeTownStats.size} 乡镇`;

      // Negative-control Han-only sites
      activeHanOnlyTowns = new Map();
      const hanOnlyCounties = new Map();
      const negPts = [];
      const showThree = state.mapMode === 'heatmap' && state.useDenom;

      for (const nc of DATA.negControls) {
        if (!negMatchesEra(nc)) continue;
        const wNeg = state.kdeMethod === 'raw' ? nc.nNames : (state.kdeMethod === 'm1' ? 1 + Math.log(nc.nNames) : (state.kdeMethod === 'm3' ? nc.nEvents : 1 + Math.log(nc.nEvents)));
        if (nc.tid !== null) {
          if (!activeTownStats.has(nc.tid)) {
            activeHanOnlyTowns.set(nc.tid, nc);
            const t = townById.get(nc.tid);
            if (t) negPts.push([t.cx, t.cy, wNeg]);
          }
        } else {
          for (const ci of nc.cIdxs) {
            if (!cntyStats.has(ci)) {
              hanOnlyCounties.set(ci, nc);
              const cc = countyCenterByIdx.get(ci);
              if (cc) negPts.push([cc[0], cc[1], wNeg / nc.cIdxs.length]);
            }
          }
        }
      }

      if (state.view === 'map') {
        renderMapView(located, cntyStats, hanOnlyCounties, negPts, showThree);
      } else if (state.view === 'contraction') {
        renderContractionView(cntyStats);
      } else if (state.view === 'table') {
        renderTableView(matched, unlocatedCount);
      } else if (state.view === 'matrix') {
        renderMatrixView();
      }
    }

    function renderMapView(located, cntyStats, hanOnlyCounties, negPts, showThree) {
      $('unrec-bg').style.display = showThree ? '' : 'none';
      $('g-tusi').style.display = state.lyrTusi ? '' : 'none';
      $('g-labels').style.display = state.lyrLbl ? '' : 'none';

      for (const [ci, cfEl] of countyFillElByIdx.entries()) {
        const cst = cntyStats.get(ci);
        const hl = state.hlCountyIdx === ci;
        if (state.mapMode !== 'heatmap' && cst && !showThree) {
          cfEl.setAttribute('fill', '#f2f5f2');
          cfEl.setAttribute('fill-opacity', hl ? '0.75' : '0.48');
        } else {
          cfEl.setAttribute('fill', 'transparent');
          cfEl.setAttribute('fill-opacity', '1');
        }
      }

      for (const [tid, p] of townElById.entries()) {
        const tst = activeTownStats.get(tid);
        const isHl = state.hlTownIds.has(tid);

        if (state.mapMode === 'heatmap') {
          p.setAttribute('fill', 'transparent');
          p.setAttribute('stroke', isHl ? '#b63146' : 'none');
          p.setAttribute('stroke-width', isHl ? '2.0' : '0');
        } else {
          if (tst) {
            p.setAttribute('fill', '#e4eef6');
            p.setAttribute('fill-opacity', isHl ? '0.82' : '0.58');
            p.setAttribute('stroke', isHl ? '#b63146' : 'none');
            p.setAttribute('stroke-width', isHl ? '2.0' : '0');
          } else {
            p.setAttribute('fill', 'transparent');
            p.setAttribute('stroke', 'none');
          }
        }
      }

      for (const [ci, cEl] of countyElByIdx.entries()) {
        const act = cntyStats.has(ci) || (showThree && hanOnlyCounties.has(ci));
        const hl = state.hlCountyIdx === ci;
        cEl.setAttribute('stroke', hl ? '#b63146' : (act ? '#485b57' : '#a9b6b0'));
        cEl.setAttribute('stroke-width', hl ? '2.6' : (act ? '1.35' : '0.8'));
      }

      renderKde(located, negPts);

      const NS = 'http://www.w3.org/2000/svg';
      const gNeg = $('g-neg');
      gNeg.innerHTML = '';
      if (showThree) {
        for (const [tid] of activeHanOnlyTowns.entries()) {
          const t = townById.get(tid); if (!t) continue;
          const [x, y] = proj(t.cx, t.cy);
          const c = document.createElementNS(NS, 'circle');
          c.setAttribute('cx', x.toFixed(1)); c.setAttribute('cy', y.toFixed(1)); c.setAttribute('r', '5.0');
          c.setAttribute('fill', '#fff'); c.setAttribute('stroke', '#253c6b'); c.setAttribute('stroke-width', '1.9');
          c.style.cursor = 'help';
          c.addEventListener('mouseenter', ev => showTownHover(ev, tid));
          c.addEventListener('mousemove', moveHover);
          c.addEventListener('mouseleave', hideHover);
          gNeg.appendChild(c);
        }
        for (const [ci, nc] of hanOnlyCounties.entries()) {
          const cc = countyCenterByIdx.get(ci); if (!cc) continue;
          const [x, y] = proj(cc[0], cc[1]);
          const c = document.createElementNS(NS, 'circle');
          c.setAttribute('cx', x.toFixed(1)); c.setAttribute('cy', y.toFixed(1)); c.setAttribute('r', '5.0');
          c.setAttribute('fill', '#fff'); c.setAttribute('stroke', '#253c6b'); c.setAttribute('stroke-width', '1.7');
          c.setAttribute('stroke-dasharray', '2.5,1.5');
          c.style.cursor = 'help';
          c.addEventListener('mouseenter', ev => showSimpleHover(ev, `${shortCounty(DATA.cntyNames[ci])}（纯汉名对照）`, `${nc.label} · ${nc.source}`));
          c.addEventListener('mousemove', moveHover);
          c.addEventListener('mouseleave', hideHover);
          gNeg.appendChild(c);
        }
      }

      const gPts = $('g-points');
      gPts.innerHTML = '';
      if (state.mapMode !== 'contraction') {
        const peOrd = { undated: 0, pre_song: 1, song: 2, yuan: 3, ming_early: 4, ming_mid: 5, ming_late: 6, qing: 7 };
        const reOrd = { rec_modern: 0, rec_pre_song: 1, rec_song_yuan: 2, rec_ming_early: 3, rec_ming_mid: 4, rec_ming_late: 5, rec_qing_early: 6, rec_qing_late: 7 };
        const clusters = new Map();

        for (const r of located) {
          let key, label, lon = r.lon, lat = r.lat;
          const isExactTown = r.tids.length > 0 && (r.locLevel === 'exact_town' || r.locLevel === 'tusi_seat');
          if (isExactTown) {
            const stids = [...r.tids].sort((a, b) => a - b);
            key = 'T:' + stids.join(',');
            const ts = stids.map(tid => townById.get(tid)).filter(Boolean);
            if (ts.length) {
              lon = ts.reduce((s, t) => s + t.cx, 0) / ts.length;
              lat = ts.reduce((s, t) => s + t.cy, 0) / ts.length;
              label = ts.map(t => `${shortCounty(t.county)} · ${t.town}`).join('／');
            }
          } else if (r.cIdxs.length > 0) {
            const scs = [...r.cIdxs].sort((a, b) => a - b);
            key = 'C:' + scs.join(',');
            label = scs.map(ci => shortCounty(DATA.cntyNames[ci])).join('／') + (scs.length > 1 ? '（跨县候选）' : '（县级）');
          } else {
            key = `P:${r.lon.toFixed(2)},${r.lat.toFixed(2)}`;
            label = r.modPlace || r.origPlace || '待考';
          }

          if (!clusters.has(key)) {
            clusters.set(key, {
              key, label,
              tids: isExactTown ? [...r.tids] : [],
              cIdxs: [...r.cIdxs],
              isMultiCounty: r.locLevel === 'multi_county',
              fixedCoord: isExactTown || r.cIdxs.length === 1,
              lon: isExactTown ? lon : (r.cIdxs.length === 1 && countyCenterByIdx.has(r.cIdxs[0]) ? countyCenterByIdx.get(r.cIdxs[0])[0] : 0),
              lat: isExactTown ? lat : (r.cIdxs.length === 1 && countyCenterByIdx.has(r.cIdxs[0]) ? countyCenterByIdx.get(r.cIdxs[0])[1] : 0),
              sumLon: 0, sumLat: 0,
              recs: []
            });
          }
          const cl = clusters.get(key);
          cl.recs.push(r);
          cl.sumLon += r.lon;
          cl.sumLat += r.lat;
          if (r.locLevel === 'multi_county') cl.isMultiCounty = true;
        }

        const list = [...clusters.values()].map(cl => {
          if (!cl.fixedCoord) {
            cl.lon = cl.sumLon / cl.recs.length;
            cl.lat = cl.sumLat / cl.recs.length;
          }
          return cl;
        }).sort((a, b) => b.recs.length - a.recs.length);

        for (const cl of list) {
          const [x, y] = proj(cl.lon, cl.lat);
          const n = cl.recs.length;
          const isSel = state.pinnedClusterKey === cl.key || cl.recs.some(r => r.id === state.pinnedId);
          const g = document.createElementNS(NS, 'g');
          g.style.cursor = 'pointer';

          if (state.mapMode === 'heatmap') {
            const rad = 3.2 + 1.45 * Math.sqrt(n - 1);
            const c = document.createElementNS(NS, 'circle');
            c.setAttribute('cx', x.toFixed(1)); c.setAttribute('cy', y.toFixed(1));
            c.setAttribute('r', (isSel ? rad + 2.2 : rad).toFixed(1));
            c.setAttribute('fill', isSel ? '#b63146' : '#242926');
            c.setAttribute('fill-opacity', isSel ? '0.95' : '0.72');
            c.setAttribute('stroke', '#fff');
            c.setAttribute('stroke-width', isSel ? '1.8' : '1.1');
            g.appendChild(c);
          } else {
            let bestRec = cl.recs[0];
            for (const r of cl.recs) {
              if (state.mapMode === 'scatter_r') {
                if ((reOrd[r.re] || 0) > (reOrd[bestRec.re] || 0)) bestRec = r;
              } else {
                if ((peOrd[r.pe] || 0) > (peOrd[bestRec.pe] || 0)) bestRec = r;
              }
            }
            const col = state.mapMode === 'scatter_r' ? (RE_MAP[bestRec.re]?.color || '#727d78') : (PE_MAP[bestRec.pe]?.color || '#727d78');
            const rad = n === 1 ? 6.4 : (7.8 + 3.2 * Math.sqrt(n - 1));

            if (cl.isMultiCounty) {
              const ring = document.createElementNS(NS, 'circle');
              ring.setAttribute('cx', x.toFixed(1)); ring.setAttribute('cy', y.toFixed(1));
              ring.setAttribute('r', (rad + 3.2).toFixed(1));
              ring.setAttribute('fill', 'none'); ring.setAttribute('stroke', col); ring.setAttribute('stroke-width', '1.2');
              ring.setAttribute('stroke-dasharray', '3,2.2');
              g.appendChild(ring);
            }

            const c = document.createElementNS(NS, 'circle');
            c.setAttribute('cx', x.toFixed(1)); c.setAttribute('cy', y.toFixed(1));
            c.setAttribute('r', rad.toFixed(1));
            if (n === 1) {
              const r0 = cl.recs[0];
              if (r0.gTier === 'A' || r0.gTier === 'B') {
                c.setAttribute('fill', col); c.setAttribute('stroke', '#1f2926'); c.setAttribute('stroke-width', '1.6');
              } else if (r0.gGroup === 'glossed_weak') {
                c.setAttribute('fill', col); c.setAttribute('fill-opacity', '0.88'); c.setAttribute('stroke', '#fff'); c.setAttribute('stroke-width', '1.3');
              } else {
                c.setAttribute('fill', '#fff'); c.setAttribute('stroke', col); c.setAttribute('stroke-width', '2.4');
              }
            } else {
              c.setAttribute('fill', col);
              c.setAttribute('fill-opacity', '0.86');
              c.setAttribute('stroke', '#fff');
              c.setAttribute('stroke-width', '1.8');
            }
            if (isSel) {
              c.setAttribute('stroke', '#b63146');
              c.setAttribute('stroke-width', '3.0');
            }
            g.appendChild(c);

            if (n >= 2) {
              const txt = document.createElementNS(NS, 'text');
              txt.setAttribute('x', x.toFixed(1));
              txt.setAttribute('y', (y + 0.6).toFixed(1));
              txt.setAttribute('text-anchor', 'middle');
              txt.setAttribute('dominant-baseline', 'central');
              txt.setAttribute('fill', '#fff');
              txt.setAttribute('font-size', n >= 10 ? '13.5' : '12');
              txt.setAttribute('font-weight', '700');
              txt.setAttribute('pointer-events', 'none');
              txt.textContent = String(n);
              g.appendChild(txt);
            }
          }

          g.addEventListener('mouseenter', ev => showClusterHover(ev, cl));
          g.addEventListener('mousemove', moveHover);
          g.addEventListener('mouseleave', hideHover);
          g.addEventListener('click', ev => { ev.stopPropagation(); openClusterDetail(cl); });
          gPts.appendChild(g);
        }
      }

      renderMapLegend(showThree);
    }

    function renderMapLegend(showThree) {
      const el = $('map-legend');
      if (state.mapMode === 'scatter_p' || state.mapMode === 'scatter_r') {
        const list = state.mapMode === 'scatter_p' ? PERSON_ERAS : RECORD_ERAS;
        el.innerHTML = `
          <div class="leg-group">${list.map(e => `<span class="leg-item"><span class="leg-dot" style="background:${e.color}"></span>${e.short}</span>`).join('')}</div>
          <div class="leg-group">
            <span>● 大小＝该地条数（颜色取最晚时代）</span>
            <span>◌ 虚环 跨县候选</span>
            <span>点击圆点查全部条目</span>
          </div>`;
      } else if (state.mapMode === 'heatmap') {
        el.innerHTML = showThree
          ? `<div class="leg-group">
               <span class="leg-item"><span class="leg-grad" style="background:linear-gradient(90deg,#476C9B,#EEC66C,#F47A26,#D42A1A,#840410)"></span>冷蓝 ○ 纯汉名 → 暖红 ● 土家语人名</span>
               <span class="leg-item">斜纹留白 未检出人名史料</span>
             </div>`
          : `<div class="leg-group">
               <span class="leg-item"><span class="leg-grad" style="background:linear-gradient(90deg,#FEE082,#F98422,#E44219,#7F000D)"></span>土家语人名核密度（低→高）</span>
             </div>`;
      } else {
        el.innerHTML = `
          <div class="leg-group">
            <span class="leg-item"><span class="leg-sw" style="background:#6889b5"></span>≤1449 先退</span>
            <span class="leg-item"><span class="leg-sw" style="background:#4ca397"></span>1450–1525</span>
            <span class="leg-item"><span class="leg-sw" style="background:#d4943a"></span>1526–1644</span>
            <span class="leg-item"><span class="leg-sw" style="background:#be3b4e"></span>1645–1838 留存</span>
            ${showThree ? `<span class="leg-item"><span class="leg-sw" style="background:#5c7696;opacity:.6"></span>○ 纯汉名对照</span>` : ''}
          </div>
          <span style="color:var(--teal)">深色 确指乡镇 · 浅色 所属县域</span>`;
      }
    }

    function renderContractionView(cntyStats) {
      const Y0 = 950, Y1 = 1850;
      const pct = y => Math.max(0, Math.min(100, ((y - Y0) / (Y1 - Y0)) * 100));

      if (state.rankBy === 'county') {
        const rows = [...cntyStats.values()].filter(c => c.maxYAll > 0).sort((a, b) => {
          const ya = a.maxYSingle > 0 ? a.maxYSingle : a.maxYAll;
          const yb = b.maxYSingle > 0 ? b.maxYSingle : b.maxYAll;
          return ya - yb || a.maxYAll - b.maxYAll;
        });
        $('view-contraction').innerHTML = `
          <table class="folio">
            <thead>
              <tr>
                <th>县级政区</th>
                <th>首见—末见（单县／多候选*）</th>
                <th style="min-width:220px">纪年跨度（950—1850）</th>
                <th>加权条数</th>
                <th>末见人名与出处</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map(c => {
                const yEnd = c.maxYSingle > 0 ? c.maxYSingle : c.maxYAll;
                const col = horizonColor(yEnd);
                const l = pct(c.minY), rs = pct(yEnd), ra = pct(c.maxYAll);
                const lr = c.latestRec || c.latestAllRec;
                return `<tr data-ci="${c.ci}">
                  <td class="headword">${esc(shortCounty(c.name))}</td>
                  <td class="num" style="color:${col};font-weight:700">${c.minY}—${yEnd}${c.maxYAll > yEnd ? ` <span class="muted">(${c.maxYAll}*)</span>` : ''}</td>
                  <td>
                    <div class="span-track">
                      ${ra > rs + 0.5 ? `<div class="span-ext" style="left:${rs}%;width:${ra-rs}%;background:${col}"></div>` : ''}
                      <div class="span-fill" style="left:${l}%;width:${Math.max(1.8, rs-l)}%;background:${col}"></div>
                    </div>
                  </td>
                  <td class="num">${c.nWeighted.toFixed(1)}</td>
                  <td>${lr ? `<span class="headword" style="font-size:.98rem">${esc(lr.name)}</span>　<span class="muted">${esc(lr.dateStr)} · ${esc(lr.rSrc)}</span>` : '—'}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>`;
        $('view-contraction').querySelectorAll('tr[data-ci]').forEach(tr => {
          tr.onclick = () => {
            state.hlTownIds.clear();
            state.hlCountyIdx = +tr.dataset.ci;
            state.view = 'map';
            state.mapMode = 'scatter_p';
            renderAll();
          };
        });
      } else {
        const rows = [...activeTownStats.entries()].map(([tid, st]) => ({ tid, info: townById.get(tid), ...st }))
          .filter(r => r.info && r.maxY > 0).sort((a, b) => a.maxY - b.maxY || a.minY - b.minY);
        $('view-contraction').innerHTML = `
          <table class="folio">
            <thead>
              <tr>
                <th>所属县 · 乡镇</th>
                <th>首见—末见</th>
                <th style="min-width:220px">纪年跨度（950—1850）</th>
                <th>条数／事件</th>
                <th>末见人名</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map(t => {
                const col = horizonColor(t.maxY);
                const l = pct(t.minY), r = pct(t.maxY);
                const cn = shortCounty(t.info.county);
                return `<tr data-tid="${t.tid}">
                  <td class="headword">${esc(cn)} · ${esc(t.info.town)}</td>
                  <td class="num" style="color:${col};font-weight:700">${t.minY === t.maxY ? t.maxY : `${t.minY}—${t.maxY}`}</td>
                  <td><div class="span-track"><div class="span-fill" style="left:${l}%;width:${Math.max(2, r-l)}%;background:${col}"></div></div></td>
                  <td class="num">${t.count} / ${t.evSet.size}</td>
                  <td>${t.latestRec ? `<span class="headword" style="font-size:.98rem">${esc(t.latestRec.name)}</span>　<span class="muted">${esc(t.latestRec.dateStr)}</span>` : '—'}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>`;
        $('view-contraction').querySelectorAll('tr[data-tid]').forEach(tr => {
          tr.onclick = () => {
            state.hlCountyIdx = -1;
            state.hlTownIds = new Set([+tr.dataset.tid]);
            state.view = 'map';
            state.mapMode = 'scatter_p';
            renderAll();
          };
        });
      }
    }

    function renderTableView(matched) {
      let list = matched;
      if (state.tableScope === 'located') list = matched.filter(matchesLoc);
      else if (state.tableScope === 'unlocated') list = matched.filter(r => !matchesLoc(r));

      const tRank = { A: 1, B: 2, C: 3, P: 4, U: 5 };
      list = [...list].sort((a, b) => {
        if (state.tableSort === 'py_asc') return (a.py ?? 9999) - (b.py ?? 9999);
        if (state.tableSort === 'py_desc') return (b.py ?? -1) - (a.py ?? -1);
        if (state.tableSort === 'ry_asc') return (a.ry ?? 9999) - (b.ry ?? 9999);
        return (tRank[a.gTier] || 9) - (tRank[b.gTier] || 9) || (a.py ?? 9999) - (b.py ?? 9999);
      });

      $('view-table').innerHTML = `
        <table class="folio">
          <thead>
            <tr>
              <th>人名</th>
              <th>人物年代</th>
              <th>最早文献</th>
              <th>古今地望</th>
              <th>释读与对音</th>
              <th>等级</th>
            </tr>
          </thead>
          <tbody>
            ${list.map(r => {
              const b = tierBucket(r);
              const cls = b === 'ab' ? 'tb-ab' : (b === 'cn' ? 'tb-cn' : 'tb-u');
              const onMap = matchesLoc(r);
              return `<tr data-rid="${esc(r.id)}" class="${state.pinnedId === r.id ? 'sel' : ''}">
                <td><span class="headword">${esc(r.name)}</span>${r.alt ? `<br><small>${esc(r.alt)}</small>` : ''}</td>
                <td class="num">${esc(r.dateStr || '未详')}</td>
                <td>${esc(r.rSrc || '—')}</td>
                <td>${esc(r.modPlace || r.origPlace || '待考')}${!onMap ? '<br><small>未落县点</small>' : ''}</td>
                <td>${esc(r.gloss && r.gloss !== '未释' ? r.gloss : '—')}${r.ipa ? ` <span class="ipa-txt">${esc(r.ipa)}</span>` : ''}</td>
                <td><span class="tier-badge ${cls}">${esc(r.gTier)}</span></td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>`;
      $('view-table').querySelectorAll('tr[data-rid]').forEach(tr => {
        tr.onclick = () => {
          const rec = DATA.records.find(x => x.id === tr.dataset.rid);
          if (rec) openDetail(rec);
        };
      });
    }

    function renderMatrixView() {
      const base = DATA.records.filter(r => matchesFilter(r, { ignorePe: true, ignoreRe: true }));
      const mat = {};
      for (const pe of PERSON_ERAS) mat[pe.key] = {};
      for (const r of base) if (mat[r.pe]) mat[r.pe][r.re] = (mat[r.pe][r.re] || 0) + 1;

      const colTotals = Object.fromEntries(RECORD_ERAS.map(re => [re.key, 0]));
      let grand = 0;

      $('view-matrix').innerHTML = `
        <table class="folio matrix">
          <thead>
            <tr>
              <th>人物时代 ＼ 最早文献</th>
              ${RECORD_ERAS.map(re => `<th title="${esc(re.label)}">${esc(re.short)}</th>`).join('')}
              <th>合计</th>
            </tr>
          </thead>
          <tbody>
            ${PERSON_ERAS.map(pe => {
              let rowSum = 0;
              const cells = RECORD_ERAS.map(re => {
                const v = mat[pe.key][re.key] || 0;
                rowSum += v; colTotals[re.key] += v; grand += v;
                return v > 0
                  ? `<td class="m-cell m-hit" data-pe="${pe.key}" data-re="${re.key}">${v}</td>`
                  : `<td class="m-cell m-zero">·</td>`;
              }).join('');
              return `<tr><th>${esc(pe.label)}</th>${cells}<td class="num" style="font-weight:700">${rowSum}</td></tr>`;
            }).join('')}
            <tr>
              <th>合计</th>
              ${RECORD_ERAS.map(re => `<td class="num" style="font-weight:700">${colTotals[re.key]}</td>`).join('')}
              <td class="num" style="font-weight:700;color:var(--indigo)">${grand}</td>
            </tr>
          </tbody>
        </table>`;
      $('view-matrix').querySelectorAll('td.m-hit').forEach(td => {
        td.onclick = () => {
          state.peKey = td.dataset.pe;
          state.reKey = td.dataset.re;
          $('rec-era-sel').value = state.reKey;
          state.view = 'map';
          renderAll();
        };
      });
    }

    /* ── Instant Search Preview (yuntu style) ── */
    function renderSearchPreview() {
      const box = $('searchPreview');
      const q = $('q').value.trim();
      $('clearSearch').hidden = !q;
      if (!q) { box.hidden = true; return; }
      const ql = q.toLowerCase();
      const hits = DATA.records.filter(r => {
        const cNames = r.cIdxs.map(i => DATA.cntyNames[i] || '').join(' ');
        return [r.id, r.name, r.alt, r.dateStr, r.tusi, r.origPlace, r.modPlace, cNames, r.gloss, r.ipa, r.source].join(' ').toLowerCase().includes(ql);
      });
      box.innerHTML = `
        <div class="sp-head"><span>命中 ${hits.length} 条</span><span>回车筛选全部</span></div>
        ${hits.slice(0, 12).map(r => `
          <button type="button" class="sp-hit" data-rid="${esc(r.id)}">
            <span><b>${esc(r.name)}</b>${r.ipa ? `<span class="sp-ipa">${esc(r.ipa)}</span>` : ''}${r.gloss && r.gloss !== '未释' ? `　${esc(r.gloss)}` : ''}</span>
            <span class="sp-meta">${esc(r.dateStr || '未详')} · ${esc((r.modPlace || r.origPlace || '').split('；')[0].slice(0, 14))}</span>
          </button>
        `).join('')}
      `;
      box.hidden = false;
      box.querySelectorAll('.sp-hit').forEach(b => {
        b.onclick = () => {
          box.hidden = true;
          const rec = DATA.records.find(x => x.id === b.dataset.rid);
          if (rec) openDetail(rec);
        };
      });
    }

    /* ── CSV Export ── */
    function exportCsv() {
      const cols = ['ID', '姓名', '异写', '人物年代', '最早文献', '身份', '土司建置', '原载地名', '今地候选', '释读等级', '词义候选', '对音IPA', '出处'];
      const escCsv = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
      const lines = [cols.map(escCsv).join(',')];
      for (const r of lastMatched) {
        lines.push([r.id, r.name, r.alt, r.dateStr, r.rSrc, r.role, r.tusi, r.origPlace, r.modPlace, r.gRaw, r.gloss, r.ipa, r.source].map(escCsv).join(','));
      }
      const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = '土家语历史人名筛选结果.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }

    /* ── Zoom & Pan ── */
    function setupZoomPan() {
      const svg = $('map-svg'), g = $('viewport-g');
      let dragging = false, sx = 0, sy = 0, otx = 0, oty = 0;

      function apply() {
        g.setAttribute('transform', `translate(${state.zoom.tx.toFixed(1)},${state.zoom.ty.toFixed(1)}) scale(${state.zoom.k.toFixed(3)})`);
      }
      function zoomAt(factor, cx, cy) {
        const nk = Math.max(1, Math.min(9, state.zoom.k * factor));
        const ratio = nk / state.zoom.k;
        state.zoom.tx = cx - (cx - state.zoom.tx) * ratio;
        state.zoom.ty = cy - (cy - state.zoom.ty) * ratio;
        state.zoom.k = nk;
        if (nk === 1) { state.zoom.tx = 0; state.zoom.ty = 0; }
        apply();
      }

      svg.addEventListener('wheel', ev => {
        ev.preventDefault();
        const rect = svg.getBoundingClientRect();
        const cx = (ev.clientX - rect.left) / rect.width * 1600;
        const cy = (ev.clientY - rect.top) / rect.height * 1520;
        zoomAt(ev.deltaY < 0 ? 1.25 : 0.8, cx, cy);
      }, { passive: false });

      svg.addEventListener('pointerdown', ev => {
        if (ev.button !== 0) return;
        dragging = true; sx = ev.clientX; sy = ev.clientY; otx = state.zoom.tx; oty = state.zoom.ty;
      });
      window.addEventListener('pointermove', ev => {
        if (!dragging) return;
        const rect = svg.getBoundingClientRect();
        state.zoom.tx = otx + (ev.clientX - sx) / rect.width * 1600;
        state.zoom.ty = oty + (ev.clientY - sy) / rect.height * 1520;
        apply();
      });
      window.addEventListener('pointerup', () => { dragging = false; });

      $('z-in').onclick = () => zoomAt(1.35, 800, 760);
      $('z-out').onclick = () => zoomAt(0.74, 800, 760);
      $('z-rst').onclick = () => { state.zoom = { k: 1, tx: 0, ty: 0 }; apply(); };
    }

    function bindEvents() {
      $('nav').querySelectorAll('button').forEach(b => {
        b.onclick = () => { state.view = b.dataset.view; renderAll(); };
      });
      $('quick').querySelectorAll('button').forEach(b => {
        b.onclick = () => {
          const k = b.dataset.qk;
          if (k === 'all') { state.exactYrOnly = false; state.noLegend = false; state.loc = 'all_loc'; $('loc-sel').value = 'all_loc'; }
          else if (k === 'exact_yr') state.exactYrOnly = !state.exactYrOnly;
          else if (k === 'no_legend') state.noLegend = !state.noLegend;
          else if (k === 'exact_town') { state.loc = state.loc === 'exact_town' ? 'all_loc' : 'exact_town'; $('loc-sel').value = state.loc; }
          renderAll();
        };
      });
      $('tier-grid').querySelectorAll('button').forEach(b => {
        b.onclick = () => { state.tier = b.dataset.tier; renderAll(); };
      });
      $('gloss-sub').onchange = e => { state.glossSub = e.target.value; renderAll(); };
      $('topic-sel').onchange = e => { state.topic = e.target.value; renderAll(); };
      $('loc-sel').onchange = e => { state.loc = e.target.value; renderAll(); };
      $('yr-lo').onchange = e => { state.yrLo = +e.target.value; renderAll(); };
      $('yr-hi').onchange = e => { state.yrHi = +e.target.value; renderAll(); };
      $('rec-era-sel').onchange = e => { state.reKey = e.target.value; renderAll(); };
      $('kde-method').onchange = e => { state.kdeMethod = e.target.value; renderAll(); };
      $('kde-sigma').oninput = e => {
        state.kdeSigma = +e.target.value;
        $('kde-sigma-lbl').textContent = `${Math.round(state.kdeSigma * 1.22)} km`;
        renderAll();
      };

      $('lyr-tusi').onchange = e => { state.lyrTusi = e.target.checked; renderAll(); };
      $('lyr-lbl').onchange = e => { state.lyrLbl = e.target.checked; renderAll(); };

      $('q').addEventListener('input', () => {
        state.q = $('q').value.trim();
        renderSearchPreview();
        renderAll();
      });
      $('q').addEventListener('keydown', e => { if (e.key === 'Enter') $('searchPreview').hidden = true; });
      $('clearSearch').onclick = () => { $('q').value = ''; state.q = ''; $('searchPreview').hidden = true; $('clearSearch').hidden = true; renderAll(); };
      document.addEventListener('click', e => { if (!e.target.closest('#searchBar')) $('searchPreview').hidden = true; });

      $('read').onclick = () => openRef();
      $('weaving').onclick = () => openRef('textileNote');
      $('foot-ref').onclick = () => openRef();
      $('refClose').onclick = closeAllOverlays;
      $('curtain').onclick = closeAllOverlays;

      $('filterToggle').onclick = () => { document.body.classList.add('filter-open'); $('curtain').hidden = false; };
      $('filtersClose').onclick = closeAllOverlays;
      $('apply').onclick = closeAllOverlays;

      $('wide').onclick = () => {
        const on = document.body.classList.toggle('wide');
        $('wide').title = on ? '退出展开' : '展开图幅';
        window.scrollTo(0, 0);
      };
      $('saveCsv').onclick = exportCsv;

      $('reset').onclick = () => {
        Object.assign(state, {
          peKey: 'all', reKey: 'all', tier: 'all', glossSub: 'all', topic: 'all', loc: 'all_loc',
          yrLo: 470, yrHi: 1840, exactYrOnly: false, noLegend: false, q: '',
          kdeMethod: 'm1', useDenom: true, hlCountyIdx: -1
        });
        state.hlTownIds.clear();
        $('q').value = ''; $('clearSearch').hidden = true; $('searchPreview').hidden = true;
        $('gloss-sub').value = 'all'; $('topic-sel').value = 'all'; $('loc-sel').value = 'all_loc';
        $('yr-lo').value = '470'; $('yr-hi').value = '1840'; $('rec-era-sel').value = 'all';
        $('kde-method').value = 'm1';
        renderAll();
      };

      document.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
          if (!$('searchPreview').hidden) { $('searchPreview').hidden = true; $('q').blur(); }
          else if (!$('curtain').hidden) closeAllOverlays();
          else if (document.body.classList.contains('wide')) $('wide').click();
        }
        if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.matches('input,select,textarea')) {
          e.preventDefault(); $('q').focus(); $('q').select();
        }
      });
    }

    async function init() {
      try {
        const raw = await decodePayload();
        raw.records = raw.recs.map(unpackRecord);
        raw.negControls = (raw.negControls || []).map(unpackNeg);
        DATA = raw;
        buildVectorBase();
        bindEvents();
        setupZoomPan();
        renderAll();
      } catch (err) {
        $('count').textContent = '数据加载失败：' + err.message;
        console.error(err);
      }
    }

    window.addEventListener('DOMContentLoaded', init);
  })();
