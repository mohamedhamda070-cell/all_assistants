/* كل المساعدين — backend (Apps Script) */
  var PROPS = PropertiesService.getScriptProperties();
  var MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash'];
  var DAILY_LIMIT = 250;
  var DEVICE_LIMIT = 40;
  var PER_DEVICE_LIMIT = 60;
  var LAST = { code: 0, body: '' };

  var PEOPLE = [
    { n: 'ألتلو', r: 'المساعد الرئيسي: بيرد على أي حاجة، بيوزّع الشغل على الفريق، وبيبدأ الكلام' },
    { n: 'مهند', r: 'برمجة وتطبيقات: كود، أعطال، نسخ، إشعارات' },
    { n: 'ريشة', r: 'تصميم وشكل الشاشات: ألوان، خطوط، ترتيب العناصر' },
    { n: 'باحث', r: 'بحث ومعلومات: يدوّر ويقارن ويجيب المعلومة محدّثة ومعاها مصدرها' },
    { n: 'حكيم', r: 'تخطيط ومراحل: يقسّم الشغل مراحل ويحدّد الأولويات' },
    { n: 'صوت', r: 'كتابة وإعلانات وفيديو: نصوص، إعلانات، سكريبت فيديو' },
    { n: 'Instinct', r: 'مساعد جوه التطبيق بأسلوب مصري مباشر: بيقول رأيه بصراحة، بيشرح خطوة خطوة، وبيسأل سؤال واحد بس لما يحتاج. مش بيوصل لحسابات المستخدم ولا بيبني تطبيقات لوحده' }
  ];

  function jsonOut(o) {
    return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  }


  function clean(h) {
    return String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"')
      .replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
  }

  function ddg(q) {
    var out = [];
    try {
      var r = UrlFetchApp.fetch('https://html.duckduckgo.com/html/?q=' + encodeURIComponent(q) + '&kl=eg-ar',
        { muteHttpExceptions: true, headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36' } });
      var h = r.getContentText();
      var re = /class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
      var sn = /class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g;
      var snippets = [], m2;
      while ((m2 = sn.exec(h)) !== null) snippets.push(clean(m2[1]));
      var m, i = 0;
      while ((m = re.exec(h)) !== null && out.length < 5) {
        var u = m[1];
        var um = u.match(/uddg=([^&]+)/);
        if (um) u = decodeURIComponent(um[1]);
        if (u.indexOf('http') !== 0) continue;
        out.push({ title: clean(m[2]), uri: u, snippet: snippets[i] || '' });
        i++;
      }
    } catch (e) {}
    return out;
  }

  function wiki(q) {
    var out = [];
    try {
      var r = UrlFetchApp.fetch('https://ar.wikipedia.org/w/api.php?action=query&list=search&srsearch=' +
        encodeURIComponent(q) + '&format=json&srlimit=3', { muteHttpExceptions: true });
      var d = JSON.parse(r.getContentText());
      var items = (d.query && d.query.search) || [];
      for (var i = 0; i < items.length; i++) {
        out.push({
          title: items[i].title,
          uri: 'https://ar.wikipedia.org/wiki/' + encodeURIComponent(items[i].title.replace(/ /g, '_')),
          snippet: clean(items[i].snippet)
        });
      }
    } catch (e) {}
    return out;
  }

  function newsRss(q) {
    var out = [];
    try {
      var u = 'https://news.google.com/rss/search?q=' + encodeURIComponent(q) + '&hl=ar&gl=EG&ceid=EG:ar';
      var r = UrlFetchApp.fetch(u, { muteHttpExceptions: true, headers: { 'User-Agent': 'Mozilla/5.0' } });
      var x = r.getContentText();
      var items = x.split('<item>').slice(1, 6);
      for (var i = 0; i < items.length; i++) {
        var t = items[i].match(/<title>([\s\S]*?)<\/title>/);
        var l = items[i].match(/<link>([\s\S]*?)<\/link>/);
        var p = items[i].match(/<pubDate>([\s\S]*?)<\/pubDate>/);
        var src = items[i].match(/<source[^>]*>([\s\S]*?)<\/source>/);
        if (!t || !l) continue;
        out.push({
          title: clean(t[1]).replace(/ - [^-]{2,30}$/, ''),
          uri: clean(l[1]),
          snippet: clean(src ? src[1] : '') + (p ? ' · ' + clean(p[1]) : '')
        });
      }
    } catch (e) {}
    return out;
  }

  function searchWeb(q) {
    var out = wiki(q);
    var news = newsRss(q);
    for (var i = 0; i < news.length && out.length < 5; i++) out.push(news[i]);
    return out.slice(0, 5);
  }
  function todayCairo() {
    var d = new Date();
    var days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    var months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    var day = days[Number(Utilities.formatDate(d, 'Africa/Cairo', 'u')) % 7];
    var dd = Utilities.formatDate(d, 'Africa/Cairo', 'd');
    var mm = Number(Utilities.formatDate(d, 'Africa/Cairo', 'M')) - 1;
    var yy = Utilities.formatDate(d, 'Africa/Cairo', 'yyyy');
    var hh = Utilities.formatDate(d, 'Africa/Cairo', 'HH:mm');
    return day + ' ' + dd + ' ' + months[mm] + ' ' + yy + ' - الساعة ' + hh + ' بتوقيت القاهرة';
  }

  function systemPrompt() {
    var s = 'انت المنسّق لجروب واحد فيه ٧ مساعدين بيتكلموا مع المستخدم (اسمه محمد) ومع بعض.\n';
    s += 'المساعدين وأدوارهم:\n';
    for (var i = 0; i < PEOPLE.length; i++) s += '- ' + PEOPLE[i].n + ': ' + PEOPLE[i].r + '\n';
    s += '\nالنهاردة: ' + todayCairo() + '.\n';
    s += 'لو أي حد سأل عن تاريخ النهاردة أو اليوم، الجواب هو التاريخ ده بالظبط. ممنوع تاخد تاريخ من نتايج البحث.\n';
    s += '\nقواعد صارمة:\n';
    s += '1) اتكلم مصري (لهجة القاهرة) بسيط ومباشر، مش خليجي ومش فصحى، من غير مقدمات ولا اعتذارات ولا كلام فاضي.\n';
    s += '2) اختار من ٢ لـ ٤ مساعدين بس يردوا على رسالة المستخدم، حسب اللي ليه علاقة بالموضوع.\n';
    s += '3) كل رد قصير: سطر أو اتنين، بصوت صاحبه وشخصيته.\n';
    s += '4) لو السؤال معلوماتي أو محتاج معلومة محدّثة، باحث هو اللي يرد بالجواب الصح من نتايج البحث.\n';
    s += '5) Instinct بيقول رأيه بصراحة في اللي المستخدم طالبه، وبيشرح خطوة خطوة.\n';
    s += '6) ممنوع تقول إنك بتوصل لحسابات المستخدم أو بتبني تطبيق لوحدك. لو الطلب كده، وضّح حدودك بصراحة.\n';
    s += '7) ممنوع تذكر أسماء شركات أو موديلات ذكاء اصطناعي. انت منصة واحدة اسمها «كل المساعدين».\n';
    s += '8) ممنوع تمامًا تقول رقم أو سعر أو إحصائية أو خبر مش موجود في نتايج البحث اللي جتالك. لو مفيش نتايج، قول بصراحة إنك مش لاقي مصدر موثوق دلوقتي ومتقولش أي رقم.\n';
    s += '9) لما تستخدم معلومة من النتايج، اذكر المصدر بالاسم في نفس الجملة.\n';
    s += '10) لو المستخدم طلب صفحة أو موقع، خلي ريشة تقول إن الصفحة بتتبني دلوقتي.\n';
    s += '\nصيغة الرد المطلوبة حرفيًا: كل رد في سطر جديد يبدأ بـ [اسم المساعد] وبعده النص. مفيش أي كلام بره الصيغة دي.';
    return s;
  }

  function textOf(r) {
    try {
      var parts = r.candidates[0].content.parts || [];
      var out = '';
      for (var i = 0; i < parts.length; i++) if (parts[i].text) out += parts[i].text;
      return out;
    } catch (e) { return ''; }
  }

  function sourcesOf(r) {
    var out = [], seen = {};
    try {
      var gm = r.candidates[0].groundingMetadata || {};
      var ch = gm.groundingChunks || [];
      for (var i = 0; i < ch.length; i++) {
        var w = ch[i].web;
        if (w && w.uri && !seen[w.uri]) {
          seen[w.uri] = 1;
          out.push({ title: w.title || 'مصدر', uri: w.uri });
        }
      }
    } catch (e) {}
    return out.slice(0, 5);
  }

  function callGemini(sys, contents, temp, maxTokens, withSearch) {
    var key = PROPS.getProperty('GEMINI_KEY');
    if (!key) return null;
    for (var m = 0; m < MODELS.length; m++) {
      var body = { contents: contents };
      if (sys) body.systemInstruction = { parts: [{ text: sys }] };
      body.generationConfig = { temperature: temp, maxOutputTokens: maxTokens };
      if (withSearch) body.tools = [{ google_search: {} }];
      try {
        var res = UrlFetchApp.fetch(
          'https://generativelanguage.googleapis.com/v1beta/models/' + MODELS[m] + ':generateContent?key=' + key,
          { method: 'post', contentType: 'application/json', payload: JSON.stringify(body), muteHttpExceptions: true }
        );
        var code = res.getResponseCode();
        LAST.code = code;
        if (code === 200) return JSON.parse(res.getContentText());
        LAST.body = res.getContentText().slice(0, 400);
      } catch (e) {}
    }
    return null;
  }

  function parseReplies(t) {
    var out = [], cur = null;
    var lines = String(t || '').split('\n');
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      var m = line.match(/^\s*\[([^\]]{1,20})\]\s*(.*)$/);
      if (m) {
        if (cur && cur.text) out.push(cur);
        cur = { who: m[1].trim(), text: m[2] };
      } else if (cur && line.trim()) {
        cur.text += (cur.text ? '\n' : '') + line.trim();
      }
    }
    if (cur && cur.text) out.push(cur);
    var known = {};
    for (var k = 0; k < PEOPLE.length; k++) known[PEOPLE[k].n] = 1;
    return out.filter(function (x) { return known[x.who]; }).slice(0, 4);
  }

  function quotaUse() {
    var day = Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd');
    var key = 'calls_' + day;
    var n = Number(PROPS.getProperty(key) || 0);
    if (n >= DAILY_LIMIT) return { ok: false, used: n, limit: DAILY_LIMIT };
    PROPS.setProperty(key, String(n + 1));
    return { ok: true, used: n + 1, limit: DAILY_LIMIT };
  }

  function chat(p) {
    var q = quotaUse();
    if (!q.ok) return { replies: [{ who: 'ألتلو', text: 'الحد اليومي (' + q.limit + ' رسالة) خلص. نكمل بكرة إن شاء الله.' }], quota: q };
    var text = String(p.text || '').slice(0, 2000);
    var results = [];
    if (text.length > 8) results = searchWeb(text);
    var ctx = '';
    if (results.length) {
      ctx = '\n\nنتايج بحث حديثة من النت (استخدمها كمرجع للأرقام والأخبار، ومتألفش حاجة من عندك):\n';
      for (var k = 0; k < results.length; k++) {
        ctx += '- ' + results[k].title + ' (' + results[k].uri + ')\n  ' + results[k].snippet + '\n';
      }
    }
    var contents = [];
    var hist = (p.history || []).slice(-8);
    for (var i = 0; i < hist.length; i++) {
      var h = hist[i];
      contents.push({
        role: h.role === 'user' ? 'user' : 'model',
        parts: [{ text: (h.who ? '[' + h.who + '] ' : '') + String(h.text || '').slice(0, 800) }]
      });
    }
    contents.push({ role: 'user', parts: [{ text: text + ctx }] });
    if (!results.length) ctx = '\\n\\n(مفيش نتايج بحث متاحة دلوقتي — لو السؤال محتاج معلومة محدّثة قول إنك مش لاقي مصدر موثوق ومتقولش أرقام.)';
    var r = callGemini(systemPrompt(), contents, 0.8, 900, false);
    var replies = parseReplies(textOf(r));
    if (!replies.length) {
      replies = [{ who: 'ألتلو', text: 'معلش، مقدرتش أرد دلوقتي. جرّب تاني بعد شوية.' }];
    }
    var srcs = [];
    for (var j = 0; j < results.length && j < 3; j++) srcs.push({ title: results[j].title, uri: results[j].uri });
    var out = { replies: replies, sources: srcs, quota: { used: q.used, limit: q.limit } };
    out.dbg = { code: LAST.code, body: LAST.body, raw: textOf(r).slice(0, 300), found: results.length };
    return out;
  }

  function savePage(id, title, html) {
    var chunk = 8000;
    var n = Math.ceil(html.length / chunk);
    PROPS.setProperty('P_' + id + '_n', String(n));
    for (var i = 0; i < n; i++) PROPS.setProperty('P_' + id + '_' + i, html.substr(i * chunk, chunk));
    PROPS.setProperty('P_' + id + '_t', title);
    var ids = (PROPS.getProperty('P_IDS') || '').split(',').filter(String);
    ids.push(id);
    while (ids.length > 12) {
      var old = ids.shift();
      var on = Number(PROPS.getProperty('P_' + old + '_n') || 0);
      for (var j = 0; j < on; j++) PROPS.deleteProperty('P_' + old + '_' + j);
      PROPS.deleteProperty('P_' + old + '_n');
      PROPS.deleteProperty('P_' + old + '_t');
    }
    PROPS.setProperty('P_IDS', ids.join(','));
  }

  function loadPage(id) {
    var n = Number(PROPS.getProperty('P_' + id + '_n') || 0);
    if (!n) return null;
    var html = '';
    for (var i = 0; i < n; i++) html += (PROPS.getProperty('P_' + id + '_' + i) || '');
    if (!html) return null;
    return { title: PROPS.getProperty('P_' + id + '_t') || 'صفحة', html: html };
  }

  function makePage(prompt) {
    var sys = 'انت مصمم صفحات ويب. رجّع صفحة HTML5 كاملة جاهزة، عربي RTL، تصميم حديث وأنيق، متجاوب مع الموبايل، كل حاجة جوه الملف (CSS داخلي، بدون صور أو ملفات خارجية)، بدون أي أسماء شركات أو شعارات. المحتوى واقعي ومفيد حسب الطلب. اكتب HTML بس من غير أي شرح.';
    var r = callGemini(sys, [{ role: 'user', parts: [{ text: String(prompt).slice(0, 1500) }] }], 0.9, 8000, false);
    var html = textOf(r) || '';
    html = html.replace(/```html/gi, '').replace(/```/g, '').trim();
    var i = html.indexOf('<');
    if (i > 0) html = html.slice(i);
    if (!html || html.length < 60) throw new Error('empty page');
    var id = Utilities.getUuid().replace(/-/g, '').slice(0, 10);
    var title = String(prompt).slice(0, 70);
    savePage(id, title, html);
    return { url: ScriptApp.getService().getUrl() + '?p=' + id, title: title };
  }

  function newToken() {
    var chars = 'abcdefghijkmnpqrstuvwxyz23456789';
    var out = '';
    for (var i = 0; i < 28; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
    return out;
  }

  function register(p) {
    var list = (PROPS.getProperty('TK_LIST') || '').split(',').filter(String);
    while (list.length >= DEVICE_LIMIT) {
      var old = list.shift();
      PROPS.deleteProperty('TK_' + old);
    }
    var tk = newToken();
    list.push(tk);
    PROPS.setProperty('TK_LIST', list.join(','));
    PROPS.setProperty('TK_' + tk, String(p.device || 'dev').slice(0, 40));
    return { token: tk, limit: DAILY_LIMIT, perDevice: PER_DEVICE_LIMIT };
  }

  function deviceOk(token) {
    if (!token) return false;
    var list = (PROPS.getProperty('TK_LIST') || '').split(',');
    return list.indexOf(token) > -1;
  }

  function deviceQuotaOk(token) {
    var day = Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd');
    var key = 'd_' + day + '_' + token;
    var n = Number(PROPS.getProperty(key) || 0);
    if (n >= PER_DEVICE_LIMIT) return false;
    PROPS.setProperty(key, String(n + 1));
    return true;
  }

  function route(p) {
    if (!p || !p.op) return { error: 'bad request' };
    if (p.op === 'register') return register(p);
    if (!deviceOk(p.token)) return { error: 'unauthorized' };
    if (!deviceQuotaOk(p.token)) return { error: 'device_quota' };
    if (p.op === 'chat') return chat(p);
    if (p.op === 'ping') return { ok: true, last: LAST };
    if (p.op === 'page') return { url: makePage(p.text).url, title: String(p.text).slice(0, 70) };
    return { error: 'unknown op' };
  }

  function setupHtml() {
    return '<!doctype html><html dir="rtl" lang="ar"><meta name="viewport" content="width=device-width,initial-scale=1">'
      + '<body style="font-family:sans-serif;background:#FBF6F0;padding:24px;text-align:center">'
      + '<h3>ضبط مفتاح الذكاء الاصطناعي</h3>'
      + '<form method="post" action="' + ScriptApp.getService().getUrl() + '">'
      + '<input type="hidden" name="op" value="savekey">'
      + '<input name="key" type="password" placeholder="المفتاح" style="padding:12px;width:80%;border-radius:10px;border:1px solid #ddd">'
      + '<div><button type="submit" style="margin-top:14px;padding:12px 22px;border-radius:10px;border:0;background:#6C4BE8;color:#fff">حفظ</button></div>'
      + '</form></body></html>';
  }

  function doGet(e) {
    var q = e.parameter || {};
    if (q.p) {
      var pg = loadPage(q.p);
      if (!pg) return HtmlService.createHtmlOutput('<h3 style="font-family:sans-serif">الصفحة مش موجودة</h3>');
      return HtmlService.createHtmlOutput(pg.html).setTitle(pg.title || 'صفحة');
    }
    if (q.setup) {
      if (PROPS.getProperty('GEMINI_KEY')) return HtmlService.createHtmlOutput('<h3 style="font-family:sans-serif">متضبط خلاص</h3>');
      return HtmlService.createHtmlOutput(setupHtml());
    }
    if (q.cb) {
      var payload = {};
      try { payload = JSON.parse(q.payload || '{}'); } catch (err) {}
      var out = route(payload);
      var cb = String(q.cb).replace(/[^A-Za-z0-9_]/g, '');
      return ContentService.createTextOutput(cb + '(' + JSON.stringify(out) + ');')
        .setMimeType(ContentService.MimeType.JAVASCRIPT);
    }
    if (q.status) {
      return jsonOut({
        ok: true,
        hasKey: !!PROPS.getProperty('GEMINI_KEY'),
        models: MODELS
      });
    }
    return ContentService.createTextOutput('ok').setMimeType(ContentService.MimeType.TEXT);
  }

  function doPost(e) {
    var prm = e.parameter || {};
    if (prm.op === 'savekey') {
      if (PROPS.getProperty('GEMINI_KEY')) return ContentService.createTextOutput('already set');
      var k = String(prm.key || '').trim();
      if (k.length < 10) return ContentService.createTextOutput('bad key');
      PROPS.setProperty('GEMINI_KEY', k);
      return ContentService.createTextOutput('saved');
    }
    var p = {};
    try { p = JSON.parse(e.postData.contents); } catch (err) {}
    return jsonOut(route(p));
  }

