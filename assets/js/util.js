/* 通用工具 */
(function (global) {
  var Academy = global.Academy = global.Academy || {};
  var util = Academy.util = {};
  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

  util.escapeHtml = function (value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return ESC[c]; });
  };
  util.escapeRegex = function (value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  };
  util.icon = function (name, cls) {
    return '<svg class="icon ' + (cls || '') + '" aria-hidden="true"><use href="#i-' + String(name).replace(/[^a-z0-9-]/gi, '') + '"></use></svg>';
  };
  util.clamp = function (n, lo, hi) { return Math.min(hi, Math.max(lo, n)); };
  util.debounce = function (fn, wait) {
    var timer = null;
    function wrapped() {
      var args = arguments, ctx = this;
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () { timer = null; fn.apply(ctx, args); }, wait);
    }
    wrapped.cancel = function () { if (timer) { clearTimeout(timer); timer = null; } };
    return wrapped;
  };
  util.formatWhen = function (iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    var now = new Date();
    var days = Math.floor((now - d) / 86400000);
    if (days <= 0 && now.toDateString() === d.toDateString()) return '今天 ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    if (days === 1) return '昨天';
    if (days < 7) return days + ' 天前';
    return (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日';
  };
  util.formatMinutes = function (m) {
    var n = Number(m) || 0;
    return n >= 60 ? (n / 60).toFixed(n % 60 ? 1 : 0) + ' 小时' : n + ' 分钟';
  };
  util.difficultyLabel = function (d) {
    return { beginner: '入门', intermediate: '进阶', advanced: '高级' }[d] || d || '';
  };
  util.toast = function (message) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    if (el._timer) clearTimeout(el._timer);
    el._timer = setTimeout(function () { el.hidden = true; }, 3200);
  };
  util.qs = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  util.qsa = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
})(window);
