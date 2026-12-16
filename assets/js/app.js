/* 应用入口：初始化、路由渲染与全部交互 */
(function (global) {
  var Academy = global.Academy = global.Academy || {};
  var util = Academy.util, store = Academy.store, views = Academy.views;
  var esc = util.escapeHtml;
  var data = null, index = [], currentRoute = null, currentView = null;
  var searchResults = [], selectedIndex = -1, previousFocus = null;
  var noteDebounced = null, noteCourseId = null;
  var cleanupFns = [];

  function viewEl() { return document.getElementById('view'); }
  function modalEl() { return document.getElementById('search-modal'); }
  function sidebarEl() { return document.getElementById('course-sidebar'); }
  function overlayEl() { return document.getElementById('drawer-overlay'); }
  function dotStyle(m) {
    var c = m && m.accent;
    return 'style="--module-accent:' + (/^#[0-9a-fA-F]{3,8}$/.test(c || '') ? c : '#A75B14') + '"';
  }
  function jumpTop() {
    var html = document.documentElement, old = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    global.scrollTo(0, 0);
    html.style.scrollBehavior = old;
  }
  function runCleanup() {
    cleanupFns.forEach(function (fn) { try { fn(); } catch (e) { /* 清理异常不影响渲染 */ } });
    cleanupFns = [];
  }
  function flushNote() {
    if (noteDebounced) { noteDebounced.cancel(); noteDebounced = null; }
    var ta = document.getElementById('note-input');
    if (ta && noteCourseId) {
      store.setNote(noteCourseId, ta.value);
      var st = document.getElementById('notes-status');
      if (st) { st.textContent = '已保存'; st.classList.add('is-saved'); }
    }
    noteCourseId = null;
  }

  /* ---------- 路由渲染 ---------- */
  function render(route, preserveScroll) {
    flushNote();
    runCleanup();
    currentRoute = route;
    closeSidebar();
    var result;
    if (route.name === 'home') result = views.home(data);
    else if (route.name === 'module') result = data.moduleById.has(route.id) ? views.module(data, data.moduleById.get(route.id)) : views.notFound(data, route);
    else if (route.name === 'course') result = data.byId.has(route.id) ? views.course(data, data.byId.get(route.id)) : views.notFound(data, route);
    else if (route.name === 'progress') result = views.progress(data);
    else result = views.notFound(data, route);
    currentView = result;

    var saved = global.scrollY;
    viewEl().innerHTML = result.html;
    var menuBtn = document.getElementById('menu-btn');
    if (menuBtn) menuBtn.hidden = !document.getElementById('course-sidebar');
    document.title = (result.title ? result.title + ' · ' : '') + (data.manifest.site.name || 'AILearn-X');
    util.qsa('.topnav a').forEach(function (a) {
      a.classList.toggle('is-active', a.getAttribute('data-nav') === route.name);
    });
    if (preserveScroll) {
      var html = document.documentElement, old = html.style.scrollBehavior;
      html.style.scrollBehavior = 'auto';
      global.scrollTo(0, saved);
      html.style.scrollBehavior = old;
    } else jumpTop();

    if (route.name === 'course' && data.byId.has(route.id)) setupCourse(route.id, result);
  }
  function rerender() { if (currentRoute) render(currentRoute, true); }

  /* ---------- 课程页：阅读进度、目录高亮、笔记 ---------- */
  function setupCourse(id, result) {
    var c = data.byId.get(id);
    store.touchRecent(id);
    var body = document.getElementById('article-body');
    var bar = document.getElementById('read-bar');
    var pct = document.getElementById('read-pct');
    var toc = (result.toc || []).map(function (t) { return { id: t.id, el: document.getElementById(t.id) }; }).filter(function (t) { return t.el; });
    var links = util.qsa('[data-toc]');
    var lastSaved = store.progressOf(id);
    var saveProgress = util.debounce(function (p) {
      if (Math.abs(p - lastSaved) < 0.02) return;
      lastSaved = p;
      store.touchRecent(id, p);
    }, 700);

    function update() {
      if (!body) return;
      var top = body.getBoundingClientRect().top + global.scrollY;
      var bottom = top + body.offsetHeight;
      var viewBottom = global.scrollY + global.innerHeight;
      var p = util.clamp((viewBottom - top) / Math.max(1, bottom - top + 160), 0, 1);
      var n = Math.round(p * 100);
      if (bar) bar.style.width = n + '%';
      if (pct) pct.textContent = n + '%';
      var pr = pct && pct.parentElement && pct.parentElement.nextElementSibling;
      if (pr && pr.getAttribute) pr.setAttribute('aria-valuenow', String(n));
      saveProgress(p);
      var active = '';
      var threshold = 60 + parseInt(getComputedStyle(document.documentElement).getPropertyValue('--topbar-h'), 10) || 120;
      toc.forEach(function (t) { if (t.el.getBoundingClientRect().top <= threshold + 20) active = t.id; });
      links.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('data-toc') === active); });
    }
    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      global.requestAnimationFrame(function () { ticking = false; update(); });
    }
    global.addEventListener('scroll', onScroll, { passive: true });
    global.addEventListener('resize', onScroll);
    cleanupFns.push(function () {
      global.removeEventListener('scroll', onScroll);
      global.removeEventListener('resize', onScroll);
      saveProgress.cancel();
      if (lastSaved !== undefined && body) {
        var top = body.getBoundingClientRect().top + global.scrollY;
        var p = util.clamp((global.scrollY + global.innerHeight - top) / Math.max(1, body.offsetHeight + 160), 0, 1);
        if (Math.abs(p - lastSaved) >= 0.02) store.touchRecent(id, p);
      }
    });
    update();

    var ta = document.getElementById('note-input');
    if (ta) {
      noteCourseId = id;
      var status = document.getElementById('notes-status');
      noteDebounced = util.debounce(function () {
        store.setNote(id, ta.value);
        if (status) { status.textContent = '已保存'; status.classList.add('is-saved'); }
      }, 600);
      var onInput = function () {
        if (status) { status.textContent = '保存中…'; status.classList.remove('is-saved'); }
        noteDebounced();
      };
      ta.addEventListener('input', onInput);
      cleanupFns.push(function () { ta.removeEventListener('input', onInput); });
    }
  }

  /* ---------- 搜索 ---------- */
  function renderSearchResults(q) {
    var box = document.getElementById('search-results');
    if (!box) return;
    var terms = String(q || '').toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (!terms.length) {
      searchResults = [];
      selectedIndex = -1;
      var picks = data.courses.filter(function (c) { return c.tier === 'flagship'; }).slice(0, 6);
      if (!picks.length) picks = data.courses.slice(0, 6);
      var html = '<div class="search-group-label">推荐课程</div>';
      html += picks.map(function (c, i) {
        return '<a class="search-result" role="option" aria-selected="false" data-result-index="' + i + '" href="#/course/' + esc(c.id) + '">' +
          '<div class="result-top"><span class="result-module"><span class="dot" ' + dotStyle(c._module) + '></span>' + esc(c._module.title_zh) + '</span><span class="result-sub">Flagship</span></div>' +
          '<div class="result-title">' + esc(c.title_zh) + '</div><div class="result-snippet">' + Academy.markdown.inline(c.summary || '') + '</div></a>';
      }).join('');
      html += '<div class="search-group-label">全部模块</div><div style="padding:4px 12px 10px;display:flex;gap:6px;flex-wrap:wrap">' +
        data.modules.map(function (m) { return '<a class="badge" href="#/module/' + esc(m.id) + '">' + esc(m.title_zh) + '</a>'; }).join('') + '</div>';
      box.innerHTML = html;
      searchResults = picks.map(function (c) { return c.id; });
      return;
    }
    var res = Academy.search.query(index, q, 40);
    searchResults = res.map(function (r) { return r.course.id; });
    selectedIndex = res.length ? 0 : -1;
    if (!res.length) { box.innerHTML = '<div class="search-empty">没有匹配的课程，试试更短的关键词、标签或模块名。</div>'; return; }
    box.innerHTML = res.map(function (r, i) {
      var c = r.course;
      return '<a class="search-result' + (i === 0 ? ' is-selected' : '') + '" role="option" aria-selected="' + (i === 0) + '" data-result-index="' + i + '" href="#/course/' + esc(c.id) + '">' +
        '<div class="result-top"><span class="result-module"><span class="dot" ' + dotStyle(c._module) + '></span>' + esc(c._module.title_zh) + '</span><span class="result-sub">' + esc(util.difficultyLabel(c.difficulty)) + '</span></div>' +
        '<div class="result-title">' + Academy.search.highlight(c.title_zh, r.terms) + ' <span class="dim" style="font-size:12px;font-weight:400">' + Academy.search.highlight(c.title, r.terms) + '</span></div>' +
        '<div class="result-snippet">' + r.snippet + '</div></a>';
    }).join('');
  }
  function setSelected(i) {
    var items = util.qsa('.search-result', document.getElementById('search-results'));
    if (!items.length) return;
    selectedIndex = (i + items.length) % items.length;
    items.forEach(function (el, k) { el.classList.toggle('is-selected', k === selectedIndex); el.setAttribute('aria-selected', String(k === selectedIndex)); });
    items[selectedIndex].scrollIntoView({ block: 'nearest' });
  }
  function openSearch() {
    var modal = modalEl();
    if (!modal.hidden) { document.getElementById('search-input').focus(); return; }
    previousFocus = document.activeElement;
    modal.hidden = false;
    var input = document.getElementById('search-input');
    input.value = '';
    renderSearchResults('');
    input.focus();
  }
  function closeSearch() {
    var modal = modalEl();
    if (modal.hidden) return;
    modal.hidden = true;
    if (previousFocus && previousFocus.focus) previousFocus.focus();
    previousFocus = null;
  }

  /* ---------- 抽屉 ---------- */
  function openSidebar() {
    var sb = sidebarEl(), ov = overlayEl();
    if (!sb) return;
    sb.classList.add('is-open');
    if (ov) ov.hidden = false;
    var btn = document.getElementById('menu-btn');
    if (btn) { btn.innerHTML = util.icon('x'); btn.setAttribute('aria-expanded', 'true'); btn.setAttribute('aria-label', '关闭课程导航'); }
  }
  function closeSidebar() {
    var sb = sidebarEl(), ov = overlayEl();
    if (sb) sb.classList.remove('is-open');
    if (ov) ov.hidden = true;
    var btn = document.getElementById('menu-btn');
    if (btn) { btn.innerHTML = util.icon('menu'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-label', '打开课程导航'); }
  }

  /* ---------- 交互委托 ---------- */
  function copyCode(btn) {
    var block = btn.closest('.code-block');
    var code = block && block.querySelector('pre code');
    if (!code) return;
    var text = code.textContent;
    function done(ok) { util.toast(ok ? '代码已复制到剪贴板' : '复制失败，请手动选择代码'); }
    if (global.navigator.clipboard && global.navigator.clipboard.writeText) {
      global.navigator.clipboard.writeText(text).then(function () { done(true); }, function () { legacyCopy(text, done); });
    } else legacyCopy(text, done);
  }
  function legacyCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    done(ok);
  }
  function onClick(e) {
    var toc = e.target.closest('[data-toc]');
    if (toc) {
      e.preventDefault();
      var target = document.getElementById(toc.getAttribute('data-toc'));
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    var el = e.target.closest('[data-action]');
    if (!el) return;
    var action = el.getAttribute('data-action');
    if (action === 'skip-link') { e.preventDefault(); viewEl().focus(); viewEl().scrollIntoView(); }
    else if (action === 'open-search') { e.preventDefault(); openSearch(); }
    else if (action === 'close-search') { e.preventDefault(); closeSearch(); }
    else if (action === 'toggle-theme') { store.cycleTheme(); }
    else if (action === 'toggle-sidebar') { sidebarEl() && sidebarEl().classList.contains('is-open') ? closeSidebar() : openSidebar(); }
    else if (action === 'close-sidebar') { closeSidebar(); }
    else if (action === 'bookmark') { store.toggleBookmark(el.getAttribute('data-id')); rerender(); }
    else if (action === 'complete') {
      var on = store.toggleComplete(el.getAttribute('data-id'));
      rerender();
      util.toast(on ? '已标记为完成' : '已取消完成标记');
    }
    else if (action === 'copy-code') { copyCode(el); }
    else if (action === 'retry-load') { e.preventDefault(); Academy.data.reset(); boot(); }
  }
  function onKeydown(e) {
    var modal = modalEl(), open = !modal.hidden;
    var tag = (e.target.tagName || '').toLowerCase();
    var typing = tag === 'input' || tag === 'textarea' || e.target.isContentEditable;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open ? closeSearch() : openSearch(); return; }
    if (e.key === '/' && !typing && !open) { e.preventDefault(); openSearch(); return; }
    if (e.key === 'Escape') {
      if (open) { e.preventDefault(); closeSearch(); }
      else closeSidebar();
      return;
    }
    if (!open) return;
    var input = document.getElementById('search-input');
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelected(selectedIndex + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSelected(selectedIndex < 0 ? -1 : selectedIndex - 1); }
    else if (e.key === 'Enter' && selectedIndex >= 0 && searchResults[selectedIndex]) {
      e.preventDefault();
      var id = searchResults[selectedIndex];
      closeSearch();
      Academy.router.go('/course/' + id);
    }
    else if (e.key === 'Tab') {
      var focusables = util.qsa('input, a[href], button:not([disabled])', modal);
      if (!focusables.length) return;
      var first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }
  function onSearchInput(e) { renderSearchResults(e.target.value); }

  function bindGlobal() {
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKeydown);
    document.getElementById('search-input').addEventListener('input', onSearchInput);
    // 搜索结果点击后关闭弹窗（hash 可能相同，需显式关闭）
    document.getElementById('search-results').addEventListener('click', function (e) {
      if (e.target.closest('.search-result') || e.target.closest('a[href^="#/module/"]')) closeSearch();
    });
  }

  function boot() {
    viewEl().innerHTML = views.loading().html;
    Academy.data.load().then(function (d) {
      data = d;
      index = Academy.search.build(d);
      var src = document.getElementById('footer-source');
      if (src) src.textContent = '数据来源：' + (d.source === 'fetch' ? '独立 JSON 文件' : '离线 bundle.js');
      Academy.router.start(function (route) { render(route, false); });
    }).catch(function (err) {
      viewEl().innerHTML = views.fatal(err).html;
      document.title = '数据加载失败 · AILearn-X';
    });
  }

  function init() {
    var warning = store.init();
    var mb = document.getElementById('menu-btn');
    if (mb) { mb.innerHTML = util.icon('menu'); mb.setAttribute('aria-label', '打开课程导航'); }
    bindGlobal();
    if (warning) util.toast(warning);
    boot();
  }
  Academy.app = { init: init, render: render, openSearch: openSearch, closeSearch: closeSearch, getData: function () { return data; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
