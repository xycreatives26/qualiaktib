/* QualiAktib — main app (Preact + htm). Offline, no AI, data stays on the device. */
(function () {
  var h = preact.h, html = htm.bind(h), Q = window.QA;
  var VERSION = '1.0.0', MAX_PROJECTS = 30;

  /* ---------- interface language ---------- */
  var T = {
    en: { start: 'Initialize', projects: 'My projects', guide: 'Guide', about: 'About, credits & privacy', steps: 'Steps', data: 'Data', code: 'Code', themes: 'Themes', write: 'Write-up', tools: 'Tools', back: 'Back', save: 'Save', cancel: 'Cancel', del: 'Delete', close: 'Close', newp: 'New project', tagline: 'Aktibong pagsusuring kwalitatibo', lead: 'Guided qualitative analysis for English, Filipino and Taglish data — from research design to coding, themes and a ready-to-edit write-up. Offline, on your phone.' },
    fil: { start: 'Initialize', projects: 'Aking mga proyekto', guide: 'Gabay', about: 'Tungkol, kredito at privacy', steps: 'Hakbang', data: 'Datos', code: 'Code', themes: 'Tema', write: 'Pagsulat', tools: 'Kagamitan', back: 'Bumalik', save: 'I-save', cancel: 'Kanselahin', del: 'Burahin', close: 'Isara', newp: 'Bagong proyekto', tagline: 'Aktibong pagsusuring kwalitatibo', lead: 'Gabay sa pagsusuring kwalitatibo para sa datos na English, Filipino at Taglish — mula disenyo hanggang coding, tema at handang i-edit na sulatin. Offline, sa iyong telepono.' }
  };

  var DOC_TYPES = [
    { id: 'interview', n: 'Interview', pre: 'P' }, { id: 'fgd', n: 'FGD / ginabayang talakayan', pre: 'FGD' },
    { id: 'kuwentuhan', n: 'Pakikipagkuwentuhan', pre: 'K' }, { id: 'survey', n: 'Open-ended survey', pre: 'R' },
    { id: 'field', n: 'Field / observation notes', pre: 'FN' }, { id: 'document', n: 'Document or artifact', pre: 'D' }
  ];
  var SAMPLING = ['purposive (criterion) sampling', 'purposive (maximum variation) sampling', 'homogeneous purposive sampling', 'snowball sampling', 'theoretical sampling', 'convenience sampling'];
  var LANGS = { en: 'English', fil: 'Filipino / Tagalog', mix: 'Mixed (Taglish)' };

  function newProject(o) {
    var d = Q.DESIGNS.filter(function (x) { return x.id === o.design; })[0] || Q.DESIGNS[0];
    return {
      id: Q.uid(), app: 'QualiAktib', v: 1, title: o.title || 'Untitled study', created: Q.now(), updated: Q.now(),
      design: d.id, method: o.method || d.method, lang: o.lang || 'en', rq: o.rq || '', sampling: o.sampling || SAMPLING[0],
      docs: [], codes: [], excerpts: [], themes: [], groups: [], pseudo: [],
      memos: { familiar: '' }, checks: {}, unlocked: {}, trust: {}, iskala: '',
      writeup: { methods: '', disc: '', concl: '', reflex: '', exhaustive: '', fundamental: '', member: '' },
      audit: [{ t: Q.now(), a: 'Project created: ' + (o.title || 'Untitled study') }]
    };
  }

  /* ---------- stats used by step checks ---------- */
  function stats(p) {
    var coded = {}, partByCode = {};
    p.excerpts.forEach(function (e) { coded[e.docId] = 1; e.codeIds.forEach(function (c) { (partByCode[c] = partByCode[c] || {})[e.docId] = 1; }); });
    var main = p.themes.filter(function (t) { return !t.parentId; });
    var themeCodes = function (t) { var ids = t.codeIds.slice(); p.themes.forEach(function (s) { if (s.parentId === t.id) ids = ids.concat(s.codeIds); }); return ids; };
    return {
      docs: p.docs.length,
      unread: p.docs.filter(function (d) { return !d.read; }).length,
      uncodedDocs: p.docs.filter(function (d) { return !coded[d.id]; }).length,
      themesWithCodes: main.filter(function (t) { return themeCodes(t).length; }).length,
      mainThemes: main.length,
      undefinedThemes: p.themes.filter(function (t) { return !String(t.def || '').trim(); }).length,
      unwrittenThemes: main.filter(function (t) { return String(t.writeup || '').trim().length < 40; }).length,
      noMeaning: p.excerpts.filter(function (e) { return !String(e.memo || '').trim(); }).length,
      partByCode: partByCode, themeCodes: themeCodes
    };
  }
  function themeParticipants(p, st, t) {
    var docs = {}; st.themeCodes(t).forEach(function (c) { Object.keys(st.partByCode[c] || {}).forEach(function (d) { docs[d] = 1; }); }); return Object.keys(docs);
  }
  function stepStatus(p) {
    var st = stats(p), steps = Q.STEPS[p.method] || Q.STEPS.generic, firstOpen = -1;
    var res = steps.map(function (s, i) { var r = s.check(p, st); if (!r.ok && firstOpen < 0) firstOpen = i; return { s: s, r: r, i: i }; });
    return { list: res, firstOpen: firstOpen, st: st };
  }

  /* ---------- App ---------- */
  class App extends preact.Component {
    constructor() {
      super();
      var lang = 'en'; try { lang = localStorage.getItem('qa_lang') || 'en'; } catch (e) {}
      this.state = { screen: 'landing', lang: lang, projects: [], p: null, tab: 'steps', sheet: null, toast: '', v: 0, guide: null, guideOpen: {}, codeView: 'doc', docId: null, qn: null, codeSub: 'text', open: {}, tool: null, q: '', newp: null };
      this.saveT = null; this.sel = { s: 0, e: 0 };
    }
    componentDidMount() {
      Q.store.all().then((ps) => this.setState({ projects: ps.sort((a, b) => (b.updated || '').localeCompare(a.updated || '')) })).catch(() => {});
      window.addEventListener('popstate', () => this.goBack(true));
      document.addEventListener('selectionchange', () => {
        var a = document.activeElement;
        if (a && a.id === 'codeText') this.sel = { s: a.selectionStart, e: a.selectionEnd };
      });
    }
    t(k) { return (T[this.state.lang] || T.en)[k] || T.en[k] || k; }
    toast(msg) { this.setState({ toast: msg }); clearTimeout(this.tt); this.tt = setTimeout(() => this.setState({ toast: '' }), 2600); }
    nav(o) { try { history.pushState({}, ''); } catch (e) {} this.setState(o); }
    goBack(fromPop) {
      var s = this.state;
      if (s.sheet) return this.setState({ sheet: null });
      if (s.screen === 'project') return this.closeProject();
      if (s.screen === 'guide' && s.guide) return this.setState({ guide: null });
      if (s.screen !== 'landing') return this.setState({ screen: s.screen === 'newp' ? 'projects' : 'landing' });
    }
    back() { try { history.back(); } catch (e) { this.goBack(); } }

    /* mutate current project, log, save */
    mut(fn, log) {
      var p = this.state.p; if (!p) return;
      var before = stepStatus(p).list.map(function (x) { return x.r.ok; });
      fn(p);
      if (log) p.audit.push({ t: Q.now(), a: log });
      var after = stepStatus(p);
      after.list.forEach(function (x, i) {
        if (x.r.ok && !before[i]) p.audit.push({ t: Q.now(), a: 'Step completed: ' + (i + 1) + '. ' + x.s.n });
        if (x.r.ok) p.unlocked[x.s.id] = true;
      });
      p.updated = Q.now();
      this.setState({ v: this.state.v + 1 });
      clearTimeout(this.saveT);
      this.saveT = setTimeout(() => Q.store.put(p).catch(() => this.toast('Could not save. Is your phone storage full?')), 300);
    }
    flush() { if (this.state.p) { clearTimeout(this.saveT); return Q.store.put(this.state.p); } return Promise.resolve(); }
    openProject(p) { this.nav({ screen: 'project', p: p, tab: 'steps', docId: p.docs[0] && p.docs[0].id, qn: null, open: {}, tool: null, codeSub: 'text' }); Q.persist(); }
    closeProject() { this.flush().then(() => Q.store.all()).then((ps) => this.setState({ projects: ps.sort((a, b) => (b.updated || '').localeCompare(a.updated || '')), screen: 'projects', p: null, sheet: null })); }

    render() {
      var s = this.state, body;
      if (s.screen === 'landing') body = this.Landing();
      else if (s.screen === 'projects') body = this.Projects();
      else if (s.screen === 'newp') body = this.NewProject();
      else if (s.screen === 'guide') body = this.Guide();
      else if (s.screen === 'about') body = this.About();
      else if (s.screen === 'project' && s.p) body = this.Project();
      return html`<div class="shell">${body}${s.sheet ? this.Sheet() : null}${s.toast ? html`<div class="toast" role="status">${s.toast}</div>` : null}</div>`;
    }

    /* ---------- shared bits ---------- */
    Top(title, sub, right) {
      return html`<header class="top"><button class="icon-btn" aria-label="Back" onClick=${() => this.back()}>${I.back}</button><div class="top-t"><b>${title}</b>${sub ? html`<span>${sub}</span>` : null}</div>${right || html`<span style="width:40px"></span>`}</header>`;
    }
    Brand(size) { return html`<span class="brand" style=${'font-size:' + (size || 20) + 'px'}>Quali<span>Aktib</span></span>`; }

    /* ---------- landing ---------- */
    Landing() {
      var s = this.state;
      return html`<div class="landing">
        <div class="lang-sw"><button class=${s.lang === 'en' ? 'on' : ''} onClick=${() => this.setLang('en')}>English</button><button class=${s.lang === 'fil' ? 'on' : ''} onClick=${() => this.setLang('fil')}>Filipino</button></div>
        <div class="land-logo">${I.logo(108)}</div>
        <div><h1 class="land-h">Quali<span>Aktib</span></h1><div class="land-tag">${this.t('tagline')}</div></div>
        <p class="land-p">${this.t('lead')}</p>
        <div style="flex:1"></div>
        <button class="big-btn" onClick=${() => s.projects.length >= MAX_PROJECTS || !s.projects.length ? this.startNew() : this.nav({ screen: 'projects' })}>${this.t('start')}</button>
        <div class="land-row">
          <button class="ghost-btn" onClick=${() => this.nav({ screen: 'projects' })}>${I.folder} ${this.t('projects')} (${s.projects.length})</button>
          <button class="ghost-btn" onClick=${() => this.nav({ screen: 'guide', guide: null })}>${I.book} ${this.t('guide')}</button>
        </div>
        <button class="link-btn" onClick=${() => this.nav({ screen: 'about' })}>${this.t('about')}</button>
      </div>`;
    }
    setLang(l) { try { localStorage.setItem('qa_lang', l); } catch (e) {} this.setState({ lang: l }); }

    /* ---------- projects ---------- */
    Projects() {
      var s = this.state, sel = s.selIds || {}, mode = !!s.selMode, n = s.projects.length, full = n >= MAX_PROJECTS;
      var picked = Object.keys(sel).filter((k) => sel[k]);
      var toggle = (id) => this.setState({ selIds: Object.assign({}, sel, { [id]: !sel[id] }) });
      return html`<div class="page">${this.Top(this.t('projects'), n + ' of ' + MAX_PROJECTS + ' projects · saved on this phone only', n ? html`<button class="icon-btn" style="width:auto;padding:0 10px;font-size:14px;font-weight:600" onClick=${() => this.setState({ selMode: !mode, selIds: {} })}>${mode ? this.t('cancel') : 'Select'}</button>` : null)}
        <div class="scroll pad">
          ${full && !mode ? html`<div class="warnbox">${I.alert}<span class="grow">You have reached ${MAX_PROJECTS} projects. Delete some to start a new one.</span><button class="secondary sm" onClick=${() => this.setState({ selMode: true, selIds: {} })}>Select</button></div>` : null}
          ${!mode ? html`<button class="primary wide" onClick=${() => this.startNew()}>${I.plus} ${this.t('newp')}</button>` : html`<div class="muted small">Tap the projects you want to delete.</div>`}
          ${n ? s.projects.map((p) => html`<button class=${'card proj' + (mode && sel[p.id] ? ' picked' : '')} onClick=${() => mode ? toggle(p.id) : this.openProject(p)}>
              <span class="proj-top">${mode ? html`<span class=${'tick' + (sel[p.id] ? ' on' : '')}>${sel[p.id] ? I.check : null}</span>` : null}<b class="grow">${p.title}</b></span>
              <span class="muted">${(Q.DESIGNS.find((d) => d.id === p.design) || {}).name} · ${LANGS[p.lang]}</span>
              <span class="muted small">${p.docs.length} documents · ${p.codes.length} codes · ${p.themes.filter((t) => !t.parentId).length} themes · edited ${Q.fmtDate(p.updated)}</span>
            </button>`) : html`<div class="empty">No projects yet. Start a new one.</div>`}
          ${!mode ? html`<div class="note">${I.info} Your projects never leave this phone. Up to ${MAX_PROJECTS} projects can be saved. Export your Word chapter and codebook regularly so your work is safe outside the app.</div>${this.UsageNote()}` : null}
        </div>
        ${mode ? html`<div class="foot"><button class="secondary" onClick=${() => this.setState({ selIds: picked.length === n ? {} : Object.fromEntries(s.projects.map((p) => [p.id, true])) })}>${picked.length === n ? 'Clear all' : 'Select all'}</button><button class="primary grow" style="background:#B42318" disabled=${!picked.length} onClick=${() => this.setState({ sheet: { kind: 'delProjects', ids: picked } })}>${this.t('del')} ${picked.length || ''} selected</button></div>` : null}
      </div>`;
    }
    startNew() {
      if (this.state.projects.length >= MAX_PROJECTS) { if (this.state.screen !== 'projects') this.nav({ screen: 'projects' }); return this.setState({ screen: 'projects', selMode: false, selIds: {}, sheet: { kind: 'full' } }); }
      this.nav({ screen: 'newp', newp: null });
    }
    deleteProjects(ids) {
      clearTimeout(this.saveT);
      Promise.all(ids.map((id) => Q.store.del(id))).then(() => Q.store.all()).then((ps) => {
        var stay = this.state.p && ids.indexOf(this.state.p.id) < 0;
        this.setState({ projects: ps.sort((a, b) => (b.updated || '').localeCompare(a.updated || '')), sheet: null, selMode: false, selIds: {}, screen: stay ? this.state.screen : 'projects', p: stay ? this.state.p : null });
        this.toast(ids.length + ' project' + (ids.length === 1 ? '' : 's') + ' deleted.');
      });
    }

    /* ---------- new project ---------- */
    NewProject() {
      var s = this.state, n = s.newp || { title: '', design: 'desc', lang: 'mix', rq: '', sampling: SAMPLING[0] };
      var set = (o) => this.setState({ newp: Object.assign({}, n, o) });
      var d = Q.DESIGNS.find((x) => x.id === n.design);
      var method = n.method || d.method;
      return html`<div class="page">${this.Top(this.t('newp'), 'Set up your study')}
        <div class="scroll pad">
          <label class="lbl">Study title<input class="inp" value=${n.title} onInput=${(e) => set({ title: e.target.value })} placeholder="e.g., Lived experiences of working students" /></label>
          <div class="lbl">Research design <button class="link-sm" onClick=${() => this.nav({ screen: 'guide', guide: 'designs' })}>Not sure? See the guide</button></div>
          <div class="choices">${Q.DESIGNS.map((x) => html`<button class=${'choice' + (x.id === n.design ? ' on' : '')} onClick=${() => set({ design: x.id, method: null })}><b>${x.name}</b><span>${x.fil}</span></button>`)}</div>
          <div class="note">${I.info} ${d.methodNote}</div>
          <div class="lbl">Analysis method</div>
          <div class="seg3">${Object.keys(Q.METHODS).map((k) => html`<button class=${method === k ? 'on' : ''} onClick=${() => set({ method: k })}>${Q.METHODS[k].short}</button>`)}</div>
          <div class="lbl">Language of your data</div>
          <div class="seg3">${Object.keys(LANGS).map((k) => html`<button class=${n.lang === k ? 'on' : ''} onClick=${() => set({ lang: k })}>${LANGS[k]}</button>`)}</div>
          <label class="lbl">Sampling<select class="inp" value=${n.sampling} onChange=${(e) => set({ sampling: e.target.value })}>${SAMPLING.map((x) => html`<option value=${x}>${x[0].toUpperCase() + x.slice(1)}</option>`)}</select></label>
          <label class="lbl">Central research question (optional)<textarea class="inp" rows="3" value=${n.rq} onInput=${(e) => set({ rq: e.target.value })} placeholder=${d.rq}></textarea></label>
        </div>
        <div class="foot"><button class="secondary" onClick=${() => this.back()}>${this.t('back')}</button><button class="primary grow" onClick=${() => this.createProject(Object.assign({}, n, { method: method }))}>Create project</button></div>
      </div>`;
    }
    createProject(n) {
      if (!n.title.trim()) return this.toast('Please give your study a title.');
      if (this.state.projects.length >= MAX_PROJECTS) return this.toast('You already have ' + MAX_PROJECTS + ' projects. Delete some first.');
      var p = newProject(n);
      Q.store.put(p).then(() => { this.setState({ projects: [p].concat(this.state.projects) }); this.nav({ screen: 'project', p: p, tab: 'steps', open: {}, tool: null, codeSub: 'text', docId: null, qn: null }); Q.persist(); });
    }

    /* ---------- guide ---------- */
    Guide() {
      var s = this.state, sec = Q.GUIDE.find((g) => g.id === s.guide);
      if (!sec) return html`<div class="page">${this.Top(this.t('guide'), 'Gabay sa pananaliksik na kwalitatibo')}
        <div class="scroll pad">${Q.GUIDE.map((g, i) => html`<button class="card row-card" onClick=${() => this.setState({ guide: g.id, guideOpen: {} })}><span class="num">${i + 1}</span><span class="grow"><b>${g.t}</b><span class="muted">${g.fil}</span></span>${I.chev}</button>`)}</div></div>`;
      var body = sec.designs ? Q.DESIGNS.map((d) => this.Acc('g' + d.id, d.name, d.fil, html`
          <p>${d.what}</p><dl class="dl"><dt>Use it when</dt><dd>${d.when}</dd><dt>Sample research question</dt><dd><i>${d.rq}</i></dd><dt>Number of participants</dt><dd>${d.sample}</dd><dt>Data collection</dt><dd>${d.collect}</dd><dt>Analysis</dt><dd>${d.methodNote}</dd></dl>`, 'guideOpen'))
        : sec.items.map((it, i) => this.Acc('i' + i, it.t, null, html`${it.b.map((b) => typeof b === 'string' ? html`<p>${b}</p>` : html`<ul>${b.list.map((li) => html`<li>${li}</li>`)}</ul>`)}`, 'guideOpen'));
      return html`<div class="page">${this.Top(sec.t, sec.fil)}<div class="scroll pad">${body}
        ${sec.designs ? html`<div class="note">${I.info} Designs, typical numbers and analysis choices follow Creswell & Poth (2018) and the sources named. Always follow your institution’s and adviser’s requirements.</div>` : null}</div></div>`;
    }
    Acc(id, title, sub, content, key) {
      key = key || 'open';
      var open = !!this.state[key][id];
      return html`<div class=${'acc' + (open ? ' open' : '')}><button class="acc-h" aria-expanded=${open} onClick=${() => this.setState({ [key]: Object.assign({}, this.state[key], { [id]: !open }) })}><span class="grow"><b>${title}</b>${sub ? html`<span class="muted">${sub}</span>` : null}</span>${open ? I.up : I.down}</button>${open ? html`<div class="acc-b">${content}</div>` : null}</div>`;
    }

    /* ---------- about ---------- */
    About() {
      return html`<div class="page">${this.Top('About QualiAktib', 'Version ' + VERSION)}<div class="scroll pad prose">
        <div style="display:flex;align-items:center;gap:14px">${I.logo(64)}<div>${this.Brand(26)}<div class="muted">Aktibong pagsusuring kwalitatibo</div></div></div>
        <p><b>QualiAktib</b> is a guided, offline aide for qualitative research. It walks you through your design, data, coding, themes and write-up, step by step, for data in English, Filipino or Taglish.</p>
        <p>Made with Filipino students and researchers in mind — undergraduates, graduate students, faculty and practitioners. It has no AI: every theme and every interpretation is your own work.</p>
        <p><b>Author:</b> Joselito Christian Paulus M. Villanueva, M.Sc.</p>
        <p><b>Developer:</b> JCP Villanueva</p>
        <p><b>Feedback:</b> <a href="mailto:xycreatives@gmail.com">xycreatives@gmail.com</a></p>
        <p><b>Privacy:</b> No account, no ads, no tracking. Your transcripts and analyses are stored only on this phone and are never uploaded. <a href="privacy.html">Read the privacy policy</a>.</p>
        <p><b>Disclaimer.</b> QualiAktib is for educational use only. It guides and organizes your analysis but does not replace your own judgment, your adviser, or formal training in qualitative research. Always verify your methods, coding and findings with reliable sources (the references below, your institution’s guidelines and your research adviser) and with established qualitative analysis software such as NVivo, ATLAS.ti or MAXQDA. The developer is not responsible for decisions or results based on the app. Follow your institution’s requirements and ethics guidelines.</p>
        <p><b>References</b></p>
        <ol class="small" style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px">
          <li>Braun, V., & Clarke, V. (2006). Using thematic analysis in psychology. <i>Qualitative Research in Psychology, 3</i>(2), 77–101.</li>
          <li>Braun, V., & Clarke, V. (2019). Reflecting on reflexive thematic analysis. <i>Qualitative Research in Sport, Exercise and Health, 11</i>(4), 589–597.</li>
          <li>Braun, V., & Clarke, V. (2021). <i>Thematic analysis: A practical guide</i>. SAGE.</li>
          <li>Charmaz, K. (2014). <i>Constructing grounded theory</i> (2nd ed.). SAGE.</li>
          <li>Clandinin, D. J., & Connelly, F. M. (2000). <i>Narrative inquiry: Experience and story in qualitative research</i>. Jossey-Bass.</li>
          <li>Colaizzi, P. F. (1978). Psychological research as the phenomenologist views it. In R. S. Valle & M. King (Eds.), <i>Existential-phenomenological alternatives for psychology</i> (pp. 48–71). Oxford University Press.</li>
          <li>Creswell, J. W., & Poth, C. N. (2018). <i>Qualitative inquiry and research design: Choosing among five approaches</i> (4th ed.). SAGE.</li>
          <li>Enriquez, V. G. (1992). <i>From colonial to liberation psychology: The Philippine experience</i>. University of the Philippines Press.</li>
          <li>Glaser, B. G., & Strauss, A. L. (1967). <i>The discovery of grounded theory: Strategies for qualitative research</i>. Aldine.</li>
          <li>Guest, G., Bunce, A., & Johnson, L. (2006). How many interviews are enough? An experiment with data saturation and variability. <i>Field Methods, 18</i>(1), 59–82.</li>
          <li>Hennink, M. M., Kaiser, B. N., & Marconi, V. C. (2017). Code saturation versus meaning saturation: How many interviews are enough? <i>Qualitative Health Research, 27</i>(4), 591–608.</li>
          <li>Lincoln, Y. S., & Guba, E. G. (1985). <i>Naturalistic inquiry</i>. SAGE.</li>
          <li>Pe-Pua, R. (Ed.). (1982). <i>Sikolohiyang Pilipino: Teorya, metodo at gamit</i> [Filipino psychology: Theory, method and application]. University of the Philippines Press.</li>
          <li>Pe-Pua, R. (1989). Pagtatanong-tanong: A cross-cultural research method. <i>International Journal of Intercultural Relations, 13</i>(2), 147–163.</li>
          <li>Polkinghorne, D. E. (1989). Phenomenological research methods. In R. S. Valle & S. Halling (Eds.), <i>Existential-phenomenological perspectives in psychology</i> (pp. 41–60). Plenum.</li>
          <li>Republic Act No. 10173. (2012). <i>Data Privacy Act of 2012</i>. Republic of the Philippines.</li>
          <li>Saldaña, J. (2021). <i>The coding manual for qualitative researchers</i> (4th ed.). SAGE.</li>
          <li>Sandelowski, M. (2000). Whatever happened to qualitative description? <i>Research in Nursing & Health, 23</i>(4), 334–340.</li>
          <li>Santiago, C. E., & Enriquez, V. G. (1976). Tungo sa makapilipinong pananaliksik. <i>Sikolohiyang Pilipino: Mga Ulat at Balita, 1</i>(4), 3–10.</li>
          <li>Stake, R. E. (1995). <i>The art of case study research</i>. SAGE.</li>
          <li>Strauss, A., & Corbin, J. (1998). <i>Basics of qualitative research: Techniques and procedures for developing grounded theory</i> (2nd ed.). SAGE.</li>
          <li>van Manen, M. (1990). <i>Researching lived experience: Human science for an action sensitive pedagogy</i>. State University of New York Press.</li>
          <li>Yin, R. K. (2018). <i>Case study research and applications: Design and methods</i> (6th ed.). SAGE.</li>
        </ol>
        <p class="muted small">Built with Preact (MIT), htm (Apache-2.0), Inter, Nunito and Space Grotesk fonts (SIL OFL). © 2026 jcpmvillanueva. All rights reserved.</p>
        <p class="muted small">Mabuhay ang Kabataang Pilipino!</p>
      </div></div>`;
    }

    /* ---------- project shell ---------- */
    Project() {
      var s = this.state, p = s.p;
      var tabs = [['steps', I.steps], ['data', I.doc], ['code', I.tag], ['themes', I.layers], ['write', I.pen], ['tools', I.tool]];
      var content = s.tab === 'steps' ? this.Steps() : s.tab === 'data' ? this.Data() : s.tab === 'code' ? this.Code() : s.tab === 'themes' ? this.Themes() : s.tab === 'write' ? this.Write() : this.Tools();
      return html`<div class="page">
        <header class="top"><button class="icon-btn" aria-label="Back to projects" onClick=${() => this.back()}>${I.back}</button><div class="top-t"><b>${p.title}</b><span>${Q.METHODS[p.method].short} · ${LANGS[p.lang]}</span></div><button class="icon-btn" aria-label="Guide" onClick=${() => this.setState({ sheet: { kind: 'guidePick' } })}>${I.book}</button></header>
        <div class="scroll" id="main">${content}</div>
        <nav class="tabs">${tabs.map((t) => html`<button class=${s.tab === t[0] ? 'on' : ''} onClick=${() => { this.setState({ tab: t[0] }); var m = document.getElementById('main'); if (m) m.scrollTop = 0; }}>${t[1]}<span>${this.t(t[0])}</span></button>`)}</nav>
      </div>`;
    }
    Locked(stepIds, label) {
      var p = this.state.p, ss = stepStatus(p);
      if (stepIds.every((id) => p.unlocked[id])) return null;
      var missing = ss.list.filter((x) => stepIds.indexOf(x.s.id) >= 0 && !x.r.ok);
      if (!missing.length) return null;
      return html`<div class="pad"><div class="locked">${I.lock}<b>${label} opens after the earlier steps</b>
        <p>Qualitative analysis builds step by step. Finish these first:</p>
        <ul>${missing.map((x) => html`<li><b>${x.i + 1}. ${x.s.n}</b> — ${x.r.msg}</li>`)}</ul>
        <button class="primary" onClick=${() => this.setState({ tab: missing[0].s.tab })}>Go to ${this.t(missing[0].s.tab)}</button></div></div>`;
    }

    /* ---------- steps tab ---------- */
    Steps() {
      var p = this.state.p, ss = stepStatus(p), d = Q.DESIGNS.find((x) => x.id === p.design);
      var done = ss.list.filter((x) => x.r.ok).length;
      return html`<div class="pad">
        <div class="card info-card">
          <div class="kv"><span>Design</span><b>${d.name}</b></div>
          <div class="kv"><span>Method</span><b>${Q.METHODS[p.method].name}</b></div>
          <div class="kv"><span>Data language</span><b>${LANGS[p.lang]}</b></div>
          ${p.rq ? html`<div class="kv"><span>Research question</span><b>${p.rq}</b></div>` : null}
          <button class="link-sm" onClick=${() => this.setState({ sheet: { kind: 'setup', d: { title: p.title, rq: p.rq, lang: p.lang, sampling: p.sampling, design: p.design } } })}>Edit setup</button>
        </div>
        <div class="progress"><div style=${'width:' + Math.round(100 * done / ss.list.length) + '%'}></div></div>
        <div class="muted small" style="margin:-4px 0 10px">${done} of ${ss.list.length} steps complete · ${Q.METHODS[p.method].cite}</div>
        ${ss.list.map((x) => {
          var cur = x.i === ss.firstOpen, state = x.r.ok ? 'done' : cur ? 'cur' : 'todo';
          return html`<div class=${'step ' + state}>
            <div class="step-n">${x.r.ok ? I.check : x.i + 1}</div>
            <div class="grow"><b>${x.s.n}</b><div class="muted small">${x.s.fil}</div>
              ${cur || this.state.open['st' + x.i] ? html`<p class="small">${x.s.how}</p>${!x.r.ok ? html`<div class="todo-msg">${x.r.msg}</div>` : null}<button class="secondary sm" onClick=${() => this.setState({ tab: x.s.tab })}>Go to ${this.t(x.s.tab)}</button>` : html`<button class="link-sm" onClick=${() => this.setState({ open: Object.assign({}, this.state.open, { ['st' + x.i]: true }) })}>How?</button>`}
            </div></div>`;
        })}
        ${ss.firstOpen < 0 ? html`<div class="okbox">${I.check} All steps complete. Export your chapter from Write-up.</div>` : null}
      </div>`;
    }

    /* ---------- data tab ---------- */
    Data() {
      var p = this.state.p, st = stats(p), memoLabel = p.method === 'colaizzi' ? 'Reading and bracketing notes' : 'Familiarization notes';
      var cnt = {}; p.excerpts.forEach((e) => { cnt[e.docId] = (cnt[e.docId] || 0) + 1; });
      return html`<div class="pad">
        <div class="btn-row">
          <button class="primary grow" onClick=${() => this.setState({ sheet: { kind: 'addDoc', d: { name: this.nextName('interview'), type: 'interview', text: '' } } })}>${I.plus} Add transcript</button>
          <button class="secondary" onClick=${() => this.setState({ sheet: { kind: 'survey' } })}>${I.table} Survey</button>
        </div>
        <div class="muted small">Paste text, or import .txt or Word (.docx). For open-ended surveys (Google Forms), import a CSV or Excel file.</div>
        ${p.docs.length ? html`<div class="list">${p.docs.map((d) => html`<button class="card doc-row" onClick=${() => this.setState({ sheet: { kind: 'doc', id: d.id } })}>
            <span class=${'pill ' + (d.read ? 'ok' : 'warn')}>${d.read ? 'Read' : 'Unread'}</span>
            <span class="grow"><b>${d.name}</b><span class="muted small">${(DOC_TYPES.find((t) => t.id === d.type) || {}).n} · ${d.segs.filter((x) => x.role !== 'q').length} ${d.type === 'survey' ? 'responses' : 'passages'} · ${cnt[d.id] || 0} coded${Object.keys(d.attrs || {}).length ? ' · ' + Object.keys(d.attrs).map((k) => d.attrs[k]).filter(Boolean).slice(0, 3).join(', ') : ''}</span></span>${I.chev}</button>`)}</div>`
          : html`<div class="empty">${I.doc}<b>No data yet</b><span>Add your first interview transcript. Label each turn (Q1:, Interviewer:, Tanong:, P1:) and QualiAktib will split it by question.</span><button class="link-sm" onClick=${() => this.loadSample()}>Or load a sample Taglish interview to try the app</button></div>`}
        <label class="lbl" style="margin-top:14px">${memoLabel}
          <textarea class="inp" rows="5" value=${p.memos.familiar} onInput=${(e) => this.mut((x) => { x.memos.familiar = e.target.value; })} placeholder="First impressions, striking ideas, possible patterns… (Mga unang napansin)"></textarea></label>
        <div class="muted small">${st.docs ? (st.unread ? st.unread + ' of ' + st.docs + ' documents still unread. Open each one and tap “Mark as read” after reading.' : 'All documents read.') : ''}</div>
      </div>`;
    }
    nextName(type) {
      var p = this.state.p, pre = (DOC_TYPES.find((t) => t.id === type) || DOC_TYPES[0]).pre, n = 1;
      while (p.docs.some((d) => d.name === pre + n)) n++;
      return pre + n;
    }
    addDoc(d, replaceId) {
      if (!String(d.text || '').trim()) return this.toast('Paste or import the text first.');
      var sp = Q.splitTranscript(d.text);
      if (!sp.segs.length) return this.toast('No text found.');
      if (replaceId) {
        var od = this.state.p.docs.find((x) => x.id === replaceId);
        if (od) { this.mut(() => { od.raw = d.text; od.segs = sp.segs; od.name = d.name.trim() || od.name; od.type = d.type; od.read = false; }, 'Edited the text of ' + od.name + ' (marked unread for re-reading)'); this.setState({ sheet: { kind: 'doc', id: od.id } }); return this.toast('Text updated.'); }
      }
      var doc = { id: Q.uid(), name: d.name.trim() || this.nextName(d.type), type: d.type, attrs: {}, raw: d.text, segs: sp.segs, read: false, memo: '', added: Q.now() };
      this.mut((p) => { p.docs.push(doc); }, 'Added document ' + doc.name + ' (' + sp.segs.length + ' passages' + (sp.structured ? ', split by question' : '') + ')');
      var qn = sp.segs.filter((x) => x.role === 'q').length;
      this.setState({ sheet: { kind: 'doc', id: doc.id } });
      this.toast(sp.structured ? 'Split into ' + qn + ' questions and ' + (sp.segs.length - qn) + ' answers.' : 'Added as ' + sp.segs.length + ' paragraphs (no question labels found).');
    }
    readFile(e, cb) {
      var f = e.target.files[0]; e.target.value = ''; if (!f) return;
      var name = f.name.toLowerCase();
      var pr = /\.docx$/.test(name) ? f.arrayBuffer().then(Q.docxText) : /\.(txt|text|md)$/.test(name) || f.type.indexOf('text') === 0 ? f.text() : Promise.reject(new Error('Please choose a .txt or .docx file. For old .doc files, save as .docx first.'));
      pr.then((txt) => cb(txt, f.name.replace(/\.[^.]+$/, ''))).catch((err) => this.toast(err.message || 'Could not read the file.'));
    }
    loadSample() {
      var text = 'Interviewer: Magandang hapon po. Maaari po ba kayong magpakilala nang kaunti?\nP1: Ako po si Ana, 21, fourth year BSEd. Working student po ako, nagtatrabaho sa isang fast food chain tuwing gabi.\n\nQ1: Ano po ang karanasan ninyo bilang working student?\nP1: Sobrang hirap po talaga. Pagkatapos ng klase, diretso na ako sa trabaho hanggang 11 pm. Minsan hindi na ako nakakakain ng maayos. Pero kailangan kasi, ako lang ang inaasahan ng nanay ko para sa tuition ng kapatid ko.\n\nQ2: Paano po ninyo hinahati ang oras ninyo sa pag-aaral at trabaho?\nP1: Honestly, wala po talagang perfect na schedule. Sa jeep ako nagre-review, sa break time nagbabasa ng modules. My classmates help me too — they send me notes kapag absent ako. Malaking tulong po yung group chat namin.\n\nQ3: Ano po ang nagbibigay sa inyo ng lakas para magpatuloy?\nP1: Yung pamilya ko po. Every time na gusto ko nang sumuko, iniisip ko si Mama at yung kapatid ko. Gusto ko po silang maiahon. Saka po, nagdadasal din ako — faith keeps me going.\n\nQ4: May iba pa po ba kayong gustong ibahagi?\nP1: Sana po mas maintindihan ng ibang teachers na hindi kami tamad. Pagod lang po talaga kami. Konting consideration lang po sa deadlines, malaking bagay na.';
      var text2 = 'Interviewer: Salamat po sa oras ninyo.\nQ1: Ano po ang karanasan ninyo bilang working student?\nP2: Mahirap pero masaya rin po. I work as a VA online, night shift kasi US clients. Puyat po lagi, minsan nakakatulog ako sa klase.\n\nQ2: Paano po ninyo hinahati ang oras ninyo sa pag-aaral at trabaho?\nP2: Gumagawa po ako ng to-do list every Sunday. Pero madalas hindi nasusunod. Buti na lang po mabait yung adviser namin, pinapayagan niya akong mag-submit late basta may update.\n\nQ3: Ano po ang nagbibigay sa inyo ng lakas para magpatuloy?\nP2: Para sa pamilya po. Gusto ko pong makapagtapos para hindi na mahirapan sila Papa. Saka yung friends ko po, they always check on me.\n\nQ4: May iba pa po ba kayong gustong ibahagi?\nP2: Sana po may scholarship o flexible schedule para sa mga working students.';
      this.mut((p) => {
        [['P1', text, { Age: '21', Sex: 'Female', Work: 'Fast food crew' }], ['P2', text2, { Age: '22', Sex: 'Male', Work: 'Virtual assistant' }]].forEach((x) => {
          var sp = Q.splitTranscript(x[1]);
          p.docs.push({ id: Q.uid(), name: x[0], type: 'interview', attrs: x[2], raw: x[1], segs: sp.segs, read: false, memo: '', added: Q.now(), sample: true });
        });
      }, 'Loaded sample interviews P1 and P2');
      this.toast('Sample interviews added. Delete them anytime.');
    }

    /* ---------- code tab ---------- */
    Code() {
      var s = this.state, p = s.p;
      var lock = this.Locked(['read'], 'Coding');
      if (lock) return lock;
      if (!p.docs.length) return html`<div class="pad"><div class="empty">Add data first.</div></div>`;
      var sub = html`<div class="seg2 pad-x"><button class=${s.codeSub === 'text' ? 'on' : ''} onClick=${() => this.setState({ codeSub: 'text' })}>Transcripts</button><button class=${s.codeSub === 'book' ? 'on' : ''} onClick=${() => this.setState({ codeSub: 'book' })}>Codebook (${p.codes.length})</button></div>`;
      if (s.codeSub === 'book') return html`<div>${sub}${this.Codebook()}</div>`;
      var questions = this.questionList();
      var view = questions.length ? s.codeView : 'doc';
      var doc = p.docs.find((d) => d.id === s.docId) || p.docs[0];
      var qn = s.qn != null ? s.qn : questions[0] && questions[0].qn;
      var items = view === 'doc' ? doc.segs.map((g) => ({ doc: doc, g: g }))
        : [].concat.apply([], p.docs.map((d) => d.segs.filter((g) => g.role === 'a' && g.qn === qn).map((g) => ({ doc: d, g: g }))));
      return html`<div>${sub}
        ${questions.length ? html`<div class="seg2 pad-x" style="margin-top:8px"><button class=${view === 'doc' ? 'on' : ''} onClick=${() => this.setState({ codeView: 'doc' })}>By participant</button><button class=${view === 'q' ? 'on' : ''} onClick=${() => this.setState({ codeView: 'q' })}>By question</button></div>` : null}
        <div class="chips-scroll">${view === 'doc' ? p.docs.map((d) => html`<button class=${'chip' + (d.id === doc.id ? ' on' : '')} onClick=${() => this.setState({ docId: d.id })}>${d.name}</button>`)
          : questions.map((q) => html`<button class=${'chip' + (q.qn === qn ? ' on' : '')} onClick=${() => this.setState({ qn: q.qn })}>Q${q.qn}</button>`)}</div>
        <div class="pad" style="padding-top:4px">
          ${view === 'q' ? html`<div class="qhead">Q${qn}. ${(questions.find((q) => q.qn === qn) || {}).text}</div>` : html`<div class="muted small" style="margin-bottom:6px">Tap a passage to code it. Long-press inside the coding box to pick just part of the text.</div>`}
          ${items.map((it) => this.Passage(it.doc, it.g, view === 'q'))}
          ${!items.length ? html`<div class="empty">No answers for this question.</div>` : null}
        </div></div>`;
    }
    questionList() {
      var p = this.state.p, m = {};
      p.docs.forEach((d) => d.segs.forEach((g) => { if (g.qn > 0) { var t = g.role === 'q' && !g.probe ? g.text : g.role === 'a' ? g.q : ''; if (!m[g.qn]) m[g.qn] = t || ''; } }));
      return Object.keys(m).map(Number).sort((a, b) => a - b).map((k) => ({ qn: k, text: m[k] }));
    }
    Passage(doc, g, showDoc) {
      var p = this.state.p;
      if (g.role === 'q') return html`<div class="qline"><b>${g.label || 'Q' + g.qn}:</b> ${g.text}</div>`;
      var ex = p.excerpts.filter((e) => e.segId === g.id);
      return html`<button class=${'passage' + (ex.length ? ' coded' : '')} onClick=${() => { this.sel = { s: 0, e: 0 }; this.setState({ sheet: { kind: 'codeSeg', docId: doc.id, segId: g.id, pick: [] } }); }}>
        ${showDoc || g.label ? html`<span class="spk">${showDoc ? doc.name : g.label}${showDoc && g.label && g.label !== doc.name ? ' (' + g.label + ')' : ''}</span>` : null}
        <span class="ptext">${this.Highlight(g.text, ex)}</span>
        ${ex.length ? html`<span class="code-chips">${this.uniqCodes(ex).map((c) => html`<span class="cchip" style=${'background:' + c.color}>${c.name}</span>`)}</span>` : null}
      </button>`;
    }
    uniqCodes(ex) { var p = this.state.p, seen = {}, out = []; ex.forEach((e) => e.codeIds.forEach((id) => { if (!seen[id]) { seen[id] = 1; var c = p.codes.find((x) => x.id === id); if (c) out.push(c); } })); return out; }
    Highlight(text, ex, marks) {
      var p = this.state.p, cuts = { 0: 1 }; cuts[text.length] = 1;
      var ranges = (ex || []).map((e) => { var c = p.codes.find((x) => x.id === e.codeIds[0]); return { s: e.start, e: e.end, col: c ? c.color : '#FDE68A' }; });
      (marks || []).forEach((m) => ranges.push({ s: m[0], e: m[1], col: '#FDE047', mark: true }));
      ranges.forEach((r) => { cuts[r.s] = 1; cuts[r.e] = 1; });
      var pts = Object.keys(cuts).map(Number).filter((n) => n >= 0 && n <= text.length).sort((a, b) => a - b), out = [];
      for (var i = 0; i < pts.length - 1; i++) {
        var a = pts[i], b = pts[i + 1], piece = text.slice(a, b), r = ranges.filter((x) => x.s <= a && x.e >= b);
        out.push(r.length ? html`<mark style=${'background:' + r[r.length - 1].col + (r.length > 1 ? ';box-shadow:inset 0 -3px 0 #7A1420' : '')}>${piece}</mark>` : piece);
      }
      return out;
    }

    /* ---------- codebook ---------- */
    Codebook() {
      var p = this.state.p, st = stats(p);
      return html`<div class="pad">
        <div class="btn-row"><button class="primary grow" onClick=${() => this.setState({ sheet: { kind: 'code', id: null, d: { name: '', def: '', inc: '', exc: '' } } })}>${I.plus} New code</button>
        <button class="secondary" onClick=${() => this.exportCodebook()}>${I.down2} CSV</button></div>
        ${p.codes.length ? p.codes.slice().sort((a, b) => a.name.localeCompare(b.name)).map((c) => {
          var n = p.excerpts.filter((e) => e.codeIds.indexOf(c.id) >= 0).length, np = Object.keys(st.partByCode[c.id] || {}).length;
          return html`<button class="card code-row" onClick=${() => this.setState({ sheet: { kind: 'code', id: c.id, d: Object.assign({}, c) } })}>
            <span class="swatch" style=${'background:' + c.color}></span><span class="grow"><b>${c.name}</b><span class="muted small">${n} excerpts · ${np} participants${c.def ? '' : ' · needs a definition'}</span>${c.def ? html`<span class="small">${c.def}</span>` : null}</span>${I.chev}</button>`;
        }) : html`<div class="empty">No codes yet. Create codes as you read, or while coding a passage.</div>`}
      </div>`;
    }
    makeCode(name, p) {
      name = String(name || '').trim(); if (!name) return null;
      var ex = p.codes.find((c) => c.name.toLowerCase() === name.toLowerCase());
      if (ex) return ex;
      var c = { id: Q.uid(), name: name, color: Q.CODE_COLORS[p.codes.length % Q.CODE_COLORS.length], def: '', inc: '', exc: '', created: Q.now() };
      p.codes.push(c); p.audit.push({ t: Q.now(), a: 'Created code “' + name + '”' });
      return c;
    }
    exportCodebook() {
      var p = this.state.p, st = stats(p);
      var rows = [['Code', 'Definition', 'Include when', 'Exclude when', 'Example quote', 'Excerpts', 'Participants', 'Theme']];
      p.codes.forEach((c) => {
        var ex = p.excerpts.filter((e) => e.codeIds.indexOf(c.id) >= 0), th = p.themes.filter((t) => t.codeIds.indexOf(c.id) >= 0).map((t) => t.name).join('; ');
        rows.push([c.name, c.def, c.inc, c.exc, ex[0] ? '“' + ex[0].text + '” (' + this.docName(ex[0].docId) + ')' : '', ex.length, Object.keys(st.partByCode[c.id] || {}).length, th]);
      });
      Q.download(Q.safeName(p.title) + ' - codebook.csv', Q.toCSV(rows), 'text/csv');
      this.mut(() => {}, 'Exported codebook (CSV)');
    }
    docName(id) { var d = this.state.p.docs.find((x) => x.id === id); return d ? d.name : '?'; }

    /* ---------- themes tab ---------- */
    Themes() {
      var p = this.state.p, ids = p.method === 'colaizzi' ? ['read', 'code', 'meaning'] : ['read', 'code'];
      var lock = this.Locked(ids, 'Themes');
      if (lock) return lock;
      var st = stats(p), main = p.themes.filter((t) => !t.parentId), assigned = {};
      p.themes.forEach((t) => t.codeIds.forEach((c) => { assigned[c] = 1; }));
      var un = p.codes.filter((c) => !assigned[c.id]);
      var subName = p.method === 'colaizzi' ? 'theme cluster' : 'subtheme', mainName = p.method === 'colaizzi' ? 'emergent theme' : 'theme';
      var N = p.docs.length;
      return html`<div class="pad">
        <div class="btn-row"><button class="primary grow" onClick=${() => this.setState({ sheet: { kind: 'theme', id: null, d: { name: '', def: '', parentId: null, codeIds: [] } } })}>${I.plus} New ${mainName}</button>
        <button class="secondary" disabled=${!main.length} onClick=${() => this.setState({ sheet: { kind: 'map' } })}>${I.map} Map</button></div>
        ${main.map((t, i) => {
          var subs = p.themes.filter((s) => s.parentId === t.id), np = themeParticipants(p, st, t).length;
          return html`<div class="theme-card">
            <button class="theme-h" onClick=${() => this.setState({ sheet: { kind: 'theme', id: t.id, d: Object.assign({}, t, { codeIds: t.codeIds.slice() }) } })}>
              <span class="tnum">${i + 1}</span><span class="grow"><b>${t.name}</b><span class="small">${t.def || html`<i class="warn-t">Needs a definition</i>`}</span>
              <span class=${'small ' + (np < 2 && N > 1 ? 'warn-t' : 'muted')}>${np} of ${N} participants${np < 2 && N > 1 ? ' — thin support; review this theme' : ''}</span></span>${I.chev}</button>
            ${t.codeIds.length ? html`<div class="code-chips pad-x">${t.codeIds.map((id) => { var c = p.codes.find((x) => x.id === id); return c ? html`<span class="cchip" style=${'background:' + c.color}>${c.name}</span>` : null; })}</div>` : null}
            ${subs.map((sb) => html`<button class="sub-row" onClick=${() => this.setState({ sheet: { kind: 'theme', id: sb.id, d: Object.assign({}, sb, { codeIds: sb.codeIds.slice() }) } })}>
              <span class="grow"><b>${sb.name}</b>${sb.def ? null : html`<span class="small warn-t"> · needs a definition</span>`}<span class="code-chips">${sb.codeIds.map((id) => { var c = p.codes.find((x) => x.id === id); return c ? html`<span class="cchip" style=${'background:' + c.color}>${c.name}</span>` : null; })}</span></span>${I.chev}</button>`)}
            <button class="link-sm" style="margin:6px 12px 10px" onClick=${() => this.setState({ sheet: { kind: 'theme', id: null, d: { name: '', def: '', parentId: t.id, codeIds: [] } } })}>+ Add ${subName}</button>
          </div>`;
        })}
        ${!main.length ? html`<div class="empty">${I.layers}<b>Group your codes into ${mainName}s</b><span>A theme is a pattern of shared meaning that answers part of your research question — not just a topic.</span></div>` : null}
        ${un.length ? html`<div class="lbl" style="margin-top:12px">Codes not yet in a theme (${un.length})</div><div class="code-chips">${un.map((c) => html`<span class="cchip" style=${'background:' + c.color}>${c.name}</span>`)}</div><div class="muted small">Not every code must fit a theme, but check that you are not leaving out important ideas.</div>` : null}
        ${p.method === 'bc' && main.length ? html`<div class="card" style="margin-top:14px;padding:12px">
          <b>Review your themes (Phase 4)</b>
          <label class="check"><input type="checkbox" checked=${!!p.checks.revExcerpts} onChange=${(e) => this.mut((x) => { x.checks.revExcerpts = e.target.checked; }, (e.target.checked ? 'Checked' : 'Unchecked') + ': themes reviewed against coded excerpts')} /> I re-read the excerpts under each theme, and they fit it.</label>
          <label class="check"><input type="checkbox" checked=${!!p.checks.revWhole} onChange=${(e) => this.mut((x) => { x.checks.revWhole = e.target.checked; }, (e.target.checked ? 'Checked' : 'Unchecked') + ': themes reviewed against the whole data set')} /> I re-read the whole data set, and the themes tell its story.</label>
        </div>` : null}
      </div>`;
    }
    mapSVG() {
      var p = this.state.p, main = p.themes.filter((t) => !t.parentId), rows = [], y = 0, RH = 30, cname = (id) => (p.codes.find((c) => c.id === id) || {}).name;
      var cut = (s, n) => (s = String(s || ''), s.length > n ? s.slice(0, n - 1) + '…' : s);
      main.forEach((t) => {
        var start = y, subs = p.themes.filter((s) => s.parentId === t.id), subNodes = [];
        t.codeIds.forEach((c) => { rows.push({ x: 3, y: y++, t: cname(c), k: 'c' }); });
        subs.forEach((s) => { var s0 = y; if (!s.codeIds.length) y++; s.codeIds.forEach((c) => { rows.push({ x: 3, y: y++, t: cname(c), k: 'c' }); }); subNodes.push({ x: 2, y: (s0 + y - 1) / 2, t: s.name, k: 's', from: s0, to: y - 1 }); });
        if (y === start) y++;
        var tn = { x: 1, y: (start + y - 1) / 2, t: t.name, k: 't' };
        rows.push(tn);
        subNodes.forEach((n) => { rows.push(n); rows.push({ link: [tn, n] }); rows.filter((r) => r.k === 'c' && r.y >= n.from && r.y <= n.to).forEach((c) => rows.push({ link: [n, c] })); });
        rows.filter((r) => r.k === 'c' && r.y >= start && r.y < y && !subNodes.some((n) => r.y >= n.from && r.y <= n.to)).forEach((c) => rows.push({ link: [tn, c] }));
        y += 0.6;
      });
      var H = Math.max(140, Math.ceil(y * RH) + 40), W = 1000, X = [0, 250, 500, 750], BW = [0, 230, 230, 210];
      var root = { x: 0, y: (y - 0.6) / 2, k: 'r', t: p.rq || p.title };
      var cy = (n) => 30 + n.y * RH;
      var nodes = rows.filter((r) => !r.link), links = rows.filter((r) => r.link);
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" font-family="Inter, Arial, sans-serif">';
      svg += '<rect width="100%" height="100%" fill="#FFFFFF"/>';
      var link = (a, b) => { var x1 = (a.k === 'r' ? 200 : X[a.x] + BW[a.x]) + 20, x2 = X[b.x] + 20, y1 = cy(a), y2 = cy(b), mx = (x1 + x2) / 2; return '<path d="M' + x1 + ' ' + y1 + ' C' + mx + ' ' + y1 + ' ' + mx + ' ' + y2 + ' ' + x2 + ' ' + y2 + '" fill="none" stroke="#D4A5A9" stroke-width="1.6"/>'; };
      nodes.filter((n) => n.k === 't').forEach((n) => { svg += link({ k: 'r', y: root.y }, n); });
      links.forEach((l) => { svg += link(l.link[0], l.link[1]); });
      var box = (n) => {
        var x = X[n.x] + 20, w = BW[n.x], fill = n.k === 't' ? '#B3202E' : n.k === 's' ? '#F2B705' : '#FFF1F1', col = n.k === 't' ? '#FFFFFF' : '#2B1A1C', stroke = n.k === 'c' ? '#E8C4C7' : fill;
        return '<rect x="' + x + '" y="' + (cy(n) - 12) + '" width="' + w + '" height="24" rx="12" fill="' + fill + '" stroke="' + stroke + '"/><text x="' + (x + 12) + '" y="' + (cy(n) + 4.5) + '" font-size="12.5" font-weight="' + (n.k === 'c' ? 500 : 700) + '" fill="' + col + '">' + Q.esc(cut(n.t, n.k === 'c' ? 28 : 31)) + '</text>';
      };
      svg += '<rect x="20" y="' + (cy(root) - 26) + '" width="200" height="52" rx="10" fill="#7A1420"/>';
      var words = String(root.t || '').split(/\s+/), l1 = '', l2 = '';
      words.forEach((wd) => { if (!l2 && (l1 + ' ' + wd).trim().length <= 30) l1 = (l1 + ' ' + wd).trim(); else l2 = (l2 + ' ' + wd).trim(); });
      l2 = cut(l2, 30);
      svg += '<text x="32" y="' + (cy(root) - (l2 ? 3 : -4)) + '" font-size="12" font-weight="700" fill="#FFFFFF">' + Q.esc(l1) + '</text>' + (l2 ? '<text x="32" y="' + (cy(root) + 13) + '" font-size="12" font-weight="700" fill="#FFFFFF">' + Q.esc(l2) + '</text>' : '');
      nodes.forEach((n) => { svg += box(n); });
      svg += '</svg>';
      return { svg: svg, w: W, h: H };
    }

    /* ---------- write-up tab ---------- */
    Write() {
      var p = this.state.p, ids = p.method === 'bc' ? ['read', 'code', 'search', 'review', 'define'] : ['read', 'code', 'search'];
      if (p.method === 'colaizzi') ids = ['read', 'code', 'meaning', 'search'];
      var lock = this.Locked(ids, 'Write-up');
      if (lock) return lock;
      var st = stats(p), main = p.themes.filter((t) => !t.parentId), N = p.docs.length, w = p.writeup;
      var setW = (k) => (e) => this.mut((x) => { x.writeup[k] = e.target.value; });
      var fil = p.lang !== 'en' || p.design === 'sp';
      var issues = this.qualityChecks();
      var methodsBody = html`
        <div class="lbl">Trustworthiness strategies you used</div>
        <div class="checks">${Q.TRUST.map((t) => html`<label class="check"><input type="checkbox" checked=${!!p.trust[t.id]} onChange=${(e) => this.mut((x) => { x.trust[t.id] = e.target.checked; })} /> ${t.n} <span class="muted small">(${t.c})</span></label>`)}</div>
        ${fil ? html`<label class="lbl">Iskala ng mananaliksik — level of interaction reached<select class="inp" value=${p.iskala} onChange=${(e) => this.mut((x) => { x.iskala = e.target.value; })}><option value="">— choose —</option>${Q.ISKALA.map((k) => html`<option value=${k.id}>${k.g}: ${k.n} (${k.d})</option>`)}</select></label>` : null}
        <button class="secondary sm" onClick=${() => { if (w.methods.trim() && !confirm('Replace your methods text with a new draft?')) return; this.mut((x) => { x.writeup.methods = this.methodsDraft(); }, 'Generated methods draft'); }}>${I.spark} ${w.methods.trim() ? 'Regenerate draft' : 'Generate draft from your setup'}</button>
        <textarea class="inp" rows="10" value=${w.methods} onInput=${setW('methods')} placeholder="Tap “Generate draft”, then edit."></textarea>`;
      return html`<div class="pad">
        <div class="note">${I.info} QualiAktib assembles your methods, tables and quotes. The interpretation is yours to write — use the prompts under each theme.</div>
        ${this.Acc('wm', 'Methodology: data analysis', 'Auto-drafted from your setup', methodsBody)}
        ${this.Acc('wp', 'Participant profile', N + ' participants', this.ParticipantTable())}
        <div class="lbl" style="margin-top:12px">Findings — one section per ${p.method === 'colaizzi' ? 'emergent theme' : 'theme'}</div>
        ${main.map((t, i) => this.Acc('wt' + t.id, 'Theme ' + (i + 1) + ': ' + t.name, themeParticipants(p, st, t).length + ' of ' + N + ' participants' + (String(t.writeup || '').trim().length < 40 ? ' · not written yet' : ''), this.ThemeWrite(t, i, st)))}
        ${p.method === 'colaizzi' ? html`
          ${this.Acc('wx', 'Exhaustive description (Step 5)', null, html`<p class="small muted">Integrate all themes into one full description of the phenomenon as the participants lived it.</p><textarea class="inp" rows="9" value=${w.exhaustive} onInput=${setW('exhaustive')}></textarea>`)}
          ${this.Acc('wf', 'Fundamental structure (Step 6)', null, html`<p class="small muted">Reduce the exhaustive description to a short, dense statement of the essence of the experience (usually one paragraph).</p><textarea class="inp" rows="5" value=${w.fundamental} onInput=${setW('fundamental')}></textarea>`)}
          ${this.Acc('wv', 'Member checking (Step 7)', null, html`<p class="small muted">Who reviewed the fundamental structure, how, what they said, and what you changed.</p><textarea class="inp" rows="5" value=${w.member} onInput=${setW('member')}></textarea>`)}` : null}
        ${this.Acc('wd', 'Discussion', null, html`<ul class="prompts"><li>For each theme: does it agree with, contradict or extend earlier studies? Why?</li><li>What is new about your findings in the Filipino / local context?</li><li>Implications for practice, policy and future research.</li></ul><textarea class="inp" rows="9" value=${w.disc} onInput=${setW('disc')}></textarea>`)}
        ${this.Acc('wc', 'Conclusion', null, html`<p class="small muted">Answer your research question directly in a few sentences.</p>${p.rq ? html`<div class="qhead">${p.rq}</div>` : null}<textarea class="inp" rows="5" value=${w.concl} onInput=${setW('concl')}></textarea>`)}
        ${this.Acc('wr', 'Reflexivity', p.design === 'sp' ? 'Kapwa, pakikiramdam and your position' : 'Your position as researcher', html`<ul class="prompts"><li>Who are you in relation to the participants (insider or outsider, age, role, language)?</li><li>How might your background have shaped what participants shared and how you interpreted it?</li>${fil ? html`<li>How did you build pakikipagpalagayang-loob? Where did pakikiramdam guide you to probe or to stop?</li>` : null}</ul><textarea class="inp" rows="6" value=${w.reflex} onInput=${setW('reflex')}></textarea>`)}
        <div class="card" style="padding:12px;margin-top:12px"><b>Quality check before export</b>
          ${issues.length ? html`<ul class="issues">${issues.map((x) => html`<li>${I.alert} ${x}</li>`)}</ul>` : html`<div class="okbox" style="margin:8px 0 0">${I.check} No problems found.</div>`}</div>
        <div class="lbl" style="margin-top:12px">Export</div>
        <div class="btn-col">
          <button class="primary wide" onClick=${() => this.exportDocx()}>${I.word} Word file (.docx) — full chapter</button>
          <button class="secondary wide" onClick=${() => this.copyAll()}>${I.copy} Copy all text</button>
          <button class="secondary wide" onClick=${() => this.saveMap()}>${I.map} Theme map image (.png)</button>
        </div>
      </div>`;
    }
    ParticipantTable() {
      var rows = this.participantRows();
      return html`<p class="small muted">From the details you entered for each document in Data. Add age, sex, role and other details there.</p><div class="tbl-wrap"><table class="tbl">${rows.map((r, i) => html`<tr>${r.map((c) => i ? html`<td>${c}</td>` : html`<th>${c}</th>`)}</tr>`)}</table></div>`;
    }
    participantRows() {
      var p = this.state.p, keys = [];
      p.docs.forEach((d) => Object.keys(d.attrs || {}).forEach((k) => { if (keys.indexOf(k) < 0) keys.push(k); }));
      return [['Code', 'Data type'].concat(keys)].concat(p.docs.map((d) => [d.name, (DOC_TYPES.find((t) => t.id === d.type) || {}).n].concat(keys.map((k) => (d.attrs || {})[k] || '—'))));
    }
    themeQuotes(t) {
      var p = this.state.p, ids = t.codeIds.slice();
      if (!t.parentId) p.themes.forEach((s) => { if (s.parentId === t.id) ids = ids.concat(s.codeIds); });
      return p.excerpts.filter((e) => e.codeIds.some((c) => ids.indexOf(c) >= 0));
    }
    quoteText(e) {
      var s = '“' + e.text.trim() + '” (' + this.docName(e.docId) + ')';
      if (String(e.trans || '').trim()) s += '\n[' + e.trans.trim() + ']';
      return s;
    }
    opening(t, i, st) {
      var p = this.state.p, subs = p.themes.filter((s) => s.parentId === t.id), np = themeParticipants(p, st, t).length;
      var s = 'Theme ' + (i + 1) + ', “' + t.name + ',” was drawn from the accounts of ' + np + ' of the ' + p.docs.length + ' participants';
      s += subs.length ? (' and comprised ' + subs.length + ' ' + (p.method === 'colaizzi' ? 'theme cluster' : 'subtheme') + (subs.length > 1 ? 's' : '') + ': ' + Q.listJoin(subs.map((x) => '“' + x.name + '”')) + '.').replace(/”\.$/, '.”') : '.';
      if (t.def) s += ' ' + t.def.trim().replace(/([^.!?])$/, '$1.');
      return s;
    }
    ThemeWrite(t, i, st) {
      var p = this.state.p, quotes = this.themeQuotes(t), tid = 'w-' + t.id, subs = p.themes.filter((s) => s.parentId === t.id);
      var insert = (txt, id) => {
        var ta = document.getElementById(id || tid), th = p.themes.find((x) => 'w-' + x.id === (id || tid));
        if (!th) return;
        var v = th.writeup || '', a = ta ? ta.selectionStart : v.length, b = ta ? ta.selectionEnd : v.length;
        var pre = v.slice(0, a), add = (pre && !/\n\n$/.test(pre) ? (/\n$/.test(pre) ? '\n' : '\n\n') : '') + txt + '\n\n';
        this.mut(() => { th.writeup = pre + add + v.slice(b); });
        setTimeout(() => { var t2 = document.getElementById(id || tid); if (t2) { t2.focus(); t2.selectionStart = t2.selectionEnd = (pre + add).length; } }, 30);
        this.toast('Inserted.');
      };
      var lastFocus = () => this.lastWriteId && document.getElementById(this.lastWriteId) ? this.lastWriteId : tid;
      return html`
        <div class="opening">${this.opening(t, i, st)}<button class="link-sm" onClick=${() => insert(this.opening(t, i, st), tid)}>Insert as opening</button></div>
        <ul class="prompts"><li>What does this theme mean? (Ano ang ibig sabihin nito?)</li><li>What do participants share here, and where do they differ?</li><li>How does it answer your research question?</li></ul>
        <textarea id=${tid} class="inp" rows="9" value=${t.writeup || ''} onFocus=${() => { this.lastWriteId = tid; }} onInput=${(e) => this.mut(() => { t.writeup = e.target.value; })} placeholder="Write your interpretation. Introduce each quote, then explain it."></textarea>
        ${subs.map((sb) => html`<div class="lbl" style="margin-top:8px">${p.method === 'colaizzi' ? 'Theme cluster' : 'Subtheme'}: ${sb.name}</div>
          <textarea id=${'w-' + sb.id} class="inp" rows="6" value=${sb.writeup || ''} onFocus=${() => { this.lastWriteId = 'w-' + sb.id; }} onInput=${(e) => this.mut(() => { sb.writeup = e.target.value; })} placeholder=${sb.def || 'Describe this subtheme with its quotes.'}></textarea>`)}
        <div class="lbl" style="margin-top:10px">Quotes for this theme (${quotes.length}) — tap to insert where your cursor is</div>
        <div class="quotes">${quotes.slice(0, 60).map((e) => html`<button class="quote" onClick=${() => insert(this.quoteText(e), lastFocus())}><span>“${e.text.length > 220 ? e.text.slice(0, 220) + '…' : e.text}”</span><b>${this.docName(e.docId)}</b>${p.lang !== 'en' && !String(e.trans || '').trim() ? html`<i class="warn-t small">No English translation yet</i>` : null}</button>`)}</div>
        ${!quotes.length ? html`<div class="muted small">No coded excerpts under this theme yet.</div>` : null}`;
    }
    qualityChecks() {
      var p = this.state.p, st = stats(p), out = [], main = p.themes.filter((t) => !t.parentId);
      main.forEach((t) => {
        var np = themeParticipants(p, st, t).length, w = String(t.writeup || '');
        if (p.docs.length > 1 && np < 2) out.push('“' + t.name + '” is supported by only ' + np + ' participant.');
        var quoted = (w.match(/“[^”]*”/g) || []).join('').length;
        if (w.length > 80 && quoted / w.length > 0.6) out.push('“' + t.name + '” is mostly quotes — add more of your own interpretation.');
        if (w.length > 0 && w.length < 40) out.push('“' + t.name + '” write-up is very short.');
      });
      if (p.lang !== 'en') {
        var used = p.excerpts.filter((e) => main.some((t) => String(t.writeup || '').indexOf(e.text.trim().slice(0, 40)) >= 0 || p.themes.some((s) => s.parentId === t.id && String(s.writeup || '').indexOf(e.text.trim().slice(0, 40)) >= 0)));
        var noTr = used.filter((e) => !String(e.trans || '').trim()).length;
        if (noTr) out.push(noTr + ' quoted excerpt(s) have no English translation.');
      }
      var all = this.fullText();
      p.pseudo.forEach((x) => { if (x.real && new RegExp('\\b' + x.real.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(all)) out.push('The real name “' + x.real + '” still appears. Use Tools → De-identify.'); });
      if (!p.writeup.methods.trim()) out.push('Methods section is empty.');
      return out;
    }
    methodsDraft() {
      var p = this.state.p, d = Q.DESIGNS.find((x) => x.id === p.design), m = Q.METHODS[p.method], main = p.themes.filter((t) => !t.parentId), subs = p.themes.filter((t) => t.parentId);
      var types = {}; p.docs.forEach((x) => { types[x.type] = (types[x.type] || 0) + 1; });
      var col = { interview: 'semi-structured interviews', fgd: 'focus group discussions (ginabayang talakayan)', kuwentuhan: 'pakikipagkuwentuhan', survey: 'an open-ended survey', field: 'observation with field notes', document: 'review of documents and artifacts' };
      var people = p.docs.filter((x) => x.type !== 'field' && x.type !== 'document').length;
      var s = 'This study employed a ' + d.name.replace(/ \(.*\)/, '').toLowerCase() + ' research design. ';
      var NW = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], np0 = people || p.docs.length;
      s += 'The ' + (np0 < 11 ? NW[np0] : np0) + ' participant' + (np0 === 1 ? ' was' : 's were') + ' selected through ' + p.sampling + '. ';
      s += 'Data were gathered through ' + Q.listJoin(Object.keys(types).map((k) => col[k])) + '. ';
      s += p.lang === 'mix' ? 'Participants were free to answer in Filipino, English or both (Taglish), and the transcripts were analyzed in the original language; quotes presented in this chapter were translated into English by the researcher. ' : p.lang === 'fil' ? 'Data were gathered and analyzed in Filipino; quotes presented in this chapter were translated into English by the researcher. ' : '';
      s += 'Recordings were transcribed verbatim, and participants were identified only by codes to protect their identities.\n\n';
      if (p.method === 'bc') s += 'The data were analyzed using reflexive thematic analysis following the six phases of Braun and Clarke (2006, 2021): familiarization with the data, generating initial codes, generating themes, reviewing themes, defining and naming themes, and producing the report. ';
      else if (p.method === 'colaizzi') s += 'The data were analyzed using Colaizzi’s (1978) descriptive phenomenological method in seven steps: reading all participants’ descriptions, extracting significant statements, formulating meanings, organizing formulated meanings into theme clusters and emergent themes, writing an exhaustive description, identifying the fundamental structure of the phenomenon, and returning the findings to participants for validation. ';
      else s += 'The data were analyzed through qualitative coding (Saldaña, 2021): the researcher read all data, coded meaningful segments, compared codes across participants, and grouped them into categories and themes. ';
      s += 'A total of ' + p.excerpts.length + ' ' + (p.method === 'colaizzi' ? 'significant statements' : 'excerpts') + ' were coded with ' + p.codes.length + ' codes, which were organized into ' + main.length + ' ' + (p.method === 'colaizzi' ? 'emergent theme' : 'theme') + (main.length === 1 ? '' : 's') + (subs.length ? ' and ' + subs.length + ' ' + (p.method === 'colaizzi' ? 'theme cluster' : 'subtheme') + (subs.length === 1 ? '' : 's') : '') + '. The analysis was organized with QualiAktib, an offline qualitative analysis aide; all coding and interpretation were done by the researcher.\n\n';
      var tr = Q.TRUST.filter((t) => p.trust[t.id]);
      if (tr.length) s += 'Trustworthiness was established following Lincoln and Guba (1985) through ' + Q.listJoin(tr.map((t) => t.s)) + '. ';
      var isk = Q.ISKALA.find((k) => k.id === p.iskala);
      if (isk) s += 'Guided by Sikolohiyang Pilipino, the researcher reached the level of ' + isk.n.toLowerCase() + ' (' + isk.d + ') in the iskala ng mananaliksik (Santiago & Enriquez, 1976)' + (isk.g === 'Hindi ibang-tao' ? ', where the researcher is regarded as hindi ibang-tao (one of us)' : '') + '. ';
      s += 'Informed consent was obtained from all participants, and personal data were handled in accordance with the Data Privacy Act of 2012 (Republic Act No. 10173).';
      return s;
    }
    chapterBlocks(mapPng) {
      var p = this.state.p, st = stats(p), main = p.themes.filter((t) => !t.parentId), w = p.writeup, B = [];
      var paras = (txt) => String(txt || '').split(/\n{2,}/).map((x) => x.trim()).filter(Boolean).forEach((x) => { var m = x.match(/^“[\s\S]*”\s*\([^)]*\)(\n\[[\s\S]*\])?$/); B.push(m ? { quote: x } : { p: x, indent: true }); });
      B.push({ h: 1, text: p.title, center: true });
      if (p.rq) B.push({ p: 'Research question: ' + p.rq, i: true });
      if (w.methods.trim()) { B.push({ h: 2, text: 'Data Analysis' }); paras(w.methods); }
      var pr = this.participantRows();
      if (p.docs.length) { B.push({ h: 2, text: 'Profile of the Participants' }); B.push({ caption: 'Table 1. Profile of the participants (N = ' + p.docs.length + ')' }); B.push({ table: pr, head: true }); }
      B.push({ h: 2, text: 'Results' });
      var tt = [['Theme', p.method === 'colaizzi' ? 'Theme clusters' : 'Subthemes', 'Codes', 'Participants']];
      main.forEach((t) => {
        var subs = p.themes.filter((s) => s.parentId === t.id), codes = st.themeCodes(t).map((id) => (p.codes.find((c) => c.id === id) || {}).name).filter(Boolean);
        tt.push([t.name, subs.map((s) => s.name).join('\n') || '—', codes.join(', '), themeParticipants(p, st, t).length + ' of ' + p.docs.length]);
      });
      if (main.length) { B.push({ caption: 'Table 2. ' + (p.method === 'colaizzi' ? 'Emergent themes and theme clusters' : 'Themes and subthemes') }); B.push({ table: tt, head: true }); }
      if (mapPng) { B.push({ caption: 'Figure 1. Thematic map' }); B.push({ img: mapPng }); }
      main.forEach((t, i) => {
        B.push({ h: 3, text: 'Theme ' + (i + 1) + ': ' + t.name });
        if (String(t.writeup || '').trim()) paras(t.writeup); else B.push({ p: this.opening(t, i, st), indent: true });
        p.themes.filter((s) => s.parentId === t.id).forEach((sb) => { B.push({ h: 3, text: sb.name }); if (String(sb.writeup || '').trim()) paras(sb.writeup); else if (sb.def) B.push({ p: sb.def, indent: true }); });
      });
      if (p.method === 'colaizzi') {
        if (w.exhaustive.trim()) { B.push({ h: 2, text: 'Exhaustive Description' }); paras(w.exhaustive); }
        if (w.fundamental.trim()) { B.push({ h: 2, text: 'Fundamental Structure' }); paras(w.fundamental); }
        if (w.member.trim()) { B.push({ h: 2, text: 'Member Validation' }); paras(w.member); }
      }
      if (w.disc.trim()) { B.push({ h: 2, text: 'Discussion' }); paras(w.disc); }
      if (w.concl.trim()) { B.push({ h: 2, text: 'Conclusion' }); paras(w.concl); }
      if (w.reflex.trim()) { B.push({ h: 2, text: 'Reflexivity' }); paras(w.reflex); }
      B.push({ pagebreak: true });
      B.push({ h: 2, text: 'Appendix A. Codebook' });
      var cb = [['Code', 'Definition', 'Include / exclude', 'Example']];
      p.codes.forEach((c) => { var ex = p.excerpts.find((e) => e.codeIds.indexOf(c.id) >= 0); cb.push([c.name, c.def || '—', (c.inc ? 'Include: ' + c.inc : '') + (c.exc ? (c.inc ? '\n' : '') + 'Exclude: ' + c.exc : '') || '—', ex ? '“' + (ex.text.length > 160 ? ex.text.slice(0, 160) + '…' : ex.text) + '” (' + this.docName(ex.docId) + ')' : '—']); });
      B.push({ table: cb, head: true });
      if (p.method === 'colaizzi') {
        B.push({ h: 2, text: 'Appendix B. Significant Statements and Formulated Meanings' });
        var sm = [['Participant', 'Significant statement', 'Formulated meaning']];
        p.excerpts.forEach((e) => sm.push([this.docName(e.docId), e.text + (e.trans ? '\n[' + e.trans + ']' : ''), e.memo || '—']));
        B.push({ table: sm, head: true });
      }
      B.push({ h: 2, text: 'Appendix ' + (p.method === 'colaizzi' ? 'C' : 'B') + '. Audit Trail' });
      B.push({ table: [['Date and time', 'Action']].concat(p.audit.map((a) => [Q.fmtDate(a.t), a.a])), head: true });
      return B;
    }
    exportDocx() {
      var p = this.state.p, m = p.themes.some((t) => !t.parentId) ? this.mapSVG() : null;
      (m ? Q.svgToPng(m.svg, m.w, m.h, 2).then((r) => ({ png: r.bytes, w: m.w, h: m.h })).catch(() => null) : Promise.resolve(null)).then((img) => {
        var blob = Q.docx(this.chapterBlocks(img), p.title);
        Q.download(Q.safeName(p.title) + ' - QualiAktib chapter.docx', blob);
        this.mut(() => {}, 'Exported write-up (Word)');
        this.toast('Word file saved to Downloads.');
      });
    }
    fullText() {
      return this.chapterBlocks(null).map((b) => b.h ? b.text.toUpperCase() : b.p != null ? b.p : b.quote != null ? '    ' + b.quote.replace(/\n/g, '\n    ') : b.caption ? b.caption : b.table ? b.table.map((r) => r.join(' | ')).join('\n') : '').filter(Boolean).join('\n\n');
    }
    copyAll() { Q.copy(this.fullText()).then((ok) => this.toast(ok === false ? 'Could not copy.' : 'Copied. Paste it into your document.')); }
    saveMap() {
      var p = this.state.p; if (!p.themes.some((t) => !t.parentId)) return this.toast('Create themes first.');
      var m = this.mapSVG();
      Q.svgToPng(m.svg, m.w, m.h, 2).then((r) => { Q.download(Q.safeName(p.title) + ' - thematic map.png', r.blob); this.toast('Map saved to Downloads.'); }).catch((e) => this.toast(e.message));
    }

    /* ---------- tools tab ---------- */
    Tools() {
      var s = this.state, p = s.p, tool = s.tool;
      var tools = [
        ['search', I.search, 'Search', 'Find words across all data, with Filipino word forms'],
        ['freq', I.bars, 'Word frequency', 'Most used words, without stop words'],
        ['cooc', I.grid, 'Code co-occurrence', 'Which codes appear together'],
        ['matrix', I.table, 'Code counts for BioStat XIA', 'Codes per participant as a CSV'],
        ['groups', I.link, 'Word groups', 'Treat spelling variants as one word'],
        ['deid', I.mask, 'De-identify', 'Replace real names with pseudonyms'],
        ['audit', I.clock, 'Audit trail', p.audit.length + ' logged actions']
      ];
      if (!tool) return html`<div class="pad">${tools.map((t) => html`<button class="card row-card" onClick=${() => this.setState({ tool: t[0], q: '' })}><span class="ticon">${t[1]}</span><span class="grow"><b>${t[2]}</b><span class="muted small">${t[3]}</span></span>${I.chev}</button>`)}
        <button class="danger-link" onClick=${() => this.deleteProject()}>Delete this project</button></div>`;
      var title = tools.find((t) => t[0] === tool)[2];
      var body = tool === 'search' ? this.ToolSearch() : tool === 'freq' ? this.ToolFreq() : tool === 'cooc' ? this.ToolCooc() : tool === 'matrix' ? this.ToolMatrix() : tool === 'groups' ? this.ToolGroups() : tool === 'deid' ? this.ToolDeid() : this.ToolAudit();
      return html`<div class="pad"><button class="link-sm" onClick=${() => this.setState({ tool: null })}>‹ All tools</button><h2 class="h2">${title}</h2>${body}</div>`;
    }
    allSegs() { var out = []; this.state.p.docs.forEach((d) => d.segs.forEach((g) => { if (g.role !== 'q') out.push({ doc: d, g: g }); })); return out; }
    ToolSearch() {
      var s = this.state, p = s.p, q = s.q, opt = s.sopt || { fil: p.lang !== 'en', en: p.lang !== 'fil' };
      var mt = Q.makeMatcher(q, { fil: opt.fil, en: opt.en, groups: p.groups }), hits = [];
      if (mt) this.allSegs().forEach((x) => { var f = mt.find(x.g.text); if (f.length) hits.push({ x: x, f: f }); });
      var total = hits.reduce((a, b) => a + b.f.length, 0);
      return html`<input class="inp" type="search" value=${q} onInput=${(e) => this.setState({ q: e.target.value })} placeholder="e.g., pamilya, kain, deadline" />
        <div class="checks row"><label class="check"><input type="checkbox" checked=${opt.fil} onChange=${(e) => this.setState({ sopt: Object.assign({}, opt, { fil: e.target.checked }) })} /> Filipino word forms (kain → kumain, kinain)</label>
        <label class="check"><input type="checkbox" checked=${opt.en} onChange=${(e) => this.setState({ sopt: Object.assign({}, opt, { en: e.target.checked }) })} /> English endings (help → helps, helped)</label></div>
        ${mt ? html`<div class="muted small">${total} matches in ${hits.length} passages${new Set(hits.map((x) => x.x.doc.id)).size ? ' from ' + new Set(hits.map((x) => x.x.doc.id)).size + ' documents' : ''}. Root-word matching is rule-based and may miss or over-match some forms.</div>` : html`<div class="muted small">Type a word or a phrase. Words in your Word groups are searched together.</div>`}
        ${hits.slice(0, 100).map((x) => html`<button class="passage" onClick=${() => { this.sel = { s: 0, e: 0 }; this.setState({ sheet: { kind: 'codeSeg', docId: x.x.doc.id, segId: x.x.g.id, pick: [] } }); }}><span class="spk">${x.x.doc.name}${x.x.g.qn ? ' · Q' + x.x.g.qn : ''}</span><span class="ptext">${this.Highlight(x.x.g.text, [], x.f)}</span></button>`)}`;
    }
    ToolFreq() {
      var s = this.state, p = s.p, stop = Q.stopSet(p.lang), groupRoot = {}, cnt = {}, byRoot = s.froot != null ? s.froot : p.lang !== 'en';
      p.groups.forEach((g) => [g.root].concat(g.variants || []).forEach((v) => { groupRoot[String(v).toLowerCase().trim()] = String(g.root).toLowerCase().trim(); }));
      var toks = [], seen = {}, share = {}, pick = {};
      this.allSegs().forEach((x) => Q.tokens(x.g.text).forEach((tk) => { if (tk.length >= 3 && !stop[tk]) { toks.push(tk); seen[tk] = 1; } }));
      if (byRoot) {
        Object.keys(seen).forEach((tk) => Q.filRoots(tk).forEach((r) => { if (r !== tk) (share[r] = share[r] || {})[tk] = 1; }));
        // a root is trusted only if it occurs as a word itself, or 2+ different words reduce to it
        Object.keys(seen).forEach((tk) => {
          var c = Q.filRoots(tk).filter((r) => r !== tk && r.length >= 3 && (seen[r] || Object.keys(share[r] || {}).length >= 2));
          if (c.length) pick[tk] = c.reduce((a, b) => (seen[b] && !seen[a]) || (!!seen[b] === !!seen[a] && b.length > a.length) ? b : a);
        });
      }
      toks.forEach((tk) => { var k = groupRoot[tk] || pick[tk] || tk; if (!stop[k]) cnt[k] = (cnt[k] || 0) + 1; });
      var top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 40), max = top.length ? cnt[top[0]] : 1;
      return html`<label class="check"><input type="checkbox" checked=${byRoot} onChange=${(e) => this.setState({ froot: e.target.checked })} /> Group Filipino word forms by root (approximate)</label>
        <div class="muted small">Stop words (${p.lang === 'en' ? 'English' : p.lang === 'fil' ? 'Filipino' : 'English and Filipino'}) like “ang, ng, sa, the, and” are skipped. Tap a word to search it.</div>
        <div class="freq">${top.map((w) => html`<button class="fbar" onClick=${() => this.setState({ tool: 'search', q: w })}><span class="fw">${w}</span><span class="fb"><span style=${'width:' + Math.max(4, Math.round(100 * cnt[w] / max)) + '%'}></span></span><span class="fn">${cnt[w]}</span></button>`)}</div>
        <div class="note">${I.info} Frequency shows what is said often, not what is important. Use it to explore, never as your themes.</div>`;
    }
    ToolCooc() {
      var s = this.state, p = s.p, unit = s.cunit || 'seg';
      if (p.codes.length < 2) return html`<div class="empty">You need at least 2 codes.</div>`;
      var sets = {};
      p.excerpts.forEach((e) => { var k = unit === 'seg' ? e.segId : e.docId; sets[k] = sets[k] || {}; e.codeIds.forEach((c) => { sets[k][c] = 1; }); });
      var pairs = [];
      for (var i = 0; i < p.codes.length; i++) for (var j = i + 1; j < p.codes.length; j++) {
        var a = p.codes[i].id, b = p.codes[j].id, n = Object.keys(sets).filter((k) => sets[k][a] && sets[k][b]).length;
        if (n) pairs.push({ a: p.codes[i], b: p.codes[j], n: n });
      }
      pairs.sort((x, y) => y.n - x.n);
      return html`<div class="seg2"><button class=${unit === 'seg' ? 'on' : ''} onClick=${() => this.setState({ cunit: 'seg' })}>Same passage</button><button class=${unit === 'doc' ? 'on' : ''} onClick=${() => this.setState({ cunit: 'doc' })}>Same participant</button></div>
        <div class="muted small" style="margin:8px 0">Code pairs that appear together most often. Frequent pairs may belong in the same theme, or show a relationship worth writing about.</div>
        ${pairs.length ? html`<div class="tbl-wrap"><table class="tbl"><tr><th>Code</th><th>Code</th><th>${unit === 'seg' ? 'Passages' : 'Participants'}</th></tr>${pairs.slice(0, 50).map((x) => html`<tr><td><span class="swatch sm" style=${'background:' + x.a.color}></span>${x.a.name}</td><td><span class="swatch sm" style=${'background:' + x.b.color}></span>${x.b.name}</td><td class="num-c">${x.n}</td></tr>`)}</table></div>` : html`<div class="empty">No codes appear together yet.</div>`}`;
    }
    ToolMatrix() {
      var p = this.state.p;
      return html`<p class="small">Exports one row per participant with their details and the number of excerpts for each code (and theme). Open it in <b>BioStat XIA → Compute from my data</b> or Excel for mixed-methods analysis — for example, comparing how often a theme appears by sex or year level.</p>
        <div class="tbl-wrap"><table class="tbl">${this.matrixRows().slice(0, 6).map((r, i) => html`<tr>${r.slice(0, 5).map((c) => i ? html`<td>${c}</td>` : html`<th>${c}</th>`)}</tr>`)}</table></div>
        <div class="muted small">Preview of the first rows and columns.</div>
        <button class="primary wide" onClick=${() => { Q.download(Q.safeName(p.title) + ' - code counts.csv', Q.toCSV(this.matrixRows()), 'text/csv'); this.mut(() => {}, 'Exported code counts (CSV)'); }}>${I.down2} Download CSV</button>`;
    }
    matrixRows() {
      var p = this.state.p, keys = [], st = stats(p), main = p.themes.filter((t) => !t.parentId);
      p.docs.forEach((d) => Object.keys(d.attrs || {}).forEach((k) => { if (keys.indexOf(k) < 0) keys.push(k); }));
      var rows = [['Participant'].concat(keys, p.codes.map((c) => c.name), main.map((t) => 'THEME: ' + t.name))];
      p.docs.forEach((d) => {
        var ex = p.excerpts.filter((e) => e.docId === d.id);
        rows.push([d.name].concat(keys.map((k) => (d.attrs || {})[k] || ''), p.codes.map((c) => ex.filter((e) => e.codeIds.indexOf(c.id) >= 0).length), main.map((t) => { var ids = st.themeCodes(t); return ex.filter((e) => e.codeIds.some((c) => ids.indexOf(c) >= 0)).length; })));
      });
      return rows;
    }
    ToolGroups() {
      var s = this.state, p = s.p, d = s.gd || { root: '', variants: '' };
      return html`<p class="small">Group spellings and forms that mean the same thing so Search and Word frequency treat them as one: <i>ganun = ganoon, ganon</i> · <i>kasi = kc, kse</i> · <i>pamilya = family, fam</i>.</p>
        ${p.groups.map((g, i) => html`<div class="card group-row"><span class="grow"><b>${g.root}</b><span class="muted small">${(g.variants || []).join(', ')}</span></span><button class="icon-btn sm" aria-label="Remove group" onClick=${() => this.mut((x) => { x.groups.splice(i, 1); }, 'Removed word group “' + g.root + '”')}>${I.x}</button></div>`)}
        <label class="lbl">Main word<input class="inp" value=${d.root} onInput=${(e) => this.setState({ gd: Object.assign({}, d, { root: e.target.value }) })} placeholder="e.g., ganoon" /></label>
        <label class="lbl">Variants, separated by commas<input class="inp" value=${d.variants} onInput=${(e) => this.setState({ gd: Object.assign({}, d, { variants: e.target.value }) })} placeholder="e.g., ganun, ganon" /></label>
        <button class="primary wide" onClick=${() => { if (!d.root.trim() || !d.variants.trim()) return this.toast('Enter a main word and at least one variant.'); var g = { root: d.root.trim(), variants: d.variants.split(',').map((v) => v.trim()).filter(Boolean) }; this.mut((x) => { x.groups.push(g); }, 'Added word group “' + g.root + '”: ' + g.variants.join(', ')); this.setState({ gd: null }); }}>Add group</button>`;
    }
    ToolDeid() {
      var s = this.state, p = s.p, d = s.dd || { real: '', alias: '' };
      var esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      var count = (name) => { if (!name.trim()) return 0; var re = new RegExp('\\b' + esc(name.trim()) + '\\b', 'gi'), n = 0; this.allSegs().forEach((x) => { n += (x.g.text.match(re) || []).length; }); return n; };
      return html`<p class="small">List names of people, schools, barangays and workplaces, and the pseudonym to use. Applying replaces them in all transcripts and coded excerpts. This is logged in the audit trail and cannot be undone — back up first.</p>
        ${p.pseudo.map((x, i) => html`<div class="card group-row"><span class="grow"><b>${x.real}</b> → ${x.alias}<span class="muted small">${count(x.real)} occurrence(s) remaining</span></span><button class="icon-btn sm" aria-label="Remove" onClick=${() => this.mut((y) => { y.pseudo.splice(i, 1); })}>${I.x}</button></div>`)}
        <div class="btn-row"><label class="lbl grow">Real name<input class="inp" value=${d.real} onInput=${(e) => this.setState({ dd: Object.assign({}, d, { real: e.target.value }) })} placeholder="e.g., Maria" /></label>
        <label class="lbl grow">Replace with<input class="inp" value=${d.alias} onInput=${(e) => this.setState({ dd: Object.assign({}, d, { alias: e.target.value }) })} placeholder="e.g., [Participant’s sister]" /></label></div>
        <button class="secondary wide" onClick=${() => { if (!d.real.trim() || !d.alias.trim()) return this.toast('Enter both the name and its replacement.'); this.mut((x) => { x.pseudo.push({ real: d.real.trim(), alias: d.alias.trim() }); }); this.setState({ dd: null }); }}>Add to list</button>
        <button class="primary wide" disabled=${!p.pseudo.length} onClick=${() => this.applyDeid()}>${I.mask} Apply to all data</button>
        <div class="note">${I.info} Real names stay in this list on your phone so the app can check for them. They are not included in exports except the warning in Quality check.</div>`;
    }
    applyDeid() {
      var p = this.state.p, esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), total = 0;
      if (!confirm('Replace all listed names in every transcript and excerpt? This cannot be undone.')) return;
      this.mut((x) => {
        x.pseudo.forEach((ps) => {
          var re = new RegExp('\\b' + esc(ps.real) + '\\b', 'gi');
          x.docs.forEach((d) => {
            d.segs.forEach((g) => {
              if (!re.test(g.text)) return; re.lastIndex = 0;
              var exs = x.excerpts.filter((e) => e.segId === g.id), old = g.text, delta = ps.alias.length - ps.real.length, m, shifts = [];
              var r2 = new RegExp(re.source, 'gi'); while ((m = r2.exec(old))) shifts.push(m.index);
              exs.forEach((e) => {
                var s0 = e.start, e0 = e.end;
                shifts.forEach((pos) => { if (pos < s0) e.start += delta; if (pos < e0) e.end += delta; });
              });
              g.text = old.replace(re, ps.alias); total += shifts.length;
              exs.forEach((e) => { e.text = g.text.slice(e.start, e.end); });
            });
            if (d.raw) d.raw = d.raw.replace(re, ps.alias);
          });
        });
      }, 'De-identified data: replaced ' + p.pseudo.length + ' name(s) with pseudonyms');
      this.toast(total + ' replacement(s) made.');
    }
    ToolAudit() {
      var p = this.state.p;
      return html`<p class="small">Every analytic action is logged automatically with its date and time. Include it as an appendix (it is in the Word export) to show dependability and confirmability.</p>
        <button class="secondary wide" onClick=${() => Q.download(Q.safeName(p.title) + ' - audit trail.csv', Q.toCSV([['Date and time', 'Action']].concat(p.audit.map((a) => [Q.fmtDate(a.t), a.a]))), 'text/csv')}>${I.down2} Download as CSV</button>
        <div class="audit">${p.audit.slice().reverse().map((a) => html`<div><span class="muted small">${Q.fmtDate(a.t)}</span><span>${a.a}</span></div>`)}</div>`;
    }
    UsageNote() {
      if (this.usage === undefined) { this.usage = null; Q.usage().then((u) => { this.usage = u; this.setState({ v: this.state.v + 1 }); }); }
      var u = this.usage; if (!u || !u.usage) return null;
      return html`<div class="muted small">App storage used: ${(u.usage / 1048576).toFixed(1)} MB${u.quota ? ' of about ' + Math.round(u.quota / 1048576) + ' MB available' : ''}.</div>`;
    }
    deleteProject() { this.setState({ sheet: { kind: 'delProjects', ids: [this.state.p.id] } }); }

    /* ---------- sheets ---------- */
    Sheet() {
      var s = this.state, sh = s.sheet, p = s.p, body = null, title = '', foot = null;
      var close = () => this.setState({ sheet: null }), setD = (o) => this.setState({ sheet: Object.assign({}, sh, { d: Object.assign({}, sh.d, o) }) });
      if (sh.kind === 'guidePick') {
        title = 'Guide';
        body = html`${Q.GUIDE.map((g) => html`<button class="card row-card" onClick=${() => { this.flush(); this.setState({ sheet: { kind: 'guideSec', id: g.id }, guideOpen: {} }); }}><span class="grow"><b>${g.t}</b><span class="muted small">${g.fil}</span></span>${I.chev}</button>`)}`;
      } else if (sh.kind === 'guideSec') {
        var sec = Q.GUIDE.find((g) => g.id === sh.id); title = sec.t;
        body = sec.designs ? Q.DESIGNS.map((d) => this.Acc('g' + d.id, d.name, d.fil, html`<p>${d.what}</p><dl class="dl"><dt>Use it when</dt><dd>${d.when}</dd><dt>Participants</dt><dd>${d.sample}</dd><dt>Analysis</dt><dd>${d.methodNote}</dd></dl>`, 'guideOpen'))
          : sec.items.map((it, i) => this.Acc('i' + i, it.t, null, html`${it.b.map((b) => typeof b === 'string' ? html`<p>${b}</p>` : html`<ul>${b.list.map((li) => html`<li>${li}</li>`)}</ul>`)}`, 'guideOpen'));
        foot = html`<button class="secondary grow" onClick=${() => this.setState({ sheet: { kind: 'guidePick' } })}>All topics</button>`;
      } else if (sh.kind === 'setup') {
        var d = sh.d; title = 'Edit setup';
        body = html`<label class="lbl">Study title<input class="inp" value=${d.title} onInput=${(e) => setD({ title: e.target.value })} /></label>
          <label class="lbl">Research design<select class="inp" value=${d.design} onChange=${(e) => setD({ design: e.target.value })}>${Q.DESIGNS.map((x) => html`<option value=${x.id}>${x.name}</option>`)}</select></label>
          <div class="lbl">Language of your data</div><div class="seg3">${Object.keys(LANGS).map((k) => html`<button class=${d.lang === k ? 'on' : ''} onClick=${() => setD({ lang: k })}>${LANGS[k]}</button>`)}</div>
          <label class="lbl">Sampling<select class="inp" value=${d.sampling} onChange=${(e) => setD({ sampling: e.target.value })}>${SAMPLING.map((x) => html`<option value=${x}>${x}</option>`)}</select></label>
          <label class="lbl">Central research question<textarea class="inp" rows="3" value=${d.rq} onInput=${(e) => setD({ rq: e.target.value })}></textarea></label>
          <div class="note">${I.info} The analysis method (${Q.METHODS[p.method].short}) is fixed once a project starts, so your steps and audit trail stay consistent. Start a new project to use a different method.</div>`;
        foot = html`<button class="secondary" onClick=${close}>${this.t('cancel')}</button><button class="primary grow" onClick=${() => { this.mut((x) => { x.title = d.title.trim() || x.title; x.rq = d.rq; x.lang = d.lang; x.sampling = d.sampling; x.design = d.design; }, 'Edited project setup'); close(); }}>${this.t('save')}</button>`;
      } else if (sh.kind === 'addDoc') {
        var d2 = sh.d; title = sh.replace ? 'Edit text' : 'Add transcript';
        body = html`<div class="btn-row"><label class="lbl grow">Name / code<input class="inp" value=${d2.name} onInput=${(e) => setD({ name: e.target.value })} /></label>
          <label class="lbl grow">Type<select class="inp" value=${d2.type} onChange=${(e) => setD({ type: e.target.value, name: this.nextName(e.target.value) })}>${DOC_TYPES.filter((t) => t.id !== 'survey').map((t) => html`<option value=${t.id}>${t.n}</option>`)}</select></label></div>
          <label class="secondary wide filebtn">${I.upload} Import .txt or Word (.docx)<input type="file" accept=".txt,.docx,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange=${(e) => this.readFile(e, (txt) => setD({ text: txt }))} /></label>
          <label class="lbl">…or paste the text<textarea class="inp mono" rows="12" value=${d2.text} onInput=${(e) => setD({ text: e.target.value })} placeholder=${'Interviewer: Magandang umaga po…\nP1: …\n\nQ1: Ano po ang karanasan ninyo…?\nP1: …'}></textarea></label>
          <div class="note">${I.info} Start each turn with a label and a colon (Q1:, Interviewer:, Tanong:, Moderator:, P1:). Questions are detected so you can code by question. Text with no labels is split into paragraphs.</div>`;
        foot = html`<button class="secondary" onClick=${close}>${this.t('cancel')}</button><button class="primary grow" onClick=${() => this.addDoc(d2, sh.replace)}>${sh.replace ? 'Save text' : 'Add'}</button>`;
      } else if (sh.kind === 'survey') {
        title = 'Import open-ended survey';
        body = this.SurveyImport(sh);
        foot = sh.rows ? html`<button class="secondary" onClick=${close}>${this.t('cancel')}</button><button class="primary grow" onClick=${() => this.importSurvey(sh)}>Import ${sh.rows.length - 1} responses</button>` : null;
      } else if (sh.kind === 'doc') {
        var doc = p.docs.find((x) => x.id === sh.id); if (!doc) return null;
        title = doc.name; body = this.DocSheet(doc, sh);
        foot = html`${!doc.read ? html`<button class="primary grow" onClick=${() => { this.mut(() => { doc.read = true; }, 'Marked ' + doc.name + ' as read'); this.toast(doc.name + ' marked as read.'); }}>${I.check} Mark as read</button>` : html`<button class="secondary grow" onClick=${close}>${this.t('close')}</button>`}`;
      } else if (sh.kind === 'codeSeg') {
        var cdoc = p.docs.find((x) => x.id === sh.docId), seg = cdoc && cdoc.segs.find((g) => g.id === sh.segId);
        if (!seg) return null;
        title = cdoc.name + (seg.qn ? ' · Q' + seg.qn : '');
        body = this.CodeSheet(cdoc, seg, sh);
        foot = html`<button class="secondary" onClick=${() => this.applyCode(cdoc, seg, sh, true)}>Whole passage</button><button class="primary grow" onClick=${() => this.applyCode(cdoc, seg, sh, false)}>${I.tag} Code selected text</button>`;
      } else if (sh.kind === 'excerpt') {
        var ex = p.excerpts.find((e) => e.id === sh.id); if (!ex) return null;
        title = 'Coded excerpt'; body = this.ExcerptSheet(ex, sh);
        foot = html`<button class="secondary" onClick=${() => { if (!confirm('Remove this coded excerpt?')) return; this.mut((x) => { x.excerpts = x.excerpts.filter((e) => e.id !== ex.id); }, 'Removed coded excerpt from ' + this.docName(ex.docId)); this.setState({ sheet: sh.back || null }); }}>${this.t('del')}</button><button class="primary grow" onClick=${() => this.setState({ sheet: sh.back || null })}>Done</button>`;
      } else if (sh.kind === 'code') {
        title = sh.id ? 'Edit code' : 'New code'; body = this.CodeEdit(sh, setD);
        foot = html`<button class="secondary" onClick=${close}>${this.t('cancel')}</button><button class="primary grow" onClick=${() => this.saveCode(sh)}>${this.t('save')}</button>`;
      } else if (sh.kind === 'theme') {
        var isSub = !!sh.d.parentId, nm = p.method === 'colaizzi' ? (isSub ? 'theme cluster' : 'emergent theme') : (isSub ? 'subtheme' : 'theme');
        title = (sh.id ? 'Edit ' : 'New ') + nm; body = this.ThemeEdit(sh, setD, nm);
        foot = html`${sh.id ? html`<button class="secondary" onClick=${() => this.deleteTheme(sh.id)}>${this.t('del')}</button>` : html`<button class="secondary" onClick=${close}>${this.t('cancel')}</button>`}<button class="primary grow" onClick=${() => this.saveTheme(sh)}>${this.t('save')}</button>`;
      } else if (sh.kind === 'full') {
        title = 'Project list is full';
        body = html`<div class="full-pop">${I.lock}<b>${s.projects.length} of ${MAX_PROJECTS} projects saved</b>
          <p>QualiAktib keeps up to ${MAX_PROJECTS} projects on this phone. No new project can be made until a space is free.</p>
          <p><b>To continue:</b> tap “Choose projects to delete,” select the projects you no longer need, then tap Delete.</p></div>
          <div class="note">${I.info} Export the Word chapter or codebook of a project first if you still need its work.</div>`;
        foot = html`<button class="secondary" onClick=${close}>${this.t('close')}</button><button class="primary grow" onClick=${() => this.setState({ sheet: null, selMode: true, selIds: {} })}>Choose projects to delete</button>`;
      } else if (sh.kind === 'delProjects') {
        var dl = s.projects.filter((x) => sh.ids.indexOf(x.id) >= 0);
        title = 'Delete ' + (dl.length === 1 ? 'project' : dl.length + ' projects') + '?';
        body = html`<p class="small" style="margin:0">This permanently removes ${dl.length === 1 ? 'this project' : 'these projects'} and all ${dl.length === 1 ? 'its' : 'their'} transcripts, codes, themes and write-ups from this phone. This cannot be undone.</p>
          <ul class="small" style="margin:0;padding-left:18px">${dl.map((x) => html`<li><b>${x.title}</b> — ${x.docs.length} documents, ${x.codes.length} codes</li>`)}</ul>
          <div class="note">${I.info} Export the Word chapter or codebook first if you still need the work.</div>`;
        foot = html`<button class="secondary" onClick=${close}>${this.t('cancel')}</button><button class="primary grow" style="background:#B42318" onClick=${() => this.deleteProjects(sh.ids)}>${this.t('del')}</button>`;
      } else if (sh.kind === 'map') {
        title = 'Thematic map'; var m = this.mapSVG();
        body = html`<div class="map-wrap" dangerouslySetInnerHTML=${{ __html: m.svg }}></div><div class="muted small">Scroll sideways to see the whole map. Saved image is high resolution.</div>`;
        foot = html`<button class="secondary" onClick=${close}>${this.t('close')}</button><button class="primary grow" onClick=${() => this.saveMap()}>${I.down2} Save as image</button>`;
      }
      return html`<div class="sheet-bg" onClick=${(e) => { if (e.target === e.currentTarget) close(); }}><div class="sheet" role="dialog" aria-label=${title}>
        <div class="sheet-h"><b>${title}</b><button class="icon-btn" aria-label="Close" onClick=${close}>${I.x}</button></div>
        <div class="sheet-b">${body}</div>${foot ? html`<div class="foot">${foot}</div>` : null}</div></div>`;
    }
    DocSheet(doc, sh) {
      var p = this.state.p, keys = ['Age', 'Sex', 'Role'].concat(p.attrKeys || []);
      p.docs.forEach((d) => Object.keys(d.attrs || {}).forEach((k) => { if (keys.indexOf(k) < 0) keys.push(k); }));
      keys = keys.filter((k, i) => keys.indexOf(k) === i);
      var newKey = sh.nk || '', hasEx = p.excerpts.some((e) => e.docId === doc.id);
      return html`
        <div class="btn-row"><label class="lbl grow">Name / code<input class="inp" value=${doc.name} onChange=${(e) => { var old = doc.name, v = e.target.value.trim(); if (v && v !== old) this.mut(() => { doc.name = v; }, 'Renamed document ' + old + ' to ' + v); }} /></label>
        <label class="lbl grow">Type<select class="inp" value=${doc.type} onChange=${(e) => this.mut(() => { doc.type = e.target.value; })}>${DOC_TYPES.map((t) => html`<option value=${t.id}>${t.n}</option>`)}</select></label></div>
        <div class="lbl">Participant details (for the profile table and BioStat XIA export)</div>
        <div class="attrs">${keys.map((k) => html`<label class="attr"><span>${k}</span><input class="inp" value=${(doc.attrs || {})[k] || ''} onInput=${(e) => this.mut(() => { doc.attrs = doc.attrs || {}; if (e.target.value) doc.attrs[k] = e.target.value; else delete doc.attrs[k]; })} /></label>`)}</div>
        <div class="btn-row"><input class="inp grow" value=${newKey} onInput=${(e) => this.setState({ sheet: Object.assign({}, sh, { nk: e.target.value }) })} placeholder="Add a detail, e.g., Year level" /><button class="secondary" onClick=${() => { var k = newKey.trim(); if (!k) return; this.mut((x) => { x.attrKeys = x.attrKeys || []; if (x.attrKeys.indexOf(k) < 0) x.attrKeys.push(k); }); this.setState({ sheet: Object.assign({}, sh, { nk: '' }) }); }}>Add</button></div>
        <div class="lbl" style="margin-top:12px">Read through (${doc.segs.length} passages)</div>
        <div class="reader">${doc.segs.map((g) => html`<p class=${g.role === 'q' ? 'rq' : ''}>${g.label ? html`<b>${g.label}: </b>` : null}${g.text}</p>`)}</div>
        <label class="lbl">Notes on this document<textarea class="inp" rows="3" value=${doc.memo} onInput=${(e) => this.mut(() => { doc.memo = e.target.value; })} placeholder="Context, impressions, non-verbal cues…"></textarea></label>
        ${hasEx ? html`<div class="muted small">This document has coded excerpts, so its text can no longer be re-split.</div>` : html`<button class="link-sm" onClick=${() => this.setState({ sheet: { kind: 'addDoc', d: { name: doc.name, type: doc.type, text: doc.raw || doc.segs.map((g) => (g.label ? g.label + ': ' : '') + g.text).join('\n\n') }, replace: doc.id } })}>Edit the text</button>`}
        <button class="danger-link" onClick=${() => { if (!confirm('Delete ' + doc.name + ' and its coded excerpts?')) return; this.mut((x) => { x.docs = x.docs.filter((d) => d.id !== doc.id); x.excerpts = x.excerpts.filter((e) => e.docId !== doc.id); }, 'Deleted document ' + doc.name); this.setState({ sheet: null, docId: null }); }}>Delete this document</button>`;
    }
    CodeSheet(doc, seg, sh) {
      var p = this.state.p, ex = p.excerpts.filter((e) => e.segId === seg.id), pick = sh.pick || [], nc = sh.nc || '', isC = p.method === 'colaizzi';
      var filter = nc.trim().toLowerCase(), codes = p.codes.slice().sort((a, b) => a.name.localeCompare(b.name)).filter((c) => !filter || c.name.toLowerCase().indexOf(filter) >= 0);
      var rows = Math.min(12, Math.max(3, Math.ceil(seg.text.length / 38)));
      return html`
        ${seg.q ? html`<div class="qhead">Q${seg.qn}. ${seg.q}</div>` : null}
        <textarea id="codeText" class="inp code-ta" rows=${rows} readOnly value=${seg.text}></textarea>
        <div class="muted small">Long-press and drag to select part of the text, then choose codes and tap “Code selected text”. Or code the whole passage.</div>
        <div class="lbl">Choose codes</div>
        <div class="btn-row"><input class="inp grow" value=${nc} onInput=${(e) => this.setState({ sheet: Object.assign({}, sh, { nc: e.target.value }) })} placeholder="Find or create a code" />
          <button class="secondary" onClick=${() => { if (!nc.trim()) return; var c; this.mut((x) => { c = this.makeCode(nc, x); }); this.setState({ sheet: Object.assign({}, this.state.sheet, { nc: '', pick: pick.indexOf(c.id) < 0 ? pick.concat(c.id) : pick }) }); }}>+ New</button></div>
        <div class="code-pick">${codes.map((c) => html`<button class=${'cpick' + (pick.indexOf(c.id) >= 0 ? ' on' : '')} style=${'--c:' + c.color} onClick=${() => this.setState({ sheet: Object.assign({}, sh, { pick: pick.indexOf(c.id) >= 0 ? pick.filter((x) => x !== c.id) : pick.concat(c.id) }) })}>${pick.indexOf(c.id) >= 0 ? '✓ ' : ''}${c.name}</button>`)}
          ${!codes.length ? html`<span class="muted small">${p.codes.length ? 'No match — tap “+ New” to create it.' : 'No codes yet — type one and tap “+ New”.'}</span>` : null}</div>
        ${ex.length ? html`<div class="lbl" style="margin-top:12px">Already coded in this passage</div>${ex.map((e) => html`<button class="card ex-row" onClick=${() => this.setState({ sheet: { kind: 'excerpt', id: e.id, back: sh } })}>
          <span class="small">“${e.text}”</span><span class="code-chips">${this.uniqCodes([e]).map((c) => html`<span class="cchip" style=${'background:' + c.color}>${c.name}</span>`)}</span>
          ${isC ? html`<span class=${'small ' + (e.memo ? '' : 'warn-t')}>${e.memo ? 'Meaning: ' + e.memo : 'Needs a formulated meaning — tap to add'}</span>` : e.memo ? html`<span class="small muted">Memo: ${e.memo}</span>` : null}</button>`)}` : null}`;
    }
    applyCode(doc, seg, sh, whole) {
      var pick = sh.pick || [], a = 0, b = seg.text.length;
      if (!pick.length) return this.toast('Choose at least one code first.');
      if (!whole) {
        var ta = document.getElementById('codeText'), s0 = ta ? ta.selectionStart : this.sel.s, e0 = ta ? ta.selectionEnd : this.sel.e;
        if (s0 === e0) { s0 = this.sel.s; e0 = this.sel.e; }
        if (s0 === e0) return this.toast('Select part of the text first, or tap “Whole passage”.');
        a = Math.min(s0, e0); b = Math.max(s0, e0);
        while (a < b && /\s/.test(seg.text[a])) a++; while (b > a && /\s/.test(seg.text[b - 1])) b--;
      }
      var p = this.state.p, same = p.excerpts.find((e) => e.segId === seg.id && e.start === a && e.end === b);
      var names = pick.map((id) => (p.codes.find((c) => c.id === id) || {}).name).join(', ');
      var newId = null;
      this.mut((x) => {
        if (same) pick.forEach((id) => { if (same.codeIds.indexOf(id) < 0) same.codeIds.push(id); });
        else { newId = Q.uid(); x.excerpts.push({ id: newId, docId: doc.id, segId: seg.id, start: a, end: b, text: seg.text.slice(a, b), codeIds: pick.slice(), memo: '', trans: '', t: Q.now() }); }
      }, 'Coded excerpt from ' + doc.name + ' as: ' + names);
      this.sel = { s: 0, e: 0 };
      if (p.method === 'colaizzi' || p.lang !== 'en') this.setState({ sheet: { kind: 'excerpt', id: newId || same.id, back: Object.assign({}, sh, { pick: [] }), fresh: true } });
      else { this.setState({ sheet: Object.assign({}, sh, { pick: [] }) }); this.toast('Coded: ' + names); }
    }
    ExcerptSheet(ex, sh) {
      var p = this.state.p, isC = p.method === 'colaizzi';
      return html`
        ${sh.fresh ? html`<div class="okbox" style="margin-top:0">${I.check} Coded.${isC ? ' Now write its formulated meaning.' : ' Add a translation now or later.'}</div>` : null}
        <div class="quote-big">“${ex.text}”<b> — ${this.docName(ex.docId)}</b></div>
        <div class="lbl">Codes</div>
        <div class="code-pick">${p.codes.slice().sort((a, b) => a.name.localeCompare(b.name)).map((c) => { var on = ex.codeIds.indexOf(c.id) >= 0; return html`<button class=${'cpick' + (on ? ' on' : '')} style=${'--c:' + c.color} onClick=${() => { if (on && ex.codeIds.length === 1) return this.toast('An excerpt needs at least one code. Delete the excerpt instead.'); this.mut(() => { ex.codeIds = on ? ex.codeIds.filter((x) => x !== c.id) : ex.codeIds.concat(c.id); }, (on ? 'Removed code “' : 'Added code “') + c.name + '” ' + (on ? 'from' : 'to') + ' an excerpt of ' + this.docName(ex.docId)); }}>${on ? '✓ ' : ''}${c.name}</button>`; })}</div>
        <label class="lbl">${isC ? 'Formulated meaning' : 'Memo (optional)'}<textarea class="inp" rows="3" value=${ex.memo} onInput=${(e) => this.mut(() => { ex.memo = e.target.value; })} placeholder=${isC ? 'What the participant meant, in your words, faithful to the statement' : 'Why you coded it this way, ideas, questions'}></textarea></label>
        ${p.lang !== 'en' ? html`<label class="lbl">English translation (for quoting)<textarea class="inp" rows="3" value=${ex.trans} onInput=${(e) => this.mut(() => { ex.trans = e.target.value; })} placeholder="Translate when you plan to quote this excerpt"></textarea></label>` : null}`;
    }
    CodeEdit(sh, setD) {
      var p = this.state.p, d = sh.d, c = sh.id && p.codes.find((x) => x.id === sh.id), ex = c ? p.excerpts.filter((e) => e.codeIds.indexOf(c.id) >= 0) : [];
      return html`<label class="lbl">Code name<input class="inp" value=${d.name} onInput=${(e) => setD({ name: e.target.value })} placeholder="Short label, e.g., “Pagod pero tuloy”" /></label>
        ${c ? html`<div class="lbl">Color</div><div class="colors">${Q.CODE_COLORS.map((col) => html`<button class=${'colb' + (d.color === col ? ' on' : '')} style=${'background:' + col} aria-label=${'Color ' + col} onClick=${() => setD({ color: col })}></button>`)}</div>` : null}
        <label class="lbl">Definition<textarea class="inp" rows="3" value=${d.def} onInput=${(e) => setD({ def: e.target.value })} placeholder="What this code means"></textarea></label>
        <label class="lbl">Include when<input class="inp" value=${d.inc} onInput=${(e) => setD({ inc: e.target.value })} placeholder="e.g., mentions of tiredness from work" /></label>
        <label class="lbl">Exclude when<input class="inp" value=${d.exc} onInput=${(e) => setD({ exc: e.target.value })} placeholder="e.g., tiredness from school tasks only" /></label>
        ${c ? html`<div class="lbl" style="margin-top:10px">Excerpts (${ex.length})</div>
          ${ex.slice(0, 40).map((e) => html`<button class="card ex-row" onClick=${() => this.setState({ sheet: { kind: 'excerpt', id: e.id, back: sh } })}><span class="small">“${e.text.length > 200 ? e.text.slice(0, 200) + '…' : e.text}”</span><b class="small">${this.docName(e.docId)}</b></button>`)}
          ${p.codes.length > 1 ? html`<label class="lbl" style="margin-top:10px">Merge into another code<select class="inp" value="" onChange=${(e) => this.mergeCode(c.id, e.target.value)}><option value="">— choose a code —</option>${p.codes.filter((x) => x.id !== c.id).map((x) => html`<option value=${x.id}>${x.name}</option>`)}</select></label>` : null}
          <button class="danger-link" onClick=${() => { if (!confirm('Delete the code “' + c.name + '”? Excerpts with only this code will be removed.')) return; this.mut((x) => { x.codes = x.codes.filter((y) => y.id !== c.id); x.excerpts.forEach((e) => { e.codeIds = e.codeIds.filter((y) => y !== c.id); }); x.excerpts = x.excerpts.filter((e) => e.codeIds.length); x.themes.forEach((t) => { t.codeIds = t.codeIds.filter((y) => y !== c.id); }); }, 'Deleted code “' + c.name + '”'); this.setState({ sheet: null }); }}>Delete this code</button>` : null}`;
    }
    saveCode(sh) {
      var d = sh.d, p = this.state.p;
      if (!d.name.trim()) return this.toast('Give the code a name.');
      if (p.codes.some((c) => c.id !== sh.id && c.name.toLowerCase() === d.name.trim().toLowerCase())) return this.toast('A code with that name already exists.');
      if (!sh.id) { this.mut((x) => { var c = this.makeCode(d.name, x); c.def = d.def; c.inc = d.inc; c.exc = d.exc; }); }
      else {
        var c = p.codes.find((x) => x.id === sh.id), old = c.name, log = [];
        if (old !== d.name.trim()) log.push('Renamed code “' + old + '” to “' + d.name.trim() + '”');
        if ((c.def || '') !== (d.def || '') || (c.inc || '') !== (d.inc || '') || (c.exc || '') !== (d.exc || '')) log.push('Updated definition of code “' + d.name.trim() + '”');
        this.mut(() => { c.name = d.name.trim(); c.def = d.def; c.inc = d.inc; c.exc = d.exc; c.color = d.color || c.color; }, log.join('; ') || null);
      }
      this.setState({ sheet: null });
    }
    mergeCode(fromId, toId) {
      if (!toId) return;
      var p = this.state.p, a = p.codes.find((c) => c.id === fromId), b = p.codes.find((c) => c.id === toId);
      if (!confirm('Merge “' + a.name + '” into “' + b.name + '”? All its excerpts will carry “' + b.name + '”.')) return;
      this.mut((x) => {
        x.excerpts.forEach((e) => { if (e.codeIds.indexOf(fromId) >= 0) { e.codeIds = e.codeIds.filter((y) => y !== fromId); if (e.codeIds.indexOf(toId) < 0) e.codeIds.push(toId); } });
        x.themes.forEach((t) => { if (t.codeIds.indexOf(fromId) >= 0) { t.codeIds = t.codeIds.filter((y) => y !== fromId); if (t.codeIds.indexOf(toId) < 0) t.codeIds.push(toId); } });
        if (a.def && !b.def) b.def = a.def;
        x.codes = x.codes.filter((c) => c.id !== fromId);
      }, 'Merged code “' + a.name + '” into “' + b.name + '”');
      this.setState({ sheet: null }); this.toast('Codes merged.');
    }
    ThemeEdit(sh, setD, nm) {
      var p = this.state.p, d = sh.d, main = p.themes.filter((t) => !t.parentId && t.id !== sh.id), where = {};
      p.themes.forEach((t) => { if (t.id !== sh.id) t.codeIds.forEach((c) => { where[c] = t.name; }); });
      var hasSubs = sh.id && p.themes.some((t) => t.parentId === sh.id);
      return html`<label class="lbl">Name<input class="inp" value=${d.name} onInput=${(e) => setD({ name: e.target.value })} placeholder=${d.parentId ? 'e.g., Kakulangan sa oras' : 'e.g., Kapit sa pamilya: family as the anchor'} /></label>
        <label class="lbl">Definition<textarea class="inp" rows="3" value=${d.def} onInput=${(e) => setD({ def: e.target.value })} placeholder="What this captures, its scope, and how it relates to the research question"></textarea></label>
        ${!hasSubs ? html`<label class="lbl">Level<select class="inp" value=${d.parentId || ''} onChange=${(e) => setD({ parentId: e.target.value || null })}><option value="">Main ${p.method === 'colaizzi' ? 'emergent theme' : 'theme'}</option>${main.map((t) => html`<option value=${t.id}>${p.method === 'colaizzi' ? 'Theme cluster' : 'Subtheme'} under: ${t.name}</option>`)}</select></label>` : null}
        <div class="lbl">Codes in this ${nm} (${d.codeIds.length})</div>
        <div class="code-pick">${p.codes.slice().sort((a, b) => a.name.localeCompare(b.name)).map((c) => { var on = d.codeIds.indexOf(c.id) >= 0; return html`<button class=${'cpick' + (on ? ' on' : '')} style=${'--c:' + c.color} onClick=${() => setD({ codeIds: on ? d.codeIds.filter((x) => x !== c.id) : d.codeIds.concat(c.id) })}>${on ? '✓ ' : ''}${c.name}${!on && where[c.id] ? html`<i class="in-t"> · in ${where[c.id]}</i>` : null}</button>`; })}</div>
        ${!p.codes.length ? html`<div class="muted small">No codes yet.</div>` : null}`;
    }
    saveTheme(sh) {
      var d = sh.d, p = this.state.p;
      if (!d.name.trim()) return this.toast('Give it a name.');
      if (!sh.id) {
        var t = { id: Q.uid(), name: d.name.trim(), def: d.def, parentId: d.parentId || null, codeIds: d.codeIds.slice(), writeup: '', t: Q.now() };
        this.mut((x) => { x.themes.push(t); }, 'Created ' + (t.parentId ? 'subtheme' : 'theme') + ' “' + t.name + '”' + (t.codeIds.length ? ' with codes: ' + t.codeIds.map((id) => (p.codes.find((c) => c.id === id) || {}).name).join(', ') : ''));
      } else {
        var th = p.themes.find((x) => x.id === sh.id), log = [];
        if (th.name !== d.name.trim()) log.push('Renamed theme “' + th.name + '” to “' + d.name.trim() + '”');
        var added = d.codeIds.filter((c) => th.codeIds.indexOf(c) < 0), removed = th.codeIds.filter((c) => d.codeIds.indexOf(c) < 0), cn = (id) => (p.codes.find((c) => c.id === id) || {}).name;
        if (added.length) log.push('Added to “' + d.name.trim() + '”: ' + added.map(cn).join(', '));
        if (removed.length) log.push('Removed from “' + d.name.trim() + '”: ' + removed.map(cn).join(', '));
        if ((th.def || '') !== (d.def || '')) log.push('Updated definition of “' + d.name.trim() + '”');
        if ((th.parentId || null) !== (d.parentId || null)) log.push('Moved “' + d.name.trim() + '” to ' + (d.parentId ? 'subtheme of “' + (p.themes.find((x) => x.id === d.parentId) || {}).name + '”' : 'main theme'));
        this.mut(() => { th.name = d.name.trim(); th.def = d.def; th.parentId = d.parentId || null; th.codeIds = d.codeIds.slice(); }, log.join('; ') || null);
      }
      this.setState({ sheet: null });
    }
    deleteTheme(id) {
      var p = this.state.p, t = p.themes.find((x) => x.id === id);
      if (!confirm('Delete “' + t.name + '”? Its codes stay in your codebook.' + (p.themes.some((x) => x.parentId === id) ? ' Its subthemes become main themes.' : ''))) return;
      this.mut((x) => { x.themes = x.themes.filter((y) => y.id !== id); x.themes.forEach((y) => { if (y.parentId === id) y.parentId = null; }); }, 'Deleted theme “' + t.name + '”');
      this.setState({ sheet: null });
    }
    SurveyImport(sh) {
      if (!sh.rows) return html`<p class="small">Use this for open-ended answers from Google Forms or similar. Each row becomes one respondent; each text column becomes a question you can code across respondents.</p>
        <label class="primary wide filebtn">${I.upload} Choose CSV or Excel (.xlsx) file<input type="file" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange=${(e) => this.readSurvey(e)} /></label>
        <div class="note">${I.info} In Google Forms: Responses → ⋮ → Download responses (.csv). In Google Sheets: File → Download → CSV or Excel.</div>`;
      var head = sh.rows[0], roles = sh.roles;
      var setRole = (i, r) => this.setState({ sheet: Object.assign({}, sh, { roles: roles.map((x, j) => j === i ? r : (r === 'id' && x === 'id' ? 'attr' : x)) }) });
      return html`<p class="small">${sh.rows.length - 1} responses, ${head.length} columns. Check what each column is:</p>
        ${head.map((hd, i) => html`<div class="card col-row"><span class="grow"><b class="small">${hd || 'Column ' + (i + 1)}</b><span class="muted small">${String(sh.rows[1] && sh.rows[1][i] || '').slice(0, 70)}</span></span>
          <select class="inp sm" value=${roles[i]} onChange=${(e) => setRole(i, e.target.value)}><option value="text">Answer to code</option><option value="attr">Detail (age, sex…)</option><option value="id">Respondent ID</option><option value="skip">Skip</option></select></div>`)}`;
    }
    readSurvey(e) {
      var f = e.target.files[0]; e.target.value = ''; if (!f) return;
      var pr = /\.xlsx$/i.test(f.name) ? f.arrayBuffer().then(Q.xlsxRows) : f.text().then(Q.parseCSV);
      pr.then((rows) => {
        if (rows.length < 2) throw new Error('The file needs a header row and at least one response.');
        var head = rows[0], n = rows.length - 1;
        var roles = head.map((hd, i) => {
          var vals = rows.slice(1).map((r) => String(r[i] || '').trim()), filled = vals.filter(Boolean), avg = filled.reduce((a, b) => a + b.length, 0) / Math.max(1, filled.length), uniq = new Set(filled).size;
          if (/timestamp|email|e-mail|pangalan|^name$|full name/i.test(hd)) return 'skip';
          if (/^(id|respondent|code)/i.test(hd)) return 'id';
          if (avg > 25 || (uniq > Math.max(6, n * 0.6) && avg > 12)) return 'text';
          return 'attr';
        });
        this.setState({ sheet: Object.assign({}, this.state.sheet, { rows: rows, roles: roles }) });
      }).catch((err) => this.toast(err.message || 'Could not read the file.'));
    }
    importSurvey(sh) {
      var rows = sh.rows, head = rows[0], roles = sh.roles, txt = roles.map((r, i) => r === 'text' ? i : -1).filter((i) => i >= 0);
      if (!txt.length) return this.toast('Mark at least one column as “Answer to code”.');
      var idc = roles.indexOf('id'), p = this.state.p, base = 0;
      var qmap = {}, maxq = 0; p.docs.forEach((d) => d.segs.forEach((g) => { if (g.qn > maxq) maxq = g.qn; }));
      txt.forEach((i, k) => { qmap[i] = maxq + k + 1; });
      var docs = [];
      rows.slice(1).forEach((r) => {
        var segs = txt.filter((i) => String(r[i] || '').trim()).map((i) => ({ id: Q.uid(), role: 'a', qn: qmap[i], q: head[i], label: '', text: String(r[i]).trim() }));
        if (!segs.length) return;
        var name = idc >= 0 && String(r[idc] || '').trim() ? String(r[idc]).trim() : null;
        if (!name) { do { base++; name = 'R' + base; } while (p.docs.some((d) => d.name === name)); }
        var attrs = {}; roles.forEach((ro, i) => { if (ro === 'attr' && String(r[i] || '').trim()) attrs[head[i] || 'Column ' + (i + 1)] = String(r[i]).trim(); });
        docs.push({ id: Q.uid(), name: name, type: 'survey', attrs: attrs, raw: '', segs: segs, read: false, memo: '', added: Q.now() });
      });
      this.mut((x) => { x.docs = x.docs.concat(docs); }, 'Imported open-ended survey: ' + docs.length + ' respondents, ' + txt.length + ' question(s)');
      this.setState({ sheet: null, codeView: 'q', qn: qmap[txt[0]] });
      this.toast(docs.length + ' responses imported. Code them by question in Code.');
    }
  }

  /* ---------- icons ---------- */
  var svg = (d, w) => html`<svg width=${w || 20} height=${w || 20} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" dangerouslySetInnerHTML=${{ __html: d }}></svg>`;
  var I = {
    back: svg('<path d="M15 18l-6-6 6-6"/>', 22), chev: svg('<path d="M9 18l6-6-6-6"/>', 18), down: svg('<path d="M6 9l6 6 6-6"/>', 18), up: svg('<path d="M18 15l-6-6-6 6"/>', 18),
    plus: svg('<path d="M12 5v14M5 12h14"/>', 18), x: svg('<path d="M18 6L6 18M6 6l12 12"/>', 20), check: svg('<path d="M20 6L9 17l-5-5"/>', 18),
    folder: svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>', 18), book: svg('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>', 18),
    steps: svg('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.5"/><circle cx="4.5" cy="12" r="1.5"/><circle cx="4.5" cy="18" r="1.5"/>'), doc: svg('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>'),
    tag: svg('<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>'), layers: svg('<path d="M12 2l10 5-10 5L2 7z"/><path d="M2 17l10 5 10-5M2 12l10 5 10-5"/>'),
    pen: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'), tool: svg('<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>'),
    lock: svg('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', 28), info: svg('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>', 16), alert: svg('<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>', 16),
    upload: svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>', 18), down2: svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>', 18), table: svg('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>', 18),
    map: svg('<circle cx="5" cy="12" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="19" cy="19" r="2"/><path d="M7 12h4l6-6M11 12l6 6"/>', 18), spark: svg('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>', 16),
    word: svg('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 12l1.5 6 2.5-4 2.5 4 1.5-6"/>', 18), copy: svg('<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>', 18),
    search: svg('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>'), bars: svg('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'), grid: svg('<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>'),
    link: svg('<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>'), mask: svg('<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12z"/><path d="M3 3l18 18"/>'),
    clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'), save: svg('<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>', 18),
    logo: (s) => html`<svg width=${s} height=${s} viewBox="0 0 512 512" aria-hidden="true" dangerouslySetInnerHTML=${{ __html: window.QA_LOGO_INNER }}></svg>`
  };

  preact.render(h(App, {}), document.getElementById('app'));
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();
