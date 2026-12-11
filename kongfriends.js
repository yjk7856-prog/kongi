/* 콩이 친구 기능 (PC·폰 공용): 초대 링크, 친구 추가, 메시지·일정 초대 주고받기 */
(function () {
  const INVITE_BASE = 'https://yjk7856-prog.github.io/kongi/';
  const PC_DOWNLOAD = 'https://drive.google.com/drive/folders/19N7jkDTgX26nwdg7Ddd53nQA4dX4H77x';
  let A = null, unsub = null, wiredUid = null;
  const ls = { get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const E = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const btn = (t, main) => { const b = E('button', 'pill' + (main ? ' main' : ''), t); b.type = 'button'; return b; };
  const friends = () => ls.get('kong.friends', []);
  const norm = (s) => String(s || '').replace(/\s|님|씨|과장|대리|부장|차장|팀장|사원|주임|실장|대표|이사/g, '').toLowerCase();
  function myName() { const me = A.KS.me && A.KS.me(); return ls.get('kong.myname', '') || (me && me.name) || (me && me.email ? me.email.split('@')[0] : '나'); }
  function saveFriends(list, remote) { ls.set('kong.friends', list); if (!remote && wiredUid) A.KS.setMeta(wiredUid, 'friends', { list, at: Date.now() }).catch(() => {}); if (A.onChange) A.onChange(); }
  function findFriend(q) { const k = norm(q); if (!k) return null; const fs = friends(); return fs.find((f) => norm(f.name) === k) || fs.find((f) => k.includes(norm(f.name)) && norm(f.name).length >= 2) || fs.find((f) => norm(f.name).includes(k) && k.length >= 2) || fs.find((f) => f.email && f.email.toLowerCase().startsWith(k)) || null; }
  function addFriend(p) { if (!p || !p.uid || p.uid === wiredUid) return false; const fs = friends().filter((f) => f.uid !== p.uid); fs.push({ uid: p.uid, name: p.name || (p.email || '').split('@')[0], email: p.email || '' }); saveFriends(fs); return true; }
  function inviteText() { const u = INVITE_BASE + '?c=' + encodeURIComponent(A.code || '') + (wiredUid ? '&f=' + wiredUid : '');
    return { url: u, text: `${myName()}님이 콩이 비서에 초대했어요 🌱\n일정 알림·대화·파일 보내기를 같이 써요.\n\n📱 폰: ${u}\n💻 PC 설치: ${PC_DOWNLOAD}\n\n링크를 사파리나 크롬에서 열고 'Google로 시작하기'만 누르면 돼요.` }; }
  async function shareInvite() { const t = inviteText();
    if (navigator.share && /iPhone|iPad|Android/i.test(navigator.userAgent)) { try { await navigator.share({ title: '콩이 비서 초대', text: t.text }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; } }
    try { if (window.kongNative && window.kongNative.copy) { await window.kongNative.copy(t.text); return 'copied'; } } catch (e) {}
    try { await navigator.clipboard.writeText(t.text); return 'copied'; } catch (e) {}
    try { const ta = document.createElement('textarea'); ta.value = t.text; ta.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.append(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); if (ok) return 'copied'; } catch (e) {}
    return 'fail'; }
  // 받은 편지함
  function handleInbox(list) { const seen = new Set(ls.get('kong.inboxSeen', [])); const now = Date.now();
    list.sort((a, b) => (a.at || 0) - (b.at || 0)).forEach((m) => { if (now - (m.at || 0) > 3 * 864e5) { A.KS.delInbox(wiredUid, m.id).catch(() => {}); return; } if (seen.has(m.id)) return; seen.add(m.id);
      const f = friends().find((x) => x.uid === m.from); const who = (f && f.name) || m.name || '동료';
      if (m.type === 'friend') { if (!f) addFriend({ uid: m.from, name: m.name, email: m.email }); const kb = A.bubble('ko', `🎉 ${who}님이 콩이에 들어왔어요! 친구로 추가했어요.`); A.notify && A.notify(`🎉 ${who}님이 친구가 됐어요`); return; }
      if (m.type === 'event') { const kb = A.bubble('ko', `📅 ${who}님이 일정 초대를 보냈어요\n${String(m.date || '').slice(5).replace('-', '/')} ${m.time || ''} ${m.title || ''}`); const b = btn('＋ 내 일정에 추가', true);
        b.onclick = () => { A.addEvent({ date: m.date, time: m.time, title: m.title + ` (${who})` }); b.disabled = true; b.textContent = '추가했어요 ✓'; send(m.from, { type: 'msg', text: `✅ '${m.title}' 일정 초대를 수락했어요` }).catch(() => {}); };
        kb.append(document.createElement('br'), b); A.notify && A.notify(`📅 ${who}: ${m.title} 초대`); return; }
      const kb = A.bubble('ko', `💌 ${who}: ${m.text || ''}`); const r = btn('답장'); r.onclick = () => A.setAsk(`${who}에게 `); kb.append(document.createElement('br'), r); A.notify && A.notify(`💌 ${who}: ${String(m.text || '').slice(0, 60)}`); });
    ls.set('kong.inboxSeen', [...seen].slice(-300)); }
  function send(toUid, msg) { return A.KS.sendInbox(toUid, Object.assign({ name: myName() }, msg)); }
  async function sendMsg(f, text) { return sendDM(f, text); }
  async function sendDM(f, text) { const r = await A.KS.openDM(wiredUid, f.uid, { [wiredUid]: myName(), [f.uid]: f.name }); const v = String(text).slice(0, 1000); await A.KS.sendRoom(r.id, wiredUid, { type: 'msg', text: v, name: myName() }, `${myName()}: ${v}`); markRead(r.id); }
  async function sendEvent(f, ev) { await send(f.uid, { type: 'event', date: ev.date, time: ev.time || '', title: String(ev.title).slice(0, 80) }); }
  // ── 대화방 (1:1·그룹) ──
  let rooms = [], unRooms = null, openRoomId = null, unMsgs = null, firstRooms = true;
  const readMap = () => ls.get('kong.read', {}); const markRead = (id, at) => { const m = readMap(); m[id] = Math.max(m[id] || 0, at || Date.now()); ls.set('kong.read', m); };
  const unread = (r) => (r.lastAt || 0) > (readMap()[r.id] || 0);
  function nameOf(uid, r) { if (uid === wiredUid) return myName(); const f = friends().find((x) => x.uid === uid); return (f && f.name) || (r && r.names && r.names[uid]) || '동료'; }
  function roomTitle(r) { if (r.dm) { const o = r.members.find((m) => m !== wiredUid); return nameOf(o, r); } return r.name || r.members.filter((m) => m !== wiredUid).map((m) => nameOf(m, r)).slice(0, 4).join(', ') || '대화방'; }
  function onRooms(list) { rooms = list.sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0)); const nm = ls.get('kong.notified', {}); const now = Date.now();
    rooms.forEach((r) => { if (!r.lastAt || !unread(r) || r.id === openRoomId) return; if ((nm[r.id] || 0) >= r.lastAt) return; nm[r.id] = r.lastAt; if (firstRooms && now - r.lastAt > 10 * 60000) return;
      const t = roomTitle(r); const kb = A.bubble('ko', `💬 ${r.dm ? '' : '[' + t + '] '}${r.last || '새 메시지'}`); const b = btn('대화 열기', true); b.onclick = () => openRoom(r.id); kb.append(document.createElement('br'), b); A.notify && A.notify(`💬 ${r.dm ? '' : t + ' · '}${r.last || '새 메시지'}`); });
    ls.set('kong.notified', nm); firstRooms = false; if (A.onChange) A.onChange(); if (A.onUnread) A.onUnread(rooms.filter(unread).length); }
  function injectCss() { if (document.getElementById('kchatCss')) return; const st = document.createElement('style'); st.id = 'kchatCss';
    st.textContent = '#kchat{position:fixed;inset:0;z-index:9999;background:var(--paper,#FFF8F1);display:flex;flex-direction:column;font-family:inherit;-webkit-app-region:no-drag;app-region:no-drag}#kchat header{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:2px solid var(--line,#eadbd0);background:#fff}#kchat header b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:16px}#kchat header small{color:#8a7a70}#kchat .kl{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:6px}#kchat .km{max-width:78%;padding:8px 11px;border-radius:14px;background:#fff;border:1px solid var(--line,#eadbd0);white-space:pre-wrap;word-break:break-word;align-self:flex-start;font-size:15px}#kchat .km.me{align-self:flex-end;background:#E3F2D9;border-color:#cfe6c0}#kchat .kn{font-size:12px;color:#8a7a70;margin:4px 2px 0}#kchat .kt{font-size:11px;color:#a89a90;margin-left:6px}#kchat footer{display:flex;gap:6px;padding:8px;border-top:2px solid var(--line,#eadbd0);background:#fff}#kchat footer input{flex:1;min-width:0;font:inherit;font-size:16px;padding:9px 12px;border-radius:999px;border:2px solid var(--line,#eadbd0)}#kchat .kx{border:0;background:none;font-size:20px;cursor:pointer;padding:4px 8px}#kchat .kev{display:grid;gap:6px;padding:8px;border-top:1px dashed var(--line,#eadbd0);background:#fff}#kchat .kev input{font:inherit;padding:6px;border-radius:8px;border:1px solid var(--line,#eadbd0)}.rlist{display:grid;gap:4px}.rrow{display:flex;align-items:center;gap:6px;cursor:pointer;padding:6px 8px;border-radius:10px;border:1px solid var(--line,#eadbd0);background:#fff}.rrow span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rrow small{color:#8a7a70}.rbadge{background:#E5483A;color:#fff;border-radius:999px;font-size:11px;padding:1px 7px;font-weight:700}';
    document.head.append(st); }
  async function openDM(f) { if (!wiredUid) return; const r = await A.KS.openDM(wiredUid, f.uid, { [wiredUid]: myName(), [f.uid]: f.name }); openRoom(r.id, r); }
  function closeRoom() { if (unMsgs) { unMsgs(); unMsgs = null; } openRoomId = null; const el = document.getElementById('kchat'); if (el) el.remove(); }
  function openRoom(id, hint) { if (!wiredUid) return; injectCss(); closeRoom(); const r = rooms.find((x) => x.id === id) || hint; if (!r) return; openRoomId = id;
    const w = E('div'); w.id = 'kchat'; const hd = E('header'); const back = E('button', 'kx', '←'); back.type = 'button'; back.title = '닫기'; const t = E('b', '', roomTitle(r)); const cnt = E('small', '', r.dm ? '' : `${r.members.length}명`);
    const more = E('button', 'kx', '⋯'); more.type = 'button'; more.title = '나가기'; hd.append(back, t, cnt, more);
    const list = E('div', 'kl'); const ft = E('footer'); const inp = E('input'); inp.placeholder = '메시지 입력'; inp.maxLength = 1000; const ev = E('button', 'kx', '📅'); ev.type = 'button'; ev.title = '일정 초대'; const go = btn('보내기', true); ft.append(ev, inp, go);
    w.append(hd, list, ft); document.body.append(w); setTimeout(() => inp.focus(), 50);
    back.onclick = closeRoom; more.onclick = async () => { if (!confirm(r.dm ? '이 대화를 닫을까요?' : `'${roomTitle(r)}' 방에서 나갈까요?`)) return; if (!r.dm) await A.KS.leaveRoom(id, wiredUid, r.members).catch(() => {}); closeRoom(); };
    const send = async () => { const v = inp.value.trim(); if (!v) return; inp.value = ''; try { await A.KS.sendRoom(id, wiredUid, { type: 'msg', text: v, name: myName() }, `${myName()}: ${v}`); markRead(id); } catch (e) { inp.value = v; alert('보내지 못했어요. 인터넷을 확인해 주세요.'); } };
    go.onclick = send; inp.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); send(); } };
    ev.onclick = () => { if (w.querySelector('.kev')) return; const f = E('div', 'kev'); const ti = E('input'); ti.placeholder = '제목 (예: 주간회의)'; const d = E('input'); d.type = 'date'; d.value = new Date(Date.now() + 864e5).toISOString().slice(0, 10); const tm = E('input'); tm.type = 'time'; tm.value = '15:00';
      const ok = btn('📅 모두에게 일정 초대 보내기', true); ok.onclick = async () => { if (!ti.value.trim()) { ti.focus(); return; } await A.KS.sendRoom(id, wiredUid, { type: 'event', title: ti.value.trim().slice(0, 80), date: d.value, time: tm.value, name: myName() }, `${myName()}: 📅 ${ti.value.trim()} 초대`).catch(() => {}); A.addEvent({ date: d.value, time: tm.value, title: ti.value.trim() }); markRead(id); f.remove(); }; f.append(ti, d, tm, ok); ft.before(f); };
    unMsgs = A.KS.watchMsgs(id, (msgs) => { if (openRoomId !== id) return; list.replaceChildren(); let prev = '';
      msgs.forEach((m) => { const me = m.from === wiredUid; if (!me && !r.dm && prev !== m.from) list.append(E('div', 'kn', m.name || nameOf(m.from, r))); prev = m.from;
        const b = E('div', 'km' + (me ? ' me' : '')); const tt = new Date(m.at || 0); const hm = `${String(tt.getHours()).padStart(2, '0')}:${String(tt.getMinutes()).padStart(2, '0')}`;
        if (m.type === 'event') { b.textContent = `📅 일정 초대\n${String(m.date || '').slice(5).replace('-', '/')} ${m.time || ''} ${m.title || ''}`; if (!me) { const a = btn('＋ 내 일정에 추가', true); a.onclick = () => { A.addEvent({ date: m.date, time: m.time, title: m.title + ` (${m.name || ''})` }); a.disabled = true; a.textContent = '추가했어요 ✓'; }; b.append(document.createElement('br'), a); } }
        else b.textContent = m.text || ''; b.append(E('span', 'kt', hm)); list.append(b); });
      list.scrollTop = list.scrollHeight; if (msgs.length) markRead(id, msgs[msgs.length - 1].at); if (A.onChange) A.onChange(); }); }
  async function makeGroup(name, fs) { if (!wiredUid || !fs.length) return null; const names = { [wiredUid]: myName() }; fs.forEach((f) => { names[f.uid] = f.name; });
    const r = await A.KS.createRoom(wiredUid, name || fs.map((f) => f.name).join(', '), fs.map((f) => f.uid), names); await A.KS.sendRoom(r.id, wiredUid, { type: 'msg', text: `${myName()}님이 '${r.name}' 방을 만들었어요 🎉`, name: myName() }, `${myName()}: 방을 만들었어요`).catch(() => {}); return r; }
  // 로그인되면 시작
  async function wire(uid) { if (uid === wiredUid) return; if (unsub) { unsub(); unsub = null; } wiredUid = uid; if (!uid) return;
    const me = A.KS.me(); A.KS.setProfile(uid, { name: myName(), email: (me && me.email) || '' }).catch(() => {});
    A.KS.watchMeta(uid, 'friends', (d) => { if (d && Array.isArray(d.list)) { const m = new Map(d.list.map((f) => [f.uid, f])); friends().forEach((f) => { if (!m.has(f.uid)) m.set(f.uid, f); }); const merged = [...m.values()]; ls.set('kong.friends', merged); if (merged.length !== d.list.length) saveFriends(merged); else if (A.onChange) A.onChange(); } else if (friends().length) saveFriends(friends()); });
    unsub = A.KS.watchInbox(uid, handleInbox); if (unRooms) unRooms(); firstRooms = true; unRooms = A.KS.watchRooms(uid, onRooms);
    const inv = ls.get('kong.inviter', ''); if (inv && inv !== uid) { ls.set('kong.inviter', ''); try { const ps = await A.KS.listProfiles(); const p = ps.find((x) => x.uid === inv); addFriend(p || { uid: inv, name: '초대한 동료' }); send(inv, { type: 'friend', email: (me && me.email) || '' }).catch(() => {}); A.bubble('ko', `🎉 ${(p && p.name) || '초대해 준 동료'}님과 친구가 됐어요!`); } catch (e) {} } }
  // 친구 상자 (설정 안)
  function box(container) { container.replaceChildren(); const wrap = E('div', 'fbox');
    const nm = E('p', '', `내 이름: ${myName()} `); const ch = btn('바꾸기'); ch.onclick = () => { const v = prompt('친구들에게 보일 내 이름', myName()); if (v && v.trim()) { ls.set('kong.myname', v.trim().slice(0, 20)); if (wiredUid) A.KS.setProfile(wiredUid, { name: v.trim(), email: (A.KS.me() || {}).email || '' }).catch(() => {}); box(container); } }; nm.append(ch);
    const row = E('div', 'acts'); const inv = btn('👋 친구 초대 링크 보내기', true); const add = btn('＋ 친구 추가'); row.append(inv, add);
    const msg = E('p', 'meta', wiredUid ? '' : '콩이 계정에 로그인하면 친구를 추가할 수 있어요.');
    inv.onclick = async () => { const r = await shareInvite(); msg.textContent = r === 'copied' ? '초대 문구를 복사했어요. 카톡이나 문자에 붙여 넣어 보내세요. 상대가 가입하면 자동으로 친구가 돼요.' : r === 'shared' ? '보냈어요! 상대가 가입하면 자동으로 친구가 돼요.' : r === 'cancel' ? '' : '복사하지 못했어요.'; };
    add.onclick = async () => { if (!wiredUid) return; add.disabled = true; msg.textContent = '콩이를 쓰는 회사 사람을 찾는 중…'; let ps = []; try { ps = await A.KS.listProfiles(); } catch (e) { msg.textContent = '목록을 못 가져왔어요.'; add.disabled = false; return; }
      const have = new Set(friends().map((f) => f.uid)); ps = ps.filter((p) => p.uid !== wiredUid && !have.has(p.uid)); add.disabled = false;
      if (!ps.length) { msg.textContent = '추가할 사람이 없어요. 아직 안 쓰는 사람은 초대 링크를 보내 주세요.'; return; } msg.textContent = '추가할 사람을 누르세요.'; const pl = E('div', 'acts');
      ps.slice(0, 40).forEach((p) => { const b = btn(`＋ ${p.name || p.email}`); b.title = p.email || ''; b.onclick = () => { addFriend(p); b.disabled = true; b.textContent = `${p.name} ✓`; send(p.uid, { type: 'friend', email: (A.KS.me() || {}).email || '' }).catch(() => {}); list(); }; pl.append(b); }); msg.after(pl); };
    const ul = E('div', 'flist'); const rh = E('p', '', '💬 대화방'); rh.style.fontWeight = '700'; const rl = E('div', 'rlist'); const gb = btn('＋ 그룹 대화방 만들기');
    gb.onclick = () => { const fs = friends(); if (fs.length < 1) { msg.textContent = '먼저 친구를 추가해 주세요.'; return; } if (wrap.querySelector('.gpick')) return; const g = E('div', 'gpick'); g.style.cssText = 'display:grid;gap:6px;padding:8px;border:1px dashed #ccc;border-radius:10px';
      const nmI = E('input'); nmI.placeholder = '방 이름 (예: 영업팀)'; const chk = fs.map((f) => { const l = E('label'); const c = E('input'); c.type = 'checkbox'; c.value = f.uid; l.append(c, document.createTextNode(' ' + f.name)); g.append(l); return c; });
      const ok = btn('만들기', true); ok.onclick = async () => { const pick = fs.filter((f, i) => chk[i].checked); if (!pick.length) { ok.textContent = '한 명 이상 골라 주세요'; return; } ok.disabled = true; try { const r = await makeGroup(nmI.value.trim(), pick); g.remove(); openRoom(r.id, r); } catch (e) { ok.disabled = false; ok.textContent = '다시 만들기'; } };
      g.prepend(nmI); g.append(ok); gb.after(g); };
    wrap.append(nm, row, msg, ul, rh, rl, gb); container.append(wrap);
    function roomsList() { rl.replaceChildren(); if (!rooms.length) { rl.append(E('p', 'meta', '아직 대화방이 없어요. 친구 옆 💬를 누르면 1:1 대화가 열려요.')); return; }
      rooms.slice(0, 30).forEach((r) => { const rr = E('div', 'rrow'); const n = E('span', '', (r.dm ? '👤 ' : '👥 ') + roomTitle(r)); const l = E('small', '', String(r.last || '').slice(0, 24)); rr.append(n, l); if (unread(r)) rr.append(E('span', 'rbadge', 'N')); rr.onclick = () => openRoom(r.id); rl.append(rr); }); }
    roomsList();
    function list() { ul.replaceChildren(); const fs = friends(); if (!fs.length) { ul.append(E('p', 'meta', '아직 친구가 없어요.')); return; }
      fs.forEach((f) => { const r = E('div', 'frow'); const n = E('span', '', `👤 ${f.name}`); n.title = f.email || ''; const m = btn('💬'); m.title = '메시지'; const ev = btn('📅'); ev.title = '일정 초대'; const del = btn('✕'); del.title = '친구 삭제';
        m.onclick = () => openDM(f).catch(() => alert('대화를 열지 못했어요.')); ev.onclick = () => A.setAsk(`${f.name}한테 내일 오후 3시 회의 초대 보내줘`);
        del.onclick = () => { if (confirm(`${f.name}님을 친구에서 뺄까요?`)) { saveFriends(friends().filter((x) => x.uid !== f.uid)); list(); } }; r.append(n, m, ev, del); ul.append(r); }); }
    list(); }
  // 말로: "김대리 친구 추가", "김대리에게 10분 늦는다고 보내줘", "친구 초대"
  function quick(q) { if (!A) return false; const s = q.replace(/\s+/g, ' ').trim();
    if (/친구\s*(목록|리스트|누구|보여|몇)/.test(s) && s.length < 25) { A.user(q); const fs = friends(); A.bubble('ko', fs.length ? `👥 친구 ${fs.length}명\n` + fs.map((f) => `  · ${f.name}${f.email ? ' (' + f.email + ')' : ''}`).join('\n') + '\n\n"이름에게 ○○ 보내줘"라고 말하면 메시지를 보내요.' : '아직 친구가 없어요. "김대리 친구 추가" 또는 "친구 초대"라고 말해 보세요.'); if (A.openFriends) A.openFriends(); return true; }
    if (/친구\s*(초대|부르)/.test(s) && s.length < 25) { A.user(q); shareInvite().then((r) => A.bubble('ko', r === 'copied' ? '초대 문구를 복사했어요 📋 카톡이나 문자에 붙여 넣어 보내세요. 상대가 가입하면 자동으로 친구가 돼요.' : r === 'shared' ? '초대를 보냈어요! 가입하면 자동으로 친구가 돼요.' : '초대 문구를 만들지 못했어요.')); return true; }
    const fa = s.match(/^(.{1,20}?)\s*(?:을|를)?\s*친구\s*(?:로)?\s*(?:추가|등록)/); if (fa && wiredUid) { A.user(q); const name = fa[1]; A.KS.listProfiles().then((ps) => { const k = norm(name); const p = ps.find((x) => x.uid !== wiredUid && (norm(x.name) === k || norm(x.name).includes(k) || (x.email || '').toLowerCase().startsWith(k)));
      if (p) { addFriend(p); send(p.uid, { type: 'friend', email: (A.KS.me() || {}).email || '' }).catch(() => {}); A.bubble('ko', `👤 ${p.name}님을 친구로 추가했어요. "${p.name}에게 ○○ 보내줘"라고 말해 보세요.`); }
      else A.bubble('ko', `'${name}'님은 아직 콩이를 안 쓰는 것 같아요. "친구 초대"라고 하면 초대 문구를 만들어 드려요.`); }).catch(() => A.bubble('ko', '목록을 못 가져왔어요.')); return true; }
    const om = s.match(/^(.{1,15}?)\s*(?:이랑|랑|하고|과|와)\s*(?:대화|채팅|톡)\s*(?:방)?\s*(?:열어|해|하자|시작)/); if (om) { const f = findFriend(om[1]); if (f) { A.user(q); openDM(f).catch(() => A.bubble('ko', '대화를 열지 못했어요.')); return true; } }
    const gm = s.match(/^(.+?)(?:이랑|랑|하고|과|와)(?=\s)\s*(.{0,20}?)\s*(?:단톡|그룹|대화)?\s*방\s*(?:만들어|만들|열어)/); if (gm) { const fs = gm[1].split(/\s*(?:,|、|그리고)\s*|\s+/).map((x) => x.replace(/(이랑|랑|하고)$/, '')).filter(Boolean).map(findFriend).filter(Boolean); const uniq = [...new Map(fs.map((f) => [f.uid, f])).values()];
      if (uniq.length) { A.user(q); makeGroup(gm[2].trim(), uniq).then((r) => { A.bubble('ko', `👥 '${r.name}' 방을 만들었어요.`); openRoom(r.id, r); }).catch(() => A.bubble('ko', '방을 만들지 못했어요.')); return true; } }
    const sm = s.match(/^(.{1,15}?)\s*(?:에게|한테|께)\s*["'“”‘’]?(.+?)["'“”‘’]?\s*(?:이?라고|하고|고)?\s*(?:메시지|메세지|문자|말)?\s*(?:좀\s*)?(?:보내|전해|전달|알려)\s*(?:줘|주세요|줄래)?[.!?]?$/);
    if (sm && !/초대/.test(sm[2])) { const f = findFriend(sm[1]); if (!f) return false; A.user(q); sendDM(f, sm[2]).then(() => A.bubble('ko', `💌 ${f.name}님에게 보냈어요: "${sm[2]}"`)).catch(() => A.bubble('ko', '보내지 못했어요. 인터넷을 확인해 주세요.')); return true; }
    return false; }
  // AI 답 속 [[초대|이름|날짜|시간|제목]], [[보내기|이름|내용]] → 버튼
  function tags(text, kb) { if (!A) return; const br = () => kb.append(document.createElement('br'));
    String(text).replace(/\[\[초대\|([^|\]]{1,20})\|(\d{4}-\d{2}-\d{2})\|(\d{2}:\d{2})?\|([^\]]{1,80})\]\]/g, (m, n, d, t, ti) => { const f = findFriend(n); if (!f) { br(); kb.append(E('span', 'meta', `'${n}'님은 친구 목록에 없어요. 먼저 친구로 추가해 주세요.`)); return; }
      const b = btn(`📅 ${f.name}님에게 ${d.slice(5).replace('-', '/')} ${t || ''} ${ti.trim()} 초대 보내기`, true); b.onclick = () => { b.disabled = true; sendEvent(f, { date: d, time: t || '', title: ti.trim() }).then(() => { b.textContent = '초대를 보냈어요 ✓'; A.addEvent({ date: d, time: t || '09:00', title: ti.trim() + ` (${f.name})` }); }).catch(() => { b.disabled = false; b.textContent = '다시 보내기'; }); }; br(); kb.append(b); });
    String(text).replace(/\[\[보내기\|([^|\]]{1,20})\|([^\]]{1,500})\]\]/g, (m, n, msg) => { const f = findFriend(n); if (!f) return; const b = btn(`💌 ${f.name}님에게 보내기`, true); b.onclick = () => { b.disabled = true; sendMsg(f, msg.trim()).then(() => { b.textContent = '보냈어요 ✓'; }).catch(() => { b.disabled = false; }); }; br(); kb.append(b); }); }
  function prompt_() { const fs = friends(); return fs.length ? `\n친구(콩이로 메시지·일정 초대를 보낼 수 있는 사람): ${fs.map((f) => f.name).join(', ')}. 친구에게 일정 초대를 보내 달라고 하면 [[초대|이름|YYYY-MM-DD|HH:MM|제목]], 메시지를 써서 보내 달라고 하면 [[보내기|이름|보낼 내용]]을 적어.` : ''; }
  window.KongFriends = { openRoom: (id) => openRoom(id), rooms: () => rooms, init(adapter) { A = adapter; setInterval(() => { try { wire(A.getUid()); } catch (e) {} }, 3000); }, box, quick, tags, prompt: prompt_, shareInvite, friends };
  // 초대 링크로 들어온 경우: 초대한 사람 기억
  try { const f = new URLSearchParams(location.search).get('f'); if (f && /^[A-Za-z0-9]{10,40}$/.test(f)) ls.set('kong.inviter', f); } catch (e) {}
})();
