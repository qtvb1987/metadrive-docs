/* MetaDrive 文档中心 · 无依赖静态站点脚本 */
(function () {
  'use strict';

  var PAGES = (window.DOC_CONTENT && window.DOC_CONTENT.pages) || [];
  var BY_ID = {};
  PAGES.forEach(function (p) { BY_ID[p.id] = p; });

  var GROUPS = [];
  PAGES.forEach(function (p) {
    var g = GROUPS.find(function (x) { return x.name === p.group; });
    if (!g) { g = { name: p.group, items: [] }; GROUPS.push(g); }
    g.items.push(p);
  });

  var $ = function (sel) { return document.querySelector(sel); };
  var $$ = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };

  // 管理后台链接：由 index.html 的 window.DOC_CONFIG.adminUrl 配置。
  // adminUrl 非空时设置跳转地址；留空则隐藏入口，避免指向 Pages 站点自身产生坏链接。
  var adminUrl = (window.DOC_CONFIG && window.DOC_CONFIG.adminUrl) || '';
  $$('[data-admin-link]').forEach(function (a) {
    if (adminUrl) { a.href = adminUrl; }
    else { a.style.display = 'none'; }
  });

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function slug(text, used) {
    var base = text.toLowerCase().replace(/[^\w\u4e00-\u9fa5]+/g, '-').replace(/^-|-$/g, '') || 'section';
    var s = base, i = 2;
    while (used[s]) { s = base + '-' + i++; }
    used[s] = true;
    return s;
  }

  function inline(text) {
    var codes = [];
    text = text.replace(/`([^`]+)`/g, function (_, c) {
      codes.push('<code>' + escapeHtml(c) + '</code>');
      return '\u0000CODE' + (codes.length - 1) + '\u0000';
    });
    text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, function (_, label, href) {
      var target = /^https?:\/\//.test(href) || href.indexOf('assets/') === 0 ? href : '#' + href.replace(/^#/, '');
      return '<a href="' + escapeHtml(target) + '"' + (/^https?:/.test(target) ? ' target="_blank" rel="noopener"' : '') + '>' + escapeHtml(label) + '</a>';
    });
    text = escapeHtml(text);
    text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
    text = text.replace(/\u0000CODE(\d+)\u0000/g, function (_, i) { return codes[+i]; });
    return text;
  }

  function parseTable(lines) {
    var rows = [];
    lines.forEach(function (line) {
      var cells = line.trim().replace(/^\||\|$/g, '').split('|').map(function (c) { return c.trim(); });
      rows.push(cells);
    });
    var head = rows[0];
    var body = rows.slice(2);
    var html = '<table><thead><tr>' + head.map(function (c) { return '<th>' + inline(c) + '</th>'; }).join('') + '</tr></thead><tbody>';
    body.forEach(function (row) {
      html += '<tr>' + head.map(function (_, i) { return '<td>' + inline(row[i] || '') + '</td>'; }).join('') + '</tr>';
    });
    return html + '</tbody></table>';
  }

  function markdown(md) {
    var lines = (md || '').split(/\r?\n/);
    var out = [], toc = [], used = {};
    var i = 0;
    while (i < lines.length) {
      var line = lines[i];
      var trimmed = line.trim();

      if (/^```/.test(trimmed)) {
        var code = [], lang = trimmed.slice(3).trim();
        i++;
        while (i < lines.length && !/^```/.test(lines[i].trim())) { code.push(lines[i]); i++; }
        i++;
        out.push('<div class="code-block"><button class="copy-code" type="button" title="复制代码">' +
          '<svg viewBox="0 0 24 24" width="13" height="13"><path fill="currentColor" d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>' +
          '<span>复制</span></button><pre><code' + (lang ? ' class="language-' + escapeHtml(lang) + '"' : '') + '>' + escapeHtml(code.join('\n')) + '</code></pre></div>');
        continue;
      }
      if (/^#{1,4}\s+/.test(line)) {
        var m = line.match(/^(#{1,4})\s+(.+)$/);
        var level = m[1].length;
        var title = m[2].trim();
        var id = slug(title, used);
        out.push('<h' + level + ' id="' + id + '">' + inline(title) + '<a class="header-anchor" href="#' + id + '">#</a></h' + level + '>');
        if (level >= 2) toc.push({ level: level, id: id, title: title });
        i++; continue;
      }
      if (/^---+$/.test(trimmed)) { out.push('<hr>'); i++; continue; }
      if (/^&gt;|^>/.test(trimmed)) {
        var quote = [];
        while (i < lines.length && (/^&gt;|^>/.test(lines[i].trim()))) {
          quote.push(lines[i].trim().replace(/^&gt;|^>\s?/, ''));
          i++;
        }
        out.push('<blockquote><p>' + quote.map(inline).join('<br>') + '</p></blockquote>');
        continue;
      }
      if (/^\|.*\|$/.test(trimmed) && i + 1 < lines.length && /^\|[\s\-:|]+\|$/.test(lines[i + 1].trim())) {
        var tbl = [line];
        i += 2;
        while (i < lines.length && /^\|.*\|$/.test(lines[i].trim())) { tbl.push(lines[i]); i++; }
        out.push(parseTable(tbl));
        continue;
      }
      if (/^\s*[-*]\s+/.test(line)) {
        var items = [];
        while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) { items.push(inline(lines[i].replace(/^\s*[-*]\s+/, ''))); i++; }
        out.push('<ul>' + items.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>');
        continue;
      }
      if (/^\s*\d+\.\s+/.test(line)) {
        var ol = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) { ol.push(inline(lines[i].replace(/^\s*\d+\.\s+/, ''))); i++; }
        out.push('<ol>' + ol.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>');
        continue;
      }
      if (!trimmed) { i++; continue; }
      var para = [trimmed];
      i++;
      while (i < lines.length && lines[i].trim() &&
             !/^#{1,4}\s/.test(lines[i]) && !/^```/.test(lines[i].trim()) &&
             !/^\|.*\|$/.test(lines[i].trim()) && !/^\s*[-*]\s/.test(lines[i]) &&
             !/^\s*\d+\.\s/.test(lines[i]) && !/^>|^&gt;/.test(lines[i].trim()) && !/^---+$/.test(lines[i].trim())) {
        para.push(lines[i].trim()); i++;
      }
      out.push('<p>' + para.map(inline).join('<br>') + '</p>');
    }
    return { html: out.join('\n'), toc: toc };
  }

  function renderSidebar(activeId) {
    var html = '';
    GROUPS.forEach(function (g) {
      html += '<div class="side-group"><p class="side-group-title">' + escapeHtml(g.name) + '</p><ul class="side-group-items">';
      g.items.forEach(function (p) {
        html += '<li><a class="side-item' + (p.id === activeId ? ' active' : '') + '" href="#/' + p.id + '">' + escapeHtml(p.title) + '</a></li>';
      });
      html += '</ul></div>';
    });
    $('#sidebar-menu').innerHTML = html;
  }

  function renderToc(toc) {
    var box = $('#toc');
    if (!toc.length) { box.innerHTML = ''; return; }
    var html = '<div class="toc-inner"><p class="toc-title">本页目录</p><ul class="toc-list">';
    toc.forEach(function (t) {
      html += '<li' + (t.level === 3 ? ' class="toc-sub"' : '') + '><a href="#' + t.id + '" data-toc="' + t.id + '">' + escapeHtml(t.title) + '</a></li>';
    });
    box.innerHTML = html + '</ul></div>';
  }

  function updateTocActive() {
    var links = $$('[data-toc]');
    if (!links.length) return;
    var current = '';
    links.forEach(function (a) {
      var el = document.getElementById(a.getAttribute('data-toc'));
      if (el && el.getBoundingClientRect().top <= 110) current = a.getAttribute('data-toc');
    });
    links.forEach(function (a) { a.classList.toggle('active', a.getAttribute('data-toc') === current); });
  }

  function renderDoc(id) {
    var page = BY_ID[id];
    if (!page) { location.hash = '#/intro'; return; }
    var result = markdown(page.md);
    $('#content').innerHTML = result.html;
    renderToc(result.toc);
    renderSidebar(id);

    var idx = PAGES.findIndex(function (p) { return p.id === id; });
    var prev = PAGES[idx - 1], next = PAGES[idx + 1];
    $('#page-nav').innerHTML =
      '<a class="page-nav-item' + (prev ? '' : ' placeholder') + '"' + (prev ? ' href="#/' + prev.id + '"' : '') + '>' +
        '<span class="label">← 上一篇</span><span class="title">' + (prev ? escapeHtml(prev.title) : '') + '</span></a>' +
      '<a class="page-nav-item next' + (next ? '' : ' placeholder') + '"' + (next ? ' href="#/' + next.id + '"' : '') + '>' +
        '<span class="label">下一篇 →</span><span class="title">' + (next ? escapeHtml(next.title) : '') + '</span></a>';

    $('#home').hidden = true;
    $('#doc-page').hidden = false;
    document.title = page.title + ' - MetaDrive 文档中心';
    $$('.nav-link').forEach(function (a) { a.classList.remove('active'); });
    var navKey = ['intro', 'local-run', 'deploy'].indexOf(id) >= 0 ? 'guide' :
      ['portal', 'survey', 'rent', 'exam'].indexOf(id) >= 0 ? 'modules' : '';
    if (navKey) { var link = document.querySelector('[data-nav="' + navKey + '"]'); if (link) link.classList.add('active'); }
    window.scrollTo(0, 0);
    setTimeout(updateTocActive, 50);
  }

  function renderHome() {
    $('#home').hidden = false;
    $('#doc-page').hidden = true;
    renderSidebar('');
    document.title = 'MetaDrive 文档中心';
    $$('.nav-link').forEach(function (a) { a.classList.toggle('active', a.getAttribute('data-nav') === 'home'); });
    window.scrollTo(0, 0);
  }

  function route() {
    var hash = location.hash.replace(/^#\/?/, '');
    if (!hash) { renderHome(); return; }
    if (hash.indexOf('/') === 0) hash = hash.slice(1);
    if (BY_ID[hash]) { renderDoc(hash); return; }
    renderHome();
  }

  /* 搜索 */
  var searchIndex = PAGES.map(function (p) {
    return { page: p, text: p.title + ' ' + p.desc + ' ' + p.md.replace(/[#*`>|\-\[\]()]/g, ' ') };
  });
  var selected = 0, results = [];

  function highlight(text, q) {
    var escaped = escapeHtml(text);
    if (!q) return escaped;
    var re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    return escaped.replace(re, function (m) { return '<mark>' + m + '</mark>'; });
  }

  function doSearch(q) {
    q = (q || '').trim();
    var box = $('#search-results');
    if (!q) {
      box.innerHTML = PAGES.slice(0, 6).map(function (p) {
        return '<a class="search-result" href="#/' + p.id + '"><div class="r-title">' + escapeHtml(p.title) +
          '<span class="r-group">' + escapeHtml(p.group) + '</span></div><div class="r-excerpt">' + escapeHtml(p.desc) + '</div></a>';
      }).join('');
      results = PAGES.slice(0, 6);
      return;
    }
    var lower = q.toLowerCase();
    results = searchIndex.filter(function (it) { return it.text.toLowerCase().indexOf(lower) >= 0; }).map(function (it) {
      var pos = it.text.toLowerCase().indexOf(lower);
      var start = Math.max(0, pos - 40);
      var excerpt = it.text.slice(start, start + 120).replace(/\s+/g, ' ').trim();
      return { page: it.page, excerpt: (start > 0 ? '…' : '') + excerpt + '…' };
    }).slice(0, 10);
    box.innerHTML = results.length
      ? results.map(function (r, i) {
          return '<a class="search-result' + (i === 0 ? ' selected' : '') + '" href="#/' + r.page.id + '">' +
            '<div class="r-title">' + highlight(r.page.title, q) + '<span class="r-group">' + escapeHtml(r.page.group) + '</span></div>' +
            '<div class="r-excerpt">' + highlight(r.excerpt, q) + '</div></a>';
        }).join('')
      : '<div class="search-empty">没有找到与「' + escapeHtml(q) + '」相关的内容</div>';
    selected = 0;
  }

  function openSearch() {
    $('#search-modal').hidden = false;
    var input = $('#search-input');
    input.value = '';
    doSearch('');
    input.focus();
  }
  function closeSearch() { $('#search-modal').hidden = true; }

  /* 事件绑定 */
  $('#search-trigger').addEventListener('click', openSearch);
  $$('[data-close-search]').forEach(function (el) { el.addEventListener('click', closeSearch); });
  $('#search-input').addEventListener('input', function (e) { doSearch(e.target.value); });
  $('#search-input').addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeSearch(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      var items = $$('#search-results .search-result');
      if (!items.length) return;
      items[selected].classList.remove('selected');
      selected = (selected + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items[selected].classList.add('selected');
      items[selected].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      var items = $$('#search-results .search-result');
      if (items[selected]) { location.hash = items[selected].getAttribute('href'); closeSearch(); }
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && !/input|textarea/i.test(document.activeElement.tagName) && $('#search-modal').hidden) {
      e.preventDefault(); openSearch();
    }
    if (e.key === 'Escape') closeSearch();
  });
  $('#sidebar-toggle').addEventListener('click', function () { document.body.classList.toggle('sidebar-open'); });
  $('#sidebar-mask').addEventListener('click', function () { document.body.classList.remove('sidebar-open'); });
  $('#sidebar-menu').addEventListener('click', function (e) {
    if (e.target.closest('.side-item')) document.body.classList.remove('sidebar-open');
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-toc]');
    if (a) {
      e.preventDefault();
      var el = document.getElementById(a.getAttribute('data-toc'));
      if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 84, behavior: 'smooth' });
    }
  });

  /* 代码块复制（clipboard API + 降级方案） */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy') ? resolve() : reject(); } catch (err) { reject(err); }
      document.body.removeChild(ta);
    });
  }
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.copy-code');
    if (!btn) return;
    var code = btn.parentNode.querySelector('code');
    if (!code) return;
    copyText(code.textContent).then(function () {
      var label = btn.querySelector('span');
      var original = label.textContent;
      label.textContent = '已复制';
      btn.classList.add('copied');
      setTimeout(function () { label.textContent = original; btn.classList.remove('copied'); }, 1800);
    }).catch(function () {
      var label = btn.querySelector('span');
      label.textContent = '复制失败';
      setTimeout(function () { label.textContent = '复制'; }, 1800);
    });
  });

  /* 回到顶部：内容滚动超过一屏后显示 */
  var backTop = $('#back-to-top');
  function updateBackTop() { backTop.classList.toggle('show', window.scrollY > 420); }
  backTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  window.addEventListener('hashchange', function () { closeSearch(); route(); });
  window.addEventListener('scroll', function () { updateTocActive(); updateBackTop(); }, { passive: true });
  updateBackTop();

  renderSidebar('');
  route();
})();
