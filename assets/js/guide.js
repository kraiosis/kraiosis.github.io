/* Renders the API guide (portfolio.json -> help) as HTML.
   Shared by the home page (#guide) and the API reference (/api/). */
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // Light syntax colouring for a one-line command: cmdlets/aliases in cyan.
  var VERBS = /\b(irm|iex|fede|Format-Table|ft|Where-Object|ForEach-Object|Sort-Object|Select-Object|Export-Csv|Get-Help|curl|jq)\b/g;
  function colour(cmd) { return esc(cmd).replace(VERBS, '<span class="c">$1</span>'); }

  function line(cmd, prompt) {
    return '<div class="cmd"><code><span class="ps">' + esc(prompt || 'PS>') + '</span> ' + colour(cmd) + '</code>' +
      '<button class="copy" type="button" data-copy="' + esc(cmd) + '" aria-label="Copy command">Copy</button></div>';
  }

  function render(h, opts) {
    opts = opts || {};
    if (!h) return '';
    var html = '<p class="guide-intro">' + esc(h.intro) + '</p>';

    html += '<h3 class="guide-h">Getting started</h3><ol class="steps">' + h.steps.map(function (st) {
      return '<li><h4>' + esc(st.title) + '</h4><p>' + esc(st.text) + '</p>' +
        (st.command ? line(st.command, st.prompt) : '') + '</li>';
    }).join('') + '</ol>';

    html += '<h3 class="guide-h">Commands you can type</h3><div class="tbl"><table class="cmd-table"><thead><tr><th>Command</th><th>What it does</th></tr></thead><tbody>' +
      h.commands.map(function (c) { return '<tr><td><code>' + esc(c.command) + '</code></td><td>' + esc(c.does) + '</td></tr>'; }).join('') +
      '</tbody></table></div>';

    html += '<h3 class="guide-h">Try these</h3><div class="examples">' + h.examples.map(function (e) {
      return '<div class="example"><p>' + esc(e.title) + ' <span class="shell-name">' + esc(e.shell) + '</span></p>' + line(e.command, e.shell === 'bash' ? '$' : 'PS>') + '</div>';
    }).join('') + '</div>';

    html += '<h3 class="guide-h">If something goes wrong</h3><div class="faq">' + h.troubleshooting.map(function (t) {
      return '<details><summary>' + esc(t.problem) + '</summary><p>' + esc(t.fix) + '</p></details>';
    }).join('') + '</div>';

    html += '<p class="guide-note">' + esc(h.browser) +
      (opts.apiPage ? ' The full endpoint list is in the <a href="' + esc(opts.apiPage) + '">API reference</a>.' : '') + '</p>';
    return html;
  }

  window.FGGuide = { render: render };
})();
