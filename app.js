/* كل المساعدين — app logic */
(function () {
  'use strict';

  var A = [
    { id: 'altloo', name: 'ألتلو', role: 'المساعد الرئيسي', color: '#7C5CE6', tint: '#F1ECFD',
      desc: 'يرد على أي حاجة، ويوزّع الشغل على باقي الفريق', state: 'شغال', dot: 'on', st: 'بيوزّع المهام' },
    { id: 'mohand', name: 'مهند', role: 'برمجة وتطبيقات', color: '#2E86DE', tint: '#E9F2FC',
      desc: 'يكتب الكود، يصلّح الأعطال، ويجهّز النسخ', state: 'شغال', dot: 'on', st: 'على الإشعارات' },
    { id: 'resha', name: 'ريشة', role: 'تصميم وشكل الشاشات', color: '#E8558E', tint: '#FDECF3',
      desc: 'يرسم الشاشات ويظبّط الألوان والخطوط', state: 'شغال', dot: 'on', st: 'على شاشة الإشعارات' },
    { id: 'baheth', name: 'باحث', role: 'بحث ومعلومات', color: '#E8A33D', tint: '#FDF3E3',
      desc: 'يدوّر ويقارن ويجيب المعلومة بمصدرها', state: 'خلص البحث · مستني قرارك', dot: 'wait', st: '' },
    { id: 'hakim', name: 'حكيم', role: 'تخطيط ومراحل', color: '#2FA97C', tint: '#E9F7F0',
      desc: 'يقسّم الشغل مراحل ويحدّد الأولويات', state: 'شغال', dot: 'on', st: 'خطة ٣ مراحل' },
    { id: 'sout', name: 'صوت', role: 'كتابة وإعلانات وفيديو', color: '#E4593B', tint: '#FDEDE8',
      desc: 'يكتب النصوص والإعلانات وسكريبت الفيديو', state: 'مستني رأيك في الإعلان', dot: 'wait', st: '' },
    { id: 'instinct', name: 'Instinct', role: 'مساعد جوه التطبيق', color: '#12A594', tint: '#E6F6F3',
      desc: 'مصري مباشر، بيقول رأيه وبيشرح خطوة خطوة. مساعد جوه التطبيق بس: مش بيوصل لحساباتك ولا بيبني تطبيقات لوحده',
      state: 'شغال', dot: 'on', st: 'بيراجع الخطة' }
  ];

  function byName(n) {
    for (var i = 0; i < A.length; i++) if (A[i].name === n) return A[i];
    return A[0];
  }

  var LS = 'kul_msgs_v2';
  var msgs = [];
  var replyTo = null;
  var sending = false;

  var elMsgs = document.getElementById('messages');
  var elInput = document.getElementById('input');
  var elSend = document.getElementById('sendBtn');
  var elList = document.getElementById('listBody');
  var screenChat = document.getElementById('screen-chat');
  var screenList = document.getElementById('screen-list');
  var sheetWrap = document.getElementById('sheetWrap');
  var sheetEl = document.getElementById('sheet');

  function now() {
    var d = new Date();
    var h = d.getHours(), m = d.getMinutes();
    return (h < 10 ? '0' + h : h) + ':' + (m < 10 ? '0' + m : m);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---------- api ---------- */
  function deviceId() {
    var d = localStorage.getItem('kul_dev');
    if (!d) {
      d = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      try { localStorage.setItem('kul_dev', d); } catch (e) {}
    }
    return d;
  }

  function token() { try { return localStorage.getItem('kul_tk') || ''; } catch (e) { return ''; } }

  function ensureToken() {
    if (token()) return Promise.resolve(token());
    return api({ op: 'register', device: deviceId() }).then(function (r) {
      if (r && r.token) {
        try { localStorage.setItem('kul_tk', r.token); } catch (e) {}
        return r.token;
      }
      throw new Error('no-token');
    });
  }

  function api(payload) {
    if (payload.op !== 'register' && payload.op !== 'status') {
      var t = token();
      if (t) payload.token = t;
    }
    return apiRaw(payload).then(function (res) {
      if (res && res.error === 'unauthorized' && payload.op !== 'register') {
        try { localStorage.removeItem('kul_tk'); } catch (e) {}
        return ensureToken().then(function () { payload.token = token(); return apiRaw(payload); });
      }
      return res;
    });
  }

  function apiRaw(payload) {
    return new Promise(function (resolve, reject) {
      var base = window.API_BASE || '';
      if (!base) { reject(new Error('no-api')); return; }
      if (window.Native && window.Native.post) {
        var id = 'r' + Date.now() + Math.floor(Math.random() * 1e6);
        window.__pending = window.__pending || {};
        window.__pending[id] = { resolve: resolve, reject: reject };
        try {
          window.Native.post(id, base, JSON.stringify(payload));
        } catch (e) { delete window.__pending[id]; reject(e); return; }
        setTimeout(function () {
          if (window.__pending && window.__pending[id]) {
            delete window.__pending[id];
            reject(new Error('timeout'));
          }
        }, 200000);
        return;
      }
      var cb = 'cb' + Date.now() + Math.floor(Math.random() * 1e6);
      var s = document.createElement('script');
      window[cb] = function (d) { resolve(d); try { delete window[cb]; } catch (e) {} };
      s.src = base + (base.indexOf('?') > -1 ? '&' : '?') + 'cb=' + cb + '&payload=' + encodeURIComponent(JSON.stringify(payload));
      s.onerror = function () { reject(new Error('net')); };
      document.body.appendChild(s);
      setTimeout(function () {
        if (window[cb]) { window[cb] = function () {}; reject(new Error('timeout')); }
      }, 200000);
    });
  }

  window.__nativeDone = function (id, txt) {
    var p = window.__pending && window.__pending[id];
    if (!p) return;
    delete window.__pending[id];
    try { p.resolve(JSON.parse(txt)); } catch (e) { p.reject(e); }
  };

  /* ---------- render ---------- */
  function avatarChip(a, size) {
    return '<span class="chip" style="color:' + a.color + '"><svg style="color:' + a.color + '"><use href="#lg-' + a.id + '"/></svg></span>';
  }

  function renderHead() {
    var strip = document.getElementById('avaStrip');
    var html = '';
    for (var i = 0; i < 4; i++) html += avatarChip(A[i]);
    strip.innerHTML = html + '<span class="more">+' + (A.length - 4) + '</span>';
  }

  function pageCardHTML(pm) {
    return '<div class="pagecard" id="' + pm.id + '"><p class="pt">صفحة جاهزة على النت</p>' +
      '<p class="pn">' + esc(pm.title || 'صفحة') + '</p>' +
      '<a href="' + esc(pm.url) + '" target="_blank" rel="noopener">افتح الصفحة ↗</a></div>';
  }

  function pagePendingHTML(pm) {
    return '<div class="pagecard pending" id="' + pm.id + '"><p class="pt">ريشة بتبني الصفحة</p>' +
      '<p class="pn">' + esc(pm.title || '') + '</p>' +
      '<div class="loadline"><i></i><i></i><i></i> <span>ثواني وتطلع جاهزة...</span></div></div>';
  }

  function pageFailedHTML(pm) {
    return '<div class="pagecard" id="' + pm.id + '"><p class="pt">الصفحة محصلتش</p>' +
      '<p class="pn">السيرفر اتأخر. جرّب تاني.</p>' +
      '<button class="retry" onclick="window.__retryPage(\'' + pm.id + '\')">جرّب تاني</button></div>';
  }

  function bubbleHTML(m) {
    var a = byName(m.who);
    var h = '';
    if (m.quote) {
      h += '<div class="quote"><b>' + esc(m.quote.who) + '</b><span>' + esc(m.quote.text) + '</span></div>';
    }
    h += '<p class="text">' + esc(m.text) + '</p>';
    if (m.sources && m.sources.length) {
      h += '<div class="sources">';
      for (var i = 0; i < Math.min(m.sources.length, 4); i++) {
        var s = m.sources[i];
        h += '<a href="' + esc(s.uri) + '" target="_blank" rel="noopener">' + esc(s.title || 'المصدر') + '</a>';
      }
      h += '</div>';
    }
    h += '<div class="meta"><span class="time">' + esc(m.time) + '</span></div>';
    return h;
  }

  function renderAll() {
    elMsgs.innerHTML = '';
    for (var i = 0; i < msgs.length; i++) appendMsg(msgs[i], false);
    scrollBottom();
  }

  function appendMsg(m, persist) {
    if (m.kind === 'sys') {
      var n = document.createElement('div');
      n.className = 'sysnote';
      n.textContent = m.text;
      elMsgs.appendChild(n);
    } else if (m.kind === 'pagePending') {
      var pw = document.createElement('div');
      pw.innerHTML = pagePendingHTML(m);
      elMsgs.appendChild(pw.firstChild);
    } else if (m.kind === 'page') {
      var pc = document.createElement('div');
      pc.className = 'pagecard';
      pc.innerHTML = '<p class="pt">صفحة جاهزة على النت</p><p class="pn">' + esc(m.title) + '</p>' +
        '<a href="' + esc(m.url) + '" target="_blank" rel="noopener">افتح الصفحة ↗</a>';
      elMsgs.appendChild(pc);
    } else if (m.role === 'user') {
      var u = document.createElement('div');
      u.className = 'msg';
      u.innerHTML = '<div class="msg-body"><div class="who" style="color:#6F6880">أنت</div>' +
        '<div class="bubble">' + bubbleHTML(m) + '</div></div>';
      elMsgs.appendChild(u);
    } else {
      var a = byName(m.who);
      var d = document.createElement('div');
      d.className = 'msg';
      d.innerHTML = '<div class="msg-body"><div class="who" style="color:' + a.color + '">' + esc(a.name) + '</div>' +
        '<div class="bubble">' + bubbleHTML(m) + '</div></div>' +
        '<button class="mark" style="color:' + a.color + '"><svg><use href="#lg-' + a.id + '"/></svg></button>';
      var bubble = d.querySelector('.bubble');
      var pill = document.createElement('button');
      pill.className = 'react' + (m.liked ? ' on' : '');
      pill.innerHTML = '❤ ' + (m.likes || 1);
      pill.onclick = function (mm, pp) {
        return function () {
          mm.liked = !mm.liked;
          mm.likes = (mm.likes || 1) + (mm.liked ? 1 : -1);
          pp.className = 'react' + (mm.liked ? ' on' : '');
          pp.innerHTML = '❤ ' + mm.likes;
          save();
        };
      }(m, pill);
      bubble.appendChild(pill);
      d.querySelector('.mark').onclick = function () { openList(); };
      bubble.onclick = function () { setReply(m); };
      elMsgs.appendChild(d);
    }
    if (persist) save();
    scrollBottom();
  }

  function save() {
    try { localStorage.setItem(LS, JSON.stringify(msgs.slice(-60))); } catch (e) {}
  }

  function scrollBottom() {
    requestAnimationFrame(function () { elMsgs.scrollTop = elMsgs.scrollHeight; });
  }

  /* ---------- typing ---------- */
  var typingEl = null;
  function showTyping(name) {
    hideTyping();
    typingEl = document.createElement('div');
    typingEl.className = 'typing';
    typingEl.innerHTML = '<span class="dots"><i></i><i></i><i></i></span><span>' + esc(name) + ' بيكتب...</span>';
    elMsgs.appendChild(typingEl);
    scrollBottom();
  }
  function hideTyping() {
    if (typingEl && typingEl.parentNode) typingEl.parentNode.removeChild(typingEl);
    typingEl = null;
  }

  /* ---------- reply bar ---------- */
  function setReply(m) {
    replyTo = m;
    document.getElementById('replyWho').textContent = m.role === 'user' ? 'أنت' : m.who;
    document.getElementById('replyText').textContent = m.text || '';
    document.getElementById('replyBar').classList.remove('hidden');
    elInput.focus();
  }
  function clearReply() {
    replyTo = null;
    document.getElementById('replyBar').classList.add('hidden');
  }
  document.getElementById('replyCancel').onclick = clearReply;

  /* ---------- send ---------- */
  function send() {
    var text = elInput.value.trim();
    if (!text || sending) return;
    elInput.value = '';
    var q = replyTo ? { who: replyTo.role === 'user' ? 'أنت' : replyTo.who, text: replyTo.text } : null;
    clearReply();
    var um = { role: 'user', text: text, time: now(), quote: q };
    msgs.push(um);
    appendMsg(um, true);
    sending = true;
    elSend.disabled = true;
    showTyping('الفريق');

    var history = [];
    for (var i = Math.max(0, msgs.length - 13); i < msgs.length - 1; i++) {
      var m = msgs[i];
      if (m.kind === 'sys' || m.kind === 'page') continue;
      history.push({ role: m.role === 'user' ? 'user' : 'model', who: m.role === 'user' ? '' : m.who, text: m.text });
    }

    api({ op: 'chat', text: text, history: history }).then(function (res) {
      hideTyping();
      if (!res || res.error) throw new Error(res && res.error ? res.error : 'bad');
      var reps = (res.replies || []).slice(0, 4);
      var srcs = res.sources || [];
      var delay = 0;
      reps.forEach(function (r, idx) {
        delay += idx === 0 ? 250 : 900;
        setTimeout(function () {
          var am = { role: 'bot', who: r.who || 'ألتلو', text: r.text, time: now(),
            sources: (r.who === 'باحث' || idx === reps.length - 1) ? srcs : null };
          msgs.push(am);
          appendMsg(am, true);
        }, delay);
      });
      if (/صفحة|موقع|لاندنج|لاندينج/.test(text) && text.length < 300) {
        startPage(text);
      }
      if (res.quota && res.quota.limit) noteQuota(res.quota);
      if (res.page && res.page.url) {
        setTimeout(function () {
          var pm = { kind: 'page', title: res.page.title || 'صفحة', url: res.page.url };
          msgs.push(pm);
          appendMsg(pm, true);
        }, delay + 700);
      }
    }).catch(function (err) {
      hideTyping();
      var msg = 'مش قادر أوصل للسيرفر دلوقتي. اتأكد من النت وجرّب تاني.';
      if (err && err.message === 'no-api') msg = 'التطبيق لسه متوصلش بالسيرفر. جرّب تاني بعد شوية.';
      var sm = { kind: 'sys', text: msg };
      msgs.push(sm);
      appendMsg(sm, true);
    }).then(function () {
      sending = false;
      elSend.disabled = false;
    });
  }

  elSend.onclick = send;
  elInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') send(); });

  /* ---------- list screen ---------- */
  function renderList(filter) {
    var f = (filter || '').trim();
    var h = '';
    A.forEach(function (a) {
      if (f && (a.name + ' ' + a.role + ' ' + a.desc).indexOf(f) === -1) return;
      h += '<div class="acard">' +
        '<div class="logo" style="background:' + a.tint + ';color:' + a.color + '"><svg><use href="#lg-' + a.id + '"/></svg></div>' +
        '<div class="info">' +
          '<div class="nm"><h3>' + esc(a.name) + '</h3>' +
          '<span class="role" style="background:' + a.tint + ';color:' + a.color + '">' + esc(a.role) + '</span></div>' +
          '<p class="desc">' + esc(a.desc) + '</p>' +
          '<p class="state"><span class="dot ' + a.dot + '"></span>' + esc(a.state) + '</p>' +
        '</div>' +
        '<button class="chev">‹</button>' +
      '</div>';
    });
    elList.innerHTML = h || '<div class="sysnote">مفيش مساعد بالاسم ده</div>';
  }

  function openList() {
    screenChat.classList.remove('active');
    screenList.classList.add('active');
    renderList(document.getElementById('searchInput').value);
  }
  function openChat() {
    screenList.classList.remove('active');
    screenChat.classList.add('active');
    scrollBottom();
  }
  document.getElementById('openListBtn').onclick = openList;
  document.getElementById('backBtn').onclick = openChat;
  document.getElementById('searchInput').addEventListener('input', function (e) { renderList(e.target.value); });

  /* ---------- sheet ---------- */
  function closeSheet() { sheetWrap.classList.add('hidden'); }
  sheetWrap.onclick = function (e) { if (e.target === sheetWrap) closeSheet(); };

  function menuSheet() {
    sheet.innerHTML =
      '<h4>عايز تعمل إيه؟</h4>' +
      '<div class="row" data-m="page"><span class="ic">▤</span><div>اعمل صفحة على النت<small>الفريق يبنيها وتفتحها بلينك</small></div></div>' +
      '<div class="row" data-m="list"><span class="ic">✦</span><div>المساعدين وأدوارهم<small>٧ مساعدين في جروب واحد</small></div></div>' +
      '<div class="row" data-m="clear"><span class="ic">✕</span><div>امسح المحادثة<small>هيتمسح من على الجهاز بس</small></div></div>' +
      '<button class="cancel">إلغاء</button>';
    sheetWrap.classList.remove('hidden');
    sheet.querySelector('.cancel').onclick = closeSheet;
    sheet.querySelectorAll('.row').forEach(function (r) {
      r.onclick = function () {
        var m = r.getAttribute('data-m');
        closeSheet();
        if (m === 'page') pageSheet();
        if (m === 'list') openList();
        if (m === 'clear') { msgs = []; save(); renderAll(); seed(); }
      };
    });
  }

  function pageSheet() {
    sheet.innerHTML =
      '<h4>صفحة جديدة</h4>' +
      '<p style="margin:0 0 10px;font-size:12.5px;color:#9A93A8">اكتب عايز صفحة عن إيه، والفريق يبنيها ويطلعلك لينك يفتح في المتصفح.</p>' +
      '<input id="pagePrompt" style="width:100%;border:1px solid #EFEAF3;border-radius:14px;padding:12px;font-family:inherit;font-size:14px;outline:none" placeholder="مثال: صفحة عرض لخدمة توصيل أكل في المنصورة">' +
      '<button id="pageGo" style="width:100%;margin-top:10px;border:0;border-radius:14px;padding:13px;color:#fff;font-family:inherit;font-size:14px;font-weight:700;background:linear-gradient(135deg,#8A6BF0,#6C4BE8)">اعمل الصفحة</button>' +
      '<button class="cancel">إلغاء</button>';
    sheetWrap.classList.remove('hidden');
    sheet.querySelector('.cancel').onclick = closeSheet;
    var inp = sheet.querySelector('#pagePrompt');
    inp.focus();
    sheet.querySelector('#pageGo').onclick = function () {
      var v = inp.value.trim();
      if (!v) return;
      closeSheet();
      var um = { role: 'user', text: 'اعمل صفحة: ' + v, time: now() };
      msgs.push(um); appendMsg(um, true);
      showTyping('ريشة');
      api({ op: 'page', text: v }).then(function (res) {
        hideTyping();
        if (!res || !res.url) throw new Error('bad');
        var pm = { kind: 'page', title: res.title || v, url: res.url };
        msgs.push(pm); appendMsg(pm, true);
      }).catch(function () {
        hideTyping();
        var sm = { kind: 'sys', text: 'الصفحة محصلتش. جرّب تاني بعد شوية.' };
        msgs.push(sm); appendMsg(sm, true);
      });
    };
  }

  document.getElementById('plusBtn').onclick = menuSheet;
  document.getElementById('qaPlus').onclick = menuSheet;

  document.querySelectorAll('[data-quick]').forEach(function (b) {
    b.onclick = function () {
      var k = b.getAttribute('data-quick');
      if (k === 'search') { openList(); setTimeout(function () { document.getElementById('searchInput').focus(); }, 150); }
      else if (k === 'page') pageSheet();
      else if (k === 'code') { elInput.value = 'اكتبلي كود '; elInput.focus(); }
      else if (k === 'plan') { elInput.value = 'اعملي خطة لـ '; elInput.focus(); }
    };
  });

  /* ---------- quota ---------- */
  var quotaNoted = false;
  function noteQuota(q) {
    var left = q.limit - q.used;
    if (left > 20 || quotaNoted) return;
    quotaNoted = true;
    var sm = { kind: 'sys', text: left > 0
      ? 'باقي ' + left + ' رسالة النهاردة على السيرفر المجاني. بعد كده نكمل بكرة.'
      : 'خلاص الرسايل النهاردة خلصت (الحد ' + q.limit + '). نكمل بكرة إن شاء الله.' };
    msgs.push(sm);
    appendMsg(sm, true);
  }

  /* ---------- page builder ---------- */
  var pageJobs = {};
  function startPage(text) {
    var pm = { kind: 'pagePending', title: text, id: 'pg' + Date.now() + Math.floor(Math.random() * 1000) };
    pageJobs[pm.id] = text;
    msgs.push(pm);
    appendMsg(pm, true);
    runPage(pm, text, 1);
  }

  function runPage(pm, text, attempt) {
    api({ op: 'page', text: text }).then(function (pr) {
      if (!pr || !pr.url) throw new Error('empty');
      pm.kind = 'page';
      pm.url = pr.url;
      pm.title = pr.title || text;
      var node = document.getElementById(pm.id);
      if (node) node.outerHTML = pageCardHTML(pm);
      save();
    }).catch(function () {
      if (attempt < 3) {
        setTimeout(function () { runPage(pm, text, attempt + 1); }, 4000);
        return;
      }
      pm.kind = 'pageFailed';
      var n2 = document.getElementById(pm.id);
      if (n2) n2.outerHTML = pageFailedHTML(pm);
      save();
    });
  }

  window.__retryPage = function (id) {
    var node = document.getElementById(id);
    var text = pageJobs[id] || '';
    var pm = { kind: 'pagePending', title: text, id: id };
    if (node) node.outerHTML = pagePendingHTML(pm);
    runPage(pm, text, 1);
  };

  /* ---------- seed ---------- */
  function seed() {
    if (msgs.length) return;
    msgs.push({ role: 'bot', who: 'ألتلو', time: now(),
      text: 'أهلاً يا محمد 👋 أنا ألتلو، ومعايا الفريق: مهند للبرمجة، ريشة للتصميم، باحث للمعلومات، حكيم للتخطيط، صوت للكتابة، وInstinct بيقول رأيه بصراحة. اكتب اللي عايزه وهنشتغل عليه مع بعض.' });
    msgs.push({ role: 'bot', who: 'حكيم', time: now(),
      text: 'نقدر نعملك حاجتين على طول: نجيب معلومة محدّثة بمصادرها من النت، أو نبني صفحة تفتحها بلينك في المتصفح.' });
    msgs.push({ role: 'bot', who: 'Instinct', time: now(),
      text: 'وأنا هقولك رأيي في اللي بتطلبه بصراحة، وأمشي معاك خطوة خطوة. بس خد بالك: أنا مساعد جوه التطبيق بس، مش بوصل لحساباتك ولا ببني تطبيقات لوحدي.' });
    save();
    renderAll();
  }

  /* ---------- boot ---------- */
  try {
    var raw = localStorage.getItem(LS);
    if (raw) msgs = JSON.parse(raw) || [];
  } catch (e) { msgs = []; }
  renderHead();
  renderAll();
  seed();
  ensureToken().catch(function () {});
})();
