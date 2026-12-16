/* 本地即时搜索：多关键词 AND、字段权重、命中高亮 */
(function (global) {
  var Academy = global.Academy = global.Academy || {};
  var esc = Academy.util.escapeHtml;

  /* 行内 LaTeX → 可读纯文本：让摘要片段不出现源码，也让 d_model、α 这类检索词能命中 */
  var TEX_SYMBOLS = {
    alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε', eta: 'η', theta: 'θ', kappa: 'κ',
    lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', phi: 'φ', varphi: 'φ', chi: 'χ',
    psi: 'ψ', omega: 'ω', Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Sigma: 'Σ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
    times: '×', cdot: '·', div: '÷', pm: '±', approx: '≈', sim: '~', le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠',
    ll: '≪', gg: '≫', 'in': '∈', notin: '∉', subset: '⊂', subseteq: '⊆', cup: '∪', cap: '∩', sum: 'Σ', prod: '∏',
    sqrt: '√', partial: '∂', nabla: '∇', infty: '∞', propto: '∝', to: '→', rightarrow: '→', leftarrow: '←', Rightarrow: '⇒',
    odot: '⊙', oplus: '⊕', succ: '≻', ell: 'ℓ', ldots: '…', dots: '…', cdots: '…', prime: '′',
    mid: '|', lvert: '|', rvert: '|', lVert: '‖', rVert: '‖', bmod: ' mod ',
    quad: ' ', qquad: ' ', left: '', right: '', big: '', Big: '', bigl: '', bigr: '', limits: '',
    hat: '', bar: '', tilde: ''
  };
  function texToText(tex) {
    return String(tex)
      .replace(/\\(?:text|mathrm|mathbb|mathbf|mathcal|mathit|operatorname\*?)\{([^{}]*)\}/g, '$1')
      .replace(/([_^])\{([^{}]*)\}/g, '$1$2')
      .replace(/\\sqrt\{([^{}]*)\}/g, '√$1')
      .replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, '$1/$2')
      .replace(/\\([a-zA-Z]+)\*?/g, function (m, name) {
        return Object.prototype.hasOwnProperty.call(TEX_SYMBOLS, name) ? TEX_SYMBOLS[name] : name;
      })
      .replace(/\\([_%&#$])/g, '$1')
      .replace(/\\[^a-zA-Z]/g, ' ')
      .replace(/[{}]/g, '');
  }
  function stripMarkdown(s) {
    return String(s || '')
      .replace(/\x60{3}[\s\S]*?\x60{3}/g, ' ')
      .replace(/\x60([^\x60]*)\x60/g, '$1')
      .replace(/\$([^$\n]+)\$/g, function (m, tex) { return texToText(tex); })
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[*#>|]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function build(data) {
    return data.courses.map(function (c) {
      var fields = [
        { w: 12, t: c.title || '' },
        { w: 12, t: c.title_zh || '' },
        { w: 7, t: (c.tags || []).join(' ') },
        { w: 6, t: (c.moduleTitle || '') + ' ' + (c.moduleTitleZh || '') + ' ' + (c.moduleTitle || '') },
        { w: 5, t: stripMarkdown(c.summary) },
        { w: 4, t: (c.learning_objectives || []).map(stripMarkdown).join(' ') },
        { w: 4, t: (c.sections || []).map(function (s) { return s.title || ''; }).join(' ') },
        { w: 1, t: (c.sections || []).map(function (s) { return stripMarkdown(s.content); }).join(' ') }
      ];
      return {
        course: c,
        fields: fields.map(function (f) { return { w: f.w, t: String(f.t).toLowerCase() }; }),
        plain: [stripMarkdown(c.summary), (c.sections || []).map(function (s) { return stripMarkdown(s.content); }).join(' ')].join(' ')
      };
    });
  }
  function highlight(text, terms) {
    var raw = String(text == null ? '' : text);
    var list = (terms || []).filter(function (t) { return t != null && String(t) !== ''; });
    if (!list.length) return esc(raw);
    var re = new RegExp('(' + list.map(Academy.util.escapeRegex).join('|') + ')', 'gi');
    var parts = raw.split(re);
    var out = '';
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i];
      if (part === '') continue;
      out += (i % 2 === 1) ? '<mark>' + esc(part) + '</mark>' : esc(part);
    }
    return out;
  }
  function snippet(entry, terms) {
    var text = entry.plain.replace(/\s+/g, ' ').trim();
    var lower = text.toLowerCase();
    var at = -1;
    for (var k = 0; k < terms.length; k++) {
      var p = lower.indexOf(terms[k]);
      if (p >= 0) { at = p; break; }
    }
    if (at < 0) return highlight(text.slice(0, 130), terms);
    var start = Math.max(0, at - 45);
    var cut = text.slice(start, start + 150);
    return (start > 0 ? '…' : '') + highlight(cut, terms) + (start + 150 < text.length ? '…' : '');
  }
  function query(index, q, limit) {
    var terms = String(q || '').toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    var found = [];
    index.forEach(function (entry) {
      var score = 0, ok = true;
      for (var k = 0; k < terms.length; k++) {
        var term = terms[k], best = 0;
        for (var j = 0; j < entry.fields.length; j++) {
          if (entry.fields[j].t.indexOf(term) >= 0 && entry.fields[j].w > best) best = entry.fields[j].w;
        }
        if (!best) { ok = false; break; }
        score += best;
      }
      if (ok) found.push({ course: entry.course, score: score, snippet: snippet(entry, terms), terms: terms });
    });
    found.sort(function (a, b) { return b.score - a.score || String(a.course.title).localeCompare(String(b.course.title)); });
    return limit ? found.slice(0, limit) : found;
  }
  Academy.search = { build: build, query: query, highlight: highlight, stripMarkdown: stripMarkdown };
})(window);
