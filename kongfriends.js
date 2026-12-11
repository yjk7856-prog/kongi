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
  async function sendMsg(f, text) { await send(f.uid, { type: 'msg', text: String(text).slice(0, 500) }); }
  async function sendEvent(f, ev) { await send(f.uid, { type: 'event', date: ev.date, time: ev.time || '', title: String(ev.title).slice(0, 80) }); }
  // 로그인되면 시작
  async function wire(uid) { if (uid === wiredUid) return; if (unsub) { unsub(); unsub = null; } wiredUid = uid; if (!uid) return;
    const me = A.KS.me(); A.KS.setProfile(uid, { name: myName(), email: (me && me.email) || '' }).catch(() => {});
    A.KS.watchMeta(uid, 'friends', (d) => { if (d && Array.isArray(d.list)) { const m = new Map(d.list.map((f) => [f.uid, f])); friends().forEach((f) => { if (!m.has(f.uid)) m.set(f.uid, f); }); const merged = [...m.values()]; ls.set('kong.friends', merged); if (merged.length !== d.list.length) saveFriends(merged); else if (A.onChange) A.onChange(); } else if (friends().length) saveFriends(friends()); });
    unsub = A.KS.watchInbox(uid, handleInbox);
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
    const ul = E('div', 'flist'); wrap.append(nm, row, msg, ul); container.append(wrap);
    function list() { ul.replaceChildren(); const fs = friends(); if (!fs.length) { ul.append(E('p', 'meta', '아직 친구가 없어요.')); return; }
      fs.forEach((f) => { const r = E('div', 'frow'); const n = E('span', '', `👤 ${f.name}`); n.title = f.email || ''; const m = btn('💬'); m.title = '메시지'; const ev = btn('📅'); ev.title = '일정 초대'; const del = btn('✕'); del.title = '친구 삭제';
        m.onclick = () => A.setAsk(`${f.name}에게 `); ev.onclick = () => A.setAsk(`${f.name}한테 내일 오후 3시 회의 초대 보내줘`);
        del.onclick = () => { if (confirm(`${f.name}님을 친구에서 뺄까요?`)) { saveFriends(friends().filter((x) => x.uid !== f.uid)); list(); } }; r.append(n, m, ev, del); ul.append(r); }); }
    list(); }
  // 말로: "김대리 친구 추가", "김대리에게 10분 늦는다고 보내줘", "친구 초대"
  function quick(q) { if (!A) return false; const s = q.replace(/\s+/g, ' ').trim();
    if (/친구\s*(목록|리스트|누구|보여|몇)/.test(s) && s.length < 25) { A.user(q); const fs = friends(); A.bubble('ko', fs.length ? `👥 친구 ${fs.length}명\n` + fs.map((f) => `  · ${f.name}${f.email ? ' (' + f.email + ')' : ''}`).join('\n') + '\n\n"이름에게 ○○ 보내줘"라고 말하면 메시지를 보내요.' : '아직 친구가 없어요. "김대리 친구 추가" 또는 "친구 초대"라고 말해 보세요.'); if (A.openFriends) A.openFriends(); return true; }
    if (/친구\s*(초대|부르)/.test(s) && s.length < 25) { A.user(q); shareInvite().then((r) => A.bubble('ko', r === 'copied' ? '초대 문구를 복사했어요 📋 카톡이나 문자에 붙여 넣어 보내세요. 상대가 가입하면 자동으로 친구가 돼요.' : r === 'shared' ? '초대를 보냈어요! 가입하면 자동으로 친구가 돼요.' : '초대 문구를 만들지 못했어요.')); return true; }
    const fa = s.match(/^(.{1,20}?)\s*(?:을|를)?\s*친구\s*(?:로)?\s*(?:추가|등록)/); if (fa && wiredUid) { A.user(q); const name = fa[1]; A.KS.listProfiles().then((ps) => { const k = norm(name); const p = ps.find((x) => x.uid !== wiredUid && (norm(x.name) === k || norm(x.name).includes(k) || (x.email || '').toLowerCase().startsWith(k)));
      if (p) { addFriend(p); send(p.uid, { type: 'friend', email: (A.KS.me() || {}).email || '' }).catch(() => {}); A.bubble('ko', `👤 ${p.name}님을 친구로 추가했어요. "${p.name}에게 ○○ 보내줘"라고 말해 보세요.`); }
      else A.bubble('ko', `'${name}'님은 아직 콩이를 안 쓰는 것 같아요. "친구 초대"라고 하면 초대 문구를 만들어 드려요.`); }).catch(() => A.bubble('ko', '목록을 못 가져왔어요.')); return true; }
    const sm = s.match(/^(.{1,15}?)\s*(?:에게|한테|께)\s*["'“”‘’]?(.+?)["'“”‘’]?\s*(?:이?라고|하고|고)?\s*(?:메시지|메세지|문자|말)?\s*(?:좀\s*)?(?:보내|전해|전달|알려)\s*(?:줘|주세요|줄래)?[.!?]?$/);
    if (sm && !/초대/.test(sm[2])) { const f = findFriend(sm[1]); if (!f) return false; A.user(q); sendMsg(f, sm[2]).then(() => A.bubble('ko', `💌 ${f.name}님에게 보냈어요: "${sm[2]}"`)).catch(() => A.bubble('ko', '보내지 못했어요. 인터넷을 확인해 주세요.')); return true; }
    return false; }
  // AI 답 속 [[초대|이름|날짜|시간|제목]], [[보내기|이름|내용]] → 버튼
  function tags(text, kb) { if (!A) return; const br = () => kb.append(document.createElement('br'));
    String(text).replace(/\[\[초대\|([^|\]]{1,20})\|(\d{4}-\d{2}-\d{2})\|(\d{2}:\d{2})?\|([^\]]{1,80})\]\]/g, (m, n, d, t, ti) => { const f = findFriend(n); if (!f) { br(); kb.append(E('span', 'meta', `'${n}'님은 친구 목록에 없어요. 먼저 친구로 추가해 주세요.`)); return; }
      const b = btn(`📅 ${f.name}님에게 ${d.slice(5).replace('-', '/')} ${t || ''} ${ti.trim()} 초대 보내기`, true); b.onclick = () => { b.disabled = true; sendEvent(f, { date: d, time: t || '', title: ti.trim() }).then(() => { b.textContent = '초대를 보냈어요 ✓'; A.addEvent({ date: d, time: t || '09:00', title: ti.trim() + ` (${f.name})` }); }).catch(() => { b.disabled = false; b.textContent = '다시 보내기'; }); }; br(); kb.append(b); });
    String(text).replace(/\[\[보내기\|([^|\]]{1,20})\|([^\]]{1,500})\]\]/g, (m, n, msg) => { const f = findFriend(n); if (!f) return; const b = btn(`💌 ${f.name}님에게 보내기`, true); b.onclick = () => { b.disabled = true; sendMsg(f, msg.trim()).then(() => { b.textContent = '보냈어요 ✓'; }).catch(() => { b.disabled = false; }); }; br(); kb.append(b); }); }
  function prompt_() { const fs = friends(); return fs.length ? `\n친구(콩이로 메시지·일정 초대를 보낼 수 있는 사람): ${fs.map((f) => f.name).join(', ')}. 친구에게 일정 초대를 보내 달라고 하면 [[초대|이름|YYYY-MM-DD|HH:MM|제목]], 메시지를 써서 보내 달라고 하면 [[보내기|이름|보낼 내용]]을 적어.` : ''; }
  window.KongFriends = { init(adapter) { A = adapter; setInterval(() => { try { wire(A.getUid()); } catch (e) {} }, 3000); }, box, quick, tags, prompt: prompt_, shareInvite, friends };
  // 초대 링크로 들어온 경우: 초대한 사람 기억
  try { const f = new URLSearchParams(location.search).get('f'); if (f && /^[A-Za-z0-9]{10,40}$/.test(f)) ls.set('kong.inviter', f); } catch (e) {}
})();
