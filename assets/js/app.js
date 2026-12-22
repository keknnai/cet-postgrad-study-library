/* ==========================================================================
   过线资料室 · 应用主逻辑（无构建、无依赖）
   ========================================================================== */
(function () {
  'use strict';

  var DATA = window.STUDY_DATA;
  var AI = window.AIEngine;
  var STORAGE_FAV = 'guoxian-favorites-v1';
  var STORAGE_HIST = 'guoxian-study-history-v1';
  var appEl = document.getElementById('app');
  var toastEl = document.getElementById('toast');
  var toastTimer = null;

  var ICONS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
    bookmark: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
    star: '<path d="m12 2.5 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9Z"/>',
    arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    arrowUpRight: '<path d="M7 17 17 7"/><path d="M7 7h10v10"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v5"/><path d="M14 11v5"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    chevronRight: '<path d="m9 6 6 6-6 6"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    x: '<path d="M6 6l12 12"/><path d="M18 6 6 18"/>',
    sliders: '<path d="M4 6h8"/><path d="M18 6h2"/><path d="M4 12h4"/><path d="M12 12h8"/><path d="M4 18h10"/><path d="M20 18h0"/><circle cx="14" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="16" cy="18" r="2"/>',
    message: '<path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    languages: '<path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
    retry: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
    alert: '<path d="m12 3 9 16H3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/>',
    send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    quote: '<path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    list: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>'
  };
  function icon(name, cls) {
    return '<svg class="icon ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }
  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function formatTime(ts) {
    var d = new Date(ts);
    if (isNaN(d.getTime())) return '';
    return pad2(d.getMonth() + 1) + '/' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function uid() { return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7); }
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-visible'); }, 2200);
  }

  /* ------------------------------------------------------------------ */
  /* storage                                                               */
  /* ------------------------------------------------------------------ */
  function loadFavorites() {
    try {
      var raw = localStorage.getItem(STORAGE_FAV);
      var list = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(list)) return [];
      var valid = new Set(DATA.resources.map(function (r) { return r.id; }));
      return list.filter(function (id, i) { return typeof id === 'string' && valid.has(id) && list.indexOf(id) === i; });
    } catch (e) { return []; }
  }
  function saveFavorites() {
    try { localStorage.setItem(STORAGE_FAV, JSON.stringify(state.favorites)); } catch (e) {}
  }
  function loadHistory() {
    try {
      var raw = localStorage.getItem(STORAGE_HIST);
      var list = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(list)) return [];
      return list.filter(function (x) {
        return x && typeof x === 'object' && typeof x.id === 'string' && typeof x.input === 'string' && typeof x.createdAt === 'number' &&
          ['qa', 'essay', 'translation'].indexOf(x.mode) >= 0 && x.result && typeof x.result === 'object';
      }).slice(0, 40);
    } catch (e) { return []; }
  }
  function saveHistory() {
    try { localStorage.setItem(STORAGE_HIST, JSON.stringify(state.study.history.slice(0, 40))); } catch (e) {}
  }

  var state = {
    route: 'home',
    filters: { exam: 'all', subject: 'all', type: 'all', keyword: '' },
    favorites: [],
    study: {
      tab: 'qa',
      standard: 'cet4',
      inputs: { qa: '', essay: '', translation: '' },
      results: { qa: null, essay: null, translation: null },
      loading: null,
      error: null,
      activeId: null,
      history: []
    }
  };
  state.favorites = loadFavorites();
  state.study.history = loadHistory();

  /* ------------------------------------------------------------------ */
  /* filtering                                                             */
  /* ------------------------------------------------------------------ */
  function allowedSubjects(exam) { return ['all'].concat(DATA.subjectByExam[exam] || DATA.subjectByExam.all); }
  function normalizeFilters() {
    var f = state.filters;
    if (DATA.examOrder.indexOf(f.exam) < 0) f.exam = 'all';
    if (allowedSubjects(f.exam).indexOf(f.subject) < 0) f.subject = 'all';
    if (DATA.typeOrder.indexOf(f.type) < 0) f.type = 'all';
  }
  function matches(r, f, skip) {
    skip = skip || {};
    if (!skip.exam && f.exam !== 'all' && r.exam !== f.exam) return false;
    if (!skip.subject && f.subject !== 'all' && r.subject !== f.subject) return false;
    if (!skip.type && f.type !== 'all' && r.type !== f.type) return false;
    if (!skip.keyword) {
      var keywords = String(f.keyword || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
      if (keywords.length) {
        var haystack = [r.title].concat(r.keywords, r.tags).join(' ').toLowerCase();
        if (!keywords.every(function (k) { return haystack.indexOf(k) >= 0; })) return false;
      }
    }
    return true;
  }
  function filteredResources() {
    normalizeFilters();
    return DATA.resources.filter(function (r) { return matches(r, state.filters); });
  }
  function examCounts() {
    var f = state.filters;
    var out = {};
    DATA.examOrder.forEach(function (exam) {
      out[exam] = DATA.resources.filter(function (r) { return matches(r, Object.assign({}, f, { exam: exam })); }).length;
    });
    return out;
  }
  function typeCounts() {
    var f = state.filters;
    var out = {};
    DATA.typeOrder.forEach(function (type) {
      out[type] = DATA.resources.filter(function (r) { return matches(r, Object.assign({}, f, { type: type })); }).length;
    });
    return out;
  }

  /* ------------------------------------------------------------------ */
  /* shared markup                                                         */
  /* ------------------------------------------------------------------ */
  function examBadge(r) {
    return '<span class="badge badge-exam" data-exam="' + esc(r.exam) + '">' + esc(DATA.exams[r.exam].label) + '</span>' +
      '<span class="badge-subject">' + esc(DATA.subjects[r.subject].label) + '</span>';
  }
  function resourceCard(r) {
    var active = state.favorites.indexOf(r.id) >= 0;
    return '<article class="resource-card" data-id="' + esc(r.id) + '">' +
      '<div class="rc-top"><div class="rc-tags">' + examBadge(r) + '</div><span class="rc-index">编号 ' + pad2(r.index) + '</span></div>' +
      '<div class="rc-row"><span class="badge badge-type">' + esc(DATA.types[r.type].label) + '</span><span class="rc-period">' + esc(r.period) + '</span>' +
      '<button type="button" class="fav-btn' + (active ? ' is-active' : '') + '" data-action="toggle-fav" data-id="' + esc(r.id) + '" aria-pressed="' + (active ? 'true' : 'false') + '" aria-label="' + (active ? '取消收藏' : '收藏') + '《' + esc(r.title) + '》">' +
      icon('star') + '<span>' + (active ? '已收藏' : '收藏') + '</span></button></div>' +
      '<h3 class="rc-title">' + esc(r.title) + '</h3>' +
      '<p class="rc-summary">' + esc(r.summary) + '</p>' +
      '<div class="rc-meta"><span class="rc-source">' + esc(r.source) + '</span><span class="sep">·</span><span class="rc-format">' + esc(r.format) + '</span>' +
      '<span class="sep">·</span><span class="rc-updated">更新 ' + esc(r.updatedAt) + '</span></div>' +
      '</article>';
  }
  function updateFavCount() {
    $all('#nav-fav-count').forEach(function (el) { el.textContent = String(state.favorites.length); });
  }
  function setNavActive() {
    $all('[data-nav]').forEach(function (a) {
      a.classList.toggle('is-active', a.getAttribute('data-nav') === state.route);
    });
  }

  /* ------------------------------------------------------------------ */
  /* home                                                                  */
  /* ------------------------------------------------------------------ */
  function homeView() {
    var f = state.filters;
    var total = DATA.resources.length;
    var examNums = examCounts();
    var cards = '';
    var indexRows = ['cet4', 'cet6', 'postgraduate'].map(function (exam) {
      var ex = DATA.exams[exam];
      return '<button type="button" class="index-exam-row" data-action="index-exam" data-exam="' + exam + '">' +
        '<span class="index-exam-code">' + esc(ex.code) + '</span><span class="index-exam-name">' + esc(ex.label) + '</span>' +
        '<span class="index-exam-count">' + pad2(examNums[exam] || 0) + '</span>' + icon('arrowUpRight') + '</button>';
    }).join('');
    var quick = DATA.quickSearches.map(function (q) {
      return '<button type="button" class="quick-tag" data-action="quick-search" data-q="' + esc(q) + '">' + esc(q) + '</button>';
    }).join('');
    return '<div class="home-page">' +
      '<div class="container">' +
        '<section class="hero" aria-labelledby="home-heading">' +
          '<div class="hero-copy">' +
            '<div class="eyebrow tnum"><span>2026 备考资料索引</span><span class="dot" aria-hidden="true"></span><span class="muted">共 ' + total + ' 份 · 覆盖 ' + (DATA.typeOrder.length - 1) + ' 类资料</span></div>' +
            '<h1 class="hero-title" id="home-heading"><span class="line">把要考的，</span><span class="line">整理成一份<span class="mark">能刷完的清单</span>。</span></h1>' +
            '<p class="hero-lead">四六级与考研复习资料，按考试板块、科目和资料类型整理好。选中需要的，收进你的复习清单。</p>' +
            '<div class="search-box" role="search">' + icon('search', 'icon search-icon') +
              '<input id="search-input" class="search-input" type="search" name="q" placeholder="搜索资料标题或关键词" value="' + esc(f.keyword) + '" autocomplete="off" aria-label="搜索资料标题或关键词">' +
              '<button type="button" class="search-clear" id="search-clear" data-action="clear-search" aria-label="清空搜索" ' + (f.keyword ? '' : 'hidden') + '>' + icon('x', 'icon-sm') + '</button>' +
              '<span class="search-key" aria-hidden="true">/</span>' +
            '</div>' +
            '<div class="quick-tags"><span class="quick-label">试试搜：</span>' + quick + '</div>' +
            '<div class="hero-actions"><a class="cta-outline" href="#/study">' + icon('sparkles', 'icon-sm') + '进入学习模式：资料问答 · 作文批改 · 翻译润色</a></div>' +
          '</div>' +
          '<aside class="hero-aside" aria-label="备考索引卡">' +
            '<div class="index-card">' +
              '<div class="index-card-head"><div><div class="index-card-kicker">2026 资料总览</div><div class="index-card-title">备考索引卡</div></div><span class="verified-badge">目录已校对</span></div>' +
              '<div class="index-stats"><div class="index-stat"><div class="index-stat-num">' + total + '</div><div class="index-stat-label">份资料</div></div><div class="index-stat"><div class="index-stat-num">3</div><div class="index-stat-label">大板块</div></div><div class="index-stat"><div class="index-stat-num">' + (DATA.typeOrder.length - 1) + '</div><div class="index-stat-label">类资料</div></div></div>' +
              '<div class="index-exam-list">' + indexRows + '</div>' +
            '</div>' +
          '</aside>' +
        '</section>' +
        '<div id="home-results">' + resultsAreaHtml() + '</div>' +
      '</div>' +
    '</div>';
  }
  function resultsAreaHtml() {
    var f = state.filters;
    normalizeFilters();
    var examNums = examCounts();
    var typeNums = typeCounts();
    var list = filteredResources();
    var examTabs = DATA.examOrder.map(function (exam) {
      return '<button type="button" class="tab-pill' + (f.exam === exam ? ' is-active' : '') + '" data-action="set-exam" data-exam="' + exam + '">' +
        esc(DATA.exams[exam].label) + '<span class="tab-count">' + examNums[exam] + '</span></button>';
    }).join('');
    var subjects = allowedSubjects(f.exam).map(function (s) {
      return '<option value="' + s + '"' + (f.subject === s ? ' selected' : '') + '>' + esc(DATA.subjects[s].label) + '</option>';
    }).join('');
    var typeChips = DATA.typeOrder.map(function (type) {
      var label = type === 'all' ? '全部类型' : DATA.types[type].label;
      return '<button type="button" class="chip' + (f.type === type ? ' is-active' : '') + '" data-action="set-type" data-type="' + type + '">' +
        esc(label) + '<span class="chip-count">' + typeNums[type] + '</span></button>';
    }).join('');
    var body;
    if (list.length) {
      body = '<div class="results-grid">' + list.map(resourceCard).join('') + '</div>';
    } else {
      body = '<div class="empty-state"><div class="empty-icon">' + icon('search', 'icon-lg') + '</div>' +
        '<div class="empty-title">没有找到匹配的资料</div>' +
        '<div class="empty-desc">试试换一个关键词，或把考试板块、科目、资料类型切回“全部”。当前共收录 ' + DATA.resources.length + ' 份资料。</div>' +
        '<div class="empty-actions"><button type="button" class="btn btn-primary btn-sm" data-action="reset-filters">清空筛选条件</button></div></div>';
    }
    return '<section class="index-section" id="index-section" aria-labelledby="index-heading">' +
      '<div class="section-head"><div><div class="section-kicker eyebrow">按考试、科目与类型查找</div><h2 class="section-title" id="index-heading">资料索引</h2></div>' +
      '<div class="section-count">共找到 <strong>' + list.length + '</strong> 份资料</div></div>' +
      '<div class="exam-tabs" role="tablist" aria-label="按考试板块筛选">' + examTabs + '</div>' +
      '<div class="filter-card">' +
        '<div class="filter-head"><div class="filter-head-left">' + icon('sliders', 'icon') + '<div><div class="filter-label">资料类型</div><div class="filter-note">可叠加考试板块与科目筛选</div></div></div>' +
        '<div class="filter-subject"><label for="subject-select">科目</label><div class="select-wrap"><select id="subject-select" class="select" data-role="subject-select" aria-label="按科目筛选">' + subjects + '</select></div></div></div>' +
        '<div class="filter-divider"></div>' +
        '<div class="type-chips" role="group" aria-label="按资料类型筛选">' + typeChips + '</div>' +
      '</div>' +
      body +
      '</section>';
  }
  function syncSearchUI() {
    var input = document.getElementById('search-input');
    var clear = document.getElementById('search-clear');
    if (input) input.value = state.filters.keyword;
    if (clear) clear.hidden = !state.filters.keyword;
  }
  function updateHomeResults() {
    var container = document.getElementById('home-results');
    if (!container) return;
    container.innerHTML = resultsAreaHtml();
  }
  function focusSearch() {
    var input = document.getElementById('search-input');
    if (input) { input.focus(); input.select && input.select(); }
  }

  /* ------------------------------------------------------------------ */
  /* favorites                                                             */
  /* ------------------------------------------------------------------ */
  function favoritesView() {
    var list = DATA.resources.filter(function (r) { return state.favorites.indexOf(r.id) >= 0; });
    var body;
    if (list.length) {
      body = '<div class="results-grid" style="margin-top:22px">' + list.map(resourceCard).join('') + '</div>';
    } else {
      body = '<div class="empty-state"><div class="empty-icon">' + icon('bookmark', 'icon-lg') + '</div>' +
        '<div class="empty-title">还没有收藏资料</div>' +
        '<div class="empty-desc">在资料库里把需要的资料点一下“收藏”，它们就会出现在这里，方便集中复习。</div>' +
        '<div class="empty-actions"><a class="btn btn-primary btn-sm" href="#/">' + icon('book', 'icon-sm') + '去资料库挑资料</a></div></div>';
    }
    return '<div class="page"><div class="container">' +
      '<section class="page-hero"><div><div class="eyebrow"><span>复习清单</span><span class="dot" aria-hidden="true"></span><span class="muted">保存在当前浏览器</span></div>' +
      '<h1 class="page-title">我的收藏</h1><p class="page-lead">把需要的资料收进清单，按考试板块集中复习；收藏记录只保存在当前浏览器，换设备不会同步。</p></div>' +
      '<div class="page-actions"><span class="count-chip">' + icon('bookmark', 'icon-sm') + '已收藏 <strong>' + list.length + '</strong> 份</span>' +
      (list.length ? '<a class="btn btn-outline btn-sm" href="#/">' + icon('book', 'icon-sm') + '继续浏览资料</a>' : '') + '</div></section>' +
      body +
      '</div></div>';
  }

  /* ------------------------------------------------------------------ */
  /* study view                                                            */
  /* ------------------------------------------------------------------ */
  var MODE_META = {
    qa: { label: '资料问答', icon: 'message', title: '问答结果', desc: '先检索内置资料，再依据资料片段作答', short: '问答' },
    essay: { label: '作文批改', icon: 'pen', title: '批改结果', desc: '生成预估得分、错误清单、优化建议与参考范文', short: '批改' },
    translation: { label: '翻译润色', icon: 'languages', title: '翻译润色结果', desc: '输出互译结果、润色译文与句式词汇亮点', short: '翻译' }
  };
  function currentStandard() {
    return DATA.essayStandards.find(function (s) { return s.key === state.study.standard; }) || DATA.essayStandards[0];
  }
  function charCountLabel(tab) {
    var len = (state.study.inputs[tab] || '').length;
    if (tab === 'qa') return len + '/500';
    if (tab === 'essay') return len + ' 字符 · ' + (String(state.study.inputs.essay || '').match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) || []).length + ' 词';
    return len + '/3000';
  }
  function qaFormHtml() {
    var val = state.study.inputs.qa;
    var samples = DATA.sampleQuestions.map(function (q) {
      return '<button type="button" class="sample-btn" data-action="sample" data-tab="qa" data-q="' + esc(q) + '">' + esc(q) + '</button>';
    }).join('');
    var busy = !!state.study.loading;
    return '<form class="panel" id="study-form" data-mode="qa" novalidate>' +
      '<div class="field-row"><div><div class="panel-label"><label for="qa-input">备考问题</label></div></div><span class="char-count" id="char-count">' + charCountLabel('qa') + '</span></div>' +
      '<textarea id="qa-input" class="textarea qa" data-input="qa" maxlength="500" placeholder="例如：四级听力怎样精听？考研英语一图画作文如何展开？" aria-label="备考问题">' + esc(val) + '</textarea>' +
      '<div class="sample-row"><span class="sample-label">试试问：</span>' + samples + '</div>' +
      '<div class="panel-footer"><p class="panel-note">回答只依据内置资料片段整理，下方会列出引用片段与资料来源。</p>' +
      '<div class="form-actions"><button type="submit" class="btn btn-primary" ' + (busy ? 'disabled' : '') + '>' + (busy ? '<span class="spinner" aria-hidden="true"></span>正在检索并回答' : icon('send', 'icon-sm') + '开始问答') + '</button></div></div>' +
      '</form>';
  }
  function essayFormHtml() {
    var val = state.study.inputs.essay;
    var std = currentStandard();
    var options = DATA.essayStandards.map(function (s) {
      return '<option value="' + s.key + '"' + (s.key === state.study.standard ? ' selected' : '') + '>' + esc(s.label) + ' · 满分 ' + s.maxScore + ' 分</option>';
    }).join('');
    var busy = !!state.study.loading;
    return '<form class="panel" id="study-form" data-mode="essay" novalidate>' +
      '<div class="essay-standard-row"><label for="essay-standard">批改标准</label><div class="select-wrap"><select id="essay-standard" class="select" data-role="essay-standard">' + options + '</select></div>' +
      '<span class="panel-help" id="essay-guidance">建议篇幅 ' + esc(std.wordGuidance) + '</span>' +
      '<span class="char-count" id="char-count" style="margin-left:auto">' + charCountLabel('essay') + '</span></div>' +
      '<textarea id="essay-input" class="textarea" data-input="essay" maxlength="5000" placeholder="把写好的英语作文粘贴到这里，建议包含完整段落。" aria-label="英语作文">' + esc(val) + '</textarea>' +
      '<div class="panel-footer"><p class="panel-note">使用 LanguageTool 检查语法与拼写，再结合篇幅、结构、词汇与衔接给出评分和修改建议。</p>' +
      '<div class="form-actions"><button type="button" class="btn btn-ghost btn-sm" data-action="clear-input" data-tab="essay">清空输入</button>' +
      '<button type="submit" class="btn btn-primary" ' + (busy ? 'disabled' : '') + '>' + (busy ? '<span class="spinner" aria-hidden="true"></span>正在批改' : icon('pen', 'icon-sm') + '开始批改') + '</button></div></div>' +
      '</form>';
  }
  function translationFormHtml() {
    var val = state.study.inputs.translation;
    var busy = !!state.study.loading;
    return '<form class="panel" id="study-form" data-mode="translation" novalidate>' +
      '<div class="field-row"><div><div class="panel-label"><label for="translation-input">原文</label></div></div><span class="char-count" id="char-count">' + charCountLabel('translation') + '</span></div>' +
      '<textarea id="translation-input" class="textarea" data-input="translation" maxlength="3000" placeholder="输入中文或英文内容，系统会自动识别方向并给出互译结果、润色译文与句式词汇亮点。" aria-label="翻译原文">' + esc(val) + '</textarea>' +
      '<div class="panel-footer"><p class="panel-note">输入中文自动译为英文，输入英文自动译为中文；使用 MyMemory 机器翻译，并给出表达整理与亮点说明。</p>' +
      '<div class="form-actions"><button type="submit" class="btn btn-primary" ' + (busy ? 'disabled' : '') + '>' + (busy ? '<span class="spinner" aria-hidden="true"></span>正在翻译润色' : icon('languages', 'icon-sm') + '开始翻译润色') + '</button></div></div>' +
      '</form>';
  }
  function placeholderResult(tab) {
    var meta = MODE_META[tab];
    var text = tab === 'qa' ? '输入问题后，会先从内置资料库中找出相关片段，再整理成带来源编号的回答；如果知识库里没有相关内容，会明确告诉你未检索到资料。' :
      tab === 'essay' ? '粘贴英语作文并选择批改标准后，会给出预估得分与切题度评价、语法拼写错误清单与修改、词汇句式优化建议，以及参考版本与写作提示。' :
      '输入中文会自动译为英文，输入英文会自动译为中文；完成翻译后，还会给出润色版本与句式词汇说明。';
    return '<div class="result-head"><div class="result-icon">' + icon(meta.icon, 'icon') + '</div><div><div class="result-title">' + meta.title + '</div><div class="result-desc">' + meta.desc + '</div></div></div>' +
      '<div class="result-body"><div class="result-placeholder">' + icon('info', 'icon') + '<p>' + text + '</p></div></div>';
  }
  function qaResultHtml(result) {
    var title = MODE_META.qa.title;
    var desc = result.question ? '问题：' + esc(result.question) : MODE_META.qa.desc;
    var citations = '';
    if (result.citations && result.citations.length) {
      citations = '<section class="citation-section" aria-label="引用片段与资料来源"><div class="citation-title"><span class="citation-title-icon">' + icon('quote', 'icon-sm') + '</span>引用片段与资料来源</div><ul class="citation-list">' +
        result.citations.map(function (c) {
          return '<li class="citation-card"><span class="citation-num">[' + c.index + ']</span><div class="citation-body"><div class="citation-title-text">《' + esc(c.title) + '》</div>' +
            '<div class="citation-meta"><span class="pill">来源 · ' + esc(c.source) + '</span><span>' + esc(c.subject) + '</span><span aria-hidden="true">/</span><span>' + esc(c.type) + '</span></div>' +
            '<p class="citation-snippet">' + esc(c.snippet) + '</p></div></li>';
        }).join('') + '</ul></section>';
    }
    return '<div class="result-head"><div class="result-icon">' + icon('message', 'icon') + '</div><div><div class="result-title">' + title + '</div><div class="result-desc">' + desc + '</div></div></div>' +
      '<div class="result-body"><div class="qa-answer">' + result.answerHtml + '</div>' + citations + '</div>' +
      '<div class="result-meta-row"><span class="pill pill-outline">' + icon('search', 'icon-sm') + '内置资料检索</span><span class="pill pill-outline">带来源编号</span></div>';
  }
  function essayResultHtml(result) {
    var secs = result.sections || {};
    var defs = [
      { key: 'score', title: '预估得分与切题度', desc: '按所选考试标准预估分数，并判断作文是否扣题', icon: 'target' },
      { key: 'errors', title: '语法拼写错误清单与修改', desc: '逐条指出语法、拼写、标点与搭配问题及修改', icon: 'alert' },
      { key: 'optimization', title: '词汇句式优化建议', desc: '给出可替换的词汇、句式与衔接升级方案', icon: 'sparkles' },
      { key: 'sample', title: '参考范文', desc: '基于原文修订的参考版本与写作提示', icon: 'file' }
    ];
    return '<div class="result-head"><div class="result-icon">' + icon('pen', 'icon') + '</div><div><div class="result-title">批改结果</div><div class="result-desc">批改标准：' + esc(result.standardLabel) + ' · 满分 ' + result.maxScore + ' 分 · 建议篇幅 ' + esc(result.wordGuidance) + '</div></div></div>' +
      '<div class="result-body"><div class="essay-sections">' +
      defs.map(function (d) {
        return '<section class="essay-section"><div class="essay-section-head"><span class="essay-section-icon">' + icon(d.icon, 'icon-sm') + '</span><div><div class="essay-section-title">' + d.title + '</div><div class="essay-section-desc">' + d.desc + '</div></div></div><div class="essay-section-body">' + (secs[d.key] || '') + '</div></section>';
      }).join('') + '</div></div>' +
      '<div class="result-meta-row"><span class="pill pill-outline">' + icon('shield', 'icon-sm') + 'LanguageTool 语法检查</span><span class="pill pill-outline">规则评分与表达建议</span></div>';
  }
  function translationResultHtml(result) {
    var t = result;
    return '<div class="result-head"><div class="result-icon">' + icon('languages', 'icon') + '</div><div><div class="result-title">翻译润色结果</div><div class="result-desc">检测方向：' + esc(t.directionLabel) + ' · 基于 MyMemory 机器翻译</div></div></div>' +
      '<div class="result-body"><div class="translation-blocks">' +
      '<div class="translation-block"><div class="translation-label">' + icon('languages', 'icon-sm') + '参考译文</div><div class="translation-text' + (t.targetLanguage === 'en' ? ' en' : '') + '">' + esc(t.translation) + '</div></div>' +
      '<div class="translation-block"><div class="translation-label">' + icon('sparkles', 'icon-sm') + '润色译文</div><div class="translation-text' + (t.targetLanguage === 'en' ? ' en' : '') + '">' + esc(t.polished) + '</div></div>' +
      '<div class="translation-block"><div class="translation-label">' + icon('quote', 'icon-sm') + '句式与词汇说明</div>' + t.highlights + '</div>' +
      '</div></div>' +
      '<div class="result-meta-row"><span class="pill pill-outline">' + icon('languages', 'icon-sm') + 'MyMemory 机器翻译</span><span class="pill pill-outline">表达整理</span></div>';
  }
  function resultPanelHtml(tab) {
    var meta = MODE_META[tab];
    var loading = state.study.loading === tab;
    var error = state.study.error;
    var result = state.study.results[tab];
    if (!loading && !error && !result) return '<section class="panel result-panel" id="result-panel" aria-live="polite">' + placeholderResult(tab) + '</section>';
    var inner;
    if (loading) {
      var label = tab === 'qa' ? '正在检索资料并整理回答…' : tab === 'essay' ? '正在检查语法并生成批改建议…' : '正在翻译并整理表达…';
      inner = '<div class="result-head"><div class="result-icon">' + icon(meta.icon, 'icon') + '</div><div><div class="result-title">' + meta.title + '</div><div class="result-desc">' + meta.desc + '</div></div></div>' +
        '<div class="result-body"><div class="result-loading"><span class="spinner" aria-hidden="true"></span>' + label + '</div></div>';
    } else if (error) {
      inner = '<div class="result-head"><div class="result-icon">' + icon('alert', 'icon') + '</div><div><div class="result-title">' + meta.title + '</div><div class="result-desc">' + meta.desc + '</div></div></div>' +
        '<div class="result-body"><div class="result-error">' + icon('alert', 'icon') + '<div><strong>处理失败</strong>' + esc(error) + '</div></div>' +
        '<div class="form-actions" style="margin-top:12px"><button type="button" class="btn btn-outline btn-sm" data-action="retry">' + icon('retry', 'icon-sm') + '重试</button></div></div>';
    } else if (tab === 'qa') {
      inner = qaResultHtml(result);
    } else if (tab === 'essay') {
      inner = essayResultHtml(result);
    } else {
      inner = translationResultHtml(result);
    }
    return '<section class="panel result-panel' + (!loading && result ? ' rise' : '') + '" id="result-panel" aria-live="polite">' + inner + '</section>';
  }
  function historyHtml() {
    var hist = state.study.history;
    var items;
    if (!hist.length) {
      items = '<div class="history-empty"><div class="history-empty-icon">' + icon('history', 'icon-lg') + '</div><div class="history-empty-title">还没有学习记录</div>' +
        '<div class="history-empty-desc">完成一次资料问答、作文批改或翻译润色后，会自动记在这里。</div></div>';
    } else {
      items = '<ul class="history-list">' + hist.map(function (entry) {
        var meta = MODE_META[entry.mode];
        var preview = entry.input.length > 64 ? entry.input.slice(0, 64).trim() + '…' : entry.input;
        return '<li class="history-entry"><button type="button" class="history-item' + (entry.id === state.study.activeId ? ' is-active' : '') + '" data-action="open-history" data-id="' + esc(entry.id) + '">' +
          '<span class="history-item-top"><span class="history-mode ' + entry.mode + '">' + meta.short + '</span><span class="history-time">' + formatTime(entry.createdAt) + '</span></span>' +
          '<span class="history-input">' + esc(preview) + '</span>' + icon('chevronRight', 'icon-sm history-chevron') + '</button>' +
          '<button type="button" class="history-delete" data-action="delete-history" data-id="' + esc(entry.id) + '" aria-label="删除这条记录">' + icon('trash', 'icon-sm') + '</button></li>';
      }).join('') + '</ul>';
    }
    return '<aside class="workspace-side" aria-label="会话历史"><div class="history-card">' +
      '<div class="history-head"><div class="history-head-left"><span class="history-icon">' + icon('history', 'icon') + '</span><div><div class="history-title">会话历史</div><div class="history-meta">共 ' + hist.length + ' 条 · 自动保存在当前浏览器</div></div></div>' +
      '<button type="button" class="history-clear" data-action="clear-history" ' + (hist.length ? '' : 'disabled') + '>' + icon('trash', 'icon-sm') + '清空</button></div>' +
      items + '<div class="history-note">会话历史保存在当前浏览器；点击任意记录可以回看完整结果。</div></div></aside>';
  }
  function studyView() {
    var tab = state.study.tab;
    var busy = !!state.study.loading;
    var tabs = ['qa', 'essay', 'translation'].map(function (key) {
      return '<button type="button" class="mode-tab' + (tab === key ? ' is-active' : '') + '" data-action="switch-tab" data-tab="' + key + '" role="tab" aria-selected="' + (tab === key ? 'true' : 'false') + '"' + (busy ? ' disabled' : '') + '>' + icon(MODE_META[key].icon, 'icon') + MODE_META[key].label + '</button>';
    }).join('');
    var form = tab === 'qa' ? qaFormHtml() : tab === 'essay' ? essayFormHtml() : translationFormHtml();
    return '<div class="study-page"><div class="container">' +
      '<section class="hero study-hero" aria-labelledby="study-heading"><div class="hero-copy">' +
        '<div class="eyebrow tnum"><span>学习工作台</span><span class="dot" aria-hidden="true"></span><span class="muted">3 种模式 · 内置 ' + DATA.resources.length + ' 份资料</span></div>' +
        '<h1 class="hero-title" id="study-heading"><span class="line">把问题、作文和翻译，</span><span class="line">都练成<span class="mark">能落笔的答案</span>。</span></h1>' +
        '<p class="hero-lead">资料问答会先检索内置资料并给出引用；作文批改结合语法检查与评分规则；翻译润色使用机器翻译并给出表达建议。结果自动记入会话历史。</p>' +
        '<div class="hero-actions"><a class="btn btn-primary" href="#/">' + icon('book', 'icon-sm') + '回资料库挑资料</a></div>' +
      '</div><aside class="hero-aside" aria-label="学习模式一览"><div class="mode-card">' +
        '<div class="mode-card-head"><div><div class="mode-card-kicker">学习模式一览</div><div class="mode-card-title">三种学习模式</div></div><span class="verified-badge">AI 辅助</span></div>' +
        '<div class="mode-stats"><div class="mode-stat"><div class="mode-stat-num">3</div><div class="mode-stat-label">种学习模式</div></div><div class="mode-stat"><div class="mode-stat-num">' + DATA.resources.length + '</div><div class="mode-stat-label">份内置资料</div></div><div class="mode-stat"><div class="mode-stat-num">AI</div><div class="mode-stat-label">智能辅助</div></div></div>' +
        '<ul class="mode-list"><li>资料问答：先检索资料，再依据片段整理回答并标注来源。</li><li>作文批改：语法检查、得分、错误、优化建议与参考版本逐项给出。</li><li>翻译润色：自动识别方向，给出参考译文、润色译文与表达说明。</li></ul>' +
      '</div></aside></section>' +
      '<section class="study-section" aria-labelledby="workspace-heading"><div class="section-head"><div><div class="section-kicker eyebrow">选择学习模式</div><h2 class="section-title" id="workspace-heading">学习工作台</h2></div></div>' +
      '<div class="workspace" id="workspace">' +
        '<div class="workspace-main"><div class="tabs-card" role="tablist" aria-label="选择学习模式">' + tabs + '</div>' +
        form + resultPanelHtml(tab) + '</div>' +
        historyHtml() +
      '</div></section></div></div>';
  }

  /* ------------------------------------------------------------------ */
  /* rendering & routing                                                   */
  /* ------------------------------------------------------------------ */
  function render() {
    normalizeFilters();
    setNavActive();
    updateFavCount();
    if (state.route === 'home') appEl.innerHTML = homeView();
    else if (state.route === 'favorites') appEl.innerHTML = favoritesView();
    else appEl.innerHTML = studyView();
  }
  function route() {
    var raw = location.hash.replace(/^#\/?/, '');
    var next = raw.indexOf('study') === 0 ? 'study' : raw.indexOf('favorites') === 0 ? 'favorites' : 'home';
    state.route = next;
    render();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  /* ------------------------------------------------------------------ */
  /* actions                                                               */
  /* ------------------------------------------------------------------ */
  function toggleFavorite(id) {
    var r = DATA.resources.find(function (x) { return x.id === id; });
    if (!r) return;
    var i = state.favorites.indexOf(id);
    if (i >= 0) state.favorites.splice(i, 1);
    else state.favorites.push(id);
    saveFavorites();
    updateFavCount();
    if (state.route === 'favorites') {
      render();
    } else {
      $all('[data-action="toggle-fav"][data-id="' + id.replace(/"/g, '\\"') + '"]').forEach(function (btn) {
        var active = state.favorites.indexOf(id) >= 0;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        btn.innerHTML = icon('star') + '<span>' + (active ? '已收藏' : '收藏') + '</span>';
        btn.setAttribute('aria-label', (active ? '取消收藏' : '收藏') + '《' + r.title + '》');
      });
    }
    showToast(state.favorites.indexOf(id) >= 0 ? '已收藏《' + r.title + '》' : '已取消收藏《' + r.title + '》');
  }
  function switchTab(tab) {
    if (state.study.loading) return;
    if (['qa', 'essay', 'translation'].indexOf(tab) < 0) return;
    state.study.tab = tab;
    state.study.error = null;
    state.study.activeId = null;
    render();
  }
  function updateCharCount() {
    var tab = state.study.tab;
    var el = document.getElementById('char-count');
    if (el) el.textContent = charCountLabel(tab);
  }
  function clearInput(tab) {
    state.study.inputs[tab] = '';
    var ta = document.querySelector('[data-input="' + tab + '"]');
    if (ta) { ta.value = ''; ta.focus(); }
    updateCharCount();
  }
  function applySample(q) {
    state.study.inputs.qa = q;
    var ta = document.getElementById('qa-input');
    if (ta) { ta.value = q; ta.focus(); }
    updateCharCount();
  }
  function focusResult() {
    var el = document.getElementById('result-panel') || document.getElementById('workspace');
    if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  async function handleStudySubmit() {
    var tab = state.study.tab;
    if (state.study.loading) return;
    var input = (state.study.inputs[tab] || '').trim();
    if (tab === 'qa') {
      if (!input) { showToast('请先输入要问的问题'); var qa = document.getElementById('qa-input'); if (qa) qa.focus(); return; }
      if (input.length > 500) { showToast('问题请控制在 500 字以内'); return; }
    } else if (tab === 'essay') {
      if (input.length < 20) { showToast('请粘贴至少 20 个字符的英语作文'); var e = document.getElementById('essay-input'); if (e) e.focus(); return; }
      if (input.length > 5000) { showToast('作文内容请控制在 5000 字符以内'); return; }
    } else if (tab === 'translation') {
      if (!input) { showToast('请输入需要翻译的内容'); var t = document.getElementById('translation-input'); if (t) t.focus(); return; }
      if (input.length > 3000) { showToast('翻译内容请控制在 3000 字符以内'); return; }
    }
    state.study.error = null;
    state.study.loading = tab;
    state.study.activeId = null;
    render();
    var capturedTab = tab;
    try {
      var result;
      if (tab === 'qa') {
        result = await AI.answerQuestion(input);
        result.question = input;
      } else if (tab === 'essay') {
        result = await AI.analyzeEssay(input, state.study.standard);
      } else {
        result = await AI.translateAndPolish(input);
      }
      state.study.results[capturedTab] = result;
      var entry = { id: uid(), mode: capturedTab, input: input, createdAt: Date.now(), result: result };
      state.study.history.unshift(entry);
      state.study.history = state.study.history.slice(0, 40);
      state.study.activeId = entry.id;
      saveHistory();
    } catch (err) {
      state.study.error = (err && err.message) ? err.message : '处理失败，请稍后重试。';
    } finally {
      state.study.loading = null;
      render();
      setTimeout(focusResult, 120);
    }
  }
  function openHistory(id) {
    var entry = state.study.history.find(function (x) { return x.id === id; });
    if (!entry) return;
    state.study.tab = entry.mode;
    state.study.inputs[entry.mode] = entry.input;
    state.study.results[entry.mode] = entry.result;
    state.study.error = null;
    state.study.loading = null;
    state.study.activeId = entry.id;
    if (entry.mode === 'essay') {
      var std = DATA.essayStandards.find(function (s) { return s.label === entry.result.standardLabel; });
      if (std) state.study.standard = std.key;
    }
    render();
    var workspace = document.getElementById('workspace');
    if (workspace && workspace.scrollIntoView) workspace.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function deleteHistory(id) {
    state.study.history = state.study.history.filter(function (x) { return x.id !== id; });
    if (state.study.activeId === id) state.study.activeId = null;
    saveHistory();
    render();
    showToast('已删除这条记录');
  }
  function clearHistory() {
    if (!state.study.history.length) return;
    if (!window.confirm('确定清空全部会话历史吗？清空后无法恢复。')) return;
    state.study.history = [];
    state.study.activeId = null;
    saveHistory();
    render();
    showToast('会话历史已清空');
  }

  /* ------------------------------------------------------------------ */
  /* event wiring                                                          */
  /* ------------------------------------------------------------------ */
  appEl.addEventListener('click', function (e) {
    var actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;
    var action = actionEl.getAttribute('data-action');
    if (action === 'toggle-fav') { toggleFavorite(actionEl.getAttribute('data-id')); return; }
    if (action === 'quick-search') {
      var q = actionEl.getAttribute('data-q') || '';
      state.filters.keyword = q;
      syncSearchUI();
      updateHomeResults();
      var idx = document.getElementById('index-section');
      if (idx) idx.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (action === 'clear-search') {
      state.filters.keyword = '';
      syncSearchUI();
      updateHomeResults();
      focusSearch();
      return;
    }
    if (action === 'index-exam') {
      var ex = actionEl.getAttribute('data-exam');
      state.filters.exam = ex;
      state.filters.subject = 'all';
      state.filters.type = 'all';
      state.filters.keyword = '';
      syncSearchUI();
      updateHomeResults();
      var index = document.getElementById('index-section');
      if (index) index.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (action === 'set-exam') {
      state.filters.exam = actionEl.getAttribute('data-exam');
      state.filters.subject = 'all';
      normalizeFilters();
      updateHomeResults();
      return;
    }
    if (action === 'set-type') {
      state.filters.type = actionEl.getAttribute('data-type');
      updateHomeResults();
      return;
    }
    if (action === 'reset-filters') {
      state.filters = { exam: 'all', subject: 'all', type: 'all', keyword: '' };
      syncSearchUI();
      updateHomeResults();
      return;
    }
    if (action === 'switch-tab') { switchTab(actionEl.getAttribute('data-tab')); return; }
    if (action === 'sample') { applySample(actionEl.getAttribute('data-q') || ''); return; }
    if (action === 'clear-input') { clearInput(actionEl.getAttribute('data-tab')); return; }
    if (action === 'open-history') { openHistory(actionEl.getAttribute('data-id')); return; }
    if (action === 'delete-history') { e.stopPropagation(); deleteHistory(actionEl.getAttribute('data-id')); return; }
    if (action === 'clear-history') { clearHistory(); return; }
    if (action === 'retry') { handleStudySubmit(); return; }
  });
  appEl.addEventListener('input', function (e) {
    var t = e.target;
    if (t && t.id === 'search-input') {
      state.filters.keyword = t.value;
      var clear = document.getElementById('search-clear');
      if (clear) clear.hidden = !t.value;
      updateHomeResults();
      return;
    }
    var kind = t && t.getAttribute('data-input');
    if (kind && ['qa', 'essay', 'translation'].indexOf(kind) >= 0) {
      state.study.inputs[kind] = t.value;
      updateCharCount();
    }
  });
  appEl.addEventListener('change', function (e) {
    var t = e.target;
    if (!t) return;
    if (t.getAttribute('data-role') === 'subject-select') {
      state.filters.subject = t.value;
      updateHomeResults();
    } else if (t.getAttribute('data-role') === 'essay-standard') {
      state.study.standard = t.value;
      var guidance = document.getElementById('essay-guidance');
      var std = currentStandard();
      if (guidance) guidance.textContent = '建议篇幅 ' + std.wordGuidance;
    }
  });
  appEl.addEventListener('submit', function (e) {
    if (e.target && e.target.id === 'study-form') {
      e.preventDefault();
      handleStudySubmit();
    }
  });
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-nav]');
    if (el) { /* hash navigation handled by router */ }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      var tag = (e.target && e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable)) return;
      if (state.route === 'home') { e.preventDefault(); focusSearch(); }
    }
    if (e.key === 'Escape') {
      var active = document.activeElement;
      if (active && active.id === 'search-input') { active.blur(); }
    }
  });
  window.addEventListener('hashchange', route);
  // initial
  route();
})();
