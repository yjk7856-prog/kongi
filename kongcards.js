/* 콩이 명함첩 (PC·폰 공용) — 스캔(여러 장)·확인 후 저장·중복/이직 감지·검색·상세·연락·연락처 저장·메모/태그·리마인드·대화 준비·내보내기 */
(function () {
  let A = null, cards = [], wired = null, unsub = null;
  const ls = { get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const E = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const B = (t, main) => { const b = E('button', 'pill' + (main ? ' main' : ''), t); b.type = 'button'; return b; };
  const digits = (s) => String(s || '').replace(/[^0-9+]/g, '');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const FIELDS = [['name', '이름'], ['company', '회사'], ['dept', '부서'], ['title', '직함'], ['mobile', '휴대폰'], ['tel', '전화'], ['fax', '팩스'], ['email', '이메일'], ['addr', '주소'], ['web', '홈페이지']];
  function css() { if (document.getElementById('kcardCss')) return; const s = document.createElement('style'); s.id = 'kcardCss';
    s.textContent = '.kcbox{display:grid;gap:8px}.kcbox .acts{display:flex;flex-wrap:wrap;gap:6px}.kcsearch{width:100%;font:inherit;padding:8px 12px;border-radius:999px;border:2px solid var(--line,#eadbd0);box-sizing:border-box}.kclist{display:grid;gap:6px}.kcrow{display:flex;gap:10px;align-items:center;padding:8px;border-radius:12px;border:1px solid var(--line,#eadbd0);background:#fff;cursor:pointer}.kcrow img,.kcrow .ph{width:64px;height:38px;object-fit:cover;border-radius:6px;background:#f3ece6;flex:none;display:grid;place-items:center;font-size:18px}.kcrow div{flex:1;min-width:0}.kcrow b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.kcrow small{color:#8a7a70;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.kcini{font-weight:800;color:#3B6E22;padding:4px 2px 0}.kcrow .pill{flex:none}.kctag{display:inline-block;font-size:11px;padding:1px 7px;border-radius:9px;background:#E3F2D9;color:#3B6E22;margin:2px 3px 0 0}' +
      '#kcard{position:fixed;inset:0;z-index:9998;background:var(--paper,#FFF8F1);display:flex;flex-direction:column;-webkit-app-region:no-drag;app-region:no-drag}#kcard header{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:2px solid var(--line,#eadbd0);background:#fff}#kcard header b{flex:1;font-size:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#kcard .kx{border:0;background:none;font-size:20px;cursor:pointer;padding:4px 8px}#kcard .kb{flex:1;overflow:auto;padding:12px;display:grid;gap:10px;align-content:start}#kcard .kimg{width:100%;max-height:220px;object-fit:contain;border-radius:10px;background:#fff;border:1px solid var(--line,#eadbd0)}#kcard .kf{display:grid;grid-template-columns:72px 1fr;gap:6px 8px;align-items:center}#kcard .kf label{font-size:13px;color:#8a7a70;font-weight:700}#kcard .kf input,#kcard textarea{font:inherit;font-size:15px;padding:7px 9px;border-radius:9px;border:1px solid var(--line,#eadbd0);background:#fff;width:100%;box-sizing:border-box}#kcard .kv{font-size:15px;word-break:break-all}#kcard .kact{display:flex;flex-wrap:wrap;gap:6px}#kcard .kdiff{background:#FFF3CD;border-radius:10px;padding:8px;font-size:14px;white-space:pre-line}#kcard .kai{background:#fff;border:1px dashed #cfe6c0;border-radius:10px;padding:10px;white-space:pre-wrap;font-size:14px}';
    document.head.append(s); }
  // 저장소: 로그인했으면 계정(폰·PC 같이), 아니면 이 기기
  function persist(c) { c.updated = Date.now(); const i = cards.findIndex((x) => x.id === c.id); if (i >= 0) cards[i] = c; else cards.push(c); ls.set('kong.cards', cards);
    if (wired) A.KS.setCard(wired, c).catch(() => {}); if (c.mobile && A.setContact) A.setContact(c.name + (c.company ? `(${c.company})` : ''), c.mobile); refresh(); }
  function remove(id) { cards = cards.filter((x) => x.id !== id); ls.set('kong.cards', cards); if (wired) A.KS.delCard(wired, id).catch(() => {}); refresh(); }
  function wire(uid) { if (uid === wired) return; if (unsub) { unsub(); unsub = null; } wired = uid; if (!uid) { cards = ls.get('kong.cards', []); refresh(); return; }
    const local = ls.get('kong.cards', []);
    unsub = A.KS.watchCards(uid, (list) => { const ids = new Set(list.map((c) => c.id)); const extra = local.filter((c) => !ids.has(c.id)); extra.forEach((c) => A.KS.setCard(uid, c).catch(() => {})); local.length = 0;
      cards = list.concat(extra); ls.set('kong.cards', cards); refresh(); }); }
  // 사진 줄이기
  function thumb(src, max, q) { return new Promise((res, rej) => { const im = new Image(); im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', q)); }; im.onerror = rej; im.src = src; }); }
  const toDataUrl = (blob) => new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
  // AI로 읽기 (여러 장 가능)
  const PROMPT = `이 사진 속 명함을 모두 읽어서 JSON 배열로만 답해. 다른 말은 쓰지 마.
형식: [{"name":"","company":"","dept":"","title":"","mobile":"","tel":"","fax":"","email":"","addr":"","web":"","en_name":""}]
- 휴대폰(010 등)은 mobile, 회사 대표번호·직통은 tel. 번호는 보이는 그대로 하이픈 포함.
- 한글과 영문이 같이 있으면 name은 한글, en_name은 영문.
- 보이지 않는 칸은 빈 문자열. 지어내지 마. 명함이 아니면 [] 로 답해.`;
  function parseJSON(t) { const m = String(t || '').match(/\[[\s\S]*\]/); if (!m) return []; try { const a = JSON.parse(m[0]); return Array.isArray(a) ? a.filter((x) => x && (x.name || x.company || x.mobile || x.email)) : []; } catch (e) { return []; } }
  async function scanImage(blobOrDataUrl) { css(); let du = typeof blobOrDataUrl === 'string' ? blobOrDataUrl : await toDataUrl(blobOrDataUrl);
    const big = await thumb(du, 1600, 0.85), small = await thumb(du, 480, 0.7);
    const kb = A.bubble('ko', '📇 명함을 읽는 중…');
    let r; try { r = await A.vision(big.split(',')[1], PROMPT); } catch (e) { r = { error: 'server' }; }
    if (!r || !r.text) { kb.textContent = r && r.error === 'no_key' ? '명함을 읽으려면 먼저 제미나이 키를 연결해 주세요.' : '명함을 읽지 못했어요. 밝은 곳에서 다시 찍어 주세요.'; return; }
    const found = parseJSON(r.text); if (!found.length) { kb.textContent = '사진에서 명함을 찾지 못했어요. 명함이 화면에 꽉 차게 다시 찍어 주세요.'; return; }
    // 찍으면 바로 저장: 같은 분(휴대폰·이메일·이름+회사)이면 새 정보로 업데이트하고 바뀐 점은 기록
    const saved = found.slice(0, 10).map((f, i) => { const card = Object.assign({ id: 'c' + Date.now().toString(36) + i + Math.random().toString(36).slice(2, 5), at: Date.now(), met: today(), place: '', memo: '', tags: [], img: found.length === 1 ? small : '' }, f);
      Object.keys(card).forEach((k) => { if (typeof card[k] === 'string') card[k] = card[k].trim(); });
      const d = dupOf(card); if (!d) { persist(card); return { c: card, upd: false, ch: [] }; }
      const c = Object.assign({}, d), old = {}, ch = []; FIELDS.forEach(([k, l]) => { if (card[k] && card[k] !== d[k]) { if (d[k]) { old[k] = d[k]; ch.push(`${l} ${d[k]} → ${card[k]}`); } c[k] = card[k]; } });
      if (card.img) c.img = card.img; if (ch.length) c.history = (d.history || []).slice(-9).concat([Object.assign({ at: Date.now() }, old)]); persist(c); return { c, upd: true, ch }; });
    kb.textContent = `📇 명함 ${saved.length}장을 바로 저장했어요.` + saved.map((x) => `\n· ${x.c.name || '(이름 없음)'}${x.c.title ? ' ' + x.c.title : ''}${x.c.company ? ' · ' + x.c.company : ''}${x.upd ? (x.ch.length ? ` (기존 명함 업데이트: ${x.ch.join(', ')})` : ' (이미 있는 명함이에요)') : ''}`).join('');
    saved.forEach((x) => { const b = B(`✏ ${x.c.name || '명함'} 고치기·메모`); b.onclick = () => openEdit(Object.assign({}, cards.find((y) => y.id === x.c.id) || x.c), false); kb.append(document.createElement('br'), b); });
    A.toast && A.toast(`📇 명함 ${saved.length}장 저장 완료`); A.react && A.react(); }
  function dupOf(c) { const m = digits(c.mobile), e = String(c.email || '').toLowerCase(); return cards.find((x) => x.id !== c.id && ((m && digits(x.mobile) === m) || (e && String(x.email || '').toLowerCase() === e) || (c.name && x.name === c.name && x.company && x.company === c.company))); }
  // 편집(확인) 화면
  function overlay(title) { css(); close(); const w = E('div'); w.id = 'kcard'; const h = E('header'); const x = E('button', 'kx', '←'); x.type = 'button'; x.onclick = close; const t = E('b', '', title); h.append(x, t); const body = E('div', 'kb'); w.append(h, body); document.body.append(w); return { w, h, body }; }
  function close() { const e = document.getElementById('kcard'); if (e) e.remove(); }
  function openEdit(card, isNew, srcBtn) { const { h, body } = overlay(isNew ? '명함 확인' : '명함 수정');
    if (card.img) { const im = E('img', 'kimg'); im.src = card.img; body.append(im); }
    const d = dupOf(card); let mergeTo = null;
    if (isNew && d) { const ch = FIELDS.filter(([k]) => card[k] && d[k] && card[k] !== d[k]).map(([k, l]) => `${l}: ${d[k]} → ${card[k]}`);
      const box = E('div', 'kdiff', `👀 이미 명함첩에 있는 분이에요 (${d.name}${d.company ? ' · ' + d.company : ''}).` + (ch.length ? `\n바뀐 점:\n${ch.join('\n')}` : '\n바뀐 내용은 없어요.'));
      const r = E('div', 'kact'); const up = B('🔄 기존 명함 업데이트', true); const sep = B('따로 저장'); r.append(up, sep); box.append(document.createElement('br'), r); body.append(box);
      up.onclick = () => { mergeTo = d; up.disabled = true; sep.disabled = false; up.textContent = '업데이트로 저장해요 ✓'; }; sep.onclick = () => { mergeTo = null; sep.disabled = true; up.disabled = false; up.textContent = '🔄 기존 명함 업데이트'; }; mergeTo = d; up.textContent = '업데이트로 저장해요 ✓'; up.disabled = true; }
    const f = E('div', 'kf'); const ins = {};
    FIELDS.forEach(([k, l]) => { const lab = E('label', '', l); const i = E('input'); i.value = card[k] || ''; if (k === 'email') i.type = 'email'; if (/mobile|tel|fax/.test(k)) i.inputMode = 'tel'; ins[k] = i; f.append(lab, i); });
    const lm = E('label', '', '만난 날'); const im2 = E('input'); im2.type = 'date'; im2.value = card.met || today(); const lp = E('label', '', '만난 곳'); const ip = E('input'); ip.placeholder = '예: 코엑스 전시회'; ip.value = card.place || '';
    const lt = E('label', '', '태그'); const it = E('input'); it.placeholder = '예: 거래처, VIP (쉼표로)'; it.value = (card.tags || []).join(', ');
    f.append(lm, im2, lp, ip, lt, it); body.append(f);
    const memo = E('textarea'); memo.rows = 3; memo.placeholder = '메모 (예: 다음 주 견적 요청, 골프 좋아함)'; memo.value = card.memo || ''; body.append(memo);
    const r = E('div', 'kact'); const save = B('💾 저장', true); const cancel = B('취소'); r.append(save, cancel); body.append(r); cancel.onclick = close;
    save.onclick = () => { const c = Object.assign({}, mergeTo ? Object.assign({}, mergeTo, { img: card.img || mergeTo.img }) : card); FIELDS.forEach(([k]) => { const v = ins[k].value.trim(); if (v || !mergeTo) c[k] = v; });
      if (mergeTo) { const hist = (mergeTo.history || []).slice(-9); const old = {}; let changed = false; FIELDS.forEach(([k]) => { if (mergeTo[k] && c[k] !== mergeTo[k]) { old[k] = mergeTo[k]; changed = true; } }); if (changed) hist.push(Object.assign({ at: Date.now() }, old)); c.history = hist; }
      c.met = im2.value || c.met; c.place = ip.value.trim(); c.tags = it.value.split(/[,，#]/).map((x) => x.trim()).filter(Boolean).slice(0, 8); c.memo = memo.value.trim(); persist(c); close();
      if (srcBtn) { srcBtn.disabled = true; srcBtn.textContent = `저장했어요 ✓ ${c.name}`; } A.toast && A.toast(`📇 ${c.name || '명함'} 저장했어요`); A.react && A.react(); }; }
  // 상세 화면
  function vcf(list) { const esc = (s) => String(s || '').replace(/[,;\\]/g, (m) => '\\' + m).replace(/\n/g, '\\n');
    return list.map((c) => ['BEGIN:VCARD', 'VERSION:3.0', `FN:${esc(c.name)}`, `N:${esc(c.name)};;;;`, c.company ? `ORG:${esc(c.company)}${c.dept ? ';' + esc(c.dept) : ''}` : '', c.title ? `TITLE:${esc(c.title)}` : '', c.mobile ? `TEL;TYPE=CELL:${c.mobile}` : '', c.tel ? `TEL;TYPE=WORK:${c.tel}` : '', c.fax ? `TEL;TYPE=FAX:${c.fax}` : '', c.email ? `EMAIL;TYPE=WORK:${c.email}` : '', c.addr ? `ADR;TYPE=WORK:;;${esc(c.addr)};;;;` : '', c.web ? `URL:${c.web}` : '', c.memo ? `NOTE:${esc(c.memo)}` : '', 'END:VCARD'].filter(Boolean).join('\r\n')).join('\r\n'); }
  function openCard(id) { const c = cards.find((x) => x.id === id); if (!c) return; const { h, body } = overlay(`${c.name || '명함'}${c.title ? ' ' + c.title : ''}`);
    if (c.img) { const im = E('img', 'kimg'); im.src = c.img; body.append(im); }
    const top = E('div', '', ''); top.innerHTML = ''; top.append(E('b', '', c.company || ''), document.createTextNode(c.dept ? ' · ' + c.dept : '')); (c.tags || []).forEach((t) => top.append(E('span', 'kctag', '#' + t))); body.append(top);
    const act = E('div', 'kact'); const go = (t, fn) => { const b = B(t); b.onclick = fn; act.append(b); };
    if (c.mobile || c.tel) go('📞 전화', () => A.call(c.name, c.mobile || c.tel)); if (c.mobile) go('💬 문자', () => A.open('sms:' + digits(c.mobile)));
    if (c.email) go('✉ 메일', () => A.open('mailto:' + c.email)); if (c.addr) go('🗺 지도', () => A.open('https://map.naver.com/p/search/' + encodeURIComponent(c.addr)));
    if (c.web) go('🌐 홈페이지', () => A.open(/^https?:/.test(c.web) ? c.web : 'https://' + c.web));
    go('📇 연락처에 저장', () => A.saveFile(`${c.name || 'card'}.vcf`, vcf([c]), 'text/vcard'));
    body.append(act);
    const f = E('div', 'kf'); FIELDS.slice(4).forEach(([k, l]) => { if (c[k]) { f.append(E('label', '', l), E('div', 'kv', c[k])); } });
    if (c.met) f.append(E('label', '', '만난 날'), E('div', 'kv', c.met + (c.place ? ' · ' + c.place : ''))); body.append(f);
    if (c.memo) body.append(E('div', 'kai', '📝 ' + c.memo));
    if ((c.history || []).length) body.append(E('div', 'kdiff', '🔄 바뀐 기록\n' + c.history.map((x) => `${new Date(x.at).toLocaleDateString('ko-KR')}: ` + Object.entries(x).filter(([k]) => k !== 'at').map(([k, v]) => `${(FIELDS.find((f) => f[0] === k) || [k, k])[1]} ${v}`).join(', ')).join('\n')));
    const act2 = E('div', 'kact'); const rem = B('⏰ 연락 리마인드'); const prep = B('🤝 미팅 준비 (AI)'); const ed = B('✏ 수정'); const del = B('🗑 삭제'); act2.append(rem, prep, ed, del); body.append(act2);
    rem.onclick = () => { if (act2.querySelector('.remrow')) return; const rr = E('div', 'kact remrow'); [['내일', 1], ['3일 뒤', 3], ['1주 뒤', 7], ['한 달 뒤', 30]].forEach(([l, n]) => { const b = B(l); b.onclick = () => { const d = new Date(Date.now() + n * 864e5); const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; A.addEvent({ date: ds, time: '10:00', title: `📞 ${c.name}${c.company ? '(' + c.company + ')' : ''} 연락하기` }); rr.replaceChildren(E('span', 'kv', `✓ ${l} 오전 10시에 알려 드릴게요`)); }; rr.append(b); }); act2.after(rr); };
    prep.onclick = async () => { prep.disabled = true; const box = E('div', 'kai', '🤝 준비 자료를 만드는 중…'); act2.after(box);
      const q = `다음 사람과 미팅하기 전에 볼 짧은 준비 자료를 한국어로 써 줘. 회사(${c.company || '모름'})가 어떤 곳인지 아는 만큼만 2~3줄, 대화 시작 주제 3개, 확인하면 좋을 질문 2개. 모르는 건 지어내지 말고 '확인 필요'라고 써.\n이름: ${c.name}, 직함: ${c.title || ''}, 부서: ${c.dept || ''}, 메모: ${c.memo || ''}, 만난 곳: ${c.place || ''}`;
      try { const t = await A.ask(q); box.textContent = '🤝 ' + (t || '자료를 만들지 못했어요.'); } catch (e) { box.textContent = '자료를 만들지 못했어요. 제미나이 키를 확인해 주세요.'; } prep.disabled = false; };
    ed.onclick = () => openEdit(Object.assign({}, c), false); del.onclick = () => { if (confirm(`${c.name} 명함을 지울까요?`)) { remove(c.id); close(); } }; }
  // 명함첩 상자
  let boxEl = null, q = '', sort = 'recent', mode = 'cards';
  function refresh() { if (boxEl && boxEl.isConnected) render(); if (A && A.onCount) A.onCount(cards.length); }
  function match(c, k) { if (!k) return true; const s = [c.name, c.en_name, c.company, c.dept, c.title, c.mobile, c.tel, c.email, c.memo, c.place, (c.tags || []).join(' ')].join(' ').toLowerCase(); return k.toLowerCase().split(/\s+/).every((w) => s.includes(w) || digits(s).includes(digits(w)) && digits(w).length >= 3); }
  function allContacts() { const out = [], seen = new Set(); cards.forEach((c) => { const n = c.mobile || c.tel; if (!n && !c.email) return; out.push({ name: c.name || '(이름 없음)', sub: [c.company, c.title].filter(Boolean).join(' · '), num: n || '', email: c.email || '', card: c.id }); if (n) seen.add(digits(n)); });
    const ct = (A.getContacts && A.getContacts()) || {}; Object.entries(ct).forEach(([k, v]) => { if (!v || seen.has(digits(v))) return; seen.add(digits(v)); const m = String(k).match(/^(.*?)\((.*)\)$/); out.push({ name: m ? m[1] : k, sub: m ? m[2] : '', num: v, key: k }); });
    return out.sort((a, b) => String(a.name).localeCompare(String(b.name), 'ko')); }
  function renderContacts(w) { const all = allContacts(); const s = E('input', 'kcsearch'); s.placeholder = `🔍 이름·회사·번호로 찾기 (연락처 ${all.length}명)`; s.value = q;
    const r = E('div', 'acts'); const ex = B('⬇ 연락처 파일로 받기 (폰에 한 번에 넣기)'); r.append(ex);
    ex.onclick = () => { if (!all.length) return; A.saveFile(`연락처_${today()}.vcf`, vcf(all.map((x) => x.card ? cards.find((c) => c.id === x.card) : { name: x.name, company: x.sub, mobile: x.num })), 'text/vcard'); };
    const list = E('div', 'kclist'); const draw = () => { list.replaceChildren(); const arr = all.filter((x) => !q || match({ name: x.name, company: x.sub, mobile: x.num, email: x.email }, q));
      if (!arr.length) list.append(E('p', 'meta', all.length ? '찾는 연락처가 없어요.' : '아직 연락처가 없어요. 명함을 스캔하거나 "홍길동 010-1234-5678 저장해줘"라고 말해 보세요.'));
      let ini = ''; arr.slice(0, 300).forEach((x) => { const ch = initial(x.name); if (ch !== ini) { ini = ch; list.append(E('small', 'kcini', ch)); }
        const row = E('div', 'kcrow'); row.append(E('span', 'ph', x.card ? '📇' : '👤')); const d = E('div'); d.append(E('b', '', x.name), E('small', '', [x.sub, x.num || x.email].filter(Boolean).join(' · '))); row.append(d);
        if (x.num) { const c = B('📞'); c.title = '전화'; c.onclick = (e) => { e.stopPropagation(); A.call(x.name, x.num); }; row.append(c); }
        row.onclick = () => { if (x.card) openCard(x.card); else openEdit({ id: 'c' + Date.now().toString(36), at: Date.now(), met: '', tags: [], name: x.name, company: x.sub, mobile: x.num }, true); };
        list.append(row); }); };
    s.oninput = () => { q = s.value.trim(); draw(); }; draw(); w.append(s, r, list); }
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  function initial(n) { const c = String(n || ' ').charCodeAt(0); if (c >= 0xac00 && c <= 0xd7a3) { const k = CHO[Math.floor((c - 0xac00) / 588)]; return { 'ㄲ': 'ㄱ', 'ㄸ': 'ㄷ', 'ㅃ': 'ㅂ', 'ㅆ': 'ㅅ', 'ㅉ': 'ㅈ' }[k] || k; } const ch = String(n || '#')[0].toUpperCase(); return /[A-Z]/.test(ch) ? ch : '#'; }
  function render() { css(); boxEl.replaceChildren(); const w = E('div', 'kcbox');
    const tabs = E('div', 'acts'); [['cards', `📇 명함 ${cards.length}`], ['contacts', `📒 전체 연락처 ${allContacts().length}`]].forEach(([k, l]) => { const b = B(l, mode === k); b.onclick = () => { mode = k; q = ''; render(); }; tabs.append(b); }); w.append(tabs);
    if (mode === 'contacts') { renderContacts(w); boxEl.append(w); return; }
    const r = E('div', 'acts'); const sc = B('📷 명함 스캔', true); const pa = B('📋 사진 붙여넣기'); const ad = B('✍ 직접 입력'); const ex = B('⬇ 내보내기'); r.append(sc, pa, ad, ex);
    sc.onclick = () => A.pickImage((f) => scanImage(f)); pa.onclick = async () => { try { const it = await navigator.clipboard.read(); for (const ci of it) { const t = ci.types.find((x) => /^image\//.test(x)); if (t) { scanImage(await ci.getType(t)); return; } } A.toast && A.toast('클립보드에 사진이 없어요'); } catch (e) { A.toast && A.toast('붙여넣기 권한이 필요해요. Ctrl+V(길게 눌러 붙여넣기)도 돼요.'); } };
    ad.onclick = () => openEdit({ id: 'c' + Date.now().toString(36), at: Date.now(), met: today(), tags: [] }, true);
    ex.onclick = () => { if (!cards.length) return; const rr = E('div', 'acts'); const x1 = B('엑셀(CSV)'); const x2 = B('연락처(vCard) 한 번에'); rr.append(x1, x2); ex.after(rr); ex.disabled = true;
      x1.onclick = () => { const head = ['이름', '회사', '부서', '직함', '휴대폰', '전화', '이메일', '주소', '홈페이지', '만난 날', '만난 곳', '태그', '메모']; const rows = cards.map((c) => [c.name, c.company, c.dept, c.title, c.mobile, c.tel, c.email, c.addr, c.web, c.met, c.place, (c.tags || []).join(' '), c.memo]);
        A.saveFile(`명함첩_${today()}.csv`, '﻿' + [head].concat(rows).map((rw) => rw.map((v) => '"' + String(v || '').replace(/"/g, '""') + '"').join(',')).join('\r\n'), 'text/csv'); };
      x2.onclick = () => A.saveFile(`명함첩_${today()}.vcf`, vcf(cards), 'text/vcard'); };
    const s = E('input', 'kcsearch'); s.placeholder = `🔍 이름·회사·태그·메모로 찾기 (명함 ${cards.length}장)`; s.value = q;
    const so = E('div', 'acts'); [['recent', '최근 등록'], ['name', '이름순'], ['company', '회사별']].forEach(([k, l]) => { const b = B(l + (sort === k ? ' ✓' : '')); b.onclick = () => { sort = k; render(); }; so.append(b); });
    const list = E('div', 'kclist'); const draw = () => { list.replaceChildren(); let arr = cards.filter((c) => match(c, q));
      arr.sort(sort === 'name' ? (a, b) => String(a.name).localeCompare(String(b.name), 'ko') : sort === 'company' ? (a, b) => String(a.company).localeCompare(String(b.company), 'ko') || String(a.name).localeCompare(String(b.name), 'ko') : (a, b) => (b.at || 0) - (a.at || 0));
      if (!arr.length) list.append(E('p', 'meta', cards.length ? '찾는 명함이 없어요.' : '아직 명함이 없어요. 📷 명함 스캔으로 시작해 보세요. 한 장에 여러 명함을 같이 찍어도 돼요.'));
      arr.slice(0, 200).forEach((c) => { const row = E('div', 'kcrow'); if (c.img) { const im = E('img'); im.src = c.img; row.append(im); } else row.append(E('span', 'ph', '📇')); const d = E('div'); d.append(E('b', '', `${c.name || '(이름 없음)'} ${c.title || ''}`), E('small', '', [c.company, c.dept].filter(Boolean).join(' · ') || c.email || ''));
        if ((c.tags || []).length) { const tg = E('small'); (c.tags || []).slice(0, 3).forEach((t) => tg.append(E('span', 'kctag', '#' + t))); d.append(tg); } row.append(d); row.onclick = () => openCard(c.id); list.append(row); }); };
    s.oninput = () => { q = s.value.trim(); draw(); }; draw(); w.append(r, s, so, list); boxEl.append(w); }
  // 말로: "명함 스캔", "콩상사 명함 찾아줘", "명함첩"
  function quick(text) { const t = text.replace(/\s+/g, ' ').trim();
    if (/연락처/.test(t) && /(보여|목록|전체|모두|다\s*봐|열어|리스트)/.test(t) && !/명함/.test(t) && t.length <= 25) { A.user(text); mode = 'contacts'; q = ''; A.openBox && A.openBox(); A.bubble('ko', `📒 연락처 ${allContacts().length}명을 열었어요. 명함과 저장한 번호를 한 번에 보여 드려요.`); return true; }
    if (!/명함/.test(t) || t.length > 40) return false;
    if (/(스캔|찍|읽어|등록|추가)/.test(t) && !/찾/.test(t)) { A.user(text); A.bubble('ko', '명함 사진을 골라 주세요. 한 장에 여러 명함을 같이 찍어도 돼요.'); A.pickImage((f) => scanImage(f)); return true; }
    if (/(내보내|엑셀|백업)/.test(t)) { A.user(text); A.saveFile(`명함첩_${today()}.csv`, '﻿이름,회사,부서,직함,휴대폰,전화,이메일,주소\r\n' + cards.map((c) => [c.name, c.company, c.dept, c.title, c.mobile, c.tel, c.email, c.addr].map((v) => '"' + String(v || '').replace(/"/g, '""') + '"').join(',')).join('\r\n'), 'text/csv'); A.bubble('ko', `📇 명함 ${cards.length}장을 엑셀 파일로 저장했어요.`); return true; }
    const k = t.replace(/명함(첩)?|찾아\s*줘|찾아|보여\s*줘|보여|알려\s*줘|검색|의|좀|은|는|이|가/g, ' ').replace(/\s+/g, ' ').trim();
    A.user(text); if (!k) { A.openBox && A.openBox(); A.bubble('ko', `📇 명함첩에 ${cards.length}장 있어요.`); return true; }
    const hit = cards.filter((c) => match(c, k)).slice(0, 5); const kb = A.bubble('ko', hit.length ? `📇 '${k}' 명함 ${hit.length}장을 찾았어요.` : `'${k}' 명함을 찾지 못했어요.`);
    hit.forEach((c) => { const b = B(`${c.name} ${c.title || ''} · ${c.company || ''}`); b.onclick = () => openCard(c.id); kb.append(document.createElement('br'), b); }); return true; }
  function ctx() { if (!cards.length) return ''; return `\n명함첩(사용자가 받은 명함, 전화는 [[전화|이름|번호]]로 걸 수 있음): ` + cards.slice(-30).map((c) => `${c.name}(${[c.company, c.title].filter(Boolean).join(' ')}${c.mobile ? ', ' + c.mobile : ''})`).join('; '); }
  window.KongCards = { init(a) { A = a; cards = ls.get('kong.cards', []); setInterval(() => { try { wire(A.getUid()); } catch (e) {} }, 3000); }, box(el, m) { boxEl = el; if (m) mode = m; render(); }, scanImage, quick, ctx, cards: () => cards, open: openCard };
})();
