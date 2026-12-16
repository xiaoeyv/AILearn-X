/* 受限 Markdown 子集渲染器：先转义，再解析；不产生脚本或事件属性 */
(function (global) {
  var Academy = global.Academy = global.Academy || {};
  var esc = Academy.util.escapeHtml;

  /* 行内解析：内联代码与链接先占位，剩余文本转义后再处理粗体/斜体 */
  function inline(text) {
    var tokens = [];
    function stash(html) { tokens.push(html); return '\u0000' + (tokens.length - 1) + '\u0000'; }
    var s = String(text == null ? '' : text);
    s = s.replace(/\x60([^\x60]+)\x60/g, function (m, c) { return stash('<code>' + esc(c) + '</code>'); });
    s = s.replace(/\$([^$\n]+)\$/g, function (m, tex) {
      try {
        if (global.katex) return stash(global.katex.renderToString(tex, { displayMode: false, throwOnError: false, strict: 'ignore', trust: false }));
      } catch (e) { /* 渲染失败时回退为行内代码 */ }
      return stash('<code>' + esc(tex) + '</code>');
    });
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, label, url) {
      var cm = /^course:([a-z0-9-]+)$/.exec(url);
      if (cm) {
        var cid = cm[1];
        if (byId && !byId.has(cid)) return esc(label);
        return stash('<a class="course-link" href="#/course/' + esc(cid) + '">' + esc(label) + '</a>');
      }
      if (/^https?:\/\/[^\s<>"']+$/i.test(url)) {
        return stash('<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(label) + '</a>');
      }
      return esc(label);
    });
    s = esc(s);
    s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
    s = s.replace(/\u0000(\d+)\u0000/g, function (m, i) { return tokens[Number(i)] || ''; });
    return s;
  }
  var byId = null;

  function splitRow(line) {
    var s = line.trim().replace(/^\|/, '').replace(/\|$/, '');
    return s.split('|').map(function (c) { return c.trim(); });
  }
  function table(head, rows) {
    var cols = head.length;
    rows.forEach(function (r) { if (r.length > cols) cols = r.length; });
    function cells(arr, tag) {
      var s = '';
      for (var i = 0; i < cols; i++) s += '<' + tag + '>' + inline(arr[i] == null ? '' : arr[i]) + '</' + tag + '>';
      return s;
    }
    var h = '<thead><tr>' + cells(head, 'th') + '</tr></thead>';
    var b = '<tbody>' + rows.map(function (r) { return '<tr>' + cells(r, 'td') + '</tr>'; }).join('') + '</tbody>';
    return '<div class="table-wrap"><table>' + h + b + '</table></div>';
  }
  function fence(lang, body) {
    var e = esc(body);
    if (lang === 'math') {
      try {
        return '<div class="math-card" aria-label="公式">' + global.katex.renderToString(body, {
          displayMode: true, throwOnError: false, strict: 'ignore', trust: false
        }) + '</div>';
      } catch (err) {
        return '<pre class="math-card" aria-label="公式">' + e + '</pre>';
      }
    }
    if (lang === 'diagram') return '<pre class="diagram-card" aria-label="流程图">' + e + '</pre>';
    return '<div class="code-block"><div class="code-head"><span class="code-lang">' + esc(lang || 'text') + '</span>' +
      '<button type="button" class="code-copy" data-action="copy-code" aria-label="复制代码">' + Academy.util.icon('copy', 'icon-sm') + '复制</button></div>' +
      '<pre><code>' + e + '</code></pre></div>';
  }
  function isBlockStart(line) {
    return /^(?:\x60{3}|###\s|>\s?|\s*(?:-|\d+\.)\s|\s*\|)/.test(line);
  }

  function render(content, idPrefix, validIds) {
    byId = validIds || null;
    var lines = String(content == null ? '' : content).replace(/\r\n?/g, '\n').split('\n');
    var out = [], headings = [], i = 0, hCount = 0;
    while (i < lines.length) {
      var line = lines[i];
      if (/^\s*$/.test(line)) { i++; continue; }
      if (/^\s*\x60{3}/.test(line)) {
        var lang = line.trim().slice(3).trim().toLowerCase().replace(/[^a-z0-9+#-]/g, '');
        var buf = []; i++;
        while (i < lines.length && !/^\s*\x60{3}/.test(lines[i])) { buf.push(lines[i]); i++; }
        if (i < lines.length) i++;
        out.push(fence(lang, buf.join('\n')));
        continue;
      }
      if (/^###\s+/.test(line)) {
        var text = line.replace(/^###\s+/, '').trim();
        hCount++;
        var id = (idPrefix || 'sec') + '-h' + hCount;
        headings.push({ id: id, text: text, level: 3 });
        out.push('<h3 id="' + esc(id) + '">' + inline(text) + '</h3>');
        i++; continue;
      }
      if (/^\s*\|/.test(line) && i + 1 < lines.length && /^\s*\|/.test(lines[i + 1]) && lines[i + 1].indexOf('---') >= 0) {
        var head = splitRow(line);
        i += 2;
        var rows = [];
        while (i < lines.length && /^\s*\|/.test(lines[i])) { rows.push(splitRow(lines[i])); i++; }
        out.push(table(head, rows));
        continue;
      }
      if (/^>\s?/.test(line)) {
        var ps = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) { ps.push(lines[i].replace(/^>\s?/, '')); i++; }
        out.push('<aside class="callout">' + ps.map(function (p) { return '<p>' + inline(p) + '</p>'; }).join('') + '</aside>');
        continue;
      }
      if (/^\s*(?:-|\d+\.)\s+/.test(line)) {
        var ordered = /^\s*\d+\.\s+/.test(line);
        var items = [];
        while (i < lines.length && /^\s*(?:-|\d+\.)\s+/.test(lines[i])) {
          items.push('<li>' + inline(lines[i].replace(/^\s*(?:-|\d+\.)\s+/, '')) + '</li>');
          i++;
        }
        var tag = ordered ? 'ol' : 'ul';
        out.push('<' + tag + '>' + items.join('') + '</' + tag + '>');
        continue;
      }
      var para = [lines[i]]; i++;
      while (i < lines.length && !/^\s*$/.test(lines[i]) && !isBlockStart(lines[i])) { para.push(lines[i]); i++; }
      out.push('<p>' + para.map(inline).join('<br>') + '</p>');
    }
    byId = null;
    return { html: out.join('\n'), headings: headings };
  }

  Academy.markdown = { render: render, inline: inline, escapeHtml: esc };
})(window);
