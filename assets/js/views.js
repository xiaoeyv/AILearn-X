/* 视图：全部返回 { html, title }，由 app.js 注入 #view */
(function (global) {
  var Academy = global.Academy = global.Academy || {};
  var util = Academy.util, store = Academy.store, md = Academy.markdown;
  var esc = util.escapeHtml, icon = util.icon;

  function accentStyle(m) {
    var c = m && m.accent;
    return 'style="--module-accent:' + (/^#[0-9a-fA-F]{3,8}$/.test(c || '') ? c : '#A75B14') + '"';
  }
  function moduleIcon(m) { return icon(m.icon || 'folder'); }
  function progressOfModule(m) {
    var total = m.courses.length, done = m.courses.filter(function (c) { return store.isCompleted(c.id); }).length;
    return { total: total, done: done, pct: total ? Math.round(done / total * 100) : 0 };
  }
  function validCompletedCount(data) {
    var n = 0;
    Object.keys(store.get().completed).forEach(function (id) { if (data.byId.has(id)) n++; });
    return n;
  }
  function breadcrumb(parts) {
    return '<nav class="breadcrumb" aria-label="面包屑">' + parts.map(function (p, i) {
      return (i ? '<span class="sep">/</span>' : '') + (p.href ? '<a href="' + esc(p.href) + '">' + esc(p.text) + '</a>' : '<span>' + esc(p.text) + '</span>');
    }).join('') + '</nav>';
  }
  function stateBox(iconName, title, paragraphs, actions) {
    return '<div class="page"><div class="state-box">' + icon(iconName, 'icon-lg') + '<h2>' + esc(title) + '</h2>' +
      paragraphs.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
      (actions ? '<div class="state-actions">' + actions + '</div>' : '') + '</div></div>';
  }
  function tierBadge(c) {
    return c.tier === 'flagship' ? '<span class="badge badge-flagship">' + icon('sparkle', 'icon-sm') + 'Flagship 深度课</span>' : '<span class="badge">Standard 标准课</span>';
  }
  function timeBadge(c) { return '<span class="badge">' + icon('clock', 'icon-sm') + esc(util.formatMinutes(c.estimated_time)) + '</span>'; }
  function diffBadge(c) { return '<span class="badge">' + esc(util.difficultyLabel(c.difficulty)) + '</span>'; }
  function tagsHtml(c) {
    return '<span class="course-tags">' + (c.tags || []).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</span>';
  }
  function bookmarkBtn(c, compact) {
    var on = store.isBookmarked(c.id);
    return '<button type="button" class="' + (compact ? 'icon-btn' : 'btn') + (on ? ' is-active' : '') + '" data-action="bookmark" data-id="' + esc(c.id) + '" aria-pressed="' + on + '" aria-label="' + (on ? '取消收藏' : '收藏') + esc(c.title_zh) + '" title="' + (on ? '取消收藏' : '收藏') + '">' +
      icon('bookmark', 'icon-sm') + (compact ? '' : (on ? '已收藏' : '收藏')) + '</button>';
  }
  function completeBtn(c, compact) {
    var on = store.isCompleted(c.id);
    return '<button type="button" class="' + (compact ? 'icon-btn' : 'btn') + (on ? ' is-active' : '') + '" data-action="complete" data-id="' + esc(c.id) + '" aria-pressed="' + on + '" aria-label="' + (on ? '取消已完成' : '标记为已完成') + esc(c.title_zh) + '" title="' + (on ? '取消已完成' : '标记已完成') + '">' +
      icon('check', 'icon-sm') + (compact ? '' : (on ? '已完成' : '标记完成')) + '</button>';
  }

  /* ---------- 首页 ---------- */
  function home(data) {
    var total = data.courses.length;
    var done = validCompletedCount(data);
    var pct = total ? Math.round(done / total * 100) : 0;
    var flagships = data.courses.filter(function (c) { return c.tier === 'flagship'; }).length;
    var recent = store.recent().filter(function (r) { return data.byId.has(r.courseId); });
    var firstRecent = recent.length ? recent[0].courseId : (data.courses.length ? data.courses[0].id : null);
    var bookmarks = store.bookmarks().filter(function (id) { return data.byId.has(id); });

    var html = '<div class="page">';
    html += '<section class="hero">';
    html += '<div class="hero-eyebrow">' + icon('sparkle', 'icon-sm') + esc(data.manifest.site.tagline || '从第一性原理，到生产级 AI 系统') + '</div>';
    html += '<h1>把 AI 系统<br>拆到能自己讲清楚为止。</h1>';
    html += '<p class="hero-desc">' + esc(data.manifest.site.description || '') + '</p>';
    html += '<div class="hero-actions">';
    if (firstRecent) html += '<a class="btn btn-primary" href="#/course/' + esc(firstRecent) + '">' + icon('book-open', 'icon-sm') + (recent.length ? '继续学习' : '开始学习') + '</a>';
    html += '<button type="button" class="btn" data-action="open-search">' + icon('search', 'icon-sm') + '搜索课程 <kbd>Ctrl K</kbd></button>';
    html += '<a class="btn btn-ghost" href="#/progress">学习进度' + icon('arrow-right', 'icon-sm') + '</a>';
    html += '</div>';
    html += '<div class="hero-stats">' +
      '<div class="stat"><div class="stat-value">' + total + '</div><div class="stat-label">门课程</div></div>' +
      '<div class="stat"><div class="stat-value">' + data.modules.length + '</div><div class="stat-label">个知识模块</div></div>' +
      '<div class="stat"><div class="stat-value">' + flagships + '</div><div class="stat-label">门深度示范课</div></div>' +
      '<div class="stat"><div class="stat-value">' + done + '</div><div class="stat-label">门已完成</div></div></div>';
    html += '<div class="overall"><div class="overall-head"><span>总体学习进度</span><strong>' + pct + '% · ' + done + ' / ' + total + '</strong></div>' +
      '<div class="progress progress-lg" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100" aria-label="总体学习进度"><i style="width:' + pct + '%"></i></div></div>';
    html += '</section>';

    html += '<section class="block" id="modules"><div class="section-head"><h2>八大知识模块</h2><span class="hint">按建议顺序学习，进度自动保存</span></div><div class="module-grid">';
    data.modules.forEach(function (m) {
      var p = progressOfModule(m);
      html += '<a class="module-card" href="#/module/' + esc(m.id) + '" ' + accentStyle(m) + '>' +
        '<div class="module-card-top"><span class="module-icon">' + moduleIcon(m) + '</span><span class="module-num">' + esc(m.number || '') + ' / ' + String(m.order || '').padStart(2, '0') + '</span></div>' +
        '<h3>' + esc(m.title_zh) + '</h3><div class="module-sub">' + esc(m.title) + '</div>' +
        '<p class="module-desc">' + esc(m.description || '') + '</p>' +
        '<div class="module-meta"><span>' + p.total + ' 门课程 · 已完成 ' + p.done + '</span><span>' + p.pct + '%</span></div>' +
        '<div class="progress"><i style="width:' + p.pct + '%"></i></div></a>';
    });
    html += '</div></section>';

    html += '<section class="block two-col">';
    html += '<div class="list-card"><h2>最近学习</h2>';
    if (!recent.length) html += '<div class="list-empty">还没有学习记录，从任意一门课程开始吧。</div>';
    recent.slice(0, 6).forEach(function (r) {
      var c = data.byId.get(r.courseId);
      html += '<a class="list-row" href="#/course/' + esc(c.id) + '"><span class="dot" ' + accentStyle(c._module) + '></span>' +
        '<span class="list-row-main"><span class="list-row-title">' + esc(c.title_zh) + '</span><span class="list-row-sub">' + esc(c._module.title_zh) + ' · ' + esc(util.formatWhen(r.visitedAt)) + '</span></span>' +
        '<span class="list-row-progress"><span class="progress"><i style="width:' + Math.round((r.progress || 0) * 100) + '%"></i></span></span>' +
        icon('chevron-right', 'icon-sm') + '</a>';
    });
    html += '</div>';
    html += '<div class="list-card"><h2>我的收藏</h2>';
    if (!bookmarks.length) html += '<div class="list-empty">在课程页点击「收藏」，即可在这里快速回到该课。</div>';
    bookmarks.slice(0, 8).forEach(function (id) {
      var c = data.byId.get(id);
      html += '<a class="list-row" href="#/course/' + esc(c.id) + '">' + icon('bookmark', 'icon-sm') +
        '<span class="list-row-main"><span class="list-row-title">' + esc(c.title_zh) + '</span><span class="list-row-sub">' + esc(c._module.title_zh) + (store.isCompleted(c.id) ? ' · 已完成' : '') + '</span></span>' + icon('chevron-right', 'icon-sm') + '</a>';
    });
    html += '</div></section></div>';
    return { html: html, title: '首页' };
  }

  /* ---------- 模块页 ---------- */
  function modulePage(data, m) {
    var p = progressOfModule(m);
    var flagship = m.courses.filter(function (c) { return c.tier === 'flagship'; }).length;
    var minutes = m.courses.reduce(function (s, c) { return s + (Number(c.estimated_time) || 0); }, 0);
    var html = '<div class="page">';
    html += breadcrumb([{ text: '首页', href: '#/' }, { text: m.title_zh }]);
    html += '<section class="module-hero" ' + accentStyle(m) + '>' +
      '<div class="module-hero-top"><span class="module-icon">' + moduleIcon(m) + '</span><span>模块 ' + esc(m.number || '') + '</span><span class="sep">·</span><span>' + esc(m.title) + '</span></div>' +
      '<h1>' + esc(m.title_zh) + '</h1><div class="module-title-en">' + esc(m.title) + '</div>' +
      '<p class="module-desc">' + esc(m.description || '') + '</p>' +
      '<div class="module-outcome">' + icon('target', 'icon-sm') + '<span>学完你将能够：' + esc(m.outcome || '') + '</span></div>' +
      '<div class="module-facts">' +
      '<div class="fact"><span class="fact-value">' + p.total + '</span><span class="fact-label">门课程</span></div>' +
      '<div class="fact"><span class="fact-value">' + p.done + ' / ' + p.total + '</span><span class="fact-label">已完成</span></div>' +
      '<div class="fact"><span class="fact-value">' + flagship + '</span><span class="fact-label">深度示范课</span></div>' +
      '<div class="fact"><span class="fact-value">' + esc(util.formatMinutes(minutes)) + '</span><span class="fact-label">预计总时长</span></div>' +
      '<div class="fact"><span class="fact-value">' + p.pct + '%</span><span class="fact-label">模块进度</span></div></div>' +
      '<div class="progress progress-lg" style="margin-top:14px" role="progressbar" aria-valuenow="' + p.pct + '" aria-valuemin="0" aria-valuemax="100" aria-label="模块进度"><i style="width:' + p.pct + '%"></i></div></section>';

    html += '<div class="section-head"><h2>课程列表</h2><span class="hint">共 ' + p.total + ' 门 · 按建议顺序排列</span></div><div class="course-list">';
    m.courses.forEach(function (c, i) {
      var isDone = store.isCompleted(c.id);
      html += '<div class="course-row" ' + accentStyle(m) + '><div class="course-index">' + String(i + 1).padStart(2, '0') + '</div>' +
        '<div class="course-row-main"><div class="course-row-title"><a href="#/course/' + esc(c.id) + '">' + esc(c.title_zh) + '</a>' +
        (isDone ? '<span class="done-mark" title="已完成">' + icon('check', 'icon-sm') + '</span>' : '') + '</div>' +
        '<div class="course-row-sub">' + esc(c.title) + '</div>' +
        '<p class="course-row-summary">' + md.inline(c.summary || '') + '</p>' +
        '<div class="course-row-meta">' + tierBadge(c) + diffBadge(c) + timeBadge(c) + tagsHtml(c) + '</div></div>' +
        '<div class="course-row-actions">' + bookmarkBtn(c, true) + completeBtn(c, true) +
        '<a class="icon-btn" href="#/course/' + esc(c.id) + '" aria-label="阅读 ' + esc(c.title_zh) + '" title="阅读课程">' + icon('arrow-right', 'icon-sm') + '</a></div></div>';
    });
    html += '</div></div>';
    return { html: html, title: m.title_zh };
  }

  /* ---------- 课程页 ---------- */
  function coursePage(data, c) {
    var m = c._module;
    var idx = data.courses.findIndex(function (x) { return x.id === c.id; });
    var prev = idx > 0 ? data.courses[idx - 1] : null;
    var next = idx >= 0 && idx < data.courses.length - 1 ? data.courses[idx + 1] : null;
    var sections = c.sections || [];
    var toc = [];
    var body = '';

    sections.forEach(function (s, i) {
      var secId = 'sec-' + (i + 1);
      var r = md.render(s.content, secId, data.byId);
      toc.push({ id: secId, text: s.title || s.id || ('第 ' + (i + 1) + ' 节'), level: 2 });
      r.headings.forEach(function (h) { toc.push({ id: h.id, text: h.text, level: 3 }); });
      body += '<section class="section-block" id="' + esc(secId) + '"><h2 class="section-title"><span class="sec-num">' + String(i + 1).padStart(2, '0') + '</span>' + esc(s.title || s.id) + '</h2>' + r.html + '</section>';
    });

    function tocLinks(cls) {
      return toc.map(function (t) {
        return '<a class="' + cls + (t.level === 3 ? ' is-sub' : '') + '" href="#' + esc(t.id) + '" data-toc="' + esc(t.id) + '">' + md.inline(t.text) + '</a>';
      }).join('');
    }

    var html = '<div class="course-layout" ' + accentStyle(m) + '>';
    /* 左：导航树 */
    html += '<aside class="course-sidebar" id="course-sidebar" aria-label="课程导航"><div class="sidebar-inner">' +
      '<a class="sidebar-back" href="#/module/' + esc(m.id) + '">' + icon('chevron-left', 'icon-sm') + esc(m.title_zh) + ' · 模块概览</a>' +
      '<div class="sidebar-title">课程导航</div>';
    data.modules.forEach(function (mod) {
      var current = mod.id === m.id;
      html += '<div class="sidebar-group"><a class="sidebar-group-title" href="#/module/' + esc(mod.id) + '"><span class="dot" ' + accentStyle(mod) + '></span>' + esc(mod.title_zh) + '</a>';
      if (current) {
        mod.courses.forEach(function (mc, j) {
          html += '<a class="sidebar-link' + (mc.id === c.id ? ' is-current' : '') + (store.isCompleted(mc.id) ? ' is-done' : '') + '" href="#/course/' + esc(mc.id) + '"' + (mc.id === c.id ? ' aria-current="page"' : '') + '><span class="side-num">' + String(j + 1).padStart(2, '0') + '</span><span>' + esc(mc.title_zh) + '</span></a>';
        });
      }
      html += '</div>';
    });
    html += '</div></aside>';

    /* 中：正文 */
    html += '<article class="course-article"><div class="article-inner">';
    html += breadcrumb([{ text: '首页', href: '#/' }, { text: m.title_zh, href: '#/module/' + m.id }, { text: c.title_zh }]);
    html += '<header class="course-header"><div class="course-kicker"><span class="dot"></span>' + esc(m.title_zh) + ' · 第 ' + (c.orderInModule + 1) + ' / ' + m.courses.length + ' 课</div>' +
      '<h1 class="course-title">' + esc(c.title_zh) + '</h1><div class="course-subtitle">' + esc(c.title) + '</div>' +
      '<div class="meta-row">' + tierBadge(c) + diffBadge(c) + timeBadge(c) + tagsHtml(c) + '</div>' +
      '<div class="course-actions">' + bookmarkBtn(c) + completeBtn(c) + '<button type="button" class="btn btn-ghost" data-action="open-search">' + icon('search', 'icon-sm') + '搜索其他课程</button></div>' +
      '<p class="course-summary">' + md.inline(c.summary || '') + '</p></header>';

    if ((c.learning_objectives || []).length) {
      html += '<section class="objectives"><h2>' + icon('target', 'icon-sm') + '学习目标</h2><ul>' + c.learning_objectives.map(function (o) {
        return '<li>' + icon('check', 'icon-sm') + '<span>' + md.inline(o) + '</span></li>';
      }).join('') + '</ul></section>';
    }
    html += '<details class="toc-toggle"><summary>' + icon('list', 'icon-sm') + '本页目录（' + sections.length + ' 节）' + icon('chevron-down', 'icon-sm') + '</summary><div class="mobile-toc">' + tocLinks('') + '</div></details>';
    html += '<div class="article-body prose" id="article-body">' + body + '</div>';

    html += '<nav class="pager" aria-label="上一课 / 下一课">';
    html += prev ? '<a class="pager-link prev" href="#/course/' + esc(prev.id) + '"><span class="pager-label">' + icon('chevron-left', 'icon-sm') + ' 上一课</span><span class="pager-title">' + esc(prev.title_zh) + '</span></a>' : '<span class="pager-link prev pager-empty"><span class="pager-label">上一课</span><span class="pager-title">已是第一门课</span></span>';
    html += next ? '<a class="pager-link next" href="#/course/' + esc(next.id) + '"><span class="pager-label">下一课 ' + icon('chevron-right', 'icon-sm') + '</span><span class="pager-title">' + esc(next.title_zh) + '</span></a>' : '<span class="pager-link pager-empty next"><span class="pager-label">下一课</span><span class="pager-title">已是最后一门课</span></span>';
    html += '</nav>';

    var note = store.getNote(c.id);
    html += '<section class="notes-box" aria-label="个人笔记"><div class="notes-head"><h2>' + icon('note', 'icon-sm') + '个人笔记</h2><span class="notes-status" id="notes-status">' + (note ? '已保存' : '未保存') + '</span></div>' +
      '<textarea class="notes-area" id="note-input" data-course-id="' + esc(c.id) + '" placeholder="记录推导、疑问或自己的理解…（自动保存到此浏览器）" aria-label="课程个人笔记">' + esc(note) + '</textarea>' +
      '<p class="notes-hint">内容仅保存在本地 LocalStorage，不会上传；输入后自动保存。</p></section>';

    if ((c.references || []).length) {
      html += '<section class="refs"><h2>参考资料</h2>';
      c.references.forEach(function (ref) {
        var url = /^https?:\/\//i.test(ref.url || '') ? ref.url : '';
        html += '<div class="ref-item"><span class="ref-kind">' + esc(ref.kind || 'docs') + '</span><div class="ref-main">' +
          '<div class="ref-title">' + (url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(ref.title) + icon('external', 'icon-sm') + '</a>' : esc(ref.title)) + '</div>' +
          (ref.note ? '<p class="ref-note">' + md.inline(ref.note) + '</p>' : '') + '</div></div>';
      });
      html += '</section>';
    }
    html += '</div></article>';

    /* 右：目录与阅读进度 */
    var read = Math.round(store.progressOf(c.id) * 100);
    html += '<aside class="course-toc" aria-label="本页目录与阅读进度"><div class="toc-inner">' +
      '<div class="toc-title">本页目录</div><nav class="toc-list">' + tocLinks('toc-link') + '</nav>' +
      '<div class="read-progress"><div class="read-progress-head"><span>阅读进度</span><strong id="read-pct">' + read + '%</strong></div>' +
      '<div class="progress" role="progressbar" aria-valuenow="' + read + '" aria-valuemin="0" aria-valuemax="100" aria-label="阅读进度"><i id="read-bar" style="width:' + read + '%"></i></div></div>' +
      '<p class="toc-hint">快捷键：Ctrl/Cmd + K 或 / 搜索 · Esc 关闭 · 深色模式在右上角切换。</p></div></aside>';
    html += '</div>';
    return { html: html, title: c.title_zh, toc: toc };
  }

  /* ---------- 进度总览 ---------- */
  function progressPage(data) {
    var total = data.courses.length, done = validCompletedCount(data);
    var pct = total ? Math.round(done / total * 100) : 0;
    var html = '<div class="page">';
    html += breadcrumb([{ text: '首页', href: '#/' }, { text: '学习进度' }]);
    html += '<div class="section-head"><h1 style="font-size:26px">学习进度总览</h1><span class="hint">状态仅保存在此浏览器</span></div>';
    html += '<div class="overall"><div class="overall-head"><span>全部课程 · ' + done + ' / ' + total + '</span><strong>' + done + ' 门已完成 · ' + pct + '%</strong></div><div class="progress progress-lg" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100" aria-label="总进度"><i style="width:' + pct + '%"></i></div></div>';
    html += '<div class="progress-overview"><div class="stat"><div class="stat-value">' + store.bookmarks().filter(function (id) { return data.byId.has(id); }).length + '</div><div class="stat-label">收藏课程</div></div>' +
      '<div class="stat"><div class="stat-value">' + store.noteCount() + '</div><div class="stat-label">条个人笔记</div></div>' +
      '<div class="stat"><div class="stat-value">' + store.recent().filter(function (r) { return data.byId.has(r.courseId); }).length + '</div><div class="stat-label">最近学习</div></div></div>';
    data.modules.forEach(function (m) {
      var p = progressOfModule(m);
      html += '<section class="progress-module" ' + accentStyle(m) + '><div class="progress-module-head"><span class="dot"></span><h2>' + esc(m.title_zh) + '</h2><span class="count">' + p.done + ' / ' + p.total + ' 已完成</span></div>';
      m.courses.forEach(function (c) {
        var rp = Math.round(store.progressOf(c.id) * 100), isDone = store.isCompleted(c.id);
        html += '<a class="progress-row" href="#/course/' + esc(c.id) + '"><span class="pr-title">' + esc(c.title_zh) + '</span>' +
          '<span class="progress"><i style="width:' + rp + '%"></i></span>' +
          '<span class="pr-state' + (isDone ? ' is-done' : '') + '">' + (isDone ? '已完成' : rp ? '阅读 ' + rp + '%' : '未开始') + '</span></a>';
      });
      html += '</section>';
    });
    html += '</div>';
    return { html: html, title: '学习进度' };
  }

  function notFound(data, route) {
    var links = data.modules.map(function (m) { return '<a class="badge" href="#/module/' + esc(m.id) + '">' + esc(m.title_zh) + '</a>'; }).join(' ');
    var actions = '<a class="btn btn-primary" href="#/">返回首页</a><button type="button" class="btn" data-action="open-search">搜索课程</button>';
    return {
      html: '<div class="page">' + stateBox('alert', '页面不存在', ['没有找到与 ' + (route.path || '') + ' 对应的页面或课程 ID。', '可以返回首页、使用搜索，或从下面的模块入口继续。'],
        actions) + '<div class="state-actions" style="margin-top:18px;gap:8px">' + links + '</div></div>',
      title: '页面不存在'
    };
  }
  function loading() {
    return { html: '<div class="page"><div class="state-box"><h2>正在加载课程数据…</h2><p>优先读取独立 JSON 文件，不可用时回退离线 bundle。</p><div class="skeleton" style="height:10px;max-width:420px;margin:20px auto 0"></div></div></div>', title: '加载中' };
  }
  function fatal(err) {
    var isFile = global.location.protocol === 'file:';
    var lines = ['课程数据未能加载，页面无法展示内容。'];
    if (isFile) lines.push('当前通过 file:// 打开，浏览器禁止读取本地 JSON。请在项目目录运行 node scripts/build-bundle.mjs 生成 data/bundle.js 后刷新。');
    else lines.push('请确认 data/manifest.json 与各模块 JSON 存在且完整，或运行 node scripts/build-bundle.mjs 生成离线数据后刷新。');
    if (err && err.message) lines.push('错误信息：' + err.message);
    return { html: '<div class="page">' + stateBox('alert', '数据加载失败', lines, '<button type="button" class="btn btn-primary" data-action="retry-load">重新加载</button><a class="btn" href="#/">返回首页</a>') + '</div>', title: '数据加载失败' };
  }

  Academy.views = {
    home: home, module: modulePage, course: coursePage, progress: progressPage,
    notFound: notFound, loading: loading, fatal: fatal
  };
})(window);
