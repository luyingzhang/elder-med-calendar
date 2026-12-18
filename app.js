(function () {
  'use strict';
  var KEY = 'elder-med-calendar-v1';
  var SLOTS = [
    { id: 'morning', name: '早上', ico: '☀️' },
    { id: 'noon', name: '中午', ico: '🌞' },
    { id: 'evening', name: '晚上', ico: '🌆' },
    { id: 'bed', name: '睡前', ico: '🌙' }
  ];
  var WD = ['日', '一', '二', '三', '四', '五', '六'];
  var data = load();
  var ui = { vol: false, tab: 'today', slot: 'morning' };

  function uid() { return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function blank() { return { elders: [], checks: {}, cur: null }; }
  function str(s, n) { return typeof s === 'string' ? s.slice(0, n) : ''; }
  function isDate(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s); }
  function clean(d) {
    var o = blank();
    if (!d || !Array.isArray(d.elders)) return o;
    d.elders.slice(0, 200).forEach(function (e) {
      if (!e) return;
      var n = { id: str(e.id, 30) || uid(), name: str(e.name, 20) || '長輩', meds: [], visits: [], pickups: [] };
      (Array.isArray(e.meds) ? e.meds : []).slice(0, 100).forEach(function (m) {
        if (m && SLOTS.some(function (s) { return s.id === m.slot; })) n.meds.push({ id: str(m.id, 30) || uid(), slot: m.slot, text: str(m.text, 60) });
      });
      (Array.isArray(e.visits) ? e.visits : []).slice(0, 500).forEach(function (v) {
        if (v && isDate(v.date)) n.visits.push({ id: str(v.id, 30) || uid(), date: v.date, dept: str(v.dept, 30) });
      });
      (Array.isArray(e.pickups) ? e.pickups : []).slice(0, 500).forEach(function (v) {
        if (v && isDate(v.date)) n.pickups.push({ id: str(v.id, 30) || uid(), date: v.date, note: str(v.note, 30) });
      });
      o.elders.push(n);
    });
    if (d.checks && typeof d.checks === 'object') {
      Object.keys(d.checks).slice(0, 20000).forEach(function (k) { if (d.checks[k] === true && k.length < 80) o.checks[k] = true; });
    }
    o.cur = o.elders.some(function (e) { return e.id === d.cur; }) ? d.cur : (o.elders[0] ? o.elders[0].id : null);
    return o;
  }
  function load() {
    try { return clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return blank(); }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { toast('儲存失敗：瀏覽器空間不足或被禁止'); }
  }
  function ymd(d) {
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); return x; }
  function cur() { return data.elders.filter(function (e) { return e.id === data.cur; })[0] || null; }
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'text') el.textContent = attrs[k];
      else if (k.indexOf('on') === 0) el.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] === true) el.setAttribute(k, '');
      else if (attrs[k] !== false && attrs[k] != null) el.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  var toastT;
  function toast(m) {
    var t = document.getElementById('toast');
    t.textContent = m; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }
  function ask(title, msg, yesText, cb) {
    var d = document.getElementById('dlg');
    document.getElementById('dlgTitle').textContent = title;
    document.getElementById('dlgMsg').textContent = msg;
    var y = document.getElementById('dlgYes'), n = document.getElementById('dlgNo');
    y.textContent = yesText || '確定';
    y.onclick = function () { d.close(); cb(); };
    n.onclick = function () { d.close(); };
    if (d.showModal) d.showModal(); else if (confirm(msg)) cb();
  }

  /* ---------- elder view ---------- */
  function renderElder() {
    var root = document.getElementById('elderView');
    root.textContent = '';
    if (data.elders.length > 1) {
      var bar = h('div', { class: 'elders', role: 'group', 'aria-label': '選擇長輩' });
      data.elders.forEach(function (e) {
        bar.appendChild(h('button', { type: 'button', class: 'btn' + (e.id === data.cur ? ' on' : ''), 'aria-pressed': e.id === data.cur ? 'true' : 'false', text: e.name, onclick: function () { data.cur = e.id; save(); render(); } }));
      });
      root.appendChild(bar);
    }
    var e = cur();
    if (!e) {
      root.appendChild(h('div', { class: 'empty', text: '還沒有資料。請請志工幫您設定。' }));
      return;
    }
    root.appendChild(h('div', { class: 'tabs', role: 'group', 'aria-label': '切換檢視' }, [
      h('button', { type: 'button', class: 'btn' + (ui.tab === 'today' ? ' on' : ''), 'aria-pressed': String(ui.tab === 'today'), text: '今天', onclick: function () { ui.tab = 'today'; render(); } }),
      h('button', { type: 'button', class: 'btn' + (ui.tab === 'week' ? ' on' : ''), 'aria-pressed': String(ui.tab === 'week'), text: '本週', onclick: function () { ui.tab = 'week'; render(); } })
    ]));
    if (ui.tab === 'today') renderToday(root, e); else renderWeek(root, e);
  }
  function renderToday(root, e) {
    var now = new Date(), t = ymd(now);
    root.appendChild(h('h2', { class: 'date-big', text: e.name + '，今天 ' + (now.getMonth() + 1) + '月' + now.getDate() + '日 星期' + WD[now.getDay()] }));
    var any = false;
    e.visits.filter(function (v) { return v.date === t; }).forEach(function (v) {
      any = true;
      root.appendChild(h('div', { class: 'card visit' }, [
        h('p', { class: 'title' }, [h('span', { class: 'ico', 'aria-hidden': 'true', text: '🏥' }), '今天要回診']),
        h('p', { class: 'detail', text: v.dept || '' })]));
    });
    e.pickups.filter(function (v) { return v.date === t; }).forEach(function (v) {
      any = true;
      root.appendChild(h('div', { class: 'card pick' }, [
        h('p', { class: 'title' }, [h('span', { class: 'ico', 'aria-hidden': 'true', text: '💊' }), '今天要去領藥']),
        h('p', { class: 'detail', text: v.note || '' })]));
    });
    SLOTS.forEach(function (s) {
      var meds = e.meds.filter(function (m) { return m.slot === s.id; });
      if (!meds.length) return;
      any = true;
      var key = e.id + '|' + t + '|' + s.id, done = !!data.checks[key];
      var card = h('div', { class: 'card slot-card' + (done ? ' done' : ''), id: 'c-' + s.id }, [
        h('p', { class: 'title' }, [h('span', { class: 'ico', 'aria-hidden': 'true', text: s.ico }), s.name + '吃藥 💊'])
      ]);
      meds.forEach(function (m) { if (m.text) card.appendChild(h('p', { class: 'detail', text: '• ' + m.text })); });
      if (done) card.appendChild(h('div', { class: 'donemark', text: '✔ 已經吃過了' }));
      else card.appendChild(h('button', { type: 'button', class: 'bigcheck', text: '我吃過了', onclick: function () {
        data.checks[key] = true; save();
        if (navigator.vibrate) try { navigator.vibrate(200); } catch (x) {}
        render();
        var c = document.getElementById('c-' + s.id);
        if (c) c.classList.add('flash');
        toast('✔ 好的，已記錄！');
      } }));
      root.appendChild(card);
    });
    if (!any) root.appendChild(h('div', { class: 'empty', text: '😊 今天沒有事情，好好休息！' }));
  }
  function renderWeek(root, e) {
    var now = new Date(), t = ymd(now), g = h('div', { class: 'week' });
    root.appendChild(h('h2', { class: 'date-big', text: '本週（紅色＝回診，黃色＝領藥）' }));
    var start = addDays(now, -now.getDay());
    for (var i = 0; i < 7; i++) {
      var d = addDays(start, i), s = ymd(d);
      var vs = e.visits.filter(function (v) { return v.date === s; });
      var ps = e.pickups.filter(function (v) { return v.date === s; });
      var cls = 'day' + (s === t ? ' today' : '') + (vs.length ? ' hasvisit' : '') + (ps.length ? ' haspick' : '');
      var box = h('div', { class: cls }, [h('div', { class: 'dname', text: (d.getMonth() + 1) + '月' + d.getDate() + '日 星期' + WD[d.getDay()] + (s === t ? '（今天）' : '') })]);
      vs.forEach(function (v) { box.appendChild(h('span', { class: 'tag', text: '🏥 回診 ' + v.dept })); });
      ps.forEach(function (v) { box.appendChild(h('span', { class: 'tag', text: '💊 領藥 ' + v.note })); });
      if (!vs.length && !ps.length) box.appendChild(h('span', { text: '沒有行程' }));
      g.appendChild(box);
    }
    root.appendChild(g);
  }

  /* ---------- volunteer view ---------- */
  function renderVol() {
    var root = document.getElementById('volView');
    root.textContent = '';
    var e = cur();
    root.appendChild(h('h2', { text: '1. 選擇長輩' }));
    var p1 = h('div', { class: 'panel' });
    if (data.elders.length) {
      var bar = h('div', { class: 'elders', role: 'group', 'aria-label': '選擇長輩' });
      data.elders.forEach(function (x) {
        bar.appendChild(h('button', { type: 'button', class: 'btn' + (x.id === data.cur ? ' on' : ''), 'aria-pressed': String(x.id === data.cur), text: x.name, onclick: function () { data.cur = x.id; save(); render(); } }));
      });
      p1.appendChild(bar);
    } else p1.appendChild(h('p', { text: '目前沒有長輩，請先新增。' }));
    var nm = h('input', { type: 'text', id: 'newName', maxlength: '20', placeholder: '例如：王奶奶' });
    p1.appendChild(h('label', { for: 'newName', text: '新增長輩（稱呼即可，請勿填身分證等個資）' }));
    p1.appendChild(nm);
    p1.appendChild(h('div', { class: 'row' }, [
      h('button', { type: 'button', class: 'btn primary', text: '＋ 新增長輩', onclick: function () {
        var n = nm.value.trim(); if (!n) { toast('請輸入稱呼'); nm.focus(); return; }
        var x = { id: uid(), name: n, meds: [], visits: [], pickups: [] };
        data.elders.push(x); data.cur = x.id; save(); render(); toast('已新增 ' + n);
      } }),
      e ? h('button', { type: 'button', class: 'btn danger', text: '刪除「' + e.name + '」', onclick: function () {
        ask('刪除長輩', '確定刪除「' + e.name + '」及其所有資料？無法復原。', '刪除', function () {
          data.elders = data.elders.filter(function (x) { return x.id !== e.id; });
          Object.keys(data.checks).forEach(function (k) { if (k.indexOf(e.id + '|') === 0) delete data.checks[k]; });
          data.cur = data.elders[0] ? data.elders[0].id : null; save(); render();
        });
      } }) : null
    ]));
    root.appendChild(p1);

    if (e) {
      root.appendChild(h('h2', { text: '2. 每天吃藥（' + e.name + '）' }));
      var p2 = h('div', { class: 'panel' });
      var ul = h('ul', { class: 'list' });
      SLOTS.forEach(function (s) {
        e.meds.filter(function (m) { return m.slot === s.id; }).forEach(function (m) {
          ul.appendChild(h('li', {}, [h('span', { text: s.ico + ' ' + s.name + '：' + m.text }),
            h('button', { type: 'button', class: 'btn danger', text: '刪除', 'aria-label': '刪除 ' + s.name + ' ' + m.text, onclick: function () { e.meds = e.meds.filter(function (x) { return x.id !== m.id; }); save(); render(); } })]));
        });
      });
      if (!ul.children.length) ul.appendChild(h('li', { text: '尚未設定' }));
      p2.appendChild(ul);
      p2.appendChild(h('div', { class: 'slots', role: 'group', 'aria-label': '吃藥時間' }, SLOTS.map(function (s) {
        return h('button', { type: 'button', class: 'btn' + (ui.slot === s.id ? ' on' : ''), 'aria-pressed': String(ui.slot === s.id), text: s.ico + ' ' + s.name, onclick: function () { ui.slot = s.id; keepRender(); } });
      })));
      p2.appendChild(h('label', { for: 'medText', text: '藥名／備註（例如：降血壓藥 1 顆，飯後）' }));
      var mt = h('input', { type: 'text', id: 'medText', maxlength: '60' });
      p2.appendChild(mt);
      p2.appendChild(h('div', { class: 'row' }, [h('button', { type: 'button', class: 'btn primary', text: '＋ 加入吃藥提醒', onclick: function () {
        var t = mt.value.trim(); if (!t) { toast('請輸入藥名或備註'); mt.focus(); return; }
        e.meds.push({ id: uid(), slot: ui.slot, text: t }); save(); render(); toast('已加入');
      } })]));
      root.appendChild(p2);

      root.appendChild(h('h2', { text: '3. 回診日期' }));
      root.appendChild(dateListPanel(e, 'visits', 'dept', '科別（例如：心臟內科）', '回診', '🏥'));
      root.appendChild(h('h2', { text: '4. 領藥日期（連續處方箋）' }));
      root.appendChild(dateListPanel(e, 'pickups', 'note', '備註（例如：慢性病處方箋，到藥局）', '領藥', '💊'));

      root.appendChild(h('h2', { text: '5. 今天的打勾紀錄' }));
      var p5 = h('div', { class: 'panel' }), t = ymd(new Date()), u5 = h('ul', { class: 'list' });
      SLOTS.forEach(function (s) {
        var k = e.id + '|' + t + '|' + s.id;
        if (!e.meds.some(function (m) { return m.slot === s.id; })) return;
        u5.appendChild(h('li', {}, [h('span', { text: s.ico + ' ' + s.name + '：' + (data.checks[k] ? '✔ 已吃' : '尚未吃') }),
          data.checks[k] ? h('button', { type: 'button', class: 'btn', text: '取消打勾', onclick: function () { delete data.checks[k]; save(); render(); } }) : null]));
      });
      if (!u5.children.length) u5.appendChild(h('li', { text: '今天沒有吃藥項目' }));
      p5.appendChild(u5); root.appendChild(p5);

      root.appendChild(h('h2', { text: '6. 列印 A4 大字月曆' }));
      var p6 = h('div', { class: 'panel' });
      var now = new Date();
      var mi = h('input', { type: 'month', id: 'pm', value: now.getFullYear() + '-' + ('0' + (now.getMonth() + 1)).slice(-2) });
      p6.appendChild(h('label', { for: 'pm', text: '選擇月份' })); p6.appendChild(mi);
      p6.appendChild(h('div', { class: 'row' }, [h('button', { type: 'button', class: 'btn primary', text: '🖨️ 列印（A4 橫式）', onclick: function () { if (!mi.value) { toast('請選擇月份'); return; } buildPrint(e, mi.value); window.print(); } })]));
      root.appendChild(p6);
    }

    root.appendChild(h('h2', { text: '7. 資料備份與清除' }));
    var p7 = h('div', { class: 'panel' });
    var file = h('input', { type: 'file', id: 'imp', accept: 'application/json,.json', hidden: true });
    file.addEventListener('change', function () {
      var f = file.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        try {
          var d = clean(JSON.parse(r.result));
          ask('匯入資料', '匯入會取代目前這台裝置上的所有資料，確定嗎？', '匯入', function () { data = d; save(); render(); toast('匯入完成'); });
        } catch (x) { toast('檔案格式錯誤'); }
      };
      r.readAsText(f); file.value = '';
    });
    p7.appendChild(h('div', { class: 'row' }, [
      h('button', { type: 'button', class: 'btn', text: '⬇ 匯出資料檔', onclick: exportData }),
      h('button', { type: 'button', class: 'btn', text: '⬆ 匯入資料檔', onclick: function () { file.click(); } }),
      h('button', { type: 'button', class: 'btn danger', text: '🗑 清除全部資料', onclick: function () {
        ask('清除全部資料', '會刪除這台裝置上的所有長輩、藥物與紀錄，無法復原。建議先匯出備份。', '全部清除', function () { data = blank(); try { localStorage.removeItem(KEY); } catch (x) {} render(); toast('已清除'); });
      } })
    ]));
    p7.appendChild(file); root.appendChild(p7);

    root.appendChild(h('h2', { text: '使用說明' }));
    var hp = h('div', { class: 'panel' });
    var hl = h('ul', { class: 'help' });
    ['先在「1」新增長輩，再依序輸入吃藥時間、回診日、領藥日。',
     '設定完成後按最上方「👵 長輩檢視」，把手機交給長輩；長輩畫面只有「我吃過了」按鈕，不會改到設定。',
     '長輩畫面可切換「今天」與「本週」。本週紅色＝回診、黃色＝領藥。',
     '所有資料只存在這個瀏覽器（localStorage），不會上傳。換手機請用「匯出／匯入」。',
     '清除瀏覽器資料會讓資料消失，請定期匯出備份。',
     '請勿輸入身分證字號、電話、住址等個人資料。'].forEach(function (s) { hl.appendChild(h('li', { text: s })); });
    hp.appendChild(hl); root.appendChild(hp);
  }
  function dateListPanel(e, field, textKey, ph, label, ico) {
    var p = h('div', { class: 'panel' }), ul = h('ul', { class: 'list' });
    e[field].slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (v) {
      var d = parse(v.date);
      ul.appendChild(h('li', {}, [h('span', { text: ico + ' ' + v.date + '（' + WD[d.getDay()] + '） ' + (v[textKey] || '') }),
        h('button', { type: 'button', class: 'btn danger', text: '刪除', 'aria-label': '刪除 ' + v.date + label, onclick: function () { e[field] = e[field].filter(function (x) { return x.id !== v.id; }); save(); render(); } })]));
    });
    if (!ul.children.length) ul.appendChild(h('li', { text: '尚未設定' }));
    p.appendChild(ul);
    var id = 'in-' + field;
    var di = h('input', { type: 'date', id: id + 'd' }), ti = h('input', { type: 'text', id: id + 't', maxlength: '30', placeholder: ph });
    p.appendChild(h('label', { for: id + 'd', text: label + '日期' })); p.appendChild(di);
    p.appendChild(h('label', { for: id + 't', text: ph })); p.appendChild(ti);
    p.appendChild(h('div', { class: 'row' }, [h('button', { type: 'button', class: 'btn primary', text: '＋ 加入' + label, onclick: function () {
      if (!di.value) { toast('請選擇日期'); di.focus(); return; }
      var o = { id: uid(), date: di.value }; o[textKey] = ti.value.trim();
      e[field].push(o); save(); render(); toast('已加入');
    } })]));
    return p;
  }
  function keepRender() { // re-render keeping typed text minimal impact
    var t = document.getElementById('medText'), v = t ? t.value : '';
    render(); var n = document.getElementById('medText'); if (n) { n.value = v; n.focus(); }
  }
  function exportData() {
    var blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'med-calendar-' + ymd(new Date()) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    toast('已匯出');
  }

  /* ---------- print ---------- */
  function buildPrint(e, ym) {
    var pa = document.getElementById('printArea'); pa.textContent = '';
    var p = ym.split('-'), y = +p[0], m = +p[1] - 1;
    pa.appendChild(h('div', { class: 'pt', text: e.name + ' ' + y + ' 年 ' + (m + 1) + ' 月' }));
    var lines = [];
    SLOTS.forEach(function (s) {
      var ms = e.meds.filter(function (x) { return x.slot === s.id; }).map(function (x) { return x.text; });
      if (ms.length) lines.push(s.ico + s.name + '：' + ms.join('、'));
    });
    if (lines.length) pa.appendChild(h('div', { class: 'pm', text: '每天吃藥　' + lines.join('　') }));
    var g = h('div', { class: 'pg' });
    WD.forEach(function (w) { g.appendChild(h('div', { class: 'ph', text: '星期' + w })); });
    var first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
    for (var i = 0; i < first; i++) g.appendChild(h('div', { class: 'pc' }));
    for (var d = 1; d <= days; d++) {
      var s = ymd(new Date(y, m, d));
      var vs = e.visits.filter(function (v) { return v.date === s; }), ps = e.pickups.filter(function (v) { return v.date === s; });
      var c = h('div', { class: 'pc' + (vs.length ? ' v' : ps.length ? ' k' : '') }, [h('span', { class: 'n', text: String(d) })]);
      vs.forEach(function (v) { c.appendChild(h('b', { text: '🏥 回診 ' + v.dept })); });
      ps.forEach(function (v) { c.appendChild(h('b', { text: '💊 領藥 ' + v.note })); });
      g.appendChild(c);
    }
    pa.appendChild(g);
  }

  /* ---------- main ---------- */
  function render() {
    var vol = ui.vol;
    document.getElementById('elderView').hidden = vol;
    document.getElementById('volView').hidden = !vol;
    var b = document.getElementById('modeBtn');
    b.textContent = vol ? '👵 長輩檢視' : '🔧 志工設定';
    if (vol) renderVol(); else renderElder();
  }
  document.getElementById('modeBtn').addEventListener('click', function () {
    if (ui.vol) { ui.vol = false; render(); window.scrollTo(0, 0); return; }
    ask('進入志工設定', '這個畫面是給志工或家屬修改資料用的。要進入嗎？', '進入', function () { ui.vol = true; render(); window.scrollTo(0, 0); });
  });
  // 跨日自動更新
  var lastDay = ymd(new Date());
  setInterval(function () { var n = ymd(new Date()); if (n !== lastDay) { lastDay = n; if (!ui.vol) render(); } }, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && !ui.vol) render(); });
  render();
})();
