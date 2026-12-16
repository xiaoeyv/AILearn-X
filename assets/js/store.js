/* 学习状态：唯一 LocalStorage 键 alx:v1:state，降级为内存状态不阻塞浏览 */
(function (global) {
  var Academy = global.Academy = global.Academy || {};
  var KEY = 'alx:v1:state';
  var listeners = new Set();
  var memoryOnly = false;
  var state = defaults();

  function defaults() {
    return { version: 1, completed: {}, bookmarks: [], notes: {}, recent: [], preferences: { theme: 'system' } };
  }
  function plainObject(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }
  function sanitize(o) {
    var s = defaults();
    s.completed = plainObject(o.completed) ? o.completed : {};
    s.bookmarks = Array.isArray(o.bookmarks) ? o.bookmarks.filter(function (x) { return typeof x === 'string'; }) : [];
    s.notes = plainObject(o.notes) ? o.notes : {};
    s.recent = Array.isArray(o.recent) ? o.recent.filter(function (r) { return plainObject(r) && typeof r.courseId === 'string'; }).slice(0, 12) : [];
    if (plainObject(o.preferences)) Object.assign(s.preferences, o.preferences);
    if (['system', 'light', 'dark'].indexOf(s.preferences.theme) < 0) s.preferences.theme = 'system';
    return s;
  }
  function probe() {
    try { global.localStorage.setItem('__alx_probe__', '1'); global.localStorage.removeItem('__alx_probe__'); return true; }
    catch (e) { return false; }
  }
  function emit() { listeners.forEach(function (fn) { try { fn(); } catch (e) { /* 单个订阅者异常不影响状态 */ } }); }
  function save() {
    if (!memoryOnly) {
      try { global.localStorage.setItem(KEY, JSON.stringify(state)); }
      catch (e) {
        memoryOnly = true;
        Academy.util.toast('浏览器存储写入失败，后续学习状态仅保存在本次会话内存中。');
      }
    }
    emit();
  }
  function effectiveTheme() {
    var t = state.preferences.theme;
    if (t === 'dark') return 'dark';
    if (t === 'light') return 'light';
    return global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function applyTheme() {
    var theme = effectiveTheme();
    document.documentElement.dataset.theme = theme;
    var btn = document.getElementById('theme-btn');
    if (btn) {
      var pref = state.preferences.theme;
      var icon = pref === 'system' ? 'monitor' : (pref === 'dark' ? 'moon' : 'sun');
      var label = '主题：' + (pref === 'system' ? '跟随系统' : pref === 'dark' ? '深色' : '浅色') + '，点击切换';
      btn.innerHTML = Academy.util.icon(icon);
      btn.setAttribute('aria-label', label);
      btn.title = label;
    }
    return theme;
  }
  function init() {
    var available = probe();
    var ok = true, parsed = null;
    if (available) {
      try {
        var raw = global.localStorage.getItem(KEY);
        if (raw) {
          parsed = JSON.parse(raw);
          if (!plainObject(parsed)) ok = false;
        }
      } catch (e) { ok = false; }
    }
    var warning = null;
    if (!available) { memoryOnly = true; warning = '浏览器存储不可用，学习状态仅在本次会话内有效。'; }
    else if (!ok) { warning = '已保存的学习状态无法解析，已重置为初始状态。'; }
    state = parsed && ok ? sanitize(parsed) : defaults();
    applyTheme();
    if (global.matchMedia) {
      var mq = global.matchMedia('(prefers-color-scheme: dark)');
      if (mq.addEventListener) mq.addEventListener('change', function () { if (state.preferences.theme === 'system') applyTheme(); });
    }
    return warning;
  }

  var store = Academy.store = {
    KEY: KEY,
    init: init,
    get: function () { return state; },
    subscribe: function (fn) { listeners.add(fn); return function () { listeners.delete(fn); }; },
    applyTheme: applyTheme,
    effectiveTheme: effectiveTheme,
    getTheme: function () { return state.preferences.theme; },
    setTheme: function (t) { state.preferences.theme = ['system', 'light', 'dark'].indexOf(t) >= 0 ? t : 'system'; save(); return applyTheme(); },
    cycleTheme: function () {
      var order = ['system', 'light', 'dark'];
      return store.setTheme(order[(order.indexOf(state.preferences.theme) + 1) % order.length]);
    },
    isMemoryOnly: function () { return memoryOnly; },

    isCompleted: function (id) { return Object.prototype.hasOwnProperty.call(state.completed, id); },
    toggleComplete: function (id) {
      if (store.isCompleted(id)) delete state.completed[id];
      else state.completed[id] = new Date().toISOString();
      save();
      return store.isCompleted(id);
    },
    completionCount: function () { return Object.keys(state.completed).length; },

    bookmarks: function () { return state.bookmarks.slice(); },
    isBookmarked: function (id) { return state.bookmarks.indexOf(id) >= 0; },
    toggleBookmark: function (id) {
      var i = state.bookmarks.indexOf(id);
      if (i >= 0) state.bookmarks.splice(i, 1); else state.bookmarks.unshift(id);
      save();
      return store.isBookmarked(id);
    },

    getNote: function (id) { var n = state.notes[id]; return n && typeof n.text === 'string' ? n.text : ''; },
    setNote: function (id, text) {
      if (!text) delete state.notes[id];
      else state.notes[id] = { text: text, updatedAt: new Date().toISOString() };
      save();
    },
    noteCount: function () { return Object.keys(state.notes).filter(function (id) { return !!state.notes[id] && !!state.notes[id].text; }).length; },

    recent: function () { return state.recent.slice(); },
    progressOf: function (id) {
      var r = state.recent.find(function (x) { return x.courseId === id; });
      return r && typeof r.progress === 'number' ? Academy.util.clamp(r.progress, 0, 1) : 0;
    },
    touchRecent: function (id, progress) {
      var now = new Date().toISOString();
      var prev = state.recent.find(function (x) { return x.courseId === id; });
      var p = typeof progress === 'number' ? Academy.util.clamp(progress, 0, 1) : (prev ? prev.progress || 0 : 0);
      state.recent = state.recent.filter(function (x) { return x.courseId !== id; });
      state.recent.unshift({ courseId: id, visitedAt: now, progress: p });
      state.recent = state.recent.slice(0, 12);
      save();
    }
  };
})(window);
