/* ADZVANCE prototype: interactions. Buttons carry data-act, forms carry data-form. */
(function () {
  var A = window.A, S = function () { return A.S; }, ACT = A.ACT, FORM = A.FORM, esc = A.esc, ic = A.ic;
  function me() { return A.me(); }
  function byId(list, id) { return list.find(function (x) { return x.id === id; }); }
  function pair(id) { return id.split(':'); }
  function thread(id) { return byId(S().threads, id); }
  function opt(list, cur) { return list.map(function (o) { var v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join(''); }
  function readFile(input, cb) { var f = input.files && input.files[0]; if (!f) return; if (f.size > 2 * 1024 * 1024) { A.toast('Maksimal 2 MB'); return; } var r = new FileReader(); r.onload = function () { cb(r.result); }; r.readAsDataURL(f); }

  /* ---------- session ---------- */
  ACT.logout = function () { S().me = null; S().dev = false; A.ui.authStep = 'identify'; A.ui.authNisn = ''; A.ui.authEmail = ''; A.go('#masuk'); A.toast('Keluar'); return false; };
  ACT.demo = function (el) {
    var v = el.dataset.val;
    if (v === 'siswa') { S().me = 'rizky'; S().dev = false; A.go('#beranda'); }
    else if (v === 'admin') { S().me = S().students.find(function (s) { return s.ketua; }).id; S().dev = false; A.go('#admin'); }
    else if (v === 'dev') { S().me = null; S().dev = true; A.go('#dev-impor'); }
    else if (v === 'publik') { S().me = null; S().dev = false; A.go('#home'); }
    else { S().me = null; S().dev = false; A.ui.authStep = 'identify'; A.go('#masuk'); }
    return false;
  };
  ACT.reset = function () { A.reset(); return false; };
  /* demo bar on phones: collapsed chip by default, tap to expand; the state survives a reload in this tab */
  var demoBar = document.querySelector('.demo');
  (function () {
    if (!demoBar) return;
    var q = /[?&]demo=(open|closed)/.exec(location.search), forced = q && q[1], stored = null;
    try { stored = sessionStorage.getItem('adz-demo-open'); } catch (e) {}
    var open = forced ? forced === 'open' : stored === '1';
    demoBar.classList.toggle('is-open', open);
    var t = demoBar.querySelector('.demo__toggle'); if (t) { t.setAttribute('aria-expanded', String(open)); t.setAttribute('aria-label', open ? 'Tutup menu demo' : 'Buka menu demo'); }
  })();
  ACT['demo-toggle'] = function (el) {
    var open = !demoBar.classList.contains('is-open');
    demoBar.classList.toggle('is-open', open);
    el.setAttribute('aria-expanded', String(open)); el.setAttribute('aria-label', open ? 'Tutup menu demo' : 'Buka menu demo');
    try { sessionStorage.setItem('adz-demo-open', open ? '1' : '0'); } catch (e) {}
    return false;
  };
  ACT['side-toggle'] = function (el) { el.closest('.side').classList.toggle('is-open'); return false; };
  ACT.menu = function (el) { var m = document.getElementById('me-menu'); var open = m.hidden; m.hidden = !open; el.setAttribute('aria-expanded', String(open)); return false; };
  ACT['fill-login'] = function (el) {
    var s = A.stu(el.dataset.id), f = document.querySelector('[data-form="login"]'); if (!s || !f) return false;
    A.ui.authNisn = s.nisn; A.ui.authEmail = s.email || '';
    f.elements['nisn'].value = s.nisn; f.elements['email'].value = s.email || '';
    meter(f.elements['nisn']);
    var st = document.getElementById('login-status'); if (st) { st.textContent = ''; st.className = 'status'; }
    return false;
  };
  function emailOk(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
  FORM.login = function (f) {
    var nisn = f.elements['nisn'].value.trim(), email = f.elements['email'].value.trim(), st = document.getElementById('login-status');
    var s = S().students.find(function (x) { return x.nisn === nisn; });
    st.className = 'status status--bad';
    if (!/^\d{10}$/.test(nisn)) { st.textContent = 'NISN harus 10 angka.'; f.elements['nisn'].setAttribute('aria-invalid', 'true'); f.elements['nisn'].focus(); return; }
    if (!s) { st.textContent = 'NISN tidak ada di daftar siswa Adzkia. Hubungi OSIS.'; f.elements['nisn'].setAttribute('aria-invalid', 'true'); return; }
    if (!s.active) { st.textContent = 'Akun ini dinonaktifkan. Hubungi OSIS.'; return; }
    if (!emailOk(email)) { st.textContent = 'Email tidak valid. Periksa penulisannya.'; f.elements['email'].setAttribute('aria-invalid', 'true'); f.elements['email'].focus(); return; }
    if (s.activated !== false && String(s.email || '').toLowerCase() !== email.toLowerCase()) {
      st.textContent = 'Email tidak cocok dengan akun ini. Periksa email atau hubungi OSIS.';
      f.elements['email'].setAttribute('aria-invalid', 'true'); f.elements['email'].focus(); return;
    }
    A.ui.authNisn = nisn; A.ui.authEmail = email; A.ui.authStep = 'code'; A.render();
  };
  FORM.verify = function (f) {
    var code = f.elements['code'].value.trim(), st = document.getElementById('login-status');
    st.className = 'status status--bad';
    if (!/^\d{6}$/.test(code)) { st.textContent = 'Kode 6 angka.'; f.elements['code'].setAttribute('aria-invalid', 'true'); f.elements['code'].focus(); return; }
    if (code !== A.DEMO_CODE) { st.textContent = 'Kode salah. Periksa email.'; f.elements['code'].setAttribute('aria-invalid', 'true'); f.elements['code'].focus(); return; }
    var s = S().students.find(function (x) { return x.nisn === A.ui.authNisn; });
    if (!s) { A.ui.authStep = 'identify'; A.render(); return; }
    if (s.activated === false) { A.ui.authStep = 'biodata'; A.render(); return; }
    S().me = s.id; S().dev = false; A.ui.authStep = 'identify'; A.ui.authNisn = ''; A.ui.authEmail = '';
    A.go('#beranda'); A.toast('Masuk');
  };
  FORM.activate = function (f) {
    var wa = f.elements['wa'].value.trim(), st = document.getElementById('login-status'), digits = wa.replace(/[\s().-]/g, '');
    st.className = 'status status--bad';
    if (!/^(?:\+?62|0)8\d{7,12}$/.test(digits)) { st.textContent = 'Nomor WhatsApp tidak valid. Contoh: 0812 3456 7890.'; f.elements['wa'].setAttribute('aria-invalid', 'true'); f.elements['wa'].focus(); return; }
    var s = S().students.find(function (x) { return x.nisn === A.ui.authNisn; });
    if (!s) { A.ui.authStep = 'identify'; A.render(); return; }
    s.wa = wa; s.email = A.ui.authEmail; s.activated = true;
    S().me = s.id; S().dev = false; A.ui.authStep = 'identify'; A.ui.authNisn = ''; A.ui.authEmail = '';
    A.go('#beranda'); A.toast('Akun aktif');
  };
  ACT['auth-back'] = function () { A.ui.authStep = 'identify'; A.render(); return false; };
  function meter(input) {
    var max = +(input.getAttribute('maxlength') || 10);
    var v = input.value.replace(/\D/g, '').slice(0, max); input.value = v; input.removeAttribute('aria-invalid');
    var m = input.parentNode.querySelector('.otp__boxes'); if (!m) return;
    m.querySelectorAll('i').forEach(function (t, i) { t.textContent = v[i] || ''; t.classList.toggle('on', i < v.length); t.classList.toggle('cur', i === Math.min(v.length, max - 1)); });
    m.classList.toggle('is-full', v.length === max);
  }
  FORM['dev-login'] = function () { A.go('#dev-2fa'); };
  FORM['dev-2fa'] = function () { S().me = null; S().dev = true; A.audit('Masuk ke konsol', 'Developer'); A.go('#dev-impor'); A.toast('Masuk'); };

  /* ---------- generic ---------- */
  ACT['close-sheet'] = function () { A.closeSheet(); return false; };
  ACT.back = function () { history.back(); return false; };
  ACT.toast = function (el) { A.toast(el.dataset.val); return false; };
  ACT['view-user'] = function (el) { A.ui.viewUser = el.dataset.id; if (el.tagName !== 'A') A.go(el.dataset.id === S().me ? '#profil' : '#orang'); };
  ACT['view-lomba'] = function (el) { A.ui.viewLomba = el.dataset.id; };
  ACT['view-thread'] = function (el) { A.ui.viewThread = el.dataset.id; };
  ACT['view-team'] = function (el) { A.ui.viewTeam = el.dataset.id; if (el.tagName !== 'A') A.rerender(); };

  /* ---------- lomba ---------- */
  ACT.save = function (el) {
    var id = el.dataset.id, b = S().bookmarks[S().me] = S().bookmarks[S().me] || [], i = b.indexOf(id);
    if (i === -1) { b.push(id); A.toast('Disimpan'); } else { b.splice(i, 1); A.toast('Dihapus'); }
  };
  ACT.filter = function (el) { var g = el.dataset.group, v = el.dataset.val; A.ui.filters[g] = (v === 'undefined' || A.ui.filters[g] === v) ? undefined : v; };
  ACT['filter-cat'] = function (el) { A.ui.filters = { cat: el.dataset.id }; A.ui.q = ''; A.ui.lombaTab = 'all'; };
  ACT['filter-saved'] = function () { A.ui.filters = {}; A.ui.q = ''; A.ui.lombaTab = 'saved'; };
  ACT['lomba-tab'] = function (el) { A.ui.lombaTab = el.dataset.val; };
  ACT.sort = function (el) { A.ui.sort = el.value; };
  ACT['filters-clear'] = function () { A.ui.filters = {}; A.ui.q = ''; };
  ACT['filters-open'] = function () { A.ui.filterOpen = true; };
  ACT['filters-close'] = function () { A.ui.filterOpen = false; };
  ACT['open-site'] = function () { A.toast('Membuka situs penyelenggara (demo)'); return false; };
  ACT.join = function (el) {
    var l = A.lomba(el.dataset.id), teams = S().teams.filter(function (t) { return t.members.indexOf(S().me) !== -1; });
    A.sheet('Saya ikut', '<p class="muted">' + esc(l.title) + '</p><div class="field"><span class="label">Ikut sebagai</span><div class="seg"><label><input type="radio" name="as" value="solo" checked>Sendiri</label><label><input type="radio" name="as" value="team">Dengan tim</label></div></div>' +
      (teams.length ? '<div class="field"><label for="j-team">Tim</label><select class="input" id="j-team" name="team">' + opt(teams.map(function (t) { return [t.id, t.name]; })) + '</select></div>' : '') +
      '<div class="field"><span class="label">Bukti pendaftaran</span><label class="dropzone">' + ic('upload') + '<span data-fill="fname">Pilih file</span><input type="file" name="proof" accept="image/*,.pdf" data-act="file-name" hidden></label></div>', 'join:' + l.id, 'Konfirmasi');
    return false;
  };
  function lvl(l) { return l === 'Kabupaten' || l === 'Kota' ? 'Kabupaten/Kota' : l; }
  FORM.join = function (f, id) {
    var l = A.lomba(id), team = f.elements['as'].value === 'team' && f.elements['team'] ? byId(S().teams, f.elements['team'].value) : null;
    var e = { id: A.uid('e'), lomba: l.id, title: l.title, org: l.org, cat: l.cat, level: lvl(l.level), ladder: !!l.ladder, who: team ? team.members.slice() : [S().me], result: 'Terdaftar', status: 'joined' };
    S().entries.push(e); addedNotice(e, e.who);
    A.audit('Siswa ikut lomba', l.title); A.toast('Tercatat'); return true;
  };
  ACT.unjoin = function (el) { S().entries = S().entries.filter(function (e) { return e.id !== el.dataset.id; }); A.toast('Dibatalkan'); };
  ACT['entry-leave'] = function (el) { var e = entry(el.dataset.id); e.who = e.who.filter(function (id) { return id !== S().me; }); A.toast('Keluar dari tim'); };
  ACT['file-name'] = function () {};
  ACT.result = function (el) {
    var e = entry(el.dataset.id), v = el.value;
    if (A.resInfo(v).wall) { entrySheet(e, v); return false; } // a win goes to OSIS with proof
    e.result = v; e.status = 'joined';
    A.toast(v === 'Terdaftar' ? 'Disimpan' : 'Tersimpan');
  };
  ACT['view-lomba-go'] = function (el) { A.ui.viewLomba = el.dataset.id; A.go('#lomba-detail'); return false; };

  ACT['suggest-lomba'] = function () {
    A.sheet('Usulkan lomba', '<div class="field"><label for="sg-title">Nama lomba</label><input class="input" id="sg-title" name="title" required></div><div class="field"><label for="sg-org">Penyelenggara</label><input class="input" id="sg-org" name="org" required></div><div class="field"><label for="sg-link">Tautan info</label><input class="input" id="sg-link" name="link" placeholder="https://"></div><div class="field"><label for="sg-cat">Kategori</label><select class="input" id="sg-cat" name="cat">' + opt(Object.keys(S().cats).map(function (k) { return [k, S().cats[k].name]; })) + '</select></div>', 'suggest', 'Kirim usulan');
    return false;
  };
  FORM.suggest = function (f) {
    S().lomba.push({ id: A.uid('l'), title: f.elements['title'].value, org: f.elements['org'].value, cat: f.elements['cat'].value, form: 'Online', level: 'Nasional', fee: 0, dl: 21, status: 'queue', source: 'Usulan siswa', suggestedBy: S().me, jenjangNote: 'Perlu dicek', filter: 'unclear' });
    A.toast('Terkirim'); return true;
  };

  /* ---------- partner and teams ---------- */
  ACT.apply = function (el) {
    var p = byId(S().posts, el.dataset.id); p.applicants.push(S().me);
    A.notify(p.author, { icon: 'user-plus', tone: 'tek', text: me().name + ' mengajukan diri ke timmu.', href: '#partner' });
    A.toast('Terkirim');
  };
  ACT.skill = function (el) { A.ui.skill = A.ui.skill === el.dataset.val ? null : el.dataset.val; };
  ACT.kelas = function (el) { A.ui.kelas = A.ui.kelas === el.dataset.val ? null : el.dataset.val; };
  ACT['partner-clear'] = function () { A.ui.skill = null; A.ui.kelas = null; };
  ACT['new-post'] = function (el) {
    var lomba = A.published();
    A.sheet('Buat posting cari partner', '<div class="field"><label for="po-l">Lomba</label><select class="input" id="po-l" name="lomba">' + opt(lomba.map(function (l) { return [l.id, l.title]; }), el.dataset.id) + '</select></div>' +
      '<div class="field"><label for="po-t">Kamu butuh siapa?</label><textarea class="input" id="po-t" name="text" required maxlength="200"></textarea></div>' +
      '<div class="field"><span class="label">Keahlian yang dicari</span><div class="checkgrid">' + S().skills.map(function (k) { return '<label class="check"><input type="checkbox" name="skill" value="' + esc(k) + '">' + esc(k) + '</label>'; }).join('') + '</div></div>' +
      '<div class="field"><label for="po-n">Ukuran tim</label><select class="input" id="po-n" name="total">' + opt(['2', '3', '4', '5'], '3') + '</select></div>', 'post', 'Terbitkan');
    return false;
  };
  FORM.post = function (f) {
    var skills = Array.prototype.slice.call(f.querySelectorAll('[name=skill]:checked')).map(function (c) { return c.value; });
    S().posts.unshift({ id: A.uid('p'), author: S().me, lomba: f.elements['lomba'].value, text: f.elements['text'].value, skills: skills, filled: 1, total: +f.elements['total'].value, applicants: [] });
    A.toast('Terbit'); A.go('#partner'); return true;
  };
  ACT['invite-accept'] = function (el) {
    var inv = byId(S().invites, el.dataset.id), l = A.lomba(inv.lomba), from = A.stu(inv.from); inv.status = 'accepted';
    var t = S().teams.find(function (x) { return x.lomba === inv.lomba; });
    if (!t) { t = { id: A.uid('t'), name: 'Tim ' + l.title.split(' ').slice(0, 2).join(' '), lomba: inv.lomba, members: [inv.from], waGroup: '', checklist: [], files: [] }; S().teams.push(t); }
    if (t.members.indexOf(S().me) === -1) t.members.push(S().me);
    A.notify(inv.from, { icon: 'circle-check', tone: 'debat', text: me().name + ' menerima ajakan timmu.', href: '#tim' });
    A.ui.viewTeam = t.id; A.toast('Bergabung');
  };
  ACT['invite-decline'] = function (el) { byId(S().invites, el.dataset.id).status = 'declined'; A.toast('Ajakan ditolak'); };
  ACT['team-check-toggle'] = function (el) {
    var p = pair(el.dataset.id), t = byId(S().teams, p[0]), c = t && t.checklist.find(function (x) { return x.id === p[1]; });
    if (c) c.done = el.checked;
  };
  FORM['team-check'] = function (f, id) {
    var text = f.elements['text'].value.trim(); if (!text) return false;
    byId(S().teams, id).checklist.push({ id: A.uid('c'), text: text, done: false });
    A.rerender(); A.toast('Ditambah');
  };
  FORM['team-wa'] = function (f, id) {
    var link = f.elements['link'].value.trim(); if (!/^https?:\/\//.test(link)) link = 'https://' + link;
    if (!/^https?:\/\/[^\s/]+\.[^\s]+/.test(link)) { A.toast('Tautan salah'); return false; }
    byId(S().teams, id).waGroup = link; A.rerender(); A.toast('Disimpan');
  };
  ACT['team-file'] = function (el) {
    var f = el.files && el.files[0], t = byId(S().teams, el.dataset.id); if (!f || !t) return false;
    if (!/\.(pdf|docx?|pptx?|xlsx?|txt)$/i.test(f.name)) { A.toast('Dokumen saja'); el.value = ''; return false; }
    if (f.size > 10 * 1024 * 1024) { A.toast('Maksimal 10 MB'); el.value = ''; return false; }
    t.files.push({ id: A.uid('f'), name: f.name, size: f.size, by: S().me }); A.toast('Terunggah');
  };
  ACT['report-team'] = function (el) {
    var t = byId(S().teams, el.dataset.id);
    A.sheet('Laporkan tim', '<p class="muted">' + esc(t.name) + '</p><div class="field"><label for="rt">Alasan</label><textarea class="input" id="rt" name="reason" required rows="4"></textarea></div>', 'report-team:' + t.id, 'Kirim');
    return false;
  };
  FORM['report-team'] = function (f, id) {
    var t = byId(S().teams, id);
    S().reports.unshift({ id: A.uid('rp'), kind: 'team', where: t.name, by: S().me, text: f.elements['reason'].value.trim(), status: 'open' });
    A.toast('Dilaporkan'); return true;
  };

  /* ---------- forum ---------- */
  ACT.subj = function (el) { A.ui.subj = el.dataset.val; };
  ACT['new-thread'] = function () {
    A.sheet('Buat pertanyaan', '<div class="field"><label for="th-t">Judul</label><input class="input" id="th-t" name="title" required maxlength="100"></div><div class="field"><label for="th-s">Mapel</label><select class="input" id="th-s" name="subj">' + opt(Object.keys(S().subjects).filter(function (k) { return k !== 'osis'; }).map(function (k) { return [k, S().subjects[k]]; })) + '</select></div><div class="field"><label for="th-b">Pertanyaan</label><textarea class="input" id="th-b" name="body" required rows="5"></textarea></div>', 'thread', 'Kirim pertanyaan');
    return false;
  };
  FORM.thread = function (f) { var t = { id: A.uid('th'), title: f.elements['title'].value, subj: f.elements['subj'].value, author: S().me, ago: 'baru saja', body: f.elements['body'].value, likes: [], replies: [] }; S().threads.splice(1, 0, t); A.ui.viewThread = t.id; A.go('#forum-thread'); A.toast('Pertanyaan terkirim'); return true; };
  ACT['like-thread'] = function (el) { var t = thread(el.dataset.id), i = t.likes.indexOf(S().me); if (i === -1) t.likes.push(S().me); else t.likes.splice(i, 1); };
  ACT['like-reply'] = function (el) { var p = pair(el.dataset.id), r = byId(thread(p[0]).replies, p[1]), i = r.likes.indexOf(S().me); if (i === -1) r.likes.push(S().me); else r.likes.splice(i, 1); };
  ACT['mark-best'] = function (el) {
    var p = pair(el.dataset.id), t = thread(p[0]); t.replies.forEach(function (r) { r.best = r.id === p[1]; });
    var r = byId(t.replies, p[1]); A.notify(r.author, { icon: 'circle-check', tone: 'debat', text: 'Jawabanmu ditandai terbaik di "' + t.title + '".', href: '#forum-thread' }); A.toast('Ditandai terbaik');
  };
  ACT['reply-to'] = function (el) { var p = pair(el.dataset.id), r = byId(thread(p[0]).replies, p[1]); A.sheet('Balas ' + A.stu(r.author).name.split(' ')[0], '<blockquote class="quote">' + esc(r.body) + '</blockquote><div class="field"><label for="rp-b">Balasan</label><textarea class="input" id="rp-b" name="body" required rows="4"></textarea></div>', 'reply-sub:' + el.dataset.id, 'Kirim'); return false; };
  function addReply(tid, parent, body) {
    var t = thread(tid); t.replies.push({ id: A.uid('r'), author: S().me, body: body, likes: [], parent: parent });
    var to = parent ? byId(t.replies, parent).author : t.author;
    if (to !== S().me) A.notify(to, { icon: 'message-circle', tone: 'esai', text: me().name + ' membalas di "' + t.title + '".', href: '#forum-thread' });
  }
  FORM.reply = function (f, id) { var b = f.elements['body'].value.trim(); if (!b) return; addReply(id, null, b); A.rerender(); A.toast('Terkirim'); };
  ACT['reply-focus'] = function () { var i = document.getElementById('balas'); if (i) { i.focus(); i.scrollIntoView({ block: 'center' }); } return false; };
  FORM['reply-sub'] = function (f, id) { var p = id.split(':'); addReply(p[0], p[1], f.elements['body'].value.trim()); A.toast('Terkirim'); return true; };
  ACT['report-reply'] = function (el) {
    var p = pair(el.dataset.id), t = thread(p[0]), r = byId(t.replies, p[1]);
    S().reports.unshift({ id: A.uid('rp'), kind: 'forum', thread: t.id, reply: r.id, where: t.title, by: S().me, text: r.body, status: 'open' }); A.toast('Dilaporkan'); return false;
  };

  /* ---------- results and the Wall of Fame ---------- */
  function entry(id) { return byId(S().entries, id); }
  function drop(name, label, accept) { return '<label class="dropzone">' + ic('upload') + '<span data-fill="fname">' + label + '</span><input type="file" name="' + name + '" accept="' + accept + '" data-act="file-name" hidden></label>'; }
  function wins(ladder) { return Object.keys(A.RESULTS).filter(function (r) { var i = A.RESULTS[r]; return i.wall && (!i.ladder || ladder); }); }
  function studentPicks(who, lockMe) {
    return '<div class="checkgrid">' + S().students.filter(function (s) { return s.active; }).map(function (s) {
      var mine = s.id === S().me && lockMe;
      return '<label class="check"><input type="checkbox" name="who" value="' + s.id + '"' + (who.indexOf(s.id) !== -1 || mine ? ' checked' : '') + (mine ? ' disabled' : '') + '>' + esc(s.name) + '</label>';
    }).join('') + '</div>';
  }
  function compFields(e) {
    return '<div class="field"><label for="en-t">Nama lomba</label><input class="input" id="en-t" name="title" required value="' + esc(e.title || '') + '"></div>' +
      '<div class="grid-2"><div class="field"><label for="en-o">Penyelenggara</label><input class="input" id="en-o" name="org" required value="' + esc(e.org || '') + '"></div><div class="field"><label for="en-c">Kategori</label><select class="input" id="en-c" name="cat">' + opt(Object.keys(S().cats).map(function (k) { return [k, S().cats[k].name]; }), e.cat) + '</select></div></div>' +
      '<div class="field"><label for="en-l">Tingkat</label><select class="input" id="en-l" name="level">' + opt(A.LEVELS, e.level) + '</select></div>' +
      '<label class="check"><input type="checkbox" name="ladder" data-act="ladder-toggle"' + (e.ladder ? ' checked' : '') + '>Berjenjang</label>';
  }
  function resultFields(e, res, ladderKnown) {
    return '<div class="grid-2"><div class="field"><label for="en-r">Hasil</label><select class="input" id="en-r" name="result">' + opt(wins(ladderKnown ? e.ladder : true), res).replace('<option value="Lolos ke tingkat berikutnya"', '<option value="Lolos ke tingkat berikutnya"' + (ladderKnown || e.ladder ? '' : ' hidden disabled')) + '</select></div>' +
      '<div class="field"><label for="en-a">Nama penghargaan</label><input class="input" id="en-a" name="award" value="' + esc(e.award || '') + '"></div></div>';
  }
  /* one sheet for: a win on a competition the student joined, a past/unlisted achievement, and fixing what OSIS asked for */
  function entrySheet(e, res) {
    var isNew = !e; e = e || { who: [S().me], level: 'Kabupaten/Kota' };
    var body = (isNew ? compFields(e) : '<p class="muted">' + esc(e.title) + ', ' + esc(e.level) + '</p>') + resultFields(e, res || (A.isWin(e) ? e.result : 'Juara 1'), !isNew) +
      (e.note ? '<p class="joinbox__note">' + esc(e.note) + '</p>' : '') +
      '<div class="field"><span class="label">Tim (Adzkia)</span>' + studentPicks(e.who, true) + '</div>' +
      '<div class="field"><label for="en-x">Anggota dari sekolah lain</label><input class="input" id="en-x" name="ext" value="' + esc(e.ext || '') + '"></div>' +
      '<div class="field"><label for="en-p">Tautan bukti</label><input class="input" id="en-p" name="link" value="' + esc(e.proofLink || '') + '"></div>' +
      '<div class="field"><span class="label">Tangkapan layar</span>' + drop('proof', e.proofFile ? esc(e.proofFile) : 'Pilih file', 'image/*,.pdf') + '</div>' +
      '<div class="grid-2"><div class="field"><span class="label">Sertifikat</span>' + drop('cert', e.cert ? esc(e.cert) : 'Pilih file', 'image/*,.pdf') + '</div><div class="field"><span class="label">Foto</span>' + drop('photo', 'Pilih file', 'image/png,image/jpeg') + '</div></div>' +
      '';
    A.sheet(isNew ? 'Tambah prestasi' : 'Kirim hasil ke OSIS', body, 'entry:' + (isNew ? 'new' : e.id), 'Kirim ke OSIS');
  }
  function addedNotice(e, ids) {
    ids.filter(function (id) { return id !== S().me; }).forEach(function (id) {
      A.notify(id, { icon: 'user-plus', tone: 'tek', text: (me() ? me().name : 'OSIS') + ' menambahkanmu ke tim: ' + e.title + '.', href: e.lomba ? '#lomba-detail' : '#profil-edit', lomba: e.lomba });
    });
  }
  function checkedWho(f) { return Array.prototype.slice.call(f.querySelectorAll('[name=who]:checked')).map(function (c) { return c.value; }); }
  ACT['new-fame'] = function () { entrySheet(null); return false; };
  ACT['entry-open'] = function (el) { entrySheet(entry(el.dataset.id)); return false; };
  FORM.entry = function (f, id) {
    var e = id === 'new' ? null : entry(id), link = f.elements['link'].value.trim(), proof = f.elements['proof'].files[0];
    var res = f.elements['result'].value, ladder = e ? e.ladder : f.elements['ladder'].checked;
    if (!link && !proof && !(e && (e.proofLink || e.proofFile))) { A.toast('Tambahkan bukti'); return false; }
    if (A.resInfo(res).ladder && !ladder) return false;
    if (!e) { e = { id: A.uid('e'), title: f.elements['title'].value.trim(), org: f.elements['org'].value.trim(), cat: f.elements['cat'].value, level: f.elements['level'].value, ladder: ladder, who: [], d: 0 }; S().entries.push(e); }
    var who = checkedWho(f); if (who.indexOf(S().me) === -1) who.unshift(S().me);
    addedNotice(e, who.filter(function (x) { return e.who.indexOf(x) === -1; }));
    e.who = who; e.ext = f.elements['ext'].value.trim() || undefined;
    e.result = res; e.award = res === 'Penghargaan khusus' ? f.elements['award'].value.trim() : undefined;
    if (link) e.proofLink = link; if (proof) e.proofFile = proof.name;
    if (f.elements['cert'].files[0]) e.cert = f.elements['cert'].files[0].name;
    readFile(f.elements['photo'], function (url) { e.photo = url; A.save(); A.rerender(); });
    if (e.d == null) e.d = 0;
    e.status = 'pending'; e.note = '';
    A.toast('Terkirim'); return true;
  };
  ACT['entry-cert'] = function (el) { A.sheet('Tambah sertifikat', '<div class="field"><span class="label">Sertifikat atau piagam</span>' + drop('cert', 'Pilih file', 'image/*,.pdf') + '</div>', 'entry-cert:' + el.dataset.id, 'Simpan'); return false; };
  FORM['entry-cert'] = function (f, id) { var file = f.elements['cert'].files[0]; if (!file) { A.toast('Pilih file'); return false; } entry(id).cert = file.name; A.toast('Tersimpan'); return true; };
  ACT['entry-next'] = function (el) {
    var e = entry(el.dataset.id), next = A.LEVELS[A.LEVELS.indexOf(e.level) + 1];
    var n = { id: A.uid('e'), title: e.title, org: e.org, cat: e.cat, level: next, ladder: true, prev: e.id, who: e.who.slice(), ext: e.ext, result: 'Terdaftar', status: 'joined' };
    S().entries.push(n); addedNotice(n, n.who);
    A.toast('Tingkat ' + next + ' ditambahkan');
  };
  ACT['ladder-toggle'] = function (el) {
    var f = el.closest('form'), o = f && f.querySelector('option[value="Lolos ke tingkat berikutnya"]');
    if (o) { o.hidden = o.disabled = !el.checked; if (!el.checked && o.selected) o.parentNode.selectedIndex = 0; }
    return false;
  };
  ACT['view-entry'] = function (el) { A.ui.viewEntry = el.dataset.id; };
  ACT['fame-month'] = function (el) { if (el.dataset.val) A.ui.fameMonth = el.dataset.val; };
  ACT['fame-public'] = function (el) { me().fameHidden = !el.checked; A.toast(el.checked ? 'Ditampilkan' : 'Disembunyikan'); };
  ACT['share-entry'] = function (el) {
    var url = 'adzvance.com/prestasi/' + el.dataset.id;
    try { navigator.clipboard.writeText('https://' + url); } catch (err) {}
    A.toast('Tautan disalin'); return false;
  };
  ACT['report-entry'] = function (el) {
    var e = entry(el.dataset.id), member = e.who.indexOf(S().me) !== -1;
    S().reports.unshift({ id: A.uid('rp'), kind: 'fame', entry: e.id, where: A.resLabel(e) + ', ' + e.title, by: S().me, text: member ? 'Data prestasi perlu dikoreksi.' : 'Prestasi ini diragukan.', status: 'open' });
    A.toast('Dilaporkan'); return false;
  };

  /* ---------- notifications ---------- */
  ACT['read-all'] = function () { (S().notifs[S().me] || []).forEach(function (n) { n.read = true; }); A.toast('Ditandai dibaca'); };
  ACT['open-note'] = function (el) { var n = byId(S().notifs[S().me], el.dataset.id); n.read = true; if (n.lomba) A.ui.viewLomba = n.lomba; if (n.entry) A.ui.viewEntry = n.entry; };
  ACT.pref = function () { A.toast('Tersimpan'); return false; };

  /* ---------- profile ---------- */
  ACT['preview-self'] = function () { A.ui.viewUser = S().me; };
  ACT['done-edit'] = function () { A.toast('Tersimpan'); };
  ACT.endorse = function (el) { var s = A.stu(el.dataset.id), list = s.skills[el.dataset.val], i = list.indexOf(S().me); if (i === -1) { list.push(S().me); A.notify(s.id, { icon: 'thumbs-up', tone: 'debat', text: me().name + ' mendukung keahlian ' + el.dataset.val + ' kamu.', href: '#profil' }); A.toast('Dukungan dikirim'); } else list.splice(i, 1); };
  ACT['public-link'] = function (el) { me().publicLink = el.checked; A.toast(el.checked ? 'Tautan publik aktif' : 'Tautan publik dimatikan'); };
  ACT.photo = function (el) { readFile(el, function (url) { me().photo = url; A.rerender(); A.toast('Foto diperbarui'); }); return false; };
  ACT['photo-remove'] = function () { delete me().photo; };
  ACT.banner = function (el) { me().banner = el.dataset.val; delete me().bannerImg; };
  ACT['banner-img'] = function (el) { readFile(el, function (url) { me().bannerImg = url; A.rerender(); }); return false; };
  ACT.pick = function (el) {
    var s = me(), v = el.dataset.val;
    if (el.dataset.group === 'interests') { var i = s.interests.indexOf(v); if (i === -1) { if (s.interests.length < 5) s.interests.push(v); } else s.interests.splice(i, 1); }
    else { if (s.skills[v]) delete s.skills[v]; else if (Object.keys(s.skills).length < 5) s.skills[v] = []; }
  };
  ACT['add-karya'] = function () { A.sheet('Tambah karya unggulan', '<div class="field"><label for="ky-t">Judul</label><input class="input" id="ky-t" name="title" required></div><div class="field"><label for="ky-k">Jenis</label><select class="input" id="ky-k" name="kind">' + opt(['Proyek', 'Tulisan', 'Desain', 'Video', 'Sertifikat']) + '</select></div><div class="field"><label for="ky-u">Tautan atau file</label><input class="input" id="ky-u" name="url" placeholder="github.com/..., drive.google.com/..."></div>', 'karya', 'Tambah'); return false; };
  FORM.karya = function (f) { var icons = { Proyek: 'code', Tulisan: 'file-text', Desain: 'pen-tool', Video: 'video', Sertifikat: 'award' }; me().featured.unshift({ id: A.uid('f'), title: f.elements['title'].value, kind: f.elements['kind'].value, url: f.elements['url'].value || '-', icon: icons[f.elements['kind'].value] }); return true; };
  ACT['del-karya'] = function (el) { var s = me(); s.featured = s.featured.filter(function (x) { return x.id !== el.dataset.id; }); };
  function move(k, d) { var o = me().order, i = o.indexOf(k), j = i + d; if (j < 0 || j >= o.length) return; o.splice(i, 1); o.splice(j, 0, k); }
  ACT['sec-up'] = function (el) { move(el.dataset.val, -1); };
  ACT['sec-down'] = function (el) { move(el.dataset.val, 1); };
  ACT['sec-toggle'] = function (el) { var h = me().hidden, k = el.dataset.val, i = h.indexOf(k); if (el.checked && i !== -1) h.splice(i, 1); if (!el.checked && i === -1) h.push(k); };
  ACT['show-li'] = function (el) { me().showLinkedin = el.checked; return false; };

  /* ---------- admin: lomba ---------- */
  ACT['open-sheet-gs'] = function () { A.toast('Membuka Google Sheet rekap peserta (demo)'); return false; };
  ACT['admin-tab'] = function (el) { A.ui.adminTab = el.dataset.val; };
  ACT['new-lomba'] = function () { A.ui.editLomba = null; };
  ACT['edit-lomba'] = function (el) { A.ui.editLomba = el.dataset.id; A.go('#admin-lomba-form'); return false; };
  ACT.publish = function (el) { var l = A.lomba(el.dataset.id); l.status = 'published'; A.audit('Menerbitkan lomba', l.title); A.notify('all', { icon: 'sparkles', tone: 'sains', text: 'Lomba baru: ' + l.title + '.', href: '#lomba-detail', lomba: l.id }); A.toast('Diterbitkan'); };
  ACT.reject = function (el) { var l = A.lomba(el.dataset.id); l.status = 'rejected'; A.audit('Menolak lomba', l.title); A.toast('Ditolak'); };
  ACT.unpublish = function (el) { var l = A.lomba(el.dataset.id); l.status = 'queue'; A.audit('Menurunkan lomba', l.title); A.toast('Diturunkan'); };
  ACT['del-lomba'] = function (el) { var l = A.lomba(el.dataset.id); if (!confirm('Hapus "' + l.title + '"?')) return false; S().lomba = S().lomba.filter(function (x) { return x !== l; }); A.audit('Menghapus lomba', l.title); A.toast('Lomba dihapus'); if (location.hash === '#admin-lomba-form') { A.go('#admin-lomba'); return false; } };
  ACT['fee-free'] = function (el) { var fee = el.form && el.form.elements['fee']; if (fee) { fee.disabled = el.checked; if (el.checked) fee.value = ''; } return false; };
  ACT.poster = function () { A.toast('Poster dipilih (demo)'); return false; };
  FORM.lomba = function (f, id) {
    var el = f.elements, list = function (n) { return el[n].value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); };
    var data = { title: el['title'].value, org: el['org'].value, cat: el['cat'].value, form: el['form'].value, level: el['level'].value, fee: el['free'].checked ? 0 : +el['fee'].value || 0, dl: A.daysTo(el['dl'].value), ev: A.daysTo(el['ev'].value), ann: A.daysTo(el['ann'].value), ladder: el['ladder'].checked, link: el['link'].value,
      tema: el['tema'].value.trim() || undefined, jenjang: el['jenjang'].value.trim() || undefined, peserta: el['peserta'].value.trim() || undefined, syarat: list('syarat').length ? list('syarat') : undefined, hadiah: list('hadiah').length ? list('hadiah') : undefined, kontak: el['kontak'].value.trim() || undefined };
    var l = A.lomba(id);
    if (l) { Object.assign(l, data); A.audit('Mengubah lomba', l.title); A.toast('Tersimpan'); }
    else { l = Object.assign({ id: A.uid('l'), status: 'published', source: 'Admin' }, data); S().lomba.push(l); A.audit('Menambah lomba', l.title); A.notify('all', { icon: 'sparkles', tone: 'sains', text: 'Lomba baru: ' + l.title + '.', href: '#lomba-detail', lomba: l.id }); A.toast('Terbit'); }
    A.ui.adminTab = l.status; A.go('#admin-lomba');
  };

  /* ---------- admin: pengumuman ---------- */
  FORM.announce = function (f) {
    var a = { id: A.uid('an'), title: f.elements['title'].value, body: f.elements['body'].value, link: f.elements['link'].value, pinned: f.elements['pinned'].checked, author: S().me || 'aisyah', d: 0 };
    if (a.pinned) S().announcements.forEach(function (x) { x.pinned = false; });
    S().announcements.unshift(a); A.audit('Mengirim pengumuman', a.title);
    A.notify('all', { icon: 'megaphone', tone: 'peach', text: 'Pengumuman OSIS: ' + a.title, href: '#pengumuman' });
    A.rerender(); A.toast('Terkirim');
  };
  ACT['ann-pin'] = function (el) { var a = byId(S().announcements, el.dataset.id), on = !a.pinned; S().announcements.forEach(function (x) { x.pinned = false; }); a.pinned = on; A.toast(on ? 'Disematkan' : 'Sematan dilepas'); };
  ACT['ann-del'] = function (el) { var a = byId(S().announcements, el.dataset.id); if (!confirm('Hapus pengumuman ini?')) return false; S().announcements = S().announcements.filter(function (x) { return x !== a; }); A.audit('Menghapus pengumuman', a.title); A.toast('Dihapus'); };
  ACT['ann-edit'] = function (el) { var a = byId(S().announcements, el.dataset.id); A.sheet('Ubah pengumuman', '<div class="field"><label for="ae-t">Judul</label><input class="input" id="ae-t" name="title" required value="' + esc(a.title) + '"></div><div class="field"><label for="ae-b">Isi</label><textarea class="input" id="ae-b" name="body" required rows="5">' + esc(a.body) + '</textarea></div>', 'ann-edit:' + a.id); return false; };
  ACT['ann-focus'] = function () { var i = document.getElementById('an-title'); if (i) { i.focus(); i.scrollIntoView({ block: 'center' }); } return false; };
  FORM['ann-edit'] = function (f, id) { var a = byId(S().announcements, id); a.title = f.elements['title'].value; a.body = f.elements['body'].value; A.toast('Disimpan'); return true; };

  /* ---------- admin: forum, fame, users, tags ---------- */
  ACT['report-remove'] = function (el) {
    var r = byId(S().reports, el.dataset.id); r.status = 'removed';
    if (r.thread && r.reply) { var t = thread(r.thread); t.replies = t.replies.filter(function (x) { return x.id !== r.reply; }); }
    A.audit('Menghapus konten yang dilaporkan', r.where); A.toast('Konten dihapus');
  };
  ACT['report-dismiss'] = function (el) { var r = byId(S().reports, el.dataset.id); if (r) { r.status = 'dismissed'; A.audit('Menutup laporan', r.where); } A.toast('Laporan ditutup'); };
  ACT['thread-pin'] = function (el) { var t = thread(el.dataset.id); t.pinned = !t.pinned; A.audit(t.pinned ? 'Menyematkan topik' : 'Melepas sematan topik', t.title); A.toast(t.pinned ? 'Disematkan' : 'Sematan dilepas'); };
  ACT['thread-del'] = function (el) { var t = thread(el.dataset.id); if (!confirm('Hapus topik "' + t.title + '"?')) return false; S().threads = S().threads.filter(function (x) { return x !== t; }); A.audit('Menghapus topik', t.title); A.toast('Topik dihapus'); };
  ACT['thread-edit'] = function (el) { var t = thread(el.dataset.id); A.sheet('Ubah judul topik', '<div class="field"><label for="te-t">Judul</label><input class="input" id="te-t" name="title" required value="' + esc(t.title) + '"></div>', 'thread-edit:' + t.id); return false; };
  FORM['thread-edit'] = function (f, id) { var t = thread(id); t.title = f.elements['title'].value; A.audit('Mengubah judul topik', t.title); A.toast('Disimpan'); return true; };
  /* admin: verify results. An admin never verifies a result that includes themselves. */
  function label(e) { return A.resLabel(e) + ', ' + e.title; }
  function tell(e, n) { e.who.forEach(function (id) { A.notify(id, n); }); }
  function backHref(e) { return e.lomba ? { href: '#lomba-detail', lomba: e.lomba } : { href: '#profil-edit' }; }
  ACT['entry-verify'] = function (el) {
    var e = entry(el.dataset.id);
    if (e.who.indexOf(S().me) !== -1) return false;
    e.status = 'verified'; e.month = A.monthKey(0); e.note = '';
    tell(e, { icon: 'medal', tone: 'gold', text: 'Prestasimu "' + label(e) + '" terverifikasi' + (A.eligible(e) ? ' dan tampil di Wall of Fame edisi ' + A.monthLabel(e.month) : '') + '.', href: '#prestasi', entry: e.id });
    A.audit('Memverifikasi prestasi', label(e)); A.toast('Terverifikasi');
  };
  function noteSheet(el, title, field, form, submit) {
    var e = entry(el.dataset.id);
    A.sheet(title, '<p class="muted">' + esc(label(e)) + '</p><div class="field"><label for="nt">' + field + '</label><textarea class="input" id="nt" name="note" required rows="4"></textarea></div>', form + ':' + e.id, submit);
    return false;
  }
  ACT['entry-info'] = function (el) { return noteSheet(el, 'Minta bukti tambahan', 'Yang perlu dilengkapi', 'entry-info', 'Kirim ke siswa'); };
  FORM['entry-info'] = function (f, id) {
    var e = entry(id); e.status = 'info'; e.note = f.elements['note'].value.trim();
    tell(e, Object.assign({ icon: 'message-circle-warning', tone: 'peach', text: 'OSIS butuh bukti tambahan untuk "' + label(e) + '".' }, backHref(e)));
    A.audit('Meminta bukti tambahan', label(e)); A.toast('Terkirim'); return true;
  };
  ACT['entry-reject'] = function (el) { return noteSheet(el, 'Tolak prestasi', 'Alasan', 'entry-reject', 'Tolak'); };
  FORM['entry-reject'] = function (f, id) {
    var e = entry(id); e.status = 'rejected'; e.note = f.elements['note'].value.trim(); delete e.month;
    tell(e, Object.assign({ icon: 'circle-x', tone: 'peach', text: 'Prestasi "' + label(e) + '" ditolak OSIS. Lihat alasannya.' }, backHref(e)));
    A.audit('Menolak prestasi', label(e)); A.toast('Ditolak'); return true;
  };
  ACT['entry-down'] = function (el) {
    var e = entry(el.dataset.id); if (!confirm('Turunkan "' + label(e) + '" dari Wall of Fame?')) return false;
    e.status = 'rejected'; e.note = 'Diturunkan admin OSIS.'; delete e.month;
    A.audit('Menurunkan prestasi', label(e)); A.toast('Diturunkan');
  };
  ACT['entry-edit'] = function (el) {
    var e = entry(el.dataset.id);
    A.sheet('Ubah prestasi', '<div class="field"><label for="ee-t">Nama lomba</label><input class="input" id="ee-t" name="title" required value="' + esc(e.title) + '"></div>' +
      '<div class="grid-2"><div class="field"><label for="ee-r">Hasil</label><select class="input" id="ee-r" name="result">' + opt(wins(e.ladder), e.result) + '</select></div><div class="field"><label for="ee-l">Tingkat</label><select class="input" id="ee-l" name="level">' + opt(A.LEVELS, e.level) + '</select></div></div>' +
      '<div class="field"><label for="ee-a">Nama penghargaan</label><input class="input" id="ee-a" name="award" value="' + esc(e.award || '') + '"></div>', 'entry-edit:' + e.id, 'Simpan');
    return false;
  };
  FORM['entry-edit'] = function (f, id) {
    var e = entry(id), res = f.elements['result'].value;
    if (A.resInfo(res).ladder && !e.ladder) return false;
    e.title = f.elements['title'].value.trim(); e.result = res; e.level = f.elements['level'].value;
    e.award = res === 'Penghargaan khusus' ? f.elements['award'].value.trim() : undefined;
    A.audit('Mengubah prestasi', label(e)); A.toast('Disimpan'); return true;
  };
  ACT['entry-ig'] = function () {
    A.sheet('Tambah dari Instagram sekolah', '<div class="field"><label for="ig-l">Tautan unggahan Instagram sekolah</label><input class="input" id="ig-l" name="link" required></div>' +
      compFields({ level: 'Kabupaten/Kota' }) + resultFields({}, 'Juara 1', false) +
      '<div class="field"><span class="label">Siswa</span>' + studentPicks([], false) + '</div>' +
      '<div class="field"><label for="ig-x">Anggota dari sekolah lain</label><input class="input" id="ig-x" name="ext"></div>' +
      '<div class="field"><span class="label">Foto</span>' + drop('photo', 'Pilih file', 'image/png,image/jpeg') + '</div>', 'entry-ig', 'Terbitkan');
    return false;
  };
  FORM['entry-ig'] = function (f) {
    var who = checkedWho(f), res = f.elements['result'].value, ladder = f.elements['ladder'].checked;
    if (!who.length) { A.toast('Pilih siswa'); return false; }
    if (A.resInfo(res).ladder && !ladder) return false;
    var e = { id: A.uid('e'), title: f.elements['title'].value.trim(), org: f.elements['org'].value.trim(), cat: f.elements['cat'].value, level: f.elements['level'].value, ladder: ladder, who: who, ext: f.elements['ext'].value.trim() || undefined,
      result: res, award: res === 'Penghargaan khusus' ? f.elements['award'].value.trim() : undefined, proofLink: f.elements['link'].value.trim(), d: 0, source: 'osis' };
    var self = who.indexOf(S().me) !== -1;
    e.status = self ? 'pending' : 'verified'; if (!self) e.month = A.monthKey(0);
    S().entries.push(e);
    readFile(f.elements['photo'], function (url) { e.photo = url; A.save(); A.rerender(); });
    if (!self) tell(e, { icon: 'medal', tone: 'gold', text: 'OSIS menambahkan prestasimu "' + label(e) + '" ke Wall of Fame.', href: '#prestasi', entry: e.id });
    A.audit('Menambah prestasi dari Instagram sekolah', label(e));
    A.toast(self ? 'Perlu admin lain' : 'Terbit'); return true;
  };
  ACT.deactivate = function (el) { var s = A.stu(el.dataset.id); s.active = false; A.audit('Menonaktifkan akun', s.name); A.toast(s.name + ' dinonaktifkan'); };
  ACT.activate = function (el) { var s = A.stu(el.dataset.id); s.active = true; A.audit('Mengaktifkan akun', s.name); A.toast(s.name + ' aktif lagi'); };
  /* the NISN stays masked until an admin asks for this one row; every reveal is logged */
  ACT['nisn-reveal'] = function (el) {
    var s = A.stu(el.dataset.id), box = el.parentNode.querySelector('[data-nisn]');
    if (!s || !box) return false;
    box.textContent = s.nisn; el.remove();
    A.audit('Melihat NISN lengkap', s.name);
    return false;
  };
  ACT['set-badges'] = function (el) {
    var s = A.stu(el.dataset.id);
    A.sheet('Jabatan ' + s.name.split(' ')[0], '<div class="badge-edit">' + (s.orgs.length ? s.orgs.map(function (o, i) { return '<div class="edit-row"><span>' + A.org(o) + '</span><button class="icon-btn" type="button" data-act="badge-del" data-id="' + s.id + ':' + i + '" aria-label="Hapus">' + ic('trash-2') + '</button></div>'; }).join('') : '<p class="small muted">Belum ada jabatan.</p>') + '</div>' +
      '<h3 style="margin-top: var(--space-md)">Tambah</h3><div class="grid-2"><div class="field"><label for="bg-o">Organisasi</label><select class="input" id="bg-o" name="org">' + opt(Object.keys(S().orgs).map(function (k) { return [k, S().orgs[k].name]; })) + '</select></div><div class="field"><label for="bg-r">Jabatan</label><select class="input" id="bg-r" name="role">' + opt(S().roles, 'Anggota') + '</select></div></div>', 'badge:' + s.id, 'Tambah jabatan');
    return false;
  };
  FORM.badge = function (f, id) { var s = A.stu(id); s.orgs.push([f.elements['org'].value, f.elements['role'].value]); A.audit('Memberi jabatan', s.name + ': ' + f.elements['role'].value + ' ' + S().orgs[f.elements['org'].value].name); A.toast('Jabatan ditambahkan'); return true; };
  ACT['badge-del'] = function (el) { var p = pair(el.dataset.id), s = A.stu(p[0]); s.orgs.splice(+p[1], 1); A.audit('Menghapus jabatan', s.name); A.closeSheet(); ACT['set-badges']({ dataset: { id: s.id } }); A.rerender(); return false; };
  /* deleting an interest or skill is instant; deleting an organisation asks first, because it takes roles from students */
  ACT['tag-del'] = function (el) {
    var g = el.dataset.group, v = el.dataset.val;
    if (g !== 'org') { S()[g] = S()[g].filter(function (x) { return x !== v; }); A.toast('Dihapus'); return; }
    var o = S().orgs[v] || { name: v };
    var n = S().students.filter(function (s) { return s.orgs.some(function (x) { return x[0] === v; }); }).length;
    A.sheet('Hapus organisasi', '<p><strong>' + esc(o.name) + '</strong></p><p class="small muted">' + n + ' anggota akan kehilangan jabatan ini</p>', 'org-del:' + v, 'Hapus');
    var cancel = document.querySelector('#sheet .sheet-form__foot button[type="button"]'); if (cancel) cancel.focus();
    return false;
  };
  FORM['org-del'] = function (f, id) {
    var o = S().orgs[id] || { name: id };
    delete S().orgs[id];
    A.audit('Menghapus organisasi', o.name);
    A.toast('Dihapus');
    return true;
  };
  FORM.tag = function (f) { var k = f.elements['kind'].value, n = f.elements['name'].value.trim(); if (!n) return; if (k === 'org') S().orgs[n.toLowerCase().replace(/\W+/g, '-')] = { name: n, icon: 'users' }; else S()[k].push(n); A.audit('Menambah ' + (k === 'org' ? 'organisasi' : 'tag'), n); A.rerender(); A.toast('Ditambahkan'); };

  /* ---------- developer ---------- */
  function setAdmin(id, on) {
    var s = A.stu(id); s.admin = on;
    A.audit(on ? 'Memberi hak admin' : 'Mencabut hak admin', s.name);
    A.notify(id, on ? { icon: 'shield-check', tone: 'peach', text: 'Kamu sekarang admin.', href: '#beranda' } : { icon: 'shield-off', tone: 'peach', text: 'Hak admin kamu dicabut.', href: '#beranda' });
    A.toast(on ? s.name + ' sekarang admin' : 'Hak admin ' + s.name + ' dicabut');
  }
  ACT['grant-admin'] = function (el) { setAdmin(el.dataset.id, true); A.closeSheet(); };
  ACT['revoke-admin'] = function (el) { var s = A.stu(el.dataset.id); if (!confirm('Cabut hak admin ' + s.name + '?')) return false; setAdmin(s.id, false); };
  ACT['grant-pick'] = function () {
    A.sheet('Jadikan siswa admin', '<div class="field"><label for="gp-q">Cari siswa</label><input class="input" id="gp-q" type="search" placeholder="Nama atau kelas" data-act="grant-search"></div><div class="pick-list" id="gp-list">' + grantList('') + '</div>', 'noop', false);
    return false;
  };
  function grantList(q) {
    var list = S().students.filter(function (s) { return !s.admin && s.active && (!q || (s.name + ' ' + s.kelas).toLowerCase().indexOf(q) !== -1); });
    return list.length ? list.map(function (s) { return '<div class="edit-row"><span class="user-cell"><span class="avatar av--' + s.av + '">' + s.ini + '</span><span><strong>' + esc(s.name) + '</strong><br><span class="small muted">' + esc(s.kelas) + (s.orgs[0] ? ', ' + esc(s.orgs[0][1] + ' ' + S().orgs[s.orgs[0][0]].name) : '') + '</span></span></span><button class="btn btn--secondary" type="button" data-act="grant-admin" data-id="' + s.id + '">' + ic('shield-check') + 'Jadikan admin</button></div>'; }).join('') : '<p class="small muted">Tidak ada siswa yang cocok.</p>';
  }
  ACT['change-ketua'] = function () {
    var cur = S().students.find(function (s) { return s.ketua; });
    A.sheet('Ganti Ketua OSIS', '<div class="field"><label for="kt">Ketua baru</label><select class="input" id="kt" name="who">' + opt(S().students.filter(function (s) { return s.active; }).map(function (s) { return [s.id, s.name + ', ' + s.kelas]; }), cur && cur.id) + '</select></div>', 'ketua', 'Simpan');
    return false;
  };
  FORM.ketua = function (f) { S().students.forEach(function (s) { s.ketua = false; }); var s = A.stu(f.elements['who'].value); s.ketua = true; s.admin = true; if (!s.orgs.some(function (o) { return o[0] === 'osis' && o[1] === 'Ketua'; })) s.orgs.unshift(['osis', 'Ketua']); A.audit('Mengganti Ketua OSIS', s.name); A.toast(s.name + ' sekarang Ketua OSIS'); return true; };
  ACT['run-crawler'] = function () {
    var n = { id: A.uid('l'), title: 'Lomba Infografis Hari Bumi Pelajar', org: 'Komunitas Bumi Lestari', cat: 'seni', form: 'Online', level: 'Nasional', fee: 0, dl: 28, source: 'Google', jenjangNote: 'SMA, SMK', filter: 'ok' };
    n.status = S().settings.publishMode === 'auto' ? 'published' : 'queue'; S().lomba.push(n);
    A.audit('Menjalankan pencarian lomba', '1 lomba baru'); A.toast(n.status === 'queue' ? '1 lomba baru masuk antrean tinjauan' : '1 lomba baru langsung terbit');
  };
  ACT['publish-mode'] = function (el) { S().settings.publishMode = el.value; A.audit('Mengubah mode terbit', el.value === 'auto' ? 'Otomatis' : 'Tinjau dulu'); A.toast('Mode terbit diubah'); };
  ACT['term-del'] = function (el) { S().settings.terms.splice(+el.dataset.id, 1); };
  FORM.term = function (f) { var v = f.elements['term'].value.trim(); if (!v) return; S().settings.terms.push(v); A.rerender(); };
  ACT.sys = function (el) { S().settings[el.dataset.val] = el.checked; A.audit('Mengubah pengaturan sistem', el.dataset.val + ': ' + (el.checked ? 'aktif' : 'mati')); A.toast('Disimpan'); };
  FORM.noop = function () {};

  /* ================= dispatch ================= */
  document.addEventListener('click', function (e) {
    var menu = document.getElementById('me-menu');
    if (menu && !menu.hidden && !e.target.closest('#me-menu, [data-act="menu"]')) menu.hidden = true;
    var el = e.target.closest('[data-act]');
    if (!el || el.matches('input, select, textarea')) return;
    var fn = ACT[el.dataset.act]; if (!fn) return;
    var d = el.closest('details.more'); if (d) d.open = false;
    var res = fn(el, e);
    if (el.tagName === 'A') {
      var h = el.getAttribute('href');
      if (res === false) { e.preventDefault(); return; }
      if (h === location.hash || h === '#') { e.preventDefault(); A.render(); }
      return;
    }
    e.preventDefault();
    if (res !== false) A.rerender();
  });
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.matches('input[type=file][data-act="file-name"]')) { var slot = el.parentNode.querySelector('[data-fill="fname"]'); if (slot && el.files[0]) slot.textContent = el.files[0].name; return; }
    var fn = el.dataset && ACT[el.dataset.act];
    if (fn && el.matches('input, select')) { if (fn(el, e) !== false) A.rerender(); }
  });
  document.addEventListener('input', function (e) {
    var el = e.target;
    if (el.matches('[data-otp]')) return meter(el);
    if (el.dataset.bind) { me()[el.dataset.bind] = el.value; A.save(); return; }
    var act = el.dataset.act;
    if (act === 'search' || act === 'user-search') {
      if (act === 'search') A.ui.q = el.value; else A.ui.userQ = el.value;
      var id = el.id, pos = el.selectionStart; A.rerender();
      var again = document.getElementById(id); if (again) { again.focus(); again.setSelectionRange(pos, pos); }
    }
    if (act === 'grant-search') document.getElementById('gp-list').innerHTML = grantList(el.value.toLowerCase());
    if (act === 'grant-search') lucide.createIcons();
  });
  document.addEventListener('submit', function (e) {
    var f = e.target.closest('[data-form]'); if (!f) return;
    e.preventDefault();
    var parts = f.dataset.form.split(':'), name = parts.shift(), arg = parts.join(':') || f.dataset.id;
    var fn = FORM[name]; if (!fn) return;
    var close = fn(f, arg);
    if (f.closest('dialog')) { if (close) { A.closeSheet(); A.rerender(); } }
  });
  document.getElementById('sheet').addEventListener('click', function (e) { if (e.target === this) A.closeSheet(); });
  document.getElementById('sheet').addEventListener('close', function () { A.rerender(); }); // a cancelled result pick snaps back

  A.render();
})();
