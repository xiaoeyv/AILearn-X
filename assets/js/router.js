/* hash 路由：#/ , #/module/:id , #/course/:id , #/progress */
(function (global) {
  var Academy = global.Academy = global.Academy || {};
  function decode(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }
  function parse() {
    var h = global.location.hash.replace(/^#/, '');
    var path = h.split('?')[0];
    var parts = path.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean).map(decode);
    if (!parts.length) return { name: 'home', path: '/' };
    if (parts[0] === 'module' && parts[1]) return { name: 'module', id: parts[1], path: path };
    if (parts[0] === 'course' && parts[1]) return { name: 'course', id: parts[1], path: path };
    if (parts[0] === 'progress' && parts.length === 1) return { name: 'progress', path: path };
    return { name: '404', path: path };
  }
  function go(path) {
    var target = '#' + (path.charAt(0) === '/' ? path : '/' + path);
    if (global.location.hash === target) { global.dispatchEvent(new Event('hashchange')); }
    else global.location.hash = target;
  }
  function start(handler) {
    var fn = function () { handler(parse()); };
    global.addEventListener('hashchange', fn);
    fn();
    return function () { global.removeEventListener('hashchange', fn); };
  }
  Academy.router = { parse: parse, go: go, start: start };
})(window);
