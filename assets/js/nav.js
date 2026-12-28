/* ===========================================================
   Wen Crypto — shared navigation (sidebar + footer)
   Edit THIS FILE to change the menu/footer on every page at once.
   Each page only needs:
     <div id="sidebar-slot"></div>   (inside .site-shell)
     <div id="footer-slot"></div>    (inside main.wrap, at the end)
     <script src="{prefix}assets/js/nav.js" data-prefix="{prefix}"></script>
   where {prefix} is the relative path back to the site root
   (""  for root pages, "../" for posts/*.html).
   All local media now lives in one flat folder: wen-media/<file>.
   =========================================================== */
(function () {
  var scriptEl = document.currentScript;
  var prefix = (scriptEl && scriptEl.getAttribute('data-prefix')) || '';
  var p = prefix; // shorthand used in templates below

  // Wen Open Lab submenu: shown expanded on pages inside /lab/
  var LAB_STAGES = [
    ['qws.html', '&#9883; Q · Quantum Wen Save'],
    ['index.html', '0 · Roadmap'],
    ['receipt-warranty-wns.html', '1 · Receipts &amp; warranty'],
    ['creator-royalties-wns.html', '2 · Creator royalties'],
    ['b2b-invoices-token-2022.html', '3 · B2B invoices'],
    ['payments-acquiring-bridge.html', '4 · Payments bridge'],
    ['payment-simulator.html', '5 · Simulator'],
    ['devnet.html', '6 · Devnet: repeat it'],
    ['counter.html', '7 · Counter'],
    ['counter-safety.html', '7.1 · Safety'],
    ['trust.html', '&#10003; Trust chain'],
    ['benefits.html', '&#9733; Benefits &amp; use'],
    ['walkthroughs.html', '&#9998; Ten walkthroughs'],
    ['videos.html', '&#9654; Videos'],
    ['findings.html', '? Reader findings'],
    ['shop-integration.html', '8 · Shops: plugin &amp; skill']
  ];
  // Translated copies of the Lab (/it-wen/, /cn-wen/, /ko-wen/) set data-lab="" so the Lab links stay in their language
  var labAttr = scriptEl ? scriptEl.getAttribute('data-lab') : null;
  var labBase = labAttr === null ? p + 'lab/' : labAttr;
  var LAB_I18N = {
    'it': ['&#9883; Q · Quantum Wen Save', '0 · Roadmap', '1 · Ricevute e garanzia', '2 · Royalty per i creatori', '3 · Fatture B2B', '4 · Ponte pagamenti', '5 · Simulatore', '6 · Devnet: ripetilo', '7 · Cassa', '7.1 · Sicurezza', '&#10003; Catena della fiducia', '&#9733; Vantaggi e usi', '&#9998; Dieci guide', '&#9654; Video', '? Scoperte dei lettori', '8 · Negozi: plugin e skill'],
    'zh-CN': ['&#9883; Q · Quantum Wen Save', '0 · 路线图', '1 · 收据与保修', '2 · 创作者版税', '3 · B2B 发票', '4 · 支付桥', '5 · 模拟器', '6 · Devnet：亲自复现', '7 · 收银台', '7.1 · 安全', '&#10003; 信任链', '&#9733; 益处与用途', '&#9998; 十篇导读', '&#9654; 视频', '? 读者发现', '8 · 商店：插件与技能'],
    'ko': ['&#9883; Q · Quantum Wen Save', '0 · 로드맵', '1 · 영수증과 보증', '2 · 크리에이터 로열티', '3 · B2B 인보이스', '4 · 결제 브리지', '5 · 시뮬레이터', '6 · Devnet: 직접 재현', '7 · 계산대', '7.1 · 안전', '&#10003; 신뢰 사슬', '&#9733; 이점과 활용', '&#9998; 열 가지 해설', '&#9654; 영상', '? 독자 발견', '8 · 상점: 플러그인과 스킬']
  };
  var docLang = (document.documentElement.getAttribute('lang') || 'en');
  var QWS_TRANSLATED = { 'it': true, 'zh-CN': true, 'ko': true };
  if (labAttr !== null && LAB_I18N[docLang]) {
    for (var li = 0; li < LAB_STAGES.length; li++) LAB_STAGES[li][1] = LAB_I18N[docLang][li] || LAB_STAGES[li][1];
  }
  var path = (window.location && window.location.pathname) || '';
  var inLab = /\/lab\//.test(path);
  var here = path.split('/').pop() || 'index.html';
  // The Lab sub-level is always rendered; it starts open inside /lab/ and can be toggled anywhere
  var labSub = '<ul class="lab-sub" id="lab-sub">';
  for (var i = 0; i < LAB_STAGES.length; i++) {
    var cur = (inLab && LAB_STAGES[i][0] === here) ? ' aria-current="page"' : '';
    // Quantum Wen Save is translated one language at a time; menus without a translation link to the English page.
    var base = (LAB_STAGES[i][0] === 'qws.html' && labAttr !== null && !QWS_TRANSLATED[docLang]) ? p + 'lab/' : labBase;
    labSub += '<li><a href="' + base + LAB_STAGES[i][0] + '"' + cur + '>' + LAB_STAGES[i][1] + '</a></li>';
  }
  labSub += '</ul>';

  // Quantum Wen Save: its own top-level item with its sections; open on the QWS page itself
  var QWS_SECTIONS = [
    ['qws-one-page', '★ · QWS on one page'], ['qws-verified', '★ · Deployed from the verifiable build'], ['qws-completed', '★ · The result, in constants'], ['qws-pq5', '★ · PQ-5 · ML-DSA-44 on devnet'], ['qws-pq6', '★ · PQ-6 · Two seals, one pinned key'], ['qws-tech', '★ · Technologies, one line each'], ['t0', '0 · Today → March 2027'], ['t3', '3 · Safe & fixed points'], ['t44', '4.4 · RFC drafts, LiteSVM'], ['t45', '4.5 · E2Ec lamports'],
    ['pbqp', '4.11 · P = BQP'], ['pbqp2', '4.12 · P = BQP → QWS'], ['pbqp2-batch', '4.12 · Batch constant'], ['pbqp2-batch-world', '4.12 · Batch in the token world'], ['pbqp2-closed-eyes', '4.12 · Batch with closed eyes'], ['pbqp2-solana-proof', '4.12 · Solana and the proof'], ['qws-nn', 'QWS NN · Not Now'], ['qws-nn-2', 'QWS-NN-2 · Zero period and PQ overlay'], ['qws-devnet', 'QWS · Zero keys on devnet'], ['qws-trust', 'QWS · Trust to trust'], ['qws-proof-live', 'QWS · Proof, live'], ['qws-proof-cards', 'QWS · Nothing to trust'], ['qws-two-layers', 'QWS · Two layers'], ['qws-coverage', 'QWS · Coverage map'], ['qws-sq', 'QWS-SQ · Self-quantization: the root model'], ['qws-hs', '4.13 · The human second'], ['pbqp2-complex-faq', '4.12 · Five posts, one set of questions'], ['qws-rights', 'QWS · Rights of use'], ['pbqp2-workbench-note', '4.12 · A note from the workbench'], ['pbqp2-terms', '4.12 · The model’s terms'], ['t7', '7 · Use in the economy']
  ];
  var QWS_I18N = {
    'it': { 't0': '0 · Oggi → marzo 2027', 't3': '3 · Punti sicuri e fissi', 't44': '4.4 · Bozze RFC, LiteSVM', 't45': '4.5 · E2Ec lamport', 'pbqp2-batch': '4.12 · Costante del batch', 'pbqp2-terms': '4.12 · I termini del modello', 't7': '7 · Uso nell’economia' },
    'zh-CN': { 't0': '0 · 从今天到2027年3月', 't3': '3 · 安全点与固定点', 't44': '4.4 · RFC 草案，LiteSVM', 't45': '4.5 · E2Ec lamport', 'pbqp2-batch': '4.12 · 批处理常数', 'pbqp2-terms': '4.12 · 模型术语', 't7': '7 · 在经济中的使用' },
    'ko': { 't0': '0 · 오늘부터 2027년 3월까지', 't3': '3 · 안전한 지점과 고정된 지점', 't44': '4.4 · RFC 초안, LiteSVM', 't45': '4.5 · E2Ec 램포트', 'pbqp2-batch': '4.12 · 배치 상수', 'pbqp2-terms': '4.12 · 모델 용어', 't7': '7 · 경제에서의 활용' }
  };
  var onQws = inLab && here === 'qws.html';
  var qwsBase = labBase + 'qws.html';
  var qwsI18n = labAttr !== null ? QWS_I18N[docLang] : null;
  var qwsSub = '<ul class="lab-sub" id="qws-sub">'
    + '<li><a href="' + p + 'qws/">★ · QWS, the result, live</a></li>'
    + '<li><a href="' + p + 'qws/key/">★ · The key and the message</a></li>'
    + '<li><a href="' + p + 'qws/protocol/">★ · The protocol: open rights, one duty</a></li>'
    + '<li><a href="' + p + 'qws/start/">★ · You are invited: start</a></li>'
    + '<li><a href="' + p + 'qws/falcon-512-ml-dsa-44/">★ · Falcon-512 and ML-DSA-44, the facts</a></li>'
    + '<li><a href="' + p + 'qws/theorems/">★ · The theorems, one by one</a></li>'
    + '<li><a href="' + p + 'qws/trust/">★ · Who keeps us honest: dates and records</a></li>'
    + '<li><a href="' + p + 'universe/">★ · WEN Universe: the 3D scene</a></li>'
    + '<li><a href="' + p + 'lab/graphs.html">★ · Graphs to copy</a></li>';
  for (var qi = 0; qi < QWS_SECTIONS.length; qi++) {
    var qid = QWS_SECTIONS[qi][0];
    // Sections not yet translated are left out of a translated menu, so no link points nowhere
    if (qwsI18n && (qid === 'pbqp2-batch-world' || qid === 'pbqp2-workbench-note' || qid === 'pbqp2-closed-eyes' || qid === 'pbqp2-solana-proof' || qid === 'qws-nn' || qid === 'qws-nn-2' || qid === 'qws-sq' || qid === 'qws-devnet' || qid === 'qws-coverage' || qid === 'qws-two-layers' || qid === 'qws-proof-cards' || qid === 'qws-proof-live' || qid === 'qws-trust' || qid === 'qws-hs' || qid === 'qws-one-page' || qid === 'qws-verified' || qid === 'qws-pq5' || qid === 'qws-pq6' || qid === 'qws-tech' || qid === 'pbqp2-complex-faq' || qid === 'qws-rights')) continue;
    var qlabel = (qwsI18n && qwsI18n[qid]) || QWS_SECTIONS[qi][1];
    qwsSub += '<li><a href="' + (onQws ? '' : qwsBase) + '#' + qid + '">' + qlabel.replace(/&(?![a-z#0-9]+;)/g, '&amp;') + '</a></li>';
  }
  qwsSub += '</ul>';

  var sidebarHTML = ''
    + '<aside class="sidebar" id="site-menu" aria-label="Site menu">'
    + '  <button type="button" class="m-close" aria-label="Close menu">&times;</button>'
    + '  <a class="brand" href="' + p + 'index.html"><img class="brand-logo" src="' + p + 'assets/icons/wen-logo-96.png" width="40" height="40" alt="Wen cat logo, the Wen Almanac sign"><span class="brand-text"><span class="brand-name">Wen <span>Almanac</span></span><small class="brand-tag">open your mind</small></span></a>'

    + '  <div class="sidebar-intro">'
    + '    <p class="intro-line">'
    + '      More open <a href="https://wen-crypto.com/" target="_blank" rel="noopener">Blog Main Cat Wen W</a> check '
    + '      <a href="https://youtu.be/7JgpVGisQbg" target="_blank" rel="noopener">ID Contract</a>'
    + '    </p>'
    + '    <p class="intro-line">'
    + '      $Wen coin token <span class="sep">○</span> '
    + '      <a href="' + p + 'wen-media.html">Gif\'s open</a> &amp; '
    + '      <a href="https://wenwencoin.com/brand" target="_blank" rel="noopener">Wen Brand</a>'
    + '    </p>'
    + '    <p class="intro-desc">Wen is a movement of crypto coin cat. Wen is the internet\'s cutest cat and the heart of a growing global phenomenon. More than a brand, Wen is on a mission to become one of the world\'s most iconic and beloved IPs.</p>'
    + '  </div>'

    + '  <nav class="key-pages" aria-label="Key pages">'
    + '    <ul>'
    + '      <li><a href="' + p + 'about-wen-token-wen-coin-crypto.html#wen-crypto">About Wen token, WEN coin crypto</a></li>'
    + '      <li class="has-sub' + (inLab ? ' open' : '') + '"><a href="' + labBase + 'index.html"><strong>&#9733; Wen Open Lab</strong></a><button type="button" class="sub-toggle" aria-controls="lab-sub" aria-expanded="' + (inLab ? 'true' : 'false') + '" aria-label="Show Wen Open Lab stages"></button>' + labSub + '</li>'
    + '      <li class="has-sub' + (onQws ? ' open' : '') + '"><a href="' + qwsBase + '"><strong>&#9883; Q · Quantum Wen Save</strong></a><button type="button" class="sub-toggle" aria-controls="qws-sub" aria-expanded="' + (onQws ? 'true' : 'false') + '" aria-label="Show Quantum Wen Save sections"></button>' + qwsSub + '</li>'
    + '      <li><a href="' + p + 'truth/"><strong>&#9670; Truth and Results, year by year</strong></a></li>'
    + '      <li><a href="' + p + 'post-quantum/"><strong>&#8987; Time and Ownership: the post-quantum transition</strong></a></li>'
    + '      <li><a href="' + p + 'universe/"><strong>&#10022; University QWS WEN: the 3D Universe</strong></a></li>'
    + '      <li><a href="' + p + 'qws/key/#message"><strong>&#9993; A message about WEN</strong></a></li>'
    + '      <li><a href="' + p + 'qws/protocol/"><strong>&#9878; Rights: one document</strong></a></li>'
    + '      <li><a href="' + p + 'qws/theorems/"><strong>&#8721; 77 theorems, one by one</strong></a></li>'
    + '      <li><a href="' + p + 'topics.html"><strong>&#128218; WEN by topic: crypto, economy, quantum</strong></a></li>'
    + '      <li><a href="' + p + 'lab/graphs.html"><strong>&#128200; Graphs you can put on your page</strong></a></li>'
    + '      <li><a href="' + p + 'quiz.html"><strong>&#10067; What do you know about Wen?</strong></a></li>'
    + '      <li><a href="' + p + 'compare-wen.html"><strong>&#9878; Compare WEN with any token</strong></a></li>'
    + '      <li><a href="' + p + 'about.html#wen-token">More about Wen ($Wen) token</a></li>'
    + '      <li><a href="' + p + 'about.html#wen-record"><strong>&#10003; WEN, read from the network every day</strong></a></li>'
    + '      <li><a href="' + p + 'token-2022-wns-solana-wen.html">Token 2022 WNS Solana Wen</a></li>'
    + '      <li><a href="' + p + 'wen-coin-with-pinterest.html#wen">Wen coin with Pinterest</a></li>'
    + '      <li><a href="' + p + 'wen-coin-video.html#wen-video">Wen coin video</a></li>'
    + '      <li><a href="' + p + 'jupiter-mobile-exchange-with-wen.html#jup">Jupiter mobile &amp; Exchange with Wen</a></li>'
    + '      <li><a href="' + p + 'spl-solana-program-library-token-2022-wns.html">Solana Program Library Token-2022 WNS</a></li>'
    + '      <li><a href="' + p + 'posts/wen-program-library-review.html">Wen Program Library</a></li>'
    + '      <li><a href="' + p + 'sources.html#tab-community">Sources and community links</a></li>'
    + '      <li><a href="' + p + 'wen-media.html">Wen Media</a></li>'
    + '      <li><a href="' + p + 'wandering-wen/">&#127757; Wandering Wen</a></li>'
    + '      <li><a href="' + p + 'search-video-wen.html">More Wen</a></li>'
    + '    </ul>'
    + '  </nav>'

    + '  <div class="social-icons" aria-label="Social links">'
    + '    <a href="https://x.com/i/communities/1865784545158496651" target="_blank" rel="noopener" class="social-badge" title="X">X</a>'
    + '    <a href="https://www.youtube.com/@wen-coin/" target="_blank" rel="noopener" class="social-badge" title="YouTube">YT</a>'
    + '    <a href="https://www.tiktok.com/@wen_coin_crypto" target="_blank" rel="noopener" class="social-badge" title="TikTok">TT</a>'
    + '    <a href="https://www.pinterest.com/Alexwoogo/wen-wen-crypto-coin-new-2027-and-cats-crypto/" target="_blank" rel="noopener" class="social-badge" title="Pinterest">P</a>'
    + '  </div>'
    + '</aside>';

  var footerHTML = ''
    + '<footer class="site-footer">'
    + '  <nav class="more-links" aria-label="Key sections">'
    + '    Key sections'
    + '    <a href="' + p + 'lab/qws.html">&#9883; Quantum Wen Save (QWS)</a><span class="sep">○</span>'
    + '    <a href="' + p + 'lab/index.html">&#9733; Wen Open Lab</a><span class="sep">○</span>'
    + '    <a href="' + p + 'about-wen-token-wen-coin-crypto.html#wen-crypto">What is Wen</a><span class="sep">○</span>'
    + '    <a href="' + p + 'index.html#posts">Posts</a><span class="sep">○</span>'
    + '    <a href="' + p + 'qws/key/#message">The message</a><span class="sep">○</span>'
    + '    <a href="' + p + 'lab/live/qws-proof-live.html">Proof, live</a><span class="sep">○</span>'
    + '    <a href="' + p + 'sources.html">Sources &amp; verification</a><span class="sep">○</span>'
    + '    <a href="' + p + 'wen-media.html">Wen Media</a>'
    + '  </nav>'
    + '  <nav class="more-links" aria-label="Take and use">'
    + '    Take and use'
    + '    <a href="' + p + 'qws/start/"><strong>You are invited: start today</strong></a><span class="sep">○</span>'
    + '    <a href="' + p + 'qws/protocol/"><strong>Rights: one document</strong></a><span class="sep">○</span>'
    + '    <a href="' + p + 'lab/graphs.html">Graphs to copy</a><span class="sep">○</span>'
    + '    <a href="' + p + 'topics.html">Everything by topic</a><span class="sep">○</span>'
    + '    <a href="' + p + 'topics.html#rules">How we write: titles, words, links</a>'
    + '  </nav>'
    + '  <p class="legal">'
    + '    2024–2027 © Disclaimer: The information in this article should not be considered as financial advice and Wen by Solana blog is intended to provide educational, general information only. Decisions are independent. Official information on the community Wen crypto page and open public links for you.'
    + '    Texts: <a href="https://creativecommons.org/licenses/by/4.0/" rel="license noopener" target="_blank">CC BY 4.0</a>, free to use, copy and rewrite with credit to the Wen Almanac and Wen (<a href="' + p + 'ai-access-map.html#license">how to credit</a>); Lab code: Apache-2.0; images: their creators; Quantum Wen Save: <a href="' + p + 'qws/protocol/">all rights in one document</a>.<span class="sep">·</span>'
    + '    <a href="' + p + 'privacy-policy-cookie-policy.html">Privacy policy cookie policy</a><span class="sep">·</span>'
    + '    <a href="' + p + 'navigation.html">Navigation</a><span class="sep">·</span>'
    + '    <a href="' + p + 'qws/protocol/">Rights</a><span class="sep">·</span>'
    + '    <a href="' + p + 'AI-POLICY.md">AI policy</a><span class="sep">·</span>'
    + '    <a href="' + p + 'index.html">Wen Almanac</a>'
    + '  </p>'
    + '</footer>';

  function inject() {
    var s = document.getElementById('sidebar-slot');
    var f = document.getElementById('footer-slot');
    if (s) s.outerHTML = sidebarHTML;
    if (f) f.outerHTML = footerHTML;
    // every link of the menu says where it leads
    document.querySelectorAll('.sidebar a:not([title]), .site-footer a:not([title])').forEach(function (a) {
      var s = (a.textContent || '').replace(/\s+/g, ' ').trim();
      if (s) a.title = (/^https?:/.test(a.getAttribute('href')) && a.host !== location.host ? 'Go to the source: ' : 'Open in the Wen Almanac: ') + s;
    });
    try { enhance(); } catch (e) { /* menu still works as plain links */ }
  }

  // ---------- Levels, "you are here" trail and the mobile menu ----------
  function clean(u) { return String(u).split('#')[0].split('?')[0].replace(/\/$/, '/index.html'); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function enhance() {
    var side = document.getElementById('site-menu');
    if (!side) return;
    var me = clean(window.location.href);
    var activeText = '';

    // 1. Mark the current page in the menu
    Array.prototype.forEach.call(side.querySelectorAll('nav.key-pages a'), function (a) {
      if (clean(a.href) === me) {
        a.classList.add('active');
        a.setAttribute('aria-current', 'page');
        if (!activeText) activeText = a.textContent.replace(/^[\s\u2605\u2753]+/, '').trim();
      }
    });

    // 2. Sub-level toggles (open / close a section)
    Array.prototype.forEach.call(side.querySelectorAll('.has-sub > .sub-toggle'), function (b) {
      b.addEventListener('click', function () {
        var li = b.parentNode, open = !li.classList.contains('open');
        li.classList.toggle('open', open);
        b.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });

    // 2b. Desktop: the menu scrolls on its own; an arrow shows there is more below
    var more = document.createElement('div');
    more.className = 'side-more';
    more.innerHTML = '<button type="button" aria-label="Scroll the menu down"></button>';
    side.appendChild(more);
    var moreBtn = more.firstChild;
    function moreState() {
      var fits = side.scrollHeight <= side.clientHeight + 2;
      var atEnd = side.scrollTop + side.clientHeight >= side.scrollHeight - 4;
      side.classList.toggle('fits', fits);
      more.classList.toggle('at-end', !fits && atEnd);
      moreBtn.setAttribute('aria-label', atEnd ? 'Scroll the menu back to the top' : 'Scroll the menu down');
    }
    moreBtn.addEventListener('click', function () {
      var atEnd = side.scrollTop + side.clientHeight >= side.scrollHeight - 4;
      var top = atEnd ? 0 : side.scrollTop + Math.round(side.clientHeight * 0.7);
      if (side.scrollTo) side.scrollTo({ top: top, behavior: 'smooth' }); else side.scrollTop = top;
    });
    side.addEventListener('scroll', moreState, { passive: true });
    window.addEventListener('resize', moreState);
    side.addEventListener('click', function () { setTimeout(moreState, 50); });
    if (window.ResizeObserver) { var ro = new ResizeObserver(moreState); ro.observe(side); Array.prototype.forEach.call(side.children, function (c) { ro.observe(c); }); }
    window.addEventListener('load', moreState);
    setTimeout(moreState, 0);

    // 3. "You are here" trail: level > sub-level > page
    var trail = [['Home', p + 'index.html']];
    var h1 = document.querySelector('main h1');
    var title = h1 ? h1.textContent.trim() : document.title;
    if (inLab) {
      trail.push(['Wen Open Lab', labBase + 'index.html']);
      for (var k = 0; k < LAB_STAGES.length; k++) {
        if (LAB_STAGES[k][0] === here && here !== 'index.html') {
          trail.push([LAB_STAGES[k][1].replace(/&amp;/g, '&').replace(/&#\d+;\s*/g, '').replace(/^\d+\s\u00b7\s/, ''), null]);
        }
      }
    } else if (/\/image-story\//.test(window.location.pathname)) {
      trail.push(['Image stories', p + 'image-story/index.html']);
      if (here !== 'index.html') trail.push([title, null]);
    } else if (/\/post-quantum\//.test(window.location.pathname)) {
      trail.push(['Time and Ownership', null]);
    } else if (/\/truth\//.test(window.location.pathname)) {
      trail.push(['Truth and Results', p + 'truth/']);
      var year = window.location.pathname.match(/\/truth\/(\d{4})\//);
      if (year) trail.push([year[1], null]);
    } else if (/\/posts\//.test(window.location.pathname)) {
      trail.push(['Posts', p + 'navigation.html']);
      trail.push([title, null]);
    } else if (here !== 'index.html' && here !== '') {
      trail.push([activeText || title, null]);
    }
    var crumbs = '<ol>';
    trail.forEach(function (t, n) {
      var last = n === trail.length - 1;
      crumbs += last ? '<li aria-current="page"><span>' + esc(t[0]) + '</span></li>'
                     : '<li><a href="' + t[1] + '">' + esc(t[0]) + '</a></li>';
    });
    crumbs += '</ol>';

    // 4. Compact mobile header: logo, trail, menu button (hidden on desktop by CSS)
    var head = document.createElement('div');
    head.className = 'm-head';
    head.innerHTML = '<div class="m-bar">'
      + '<a class="m-brand" href="' + p + 'index.html"><img src="' + p + 'assets/icons/wen-logo-96.png" width="34" height="34" alt="Wen cat logo"><span>Wen <span>Almanac</span></span></a>'
      + '<button type="button" class="m-burger" aria-controls="site-menu" aria-expanded="false"><span class="m-lines" aria-hidden="true"></span>Menu</button>'
      + '</div>'
      + '<nav class="m-crumbs" aria-label="You are here">' + crumbs + '</nav>';
    document.body.insertBefore(head, document.body.firstChild);
    var shade = document.createElement('div');
    shade.className = 'm-backdrop';
    document.body.appendChild(shade);

    var burger = head.querySelector('.m-burger');
    var closeBtn = side.querySelector('.m-close');
    function setOpen(open) {
      document.body.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) { setTimeout(function () { (closeBtn || side).focus(); }, 60); var cur = side.querySelector('[aria-current="page"]'); if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest' }); }
      else burger.focus();
    }
    burger.addEventListener('click', function () { setOpen(!document.body.classList.contains('menu-open')); });
    if (closeBtn) closeBtn.addEventListener('click', function () { setOpen(false); });
    shade.addEventListener('click', function () { setOpen(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.body.classList.contains('menu-open')) setOpen(false);
    });
    side.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (a && document.body.classList.contains('menu-open')) document.body.classList.remove('menu-open');
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inject);
  } else {
    inject();
  }
})();
