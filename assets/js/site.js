/* fedeguzman.com — renders both modes from api/v1/portfolio.json */
(function () {
  'use strict';

  var DATA_URL = 'api/v1/portfolio.json';
  var GH_USER = 'kraiosis';
  var LANG_COLORS = { Python: '#3572A5', PHP: '#4F5D95', JavaScript: '#f1e05a', HTML: '#e34c26', CSS: '#563d7c', PowerShell: '#012456', TypeScript: '#3178c6', Shell: '#89e051', 'HTML / JavaScript': '#e34c26' };

  var data = null;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  /* ---------------- theme ---------------- */
  $('#theme').addEventListener('click', function () {
    var root = document.documentElement;
    var current = root.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    var next = current === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    store('fg-theme', next);
  });

  /* ---------------- copy buttons ---------------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-copy]');
    if (!b) return;
    var text = b.getAttribute('data-copy');
    var done = function () { b.textContent = 'Copied'; b.classList.add('done'); setTimeout(function () { b.textContent = 'Copy'; b.classList.remove('done'); }, 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    else { fallbackCopy(text); done(); }
  });
  function fallbackCopy(t) { var a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} a.remove(); }

  /* ---------------- mode switch ---------------- */
  var modeGroup = $('.mode');
  function setMode(mode, opts) {
    opts = opts || {};
    var isConsole = mode === 'console';
    document.body.classList.toggle('console-mode', isConsole);
    modeGroup.setAttribute('data-mode', mode);
    $$('button', modeGroup).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-set-mode') === mode)); });
    if (!opts.silent) {
      var url = new URL(location.href);
      if (isConsole) url.searchParams.set('mode', 'console'); else url.searchParams.delete('mode');
      url.hash = '';
      history.replaceState(null, '', url.pathname + url.search);
      window.scrollTo(0, 0);
    }
    if (isConsole) { bootConsole(); setTimeout(function () { $('#term-in').focus({ preventScroll: true }); }, 30); }
  }
  $$('button', modeGroup).forEach(function (b) { b.addEventListener('click', function () { setMode(b.getAttribute('data-set-mode')); }); });
  document.addEventListener('keydown', function (e) {
    var typing = /INPUT|TEXTAREA/.test(document.activeElement.tagName);
    if (e.key === '`' && !e.ctrlKey && !e.metaKey && (!typing || document.activeElement.id === 'term-in')) {
      e.preventDefault();
      setMode(document.body.classList.contains('console-mode') ? 'web' : 'console');
    }
  });

  /* ---------------- load ---------------- */
  fetch(DATA_URL, { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (d) {
      data = d;
      renderWeb(d);
      if (document.documentElement.classList.contains('start-console')) setMode('console', { silent: true });
      loadGitHub();
    })
    .catch(function (err) {
      $('#loading').outerHTML = '<div class="wrap"><div class="error-box"><strong>The portfolio data didn\'t load</strong> (' + esc(err.message) + '). ' +
        'If you opened this file from disk, serve the folder instead, for example <code>python -m http.server</code>, then visit http://localhost:8000.</div></div>';
    });

  /* ================= WEB RENDER ================= */
  function renderWeb(d) {
    var p = d.profile;
    var html = '';

    // About
    html += '<section class="block" id="about" aria-labelledby="h-about"><div class="wrap split">' +
      '<div class="block-head"><h2 id="h-about">About</h2><p>' + esc(p.headline) + '.</p></div><div>' +
      '<p class="lede">' + esc(p.summary) + '</p>' +
      '<ul class="figures">' + p.highlights.map(function (h) { return '<li><b>' + esc(h.value) + '</b><span>' + esc(h.label) + '</span></li>'; }).join('') + '</ul>' +
      '<p class="ventures">Also founder of ' + p.ventures.map(function (v) { return '<a href="' + esc(v.url) + '" rel="noopener">' + esc(v.name) + '</a>'; }).join(', ').replace(/, ([^,]*)$/, ' and $1') +
      ', my open-source home for web and API tooling.</p>' +
      '</div></div></section>';

    // Capabilities
    html += '<section class="block" id="services" aria-labelledby="h-caps"><div class="wrap split">' +
      '<div class="block-head"><h2 id="h-caps">What I can do for you</h2><p>The work I take on as an employee or as a contractor.</p></div>' +
      '<ul class="caps">' + d.capabilities.map(function (c) { return '<li><h3>' + esc(c.title) + '</h3><p>' + esc(c.text) + '</p></li>'; }).join('') + '</ul>' +
      '</div></section>';

    // Experience
    html += '<section class="block" id="experience" aria-labelledby="h-exp"><div class="wrap split">' +
      '<div class="block-head"><h2 id="h-exp">Experience</h2><p>From agency web development to enterprise systems.</p></div>' +
      '<ol class="timeline">' + d.experience.map(function (j) {
        return '<li class="job' + (j.end ? '' : ' now') + '"><div class="when">' + esc(j.period) + '</div>' +
          '<h3>' + esc(j.role) + '</h3><div class="org">' + esc(j.company) + ' <span>' + esc(j.location) + '</span></div>' +
          '<ul>' + j.points.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
          '<ul class="tags" aria-label="Tools and practices">' + j.tags.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></li>';
      }).join('') + '</ol></div></section>';

    // Skills
    var c = d.certifications[0], e = d.education[0];
    html += '<section class="block" id="skills" aria-labelledby="h-skills"><div class="wrap split">' +
      '<div class="block-head"><h2 id="h-skills">Skills</h2><p>Looking for something specific? Type it and I\'ll show you where it fits.</p></div><div>' +
      '<div class="skill-find"><label class="sr-only" for="skill-q">Find a skill</label><input id="skill-q" type="search" placeholder="Find a skill, like SQL or Docker" autocomplete="off"></div>' +
      '<p class="skill-empty" id="skill-empty" hidden></p>' +
      '<div class="skill-groups">' + d.skills.map(function (g) {
        return '<div><h3>' + esc(g.group) + '</h3><ul>' + g.items.map(function (i) { return '<li class="chip" data-skill="' + esc(i.toLowerCase()) + '">' + esc(i) + '</li>'; }).join('') + '</ul></div>';
      }).join('') + '</div>' +
      '<div class="cert"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="9" r="6"/><path d="M8.5 13.8 7 22l5-3 5 3-1.5-8.2"/></svg>' +
      '<div><strong>' + esc(c.name) + '</strong><p>Credential ' + esc(c.id) + '</p></div></div>' +
      '<div class="cert"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 9 12 4l10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5"/></svg>' +
      '<div><strong>' + esc(e.degree) + '</strong><p>' + esc(e.school) + ', ' + esc(e.period) + '. ' + esc(e.detail) + '.</p></div></div>' +
      '</div></div></section>';

    // Work
    html += '<section class="block" id="work" aria-labelledby="h-work"><div class="wrap">' +
      '<div class="block-head"><h2 id="h-work">Work</h2><p>Sites and apps I built and run, code I publish, and brand and interface design.</p></div>' +
      '<div class="tabs" role="tablist" aria-label="Kind of work">' +
      '<button role="tab" id="t-sites" aria-controls="p-sites" aria-selected="true">Sites &amp; apps</button>' +
      '<button role="tab" id="t-code" aria-controls="p-code" aria-selected="false" tabindex="-1">Open source</button>' +
      '<button role="tab" id="t-design" aria-controls="p-design" aria-selected="false" tabindex="-1">Design</button></div>' +
      '<div role="tabpanel" id="p-sites" aria-labelledby="t-sites"><ul class="repo-list">' + d.clientWork.filter(function (c) { return c.featured; }).map(siteCard).join('') + '</ul>' +
      '<h3 class="also">Also built</h3><ul class="simple-list">' + d.clientWork.filter(function (c) { return !c.featured; }).map(linkRow).join('') + '</ul></div>' +
      '<div role="tabpanel" id="p-code" aria-labelledby="t-code" hidden><ul class="repo-list" id="repo-list">' + d.projects.map(repoCard).join('') + '</ul>' +
      '<p class="more-repos" id="more-repos">More on <a href="' + esc(d.contact.github) + '" rel="noopener">GitHub</a>.</p></div>' +
      '<div role="tabpanel" id="p-design" aria-labelledby="t-design" hidden><ul class="simple-list">' + d.design.map(linkRow).join('') + '</ul>' +
      '<p class="more-repos">Full case studies on <a href="' + esc(d.contact.behance) + '" rel="noopener">Behance</a>.</p></div>' +
      '</div></section>';

    // Goals
    var gl = d.goals;
    html += '<section class="block" id="goals" aria-labelledby="h-goals"><div class="wrap split">' +
      '<div class="block-head"><h2 id="h-goals">Goals</h2><p>Where I want to put my time next.</p></div><div>' +
      '<div class="goals"><div><h3>Looking for</h3><ul>' + gl.lookingFor.map(li).join('') + '</ul></div>' +
      '<div><h3>Growing into</h3><ul>' + gl.growingInto.map(li).join('') + '</ul></div></div>' +
      '<p class="motto">' + esc(gl.workStyle) + '</p>' +
      '<p class="writing">I also write <a href="' + esc(d.writing.url) + '" rel="noopener">' + esc(d.writing.name) + '</a>, ' + esc(d.writing.description.charAt(0).toLowerCase() + d.writing.description.slice(1)) + '</p>' +
      '</div></div></section>';

    // API band
    var base = d.meta.site + '/api/v1';
    html += '<section class="block api-band" id="api" aria-labelledby="h-api"><div class="wrap split">' +
      '<div class="block-head"><h2 id="h-api">This site is also an API</h2><p>Same content, built for terminals and scripts. Every section is a JSON endpoint.</p></div><div>' +
      '<div class="api-grid">' +
      shell('Interactive console app', 'irm fedeguzman.com/cli.ps1 | iex', '<span class="dim"># menu-driven portfolio, no install</span>\n<span class="ps">PS&gt;</span> <span class="c">irm</span> fedeguzman.com/cli.ps1 | <span class="c">iex</span>\n<span class="ps">PS&gt;</span> <span class="c">fede</span> experience') +
      shell('Structured data', 'irm ' + base + '/experience.json | ft role, company, period', '<span class="dim"># objects you can filter and format</span>\n<span class="ps">PS&gt;</span> <span class="c">irm</span> ' + esc(base) + '/experience.json |\n     <span class="c">ft</span> role, company, period') +
      '</div>' +
      '<p class="api-notes" style="margin-top:18px">Works in Windows PowerShell 5.1 and PowerShell 7 on any OS. From bash, try <code>curl -s fedeguzman.com/api/v1/skills.json</code>. ' +
      'Prefer the browser? Flip the switch at the top to <a href="?mode=console" data-console-link>Console</a>. New to this? <a href="#guide">Follow the step-by-step guide</a>.</p>' +
      '</div></div></section>';

    // API guide (shared renderer in guide.js, also used by /api/)
    html += '<section class="block" id="guide" aria-labelledby="h-guide"><div class="wrap split">' +
      '<div class="block-head"><h2 id="h-guide">How to use the API</h2><p>A short walkthrough for visitors who have never run a command before. Also at <a href="api/">fedeguzman.com/api</a> and in the console with <code class="inline-code">help</code>.</p></div>' +
      '<div>' + (window.FGGuide ? window.FGGuide.render(d.help, { base: base, apiPage: 'api/' }) : '') + '</div>' +
      '</div></section>';

    // Contact
    html += '<section class="block contact" id="contact" aria-labelledby="h-contact"><div class="wrap">' +
      '<h2 id="h-contact">Let\'s build something useful.</h2>' +
      '<p style="margin-top:18px;max-width:52ch;color:var(--muted)">Hiring for a full-time role, or need automation, a website or an API on contract? Email is the fastest way to reach me.</p>' +
      '<a class="mail" href="mailto:' + esc(d.contact.email) + '">' + esc(d.contact.email) + '</a>' +
      '<div class="socials">' +
      '<a class="btn ghost" href="' + esc(d.contact.linkedin) + '" rel="noopener">LinkedIn</a>' +
      '<a class="btn ghost" href="' + esc(d.contact.github) + '" rel="noopener">GitHub</a>' +
      '<a class="btn ghost" href="' + esc(d.contact.behance) + '" rel="noopener">Behance</a>' +
      '</div></div></section>' +
      '<footer><div class="wrap"><span>© ' + new Date().getFullYear() + ' ' + esc(p.shortName) + '. Hosted on GitHub Pages.</span>' +
      '<span>Press <code>`</code> to switch to the console.</span></div></footer>';

    $('#content').innerHTML = html;

    // skills filter
    var q = $('#skill-q'), chips = $$('.chip[data-skill]'), empty = $('#skill-empty');
    q.addEventListener('input', function () {
      var v = q.value.trim().toLowerCase(), hits = 0;
      chips.forEach(function (ch) {
        var hit = v && ch.getAttribute('data-skill').indexOf(v) !== -1;
        if (hit) hits++;
        ch.classList.toggle('hit', !!hit);
        ch.classList.toggle('miss', !!v && !hit);
      });
      empty.hidden = !(v && hits === 0);
      empty.textContent = v && hits === 0 ? 'No exact match for "' + q.value.trim() + '". Ask me anyway, I pick up tools fast.' : '';
    });

    // tabs (arrow keys move between them)
    var tabs = $$('[role="tab"]');
    function select(tab) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t); });
      t.addEventListener('keydown', function (e) {
        var n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (n) { var next = tabs[(i + n + tabs.length) % tabs.length]; select(next); next.focus(); }
      });
    });
    $$('[data-console-link]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); setMode('console'); }); });

    if (location.hash && location.hash !== '#console') { var el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView(); }
  }

  function li(x) { return '<li>' + esc(x) + '</li>'; }
  function linkRow(x) { return '<li><a href="' + esc(x.url) + '" rel="noopener"><strong>' + esc(x.name) + '</strong><span>' + esc(x.kind) + '</span></a></li>'; }
  function siteCard(c) {
    var links = c.links || [{ label: 'Visit ' + c.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''), url: c.url }];
    return '<li class="repo site"><h3>' + esc(c.name) + '</h3><div class="kind">' + esc(c.kind) + '</div>' +
      '<p>' + esc(c.description) + '</p>' +
      (c.tags ? '<ul class="tags">' + c.tags.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '') +
      '<div class="site-links">' + links.map(function (l) { return '<a class="btn ghost sm" href="' + esc(l.url) + '" rel="noopener">' + esc(l.label) + '</a>'; }).join('') + '</div></li>';
  }
  function repoCard(r) {
    var lang = r.language || '';
    return '<li class="repo" data-repo="' + esc(r.url.split('/').pop().toLowerCase()) + '"><h3><a href="' + esc(r.url) + '" rel="noopener">' + esc(r.name) + '</a></h3>' +
      '<p>' + esc(r.description || 'No description yet.') + '</p>' +
      '<div class="meta">' + (lang ? '<span class="lang" style="--lang:' + (LANG_COLORS[lang] || '#888') + '">' + esc(lang) + '</span>' : '') +
      (r.kind ? '<span>' + esc(r.kind) + '</span>' : '') + '<span class="stars"></span></div></li>';
  }
  function shell(title, copy, body) {
    return '<div class="shell"><div class="shell-bar"><b>' + esc(title) + '</b><button class="copy" type="button" data-copy="' + esc(copy) + '">Copy</button></div><div class="shell-body" style="white-space:pre">' + body + '</div></div>';
  }

  /* Live GitHub data: adds star counts and lists repos not featured above. */
  function loadGitHub() {
    var cached = null;
    try { cached = JSON.parse(sessionStorage.getItem('fg-gh') || 'null'); } catch (e) {}
    var p = cached ? Promise.resolve(cached) :
      fetch('https://api.github.com/users/' + GH_USER + '/repos?per_page=100&sort=pushed')
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (list) {
          var slim = list.map(function (r) { return { name: r.name, description: r.description, language: r.language, stars: r.stargazers_count, fork: r.fork, url: r.html_url, archived: r.archived }; });
          try { sessionStorage.setItem('fg-gh', JSON.stringify(slim)); } catch (e) {}
          return slim;
        });
    p.then(function (repos) {
      var featured = {};
      $$('[data-repo]').forEach(function (el) { featured[el.getAttribute('data-repo')] = el; });
      var extra = [];
      repos.forEach(function (r) {
        var el = featured[r.name.toLowerCase()];
        if (el) { if (r.stars) el.querySelector('.stars').textContent = '★ ' + r.stars; }
        else if (!r.fork && !r.archived && r.name.toLowerCase() !== GH_USER && !/\.github\.io$/i.test(r.name)) extra.push(r);
      });
      var more = $('#more-repos');
      if (extra.length && more) {
        more.innerHTML = 'Also on GitHub: ' + extra.slice(0, 10).map(function (r) {
          return '<a href="' + esc(r.url) + '" rel="noopener">' + esc(r.name) + '</a>';
        }).join(', ') + '. <a href="' + esc(data.contact.github) + '?tab=repositories" rel="noopener">See all repositories</a>.';
      }
    }).catch(function () { /* the static list already stands on its own */ });
  }

  /* ================= CONSOLE ================= */
  var out = $('#term-out'), input = $('#term-in'), booted = false, cmdHistory = [], hIdx = 0;
  var COMMANDS = ['help', 'guide', 'about', 'experience', 'skills', 'capabilities', 'projects', 'education', 'goals', 'contact', 'api', 'all', 'open', 'whoami', 'clear', 'web'];

  function cols() { var w = out.clientWidth || 700; var ch = parseFloat(getComputedStyle(out).fontSize) * 0.6; return Math.max(32, Math.min(76, Math.floor(w / ch) - 1)); }
  function print(h) { out.insertAdjacentHTML('beforeend', h + '\n'); }
  function rule(t) { var n = cols() - t.length - 4; return '\n<span class="rule">── </span><span class="h">' + esc(t) + '</span> <span class="rule">' + '─'.repeat(Math.max(2, n)) + '</span>'; }
  function wrapText(t, indent, width) {
    width = (width || cols()) - indent; var words = String(t).split(/\s+/), lines = [], line = '';
    words.forEach(function (w) { if (!line) line = w; else if ((line + ' ' + w).length <= width) line += ' ' + w; else { lines.push(line); line = w; } });
    if (line) lines.push(line);
    var pad = ' '.repeat(indent);
    return lines.map(function (l) { return pad + esc(l); }).join('\n');
  }
  function bullet(t) { var w = wrapText(t, 6).replace(/^ {6}/, ''); return '    <span class="y">›</span> ' + w; }
  function link(url, label) { return '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(label || url) + '</a>'; }

  function banner() {
    var d = data, w = Math.min(cols(), 72) - 2;
    var row = function (t, cls) { t = t.length > w ? t.slice(0, w - 1) + '.' : t; return '<span class="rule">│</span><span class="' + cls + '">' + esc(t + ' '.repeat(w - t.length)) + '</span><span class="rule">│</span>'; };
    return '<span class="rule">╭' + '─'.repeat(w) + '╮</span>\n' + row('', 'w') + '\n' + row('  ' + d.profile.shortName, 'w') + '\n' + row('  ' + d.profile.headline, 'c') + '\n' +
      row('  ' + d.profile.location, 'g') + '\n' + row('  ' + d.profile.availability, 'g') + '\n' + row('', 'w') + '\n<span class="rule">╰' + '─'.repeat(w) + '╯</span>';
  }

  var sections = {
    about: function (d) {
      var s = rule('About') + '\n\n' + wrapText(d.profile.summary, 2) + '\n\n';
      s += d.profile.highlights.map(function (h) { return '  <span class="y">' + esc(h.value.padStart(7)) + '</span>  ' + wrapText(h.label, 11).replace(/^ {11}/, ''); }).join('\n');
      s += '\n\n  <span class="w">Ventures</span>\n' + d.profile.ventures.map(function (v) { return '    <span class="y">•</span> ' + link(v.url, v.name) + '  <span class="g">' + esc(v.note) + '</span>'; }).join('\n');
      return s;
    },
    experience: function (d) {
      return rule('Experience') + d.experience.map(function (j) {
        return '\n\n  <span class="w">' + esc(j.role) + '</span>\n  <span class="c">' + esc(j.company) + '</span>  <span class="g">' + esc(j.location) + '</span>  <span class="y">' + esc(j.period) + '</span>\n' +
          j.points.map(bullet).join('\n') + '\n      <span class="g">' + esc(j.tags.join('  ')) + '</span>';
      }).join('');
    },
    skills: function (d) {
      var kw = Math.min(26, Math.floor(cols() / 3));
      return rule('Skills') + '\n\n' + d.skills.map(function (g) {
        var body = wrapText(g.items.join(', '), kw + 2).replace(/^ +/, '');
        var label = g.group.length > kw - 1 ? g.group + '\n' + ' '.repeat(kw + 2) : g.group + ' '.repeat(kw - g.group.length);
        return '  <span class="y">' + esc(label) + '</span>' + body;
      }).join('\n') + '\n\n  <span class="g">Certified:</span> ' + esc(d.certifications[0].name);
    },
    capabilities: function (d) {
      return rule('What I can do for you') + d.capabilities.map(function (c) { return '\n\n  <span class="c">' + esc(c.title) + '</span>\n' + wrapText(c.text, 4); }).join('');
    },
    projects: function (d) {
      var s = rule('Open source on GitHub') + d.projects.map(function (p) {
        return '\n\n  ' + link(p.url, p.name) + '  <span class="g">' + esc(p.kind + ', ' + p.language) + '</span>\n' + wrapText(p.description, 4);
      }).join('');
      s += '\n' + rule('Sites & apps I built') + d.clientWork.filter(function (c) { return c.featured; }).map(function (c) {
        var links = c.links ? c.links.map(function (l) { return link(l.url, l.label); }).join('  ') : link(c.url, c.url.replace(/^https?:\/\//, ''));
        return '\n\n  <span class="w">' + esc(c.name) + '</span>  <span class="g">' + esc(c.kind) + '</span>\n' + wrapText(c.description, 4) + '\n    ' + links;
      }).join('') + '\n\n  <span class="w">Also</span>\n' + d.clientWork.filter(function (c) { return !c.featured; }).map(function (c) { return '    <span class="y">•</span> ' + link(c.url, c.name) + '  <span class="g">' + esc(c.kind) + '</span>'; }).join('\n');
      s += '\n' + rule('Design on Behance') + '\n\n' + d.design.map(function (x) { return '  <span class="y">•</span> ' + link(x.url, x.name) + '  <span class="g">' + esc(x.kind) + '</span>'; }).join('\n');
      return s;
    },
    education: function (d) {
      var e = d.education[0], c = d.certifications[0];
      return rule('Education & certification') + '\n\n  <span class="w">' + esc(e.degree) + '</span>\n  <span class="c">' + esc(e.school) + '</span>  <span class="y">' + esc(e.period) + '</span>  ' + esc(e.detail) +
        '\n\n  <span class="w">' + esc(c.name) + '</span>\n  <span class="g">Credential ' + esc(c.id) + '</span>';
    },
    goals: function (d) {
      return rule('Goals') + '\n\n  <span class="y">Looking for</span>\n' + d.goals.lookingFor.map(bullet).join('\n') +
        '\n\n  <span class="y">Growing into</span>\n' + d.goals.growingInto.map(bullet).join('\n') +
        '\n\n  <span class="y">How I work</span>\n<span class="w">' + wrapText(d.goals.workStyle, 6) + '</span>' +
        '\n\n  <span class="g">Writing:</span> ' + link(d.writing.url, d.writing.name);
    },
    contact: function (d) {
      var kv = function (k, v, href) { return '  <span class="g">' + (k + '          ').slice(0, 10) + '</span> ' + link(href || v, v.replace(/^https?:\/\/(www\.)?/, '')); };
      return rule('Contact') + '\n\n' + kv('Email', d.contact.email, 'mailto:' + d.contact.email) + '\n' + kv('LinkedIn', d.contact.linkedin) + '\n' + kv('GitHub', d.contact.github) + '\n' + kv('Behance', d.contact.behance) +
        '\n\n  <span class="w">' + esc(d.profile.availability) + '.</span>';
    },
    api: function (d) {
      var base = d.meta.site + '/api/v1';
      return rule('Use the API') + '\n\n' + wrapText('Run the same portfolio in PowerShell, or pull any section as JSON.', 2) + '\n\n' +
        '  <span class="g"># interactive console app</span>\n  <span class="y">PS&gt;</span> <span class="c">irm</span> fedeguzman.com/cli.ps1 | <span class="c">iex</span>\n\n' +
        '  <span class="g"># one section as objects</span>\n  <span class="y">PS&gt;</span> <span class="c">irm</span> ' + esc(base) + '/projects.json | <span class="c">ft</span> name, language\n\n' +
        '  <span class="g"># list every endpoint</span>\n  <span class="y">PS&gt;</span> <span class="c">irm</span> ' + esc(base) + '/index.json | <span class="c">%</span> endpoints\n\n' +
        '  <span class="g">Reference:</span> ' + link('api/', d.meta.site.replace('https://', '') + '/api/');
    }
  };
  sections.guide = function (d) {
    var h = d.help, s = rule('How to use this API') + '\n\n' + wrapText(h.intro, 2) + '\n\n  <span class="y">Getting started</span>';
    h.steps.forEach(function (st, i) {
      s += '\n\n  <span class="y">' + (i + 1) + '.</span> <span class="w">' + esc(st.title) + '</span>\n' + wrapText(st.text, 5);
      if (st.command) s += '\n     <span class="y">' + esc(st.prompt || 'PS>') + '</span> <span class="c">' + esc(st.command) + '</span>';
    });
    s += '\n\n  <span class="y">Commands in PowerShell</span>\n' + h.commands.map(function (c) {
      return '    <span class="c">' + esc(c.command) + '</span>\n' + wrapText(c.does, 6).replace(/^/, '<span class="g">') + '</span>';
    }).join('\n');
    s += '\n\n  <span class="y">Examples</span>' + h.examples.map(function (e) {
      return '\n\n    <span class="g">' + esc(e.title) + '</span>\n    <span class="y">' + (e.shell === 'bash' ? '$' : 'PS&gt;') + '</span> <span class="c">' + esc(e.command) + '</span>';
    }).join('');
    s += '\n\n  <span class="y">If something goes wrong</span>' + h.troubleshooting.map(function (t) {
      return '\n\n    <span class="w">' + esc(t.problem) + '</span>\n' + wrapText(t.fix, 4);
    }).join('');
    s += '\n\n' + wrapText('In this browser console, type help for the list of commands. Full reference: fedeguzman.com/api', 2);
    return s;
  };
  var ORDER = ['about', 'experience', 'skills', 'capabilities', 'projects', 'education', 'goals', 'contact', 'api'];
  var ALIASES = { '1': 'about', '2': 'experience', '3': 'skills', '4': 'capabilities', '5': 'projects', '6': 'education', '7': 'goals', '8': 'contact', '9': 'api', 'g': 'guide', 'docs': 'guide', 'tutorial': 'guide', 'how': 'guide', 'sites': 'projects', 'apps': 'projects', 'cv': 'experience', 'work': 'projects', 'resume': 'experience', 'ls': 'help', 'dir': 'help', 'get-help': 'help', '?': 'help', 'cls': 'clear', 'exit': 'web', 'quit': 'web', 'q': 'web', 'fede': 'help', 'a': 'all', 'm': 'help', 'menu': 'help' };

  function help() {
    var rows = [['about', 'who I am'], ['experience', 'work history'], ['skills', 'tools and languages'], ['capabilities', 'what I can do for you'], ['projects', 'code, client sites, design'],
      ['education', 'degree and certification'], ['goals', 'what I\'m looking for'], ['contact', 'how to reach me'], ['api', 'use this from PowerShell'], ['guide', 'step-by-step API help'],
      ['all', 'everything at once'], ['open &lt;github|linkedin|behance|email&gt;', ''], ['clear', 'clear the screen'], ['web', 'back to the web version']];
    return rule('Commands') + '\n\n' + rows.map(function (r, i) {
      var key = i < 9 ? '<span class="y">[' + (i + 1) + ']</span> ' : '    ';
      return '  ' + key + '<span class="c">' + r[0] + '</span>' + (r[1] ? ' '.repeat(Math.max(1, 14 - r[0].length)) + '<span class="g">' + r[1] + '</span>' : '');
    }).join('\n') + '\n\n  <span class="g">Tab completes, ↑ ↓ walk history, ` switches modes.</span>';
  }

  function run(raw) {
    var line = raw.trim();
    print('<span class="y">PS</span> <span class="c">fede:\\</span><span class="y">&gt;</span> ' + esc(line));
    if (!line) return;
    cmdHistory.push(line); hIdx = cmdHistory.length;
    var parts = line.toLowerCase().replace(/^fede\s+/, '').split(/\s+/), cmd = ALIASES[parts[0]] || parts[0];
    if (!data) { print('<span class="r">  Data is still loading. Try again in a moment.</span>'); return; }
    if (cmd === 'clear') { out.innerHTML = ''; return; }
    if (cmd === 'web') { setMode('web'); return; }
    if (cmd === 'help' && parts[1]) { cmd = ALIASES[parts[1]] || parts[1]; if (cmd === 'api') cmd = 'guide'; }
    if (cmd === 'help') { print(help()); return; }
    if (cmd === 'whoami') { print('  <span class="w">' + esc(data.profile.name) + '</span>\n  <span class="g">' + esc(data.profile.roles.join(' / ')) + '</span>'); return; }
    if (cmd === 'all') { print(ORDER.map(function (k) { return sections[k](data); }).join('\n')); return; }
    if (cmd === 'open') {
      var where = parts[1], targets = { github: data.contact.github, linkedin: data.contact.linkedin, behance: data.contact.behance, email: 'mailto:' + data.contact.email, newsletter: data.writing.url };
      if (targets[where]) { window.open(targets[where], '_blank', 'noopener'); print('  <span class="ok">Opened ' + esc(where) + '.</span>'); }
      else print('  <span class="r">open what?</span> Try: open github, open linkedin, open behance, open email');
      return;
    }
    var match = sections[cmd] ? cmd : ORDER.filter(function (k) { return cmd.length >= 3 && k.indexOf(cmd) === 0; })[0];
    if (match) { print(sections[match](data)); return; }
    print('  <span class="r">\'' + esc(parts[0]) + '\' isn\'t a command here.</span> Type <span class="c">help</span> to see what is.');
  }

  function scrollDown() { var last = $('#term-form'); last.scrollIntoView({ block: 'end' }); }

  function bootConsole() {
    if (booted || !data) return;
    booted = true;
    print(banner());
    print('\n  Welcome. Type a command, or tap one below. Start with <span class="c">help</span>.');
    print(help());
    $('#term-hints').innerHTML = ['help', 'about', 'experience', 'skills', 'projects', 'goals', 'contact', 'guide', 'clear', 'web'].map(function (c) { return '<button type="button" data-cmd="' + c + '">' + c + '</button>'; }).join('');
  }

  $('#term-form').addEventListener('submit', function (e) { e.preventDefault(); var v = input.value; input.value = ''; run(v); scrollDown(); });
  $('#term-hints').addEventListener('click', function (e) { var b = e.target.closest('[data-cmd]'); if (!b) return; run(b.getAttribute('data-cmd')); scrollDown(); });
  $('#term').addEventListener('click', function (e) { if (!e.target.closest('a,button') && !getSelection().toString()) input.focus({ preventScroll: true }); });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowUp') { if (hIdx > 0) { hIdx--; input.value = cmdHistory[hIdx]; } e.preventDefault(); }
    else if (e.key === 'ArrowDown') { if (hIdx < cmdHistory.length - 1) { hIdx++; input.value = cmdHistory[hIdx]; } else { hIdx = cmdHistory.length; input.value = ''; } e.preventDefault(); }
    else if (e.key === 'Tab') {
      var v = input.value.trim().toLowerCase(); if (!v) return;
      var m = COMMANDS.filter(function (c) { return c.indexOf(v) === 0; });
      e.preventDefault();
      if (m.length === 1) input.value = m[0] + ' ';
      else if (m.length > 1) print('  <span class="g">' + m.join('  ') + '</span>');
    } else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); out.innerHTML = ''; }
  });
})();
