/* QualiAktib helpers: storage, file import/export, text tools. All offline. */
(function () {
  var Q = (window.QA = window.QA || {});

  /* ---------- small utils ---------- */
  Q.uid = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };
  Q.now = function () { return new Date().toISOString(); };
  Q.fmtDate = function (iso) {
    try { var d = new Date(iso); return d.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' }) + ' ' + d.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' }); } catch (e) { return iso; }
  };
  Q.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]; }); };
  Q.listJoin = function (arr) {
    arr = arr.filter(Boolean);
    if (arr.length <= 1) return arr.join('');
    if (arr.length === 2) return arr[0] + ' and ' + arr[1];
    return arr.slice(0, -1).join(', ') + ', and ' + arr[arr.length - 1];
  };
  Q.download = function (name, data, type) {
    var blob = data instanceof Blob ? data : new Blob([data], { type: type || 'text/plain' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  };
  Q.safeName = function (s) { return String(s || 'QualiAktib').replace(/[^A-Za-z0-9 _.-]+/g, '').trim().slice(0, 60) || 'QualiAktib'; };
  Q.copy = function (text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return Q.copyFallback(text); });
    return Promise.resolve(Q.copyFallback(text));
  };
  Q.copyFallback = function (text) {
    var t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select();
    var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
    t.remove(); return ok;
  };

  /* ---------- IndexedDB storage ---------- */
  var dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      var r = indexedDB.open('qualiaktib', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('projects', { keyPath: 'id' }); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
    return dbp;
  }
  function tx(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction('projects', mode), st = t.objectStore('projects'), out = fn(st);
        t.oncomplete = function () { res(out && out.result !== undefined ? out.result : out); };
        t.onerror = function () { rej(t.error); };
      });
    });
  }
  Q.store = {
    all: function () { return tx('readonly', function (s) { return s.getAll(); }); },
    put: function (p) { return tx('readwrite', function (s) { s.put(p); }); },
    del: function (id) { return tx('readwrite', function (s) { s.delete(id); }); }
  };
  Q.persist = function () {
    try { if (navigator.storage && navigator.storage.persist) return navigator.storage.persist(); } catch (e) {}
    return Promise.resolve(false);
  };
  Q.usage = function () {
    try { if (navigator.storage && navigator.storage.estimate) return navigator.storage.estimate(); } catch (e) {}
    return Promise.resolve(null);
  };

  /* ---------- ZIP read (for .docx / .xlsx) ---------- */
  function inflateRaw(bytes) {
    if (typeof DecompressionStream === 'undefined') return Promise.reject(new Error('This browser cannot open compressed files. Please update Chrome.'));
    var ds = new DecompressionStream('deflate-raw');
    var stream = new Blob([bytes]).stream().pipeThrough(ds);
    return new Response(stream).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }
  Q.unzip = function (buf) {
    var u = new Uint8Array(buf), dv = new DataView(buf), eocd = -1;
    for (var i = u.length - 22; i >= Math.max(0, u.length - 70000); i--) { if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; } }
    if (eocd < 0) return Promise.reject(new Error('Not a valid .docx/.xlsx file.'));
    var n = dv.getUint16(eocd + 10, true), off = dv.getUint32(eocd + 16, true), files = {}, jobs = [];
    var dec = new TextDecoder();
    for (var k = 0; k < n; k++) {
      if (dv.getUint32(off, true) !== 0x02014b50) break;
      var method = dv.getUint16(off + 10, true), csize = dv.getUint32(off + 20, true);
      var nlen = dv.getUint16(off + 28, true), xlen = dv.getUint16(off + 30, true), clen = dv.getUint16(off + 32, true);
      var lho = dv.getUint32(off + 42, true), name = dec.decode(u.subarray(off + 46, off + 46 + nlen));
      var lnl = dv.getUint16(lho + 26, true), lxl = dv.getUint16(lho + 28, true);
      var data = u.subarray(lho + 30 + lnl + lxl, lho + 30 + lnl + lxl + csize);
      (function (name, method, data) {
        if (method === 0) files[name] = data;
        else if (method === 8) jobs.push(inflateRaw(data).then(function (d) { files[name] = d; }));
      })(name, method, data);
      off += 46 + nlen + xlen + clen;
    }
    return Promise.all(jobs).then(function () { return files; });
  };
  var W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  Q.docxText = function (buf) {
    return Q.unzip(buf).then(function (f) {
      var x = f['word/document.xml'];
      if (!x) throw new Error('No text found in this Word file.');
      var doc = new DOMParser().parseFromString(new TextDecoder().decode(x), 'application/xml');
      var ps = doc.getElementsByTagNameNS(W, 'p'), lines = [];
      for (var i = 0; i < ps.length; i++) {
        var t = '', walker = ps[i].getElementsByTagNameNS(W, '*');
        for (var j = 0; j < walker.length; j++) {
          var e = walker[j];
          if (e.localName === 't') t += e.textContent;
          else if (e.localName === 'tab') t += ' ';
          else if (e.localName === 'br') t += '\n';
        }
        lines.push(t);
      }
      return lines.join('\n');
    });
  };
  Q.xlsxRows = function (buf) {
    return Q.unzip(buf).then(function (f) {
      var dec = new TextDecoder(), P = function (b) { return new DOMParser().parseFromString(dec.decode(b), 'application/xml'); };
      var shared = [];
      if (f['xl/sharedStrings.xml']) {
        var si = P(f['xl/sharedStrings.xml']).getElementsByTagName('si');
        for (var i = 0; i < si.length; i++) { var ts = si[i].getElementsByTagName('t'), s = ''; for (var j = 0; j < ts.length; j++) s += ts[j].textContent; shared.push(s); }
      }
      var sheetName = Object.keys(f).filter(function (k) { return /^xl\/worksheets\/sheet\d+\.xml$/.test(k); }).sort()[0];
      if (!sheetName) throw new Error('No sheet found in this Excel file.');
      var rows = P(f[sheetName]).getElementsByTagName('row'), out = [];
      var colIdx = function (ref) { var m = ref.match(/^[A-Z]+/), c = 0; if (!m) return 0; for (var i = 0; i < m[0].length; i++) c = c * 26 + (m[0].charCodeAt(i) - 64); return c - 1; };
      for (var r = 0; r < rows.length; r++) {
        var cells = rows[r].getElementsByTagName('c'), row = [];
        for (var c = 0; c < cells.length; c++) {
          var cell = cells[c], t = cell.getAttribute('t'), ci = colIdx(cell.getAttribute('r') || ''), v = '';
          if (t === 's') { var vv = cell.getElementsByTagName('v')[0]; v = vv ? shared[+vv.textContent] || '' : ''; }
          else if (t === 'inlineStr') { var is = cell.getElementsByTagName('t'); for (var z = 0; z < is.length; z++) v += is[z].textContent; }
          else { var v2 = cell.getElementsByTagName('v')[0]; v = v2 ? v2.textContent : ''; }
          row[ci] = v;
        }
        for (var q = 0; q < row.length; q++) if (row[q] == null) row[q] = '';
        out.push(row);
      }
      return out;
    });
  };

  /* ---------- CSV ---------- */
  Q.parseCSV = function (text) {
    text = text.replace(/^﻿/, '');
    var first = text.split('\n')[0] || '';
    var sep = (first.split(';').length > first.split(',').length) ? ';' : (first.split('\t').length > first.split(',').length ? '\t' : ',');
    var rows = [], row = [], f = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true;
      else if (c === sep) { row.push(f); f = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
      else f += c;
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (x) { return String(x).trim() !== ''; }); });
  };
  Q.toCSV = function (rows) {
    return '﻿' + rows.map(function (r) { return r.map(function (v) { v = String(v == null ? '' : v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\r\n');
  };

  /* ---------- transcript splitting ---------- */
  var QLAB = /^(q|question|tanong|interviewer|tagapanayam|mananaliksik|researcher|moderator|facilitator|i|r|int)\s*(\d+)?$/i;
  var LAB = /^\s*([A-Za-zÑñ][A-Za-zÑñ .'-]{0,24}?\s*\d{0,3})\s*[:：]\s+/;
  Q.splitTranscript = function (text) {
    var lines = String(text || '').replace(/\r/g, '').split('\n'), turns = [], cur = null, labelled = 0;
    lines.forEach(function (ln) {
      var m = ln.match(LAB);
      if (m && m[1].trim().split(/\s+/).length <= 3) {
        labelled++;
        cur = { label: m[1].trim(), text: ln.slice(m[0].length).trim() };
        turns.push(cur);
      } else if (ln.trim()) {
        if (cur) cur.text += (cur.text ? '\n' : '') + ln.trim();
        else { cur = { label: '', text: ln.trim() }; turns.push(cur); }
      } else if (cur && !labelled) { cur = null; }
    });
    var segs = [], qn = 0, qtext = '';
    var NUMQ = /^(q|question|tanong)\s*(\d+)$/i;
    var hasQ = turns.some(function (t) { return QLAB.test(t.label); });
    var hasNum = turns.some(function (t) { return NUMQ.test(t.label); });
    turns.forEach(function (t) {
      if (!t.text) return;
      var isQ = hasQ && QLAB.test(t.label);
      if (isQ) {
        var nm = t.label.match(NUMQ);
        if (nm) { qn = +nm[2]; qtext = t.text; }
        else if (!hasNum) { qn = qn + 1; qtext = t.text; }
        segs.push({ id: Q.uid(), role: 'q', qn: qn, label: t.label, text: t.text, probe: !!(hasNum && !nm) });
      } else {
        segs.push({ id: Q.uid(), role: 'a', qn: hasQ ? qn : 0, q: hasQ ? qtext : '', label: t.label, text: t.text });
      }
    });
    return { segs: segs, structured: hasQ };
  };

  /* ---------- stop words ---------- */
  Q.STOP_EN = 'a about above after again against all am an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has have having he her here hers herself him himself his how i if in into is it its itself just me more most my myself no nor not now of off on once only or other our ours ourselves out over own same she should so some such than that the their theirs them themselves then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your yours yourself yourselves also like really yeah yes okay ok oh um uh well get got know think thing things one go going lot much said say says'.split(' ');
  Q.STOP_FIL = 'ang ng sa mga na si ni kay kina sina at ay pa po opo oo hindi di ba eh e kasi lang din rin naman nga daw raw pala yung yong iyong iyon yun yan iyan ito ire dito diyan doon roon dun don niya nila namin natin kami kayo tayo sila siya ako ko mo ka ikaw akin amin atin inyo kanila kaniya kanya kong mong nang kung para pag kapag kaya pero tapos ganun ganoon ganyan ganito parang mas sobrang talaga lahat wala walang may mayroon meron merong ano anong sino sinong bakit paano saan kailan ilan sya nyo ninyo yon yung un ung lng nman kc pra dahil upang habang hanggang bago noon ngayon tsaka saka also mismo naman ho ha ah oh uhm ahh hmm alam sabi sinabi diba'.split(' ');
  Q.stopSet = function (lang) {
    var s = {};
    (lang === 'fil' ? Q.STOP_FIL : lang === 'en' ? Q.STOP_EN : Q.STOP_EN.concat(Q.STOP_FIL)).forEach(function (w) { s[w] = 1; });
    return s;
  };
  Q.tokens = function (text) { return String(text || '').toLowerCase().match(/[a-zñ][a-zñ'-]*[a-zñ]|[a-zñ]/g) || []; };

  /* ---------- Filipino root-word guessing (rule-based, imperfect) ---------- */
  var VOW = /[aeiou]/;
  Q.filRoots = function (w) {
    w = w.toLowerCase().replace(/-/g, '');
    var out = {}; out[w] = 1;
    var forms = [w];
    var pre = ['nakikipag', 'makikipag', 'pakikipag', 'nakapag', 'makapag', 'ipinag', 'pinag', 'ikina', 'nagpa', 'magpa', 'pagka', 'pinaka', 'naka', 'maka', 'nag', 'mag', 'pag', 'ipa', 'naki', 'maki', 'paki', 'ma', 'na', 'pa', 'ka', 'i'];
    var suf = ['han', 'hin', 'an', 'in', 'ng'];
    function add(x) { if (x.length >= 3 && VOW.test(x) && !out[x]) { out[x] = 1; forms.push(x); } }
    for (var pass = 0; pass < 3; pass++) {
      forms.slice().forEach(function (f) {
        pre.forEach(function (p) { if (f.indexOf(p) === 0 && f.length - p.length >= 3) add(f.slice(p.length)); });
        suf.forEach(function (s) { if (f.length - s.length >= 3 && f.slice(-s.length) === s) add(f.slice(0, -s.length)); });
        var m = f.match(/^([^aeiou]?)(um|in)(.+)$/);
        if (m && m[1]) add(m[1] + m[3]);
        if (/^(um|in)[aeiou]/.test(f)) add(f.slice(2));
        var r = f.match(/^([^aeiou]?)([aeiou])(\1[^aeiou]?\2.+)$/);
        if (r) add(r[3]);
      });
    }
    return Object.keys(out);
  };

  /* Match a token against a query (with optional Filipino forms and word groups) */
  Q.makeMatcher = function (query, opts) {
    opts = opts || {};
    var q = String(query || '').trim().toLowerCase();
    if (!q) return null;
    if (/\s/.test(q)) { var phrase = q; return { phrase: true, test: function (text) { return String(text).toLowerCase().indexOf(phrase) >= 0; }, find: function (text) { var out = [], t = String(text).toLowerCase(), i = t.indexOf(phrase); while (i >= 0) { out.push([i, i + phrase.length]); i = t.indexOf(phrase, i + 1); } return out; } }; }
    var targets = {}; targets[q] = 1;
    (opts.groups || []).forEach(function (g) {
      var all = [g.root].concat(g.variants || []).map(function (x) { return String(x).trim().toLowerCase(); }).filter(Boolean);
      if (all.indexOf(q) >= 0) all.forEach(function (x) { targets[x] = 1; });
    });
    var useFil = opts.fil, roots = {};
    if (useFil) Object.keys(targets).forEach(function (t) { Q.filRoots(t).forEach(function (r) { roots[r] = 1; }); });
    function hit(tok) {
      if (targets[tok]) return true;
      if (opts.en && (targets[tok.replace(/(ing|ed|es|s)$/, '')] || Object.keys(targets).some(function (t) { return tok.indexOf(t) === 0 && tok.length - t.length <= 3; }))) return true;
      if (useFil) return Q.filRoots(tok).some(function (r) { return roots[r] && r.length >= 3; });
      return false;
    }
    return {
      test: function (text) { return Q.tokens(text).some(hit); },
      find: function (text) {
        var out = [], re = /[A-Za-zÑñ][A-Za-zÑñ'-]*[A-Za-zÑñ]|[A-Za-zÑñ]/g, m;
        while ((m = re.exec(text))) if (hit(m[0].toLowerCase())) out.push([m.index, m.index + m[0].length]);
        return out;
      }
    };
  };

  /* ---------- ZIP write (store) + DOCX ---------- */
  var CRC = (function () { var t = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u) { var c = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  Q.zip = function (files) {
    var enc = new TextEncoder(), parts = [], central = [], off = 0;
    files.forEach(function (f) {
      var name = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(data);
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true);
      parts.push(new Uint8Array(h.buffer), name, data);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
      c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), name);
      off += 30 + name.length + data.length;
    });
    var csize = central.reduce(function (a, b) { return a + b.length; }, 0);
    var e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csize, true); e.setUint32(16, off, true);
    return new Blob(parts.concat(central, [new Uint8Array(e.buffer)]), { type: 'application/zip' });
  };

  /* Build a .docx from simple blocks: {h:1|2|3,text} {p:text, i:bool} {quote:text} {table:[[...]], head:true} {bullets:[...]} {img:{png:Uint8Array,w,h}} */
  Q.docx = function (blocks, title) {
    var x = Q.esc, imgs = [];
    function run(t, o) {
      o = o || {};
      var rp = '<w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>' + (o.b ? '<w:b/>' : '') + (o.i ? '<w:i/>' : '') + '<w:sz w:val="' + (o.sz || 24) + '"/></w:rPr>';
      return String(t).split('\n').map(function (ln, k) { return '<w:r>' + rp + (k ? '<w:br/>' : '') + '<w:t xml:space="preserve">' + x(ln) + '</w:t></w:r>'; }).join('');
    }
    function rich(t, o) {
      // supports **bold** and *italic*
      var out = '', re = /(\*\*[^*]+\*\*|\*[^*]+\*)/g, last = 0, m; t = String(t || '');
      while ((m = re.exec(t))) {
        out += run(t.slice(last, m.index), o);
        var inner = m[0].replace(/^\*+|\*+$/g, '');
        out += run(inner, Object.assign({}, o, m[0].indexOf('**') === 0 ? { b: true } : { i: true }));
        last = m.index + m[0].length;
      }
      return out + run(t.slice(last), o);
    }
    function para(inner, o) {
      o = o || {};
      return '<w:p><w:pPr><w:spacing w:after="' + (o.after == null ? 160 : o.after) + '" w:line="' + (o.line || 360) + '" w:lineRule="auto"/>' + (o.ind ? '<w:ind w:left="' + o.ind + '" w:right="' + o.ind + '"/>' : '') + (o.first ? '<w:ind w:firstLine="720"/>' : '') + (o.jc ? '<w:jc w:val="' + o.jc + '"/>' : '') + (o.keep ? '<w:keepNext/>' : '') + '</w:pPr>' + inner + '</w:p>';
    }
    function cell(t, head, w) {
      return '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + (head ? '<w:shd w:val="clear" w:color="auto" w:fill="F3DADC"/>' : '') + '</w:tcPr>' + String(t == null ? '' : t).split('\n').map(function (ln) { return para(run(ln, { b: head, sz: 20 }), { after: 40, line: 260 }); }).join('') + '</w:tc>';
    }
    var body = blocks.map(function (b) {
      if (b.h) return para(run(b.text, { b: true, sz: b.h === 1 ? 32 : b.h === 2 ? 28 : 24 }), { keep: true, after: 120, jc: b.center ? 'center' : null });
      if (b.p != null) return String(b.p).split(/\n{2,}/).map(function (pp) { return para(rich(pp, { i: b.i }), { first: b.indent }); }).join('');
      if (b.quote != null) return para(rich(b.quote, { sz: 22 }), { ind: 720, line: 276 });
      if (b.bullets) return b.bullets.map(function (t) { return para(run('•  ') + rich(t), { ind: 360, after: 60 }); }).join('');
      if (b.caption) return para(run(b.caption, { i: true, sz: 22 }), { keep: true, after: 80 });
      if (b.table) {
        var cols = Math.max.apply(null, b.table.map(function (r) { return r.length; })), w = Math.floor(9000 / cols);
        return '<w:tbl><w:tblPr><w:tblW w:w="9000" w:type="dxa"/><w:tblBorders><w:top w:val="single" w:sz="4" w:color="999999"/><w:left w:val="single" w:sz="4" w:color="999999"/><w:bottom w:val="single" w:sz="4" w:color="999999"/><w:right w:val="single" w:sz="4" w:color="999999"/><w:insideH w:val="single" w:sz="4" w:color="999999"/><w:insideV w:val="single" w:sz="4" w:color="999999"/></w:tblBorders></w:tblPr>' +
          b.table.map(function (r, i) { var cs = ''; for (var c = 0; c < cols; c++) cs += cell(r[c], b.head && i === 0, w); return '<w:tr>' + cs + '</w:tr>'; }).join('') + '</w:tbl>' + para('', { after: 120 });
      }
      if (b.img) {
        var id = imgs.length + 1, cx = 5486400, cy = Math.round(cx * b.img.h / b.img.w);
        imgs.push(b.img.png);
        return para('<w:r><w:drawing><wp:inline><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + id + '" name="Figure ' + id + '"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="' + id + '" name="image' + id + '.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rImg' + id + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>', { jc: 'center' });
      }
      if (b.pagebreak) return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
      return '';
    }).join('');
    var doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="' + W + '" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>' + body + '<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>';
    var rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + imgs.map(function (_, i) { return '<Relationship Id="rImg' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image' + (i + 1) + '.png"/>'; }).join('') + '</Relationships>';
    var files = [
      { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>' },
      { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>' },
      { name: 'docProps/core.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>' + x(title || 'QualiAktib write-up') + '</dc:title><dc:creator>QualiAktib</dc:creator></cp:coreProperties>' },
      { name: 'word/document.xml', data: doc },
      { name: 'word/_rels/document.xml.rels', data: rels }
    ];
    imgs.forEach(function (png, i) { files.push({ name: 'word/media/image' + (i + 1) + '.png', data: png }); });
    return Q.zip(files);
  };

  /* SVG string -> PNG bytes */
  Q.svgToPng = function (svg, w, h, scale) {
    scale = scale || 2;
    return new Promise(function (res, rej) {
      var img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas'); c.width = w * scale; c.height = h * scale;
        var g = c.getContext('2d'); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function (b) { b.arrayBuffer().then(function (ab) { res({ blob: b, bytes: new Uint8Array(ab) }); }); }, 'image/png');
      };
      img.onerror = function () { rej(new Error('Could not draw the map.')); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  };
})();
