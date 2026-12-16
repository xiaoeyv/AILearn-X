/* 数据加载：fetch 优先，失败或 file:// 时回退 data/bundle.js */
(function (global) {
  var Academy = global.Academy = global.Academy || {};
  var cache = null;
  var loading = null;

  function fetchJson(url) {
    return fetch(url, { cache: 'no-store' }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + url);
      return res.json();
    });
  }

  function loadBundle() {
    return new Promise(function (resolve) {
      if (global.__ALX_BUNDLE__) { resolve(global.__ALX_BUNDLE__); return; }
      var s = document.createElement('script');
      s.src = 'data/bundle.js';
      s.onload = function () { resolve(global.__ALX_BUNDLE__ || null); };
      s.onerror = function () { resolve(null); };
      document.head.appendChild(s);
    });
  }

  function validBundle(b) {
    return !!(b && b.manifest && Array.isArray(b.manifest.modules) && b.manifest.modules.length && b.modules && typeof b.modules === 'object');
  }

  function normalize(manifest, moduleMap, source) {
    var modules = (manifest.modules || []).map(function (m) {
      var raw = moduleMap[m.id];
      var courses = raw && Array.isArray(raw.courses) ? raw.courses : [];
      return Object.assign({}, m, { courses: courses, courseCount: courses.length });
    }).sort(function (a, b) { return (a.order || 0) - (b.order || 0); });

    var courses = [], byId = new Map(), moduleById = new Map();
    modules.forEach(function (m) {
      moduleById.set(m.id, m);
      m.courses.forEach(function (c, i) {
        if (!c || typeof c.id !== 'string') return;
        var course = Object.assign({}, c, {
          _module: m,
          moduleTitle: m.title || '',
          moduleTitleZh: m.title_zh || '',
          moduleAccent: m.accent || '#A75B14',
          orderInModule: i
        });
        courses.push(course);
        byId.set(c.id, course);
      });
    });
    return { manifest: manifest, modules: modules, courses: courses, byId: byId, moduleById: moduleById, source: source };
  }

  function load() {
    if (cache) return Promise.resolve(cache);
    if (loading) return loading;
    loading = (async function () {
      if (global.location.protocol !== 'file:') {
        try {
          var manifest = await fetchJson('data/manifest.json');
          if (!manifest || !Array.isArray(manifest.modules)) throw new Error('bad manifest');
          var raws = await Promise.all(manifest.modules.map(function (m) { return fetchJson(m.file); }));
          var map = {};
          manifest.modules.forEach(function (m, i) { map[m.id] = raws[i]; });
          // 任一模块文件缺失或结构不合法则整体回退
          var bad = manifest.modules.some(function (m) { var r = map[m.id]; return !r || !Array.isArray(r.courses); });
          if (bad) throw new Error('incomplete module data');
          cache = normalize(manifest, map, 'fetch');
          return cache;
        } catch (e) { /* 回退到 bundle */ }
      }
      var bundle = await loadBundle();
      if (!validBundle(bundle)) {
        var err = new Error('NO_DATA');
        err.code = 'NO_DATA';
        throw err;
      }
      cache = normalize(bundle.manifest, bundle.modules, 'bundle');
      return cache;
    })();
    return loading;
  }

  Academy.data = { load: load, reset: function () { cache = null; loading = null; }, normalize: normalize };
})(window);
