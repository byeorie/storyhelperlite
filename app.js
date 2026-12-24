/* ===== 상태 & 저장 ===== */
const LS_KEY = "storyhelper_v1";
/* 2026-09-03: 로컬(localStorage)에 남아있는 DB가 "지금 로그인된 계정 자신"의 것인지 표시해두는 태그.
   save()가 로그인 상태에서 저장할 때마다 현재 계정 아이디로 갱신한다. 다른 컴퓨터에서 로그인했을 때
   서버에 아직 아무 데이터도 없는 상황(예: 방금 편집한 내용이 서버 동기화 전이거나, 이 계정으로 처음
   로그인한 경우)과 "이 브라우저에 남아있던 다른 계정의 예전 테스트 데이터"(2026-08-18에 발견된 문제)를
   구분하는 데 쓴다 — auth.js loadFromServer() 참고. */
const LS_OWNER_KEY = LS_KEY + "_owner";
/* (2026-11-24 긴급) 계정 태그를 작품 데이터와 "한 덩어리"로 저장한다(LS_KEY 값 안의 __lsOwner).
   예전에는 태그를 따로(LS_OWNER_KEY) 저장해서, 브라우저 저장 공간이 꽉 차 작품 데이터 쓰기는 실패하고
   짧은 태그 쓰기만 성공하면 "앞 학생의 데이터 + 지금 학생의 태그"가 되어 버렸다. 그러면 auth.js의 합치기가
   앞 학생의 데이터를 지금 학생의 "아직 못 올린 글"로 보고 서버에 올려, 지금 학생의 작품·아이디어가 통째로
   사라졌다. LS_DATA_OWNER = 지금 메모리에 있는 DB의 주인. LS_OWNER_KEY는 예전 화면과의 호환용으로만 함께 쓴다. */
let LS_DATA_OWNER = null;
/* 같은 이유로 "마지막으로 서버와 맞춘 상태"(auth.js syncBase)도 데이터 안(__lsBase)에 함께 둔다 — 따로 두면
   데이터 쓰기만 실패했을 때 기준이 데이터보다 새것이 되어, 새로고침하면 예전 내용이 "내가 고친 것"으로 보여 서버의 새 내용을 덮는다. */
let LS_DATA_BASE = null;
let LS_DATA_EMBEDDED = false;   // 주인 표시가 데이터 안에 들어 있는 새 형식인지(아니면 예전 형식 — 태그를 믿을 수 없음)
function lsReadStored(){
  try{
    const d=JSON.parse(localStorage.getItem(LS_KEY));
    if(d && typeof d==="object"){
      let owner=null, embedded=false, base=null;
      if(typeof d.__lsOwner==="string"){ owner=d.__lsOwner||null; embedded=true; }
      if(embedded && d.__lsBase && typeof d.__lsBase==="object" && d.__lsBase.p && d.__lsBase.k) base={p:d.__lsBase.p, k:d.__lsBase.k};
      delete d.__lsOwner; delete d.__lsBase;
      if(!embedded){ try{ owner=localStorage.getItem(LS_OWNER_KEY)||null; }catch(e){} }
      return {d, owner, embedded, base};
    }
  }catch(e){}
  return {d:null, owner:null, embedded:false, base:null};
}
/* 실패하면 예외를 그대로 던진다(호출한 쪽이 처리). 실패해도 예전 값은 예전 주인·기준과 함께 그대로 남으므로 섞이지 않는다. */
function lsWriteDB(db, owner){
  const o=Object.assign({}, db);
  o.__lsOwner=owner||"";
  const mineNow = !!owner && typeof currentUser!=="undefined" && currentUser && currentUser.username===owner
    && typeof serverSaveReady==="function" && serverSaveReady();
  o.__lsBase = mineNow ? ((typeof syncBase!=="undefined" && syncBase) ? syncBase : null) : LS_DATA_BASE;
  localStorage.setItem(LS_KEY, JSON.stringify(o));
  try{ if(owner) localStorage.setItem(LS_OWNER_KEY, owner); else localStorage.removeItem(LS_OWNER_KEY); }catch(e){}
}
const ADMIN_USERNAME = "byeorie";

/* ===== 심플라인 아이콘 (24x24 stroke, currentColor) ===== */
const ICONS = {
  plus:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>',
  edit:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  trash:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>',
  download:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8"/><path d="M7 3v5h7"/></svg>',
  upload:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h5l2 2h7a2 2 0 0 1 2 2v2H2V7a2 2 0 0 1 2-2z"/><path d="M2 11h20l-1.7 7a2 2 0 0 1-2 1.5H5.7a2 2 0 0 1-2-1.5z"/></svg>',
  file:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h6"/></svg>',
  pdf:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>',
  chat:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>',
  close:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  check:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
  group:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
  ungroup:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><path d="M14 10 21 3M3 21l7-7" stroke-dasharray="2 2"/></svg>',
  load:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 21h16"/></svg>',
  network:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M12 7.5 7 16.5M12 7.5l5 9M7.5 19h9"/></svg>',
  bulb:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-7 7c0 3 1.8 4.5 2.8 6s1.2 2 1.2 3h6c0-1 .2-1.5 1.2-3s2.8-3 2.8-6a7 7 0 0 0-7-7z"/></svg>',
  search:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.3-4.3"/></svg>',
  lock:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
  book:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
  globe:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
  building:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="2" width="18" height="20" rx="1"/><path d="M9 22v-6h6v6"/><path d="M9 6h1M9 10h1M9 14h1M14 6h1M14 10h1M14 14h1"/></svg>',
  bolt:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 3 14h7l-1 8 10-12h-7l1-8z"/></svg>',
  user:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
  gear:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  grip:'<svg class="icon" viewBox="0 0 24 24" fill="currentColor" stroke="none"><circle cx="9" cy="6" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="6" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="15" cy="18" r="1.4"/></svg>',
  cloud:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>',
  image:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>',
  pencil:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/></svg>',
  bucket:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 3.5L19 13a2 2 0 0 1 0 2.8l-4.2 4.2a2 2 0 0 1-2.8 0L3.5 11.5z"/><path d="M7 6L4.5 3.5"/><path d="M20.5 16.5s1.5 2 1.5 3a1.5 1.5 0 0 1-3 0c0-1 1.5-3 1.5-3z"/></svg>',
  refresh:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 21v-5h5"/></svg>',
  copy:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
  cut:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12"/></svg>',
  paste:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/></svg>',
  eraser:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 21-4.3-4.3a2 2 0 0 1 0-2.8l9.6-9.6a2 2 0 0 1 2.8 0l5.7 5.7a2 2 0 0 1 0 2.8L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/></svg>'
};
function isAdmin(){ return typeof currentUser!=="undefined" && currentUser && currentUser.username===ADMIN_USERNAME; }
function isProfessor(){ return typeof currentUser!=="undefined" && currentUser && currentUser.role==="professor"; }
function refreshAdminTabVisibility(){
  const grp=document.getElementById("adminNavGroup");
  if(grp) grp.style.display=isAdmin()?"":"none";
}
function refreshProfNavVisibility(){
  const grp=document.getElementById("profNavGroup");
  if(grp) grp.style.display=isProfessor()?"":"none";
  /* 2026-10-31: [수업 공지]는 로그인한 계정 모두(2026-11-01 교수도 — 내 수업들의 공지를 한곳에서 보고 쓴다) */
  const board=document.getElementById("boardNavGroup");
  if(board) board.style.display=(typeof currentUser!=="undefined" && currentUser)?"":"none";
}
/* 2026-10-15: RPG 게임(섬 탈출 MUD-TRPG) 연동 — 게임이 켜진 수업의 학생, 또는 RPG 게임 GM 교수에게만
   [RPG 게임] 메뉴가 보인다. /api/game 한 번으로 판단하고 결과는 rpgGameInfo에 둔다 */
let rpgGameInfo={gm:false, admin:false, classes:[]};
async function refreshRpgNav(){
  const grp=document.getElementById("rpgNavGroup");
  if(!currentUser){ rpgGameInfo={gm:false, admin:false, classes:[]}; if(grp) grp.style.display="none"; return; }
  const res=await apiFetch("game");
  rpgGameInfo=(res.ok && res.body) ? {gm:!!res.body.gm, admin:!!res.body.admin, classes:res.body.classes||[]} : {gm:false, admin:false, classes:[]};
  const show=rpgGameInfo.gm || rpgGameInfo.admin || rpgGameInfo.classes.length>0;
  if(grp) grp.style.display=show?"":"none";
  if(!show && activeTab==="rpgGame"){ forceTab("idea"); render(); }
  else if(activeTab==="rpgGame") render();
}
function forceTab(name){
  activeTab=name;
  localStorage.setItem(TAB_KEY, activeTab);
  document.querySelectorAll(".tab").forEach(x=>x.classList.remove("active"));
  const btn=document.querySelector(`.tab[data-tab="${name}"]`);
  if(btn) btn.classList.add("active");
}
function onAuthChanged(){
  refreshAdminTabVisibility();
  refreshProfNavVisibility();
  refreshProfBar();
  if(activeTab==="admin" && !isAdmin()) forceTab("idea");
  if((activeTab==="profClasses" || activeTab==="profAssignHub" || activeTab==="profMaterials") && !isProfessor()) forceTab("idea");
  if(activeTab==="classBoard" && !currentUser) forceTab("idea");
  render();
  maybeShowWipeNotice();
  refreshNotifyPolling();  // 2026-09-11: 제출/첨삭 알림 폴링 시작·중단
  refreshRpgNav();         // 2026-10-15: RPG 게임 메뉴
}
/* 2026-08-20(3): 서버 데이터 초기화(매년 3/1·9/1) 1주일 전부터, 로그인 시(또는 접속 유지 상태 확인 시)마다
   자동으로 안내 팝업을 띄운다. "다시 보지 않음"을 누르면 이번 기준일까지는 다시 뜨지 않고,
   그 기준일이 지나 다음 기준일로 넘어가면(값이 달라지므로) 자동으로 다시 안내된다. */
const WIPE_NOTICE_KEY = "storyhelper_wipe_notice_dismissed";
function nextWipeBoundarySec(nowSecVal){
  const now = new Date(nowSecVal * 1000);
  const y = now.getUTCFullYear();
  const boundaries = [Date.UTC(y, 2, 1), Date.UTC(y, 8, 1), Date.UTC(y + 1, 2, 1)];
  const upcoming = boundaries.find(t => t > now.getTime());
  return Math.floor(upcoming / 1000);
}
function maybeShowWipeNotice(){
  if(!currentUser) return;
  if(document.querySelector(".wipe-notice-modal")) return;
  const nowSecVal = Math.floor(Date.now()/1000);
  const boundary = nextWipeBoundarySec(nowSecVal);
  if(boundary - nowSecVal > 7*86400) return;
  let dismissed = null;
  try{ dismissed = localStorage.getItem(WIPE_NOTICE_KEY); }catch(e){}
  if(String(dismissed) === String(boundary)) return;
  const d = new Date(boundary*1000);
  const dateLabel = `${d.getUTCMonth()+1}월 ${d.getUTCDate()}일`;
  const overlay=document.createElement("div"); overlay.className="plot-modal-overlay";
  overlay.onclick=e=>{ if(e.target===overlay) document.body.removeChild(overlay); };
  const box=document.createElement("div"); box.className="plot-modal wipe-notice-modal";
  const top=document.createElement("div"); top.className="plot-picker-top";
  const ttl=document.createElement("span"); ttl.className="plot-picker-title"; ttl.textContent="데이터 초기화 안내";
  top.append(ttl, iconBtn(ICONS.close,"닫기",()=>document.body.removeChild(overlay)));
  box.appendChild(top);
  const body=document.createElement("div");
  body.innerHTML=`<p><b>${dateLabel}</b>이 되면 서버 용량 관리를 위해 계정 정보를 제외한 서버 저장 데이터(작품 데이터·과제·제출물 등)가 모두 초기화됩니다.</p>
    <p class="hint">중요한 작품은 [내보내기 → 작품 파일(.story)]로 미리 백업해 두세요. (브라우저에 저장된 내용은 그대로 유지됩니다)</p>`;
  box.appendChild(body);
  const actions=document.createElement("div"); actions.className="wipe-notice-actions";
  const dismissBtn=document.createElement("button"); dismissBtn.className="btn ghost"; dismissBtn.textContent="다시 보지 않음";
  dismissBtn.onclick=()=>{
    try{ localStorage.setItem(WIPE_NOTICE_KEY, String(boundary)); }catch(e){}
    document.body.removeChild(overlay);
  };
  actions.appendChild(dismissBtn);
  box.appendChild(actions);
  overlay.appendChild(box); document.body.appendChild(overlay);
}
/* 상단 툴바 — 학생 계정이 등록한 교수(수업) 표시/선택 (2026-08-20 추가).
   과제 제출·첨삭 보기는 항상 여기서 고른 교수를 기준으로 동작하며, 모달 안에서 다시 고르지 않는다.
   1명만 등록했으면 이름만 보여주고, 2명 이상이면 드롭다운으로 바꿔서 고를 수 있게 한다. */
let profBarList=[];  // 내가 등록한 수업 목록 [{key,classId,profId,profName,profSchool,className}]
let profBarSel=null;  // 지금 선택된 항목(수업) — student-assignments 호출에 그대로 씀
/* 2026-09-03: 예전엔 교수 단위(student-professors)로 목록을 만들어서, 같은 교수님의 수업을
   2개 이상 등록한 학생은 드롭다운이 교수 1명으로만 뭉쳐 보이고 실제로는 수업을 구분해 고를 수
   없었다(버그 원인). student-classes로 바꿔서 수업 단위로 목록을 만든다. */
async function refreshProfBar(){
  const wrap=document.getElementById("profBarWrap");
  if(!wrap) return;
  if(!currentUser || isProfessor() || isAdmin()){
    wrap.hidden=true; profBarList=[]; profBarSel=null; return;
  }
  const res=await apiFetch("student-classes");
  if(!document.body.contains(wrap)) return;
  profBarList=(res.ok && res.body && res.body.classes) || [];
  if(!profBarList.length){ wrap.hidden=true; profBarSel=null; return; }
  const recalled=recalledSelectedProf();
  const defaultKey=res.body.defaultKey;
  const selKey = (recalled && profBarList.some(p=>p.key===recalled)) ? recalled
    : ((defaultKey && profBarList.some(p=>p.key===defaultKey)) ? defaultKey : profBarList[0].key);
  profBarSel=profBarList.find(p=>p.key===selKey)||profBarList[0];
  rememberSelectedProf(profBarSel.key);
  wrap.hidden=false;
  const profBarLabel=p=>(p.className?`${p.className}-${p.profName||""}`:(p.profName||""));
  if(profBarList.length<2){
    const p=profBarList[0];
    wrap.innerHTML=`${ICONS.user}<span>${esc(profBarLabel(p))}</span>`;
  }else{
    wrap.innerHTML=`${ICONS.user}<select id="profBarSelect" title="과제를 제출/열람할 수업">
      ${profBarList.map(p=>`<option value="${esc(p.key)}"${p.key===profBarSel.key?" selected":""}>${esc(profBarLabel(p))}</option>`).join("")}
    </select>`;
    wrap.querySelector("#profBarSelect").onchange=e=>{
      profBarSel=profBarList.find(p=>p.key===e.target.value)||profBarSel;
      rememberSelectedProf(profBarSel.key);
    };
  }
}
/* ===== 왼쪽 메뉴·플롯 목록·미리보기 접기/펼치기 (곰국을끼리오너라 프로젝트 참고) =====
   작업 공간을 넓게 쓰고 싶을 때 각 패널을 접을 수 있다. 상태는 localStorage에 저장해 다음에도 유지 */
const UI_KEY="storyhelper_ui_v1";
function loadUiCollapse(){ try{ const u=JSON.parse(localStorage.getItem(UI_KEY)); return {sb:!!(u&&u.sb), toc:!!(u&&u.toc), preview:!!(u&&u.preview)}; }catch(e){ return {sb:false, toc:false, preview:false}; } }
let UICOL=loadUiCollapse();
function saveUiCollapse(){ localStorage.setItem(UI_KEY, JSON.stringify(UICOL)); }
function applyUiCollapse(){
  document.body.classList.toggle("sb-collapsed", UICOL.sb);
  document.body.classList.toggle("toc-collapsed", UICOL.toc);
  document.body.classList.toggle("preview-collapsed", UICOL.preview);
}
/* 본문(write-main)·미리보기(write-preview) 경계 드래그로 폭 조절 — 본문 너비를 px로 고정하고
   미리보기(flex:1)가 남은 폭을 자동으로 채우게 둔다. 드래그로 정한 폭은 localStorage에 저장 */
const MAINW_KEY="storyhelper_mainw_v1";
function loadMainWidth(){ const v=parseInt(localStorage.getItem(MAINW_KEY),10); return (v&&v>=360)?v:null; }
function saveMainWidth(w){ localStorage.setItem(MAINW_KEY, String(Math.round(w))); }
function setupPanelResizer(resizer, mainEl){
  resizer.addEventListener("mousedown", e=>{
    e.preventDefault();
    const startX=e.clientX, startW=mainEl.getBoundingClientRect().width;
    document.body.style.cursor="col-resize";
    resizer.classList.add("dragging");
    function onMove(ev){
      const w=Math.max(360, Math.min(startW+(ev.clientX-startX), window.innerWidth-420));
      mainEl.style.flex="0 0 "+w+"px";
    }
    function onUp(){
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
      document.body.style.cursor="";
      resizer.classList.remove("dragging");
      saveMainWidth(mainEl.getBoundingClientRect().width);
    }
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  });
}

/* 예전 선택지 값 → 새 선택지 값 (fillProject에서 옛 작품을 열 때 변환).
   load()가 fillProject를 부르므로 반드시 let DB = load() 보다 앞에 둘 것 — 뒤에 두면 초기화 전 참조
   에러가 나고 load()의 catch가 삼켜 저장된 작품 대신 빈 작품으로 시작한다. */
const EVENT_LEGACY_OPTS={
  agency:{
    "주인공 능동 사건 (주인공이 먼저 갈등을 겁니다)":"주인공의 욕망·선택 (능동)",
    "주인공 피동 사건 (적대자가 갈등을 걸어옵니다)":"적대자·타인의 행동 (피동)",
  },
  conflictType:{
    "내적 갈등 (인물 내면의 심리·도덕적 딜레마)":"내적 갈등 — 나 vs 나",
    "외적 갈등 — 인물 vs 자신":"내적 갈등 — 나 vs 나",
    "외적 갈등 — 인물 vs 인물":"개인적 갈등 — 나 vs 가까운 타인",
    "외적 갈등 — 인물 vs 사회":"초개인적 갈등 — 나 vs 세계",
    "외적 갈등 — 인물 vs 자연":"초개인적 갈등 — 나 vs 세계",
    "외적 갈등 — 인물 vs 운명·초자연":"초개인적 갈등 — 나 vs 세계",
  },
};

let DB = load();
let P = currentProject();

/* ===== 실행취소/다시실행 (프로젝트 단위 스냅샷) =====
   저장 여부와 무관하게 편집 이력을 되돌리는 기능. save()가 거의 모든 편집 지점에서 호출되므로
   그 안에서 800ms 코얼레싱 타이머를 걸어, 짧게 이어지는 타이핑을 한 번의 되돌리기 단계로 묶는다. */
const UNDO_LIMIT=60, UNDO_COALESCE_MS=800;
let undoStack=[], redoStack=[], undoBaseline=null, undoTimer=null;
function resetUndoHistory(){
  undoBaseline = P ? JSON.stringify(P) : null;
  undoStack=[]; redoStack=[]; clearTimeout(undoTimer); updateUndoButtons();
}
function scheduleUndoCheckpoint(){ clearTimeout(undoTimer); undoTimer=setTimeout(commitUndoCheckpoint, UNDO_COALESCE_MS); }
function commitUndoCheckpoint(){
  clearTimeout(undoTimer);
  const now=JSON.stringify(P);
  if(now===undoBaseline) return;
  undoStack.push(undoBaseline); if(undoStack.length>UNDO_LIMIT) undoStack.shift();
  redoStack=[]; undoBaseline=now; updateUndoButtons();
}
function restoreUndoSnapshot(json){
  const obj=JSON.parse(json);
  Object.keys(P).forEach(k=>delete P[k]); Object.assign(P,obj);
  undoBaseline=json; save(); render();
}
function doUndo(){
  commitUndoCheckpoint();
  if(!undoStack.length) return;
  const prev=undoStack.pop();
  redoStack.push(undoBaseline); if(redoStack.length>UNDO_LIMIT) redoStack.shift();
  restoreUndoSnapshot(prev);
  updateUndoButtons();
}
function doRedo(){
  if(!redoStack.length) return;
  const next=redoStack.pop();
  undoStack.push(undoBaseline); if(undoStack.length>UNDO_LIMIT) undoStack.shift();
  restoreUndoSnapshot(next);
  updateUndoButtons();
}
function updateUndoButtons(){
  const ub=document.getElementById("undoBtn"), rb=document.getElementById("redoBtn");
  if(ub) ub.disabled=!undoStack.length;
  if(rb) rb.disabled=!redoStack.length;
}
resetUndoHistory();

/* openIds: 상단 탭에 열려 보이는 작품 id 목록. 탭 닫기는 이 목록에서만 빠지고
   DB.projects엔 그대로 남아 있어 상단 select("다른 작품 열기")로 언제든 다시 열 수 있다 */
function fillOpenIds(d){
  if(!Array.isArray(d.openIds)||!d.openIds.length) d.openIds=d.projects.map(p=>p.id);
  d.openIds=d.openIds.filter(id=>d.projects.some(p=>p.id===id));
  if(!d.openIds.includes(d.current)) d.openIds.push(d.current);
  return d.openIds;
}
/* 예전 버전(작품별 ideaBlocks)에서 계정 단위(DB.ideaBlocks)로 1회 이전 — 2026-09-02: 아이디어
   수집이 작품이 아니라 계정 기준으로 바뀌면서, 새 작품을 만들어도 기존 아이디어를 그대로 쓸 수 있게
   됨. 모든 작품의 아이디어를 id 기준 중복 없이 합치고, 작품에 남아있던 옛 필드는 지운다.
   단, 샘플 작품(p.isSampleProject)은 계정 아이디어와 분리해서 독립적으로 동작해야 하므로 병합·삭제
   대상에서 제외한다(2026-09-02 후속 요청). 이미 이전된 계정(d.ideaBlocks가 배열)은 건드리지 않는다. */
function migrateIdeaBlocksToAccount(d){
  if(!Array.isArray(d.ideaBlocks)){
    const merged=[], seen=new Set();
    (d.projects||[]).forEach(p=>{
      if(p.isSampleProject) return;
      (Array.isArray(p.ideaBlocks)?p.ideaBlocks:[]).forEach(x=>{
        const b=Object.assign({id:uid(),text:"",tags:[]},x);
        if(!seen.has(b.id)){ seen.add(b.id); merged.push(b); }
      });
    });
    d.ideaBlocks=merged;
  }
  (d.projects||[]).forEach(p=>{ if(!p.isSampleProject) delete p.ideaBlocks; });
  return d;
}
function load(){
  try{
    const st=lsReadStored(); const d=st.d;
    LS_DATA_OWNER=st.owner; LS_DATA_BASE=st.base; LS_DATA_EMBEDDED=st.embedded;
    if(d&&Array.isArray(d.projects)&&d.projects.length){
      d.projects=d.projects.map(fillProject);
      if(!d.projects.some(p=>p.id===d.current)) d.current=d.projects[0].id;
      fillOpenIds(d);
      migrateIdeaBlocksToAccount(d);
      return d;
    }
  }catch(e){}
  const id=uid();
  return {current:id, projects:[blankProject(id,"내 첫 작품")], openIds:[id], ideaBlocks:[]};
}
function blankExplore(){
  const o={}; STORY_GUIDE_SLOTS.forEach(s=>o[s.key]=""); return o;
}
/* 예전 버전 데이터에 누락된 필드를 채워 오류를 방지 */
function fillProject(p){
  const b=blankProject(p.id||uid(), p.name||"제목 없음");
  const world=Object.assign({}, b.world, p.world||{});
  world.glossary=Array.isArray(world.glossary)?world.glossary.map(g=>Object.assign(
    {id:uid(), term:"", definition:"", firstEpisode:"", absoluteRule:"", disclosure:"", resolved:""}, g)):[];
  const event=Object.assign({}, b.event, p.event||{});
  /* 2026-10-08: 사건 설정 선택지 개편 — 예전 선택지 값을 새 값으로 바꿔준다 */
  Object.keys(EVENT_LEGACY_OPTS).forEach(k=>{ const m=EVENT_LEGACY_OPTS[k]; if(m[event[k]]) event[k]=m[event[k]]; });
  event.log=Array.isArray(event.log)?event.log.map(g=>Object.assign(
    {id:uid(), name:"", characters:"", episode:"", impact:"", nextLink:"", cliffhanger:""}, g)):[];
  event.customFields=Array.isArray(event.customFields)?event.customFields.map(x=>Object.assign({id:uid(),label:"",value:""},x)):[];
  /* 사건 2~ (2026-10-08) */
  event.more=Array.isArray(event.more)?event.more.map(x=>{
    const o=Object.assign({id:uid()}, x);
    o.customFields=Array.isArray(o.customFields)?o.customFields.map(y=>Object.assign({id:uid(),label:"",value:""},y)):[];
    return o;
  }):[];
  const background=Object.assign({}, b.background, p.background||{});
  background.customFields=Array.isArray(background.customFields)?background.customFields.map(x=>Object.assign({id:uid(),label:"",value:""},x)):[];
  const out=Object.assign({}, b, p, {
    idea: Object.assign({}, b.idea, p.idea||{}),
    world,
    background,
    event,
    characters: (Array.isArray(p.characters)&&p.characters.length)?p.characters.map(c=>{
      const m=Object.assign({},blankChar(),c);
      /* 예전 "인물 변화(아크)" 단일 필드에 값이 있고 전/후 필드가 비어 있으면 "변화 전"으로 이전 */
      if(m.arc && !m.arcBefore && !m.arcAfter) m.arcBefore=m.arc;
      m.customFields=Array.isArray(m.customFields)?m.customFields.map(x=>Object.assign({id:uid(),label:"",value:""},x)):[];
      /* 2026-09-14: 역할의 변화 목록 — 예전 자료에는 없으므로 빈 배열로 채운다 */
      m.roleArcs=Array.isArray(m.roleArcs)?m.roleArcs.map(x=>Object.assign({id:uid(),role:"",note:""},x)):[];
      return m;
    }):b.characters,
    plot: Array.isArray(p.plot)?Object.assign([...b.plot],p.plot):b.plot,
    genres: Array.isArray(p.genres)?p.genres:b.genres,
    tagColors: Object.assign({}, b.tagColors, p.tagColors||{}),
    plotDoc: fillPlotDoc(p.plotDoc),
    writeDoc: fillWriteDoc(p.writeDoc),
    planDoc: fillPlanDoc(p.planDoc),
    explore: Object.assign({}, b.explore, p.explore||{}),
  });
  ensurePlots(out, true);
  return out;
}
/* ===== 탭 저장상태 점(dot) =====
   로컬(localStorage)은 save()마다 바로 기록되므로 항상 최신이지만, 서버 동기화는 디바운스 후
   비동기로 진행된다. 탭의 점 색은 "서버 동기화" 기준: pending(주황)→saved(초록)/error(빨강).
   로그인하지 않은 상태(로컬 전용)에서는 항상 saved로 취급한다. */
let projSaveState={};
function updateTabDot(id){
  const t=document.querySelector(`.ptab-dot[data-pid="${id}"]`); if(!t) return;
  const state=projSaveState[id]||"saved";
  const loggedIn=typeof getToken==="function" && !!getToken();
  const color = state==="pending" ? "#d9a441" : state==="error" ? "#e05050" : "var(--ok)";
  const title = state==="pending" ? "서버에 저장 중…" : state==="error" ? "서버 저장 실패 (로컬에는 저장됨)" : (loggedIn?"서버에 저장됨":"로컬에 저장됨");
  t.style.background=color; t.title=title;
}
function updateAllTabDots(){ (DB.openIds||[]).forEach(id=>updateTabDot(id)); }

/* 화면 상단 가운데 저장 상태 배너. state: "saving" | "saved" | "error" */
let saveToastTimer=null;
function showSaveToast(state){
  const el=document.getElementById("saveToast");
  if(!el) return;
  clearTimeout(saveToastTimer);
  el.className="save-toast "+state;
  el.textContent = state==="saving" ? "저장 중…" : state==="error" ? "저장 실패" : "저장됨";
  el.hidden=false;
  if(state!=="saving") saveToastTimer=setTimeout(()=>{ el.hidden=true; }, 1200);
}
/* 2026-10-28: 메인 화면(홈)의 "최근 수정순" 정렬용 — 작품별 마지막 수정 시각을 DB.modTimes{작품id: ms}에 둔다.
   작품 객체(P) 안에 두지 않는 이유: 실행취소 스냅샷(JSON.stringify(P))이 저장할 때마다 달라져
   다시실행 목록이 지워지기 때문. 예전 작품은 기록이 없으므로 id에 들어 있는 생성 시각을 대신 쓴다. */
function projModTime(p){
  const t=DB.modTimes && DB.modTimes[p.id];
  if(t) return t;
  const m=/^p(\d{13})/.exec(p.id||"");
  return m ? Number(m[1]) : 0;
}
function save(opts){
  /* 작품 전환·탭 닫기처럼 내용이 바뀌지 않는 저장은 {touch:false}로 불러 수정 시각을 건드리지 않는다 */
  if(!(opts && opts.touch===false) && DB.current){
    if(!DB.modTimes || typeof DB.modTimes!=="object") DB.modTimes={};
    DB.modTimes[DB.current]=Date.now();
  }
  /* (2026-09-08) 로컬 저장이 실패해도(브라우저 저장 공간 초과, 시크릿 모드 등) 그 뒤의 서버 저장까지
     함께 멈춰버리면 안 된다 — 예전에는 여기서 예외가 나면 아래 saveToServer()가 아예 호출되지 않아
     작품이 어디에도 저장되지 않았다. 이제 로컬 실패는 따로 알려주고 서버 저장은 계속 진행한다. */
  let localOk = true;
  /* 서버에서 이 계정 데이터를 불러온 뒤에만 주인을 지금 계정으로 바꾼다(2026-11-18 — 불러오기 전 DB는 앞 사람의 것일 수 있음) */
  if(typeof serverSaveReady==="function" && serverSaveReady() && typeof currentUser!=="undefined" && currentUser && currentUser.username){
    LS_DATA_OWNER=currentUser.username;
  }
  try{ lsWriteDB(DB, LS_DATA_OWNER); }
  catch(e){
    localOk = false;
    /* 예전 형식(주인 표시가 안에 없는) 값이 남아 있을 수 있으므로 따로 둔 태그는 지운다 — 그래야 그 값이 남의 것으로 오인되지 않는다 */
    try{ localStorage.removeItem(LS_OWNER_KEY); }catch(_){}
    if(!window.__lsQuotaWarned){
      window.__lsQuotaWarned = true;
      alert("이 브라우저에 임시 저장할 공간이 부족합니다.\n작품 내용은 서버에 저장되지만, 인터넷이 끊긴 상태에서는 저장되지 않을 수 있습니다.\n사용하지 않는 작품을 정리하거나 브라우저 저장 공간을 비워주세요.");
    }
  }
  /* (2026-09-08) 로그인 상태라도 "서버에서 내 데이터를 불러오기 전"에는 서버에 저장하지 않는다
     (auth.js serverSaveReady 참고 — 빈 화면이 서버 데이터를 덮어쓰는 사고 방지).
     그 경우엔 실제로 서버에 안 올라가므로 정직하게 "저장 실패"로 표시한다.
     (2026-11-29) 로그인 중에는 상단 "저장됨"(#saveStatus)도 서버 기준으로 표시한다(auth.js setSyncUI) —
     예전에는 브라우저 저장 기준이라 서버 저장이 계속 실패해도 "저장됨"으로 보였다. */
  const loggedIn = typeof getToken==="function" && !!getToken();
  const canServer = typeof serverSaveReady==="function" ? serverSaveReady() : loggedIn;
  const el=document.getElementById("saveStatus");
  if(el && !loggedIn){ el.textContent=localOk?"저장됨":"임시 저장 공간 부족"; el.style.opacity=1; setTimeout(()=>el.style.opacity=.4,1000); }
  if(canServer){
    projSaveState[DB.current]="pending"; updateTabDot(DB.current);
    showSaveToast("saving"); // 서버 저장이 끝나면 doServerSave(auth.js)가 "saved"/"error"로 바꾼다
    /* 이미 문제 상태(빨간 막대)면 성공할 때까지 그대로 둔다 — 저장할 때마다 "저장 중"으로 덮어 가리지 않도록 */
    if(typeof setSyncUI==="function" && !(typeof syncUiState!=="undefined" && (syncUiState==="error"||syncUiState==="toolarge"))) setSyncUI("saving");
  }else if(loggedIn){
    projSaveState[DB.current]="error"; updateTabDot(DB.current);
    showSaveToast("error"); // 로그인은 했지만 서버 연결이 안 된 상태 — 로컬에만 저장됨
    /* (2026-11-29) 서버에 못 올라간 글이 있다는 표시 — 창을 닫거나 로그아웃할 때 확인 창을 띄우는 데 쓴다 */
    if(typeof localOnlyEdits!=="undefined") localOnlyEdits=true;
    if(typeof setSyncUI==="function") setSyncUI(typeof serverLoadAlerted!=="undefined" && serverLoadAlerted ? "blocked" : "loading",
      "서버에서 작품을 불러오지 못해, 지금 쓰는 글은 서버에 저장되지 않습니다. 창을 닫지 마세요 — 자동으로 다시 연결하고 있습니다.");
  }else{
    showSaveToast("saved"); // 로그인 전(로컬 전용)에는 저장이 즉시 끝나므로 바로 완료 표시
  }
  if(typeof saveToServer==="function") saveToServer();
  scheduleUndoCheckpoint();
}
/* 2026-09-16: 예전 uid는 같은 순간(1ms 안)에 여러 개를 만들면 0~999 난수만으로 구분돼서 자주 겹쳤다
   (플롯 불러오기로 아이디어 12개를 한 번에 만들면 약 24% 확률로 중복). 이번 접속에서 만든 id를 기억해
   절대 겹치지 않게 하고, 난수 자리도 늘렸다. */
function uid(){
  const issued=uid._issued||(uid._issued=new Set());   // 파일 앞부분에서도 호출되므로 여기서 준비
  let id;
  do{ id="p"+Date.now()+String(Math.floor(Math.random()*1e6)).padStart(6,"0"); }while(issued.has(id));
  issued.add(id);
  return id;
}
/* 예전 uid 중복으로 이미 저장된 데이터 복구 — 플롯 단계·섹션 블럭(그룹)·칸 블록·지문/대사 id가
   겹치면 칸 추가·이동 때 엉뚱한 단계/그룹으로 들어가거나 칸이 복제·유실된다. 바꾼 게 있으면 true. */
function repairDuplicateIds(){
  let fixed=false;
  const pd=P.plotDoc, wd=P.writeDoc;
  if(pd && Array.isArray(pd.sections)){
    const seen=new Set();
    pd.sections.forEach(sec=>{ if(seen.has(sec.id)){ sec.id=uid(); fixed=true; } seen.add(sec.id); });
  }
  if(!wd) return fixed;
  const blocks=wd.blocks||[];
  /* 그룹: 같은 id를 가진 그룹이 여럿이면, 그 id의 칸들을 (단계가 바뀌거나 끊기는 곳마다) 덩어리로 나눠
     단계가 같은 그룹부터 차례로 나눠 준다 */
  const byId={};
  (wd.groups||[]).forEach(g=>{ (byId[g.id]=byId[g.id]||[]).push(g); });
  Object.keys(byId).forEach(id=>{
    const list=byId[id]; if(list.length<2) return;
    fixed=true;
    const runs=[]; let cur=null;
    blocks.forEach(b=>{
      if(b.groupId!==id){ cur=null; return; }
      if(!cur || cur.sec!==b.sectionId){ cur={sec:b.sectionId, items:[]}; runs.push(cur); }
      cur.items.push(b);
    });
    const taken=new Set();
    list.forEach((g,i)=>{
      let ri=runs.findIndex((r,k)=>!taken.has(k) && r.sec===g.sectionId);
      if(ri<0 && !g.sectionId) ri=runs.findIndex((r,k)=>!taken.has(k));
      if(i>0) g.id=uid();
      if(ri>=0){ taken.add(ri); runs[ri].items.forEach(b=>{ b.groupId=g.id; }); if(!g.sectionId) g.sectionId=runs[ri].sec; }
    });
  });
  const seenB=new Set(), seenI=new Set();
  blocks.forEach(b=>{
    if(seenB.has(b.id)){ b.id=uid(); fixed=true; } seenB.add(b.id);
    (b.items||[]).forEach(it=>{
      if(seenI.has(it.id)){ it.id=uid(); fixed=true; } seenI.add(it.id);
      (it.branches||[]).forEach(br=>{ if(seenI.has(br.id)){ br.id=uid(); fixed=true; } seenI.add(br.id); });
    });
  });
  return fixed;
}
function blankProject(id,name){
  return {id,name,logline:"",genres:[],
    idea:{protagonistType:"",protagonistMbti:"",genre:"",endingType:"",logline:""},
    characters:[blankChar()],
    world:{summary:"",rules:"",era:"",place:"",type:"",regions:"",timeline:"",politics:"",
      factions:"",economy:"",taboo:"",culture:"",language:"",conflict:"",glossary:[]},
    background:{social:"",mood:"",detail:"",customFields:[]},
    event:{main:"",conflict:"",ending:"",name:"",characters:"",agency:"",drive:"",conflictType:"",
      goal:"",obstacleType:"",stakesType:"",stakes:"",choiceType:"",changeTarget:"",
      extraConflict:"",personalConflict:"",innerConflict:"",expectation:"",escalation:"",
      plotKind:"",twist:"",foreshadow:"",settingPressure:"",charDrive:"",organicCheck:"",
      tensionPos:"",episodeRole:"",cliffQuestion:"",
      disaster:"",reaction:"",decision:"",transform:"",nextLink:"",log:[],customFields:[],more:[]},
    plot:Array(12).fill(""),
    tagColors:{},
    plotDoc:{structure:"", sections:[], ideaOverrides:{}},
    writeDoc:{blocks:[], groups:[]},
    planDoc:blankPlanDoc(),
    explore:blankExplore()};
}
/* ===== 📋 기획서 작성 — 기본값/보정 ===== */
function blankPlanDoc(){
  return {date:"", author:"", title:"", genre:"", logline:"", mainReaders:"", length:"",
    material:"", situation:"", characters:"", incident:"", ending:"", intent:"", synopsis:""};
}
function fillPlanDoc(pd){
  const b=blankPlanDoc();
  if(!pd||typeof pd!=="object") return b;
  return Object.assign({}, b, pd);
}
/* writeDoc 기본값 보정 (본문/대사를 공통 하위블록 items로 통합) */
function fillWriteDoc(wd){
  const b={blocks:[], groups:[]};
  if(!wd||typeof wd!=="object") return b;
  const groupIds=new Set((Array.isArray(wd.groups)?wd.groups:[]).map(g=>g&&g.id).filter(Boolean));
  const blocks=(Array.isArray(wd.blocks) ? wd.blocks.map(x=>{
    let items=[];
    if(Array.isArray(x.items)){
      items=x.items.map(it=>({id:it.id||uid(), type:(it.type==="line"?"line":"text"), char:it.char||"", text:it.text||""}));
    }else{ /* 구버전(text + lines) 마이그레이션 */
      if(x.text) items.push({id:uid(), type:"text", char:"", text:x.text});
      if(Array.isArray(x.lines)) x.lines.forEach(l=>items.push({id:l.id||uid(), type:"line", char:l.char||"", text:l.text||""}));
    }
    const groupId=(x.groupId && groupIds.has(x.groupId)) ? x.groupId : "";
    const backgrounds=Array.isArray(x.backgrounds)?x.backgrounds.filter(s=>typeof s==="string"&&s.trim()):[];
    const characters=Array.isArray(x.characters)?x.characters.filter(s=>typeof s==="string"&&s.trim()):[];
    const storyboard=(x.storyboard && typeof x.storyboard==="object" && x.storyboard.key)
      /* 2026-11-18: layers(층 3장의 key)도 함께 보관 — 예전에는 불러올 때마다 빠져서, 다시 열면 층이 한 장으로 합쳐졌다 */
      ? Object.assign({key:String(x.storyboard.key), size:sbNormalizeSize(x.storyboard.size)},
          (x.storyboard.layers && typeof x.storyboard.layers==="object") ? {layers:Object.assign({}, x.storyboard.layers)} : {})
      : null;
    return {id:x.id||uid(), sectionId:x.sectionId||"", fromIdea:x.fromIdea||"", title:x.title||"", items, groupId, backgrounds, characters, storyboard};
  }) : []);
  /* 2026-09-10: 그룹이 "플롯에서 불러온 아이디어 섹션 블럭"으로도 쓰이면서 fromIdea(어느 아이디어에서
     왔는지 — 중복 불러오기 방지용)와 sectionId(어느 플롯 단계에 속하는지 — 칸이 없어도 그 단계에
     상자를 그리기 위함)를 함께 보관한다. 예전 데이터에는 없는 값이라 빈 문자열로 채워진다. */
  const groups=(Array.isArray(wd.groups)?wd.groups:[]).map(g=>({
    id:(g&&g.id)||uid(), name:(g&&g.name)||"그룹",
    fromIdea:(g&&g.fromIdea)||"", sectionId:(g&&g.sectionId)||"",
  }));
  return {blocks, groups};
}
/* plotDoc 기본값 보정 (예전 데이터 안전 처리) */
function fillPlotDoc(pd){
  const b={structure:"", sections:[], ideaOverrides:{}};
  if(!pd||typeof pd!=="object") return b;
  return {
    structure: pd.structure||"",
    sections: Array.isArray(pd.sections)
      ? pd.sections.map(s=>({id:s.id||uid(), name:s.name||"섹션", desc:s.desc||"", ideaIds:Array.isArray(s.ideaIds)?s.ideaIds.slice():[]}))
      : [],
    ideaOverrides: (pd.ideaOverrides && typeof pd.ideaOverrides==="object") ? Object.assign({}, pd.ideaOverrides) : {},
  };
}
/* ===== 작품 하나에 플롯·글쓰기 여러 개 (2026-11-05, 3차) =====
   P.plots=[{id, name, kind:"plot"|"write", srcPlotId, plotDoc, writeDoc}], P.activePlotId = 지금 열린 항목(없으면 null).
   - kind "plot": [플롯 생성] 카드. plotDoc(구조·섹션·아이디어 배치)만 쓴다.
   - kind "write": [글쓰기] 카드. writeDoc(칸)과, 칸이 매달리는 단계 목록(plotDoc.sections — 플롯에서 복사해 온 것)을 쓴다.
     [플롯 불러오기]로 고른 플롯의 단계·아이디어를 복사해 오고(srcPlotId에 기록), 플롯이 없으면 "본문" 단계 하나로 쓴다.
     복사본이라 글쓰기에서 단계를 고쳐도 플롯은 바뀌지 않고, 플롯이 바뀌면 다시 [플롯 불러오기]로 새 아이디어만 더한다.
   - 기존 코드 여러 곳이 P.plotDoc / P.writeDoc을 그대로 쓰므로, "열린 항목"의 데이터는 계속 그 자리에 두고
     목록의 그 항목은 plotDoc/writeDoc을 null로 비워 둔다(같은 데이터를 두 번 저장하지 않기 위함).
   - 카드는 0개여도 된다. 열린 항목이 없으면 activePlotId=null이고 P.plotDoc/P.writeDoc은 빈 값.
   - 1·2차(플롯마다 글쓰기가 딸린 방식, plot/write 플래그)로 저장된 항목은 ensurePlots가 플롯/글쓰기로 나눈다. */
function plotDocHasContent(pd, wd){
  return !!((pd && (pd.structure || (pd.sections||[]).length)) || writeDocHasContent(wd));
}
function writeDocHasContent(wd){ return !!(wd && ((wd.blocks||[]).length || (wd.groups||[]).length)); }
function plotDocIsPlot(pd){
  /* 사용자가 플롯 구조를 고르거나 아이디어를 배치한 흔적 ("custom"은 첨삭 반영 때 자동으로 붙는 값) */
  return !!pd && ((!!pd.structure && pd.structure!=="custom") || (pd.sections||[]).some(s=>(s.ideaIds||[]).length));
}
function deepCopy(o){ return JSON.parse(JSON.stringify(o)); }
/* full=true(불러올 때 fillProject에서)면 항목 데이터까지 다시 보정한다. 평소(화면 그릴 때마다)에는 이미 정리된
   목록 객체를 그대로 둔다 — 새로 만들면 화면이 쥐고 있던 항목 객체가 끊겨 거기에 한 수정이 사라진다. */
function ensurePlots(p, full){
  if(!p || typeof p!=="object") return;
  if(!p.plotDoc) p.plotDoc=fillPlotDoc(null);
  if(!p.writeDoc) p.writeDoc=fillWriteDoc(null);
  if(!full && Array.isArray(p.plots) && p.plots.every(x=>x && typeof x==="object" && x.id && (x.kind==="plot"||x.kind==="write"))){
    const a=p.plots.find(x=>x.id===p.activePlotId);
    if(a ? (!a.plotDoc && !a.writeDoc) : !plotDocHasContent(p.plotDoc, p.writeDoc)){
      if(!a) p.activePlotId=null;
      p.plots.forEach(x=>{
        if(x!==a){ if(!x.plotDoc) x.plotDoc=fillPlotDoc(null); if(!x.writeDoc) x.writeDoc=fillWriteDoc(null); }
        if(typeof x.srcPlotId!=="string") x.srcPlotId="";
        if(typeof x.name!=="string"||!x.name) x.name=x.kind==="plot"?"플롯":"글쓰기";
      });
      return;
    }
  }
  const list=(Array.isArray(p.plots)?p.plots:[]).filter(x=>x && typeof x==="object").map(x=>({
    id:x.id||uid(), name:(typeof x.name==="string"&&x.name)||"", kind:(x.kind==="plot"||x.kind==="write")?x.kind:"",
    srcPlotId:typeof x.srcPlotId==="string"?x.srcPlotId:"", oldPlot:x.plot, oldWrite:x.write,
    plotDoc: x.plotDoc ? fillPlotDoc(x.plotDoc) : null,
    writeDoc: x.writeDoc ? fillWriteDoc(x.writeDoc) : null,
  }));
  let act=list.find(x=>x.id===p.activePlotId)||null;
  if(act){
    /* 열린 항목에 데이터가 남아 있으면(비정상) P 쪽이 비어 있을 때만 꺼내 쓴다 */
    if(act.plotDoc){ if(!(p.plotDoc.sections||[]).length) p.plotDoc=act.plotDoc; act.plotDoc=null; }
    if(act.writeDoc){ if(!(p.writeDoc.blocks||[]).length) p.writeDoc=act.writeDoc; act.writeDoc=null; }
  }else if(plotDocHasContent(p.plotDoc, p.writeDoc)){
    /* 예전 작품(플롯 1개 시절)이거나, 열린 항목 없이 P.plotDoc/P.writeDoc에 내용이 생긴 경우 — 그 내용을 담는 항목 */
    act={id:uid(), name:"", kind:"", srcPlotId:"", oldPlot:plotDocIsPlot(p.plotDoc), oldWrite:true, plotDoc:null, writeDoc:null};
    list.unshift(act); p.activePlotId=act.id;
  }else{
    p.activePlotId=null;
  }
  list.forEach(x=>{ if(x!==act){ if(!x.plotDoc) x.plotDoc=fillPlotDoc(null); if(!x.writeDoc) x.writeDoc=fillWriteDoc(null); } });
  /* 1·2차 항목 → 플롯/글쓰기로 나누기 */
  const out=[];
  list.forEach(x=>{
    if(!x.kind){
      const pd=x===act?p.plotDoc:x.plotDoc, wd=x===act?p.writeDoc:x.writeDoc;
      const plotLike=x.oldPlot!==false, writeLike=x.oldWrite!==false && writeDocHasContent(wd);
      if(plotLike && writeLike){
        /* 플롯 + 그 플롯으로 쓴 글 → 플롯 카드(복사본)와 글쓰기 카드로 나눈다. 글쓰기 쪽이 원래 id·데이터를 갖는다 */
        const pe={id:uid(), name:x.name||"", kind:"plot", srcPlotId:"", plotDoc:deepCopy(pd), writeDoc:fillWriteDoc(null)};
        out.push(pe);
        x.kind="write"; x.srcPlotId=pe.id;
      }else if(writeLike || x.oldPlot===false){ x.kind="write"; }
      else{ x.kind="plot"; }
    }
    out.push(x);
  });
  /* 이름이 없던 항목(예전 작품 자동 이전)에 번호 붙이기 */
  ["plot","write"].forEach(k=>{
    let n=0;
    out.forEach(x=>{ if(x.kind!==k) return; n++; if(!x.name) x.name=`${k==="plot"?"플롯":"글쓰기"} ${n}`; });
  });
  p.plots=out.map(x=>({id:x.id, name:x.name, kind:x.kind, srcPlotId:x.srcPlotId||"", plotDoc:x.plotDoc, writeDoc:x.writeDoc}));
}
/* 항목의 실제 데이터 (열린 항목이면 P.plotDoc/P.writeDoc) */
function plotDataOf(pl){
  if(pl.id===P.activePlotId) return {plotDoc:P.plotDoc, writeDoc:P.writeDoc};
  return {plotDoc:pl.plotDoc||fillPlotDoc(null), writeDoc:pl.writeDoc||fillWriteDoc(null)};
}
function activePlot(){ ensurePlots(P); return P.plots.find(x=>x.id===P.activePlotId)||null; }
function plotEntries(){ ensurePlots(P); return P.plots.filter(x=>x.kind==="plot"); }
function writeEntries(){ ensurePlots(P); return P.plots.filter(x=>x.kind==="write"); }
/* 열린 항목을 목록에 넣고 닫는다 (열린 항목이 없는 상태로) */
function stashActivePlot(){
  const cur=P.plots.find(x=>x.id===P.activePlotId);
  if(cur){ cur.plotDoc=P.plotDoc; cur.writeDoc=P.writeDoc; }
  P.plotDoc=fillPlotDoc(null); P.writeDoc=fillWriteDoc(null); P.activePlotId=null;
}
function selectPlot(id){
  ensurePlots(P);
  if(id===P.activePlotId) return;
  const next=P.plots.find(x=>x.id===id);
  if(!next) return;
  stashActivePlot();
  P.plotDoc=next.plotDoc||fillPlotDoc(null); P.writeDoc=next.writeDoc||fillWriteDoc(null);
  next.plotDoc=null; next.writeDoc=null;
  P.activePlotId=id;
  plotPickerFor=null; plotCollapsed.clear();
  writeSelectMode=false; writeSelectedIds.clear(); writeCutMode=false; writeSelAnchor=null;
  save({touch:false});
}
function newEntry(kind, name){
  ensurePlots(P);
  const pd=fillPlotDoc(null);
  if(kind==="write") pd.sections=[{id:uid(), name:"본문", desc:"", ideaIds:[]}];
  const e={id:uid(), name, kind, srcPlotId:"", plotDoc:pd, writeDoc:fillWriteDoc(null)};
  P.plots.push(e);
  return e;
}
/* 새 플롯 — [플롯 생성]에서 */
/* 기본 이름 — 이미 쓰인 번호는 건너뛴다 */
function nextEntryNo(kind, prefix){
  ensurePlots(P);
  const used=new Set(P.plots.filter(x=>x.kind===kind).map(x=>x.name));
  let n=P.plots.filter(x=>x.kind===kind).length+1;
  while(used.has(prefix+" "+n)) n++;
  return n;
}
function addPlot(){
  const n=nextEntryNo("plot","플롯");
  const name=prompt("새 플롯 이름:", `플롯 ${n}`); if(name===null) return null;
  const e=newEntry("plot", name.trim()||`플롯 ${n}`);
  selectPlot(e.id); save();
  return e;
}
/* 새 글쓰기 — [글쓰기]에서. 플롯 없이 "본문" 단계 하나로 바로 쓸 수 있다 */
function addWriting(){
  const n=nextEntryNo("write","글쓰기");
  const name=prompt("새 글쓰기 이름:", `글쓰기 ${n}`); if(name===null) return null;
  const e=newEntry("write", name.trim()||`글쓰기 ${n}`);
  selectPlot(e.id); save();
  return e;
}
function renamePlot(id){
  const pl=(P.plots||[]).find(x=>x.id===id); if(!pl) return;
  const name=prompt("이름 변경:", pl.name); if(name===null) return;
  pl.name=name.trim()||pl.name; save(); render();
}
function deletePlot(id){
  ensurePlots(P);
  const pl=P.plots.find(x=>x.id===id); if(!pl) return;
  const msg = pl.kind==="plot"
    ? `'${pl.name}' 플롯을 삭제할까요?\n(이 플롯을 불러와 쓴 글쓰기와 아이디어 원본은 그대로 남습니다.)`
    : `'${pl.name}' 글쓰기를 삭제할까요?\n쓴 글이 모두 지워집니다. (불러온 플롯은 [플롯 생성]에 그대로 남습니다.)`;
  if(!confirm(msg)) return;
  if(id===P.activePlotId) stashActivePlot();
  P.plots=P.plots.filter(x=>x.id!==id);
  if(plotCompareId===id) plotCompareId=null;
  save(); render();
}
/* 열린 항목이 kind가 아니면 새 항목을 만들어 연다 — 첨삭 반영처럼 "어느 플롯/글쓰기에 넣을지" 정해지지 않은 경우용 */
function ensureActiveKind(kind){
  const a=activePlot();
  if(a && a.kind===kind) return a;
  const e=newEntry(kind, kind==="plot"?"첨삭 반영 플롯":"첨삭 반영 글쓰기");
  if(kind==="write") e.plotDoc.sections=[];   // 첨삭 반영(ensureWriteSections)이 제출물의 단계로 채운다
  selectPlot(e.id);
  return e;
}
/* 플롯 → 지금 열린 글쓰기로 불러오기: 플롯의 단계(섹션)와 아이디어 배치를 글쓰기 쪽 단계 목록에 복사(같은 id나 이름의
   단계는 합치고, 없는 단계는 뒤에 추가)한 뒤, 아직 불러오지 않은 아이디어를 섹션 블럭(그룹)으로 만든다.
   비어 있는 기본 "본문" 단계는 플롯 단계로 대체한다. 새로 만든 섹션 블럭 수를 돌려준다(-1: 불러올 수 없음). */
function applyPlotToWriting(plotId){
  const src=P.plots.find(x=>x.id===plotId && x.kind==="plot"); const cur=activePlot();
  if(!src || !cur || cur.kind!=="write") return -1;
  const spd=plotDataOf(src).plotDoc, pd=P.plotDoc, wd=P.writeDoc;
  if(!Array.isArray(pd.sections)) pd.sections=[];
  const usedSec=id=>(wd.blocks||[]).some(b=>b.sectionId===id)||(wd.groups||[]).some(g=>g.sectionId===id);
  if((spd.sections||[]).length)
    pd.sections=pd.sections.filter(s=>!(s.name==="본문" && !s.desc && !(s.ideaIds||[]).length && !usedSec(s.id)));
  (spd.sections||[]).forEach(ss=>{
    let ws=pd.sections.find(s=>s.id===ss.id) || pd.sections.find(s=>s.name===ss.name);
    if(!ws){
      ws={id:ss.id, name:ss.name, desc:ss.desc||"", ideaIds:[]};
      pd.sections.push(ws);
    }
    if(!Array.isArray(ws.ideaIds)) ws.ideaIds=[];
    (ss.ideaIds||[]).forEach(id=>{ if(!ws.ideaIds.includes(id)) ws.ideaIds.push(id); });
  });
  if(!pd.sections.length) pd.sections.push({id:uid(), name:"본문", desc:"", ideaIds:[]});
  pd.ideaOverrides=Object.assign({}, pd.ideaOverrides||{}, spd.ideaOverrides||{});
  if(spd.structure) pd.structure=spd.structure;
  cur.srcPlotId=src.id;
  const existing=loadedIdeaIds(); let added=0;
  pd.sections.forEach(sec=>(sec.ideaIds||[]).forEach(id=>{
    if(existing.has(id) || !findIdea(id)) return;
    createIdeaGroup(sec, id); existing.add(id); added++;
  }));
  save();
  return added;
}
/* 작품 전체의 글쓰기 칸 수 (메인 화면 작품 카드용) */
function projectWriteBlockCount(p){
  let n=((p.writeDoc&&p.writeDoc.blocks)||[]).length;  // 열린 항목(또는 예전 작품)
  (Array.isArray(p.plots)?p.plots:[]).forEach(pl=>{ if(pl.id!==p.activePlotId) n+=((pl.writeDoc&&pl.writeDoc.blocks)||[]).length; });
  return n;
}
function blankChar(){
  return {id:uid(), name:"",role:"영웅",age:"",gender:"",job:"",mbti:"",enneagram:"",goal:"",flaw:"",strength:"",arc:"",arcType:"",desc:"", relationships:[], image:"",
    parentsInfo:"", familyRelations:"", affiliation:"", arcBefore:"", arcDuring:"", arcAfter:"",
    /* 2026-09-14: 역할의 변화 — [{id, role, note}] 조력자였다가 적대자가 되는 식의 변화를 순서대로 */
    roleArcs:[],
    /* 2026-09-14: 외모 세부 항목 (기존 appearance는 "전체 인상/기타"로 계속 사용) */
    apHeight:"", apFace:"", apEyes:"", apHair:"", apSkin:"", apOutfit:"", apMark:"",
    appearance:"", speechHabit:"", charmPoint:"", secret:"", backstory:"", likes:"", dislikes:"", dialogueSample:"", customFields:[]};
}
function currentProject(){
  return DB.projects.find(p=>p.id===DB.current)||DB.projects[0];
}

/* ===== 프로젝트 UI (상단 탭 + "다른 작품 열기" select) =====
   탭의 ×는 작품을 지우지 않고 화면(탭)에서만 뺀다 — DB.openIds에서 id만 제거,
   DB.projects는 그대로 두어 select("다른 작품 열기")로 언제든 다시 열 수 있다. */
function refreshProjSelect(){
  const sel=document.getElementById("projSelect");
  sel.innerHTML=`<option value="" disabled selected hidden>다른 작품 열기…</option>`;
  DB.projects.forEach(p=>{
    const o=document.createElement("option");
    o.value=p.id; o.textContent=(DB.openIds.includes(p.id)?"":"◦ ")+p.name;
    sel.appendChild(o);
  });

  const wrap=document.getElementById("projTabs");
  wrap.innerHTML="";
  DB.projects.filter(p=>DB.openIds.includes(p.id)).forEach(p=>{
    const tab=document.createElement("div");
    tab.className="ptab"+(p.id===DB.current?" active":"");
    tab.title=p.name;
    const dot=document.createElement("span"); dot.className="ptab-dot"; dot.dataset.pid=p.id;
    tab.appendChild(dot);
    const label=document.createElement("span"); label.className="ptab-label"; label.textContent=p.name;
    tab.appendChild(label);
    const close=document.createElement("button"); close.type="button"; close.className="ptab-close";
    close.title="닫기 (삭제 아님)"; close.innerHTML=ICONS.close;
    close.onclick=e=>{ e.stopPropagation(); closeProjTab(p.id); };
    tab.appendChild(close);
    tab.onclick=()=>{ if(p.id!==DB.current) switchProject(p.id); };
    wrap.appendChild(tab);
  });
  updateAllTabDots();
}
function switchProject(id){
  plotEditOpen=false; writeEditOpen=false;  // 다른 작품으로 가면 플롯/글쓰기는 카드 목록부터
  DB.current=id; P=currentProject(); resetUndoHistory(); save({touch:false}); refreshProjSelect(); render();
}
function openProjectTab(id){
  if(!DB.openIds.includes(id)) DB.openIds.push(id);
  switchProject(id);
}
function closeProjTab(id){
  if(DB.openIds.length<=1){ alert("마지막 탭입니다. 다른 작품을 먼저 열어주세요."); return; }
  DB.openIds=DB.openIds.filter(x=>x!==id);
  if(DB.current===id){ DB.current=DB.openIds[DB.openIds.length-1]; P=currentProject(); resetUndoHistory(); }
  save({touch:false}); refreshProjSelect(); render();
}
document.getElementById("projSelect").onchange=e=>{
  const id=e.target.value; e.target.value="";
  if(id) openProjectTab(id);
};
/* 새 작품 만들기 — 상단 [새 작품] 버튼과 메인 화면의 + 카드가 함께 쓴다. 만들었으면 true */
function createNewProject(){
  const name=prompt("새 작품 이름:","제목 없음"); if(name===null)return false;
  const id=uid(); DB.projects.push(blankProject(id,name||"제목 없음"));
  DB.openIds.push(id);
  /* (2026-09-08) 작품 생성은 디바운스 없이 즉시 서버 저장 — 만든 직후 창을 닫아도 서버에 남도록 */
  DB.current=id; P=currentProject(); resetUndoHistory(); forceSaveNow(); refreshProjSelect(); render();
  return true;
}
document.getElementById("newProjBtn").onclick=()=>createNewProject();
document.getElementById("renameProjBtn").onclick=()=>{
  const name=prompt("작품 이름 변경:",P.name); if(name===null)return;
  P.name=name||P.name; forceSaveNow(); refreshProjSelect();
};
/* 작품 삭제 — 상단 [삭제] 버튼(지금 작품)과 메인 화면 카드의 삭제 버튼이 함께 쓴다. 삭제했으면 true */
function deleteProject(id){
  const target=DB.projects.find(p=>p.id===id); if(!target) return false;
  if(DB.projects.length<=1){alert("최소 1개의 작품은 있어야 합니다.");return false;}
  if(!confirm(`'${target.name}'을(를) 삭제할까요? 되돌릴 수 없습니다.`))return false;
  DB.projects=DB.projects.filter(p=>p.id!==id);
  DB.openIds=DB.openIds.filter(x=>x!==id);
  if(DB.modTimes) delete DB.modTimes[id];
  if(!DB.openIds.length) DB.openIds=[DB.projects[0].id];
  /* 다른 작품을 지웠으면 보던 작품은 그대로 둔다 */
  if(DB.current===id){ DB.current=DB.openIds[0]; P=currentProject(); resetUndoHistory(); }
  /* 삭제는 지금 작품의 내용 수정이 아니므로 수정 시각을 건드리지 않는다 */
  save({touch:false});
  if(typeof forceSaveToServer==="function") forceSaveToServer();
  refreshProjSelect(); render();
  return true;
}
document.getElementById("delProjBtn").onclick=()=>deleteProject(P.id);

/* ===== 실행취소/다시실행 버튼 + 단축키 (Ctrl/Cmd+S 즉시저장, +Z 실행취소, +Shift+Z 또는 +Y 다시실행) ===== */
document.getElementById("undoBtn").onclick=doUndo;
document.getElementById("redoBtn").onclick=doRedo;
/* 즉시 저장 — 로컬 저장 + (가능하면) 0.6초 디바운스를 건너뛰고 바로 서버 저장.
   (2026-09-08) 예전엔 save()와 따로 로컬 저장을 해서 계정 태그(LS_OWNER_KEY)가 빠졌었다.
   이제 save()를 그대로 호출한 뒤 예약된 서버 저장만 앞당긴다. */
function forceSaveNow(){
  save();
  if(typeof forceSaveToServer==="function") forceSaveToServer();
}
window.addEventListener("keydown", e=>{
  if(!(e.ctrlKey||e.metaKey)) return;
  const k=e.key.toLowerCase();
  /* 그리기 화면이 열려 있으면 Ctrl+Z는 프로젝트 되돌리기(이전 화면으로 넘어감)가 아니라
     그림의 직전 획/지우기만 되돌린다 (2026-09-14) */
  const ed=activeDrawEditor;
  if(k==="s"){ e.preventDefault(); forceSaveNow(); }
  else if(k==="z" && !e.shiftKey){
    e.preventDefault();
    if(ed) ed.undo(); else doUndo();
  }
  else if((k==="z" && e.shiftKey) || k==="y"){
    e.preventDefault();
    if(ed) ed.redo(); else doRedo();
  }
});

/* 상단 툴바 — 저장 / 불러오기 / 내보내기 */
document.getElementById("manualSaveBtn").onclick=()=>forceSaveNow();
document.getElementById("topImportBtn").onclick=()=>document.getElementById("topImportInput").click();
document.getElementById("topImportInput").onchange=e=>importStory(e);
const topExportBtn=document.getElementById("topExportBtn");
const topExportMenu=document.getElementById("topExportMenu");
/* 상단바가 overflow-x:auto라 세로로 넘치는 내용은 잘리므로, 열 때마다 body로 옮겨 position:fixed로 좌표를 직접 계산 (user-menu와 동일 패턴) */
function toggleExportMenu(forceHide){
  const hide=forceHide===true || !topExportMenu.hidden;
  if(!hide){
    document.body.appendChild(topExportMenu);
    const r=topExportBtn.getBoundingClientRect();
    let top=r.bottom+6;
    const menuH=200;
    if(top+menuH>window.innerHeight) top=r.top-6-menuH;
    topExportMenu.style.top=top+"px";
    topExportMenu.style.left=r.left+"px";
  }
  topExportMenu.hidden=hide;
}
topExportBtn.onclick=e=>{ e.stopPropagation(); toggleExportMenu(); };
document.getElementById("topExportPlan").onclick=()=>{ topExportMenu.hidden=true; exportPlan(); };
document.getElementById("topExportScript").onclick=()=>{ topExportMenu.hidden=true; exportScript(); };
document.getElementById("topExportDialogue").onclick=()=>{ topExportMenu.hidden=true; exportDialogueOnly(); };
document.getElementById("topExportSetting").onclick=()=>{ topExportMenu.hidden=true; exportSettingsPdf(); };
document.getElementById("topExportStoryboard").onclick=()=>{ topExportMenu.hidden=true; exportStoryboardPdf(); };
document.getElementById("topExportStoryboardJpg").onclick=(e)=>{ topExportMenu.hidden=true; exportStoryboardJpg(e.currentTarget); };
document.getElementById("topExportStory").onclick=()=>{ topExportMenu.hidden=true; exportStory(); };

/* 모바일 전용 "더보기" 롤링 메뉴 — 새 작품/저장/불러오기/내보내기를 하나로 묶음.
   버튼 자체는 그대로 두고(mb-more-group 안으로 이동), 모바일 폭에서만 CSS로 드롭다운처럼 보이게 함 */
document.getElementById("mbMoreBtn").onclick=e=>{ e.stopPropagation(); document.body.classList.toggle("mb-more-open"); };
document.addEventListener("click", ()=>{ toggleExportMenu(true); document.body.classList.remove("mb-more-open"); });

/* ===== 탭 ===== */
const TAB_KEY = "storyhelper_activeTab";
/* 2026-10-28: 새로 접속하면 메인 화면(홈)부터, 새로고침(또는 뒤로/앞으로 가기로 다시 불러온 경우)이면
   TAB_KEY에 기억해 둔 마지막 탭을 보여준다 */
const TAB_NAMES = [...document.querySelectorAll(".tab")].map(t=>t.dataset.tab);
let activeTab = (function(){
  let navType="";
  try{ navType=(performance.getEntriesByType("navigation")[0]||{}).type||""; }catch(e){}
  if(navType!=="reload" && navType!=="back_forward") return "home";
  const saved = localStorage.getItem(TAB_KEY);
  return TAB_NAMES.includes(saved) ? saved : "home";
})();
document.querySelectorAll(".tab").forEach(t=>{
  t.classList.toggle("active", t.dataset.tab===activeTab);
  t.onclick=()=>{
    document.querySelectorAll(".tab").forEach(x=>x.classList.remove("active"));
    /* 2026-11-05: 메뉴에서 [플롯 생성]/[글쓰기]를 누르면 항상 플롯 카드 목록부터 */
    if(t.dataset.tab==="plot") plotEditOpen=false;
    if(t.dataset.tab==="write") writeEditOpen=false;
    /* 2026-11-17: [수업 관리] ↔ [과제 관리]는 제출함·첨삭 화면 상태를 같이 쓰므로, 서로 옮겨갈 때는 목록부터 */
    if((t.dataset.tab==="profAssignHub"||t.dataset.tab==="profClasses") && t.dataset.tab!==activeTab){
      profAssignFolderId=null; profReviewId=null; profReviewVersion=null;
    }
    t.classList.add("active"); activeTab=t.dataset.tab; localStorage.setItem(TAB_KEY, activeTab); render();
    window.scrollTo(0,0);
    document.body.classList.remove("mobile-nav-open"); /* 모바일: 메뉴 선택 시 서랍 자동 닫힘 */
  };
});
/* 상단 로고(스토리 가이드)를 누르면 메인 화면으로 */
document.querySelector(".topbar h1").onclick=()=>{ forceTab("home"); render(); window.scrollTo(0,0); };

/* 입력 바인딩 헬퍼 */
function bind(el,obj,key){
  el.value=obj[key]||"";
  el.oninput=()=>{ obj[key]=el.value; save(); };
}

/* 사용자 정의 항목(커스텀 필드) — 캐릭터/배경/사건 설정 페이지 공통.
   target.customFields = [{id,label,value}] 배열을 용어사전(설정 관리)과 같은 카드 UI로 보여준다. */
function renderCustomFieldList(listEl, target){
  listEl.innerHTML="";
  if(!Array.isArray(target.customFields)) target.customFields=[];
  if(!target.customFields.length){
    listEl.innerHTML='<p class="hint" style="margin:0 0 10px">아직 추가한 항목이 없습니다.</p>';
    return;
  }
  target.customFields.forEach((f,i)=>{
    const box=document.createElement("div"); box.className="plan-block wv-term";
    box.innerHTML=`<div class="wv-term-head">
        <input type="text" class="wv-term-name custom-field-label" placeholder="항목 이름 (예: 취미)" value="${esc(f.label||"")}">
        <button type="button" class="chip-x" title="삭제">${ICONS.close}</button>
      </div>
      <textarea class="custom-field-value" placeholder="내용">${esc(f.value||"")}</textarea>`;
    const labelEl=box.querySelector(".custom-field-label");
    const valueEl=box.querySelector(".custom-field-value");
    labelEl.oninput=()=>{ f.label=labelEl.value; save(); };
    valueEl.oninput=()=>{ f.value=valueEl.value; save(); };
    box.querySelector(".chip-x").onclick=()=>{
      if(!confirm("이 항목을 삭제할까요?")) return;
      target.customFields.splice(i,1); save(); renderCustomFieldList(listEl, target);
    };
    listEl.appendChild(box);
  });
}
/* 위 렌더러 + "항목 추가" 버튼을 한 번에 연결 */
function wireCustomFields(container, listSelector, addBtnSelector, target){
  if(!Array.isArray(target.customFields)) target.customFields=[];
  const listEl=container.querySelector(listSelector);
  renderCustomFieldList(listEl, target);
  container.querySelector(addBtnSelector).onclick=()=>{
    target.customFields.push({id:uid(), label:"", value:""});
    save(); renderCustomFieldList(listEl, target);
  };
}

/* 옵션 버튼 그룹 (단일선택) */
function optGroup(container, options, obj, key){
  options.forEach(v=>{
    const b=document.createElement("button");
    b.className="opt-btn"+(obj[key]===v?" on":"");
    b.textContent=v;
    b.onclick=()=>{ obj[key]=v; save(); container.querySelectorAll(".opt-btn").forEach(x=>x.classList.remove("on")); b.classList.add("on"); };
    container.appendChild(b);
  });
}

/* ===== 렌더 ===== */
const app=document.getElementById("app");
/* 작업 영역에서는 브라우저 기본 우클릭 메뉴 대신 자체 메뉴만 사용 */
app.addEventListener("contextmenu", e=>{ e.preventDefault(); });
function render(){
  try{
    /* 그리기 페이지가 열려 있으면 다른 탭 대신 이 페이지를 보여준다.
       이미 떠 있으면 다시 만들지 않는다 — 서버에서 작품을 다시 불러올 때도 render()가 불리는데,
       그때 캔버스를 새로 만들면 그리던 그림이 사라지기 때문(2026-09-14) */
    if(drawPage){
      if(!app.querySelector(".draw-page")){ app.innerHTML=""; app.classList.add("wide","draw-open"); drawPage.build(app); }
      return;
    }
    app.classList.remove("draw-open");
    refreshProjSelect();
    app.innerHTML="";
    profAutoStop();  // 2026-09-15: 화면이 바뀌면 과제 관리 자동 새로고침 타이머를 끈다(그 화면이 다시 켠다)
    // 2026-08-20: 캐릭터 탭은 상세 편집 화면(charDetailFor 있음)일 때만 넓게 표시됐는데,
    // 갤러리·관계도 화면도 배경/사건 설정과 같은 mountWithPlanViewer(좌우 분할) 레이아웃을 쓰므로
    // 항상 넓게 표시하도록 통일함(예전엔 갤러리·관계도가 좁게 눌려 보이는 문제가 있었음).
    app.classList.toggle("wide", activeTab==="home"||activeTab==="admin"||(activeTab==="plot" && plotEditOpen && !feedbackPage && P && !!plotCompareTarget())||activeTab==="write"||activeTab==="storyboard"||activeTab==="background"||activeTab==="event"||activeTab==="character"
      ||(activeTab==="practice" && (practiceFor==="buildup"||practiceFor==="cliche"||practiceFor==="romance"||practiceFor==="twist") && !feedbackPage)
      /* 2026-11-15: 첨삭 화면(교수)·피드백 상세(학생)는 왼쪽 원본 / 오른쪽 피드백 두 열이라 넓게 */
      ||((activeTab==="profClasses"||activeTab==="profAssignHub") && !!profReviewId)||(!!feedbackPage && feedbackPage.mode==="detail"));  // 실습 화면: 오른쪽에 예시 패널
    if(!P) P=currentProject();
    if(!Array.isArray(DB.ideaBlocks)) DB.ideaBlocks=[]; // 계정 단위 아이디어 저장소(과제 3) 방어적 초기화
    if(!P.idea) P.idea={protagonistType:"",protagonistMbti:"",genre:"",endingType:"",logline:""};
    if(!P.explore) P.explore=blankExplore();
    if(!P.planDoc) P.planDoc=blankPlanDoc();
    const renderers={home:rHome, idea:rIdea, explore:rExplore, plan:rPlan, character:rChar, background:rBg,
      event:rEvent, plot:rPlot, write:rWrite, storyboard:rStoryboard, admin:rAdmin,
      profClasses:rProfClasses, profAssignHub:rProfAssignHub, profMaterials:rProfMaterials, classBoard:rClassBoard, rpgGame:rRpgGame, sampleData:rSampleData, learn:rLearn, practice:rPractice, fileAssign:rFileAssign};
    (renderers[activeTab]||rIdea)();
    /* 저장된 긴 글이 있는 textarea들을 화면에 그린 직후 내용에 맞춰 높이를 맞춤(스크롤 대신 자동으로 늘어나게).
       숨겨진(접힌) 상태인 textarea는 높이를 잴 수 없으니 건너뜀 */
    app.querySelectorAll("textarea").forEach(ta=>{ if(ta.offsetParent!==null) autoGrowTextarea(ta); });
    navSync();
  }catch(e){
    console.error("렌더링 오류:", e);
    app.innerHTML='<div class="card"><h2>문제가 발생했습니다</h2>'
      +'<p class="hint">데이터를 불러오는 중 오류가 발생했습니다. 아래 버튼으로 저장 데이터를 초기화할 수 있습니다 (다른 작품은 유지됩니다).</p>'
      +'<button class="btn danger" id="resetProjBtn">이 작품 초기화</button></div>';
    const rb=document.getElementById("resetProjBtn");
    if(rb) rb.onclick=()=>{
      const i=DB.projects.findIndex(x=>x.id===P.id);
      const fresh=blankProject(P.id,P.name);
      if(i>=0) DB.projects[i]=fresh; else DB.projects.push(fresh);
      P=fresh; resetUndoHistory(); save(); render();
    };
  }
}

/* ===== 🏠 메인 화면 (2026-10-28) =====
   내 작품을 카드로 보여준다. 맨 왼쪽은 [+ 새 작품] 카드, 그 뒤로 마지막 수정이 최근인 작품부터.
   카드를 누르면 그 작품을 열고 아이디어 수집 화면으로 간다. */
function homeTimeLabel(ms){
  if(!ms) return "";
  const diff=Date.now()-ms, min=Math.floor(diff/60000);
  if(min<1) return "방금 수정";
  if(min<60) return `${min}분 전 수정`;
  const hr=Math.floor(min/60);
  if(hr<24) return `${hr}시간 전 수정`;
  const day=Math.floor(hr/24);
  if(day<7) return `${day}일 전 수정`;
  const d=new Date(ms);
  return `${d.getFullYear()}. ${d.getMonth()+1}. ${d.getDate()}. 수정`;
}
function homeOpenProject(id){
  openProjectTab(id);
  forceTab("idea"); render(); window.scrollTo(0,0);
}
function rHome(){
  const c=document.createElement("div");
  c.innerHTML=`<div class="card"><h2>${ICONS.book} 내 작품</h2>
    <p class="hint">최근에 수정한 작품부터 보여줍니다. 카드를 누르면 작품이 열립니다.</p>
    <div class="home-grid"></div></div>`;
  app.appendChild(c);
  const grid=c.querySelector(".home-grid");

  const add=document.createElement("button"); add.type="button"; add.className="home-card home-card-new";
  add.title="새 작품 만들기";
  add.innerHTML=`<span class="home-card-plus">${ICONS.plus}</span><span class="home-card-new-label">새 작품</span>`;
  add.onclick=()=>{ if(createNewProject()){ forceTab("idea"); render(); window.scrollTo(0,0); } };
  grid.appendChild(add);

  const list=DB.projects.map(p=>({p, t:projModTime(p)})).sort((a,b)=>b.t-a.t);
  list.forEach(({p,t})=>{
    /* 카드(버튼) 안에 버튼을 넣을 수 없으므로, 감싸는 칸에 카드와 삭제 버튼을 나란히 둔다 */
    const wrap=document.createElement("div"); wrap.className="home-card-wrap";
    const card=document.createElement("button"); card.type="button";
    card.className="home-card"+(p.id===DB.current?" current":"");
    card.title=p.name;
    const logline=(p.planDoc&&p.planDoc.logline)||p.logline||(p.idea&&p.idea.logline)||"";
    const genres=(Array.isArray(p.genres)&&p.genres.length) ? p.genres : ((p.planDoc&&p.planDoc.genre) ? [p.planDoc.genre] : []);
    const chars=(p.characters||[]).filter(ch=>(ch.name||"").trim()).length;
    const blocks=projectWriteBlockCount(p);
    const stats=[chars?`캐릭터 ${chars}`:"", blocks?`글 ${blocks}칸`:""].filter(Boolean).join(" · ");
    card.innerHTML=`<div class="home-card-cover"><span>${esc((p.name||"?").trim().charAt(0)||"?")}</span>
        ${p.isSampleProject?'<em class="home-card-badge">샘플</em>':""}</div>
      <div class="home-card-body">
        <div class="home-card-title">${esc(p.name||"제목 없음")}</div>
        <div class="home-card-logline">${logline?esc(logline):'<span class="home-card-empty">로그라인 없음</span>'}</div>
        ${genres.length?`<div class="home-card-genres">${genres.slice(0,3).map(g=>`<span>${esc(g)}</span>`).join("")}</div>`:""}
        <div class="home-card-meta"><span>${esc(homeTimeLabel(t))}</span>${stats?`<span>${esc(stats)}</span>`:""}</div>
      </div>`;
    card.onclick=()=>homeOpenProject(p.id);
    const del=document.createElement("button"); del.type="button"; del.className="home-card-del";
    del.title="작품 삭제"; del.setAttribute("aria-label", `'${p.name}' 삭제`); del.innerHTML=ICONS.trash;
    del.onclick=()=>deleteProject(p.id);
    wrap.append(card, del);
    grid.appendChild(wrap);
  });
}

/* ===== 📚 학습 (스토리텔링 구성요소 & 로그라인 설계 카드) ===== */
let learnDetailFor=null; // "섹션id:카드index" 형태로 상세 페이지가 열린 카드

function rLearn(){
  if(learnDetailFor){
    const [sid, idxStr]=learnDetailFor.split(":");
    const sec=(typeof LEARN_SECTIONS!=="undefined"?LEARN_SECTIONS:[]).find(s=>s.id===sid);
    const card=sec && sec.cards[Number(idxStr)];
    if(sec && card){ app.appendChild(learnDetailPage(sec, card)); return; }
    learnDetailFor=null;
  }
  const c=document.createElement("div");
  c.innerHTML=`<div class="card"><h2>${ICONS.book} 스토리텔링 학습</h2>
    <p class="hint">웹툰 스토리텔링의 핵심 구성요소와 로그라인 설계 재료를 주제별 카드로 정리했습니다. 카드를 클릭하면 자세한 설명을 볼 수 있습니다.</p>
    <div id="learnBody"></div></div>`;
  app.appendChild(c);
  const body=c.querySelector("#learnBody");
  const sections=typeof LEARN_SECTIONS!=="undefined"?LEARN_SECTIONS:[];
  sections.forEach(sec=>{
    const secWrap=document.createElement("div"); secWrap.className="learn-section";
    secWrap.innerHTML=`<h3 class="learn-section-title">${esc(sec.title)}</h3>
      <p class="hint">${esc(sec.desc||"")}</p>
      ${sec.intro?`<div class="learn-formula">${esc(sec.intro)}</div>`:""}
      <div class="learn-grid"></div>`;
    const grid=secWrap.querySelector(".learn-grid");
    sec.cards.forEach((card,idx)=>grid.appendChild(learnCardMini(sec,card,idx)));
    body.appendChild(secWrap);
  });
}
/* 학습 카드 미리보기(요약) — 클릭 시 상세 페이지로 이동 */
function learnCardMini(sec,card,idx){
  const d=document.createElement("div"); d.className="learn-card-mini";
  const count=(card.rows&&card.rows.length)||(card.bullets&&card.bullets.length)||0;
  d.innerHTML=`<div class="learn-card-num">${esc(card.num)}</div>
    <div class="learn-card-title">${esc(card.title)}</div>
    <div class="learn-card-summary">${esc(card.summary||"")}</div>
    ${count?`<div class="learn-card-count">${count}개 항목</div>`:""}`;
  d.onclick=()=>{ learnDetailFor=`${sec.id}:${idx}`; render(); window.scrollTo(0,0); };
  return d;
}
/* 학습 카드 상세 페이지 — 표/목록/참고 메모를 그대로 보여준다 */
function learnDetailPage(sec,card){
  const wrap=document.createElement("div"); wrap.className="card learn-detail-page";
  const top=document.createElement("div"); top.className="char-detail-top";
  const backBtn=document.createElement("button"); backBtn.type="button"; backBtn.className="btn ghost sm"; backBtn.textContent="← 목록으로";
  backBtn.onclick=()=>{ learnDetailFor=null; render(); window.scrollTo(0,0); };
  const ttl=document.createElement("h2"); ttl.textContent=`${card.num} ${card.title}`;
  top.append(backBtn, ttl);
  wrap.appendChild(top);

  const body=document.createElement("div"); body.className="learn-detail-body";
  let html="";
  if(card.rows&&card.rows.length){
    html+=`<table class="learn-table"><tbody>`
      +card.rows.map(r=>`<tr><th>${esc(r[0])}</th><td>${esc(r[1])}</td></tr>`).join("")
      +`</tbody></table>`;
  }
  if(card.bullets&&card.bullets.length){
    html+=`<ul class="learn-bullets">`
      +card.bullets.map(b=>`<li>${esc(b)}</li>`).join("")
      +`</ul>`;
  }
  if(card.notes&&card.notes.length){
    html+=`<div class="learn-notes">`
      +card.notes.map(n=>`<div class="learn-note">${esc(n)}</div>`).join("")
      +`</div>`;
  }
  body.innerHTML=html;
  wrap.appendChild(body);
  return wrap;
}

/* ===== 🎯 스토리텔링 실습 (2026-10-08) =====
   학습 카드(이론)를 직접 써 보며 익히는 연습장. 첫 실습은 "빌드업" — 공포·코미디를 만들 때
   빌드업 없이 바로 터뜨려 버리는 문제를 연습시키기 위한 5가지 연습.
   작성 내용은 작품이 아니라 계정 단위(DB.practice.buildup)로 저장된다. 제시문은 data.js BUILDUP_PROMPTS */
let practiceFor=null;        // null이면 실습 목록, "buildup"이면 빌드업 실습 화면
let practiceStep="reverse";  // 빌드업 실습 안에서 열려 있는 연습 id

const PRACTICE_TOPICS=[
  {id:"buildup", num:"①", title:"빌드업 실습", tag:"공포 · 코미디",
   summary:"기대를 만들고 → 늘리고 → 터뜨리거나 비트는 연습 5가지. 결말부터 쓰는 습관을 고칩니다."},
  {id:"cliche", num:"②", title:"클리셰 비틀기 실습", tag:"장르 · 클리셰",
   summary:"클리셰를 정확히 짚고 → 쾌감을 찾고 → 레버 하나로 비트는 연습 5가지. 클리셰를 피할 적이 아니라 재료로 씁니다."},
  {id:"romance", num:"③", title:"로맨스 글쓰기 실습", tag:"로맨스 · 설정 → 플롯 → 글쓰기",
   summary:"무작위로 뽑은 로맨스 클리셰 장면 하나에서 출발해 → 인물 · 배경 → 5부 플롯 → A4 1~2장 글까지 한 편을 끝냅니다."},
  {id:"twist", num:"④", title:"복선과 반전 실습", tag:"복선 · 반전 · P‑H‑P",
   summary:"장치를 구분하고 → 실패를 진단하고 → 반전을 해부하고 → 단서를 숨긴 뒤, 반전 하나와 복선 3개를 P‑H‑P 표로 설계합니다. 무작위 반전 결말로 이야기를 거꾸로 짓는 연습도 있습니다."}
];

const BUILDUP_INTRO=`<b>빌드업</b>은 독자에게 기대를 만들고(셋업) → 그 기대를 늘리고 조이다가(지연·고조) → 터뜨리거나 비트는(페이오프) 과정입니다.
  공포와 코미디는 이 구조가 똑같고, 마지막에 터진 것이 <b>위협</b>이면 공포, <b>무해하거나 어이없으면</b> 코미디가 됩니다.
  <ul class="pr-intro-list">
    <li>터지는 장면만 콘텐츠라고 생각하고, 그 앞은 빨리 넘긴다</li>
    <li>평범한 상태나 규칙을 먼저 보여주지 않아, 무엇이 깨졌는지 독자가 모른다</li>
    <li>독자가 지금 무엇을 예상하는지 생각하지 않아, 비틀 수가 없다</li>
  </ul>
  위 세 가지가 빌드업이 무너지는 가장 흔한 이유입니다. 아래 연습을 순서대로 해 보세요.`;

const PRACTICE_BUILDUP_EXERCISES=[
  {id:"reverse", num:"①", title:"거꾸로 쌓기", summary:"결말을 먼저 받고, 그 앞의 빌드업만 쓴다",
   concept:`가장 흔한 실수는 터지는 장면부터 쓰는 것입니다. 이 연습은 결말을 미리 주기 때문에 <b>그 앞에 무엇을 깔아둘지</b>만 고민하면 됩니다.<br>
     비트마다 긴장도(1~10)를 매기면 아래에 곡선이 그려집니다. 좋은 빌드업은 <b>낮게 시작해 계단처럼 오르고</b>, 한 번에 확 뛰지 않습니다.
     결말 바로 앞에서 한 번 풀어주는 <b>가짜 안심</b>("별일 아니었네")은 공포와 코미디 모두에서 쓰는 고전적인 기술입니다.`,
   /* 예시 — 오른쪽 예시 패널(넓은 화면)과 "예시 보기"(좁은 화면)에 쓴다.
      {setup:[이름,내용], steps:[[라벨,내용,메모?,긴장도?]], point} — 긴장도가 있으면 미니 곡선을 그린다 */
   examples:{
     "공포":{setup:["결말","옷장 문을 열었더니 아무것도 없다. 그런데 바로 뒤에서 숨소리가 들린다."],
       steps:[["비트 1","자취방에 돌아온 주인공, 늘 하던 대로 외투를 옷장에 건다.","평범한 일상",2],
              ["비트 2","다음 날 아침, 옷장 문이 한 뼘쯤 열려 있다. 분명 닫았던 것 같은데.","작은 이상",4],
              ["비트 3","밤, 옷장 안에서 옷걸이끼리 부딪히는 소리. 창문은 닫혀 있다.","설명할 수 없는 일",6],
              ["비트 4","휴대폰 손전등을 켜고 옷장 앞에 선다. 손잡이를 잡는다.","가장 조여진 순간",8],
              ["비트 5","확 연다 — 옷만 걸려 있다. \"내가 예민했네.\"","가짜 안심",5]],
       point:"옷장이 비어 있다는 안심(비트 5)이 있어야, 등 뒤의 숨소리가 두 배로 무서워진다."},
     "코미디":{setup:["결말","짝사랑에게 보낼 고백 문자를, 반 단체방에 보냈다."],
       steps:[["비트 1","밤새 고백 문자를 썼다 지웠다 한다. 반 단체방에선 친구들이 쓸데없는 짤을 올리는 중.","평범한 일상 + 단체방 심어두기",2],
              ["비트 2","드디어 완성. 손가락이 전송 버튼 위에서 멈춘다. \"내일 보낼까…\"","망설임",4],
              ["비트 3","단체방 알림이 쏟아진다. 짜증 나서 채팅방 몇 개를 오가며 알림을 끈다.","실수의 씨앗",6],
              ["비트 4","심호흡. 눈을 질끈 감고 — 전송.","가장 조여진 순간",8],
              ["비트 5","\"보냈다…!\" 이불킥. 뿌듯하게 휴대폰을 엎어 둔다.","가짜 안심",4]],
       point:"비트 1에서 단체방을 미리 보여주고 비트 3에서 채팅방을 오가게 해 둬야, 결말이 억지가 아니라 \"아, 그래서!\"가 된다."}
   }},
  {id:"three", num:"②", title:"3의 법칙", summary:"패턴을 확립하고, 반복하고, 세 번째에 깬다",
   concept:`같은 일이 두 번 일어나면 독자는 패턴을 읽고 세 번째를 예상합니다. 그 예상을 <b>분명하게 만들어 둬야</b> 비틀 수 있습니다.<br>
     공포: 두 번은 별일 아니었다가(고양이였다) 세 번째에 진짜가 온다. 코미디: 같은 행동을 두 번 보여주고 세 번째에 엇나가게 한다.<br>
     ①·②를 건너뛰면 ③은 그냥 "이상한 일 하나"가 됩니다. 그리고 ③은 <b>짧을수록 세게</b> 터집니다.`,
   examples:{
     "공포":{setup:["상황","자취방 현관 앞에 주문한 적 없는 택배가 매일 놓여 있다."],
       steps:[["① 확립","현관 앞에 주문한 적 없는 택배. 안에는 내가 좋아하는 과자. 잘못 왔겠지."],
              ["② 반복","다음 날도 택배. 이번엔 내가 어제 장바구니에 넣었다 뺀 이어폰."],
              ["❓ 예상","누가 내 취향을 알고 선물을 보내는 거겠지. 내일은 뭐가 올까?"],
              ["③ 깨기","셋째 날 상자는 비어 있다. 송장의 받는 곳: 우리 집 옷장 안."]],
       point:"①·② 덕분에 독자는 \"또 선물이 오겠지\"를 기대한다. ③은 그 기대를 정확히 뒤집으면서도 짧다."},
     "코미디":{setup:["상황","주인공은 무슨 일이든 \"이건 쉽지\"라며 시작한다."],
       steps:[["① 확립","라면 앞에서 \"이건 쉽지.\" — 완벽한 라면."],
              ["② 반복","조립식 책장 앞에서 \"이건 쉽지.\" — 나사 하나가 남았지만 멀쩡하다."],
              ["❓ 예상","이번에도 어찌어찌 해내겠지."],
              ["③ 깨기","운전면허 시험장에서 \"이건 쉽지.\" — 시동을 켜자마자 와이퍼가 돈다."]],
       point:"같은 대사(\"이건 쉽지\")를 세 번 반복해서 독자가 리듬을 탄다. 세 번째는 설명 없이 한 장면으로 끝낸다."}
   }},
  {id:"stretch", num:"③", title:"순간 늘리기", summary:"같은 한 순간을 1컷 · 3컷 · 7컷으로 연출한다",
   concept:`긴장은 <b>시간</b>이 만듭니다. 같은 순간이라도 몇 컷에 걸쳐 보여주느냐에 따라 효과가 완전히 달라집니다. 세로 스크롤 웹툰에서는 컷 사이 여백 자체가 독자가 기다리는 시간이 됩니다.<br>
     1컷은 정보만 전달하고, 3컷은 숨을 고르게 하고, 7컷은 독자를 붙잡아 둡니다. 단, 아무것도 더해지지 않는 컷이 이어지면 늘어질 뿐입니다 — 컷마다 소리·반응·디테일이 조금씩 더해져야 합니다.<br>
     아래 <b>늘리기 도구</b> 버튼을 누르면 마지막으로 입력하던 칸에 도구 표시가 붙습니다.`,
   examples:{
     "공포":{setup:["순간","닫힌 문을 연다. (7컷)"],
       steps:[["컷 1","문고리를 잡은 손. 손끝이 하얗다.","디테일"],
              ["컷 2","\"…끼익\" — 문틈이 손가락 하나만큼 벌어진다.","소리"],
              ["컷 3","주인공의 눈. 침을 삼킨다.","반응"],
              ["컷 4","문 안쪽 어둠에서 바라본 주인공의 실루엣.","시점"],
              ["컷 5","문 너머 방, 아무도 없다. 숨을 내쉰다.","가짜 안심"],
              ["컷 6","검은 빈 칸.","여백"],
              ["컷 7","바닥에 젖은 발자국이, 방 안쪽에서 주인공 쪽으로 찍혀 있다."]],
       point:"1컷이었다면 \"문을 열었더니 발자국\"으로 끝난다. 컷마다 소리·반응·시점이 더해져 같은 순간이 7배 길어진다."},
     "코미디":{setup:["순간","냉장고에 넣어둔 마지막 푸딩이 있는지 확인한다. (7컷)"],
       steps:[["컷 1","시계 11:58. 하루 종일 참았다.","시간"],
              ["컷 2","냉장고 손잡이를 잡은 손. 경건하다.","디테일"],
              ["컷 3","\"철컥.\"","소리"],
              ["컷 4","주인공의 눈이 반짝인다. 배경에 꽃가루.","반응"],
              ["컷 5","냉장고 안쪽에서 본 주인공 — 빛을 받아 성스럽다.","시점"],
              ["컷 6","빈 칸.","여백"],
              ["컷 7","푸딩 자리에 포스트잇. \"맛있었다 — 아빠\""]],
       point:"푸딩 하나를 과장되게 성스럽게 늘릴수록 마지막 포스트잇의 낙차가 커진다. 코미디의 늘리기는 '진지함'이 연료다."}
   }},
  {id:"swap", num:"④", title:"장르 바꾸기", summary:"같은 빌드업에 공포 결말과 코미디 결말을 둘 다 붙인다",
   concept:`빌드업은 똑같아도 됩니다. 장르를 가르는 것은 마지막에 터진 것이 <b>위협인가, 무해한가</b>입니다.<br>
     공통 빌드업을 쓸 때는 결말을 들키지 않게, <b>어느 쪽으로도 갈 수 있게</b> 써야 합니다. 두 결말을 다 붙여 보면 "빌드업이 장르를 정하는 게 아니라, 기대를 만드는 장치"라는 걸 체감할 수 있습니다.`,
   examples:{
     "공통":{setup:["출발","새로 이사 온 집, 밤마다 벽 너머에서 누군가 노크를 한다."],
       steps:[["비트 1","첫날 밤, 똑똑. 주인공은 이삿짐 정리에 바빠 무시한다."],
              ["비트 2","둘째 날, 정확히 같은 시각에 똑, 똑, 똑. 세 번."],
              ["비트 3","셋째 날, 주인공이 벽에 귀를 대자 노크가 뚝 멈춘다."],
              ["공포 결말","관리인이 말한다. \"그 옆집은 10년째 비어 있어요.\"","위협이 남는다"],
              ["코미디 결말","옆집 사람이 찾아온다. \"저기요, 밤마다 그쪽에서 자꾸 노크를 하셔서…\"","오해로 풀린다"]],
       point:"비트 1~3은 한 글자도 안 바꿨다. 노크한 존재가 '있으면 안 되는 것'이면 공포, '나와 똑같은 사람'이면 코미디."}
   }},
  {id:"info", num:"⑤", title:"정보 통제 표", summary:"장면마다 독자와 인물이 아는 것을 비교한다",
   concept:`탁자 밑에 폭탄이 있다는 걸 독자만 알고 있으면, 인물들의 평범한 대화가 조마조마한 시간으로 바뀝니다(히치콕의 폭탄 비유). 아무도 모르다가 터지면 놀라는 건 한 번뿐입니다.<br>
     <b>독자가 더 안다</b> → 공포에선 서스펜스, 코미디에선 극적 아이러니(인물만 모르는 상황이 웃김).<br>
     <b>인물이 더 안다</b> → 궁금증(미스터리), 나중에 밝혀질 반전의 준비.<br>
     <b>똑같이 안다</b> → 기다림이 생기지 않습니다. 모든 장면이 이렇다면 빌드업이 없는 것입니다.`,
   examples:{
     "공포":{setup:["장면","친구들과 거실에서 야식을 먹는다."],
       steps:[["독자가 아는 것","1화 끝에서 소파 밑으로 무언가 기어 들어가는 것을 봤다."],
              ["인물이 아는 것","아무것도 모른다. 리모컨이 소파 밑으로 굴러간다."],
              ["→ 독자가 더 안다","서스펜스","효과"]],
       point:"평범한 야식 장면인데, 독자는 \"손 넣지 마!\"를 외치며 지켜보게 된다. 위험을 먼저 알려준 덕분이다."},
     "코미디":{setup:["장면","주인공이 첫 소개팅에서 상대에게 자기 자랑을 늘어놓는다."],
       steps:[["독자가 아는 것","상대는 어제 주인공이 길에서 화려하게 넘어지는 걸 바로 앞에서 본 사람이다(지난 화)."],
              ["인물이 아는 것","주인공은 모른다. \"저는 운동 신경이 좋은 편이라~\""],
              ["→ 독자가 더 안다","극적 아이러니","효과"]],
       point:"주인공이 허세를 부릴 때마다 독자는 상대의 표정을 살피며 웃는다. 정보 차이 하나로 장면 전체가 개그가 된다."}
   }}
];

/* 늘리기 도구 — 순간 늘리기 연습에서 버튼으로 칸에 [도구] 표시를 붙인다 */
const STRETCH_TOOLS=[
  {tag:"디테일", tip:"손끝·문고리·물방울 같은 작은 부분을 크게"},
  {tag:"소리", tip:"그림 대신 소리만 (끼익, 째깍, 똑똑)"},
  {tag:"반응", tip:"상황 대신 인물의 표정·몸짓"},
  {tag:"시점", tip:"카메라 위치 바꾸기 (안쪽에서, 위에서, 무언가의 눈으로)"},
  {tag:"여백", tip:"빈 칸 · 검은 칸 — 스크롤을 멈추게 하는 시간"},
  {tag:"가짜 안심", tip:"\"별일 아니네\" — 풀어줬다가 터뜨리기"},
  {tag:"딴짓", tip:"인물이 눈치 못 채고 다른 일을 함 (독자만 초조)"},
  {tag:"시간", tip:"시계 · 카운트다운 · 반복되는 동작으로 시간을 보여줌"}
];

/* 장면별 정보 차이 → 효과 이름(장르별) */
const INFO_GAPS=[
  {id:"reader", label:"독자가 더 안다",
   effect:{"공포":"서스펜스 — 독자가 위험을 알고 조마조마하게 지켜본다", "코미디":"극적 아이러니 — 인물만 모르는 상황이 웃음을 만든다"}},
  {id:"same", label:"똑같이 안다",
   effect:{"공포":"정보 차이 없음 — 기다림이 생기지 않는다(터질 때 한 번 놀랄 뿐)", "코미디":"정보 차이 없음 — 웃음이 터질 때까지 기대가 쌓이지 않는다"}},
  {id:"chara", label:"인물이 더 안다",
   effect:{"공포":"미스터리 — 인물이 무언가 숨기는 듯해 궁금해진다", "코미디":"반전 준비 — 나중에 인물의 속셈이 밝혀질 때 웃음"}}
];

function practiceBuildupStore(){
  if(!DB.practice||typeof DB.practice!=="object") DB.practice={};
  if(!DB.practice.buildup||typeof DB.practice.buildup!=="object") DB.practice.buildup={};
  return DB.practice.buildup;
}
function blankBuildupState(id){
  const beat=t=>({id:uid(), text:"", tension:t});
  const row=()=>({id:uid(), text:"", reader:"", chara:"", gap:""});
  if(id==="reverse") return {genre:"공포", prompt:0, custom:"", beats:[beat(2),beat(4),beat(6)]};
  if(id==="three")   return {genre:"공포", prompt:0, custom:"", first:"", second:"", expect:"", third:""};
  if(id==="stretch") return {genre:"공포", prompt:0, custom:"", v1:[""], v3:["","",""], v7:["","","","","","",""], reflect:""};
  if(id==="swap")    return {prompt:0, custom:"", setup:["","",""], horror:"", comedy:"", reflect:""};
  if(id==="info")    return {genre:"공포", rows:[row(),row(),row()]};
  return {};
}
function buildupState(id){
  const store=practiceBuildupStore();
  if(!store[id]||typeof store[id]!=="object") store[id]=blankBuildupState(id);
  return store[id];
}
/* 현재 고른 제시문 목록 / 제시문 텍스트 (prompt가 -1이면 직접 입력) */
function buildupPromptList(id, st){
  const P_=typeof BUILDUP_PROMPTS!=="undefined"?BUILDUP_PROMPTS:{};
  if(id==="reverse") return (P_.payoff||{})[st.genre]||[];
  if(id==="three")   return (P_.three||{})[st.genre]||[];
  if(id==="stretch") return P_.stretch||[];
  if(id==="swap")    return P_.swap||[];
  return [];
}
function buildupPromptText(id, st){
  if(st.prompt===-1) return (st.custom||"").trim();
  const list=buildupPromptList(id, st);
  return list[st.prompt]||list[0]||"";
}

function rPractice(){
  if(feedbackPage && feedbackPage.type==="practice"){ rFeedbackPage(); return; }
  if(practiceFor==="buildup"){ rPracticeBuildup(); return; }
  if(practiceFor==="cliche"){ rPracticeCliche(); return; }
  if(practiceFor==="romance"){ rPracticeRomance(); return; }
  if(practiceFor==="twist"){ rPracticeTwist(); return; }
  practiceFor=null;
  const c=document.createElement("div");
  c.innerHTML=`<div class="card"><div class="card-h2-row"><h2>${ICONS.book} 스토리텔링 실습</h2>${submitBtnHtml()}</div>
    <p class="hint">스토리텔링 학습에서 본 이론을 직접 써 보며 익히는 연습장입니다. 작성한 내용은 작품과 상관없이 내 계정에 자동 저장됩니다.</p>
    <div class="learn-grid" id="practiceGrid"></div></div>`;
  app.appendChild(c);
  wireSubmitBtn(c, "practice");
  /* 목록 화면의 [제출]은 낼 연습을 고르는 화면이 없으니, 실습 안에서 내도록 안내만 한다 */
  const sb=c.querySelector(".submit-tab-btn");
  if(sb) sb.onclick=()=>alert("제출할 연습 화면(예: 빌드업 실습 → ① 거꾸로 쌓기, 클리셰 비틀기 실습 → ⑤ 비틀기 기획안, 로맨스 글쓰기 실습 → ⑤ 글쓰기, 복선과 반전 실습 → ⑥ 반전 설계표)을 연 뒤, 그 화면의 [제출]을 눌러 주세요.\n지금 열려 있는 연습 하나가 제출됩니다.");
  const grid=c.querySelector("#practiceGrid");
  PRACTICE_TOPICS.forEach(t=>{
    const d=document.createElement("div"); d.className="learn-card-mini";
    d.innerHTML=`<div class="learn-card-num">${esc(t.num)}</div>
      <div class="learn-card-title">${esc(t.title)}</div>
      <div class="learn-card-summary">${esc(t.summary)}</div>
      <div class="learn-card-count">${esc(t.tag)}</div>`;
    d.onclick=()=>{ practiceFor=t.id; render(); window.scrollTo(0,0); };
    grid.appendChild(d);
  });
}

function rPracticeBuildup(){
  if(!PRACTICE_BUILDUP_EXERCISES.some(e=>e.id===practiceStep)) practiceStep="reverse";
  const body=practicePageShell({title:"빌드업 실습", introSummary:"빌드업이란? (공포와 코미디가 같은 구조인 이유)", introHtml:BUILDUP_INTRO,
    introOpen:!Object.keys(practiceBuildupStore()).length, exercises:PRACTICE_BUILDUP_EXERCISES, current:practiceStep,
    onPick:id=>{ practiceStep=id; }});
  renderBuildupStep(body);
}

/* 실습 화면 공통 틀 — 상단(목록으로·제목·제출) → 접는 소개 → 연습 탭 → 본문 + 오른쪽 예시 패널. 본문(div)을 돌려준다 */
function practicePageShell(o){
  const wrap=document.createElement("div"); wrap.className="card pr-page";
  const top=document.createElement("div"); top.className="char-detail-top";
  const backBtn=document.createElement("button"); backBtn.type="button"; backBtn.className="btn ghost sm"; backBtn.textContent="← 실습 목록";
  backBtn.onclick=()=>{ practiceFor=null; render(); window.scrollTo(0,0); };
  const ttl=document.createElement("h2"); ttl.textContent=o.title;
  top.append(backBtn, ttl);
  top.insertAdjacentHTML("beforeend", submitBtnHtml());
  const sbg=top.querySelector(".submit-btn-group"); if(sbg) sbg.style.marginLeft="auto";
  wireSubmitBtn(top, "practice");
  wrap.appendChild(top);
  if(submitBtnHtml()) wrap.insertAdjacentHTML("beforeend", `<p class="hint pr-submit-hint">[제출]을 누르면 <b>지금 열려 있는 연습 하나</b>가 과제로 제출됩니다.</p>`);

  const intro=document.createElement("details"); intro.className="pr-intro";
  intro.open=!!o.introOpen; // 처음 들어왔을 때만 펼쳐 둔다
  intro.innerHTML=`<summary>${esc(o.introSummary)}</summary><div class="pr-intro-body">${o.introHtml}</div>`;
  wrap.appendChild(intro);

  const tabs=document.createElement("div"); tabs.className="pr-steps";
  o.exercises.forEach(ex=>{
    const b=document.createElement("button"); b.type="button";
    b.className="pr-step-btn"+(ex.id===o.current?" active":"");
    b.innerHTML=`<span class="pr-step-num">${esc(ex.num)}</span><span class="pr-step-title">${esc(ex.title)}</span><span class="pr-step-sum">${esc(ex.summary)}</span>`;
    b.onclick=()=>{ o.onPick(ex.id); practiceAsideGenre=null; render(); };
    tabs.appendChild(b);
  });
  wrap.appendChild(tabs);

  const body=document.createElement("div"); body.className="pr-body";
  wrap.appendChild(body);
  /* 넓은 화면에서는 오른쪽 빈 공간에 지금 연습의 예시를 붙여 둔다(좁은 화면은 본문의 "예시 보기") */
  const layout=document.createElement("div"); layout.className="pr-layout";
  const aside=document.createElement("aside"); aside.className="pr-aside";
  layout.append(wrap, aside);
  app.appendChild(layout);
  return body;
}

/* 예시 → HTML. 긴장도가 있는 예시(거꾸로 쌓기)는 미니 곡선도 함께. curveLabels가 있으면(로맨스 플롯) 결말 점 없이 그 라벨로 */
function buildupExampleHtml(exm){
  if(!exm) return "";
  const steps=exm.steps||[];
  const withT=steps.filter(s=>typeof s[3]==="number");
  const curve=withT.length ? `<div class="pr-ex-curve">${practiceCurveSvg(exm.curveLabels ? withT.map((s,i)=>({label:exm.curveLabels[i], v:s[3], payoff:s[2]==="클리셰 장면"}))
    : withT.map((s,i)=>({label:String(i+1), v:s[3]})).concat([{label:"결말", v:10, payoff:true}]))}</div>` : "";
  return `<div class="pr-ex-setup"><span class="pr-ex-tag">${esc(exm.setup[0])}</span>${esc(exm.setup[1])}</div>
    <ol class="pr-ex-steps">${steps.map(s=>`<li><div class="pr-ex-label">${esc(s[0])}${typeof s[3]==="number"?` <span class="pr-ex-t">긴장 ${s[3]}</span>`:""}${s[2]?` <span class="pr-ex-note">${esc(s[2])}</span>`:""}</div><div class="pr-ex-text">${esc(s[1])}</div></li>`).join("")}</ol>
    ${curve}
    <div class="pr-ex-point"><b>포인트</b> ${esc(exm.point||"")}</div>`;
}
/* 오른쪽 예시 패널 — 장르 예시가 둘이면 지금 고른 장르를 먼저 보여주고 탭으로 바꿔 볼 수 있다 */
let practiceAsideGenre=null;
function renderBuildupAside(ex, st){ renderPracticeAside(ex.title, ex.examples, st.genre); }
/* examples: {탭 이름: 예시} — preferKey가 있으면 그 탭을 먼저 연다 */
function renderPracticeAside(title, examples, preferKey){
  const aside=document.querySelector(".pr-aside"); if(!aside) return;
  const keys=Object.keys(examples||{});
  if(!keys.length){ aside.innerHTML=""; return; }
  let g=practiceAsideGenre && keys.includes(practiceAsideGenre) ? practiceAsideGenre : (keys.includes(preferKey)?preferKey:keys[0]);
  aside.innerHTML=`<div class="pr-aside-card">
    <div class="pr-aside-head"><span class="pr-aside-title">예시 · ${esc(title)}</span>
      ${keys.length>1?`<span class="pr-aside-tabs">${keys.map(k=>`<button type="button" class="pr-aside-tab${k===g?" on":""}" data-g="${esc(k)}">${esc(k)}</button>`).join("")}</span>`:""}</div>
    <div class="pr-aside-body">${buildupExampleHtml(examples[g])}</div>
  </div>`;
  aside.querySelectorAll(".pr-aside-tab").forEach(b=>b.onclick=()=>{ practiceAsideGenre=b.dataset.g; renderPracticeAside(title, examples, preferKey); });
}

/* 과제 제출용 — 지금 열려 있는 실습(빌드업/클리셰/로맨스/복선과 반전)의 연습 하나 */
function practiceSubmissionData(){ return practiceFor==="cliche" ? clicheSubmissionData() : practiceFor==="romance" ? romanceSubmissionData() : practiceFor==="twist" ? twistSubmissionData() : buildupSubmissionData(); }
/* 과제 제출용 — 지금 열려 있는 연습 하나를 [{id,label,text}] 항목으로 바꾼다(교수 첨삭 화면의 블럭 단위) */
function buildupSubmissionData(){
  const ex=PRACTICE_BUILDUP_EXERCISES.find(e=>e.id===practiceStep)||PRACTICE_BUILDUP_EXERCISES[0];
  const st=buildupState(ex.id);
  const items=[];
  const add=(id,label,text)=>items.push({id, label, text:String(text||"").trim()});
  /* 칸이 모두 비었으면 ""(번호만 남은 글이 "작성함"으로 잡히지 않게) */
  const numbered=arr=>(arr||[]).some(v=>String(v||"").trim()) ? (arr||[]).map((v,i)=>`${i+1}. ${String(v||"").trim()}`).join("\n") : "";
  const genre=ex.id==="swap"?"":` (${st.genre})`;
  const promptLabel={reverse:"제시 결말", three:"출발 상황", stretch:"늘릴 순간", swap:"출발 상황"}[ex.id];
  if(promptLabel) add("prompt", promptLabel+genre, buildupPromptText(ex.id, st));
  if(ex.id==="reverse"){
    (st.beats||[]).forEach((b,i)=>add("beat:"+b.id, `비트 ${i+1} · 긴장도 ${b.tension}`, b.text));
  }else if(ex.id==="three"){
    add("first","① 확립",st.first); add("second","② 반복",st.second); add("expect","❓ 독자의 예상",st.expect); add("third","③ 깨기",st.third);
  }else if(ex.id==="stretch"){
    add("v1","1컷 버전",numbered(st.v1)); add("v3","3컷 버전",numbered(st.v3)); add("v7","7컷 버전",numbered(st.v7)); add("reflect","돌아보기",st.reflect);
  }else if(ex.id==="swap"){
    add("setup","공통 빌드업",numbered(st.setup)); add("horror","공포 결말",st.horror); add("comedy","코미디 결말",st.comedy); add("reflect","돌아보기",st.reflect);
  }else if(ex.id==="info"){
    (st.rows||[]).forEach((r,i)=>{
      const g=INFO_GAPS.find(x=>x.id===r.gap);
      const filled=[r.text,r.reader,r.chara].some(v=>String(v||"").trim());
      add("row:"+r.id, `장면 ${i+1}${genre}${g?" · "+g.label:""}`, !filled ? "" :
        [String(r.text||"").trim(), `독자가 아는 것: ${String(r.reader||"").trim()}`, `인물이 아는 것: ${String(r.chara||"").trim()}`,
         g?`→ ${g.effect[st.genre==="코미디"?"코미디":"공포"]}`:""].filter(Boolean).join("\n"));
    });
  }
  return {topic:"buildup", exercise:ex.id, genre:ex.id==="swap"?"":st.genre, title:`빌드업 실습 ${ex.num} ${ex.title}`, items};
}

/* 한 연습 화면(개념 → 작업 공간 → 자가 점검 → 버튼)을 body에 그린다. 구조가 바뀌면(비트 추가, 장르 변경 등) 다시 호출 */
function renderBuildupStep(body){
  const ex=PRACTICE_BUILDUP_EXERCISES.find(e=>e.id===practiceStep);
  const st=buildupState(ex.id);
  body.innerHTML="";
  const rerender=()=>{ renderBuildupStep(body); body.querySelectorAll("textarea").forEach(autoGrowTextarea); };

  const concept=document.createElement("div"); concept.className="pr-concept";
  concept.innerHTML=`<h3 class="pr-h3">${esc(ex.num)} ${esc(ex.title)}</h3>
    <div class="pr-concept-text">${ex.concept}</div>
    <details class="pr-example"><summary>예시 보기</summary><div class="pr-example-body">${buildupExampleHtml((ex.examples||{})[st.genre]||Object.values(ex.examples||{})[0])}</div></details>`;
  body.appendChild(concept);
  renderBuildupAside(ex, st);

  const work=document.createElement("div"); work.className="pr-work";
  body.appendChild(work);
  const checksBox=document.createElement("div"); checksBox.className="pr-checks";
  const refreshChecks=()=>renderBuildupChecks(checksBox, buildupChecks(ex.id, st));

  /* 공통: 장르 토글 · 제시문 고르기 */
  if(ex.id!=="swap") work.appendChild(buildupGenreToggle(st, rerender));
  if(ex.id!=="info"){
    const labels={reverse:"제시 결말 (터지는 장면)", three:"출발 상황 (반복될 패턴)", stretch:"늘릴 순간", swap:"출발 상황 (공포로도 코미디로도 갈 수 있는)"};
    work.appendChild(buildupPromptPicker(ex.id, st, labels[ex.id], rerender, refreshChecks));
  }

  const builders={reverse:buildReverseWork, three:buildThreeWork, stretch:buildStretchWork, swap:buildSwapWork, info:buildInfoWork};
  builders[ex.id](work, st, rerender, refreshChecks);

  body.appendChild(checksBox);
  refreshChecks();

  const actions=document.createElement("div"); actions.className="pr-actions";
  const copyBtn=document.createElement("button"); copyBtn.type="button"; copyBtn.className="btn ghost sm";
  copyBtn.innerHTML=`${ICONS.copy} 텍스트로 복사`;
  copyBtn.title="작성한 내용을 글로 복사합니다 (과제 제출 · 메모에 붙여넣기용)";
  copyBtn.onclick=()=>{
    const txt=buildupPlainText(ex, st);
    const done=()=>{ copyBtn.textContent="복사됨"; setTimeout(()=>{ copyBtn.innerHTML=`${ICONS.copy} 텍스트로 복사`; },1200); };
    if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, ()=>prompt("아래 내용을 복사하세요", txt));
    else prompt("아래 내용을 복사하세요", txt);
  };
  const resetBtn=document.createElement("button"); resetBtn.type="button"; resetBtn.className="btn danger sm";
  resetBtn.textContent="처음부터 다시";
  resetBtn.onclick=()=>{
    if(!confirm(`'${ex.title}'에 작성한 내용을 모두 지우고 처음부터 시작할까요?`)) return;
    practiceBuildupStore()[ex.id]=blankBuildupState(ex.id); save(); rerender();
  };
  actions.append(copyBtn, resetBtn);
  body.appendChild(actions);
}

function buildupGenreToggle(st, rerender){
  const d=document.createElement("div"); d.className="pr-genre";
  d.innerHTML=`<span class="pr-label">장르</span>`;
  ["공포","코미디"].forEach(g=>{
    const b=document.createElement("button"); b.type="button";
    b.className="opt-btn"+(st.genre===g?" on":""); b.textContent=g;
    b.onclick=()=>{ if(st.genre===g) return; st.genre=g; practiceAsideGenre=null; if(st.prompt!==-1) st.prompt=0; save(); rerender(); };
    d.appendChild(b);
  });
  return d;
}
function buildupPromptPicker(id, st, label, rerender, refreshChecks){
  const list=buildupPromptList(id, st);
  const d=document.createElement("div"); d.className="plan-block pr-prompt";
  d.innerHTML=`<label>${esc(label)}</label>
    <div class="pr-prompt-row">
      <select class="pr-prompt-sel">${list.map((p,i)=>`<option value="${i}">${esc(p)}</option>`).join("")}<option value="-1">직접 입력…</option></select>
      <button type="button" class="btn ghost sm pr-dice" title="다른 제시문을 무작위로 고릅니다">무작위</button>
    </div>
    <textarea class="ta-line pr-custom" placeholder="직접 쓴 제시문" ${st.prompt===-1?"":"hidden"}></textarea>`;
  const sel=d.querySelector(".pr-prompt-sel"), custom=d.querySelector(".pr-custom");
  sel.value=String(st.prompt===-1?-1:Math.min(st.prompt, Math.max(list.length-1,0)));
  custom.value=st.custom||"";
  sel.onchange=()=>{ st.prompt=Number(sel.value); save(); rerender(); };
  d.querySelector(".pr-dice").onclick=()=>{
    if(list.length<2) return;
    let n; do{ n=Math.floor(Math.random()*list.length); }while(n===st.prompt);
    st.prompt=n; save(); rerender();
  };
  custom.oninput=()=>{ st.custom=custom.value; save(); refreshChecks();
    const pv=document.querySelector(".pr-payoff-text"); if(pv) pv.textContent=custom.value.trim()||"(결말을 입력하세요)"; };
  return d;
}
/* 라벨 + 안내 + textarea 하나짜리 입력 블럭 */
function practiceField(label, guide, value, placeholder, onInput, cls){
  const d=document.createElement("div"); d.className="plan-block"+(cls?" "+cls:"");
  d.innerHTML=`<label>${label}</label>${guide?`<p class="plan-guide">${guide}</p>`:""}<textarea placeholder="${esc(placeholder||"")}"></textarea>`;
  const ta=d.querySelector("textarea"); ta.value=value||"";
  ta.oninput=()=>onInput(ta.value);
  return d;
}

/* ① 거꾸로 쌓기 — 비트 목록 + 긴장도 + 곡선 */
function buildReverseWork(work, st, rerender, refreshChecks){
  if(!Array.isArray(st.beats)||!st.beats.length) st.beats=blankBuildupState("reverse").beats;
  const list=document.createElement("div"); list.className="pr-beats";
  const curve=document.createElement("div"); curve.className="pr-curve";
  const drawCurve=()=>{
    const pts=st.beats.map((b,i)=>({label:String(i+1), v:b.tension}));
    pts.push({label:"결말", v:10, payoff:true});
    curve.innerHTML=`<div class="pr-label">긴장 곡선</div>`+practiceCurveSvg(pts);
  };
  const roleOf=(i,n)=> i===0 ? "정상 상태 · 규칙 세우기" : i===n-1 ? "결말 직전 — 가장 조여진 순간(또는 가짜 안심)" : "이상 징후 · 조금씩 고조";
  st.beats.forEach((b,i)=>{
    const n=st.beats.length;
    const box=document.createElement("div"); box.className="plan-block pr-beat";
    box.innerHTML=`<div class="pr-beat-head">
        <span class="pr-beat-num">비트 ${i+1}</span><span class="pr-beat-role">${roleOf(i,n)}</span>
        <span class="pr-beat-tools">
          <button type="button" class="chip-x pr-up" title="위로" ${i===0?"disabled":""}>↑</button>
          <button type="button" class="chip-x pr-down" title="아래로" ${i===n-1?"disabled":""}>↓</button>
          <button type="button" class="chip-x pr-del" title="삭제" ${n<=1?"disabled":""}>${ICONS.close}</button>
        </span></div>
      <textarea placeholder="${i===0?"예: 자취방에 돌아온 주인공, 늘 하던 대로 외투를 옷장에 건다.":"이 비트에서 독자가 보고 듣는 것"}"></textarea>
      <div class="pr-tension"><span>긴장도</span><input type="range" min="1" max="10" step="1"><b class="pr-tension-val"></b></div>`;
    const ta=box.querySelector("textarea"); ta.value=b.text||"";
    ta.oninput=()=>{ b.text=ta.value; save(); refreshChecks(); };
    const rng=box.querySelector("input[type=range]"), val=box.querySelector(".pr-tension-val");
    rng.value=String(b.tension); val.textContent=b.tension;
    rng.oninput=()=>{ b.tension=Number(rng.value); val.textContent=b.tension; save(); drawCurve(); refreshChecks(); };
    const move=dir=>{ const j=i+dir; if(j<0||j>=n) return; [st.beats[i],st.beats[j]]=[st.beats[j],st.beats[i]]; save(); rerender(); };
    box.querySelector(".pr-up").onclick=()=>move(-1);
    box.querySelector(".pr-down").onclick=()=>move(1);
    box.querySelector(".pr-del").onclick=()=>{
      if(b.text.trim() && !confirm(`비트 ${i+1}을(를) 삭제할까요?`)) return;
      st.beats.splice(i,1); save(); rerender();
    };
    list.appendChild(box);
  });
  work.appendChild(list);
  const add=document.createElement("button"); add.type="button"; add.className="btn ghost sm pr-add";
  add.textContent=st.beats.length>=8?"비트는 8개까지":"+ 비트 추가";
  add.disabled=st.beats.length>=8;
  add.onclick=()=>{ const last=st.beats[st.beats.length-1]; st.beats.push({id:uid(), text:"", tension:Math.min(10,(last?last.tension:4)+1)}); save(); rerender(); };
  work.appendChild(add);

  const pay=document.createElement("div"); pay.className="pr-payoff";
  pay.innerHTML=`<div class="pr-payoff-head">결말 · 긴장도 10</div><div class="pr-payoff-text"></div>`;
  pay.querySelector(".pr-payoff-text").textContent=buildupPromptText("reverse", st)||"(결말을 입력하세요)";
  work.appendChild(pay);
  work.appendChild(curve);
  drawCurve();
}

/* 긴장 곡선 SVG — pts: [{label, v(1~10), payoff?}] */
function practiceCurveSvg(pts){
  const W=560, H=170, L=28, R=16, T=14, B=26;
  const n=pts.length, stepX=n>1?(W-L-R)/(n-1):0;
  const x=i=>L+i*stepX, y=v=>T+(10-v)*(H-T-B)/9;
  const grid=[1,5,10].map(v=>`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" class="pr-grid"/><text x="${L-8}" y="${y(v)+4}" class="pr-axis" text-anchor="end">${v}</text>`).join("");
  const line=pts.map((p,i)=>`${x(i)},${y(p.v)}`).join(" ");
  const dots=pts.map((p,i)=>`<circle cx="${x(i)}" cy="${y(p.v)}" r="${p.payoff?6:4.5}" class="${p.payoff?"pr-dot-pay":"pr-dot"}"/>
    <text x="${x(i)}" y="${H-8}" class="pr-axis" text-anchor="middle">${esc(p.label)}</text>`).join("");
  return `<svg class="pr-curve-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="비트별 긴장도 곡선">${grid}<polyline points="${line}" class="pr-line"/>${dots}</svg>`;
}

/* ② 3의 법칙 */
function buildThreeWork(work, st, rerender, refreshChecks){
  const horror=st.genre==="공포";
  const f=(key,label,guide,ph,cls)=>work.appendChild(practiceField(label,guide,st[key],ph,v=>{ st[key]=v; save(); refreshChecks(); },cls));
  f("first","① 확립","패턴을 처음 보여준다. 독자가 '아, 이런 일이 있구나'를 알게 된다.",
    horror?"예: 새벽 3시 33분, 천장에서 무언가 굴러가는 소리. 주인공은 윗집 아이 장난감이겠거니 한다.":"예: 라면 앞에서 \"이건 쉽지.\" — 완벽한 라면.");
  f("second","② 반복","같은 패턴을 한 번 더 — 독자가 다음을 예상할 수 있게, 조금 더 분명하게(또는 조금 더 크게).",
    horror?"예: 다음 날도 정확히 3시 33분. 이번엔 소리가 침대 바로 위에서 멈춘다.":"예: 조립식 책장 앞에서 \"이건 쉽지.\" — 나사 하나가 남았지만 멀쩡하다.");
  f("expect","❓ 독자의 예상","②까지 본 독자는 세 번째에 무슨 일이 일어날 거라고 예상할까? 이 예상을 알아야 ③에서 비틀 수 있다.",
    horror?"예: 또 소리가 나겠지. 윗집에 올라가 보면 아이가 있겠지.":"예: 이번에도 어찌어찌 해내겠지.","pr-expect");
  f("third","③ 깨기", horror?"예상을 비튼다 — 이번엔 '진짜'가 온다. 짧게 쓸수록 세게 터진다.":"예상과 엇나가게 한다 — 짧게 쓸수록 세게 터진다.",
    horror?"예: 윗집에 올라가 보니, 그 집은 몇 달째 비어 있다.":"예: 운전면허 시험장에서 \"이건 쉽지.\" — 시동을 켜자마자 와이퍼가 돈다.");
}

/* ③ 순간 늘리기 — 1컷 / 3컷 / 7컷 */
function buildStretchWork(work, st, rerender, refreshChecks){
  let lastTa=null;
  const tools=document.createElement("div"); tools.className="pr-tools";
  tools.innerHTML=`<div class="pr-label">늘리기 도구 <span class="pr-sub">(누르면 마지막으로 입력하던 칸 앞에 표시가 붙습니다)</span></div>`;
  STRETCH_TOOLS.forEach(t=>{
    const b=document.createElement("button"); b.type="button"; b.className="pr-tool"; b.textContent=t.tag; b.title=t.tip;
    b.onmousedown=e=>e.preventDefault(); // 누를 때 입력칸 포커스를 뺏지 않게
    b.onclick=()=>{
      if(!lastTa){ alert("먼저 컷 칸을 하나 눌러 주세요."); return; }
      const mark=`[${t.tag}] `;
      if(!lastTa.value.startsWith(mark)) lastTa.value=mark+lastTa.value;
      lastTa.dispatchEvent(new Event("input",{bubbles:true})); lastTa.focus();
    };
    tools.appendChild(b);
  });
  work.appendChild(tools);

  const cols=document.createElement("div"); cols.className="pr-stretch";
  [["v1",1,"1컷 — 정보만"],["v3",3,"3컷 — 숨 고르기"],["v7",7,"7컷 — 붙잡아 두기"]].forEach(([key,n,label])=>{
    if(!Array.isArray(st[key])) st[key]=[];
    while(st[key].length<n) st[key].push("");
    const col=document.createElement("div"); col.className="plan-block pr-stretch-col";
    col.innerHTML=`<label>${label}</label>`;
    for(let i=0;i<n;i++){
      const ta=document.createElement("textarea"); ta.className="ta-line pr-cut";
      ta.placeholder=`컷 ${i+1}`+(i===0&&n===7?" — 예: [디테일] 문고리를 잡은 손":"");
      ta.value=st[key][i]||"";
      ta.onfocus=()=>{ lastTa=ta; };
      ta.oninput=()=>{ st[key][i]=ta.value; save(); refreshChecks(); };
      col.appendChild(ta);
    }
    cols.appendChild(col);
  });
  work.appendChild(cols);
  work.appendChild(practiceField("돌아보기","세 버전 중 어느 것이 가장 효과적인가? 7컷이 오히려 늘어진다면 어떤 컷을 빼겠는가?",
    st.reflect,"예: 3컷은 너무 빨리 끝나서 놀랄 준비가 안 됐다. 7컷에서는 4번(시점) 컷을 빼도 될 것 같다.",v=>{ st.reflect=v; save(); refreshChecks(); }));
}

/* ④ 장르 바꾸기 — 공통 빌드업 + 결말 두 개 */
function buildSwapWork(work, st, rerender, refreshChecks){
  if(!Array.isArray(st.setup)) st.setup=["","",""];
  const setup=document.createElement("div"); setup.className="plan-block";
  setup.innerHTML=`<label>공통 빌드업</label><p class="plan-guide">결말을 들키지 않게 — 공포로도 코미디로도 갈 수 있게 쓴다. 비트마다 기대를 조금씩 키운다.</p>`;
  st.setup.forEach((v,i)=>{
    const ta=document.createElement("textarea"); ta.className="ta-line pr-cut"; ta.placeholder=`비트 ${i+1}`; ta.value=v||"";
    ta.oninput=()=>{ st.setup[i]=ta.value; save(); refreshChecks(); };
    setup.appendChild(ta);
  });
  work.appendChild(setup);
  const row=document.createElement("div"); row.className="plan-row";
  row.appendChild(practiceField("공포 결말","터진 것이 위협이다 — 대가가 있고, 되돌릴 수 없다.",st.horror,"예: 관리인이 말한다. \"그 옆집은 10년째 비어 있어요.\"",v=>{ st.horror=v; save(); refreshChecks(); },"pr-horror"));
  row.appendChild(practiceField("코미디 결말","터진 것이 무해하거나 어이없다 — 긴장이 웃음으로 풀린다.",st.comedy,"예: 옆집 사람이 찾아온다. \"밤마다 그쪽에서 노크를 하셔서…\"",v=>{ st.comedy=v; save(); refreshChecks(); },"pr-comedy"));
  work.appendChild(row);
  work.appendChild(practiceField("돌아보기","같은 빌드업에서 두 결말을 가른 것은 무엇이었나?",st.reflect,"예: 노크한 존재가 사람이냐 아니냐. 위협이 남느냐, 오해로 풀리느냐.",v=>{ st.reflect=v; save(); refreshChecks(); }));
}

/* ⑤ 정보 통제 표 */
function buildInfoWork(work, st, rerender, refreshChecks){
  if(!Array.isArray(st.rows)||!st.rows.length) st.rows=blankBuildupState("info").rows;
  const list=document.createElement("div"); list.className="pr-info-list";
  st.rows.forEach((r,i)=>{
    const box=document.createElement("div"); box.className="plan-block pr-info-row";
    box.innerHTML=`<div class="pr-beat-head"><span class="pr-beat-num">장면 ${i+1}</span>
        <span class="pr-beat-tools"><button type="button" class="chip-x pr-del" title="삭제" ${st.rows.length<=1?"disabled":""}>${ICONS.close}</button></span></div>
      <textarea class="ta-line pr-info-text" placeholder="무슨 일이 일어나는 장면인가"></textarea>
      <div class="plan-row">
        <div class="pr-info-cell"><label>독자가 아는 것</label><textarea class="ta-line pr-info-reader" placeholder="예: 소파 밑에 무언가 들어간 것을 봤다"></textarea></div>
        <div class="pr-info-cell"><label>인물이 아는 것</label><textarea class="ta-line pr-info-chara" placeholder="예: 아무것도 모른다"></textarea></div>
      </div>
      <div class="pr-gap"><span class="pr-label">누가 더 아는가</span></div>
      <div class="pr-gap-effect"></div>`;
    const bind=(sel,key)=>{ const ta=box.querySelector(sel); ta.value=r[key]||""; ta.oninput=()=>{ r[key]=ta.value; save(); refreshChecks(); }; };
    bind(".pr-info-text","text"); bind(".pr-info-reader","reader"); bind(".pr-info-chara","chara");
    const gapBox=box.querySelector(".pr-gap"), eff=box.querySelector(".pr-gap-effect");
    const showEffect=()=>{ const g=INFO_GAPS.find(x=>x.id===r.gap); eff.textContent=g?"→ "+g.effect[st.genre==="코미디"?"코미디":"공포"]:""; eff.className="pr-gap-effect"+(r.gap==="same"?" weak":""); };
    INFO_GAPS.forEach(g=>{
      const b=document.createElement("button"); b.type="button"; b.className="opt-btn"+(r.gap===g.id?" on":""); b.textContent=g.label;
      b.onclick=()=>{ r.gap=g.id; save(); gapBox.querySelectorAll(".opt-btn").forEach(x=>x.classList.remove("on")); b.classList.add("on"); showEffect(); refreshChecks(); };
      gapBox.appendChild(b);
    });
    showEffect();
    box.querySelector(".pr-del").onclick=()=>{
      if((r.text||r.reader||r.chara).trim() && !confirm(`장면 ${i+1}을(를) 삭제할까요?`)) return;
      st.rows.splice(i,1); save(); rerender();
    };
    list.appendChild(box);
  });
  work.appendChild(list);
  const add=document.createElement("button"); add.type="button"; add.className="btn ghost sm pr-add"; add.textContent="+ 장면 추가";
  add.disabled=st.rows.length>=10;
  add.onclick=()=>{ st.rows.push({id:uid(), text:"", reader:"", chara:"", gap:""}); save(); rerender(); };
  work.appendChild(add);
}

/* 자가 점검 — [{ok, label, tip, optional}] */
function buildupChecks(id, st){
  const has=s=>!!(s&&String(s).trim());
  const out=[];
  if(id==="reverse"){
    const beats=st.beats||[], filled=beats.filter(b=>has(b.text));
    const ts=beats.map(b=>b.tension);
    let maxJump=0; for(let i=1;i<ts.length;i++) maxJump=Math.max(maxJump, ts[i]-ts[i-1]);
    out.push({ok:has(buildupPromptText(id,st)), label:"결말이 정해져 있다", tip:"직접 입력을 골랐다면 결말을 써 주세요."});
    out.push({ok:filled.length>=3, label:"빌드업 비트를 3개 이상 썼다", tip:"결말까지 가는 계단이 최소 세 칸은 있어야 합니다."});
    out.push({ok:ts.length>0&&ts[0]<=4, label:"낮은 긴장에서 시작한다 (첫 비트 4 이하)", tip:"처음부터 무서우면(웃기면) 올라갈 곳이 없습니다. 먼저 평범한 일상이나 규칙을 보여주세요."});
    out.push({ok:maxJump<=4, label:"한 번에 확 뛰지 않는다 (이웃한 비트의 긴장도 차이 4 이하)", tip:"긴장이 갑자기 뛰는 곳 사이에 비트를 하나 더 넣어 보세요."});
    out.push({ok:ts.length>0&&Math.max(...ts)>=7, label:"충분히 조이는 순간이 있다 (가장 높은 비트 7 이상)", tip:"결말 전에 독자가 숨을 참게 되는 비트가 하나는 있어야 합니다."});
    out.push({ok:ts.some((t,i)=>i>0&&t<ts[i-1]), label:"한 번 풀어주는 순간이 있다 (가짜 안심)", tip:"긴장도를 잠깐 내려 보세요. 풀렸다가 터지면 더 세게 느껴집니다.", optional:true});
  }else if(id==="three"){
    out.push({ok:has(st.first)&&has(st.second), label:"① 확립과 ② 반복을 썼다", tip:"패턴을 두 번 보여줘야 독자가 세 번째를 예상합니다."});
    out.push({ok:has(st.expect), label:"독자의 예상을 적었다", tip:"무엇을 비틀지 알려면 독자가 무엇을 기대하는지 먼저 알아야 합니다."});
    out.push({ok:has(st.third), label:"③ 깨기를 썼다", tip:""});
    if(has(st.third)&&has(st.second))
      out.push({ok:st.third.trim().length<=st.second.trim().length, label:"③이 ②보다 짧다", tip:"터지는 부분은 짧을수록 셉니다. 설명을 덜어내 보세요.", optional:true});
  }else if(id==="stretch"){
    const all=(arr,n)=>Array.isArray(arr)&&arr.slice(0,n).filter(has).length===n;
    out.push({ok:has(buildupPromptText(id,st)), label:"늘릴 순간이 정해져 있다", tip:""});
    out.push({ok:all(st.v1,1)&&all(st.v3,3), label:"1컷 · 3컷 버전을 다 썼다", tip:""});
    out.push({ok:all(st.v7,7), label:"7컷 버전을 다 썼다", tip:"순간 자체만으로 7컷을 채우기 어렵다면 도구를 써 보세요."});
    const used=new Set(); (st.v7||[]).forEach(v=>{ const m=String(v||"").match(/^\[([^\]]+)\]/); if(m) used.add(m[1]); });
    out.push({ok:used.size>=3, label:`7컷 버전에 늘리기 도구를 3종류 이상 썼다 (지금 ${used.size}종류)`, tip:"같은 컷을 반복하면 늘어집니다. 소리 · 반응 · 디테일처럼 컷마다 다른 것을 더해 보세요."});
    out.push({ok:has(st.reflect), label:"세 버전을 비교해 돌아봤다", tip:""});
  }else if(id==="swap"){
    out.push({ok:has(buildupPromptText(id,st)), label:"출발 상황이 정해져 있다", tip:""});
    out.push({ok:(st.setup||[]).filter(has).length>=3, label:"공통 빌드업 비트를 3개 썼다", tip:""});
    out.push({ok:has(st.horror)&&has(st.comedy), label:"공포 결말과 코미디 결말을 둘 다 썼다", tip:"두 결말이 모두 같은 빌드업에서 자연스럽게 나오는지 확인하세요."});
    out.push({ok:has(st.reflect), label:"무엇이 장르를 갈랐는지 돌아봤다", tip:""});
  }else if(id==="info"){
    const rows=(st.rows||[]).filter(r=>has(r.text));
    out.push({ok:rows.length>=3, label:"장면을 3개 이상 썼다", tip:""});
    out.push({ok:rows.length>0&&rows.every(r=>r.gap), label:"모든 장면에 '누가 더 아는가'를 골랐다", tip:""});
    out.push({ok:rows.some(r=>r.gap==="reader"), label:"독자가 더 아는 장면이 있다", tip:st.genre==="코미디"?"독자만 아는 비밀을 하나 만들어 보세요 — 인물이 모르고 행동할 때 웃음이 쌓입니다.":"독자에게 위험을 먼저 알려주세요 — 그 순간부터 모든 평범한 장면이 조마조마해집니다."});
    out.push({ok:rows.length>0&&!rows.every(r=>r.gap==="same"), label:"모든 장면이 '똑같이 안다'는 아니다", tip:"정보 차이가 없으면 기다림이 생기지 않습니다."});
  }
  return out;
}
function renderBuildupChecks(box, checks){
  const need=checks.filter(c=>!c.optional), done=need.filter(c=>c.ok).length;
  box.innerHTML=`<div class="pr-checks-head"><span class="pr-label">자가 점검</span><span class="pr-checks-score${done===need.length?" all":""}">${done} / ${need.length}</span></div>`
    +checks.map(c=>`<div class="pr-check ${c.ok?"ok":c.optional?"opt":"no"}">
      <span class="pr-check-mark">${c.ok?"✓":c.optional?"☆":"·"}</span>
      <span><b>${esc(c.label)}</b>${c.optional?' <span class="pr-sub">(선택)</span>':""}${!c.ok&&c.tip?`<br><span class="pr-check-tip">${esc(c.tip)}</span>`:""}</span></div>`).join("");
}

/* 텍스트로 복사 — 과제 제출란이나 메모에 붙여넣기 좋게 */
function buildupPlainText(ex, st){
  const L=[`[빌드업 실습 ${ex.num} ${ex.title}]`];
  const t=s=>String(s||"").trim()||"(비어 있음)";
  if(st.genre && ex.id!=="swap") L.push(`장르: ${st.genre}`);
  if(ex.id==="reverse"){
    L.push(`결말: ${t(buildupPromptText(ex.id,st))}`, "");
    (st.beats||[]).forEach((b,i)=>L.push(`${i+1} (긴장 ${b.tension}) ${t(b.text)}`));
    L.push(`→ 결말 (긴장 10)`);
  }else if(ex.id==="three"){
    L.push(`상황: ${t(buildupPromptText(ex.id,st))}`, "", `① 확립: ${t(st.first)}`, `② 반복: ${t(st.second)}`, `❓ 독자의 예상: ${t(st.expect)}`, `③ 깨기: ${t(st.third)}`);
  }else if(ex.id==="stretch"){
    L.push(`순간: ${t(buildupPromptText(ex.id,st))}`);
    [["v1","1컷"],["v3","3컷"],["v7","7컷"]].forEach(([k,n])=>{ L.push("", `■ ${n}`); (st[k]||[]).forEach((v,i)=>L.push(`${i+1}. ${t(v)}`)); });
    L.push("", `돌아보기: ${t(st.reflect)}`);
  }else if(ex.id==="swap"){
    L.push(`출발: ${t(buildupPromptText(ex.id,st))}`, "", "공통 빌드업:");
    (st.setup||[]).forEach((v,i)=>L.push(`${i+1}. ${t(v)}`));
    L.push("", `공포 결말: ${t(st.horror)}`, `코미디 결말: ${t(st.comedy)}`, "", `돌아보기: ${t(st.reflect)}`);
  }else if(ex.id==="info"){
    (st.rows||[]).forEach((r,i)=>{
      const g=INFO_GAPS.find(x=>x.id===r.gap);
      L.push("", `장면 ${i+1}: ${t(r.text)}`, `  독자가 아는 것: ${t(r.reader)}`, `  인물이 아는 것: ${t(r.chara)}`,
        `  → ${g?g.label+" · "+g.effect[st.genre==="코미디"?"코미디":"공포"]:"(선택 안 함)"}`);
    });
  }
  return L.join("\n");
}

/* ===== 🎭 클리셰 비틀기 실습 (2026-10-15) =====
   「만화 장르론 — 클리셰 비틀기」 강의를 직접 써 보며 익히는 연습 5가지:
   클리셰 지도(단어/문법) → 비틀기 감별(네 레버) → 네 레버 돌리기 → 도구 6가지 → 비틀기 기획안(수업 과제 양식).
   화면 틀·예시 패널·자가 점검은 빌드업 실습과 같은 것을 쓴다(practicePageShell, renderPracticeAside, renderBuildupChecks).
   작성 내용은 계정 단위(DB.practice.cliche)로 저장된다. 장르 지도·제시문·사례는 data.js CLICHE_GENRES / CLICHE_PROMPTS / CLICHE_CASES */
let clicheStep="map";

const CLICHE_INTRO=`<b>클리셰</b>는 너무 많이 찍어서 닳아 버린 장치입니다. 동시에 독자와 이미 공유하고 있는 <b>약속</b>이기도 합니다 — 설명 없이 빨리 이해시키고(경제성), 그 장르를 고른 독자가 원하는 쾌감을 약속합니다.
  문제는 독자가 장면을 '읽지 않고 알아보고' 넘어갈 때입니다(자동화). <b>비틀기</b>는 그 장면을 다시 '보게' 만드는 것 — 장르 안에서 하는 낯설게 하기입니다.
  <ul class="pr-intro-list">
    <li><b>비판적 차이를 둔 반복</b> — 반복이 없으면 독자가 원래 클리셰를 알아보지 못하고, 차이가 없으면 그냥 클리셰다</li>
    <li><b>단어와 문법</b> — 장르는 단어(배경 · 인물형 · 소품)와 문법(그것들이 맺는 관계 · 구조)으로 되어 있다</li>
    <li><b>네 레버</b> — 무엇을(단어) · 누가(시점) · 어떻게(문법 · 형식) · 그래서(결과). 한 번에 하나만 당긴다</li>
  </ul>
  그리고 기억할 것: <b>어제의 비틀기가 오늘의 클리셰가 된다.</b> 아래 연습을 순서대로 해 보세요.`;

/* 클리셰를 읽는 다섯 칸 — 인물·설정 = 단어, 전개 = 문법, 장면·대사 = 둘이 표면에 드러난 것 */
const CLICHE_CELLS=[
  {id:"char", label:"인물", layer:"단어", guide:"이 장르에 늘 나오는 인물형", ph:"늘 나오는 인물형을 쉼표로 이어서"},
  {id:"set", label:"설정", layer:"단어", guide:"배경 · 세계의 규칙 · 소품", ph:"배경 · 규칙 · 소품을 쉼표로 이어서"},
  {id:"flow", label:"전개", layer:"문법", guide:"사건이 늘 흘러가는 순서 — 장르의 문법", ph:"○○ → ○○ → ○○ 처럼 화살표로"},
  {id:"scene", label:"장면", layer:"표면", guide:"너무 많이 본 한 장면", ph:"한 장면을 한 문장으로"},
  {id:"line", label:"대사", layer:"표면", guide:"너무 많이 들은 한마디", ph:"따옴표 안에 대사로"}
];

/* 네 레버 — 강의자 정리 틀(Altman의 의미론/통사론 + TV Tropes 분류) */
const CLICHE_LEVERS=[
  {id:"what", name:"무엇을", layer:"단어", q:"배경 · 인물형 · 소품을 바꾸면?", hint:"문법은 남기고 단어만 바꾼다. 다른 장르의 단어를 옮겨 오면 장르 이식."},
  {id:"who", name:"누가", layer:"시점", q:"누구의 자리에서 보면?", hint:"악역 · 조연 · 엑스트라 · 독자의 자리에서 같은 이야기를 본다."},
  {id:"how", name:"어떻게", layer:"문법 · 형식", q:"순서 · 목표 · 보여주는 방식을 바꾸면?", hint:"끝에서 시작하기, 목표 뒤집기, 낯선 형식으로 보여주기."},
  {id:"sowhat", name:"그래서", layer:"결과", q:"그 클리셰를 끝까지 따라가면?", hint:"진지하게 끝까지 밀어붙여 대가와 결과를 보여준다(해체)."}
];
/* 비틀기 도구 6가지 — TV Tropes "Playing With a Trope" 중 창작에 바로 쓸 것 + 장르 이식 */
const CLICHE_TOOLS=[
  {id:"subvert", name:"반전", en:"Subverted", desc:"기대를 세운 뒤 배반한다. 독자가 그 클리셰를 예상하도록 먼저 세팅해야 성립한다.", ph:"세팅해 둔 기대가 어떻게 배반되는가"},
  {id:"invert", name:"역전", en:"Inverted", desc:"구도의 자리를 바꾼다(강자↔약자, 쫓는 쪽↔쫓기는 쪽). 성별 반전이 가장 흔하지만 그것만은 아니다.", ph:"누구와 누구의 자리를 바꾸는가"},
  {id:"decon", name:"해체", en:"Deconstructed", desc:"클리셰를 평소보다 훨씬 진지하게, 끝까지 따라가서 그것이 얼마나 비현실적이거나 잔인한지 드러낸다.", ph:"이 클리셰가 현실이라면 끝에 무엇이 남는가"},
  {id:"recon", name:"재구성", en:"Reconstructed", desc:"해체로 드러난 문제를 인정한 상태에서, 그 클리셰를 다시 믿을 만하게 세운다.", ph:"문제를 알고도 왜 다시 이 클리셰를 선택하는가"},
  {id:"lamp", name:"대놓고 지적하기", en:"Lampshaded", desc:"인물이 클리셰를 말로 언급한다. 클리셰를 그대로 쓰면서도 독자에게 '우리도 알아'라고 윙크한다.", ph:"인물의 대사로 — 예: \"이거 그거네, ○○ 클리셰\""},
  {id:"transplant", name:"장르 이식", en:"", desc:"A 장르의 문법 + B 장르의 단어. 같은 문법을 공유하는 장르끼리 이식이 쉽다.", ph:"이 클리셰의 문법을 어느 장르의 단어에 옮겨 심는가"}
];
/* ⑤ 기획안 — 스스로 점검(O/X). 강의노트 53~54번(비틀기가 실패하는 이유, 역클리셰) */
const CLICHE_SELF_CHECKS=[
  {id:"keep", q:"원래 쾌감이 남아 있다 (또는 더 나은 쾌감으로 대체했다)", tip:"장르 독자는 그 쾌감 때문에 왔다. 다 빼면 떠난다."},
  {id:"setup", q:"비틀기 전에 원래 클리셰를 먼저 세팅했다", tip:"세팅 없는 반전은 그냥 '이상한 전개'다."},
  {id:"one", q:"레버를 하나만 당겼다", tip:"레버를 다 당기면 독자가 원래 클리셰를 알아보지 못한다."},
  {id:"reason", q:"비틀기 말고도 이 이야기를 하는 이유가 있다", tip:"비틀기 자체가 목적이면 한 번 웃고 끝난다."},
  {id:"fresh", q:"이 비틀기가 이미 흔한 '역클리셰'는 아니다", tip:"악역영애물처럼 비틀기도 퍼지면 클리셰가 된다. 비슷한 작품을 찾아보자."}
];

const PRACTICE_CLICHE_EXERCISES=[
  {id:"map", num:"①", title:"클리셰 지도", summary:"장르 하나의 클리셰를 다섯 칸에 채우고, 가장 지겨운 하나를 고른다",
   concept:`비틀려면 먼저 정확히 알아야 합니다. 장르 하나를 골라 <b>인물 · 설정 · 전개 · 장면 · 대사</b> 다섯 칸에 "너무 많이 본 것"을 채워 보세요.<br>
     인물 · 설정은 장르의 <b>단어</b>(의미론), 전개는 장르의 <b>문법</b>(통사론), 장면 · 대사는 그 둘이 표면에 드러난 것입니다.
     같은 문법에 단어만 바꿀 수도 있고(로판의 '공작가'를 '아이돌 기획사'로 바꿔도 '운명을 알고 바꾼다'는 문법은 남는다), 같은 단어로 다른 문법을 쓸 수도 있습니다.<br>
     마지막으로 <b>가장 지겨운 클리셰 하나</b>를 고르고, 그게 단어 문제인지 문법 문제인지 표시하세요. ③~⑤ 연습의 재료가 됩니다.`},
  {id:"spot", num:"②", title:"비틀기 감별", summary:"실제 작품이 네 레버 중 무엇을 당겼는지 맞혀 본다",
   concept:`아래 작품들은 모두 익숙한 클리셰를 비틀어 새로워졌고, 그중 몇은 아예 새 장르가 됐습니다. 사례마다 <b>원래 클리셰</b>와 <b>비튼 지점</b>을 읽고, 네 레버 중 어느 것을 가장 크게 당겼는지 골라 보세요. 고르면 해설이 열립니다.<br>
     <b>무엇을</b> = 단어를 바꾸거나 다른 장르에서 옮겨 옴 · <b>누가</b> = 누구의 자리에서 보는가 · <b>어떻게</b> = 구조 · 목표 · 보여주는 방식 · <b>그래서</b> = 클리셰를 끝까지 따라간 결과<br>
     한 작품이 여러 레버를 함께 쓰기도 합니다. 해설은 수업에서 정리한 기준이니, 다르게 생각했다면 맨 아래 '돌아보기'에 이유를 적어 보세요.`},
  {id:"levers", num:"③", title:"네 레버 돌리기", summary:"클리셰 하나를 무엇을 · 누가 · 어떻게 · 그래서로 각각 비튼다",
   concept:`같은 클리셰 하나를 네 레버로 <b>하나씩</b> 비틀어 봅니다. 한 버전에 레버 하나만 — 다 당기면 독자가 원래 클리셰를 알아보지 못합니다(반복이 사라짐).<br>
     먼저 이 클리셰가 <b>왜 살아남았는지</b>, 독자에게 어떤 쾌감을 주는지 적으세요. 비틀어도 그 쾌감이 남거나, 다른 쾌감으로 대체돼야 합니다.<br>
     네 버전을 다 쓰면 가장 좋은 하나를 고르세요. 그리고 좋은 비틀기는 금방 장르가 됩니다 — 이미 그런 작품이 있는지도 떠올려 보세요.`,
   examples:{
     "트럭 전생":{setup:["클리셰","트럭에 치여 이세계로 전생했다."],
       steps:[["쾌감","답답한 현실에서 벗어나 새 세계에서 다시 시작하는 해방감","먼저 적기"],
              ["무엇을","이세계 대신 1998년의 우리 동네로 전생한다. '다른 세계에서 새 삶'이라는 문법은 그대로, 세계라는 단어만 바꿨다.","단어"],
              ["누가","치인 사람이 아니라 트럭 기사의 이야기. 매일 누군가를 이세계로 보내야 하는 '전생 트럭' 기사의 직업 고충.","시점"],
              ["어떻게","이세계 모험이 다 끝나고 현실로 돌아온 '이후'에서 시작한다.","문법 · 형식"],
              ["그래서","전생해도 현실의 문제(빚 · 우울 · 인간관계)가 그대로 따라온다. 도망친 곳에 낙원은 없다는 것을 끝까지 보여준다.","결과"]],
       point:"'어떻게' 버전은 이미 '귀환자물'이라는 하위 장르로 있다. 좋은 비틀기는 금방 장르가 된다. (강의 예시 — 비슷한 기존 작품이 있을 수 있음)"}
   }},
  {id:"tools", num:"④", title:"비틀기 도구 6가지", summary:"반전 · 역전 · 해체 · 재구성 · 대놓고 지적하기 · 장르 이식",
   concept:`레버가 '무엇을 바꿀까'라면, 도구는 '어떻게 비틀까'입니다. 같은 클리셰에 도구를 <b>세 가지 이상</b> 써 보세요.<br>
     <b>반전</b>과 <b>역전</b>은 자주 헷갈립니다. 반전은 기대를 세운 뒤 배반하는 것, 역전은 구도의 자리를 바꾸는 것입니다.
     그리고 클리셰를 아예 안 쓰는 것(회피)은 반전이 아닙니다 — 반전은 독자가 그 클리셰를 <b>예상하도록 먼저 세팅</b>해야 성립합니다. 그래서 반전 칸에는 세팅부터 적습니다.`,
   examples:{
     "학원 로맨스":{setup:["클리셰","차가운 완벽남이 평범한 여주에게만 다정하다."],
       steps:[["반전","세팅: 완벽남이 매일 여주를 따라다니며 차갑게 지켜본다(독자: 반했구나). → 사실은 여주가 빌려 간 카메라를 돌려받으려는 것.","Subverted"],
              ["역전","평범한 여주가 차갑고, 완벽남이 매달리는 쪽이 된다.","Inverted"],
              ["해체","차가운 태도를 진지하게 따라가 보면 그건 매력이 아니라 상대를 지치게 하는 감정적 방치다. 여주는 결국 지쳐서 떠난다.","Deconstructed"],
              ["재구성","그 차가움이 상처에서 왔다는 걸 인정하고, 남주가 스스로 말하는 법을 배우며 관계를 다시 세운다.","Reconstructed"],
              ["대놓고 지적하기","여주: \"아, 이거 그거네. 나한테만 다정한 차가운 완벽남. 다음엔 우산 씌워 주지?\"","Lampshaded"],
              ["장르 이식","'거리를 좁힌다'는 문법을 오컬트로 — 차가운 완벽남은 사실 학교의 지박령이고, 여주에게만 보인다.","A 문법 + B 단어"]],
       point:"같은 클리셰라도 도구마다 전혀 다른 작품이 된다. 해체 → 재구성은 짝으로 쓰기 좋다."}
   }},
  {id:"plan", num:"⑤", title:"비틀기 기획안", summary:"클리셰 → 쾌감 → 레버 하나 → 로그라인 → 3컷 콘티",
   concept:`수업 과제 '클리셰 비틀기 기획안'의 워크시트입니다. 가장 중요한 단계는 <b>② 왜 살아남았나</b>와 <b>④ 쾌감을 어떻게 남기나</b>입니다 — 비틀기 전에 그 클리셰가 어떤 쾌감을 주는지 먼저 알아야 합니다.<br>
     비틀기가 실패하는 이유는 세 가지입니다. 쾌감을 다 빼면 독자가 떠나고, 세팅 없는 반전은 그냥 이상한 전개가 되고, 비틀기 자체가 목적이면 한 번 웃고 끝납니다.<br>
     3컷 콘티는 그림 실력이 아니라 <b>비튼 순간을 어떻게 보여주는가</b>를 봅니다. 오래 남는 작품은 "왜 이 이야기를 하는가"라는 이유를 갖고 있습니다.`,
   examples:{
     "원펀맨":{setup:["클리셰","배틀물 — 수련해서 점점 더 강한 적을 넘는 성장 서사"],
       steps:[["① 단어/문법","문법 문제 — '성장 → 최강'이라는 순서"],
              ["② 쾌감","적을 압도하는 통쾌함"],
              ["③ 레버","어떻게 — 성장 서사의 끝(이미 최강)에서 시작한다","구조 뒤집기"],
              ["④ 쾌감 처리","남긴 것: 한 방에 끝내는 통쾌함 / 더한 것: 너무 강해서 생기는 허무 개그"],
              ["⑤ 로그라인","취미로 히어로를 하다 너무 강해져 버린 남자가, 모든 적을 한 방에 이겨 버리는 바람에 싸움의 설렘을 잃는다."],
              ["⑦ 3컷","1 거대한 괴인이 도시를 짓밟으며 등장(정석 세팅) · 2 주인공이 무심한 얼굴로 다가간다 · 3 한 방. 괴인은 산산조각, 주인공은 \"…또 한 방이네.\""]],
       point:"비틀어도 원래 쾌감(통쾌함)은 한 방으로 남겼다. 그래서 배틀물 독자가 떠나지 않는다. (강의 예시를 바탕으로 정리)"},
     "천리마마트":{setup:["클리셰","경영물 — 망해가는 가게를 주인공이 살려낸다"],
       steps:[["① 단어/문법","문법 문제 — '살린다'는 목표"],
              ["② 쾌감","가게가 살아나는 성공의 쾌감, 무시받던 쪽이 이기는 통쾌함"],
              ["③ 레버","어떻게 — 주인공의 목표를 정반대로 뒤집는다","목표 뒤집기"],
              ["④ 쾌감 처리","남긴 것: 가게가 살아나는 쾌감 / 더한 것: 의도와 결과가 엇나가는 블랙코미디"],
              ["⑤ 로그라인","그룹의 유배지로 좌천된 이사가 마트를 망하게 하려 하지만, 하는 일마다 대박이 난다."],
              ["⑦ 3컷","1 이사가 직원들에게 말도 안 되는 행사를 지시한다 · 2 직원들 경악 · 3 다음 날 마트 앞에 끝없는 줄, 이사는 절망한다"]],
       point:"목표만 뒤집고 마트 · 직원 · 경영이라는 단어는 그대로 뒀다 — 독자가 원래 클리셰를 알아보기 때문에 비튼 것이 보인다. (강의 예시를 바탕으로 정리)"}
   }}
];

function practiceClicheStore(){
  if(!DB.practice||typeof DB.practice!=="object") DB.practice={};
  if(!DB.practice.cliche||typeof DB.practice.cliche!=="object") DB.practice.cliche={};
  return DB.practice.cliche;
}
function blankClicheState(id){
  if(id==="map")    return {genre:(CLICHE_GENRES[0]||{}).name||"", genreCustom:"", cells:{}, worst:"", worstKind:"", worstWhy:"", alive:""};
  if(id==="spot")   return {picks:{}, reflect:""};
  if(id==="levers") return {prompt:0, custom:"", pleasure:"", what:"", who:"", how:"", sowhat:"", pick:"", pickWhy:"", exists:""};
  if(id==="tools")  return {prompt:0, custom:"", subvertSetup:"", subvert:"", invert:"", decon:"", recon:"", lamp:"", transplant:""};
  if(id==="plan")   return {prompt:0, custom:"", kind:"", pleasure:"", lever:"", tool:"", keep:"", add:"", logline:"", why:"", cuts:["","",""], self:{}, similar:""};
  return {};
}
function clicheState(id){
  const store=practiceClicheStore();
  if(!store[id]||typeof store[id]!=="object") store[id]=blankClicheState(id);
  return store[id];
}
/* 제시문 — data.js CLICHE_PROMPTS를 [{g,t}] 한 줄로 펴서 번호로 고른다(prompt가 -1이면 직접 입력) */
function clichePromptFlat(){
  const P_=typeof CLICHE_PROMPTS!=="undefined"?CLICHE_PROMPTS:{};
  const out=[]; Object.keys(P_).forEach(g=>(P_[g]||[]).forEach(t=>out.push({g,t})));
  return out;
}
function clichePromptText(st){
  if(st.prompt===-1) return (st.custom||"").trim();
  const list=clichePromptFlat(), p=list[st.prompt]||list[0];
  return p?`${p.t} (${p.g})`:"";
}
function clicheMapGenre(st){ return st.genre==="-1" ? (st.genreCustom||"").trim() : (st.genre||""); }
const leverName=id=>(CLICHE_LEVERS.find(l=>l.id===id)||{}).name||"";

function rPracticeCliche(){
  if(!PRACTICE_CLICHE_EXERCISES.some(e=>e.id===clicheStep)) clicheStep="map";
  const body=practicePageShell({title:"클리셰 비틀기 실습", introSummary:"클리셰 비틀기란? (클리셰는 진부함인가, 독자와의 약속인가)", introHtml:CLICHE_INTRO,
    introOpen:!Object.keys(practiceClicheStore()).length, exercises:PRACTICE_CLICHE_EXERCISES, current:clicheStep,
    onPick:id=>{ clicheStep=id; }});
  renderClicheStep(body);
}

/* 지금 연습의 예시 묶음 — ① 지도는 고른 장르의 지도, ② 감별은 네 레버 표 */
function clicheExamples(ex, st){
  if(ex.id==="map"){
    const g=CLICHE_GENRES.find(x=>x.name===st.genre)||CLICHE_GENRES[0];
    if(!g) return {};
    return {[g.name]:{setup:["문법", g.grammar], steps:CLICHE_CELLS.map(c=>[c.label, g.cells[c.id]||"", c.layer]),
      point:"내 지도와 비교해 보세요. 같은 문법을 공유하는 장르끼리는 이식이 쉽습니다 — 배틀물과 헌터물은 '약자가 강해진다', 로판과 회귀물은 '운명을 안다'를 공유합니다."}};
  }
  if(ex.id==="spot") return {"네 레버":{setup:["원칙","레버는 한 번에 하나만 — 다 당기면 독자가 원래 클리셰를 알아보지 못한다"],
    steps:CLICHE_LEVERS.map(l=>[l.name, `${l.q} ${l.hint}`, l.layer]),
    point:"레버는 '무엇을 바꿨나'를 묻습니다. '어떻게 비틀었나'는 ④ 도구 6가지에서 연습합니다."}};
  return ex.examples||{};
}

/* 한 연습 화면(개념 → 작업 공간 → 자가 점검 → 버튼) */
function renderClicheStep(body){
  const ex=PRACTICE_CLICHE_EXERCISES.find(e=>e.id===clicheStep);
  const st=clicheState(ex.id);
  body.innerHTML="";
  const rerender=()=>{ renderClicheStep(body); body.querySelectorAll("textarea").forEach(autoGrowTextarea); };
  const examples=clicheExamples(ex, st);

  const concept=document.createElement("div"); concept.className="pr-concept";
  const firstEx=Object.values(examples)[0];
  concept.innerHTML=`<h3 class="pr-h3">${esc(ex.num)} ${esc(ex.title)}</h3>
    <div class="pr-concept-text">${ex.concept}</div>
    ${firstEx?`<details class="pr-example"><summary>예시 보기</summary><div class="pr-example-body">${buildupExampleHtml(firstEx)}</div></details>`:""}`;
  body.appendChild(concept);
  renderPracticeAside(ex.title, examples, ex.id==="map"?st.genre:null);

  const work=document.createElement("div"); work.className="pr-work";
  body.appendChild(work);
  const checksBox=document.createElement("div"); checksBox.className="pr-checks";
  const refreshChecks=()=>renderBuildupChecks(checksBox, clicheChecks(ex.id, st));

  const builders={map:buildClicheMapWork, spot:buildClicheSpotWork, levers:buildClicheLeversWork, tools:buildClicheToolsWork, plan:buildClichePlanWork};
  builders[ex.id](work, st, rerender, refreshChecks);

  body.appendChild(checksBox);
  refreshChecks();

  const actions=document.createElement("div"); actions.className="pr-actions";
  const copyBtn=document.createElement("button"); copyBtn.type="button"; copyBtn.className="btn ghost sm";
  copyBtn.innerHTML=`${ICONS.copy} 텍스트로 복사`;
  copyBtn.title="작성한 내용을 글로 복사합니다 (과제 제출 · 메모에 붙여넣기용)";
  copyBtn.onclick=()=>{
    const txt=clichePlainText(ex, st);
    const done=()=>{ copyBtn.textContent="복사됨"; setTimeout(()=>{ copyBtn.innerHTML=`${ICONS.copy} 텍스트로 복사`; },1200); };
    if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, ()=>prompt("아래 내용을 복사하세요", txt));
    else prompt("아래 내용을 복사하세요", txt);
  };
  const resetBtn=document.createElement("button"); resetBtn.type="button"; resetBtn.className="btn danger sm";
  resetBtn.textContent="처음부터 다시";
  resetBtn.onclick=()=>{
    if(!confirm(`'${ex.title}'에 작성한 내용을 모두 지우고 처음부터 시작할까요?`)) return;
    practiceClicheStore()[ex.id]=blankClicheState(ex.id); save(); rerender();
  };
  actions.append(copyBtn, resetBtn);
  body.appendChild(actions);
}

/* 알약 버튼 한 줄 — options [{id,label,title?}]. toggle이면 다시 누를 때 선택 해제("") */
function practicePills(label, options, value, onPick, toggle){
  const d=document.createElement("div"); d.className="pr-genre";
  if(label) d.innerHTML=`<span class="pr-label">${label}</span>`;
  options.forEach(o=>{
    const b=document.createElement("button"); b.type="button";
    b.className="opt-btn"+(value===o.id?" on":""); b.textContent=o.label; if(o.title) b.title=o.title;
    b.onclick=()=>{
      const nv=(toggle && value===o.id) ? "" : o.id;
      if(nv===value && !toggle) return;
      value=nv;
      d.querySelectorAll(".opt-btn").forEach(x=>x.classList.remove("on"));
      if(nv) b.classList.add("on");
      onPick(nv);
    };
    d.appendChild(b);
  });
  return d;
}

/* 비틀 클리셰 고르기 — 장르별 묶음 + 무작위 + 직접 입력 + ① 지도에서 가져오기 */
function clichePromptPicker(st, label, rerender, refreshChecks){
  const list=clichePromptFlat();
  const groups={}; list.forEach((p,i)=>{ (groups[p.g]=groups[p.g]||[]).push(`<option value="${i}">${esc(p.t)}</option>`); });
  const worst=String((practiceClicheStore().map||{}).worst||"").trim();
  const d=document.createElement("div"); d.className="plan-block pr-prompt";
  d.innerHTML=`<label>${esc(label)}</label>
    <div class="pr-prompt-row">
      <select class="pr-prompt-sel">${Object.keys(groups).map(g=>`<optgroup label="${esc(g)}">${groups[g].join("")}</optgroup>`).join("")}<option value="-1">직접 입력…</option></select>
      <button type="button" class="btn ghost sm pr-dice" title="다른 클리셰를 무작위로 고릅니다">무작위</button>
    </div>
    ${worst?`<button type="button" class="pr-from-map" title="${esc(worst)}">↳ ① 클리셰 지도에서 고른 '가장 지겨운 클리셰' 가져오기</button>`:""}
    <textarea class="ta-line pr-custom" placeholder="비틀 클리셰를 직접 쓰세요 (예: 계약 결혼한 두 사람이 결국 진짜 사랑에 빠진다)" ${st.prompt===-1?"":"hidden"}></textarea>`;
  const sel=d.querySelector(".pr-prompt-sel"), custom=d.querySelector(".pr-custom");
  sel.value=String(st.prompt===-1?-1:Math.min(st.prompt, Math.max(list.length-1,0)));
  custom.value=st.custom||"";
  sel.onchange=()=>{ st.prompt=Number(sel.value); save(); rerender(); };
  d.querySelector(".pr-dice").onclick=()=>{
    if(list.length<2) return;
    let n; do{ n=Math.floor(Math.random()*list.length); }while(n===st.prompt);
    st.prompt=n; save(); rerender();
  };
  const fm=d.querySelector(".pr-from-map");
  if(fm) fm.onclick=()=>{
    if(st.prompt===-1 && (st.custom||"").trim() && st.custom.trim()!==worst && !confirm("직접 입력한 클리셰를 지도에서 고른 것으로 바꿀까요?")) return;
    st.prompt=-1; st.custom=worst; save(); rerender();
  };
  custom.oninput=()=>{ st.custom=custom.value; save(); refreshChecks(); };
  return d;
}

/* ① 클리셰 지도 */
function buildClicheMapWork(work, st, rerender, refreshChecks){
  if(!st.cells||typeof st.cells!=="object") st.cells={};
  const opts=CLICHE_GENRES.map(g=>({id:g.name, label:g.name})).concat([{id:"-1", label:"직접 입력"}]);
  work.appendChild(practicePills("장르", opts, st.genre, v=>{ st.genre=v; practiceAsideGenre=null; save(); rerender(); }));
  if(st.genre==="-1"){
    const gc=document.createElement("input"); gc.type="text"; gc.className="pr-genre-custom"; gc.placeholder="장르 이름 (예: 오피스 로맨스, 좀비 아포칼립스)";
    gc.value=st.genreCustom||""; gc.oninput=()=>{ st.genreCustom=gc.value; save(); refreshChecks(); };
    work.appendChild(gc);
  }
  CLICHE_CELLS.forEach(c=>{
    work.appendChild(practiceField(`${esc(c.label)} <span class="pr-layer pr-layer-${c.layer==="문법"?"g":c.layer==="단어"?"w":"s"}">${esc(c.layer)}</span>`, esc(c.guide),
      st.cells[c.id], c.ph, v=>{ st.cells[c.id]=v; save(); refreshChecks(); }));
  });
  const worst=document.createElement("div"); worst.className="plan-block pr-worst";
  worst.innerHTML=`<label>가장 지겨운 클리셰 하나</label><p class="plan-guide">위에서 쓴 것 중 하나, 또는 새로 하나. ③~⑤ 연습에서 [지도에서 가져오기]로 불러올 수 있습니다.</p>
    <textarea class="ta-line pr-worst-text" placeholder="예: 동료가 쓰러지자 주인공이 숨겨진 힘에 각성한다"></textarea>`;
  const wt=worst.querySelector(".pr-worst-text"); wt.value=st.worst||"";
  wt.oninput=()=>{ st.worst=wt.value; save(); refreshChecks(); };
  worst.appendChild(practicePills("무엇이 지겨운가", [{id:"word",label:"단어 문제",title:"인물형 · 배경 · 소품이 지겹다"},{id:"grammar",label:"문법 문제",title:"사건이 흘러가는 순서 · 관계가 지겹다"}],
    st.worstKind, v=>{ st.worstKind=v; save(); refreshChecks(); }, true));
  const why=document.createElement("textarea"); why.className="ta-line"; why.placeholder="이유 한 줄 — 예: 각성할 걸 다 아니까 동료가 쓰러져도 긴장이 안 된다";
  why.value=st.worstWhy||""; why.oninput=()=>{ st.worstWhy=why.value; save(); refreshChecks(); };
  worst.appendChild(why);
  work.appendChild(worst);
  work.appendChild(practiceField("아직 살아 있는 관습 <span class=\"pr-sub\">(선택)</span>","같은 장치라도 살아 있으면 관습이고, 독자가 감흥 없이 넘기면 클리셰다. 최근 본 작품에서 '이건 관습인데 아직 살아 있다'고 느낀 장면은?",
    st.alive, "예: 회귀물 1화의 \"눈을 떠 보니 10년 전\" — 한 줄로 설명을 다 해 줘서 여전히 편하다", v=>{ st.alive=v; save(); refreshChecks(); }));
}

/* ② 비틀기 감별 — 사례 카드 + 레버 고르기 + 해설 */
function buildClicheSpotWork(work, st, rerender, refreshChecks){
  if(!st.picks||typeof st.picks!=="object") st.picks={};
  const score=document.createElement("div"); score.className="pr-spot-score";
  const drawScore=()=>{
    const picked=CLICHE_CASES.filter(c=>st.picks[c.id]), ok=picked.filter(c=>st.picks[c.id]===c.lever).length;
    score.innerHTML=`고른 사례 <b>${picked.length}</b> / ${CLICHE_CASES.length} · 수업 정리와 같은 답 <b>${ok}</b>`;
  };
  work.appendChild(score);
  CLICHE_CASES.forEach(c=>{
    const card=document.createElement("div"); card.className="plan-block pr-case";
    const draw=()=>{
      const pick=st.picks[c.id], ok=pick===c.lever;
      card.innerHTML=`<div class="pr-case-head"><b>${esc(c.title)}</b><span class="pr-case-sub">${esc(c.sub||"")}</span></div>
        <div class="pr-case-row"><span class="pr-case-tag">원래 클리셰</span>${esc(c.before)}</div>
        <div class="pr-case-row"><span class="pr-case-tag twist">비튼 지점</span>${esc(c.after)}</div>`;
      card.appendChild(practicePills("당긴 레버", CLICHE_LEVERS.map(l=>({id:l.id, label:l.name, title:l.q})), pick||"",
        v=>{ if(v) st.picks[c.id]=v; else delete st.picks[c.id]; save(); draw(); drawScore(); refreshChecks(); }, true));
      if(pick){
        const r=document.createElement("div"); r.className="pr-case-result "+(ok?"ok":"no");
        r.innerHTML=`<b>${ok?"✓ 수업 정리와 같습니다":`수업 정리에서는 '${esc(leverName(c.lever))}'`}</b> · 도구: ${esc(c.tool||"")}<br>${esc(c.why)}`;
        card.appendChild(r);
      }
    };
    draw();
    work.appendChild(card);
  });
  drawScore();
  work.appendChild(practiceField("돌아보기","가장 인상적인 비틀기는? 해설과 다르게 생각한 사례가 있다면 그 이유는?",
    st.reflect,"예: 원펀맨과 왓치맨은 같은 히어로물을 비틀었는데 하나는 웃기고 하나는 무겁다. 레버가 달라서인 것 같다.", v=>{ st.reflect=v; save(); refreshChecks(); }));
}

/* ③ 네 레버 돌리기 */
function buildClicheLeversWork(work, st, rerender, refreshChecks){
  work.appendChild(clichePromptPicker(st, "비틀 클리셰", rerender, refreshChecks));
  work.appendChild(practiceField("이 클리셰의 쾌감","이 클리셰는 왜 살아남았나? 독자가 이 장면에서 얻는 것(빠른 이해 · 기대 · 통쾌함 · 설렘…)은?",
    st.pleasure,"예: 답답한 현실에서 벗어나 새 세계에서 다시 시작하는 해방감",v=>{ st.pleasure=v; save(); refreshChecks(); },"pr-expect"));
  const grid=document.createElement("div"); grid.className="pr-lever-grid";
  CLICHE_LEVERS.forEach(l=>{
    grid.appendChild(practiceField(`${esc(l.name)} <span class="pr-layer">${esc(l.layer)}</span>`, `${esc(l.q)} ${esc(l.hint)}`,
      st[l.id], `${l.name} 레버만 당긴 버전`, v=>{ st[l.id]=v; save(); refreshChecks(); }));
  });
  work.appendChild(grid);
  const pick=document.createElement("div"); pick.className="plan-block";
  pick.innerHTML=`<label>가장 좋은 비틀기</label><p class="plan-guide">네 버전 중 하나를 고르고 이유를 적으세요. 원래 쾌감이 남아 있는지, 독자가 원래 클리셰를 알아볼 수 있는지가 기준입니다.</p>`;
  pick.appendChild(practicePills("", CLICHE_LEVERS.map(l=>({id:l.id, label:l.name})), st.pick, v=>{ st.pick=v; save(); refreshChecks(); }, true));
  const pw=document.createElement("textarea"); pw.placeholder="고른 이유"; pw.value=st.pickWhy||"";
  pw.oninput=()=>{ st.pickWhy=pw.value; save(); refreshChecks(); };
  pick.appendChild(pw);
  work.appendChild(pick);
  work.appendChild(practiceField("이미 있는 장르인가? <span class=\"pr-sub\">(선택)</span>","좋은 비틀기는 금방 장르가 된다. 네 버전 중 이미 비슷한 작품 · 하위 장르가 있는 것은?",
    st.exists,"예: '어떻게' 버전 — 이미 '귀환자물'이라는 하위 장르가 있다",v=>{ st.exists=v; save(); refreshChecks(); }));
}

/* ④ 비틀기 도구 6가지 */
function buildClicheToolsWork(work, st, rerender, refreshChecks){
  work.appendChild(clichePromptPicker(st, "비틀 클리셰", rerender, refreshChecks));
  CLICHE_TOOLS.forEach(t=>{
    const box=document.createElement("div"); box.className="plan-block pr-tool-box";
    box.innerHTML=`<label>${esc(t.name)}${t.en?` <span class="pr-sub">${esc(t.en)}</span>`:""}</label><p class="plan-guide">${esc(t.desc)}</p>`;
    if(t.id==="subvert"){
      const s=document.createElement("textarea"); s.className="ta-line pr-expect"; s.placeholder="① 세팅 — 독자가 무엇을 예상하게 만드는가 (예: 완벽남이 매일 여주를 따라다니며 지켜본다 → 독자: 반했구나)";
      s.value=st.subvertSetup||""; s.oninput=()=>{ st.subvertSetup=s.value; save(); refreshChecks(); };
      box.appendChild(s);
    }
    const ta=document.createElement("textarea"); ta.placeholder=(t.id==="subvert"?"② 배반 — ":"")+t.ph; ta.value=st[t.id]||"";
    ta.oninput=()=>{ st[t.id]=ta.value; save(); refreshChecks(); };
    box.appendChild(ta);
    work.appendChild(box);
  });
}

/* ⑤ 비틀기 기획안 */
function buildClichePlanWork(work, st, rerender, refreshChecks){
  if(!Array.isArray(st.cuts)) st.cuts=["","",""];
  while(st.cuts.length<3) st.cuts.push("");
  if(!st.self||typeof st.self!=="object") st.self={};
  const f=(key,label,guide,ph,cls)=>work.appendChild(practiceField(label,guide,st[key],ph,v=>{ st[key]=v; save(); refreshChecks(); },cls));

  const step1=clichePromptPicker(st, "① 원래 클리셰", rerender, refreshChecks);
  step1.appendChild(practicePills("무엇이 지겨운가", [{id:"word",label:"단어 문제"},{id:"grammar",label:"문법 문제"}], st.kind, v=>{ st.kind=v; save(); refreshChecks(); }, true));
  work.appendChild(step1);
  f("pleasure","② 왜 살아남았나","이 클리셰가 독자에게 주는 쾌감. 비틀기 전에 반드시 먼저 알아야 한다.","예: 적을 압도하는 통쾌함","pr-expect");

  const lv=document.createElement("div"); lv.className="plan-block";
  lv.innerHTML=`<label>③ 당길 레버 하나</label><p class="plan-guide">하나만 고른다. 도구는 선택.</p>`;
  lv.appendChild(practicePills("레버", CLICHE_LEVERS.map(l=>({id:l.id, label:l.name, title:`${l.q} ${l.hint}`})), st.lever, v=>{ st.lever=v; save(); refreshChecks(); }, true));
  lv.appendChild(practicePills("도구", CLICHE_TOOLS.map(t=>({id:t.id, label:t.name, title:t.desc})), st.tool, v=>{ st.tool=v; save(); refreshChecks(); }, true));
  work.appendChild(lv);

  const row=document.createElement("div"); row.className="plan-row";
  row.appendChild(practiceField("④ 남긴 쾌감","비틀어도 그대로 남긴 원래의 쾌감",st.keep,"예: 한 방에 끝내는 통쾌함",v=>{ st.keep=v; save(); refreshChecks(); }));
  row.appendChild(practiceField("④ 새로 더한 쾌감","비틀어서 새로 생긴 쾌감",st.add,"예: 너무 강해서 생기는 허무 개그",v=>{ st.add=v; save(); refreshChecks(); }));
  work.appendChild(row);
  f("logline","⑤ 비튼 로그라인","한 줄로. 독자가 원래 클리셰를 알아볼 수 있게(반복) + 비튼 지점이 보이게(차이).","예: 취미로 히어로를 하다 너무 강해져 버린 남자가, 모든 적을 한 방에 이겨 버리는 바람에 싸움의 설렘을 잃는다.");
  f("why","⑥ 왜 이 이야기를 하는가","비틀기 말고, 이 이야기를 하고 싶은 이유. 오래 남는 작품은 이유를 갖고 있다.","예: 강함만 좇는 이야기에게 '강해진 다음엔 뭐가 남나'를 묻고 싶다");

  const cuts=document.createElement("div"); cuts.className="plan-block";
  cuts.innerHTML=`<label>⑦ 3컷 콘티 — 비튼 순간</label><p class="plan-guide">그림 실력이 아니라 '비튼 순간을 어떻게 보여주는가'를 본다. 컷 1에서 원래 클리셰를 먼저 세팅할 것.</p>`;
  const cutPh=["컷 1 — 세팅: 독자가 원래 클리셰를 알아보는 장면","컷 2 — 기대가 가장 커지는 순간","컷 3 — 비튼 순간"];
  st.cuts.slice(0,3).forEach((v,i)=>{
    const ta=document.createElement("textarea"); ta.className="ta-line pr-cut"; ta.placeholder=cutPh[i]; ta.value=v||"";
    ta.oninput=()=>{ st.cuts[i]=ta.value; save(); refreshChecks(); };
    cuts.appendChild(ta);
  });
  work.appendChild(cuts);

  const self=document.createElement("div"); self.className="plan-block pr-self";
  self.innerHTML=`<label>⑧ 스스로 점검</label><p class="plan-guide">옆 사람과 바꿔 읽고 서로 매겨 봐도 좋습니다. X가 나온 항목은 고쳐 보세요.</p>`;
  CLICHE_SELF_CHECKS.forEach(c=>{
    const r=document.createElement("div"); r.className="pr-self-row";
    r.innerHTML=`<div class="pr-self-q">${esc(c.q)}<span class="pr-check-tip">${esc(c.tip)}</span></div>`;
    r.appendChild(practicePills("", [{id:"o",label:"O"},{id:"x",label:"X"}], st.self[c.id]||"", v=>{ if(v) st.self[c.id]=v; else delete st.self[c.id]; save(); refreshChecks(); }, true));
    self.appendChild(r);
  });
  const sim=document.createElement("textarea"); sim.className="ta-line"; sim.placeholder="비슷한 작품 · 이미 있는 하위 장르 (있다면)";
  sim.value=st.similar||""; sim.oninput=()=>{ st.similar=sim.value; save(); refreshChecks(); };
  self.appendChild(sim);
  work.appendChild(self);
}

/* 자가 점검 — [{ok, label, tip, optional}] (renderBuildupChecks로 그린다) */
function clicheChecks(id, st){
  const has=s=>!!(s&&String(s).trim());
  const out=[];
  if(id==="map"){
    const n=CLICHE_CELLS.filter(c=>has((st.cells||{})[c.id])).length;
    out.push({ok:has(clicheMapGenre(st)), label:"장르를 정했다", tip:"직접 입력을 골랐다면 장르 이름을 써 주세요."});
    out.push({ok:n>=4, label:`다섯 칸 중 4칸 이상 채웠다 (지금 ${n}칸)`, tip:"막히면 오른쪽 예시를 보지 말고, 최근 본 작품 하나를 떠올려 보세요."});
    out.push({ok:has((st.cells||{}).flow), label:"전개(문법) 칸을 채웠다", tip:"인물 · 설정만 모으면 단어 목록일 뿐입니다. 사건이 늘 어떤 순서로 흘러가는지 적어 보세요."});
    out.push({ok:has(st.worst)&&!!st.worstKind, label:"가장 지겨운 클리셰를 고르고 단어/문법을 표시했다", tip:""});
    out.push({ok:has(st.worstWhy), label:"지겨운 이유를 적었다", tip:"'왜 지겨운가'가 곧 비틀 지점입니다."});
    out.push({ok:has(st.alive), label:"아직 살아 있는 관습을 하나 찾았다", tip:"", optional:true});
  }else if(id==="spot"){
    const picks=st.picks||{}, picked=CLICHE_CASES.filter(c=>picks[c.id]), ok=picked.filter(c=>picks[c.id]===c.lever).length;
    out.push({ok:picked.length===CLICHE_CASES.length, label:`모든 사례에 레버를 골랐다 (${picked.length} / ${CLICHE_CASES.length})`, tip:""});
    out.push({ok:has(st.reflect), label:"돌아보기를 적었다", tip:""});
    if(picked.length) out.push({ok:ok>=Math.ceil(CLICHE_CASES.length*2/3), label:`수업 정리와 같은 답 ${ok}개`, tip:"다르게 고른 사례의 해설을 읽고, 단어 · 시점 · 구조 · 결과 중 무엇이 가장 크게 바뀌었는지 다시 보세요.", optional:true});
  }else if(id==="levers"){
    const n=CLICHE_LEVERS.filter(l=>has(st[l.id])).length;
    out.push({ok:has(clichePromptText(st)), label:"비틀 클리셰가 정해져 있다", tip:""});
    out.push({ok:has(st.pleasure), label:"이 클리셰의 쾌감을 적었다", tip:"쾌감을 모르고 비틀면 독자가 그 장르를 고른 이유까지 빼 버리게 됩니다."});
    out.push({ok:n===4, label:`네 레버로 모두 비틀었다 (${n} / 4)`, tip:""});
    out.push({ok:!!st.pick&&has(st.pickWhy), label:"가장 좋은 비틀기를 고르고 이유를 적었다", tip:""});
    out.push({ok:has(st.exists), label:"이미 있는 장르인지 따져 봤다", tip:"", optional:true});
  }else if(id==="tools"){
    const n=CLICHE_TOOLS.filter(t=>has(st[t.id])).length;
    out.push({ok:has(clichePromptText(st)), label:"비틀 클리셰가 정해져 있다", tip:""});
    out.push({ok:n>=3, label:`도구를 3가지 이상 써 봤다 (지금 ${n}가지)`, tip:""});
    if(has(st.subvert)) out.push({ok:has(st.subvertSetup), label:"반전에 세팅을 먼저 적었다", tip:"세팅 없는 반전은 그냥 '이상한 전개'입니다. 독자가 무엇을 예상하게 되는지부터 적으세요."});
    out.push({ok:n===CLICHE_TOOLS.length, label:"여섯 가지를 모두 써 봤다", tip:"", optional:true});
  }else if(id==="plan"){
    const selfN=CLICHE_SELF_CHECKS.filter(c=>(st.self||{})[c.id]).length;
    out.push({ok:has(clichePromptText(st))&&!!st.kind, label:"① 원래 클리셰를 정하고 단어/문법을 표시했다", tip:""});
    out.push({ok:has(st.pleasure), label:"② 쾌감을 적었다", tip:"가장 중요한 단계입니다."});
    out.push({ok:!!st.lever, label:"③ 레버를 하나 골랐다", tip:""});
    out.push({ok:has(st.keep)||has(st.add), label:"④ 원래 쾌감을 남기거나 대체했다", tip:"남긴 쾌감과 새로 더한 쾌감 중 적어도 하나는 있어야 합니다."});
    out.push({ok:has(st.logline), label:"⑤ 로그라인을 썼다", tip:""});
    out.push({ok:has(st.why), label:"⑥ 이 이야기를 하는 이유를 적었다", tip:""});
    out.push({ok:(st.cuts||[]).slice(0,3).filter(has).length===3, label:"⑦ 3컷 콘티를 다 썼다", tip:""});
    out.push({ok:selfN===CLICHE_SELF_CHECKS.length, label:`⑧ 스스로 점검에 모두 답했다 (${selfN} / ${CLICHE_SELF_CHECKS.length})`, tip:""});
    if(selfN) out.push({ok:!CLICHE_SELF_CHECKS.some(c=>(st.self||{})[c.id]==="x"), label:"스스로 점검에 X가 없다", tip:"X가 나온 항목의 설명을 읽고 기획안을 고쳐 보세요.", optional:true});
  }
  return out;
}

/* 작성 내용 → [{id,label,text}] — 과제 제출(교수 첨삭 블럭)과 텍스트 복사에 같이 쓴다 */
function clicheItems(ex, st){
  const items=[];
  const T=s=>String(s||"").trim();
  const add=(id,label,text)=>items.push({id, label, text:T(text)});
  const lines=arr=>arr.filter(x=>x[1]).map(x=>x[0]+x[1]).join("\n");
  if(ex.id==="map"){
    add("prompt","장르",clicheMapGenre(st));
    CLICHE_CELLS.forEach(c=>add("cell:"+c.id, `${c.label} (${c.layer})`, (st.cells||{})[c.id]));
    const kind={word:"단어 문제",grammar:"문법 문제"}[st.worstKind];
    add("worst", "가장 지겨운 클리셰"+(kind?` · ${kind}`:""), lines([["",T(st.worst)],["이유: ",T(st.worstWhy)]]));
    add("alive","아직 살아 있는 관습",st.alive);
  }else if(ex.id==="spot"){
    CLICHE_CASES.forEach(c=>{
      const p=(st.picks||{})[c.id];
      add("case:"+c.id, c.title, p ? `내 답: ${leverName(p)}${p===c.lever?" (수업 정리와 같음)":` (수업 정리: ${leverName(c.lever)})`}` : "");
    });
    add("reflect","돌아보기",st.reflect);
  }else if(ex.id==="levers"){
    add("prompt","비틀 클리셰",clichePromptText(st));
    add("pleasure","이 클리셰의 쾌감",st.pleasure);
    CLICHE_LEVERS.forEach(l=>add(l.id, `${l.name} (${l.layer})`, st[l.id]));
    add("pick","가장 좋은 비틀기", lines([["",leverName(st.pick)],["이유: ",T(st.pickWhy)]]));
    add("exists","이미 있는 장르인가",st.exists);
  }else if(ex.id==="tools"){
    add("prompt","비틀 클리셰",clichePromptText(st));
    CLICHE_TOOLS.forEach(t=>{
      const text=t.id==="subvert" ? lines([["세팅: ",T(st.subvertSetup)],["배반: ",T(st.subvert)]]) : st[t.id];
      if(T(text)) add(t.id, t.name, text);
    });
  }else if(ex.id==="plan"){
    const kind={word:"단어 문제",grammar:"문법 문제"}[st.kind];
    add("prompt","① 원래 클리셰"+(kind?` · ${kind}`:""), clichePromptText(st));
    add("pleasure","② 왜 살아남았나 (쾌감)",st.pleasure);
    const tool=(CLICHE_TOOLS.find(t=>t.id===st.tool)||{}).name;
    add("lever","③ 당긴 레버", st.lever ? leverName(st.lever)+(tool?` · 도구: ${tool}`:"") : "");
    add("pleasureKeep","④ 쾌감 처리", lines([["남긴 쾌감: ",T(st.keep)],["새로 더한 쾌감: ",T(st.add)]]));
    add("logline","⑤ 비튼 로그라인",st.logline);
    add("why","⑥ 왜 이 이야기를 하는가",st.why);
    add("cuts","⑦ 3컷 콘티", (st.cuts||[]).some(v=>T(v)) ? (st.cuts||[]).slice(0,3).map((v,i)=>`${i+1}. ${T(v)}`).join("\n") : "");
    const selfLines=CLICHE_SELF_CHECKS.filter(c=>(st.self||{})[c.id]).map(c=>`${(st.self||{})[c.id]==="o"?"O":"X"}  ${c.q}`);
    if(T(st.similar)) selfLines.push(`비슷한 작품: ${T(st.similar)}`);
    add("self","⑧ 스스로 점검", selfLines.join("\n"));
  }
  return items;
}
function clicheSubmissionData(){
  const ex=PRACTICE_CLICHE_EXERCISES.find(e=>e.id===clicheStep)||PRACTICE_CLICHE_EXERCISES[0];
  return {topic:"cliche", exercise:ex.id, genre:"", title:`클리셰 비틀기 실습 ${ex.num} ${ex.title}`, items:clicheItems(ex, clicheState(ex.id))};
}
function clichePlainText(ex, st){
  const L=[`[클리셰 비틀기 실습 ${ex.num} ${ex.title}]`];
  clicheItems(ex, st).forEach(it=>{
    const t=it.text||"(비어 있음)";
    L.push("", t.includes("\n") ? `■ ${it.label}\n${t}` : `■ ${it.label}: ${t}`);
  });
  return L.join("\n");
}

/* ===== 💌 로맨스 글쓰기 실습 (2026-10-15) =====
   무작위로 뽑은 로맨스 클리셰 장면 하나에서 시작해 한 편을 끝까지 써 보는 연습.
   장면 뽑기 → 인물 · 사건 · 배경(가볍게) → 장면 자리 정하기(5부 중) → 장면에 이어 플롯 채우기 → A4 1~2장 글쓰기.
   스토리가이드의 설정 · 플롯 · 글쓰기를 실습용으로 줄인 것. 다섯 단계가 한 이야기를 이어 쓰므로 다른 실습과 달리
   상태가 하나(DB.practice.romance)이고, 앞 단계에서 쓴 것이 뒤 단계 화면 위쪽에 따라온다. 장면 목록은 data.js ROMANCE_SCENES */
let romanceStep="scene";

const ROMANCE_INTRO=`로맨스 독자가 기다리는 것은 결국 <b>그 장면</b>입니다 — 우산을 같이 쓰는 순간, 고백이 끊기는 순간. 이 실습은 그 장면을 <b>무작위로 하나 뽑고</b>, 그 장면이 '진짜로 설레게' 일어나도록 이야기를 거꾸로 짓는 연습입니다.
  <ul class="pr-intro-list">
    <li>클리셰 장면은 그것만 떼어 놓으면 설레지 않는다 — 앞에서 쌓은 인물과 관계가 장면을 설레게 만든다</li>
    <li>같은 장면이라도 <b>어디에 두느냐</b>(첫 만남인가, 고백인가)에 따라 전혀 다른 이야기가 된다</li>
    <li>플롯은 장면에서 출발해 앞뒤로 한 칸씩 — "이 장면이 일어나려면?" · "이 장면 때문에 무엇이 바뀌나?"</li>
  </ul>
  다섯 단계는 한 이야기로 이어집니다. 앞 단계에서 쓴 내용은 다음 단계 화면 위에 따라옵니다.`;

/* 짧은 5부 구성 — place: 클리셰 장면을 이 칸에 두면 어떤 장면이 되는가 */
const ROMANCE_PARTS=[
  {name:"만남", guide:"두 사람이 처음 엮인다. 첫인상과 관계의 출발점.",
   place:"첫 만남으로 — 가장 흔한 자리. 이 장면이 두 사람 관계의 첫인상을 정한다."},
  {name:"끌림", guide:"엮일 수밖에 없는 일이 생기고, 서로를 다르게 보기 시작한다.",
   place:"가까워지는 계기로 — 이 장면 뒤로 두 사람의 거리가 눈에 띄게 좁혀진다."},
  {name:"흔들림", guide:"오해 · 경쟁자 · 비밀 · 현실의 벽. 관계가 위태로워진다.",
   place:"설레는 장면이 오히려 갈등의 불씨가 된다(누가 봤다 · 오해가 생겼다). 달콤함 바로 뒤의 쓴맛."},
  {name:"고백", guide:"감정이 터지는 순간. 숨기던 것이 드러나고, 선택한다.",
   place:"클라이맥스로 — 1~3부에서 쌓은 감정이 이 장면에서 터진다. 앞에 이 장면을 위한 복선이 필요하다."},
  {name:"맺음", guide:"관계가 어떤 모습으로 자리 잡는가 (이어짐 · 이별 · 열린 결말).",
   place:"결말로 — 1부의 무언가를 다시 불러오면 수미상관이 된다. 같은 장면이 처음과 다른 의미로 읽힌다."}
];
/* A4 한 장 ≈ 1,800자(공백 포함, 10pt 기준). 목표는 한 장~두 장 */
const ROMANCE_A4=1800, ROMANCE_MIN=1600, ROMANCE_MAX=4000;

/* 오른쪽 예시 패널 — 한 이야기("우산")를 다섯 단계 내내 이어서 보여준다 */
const ROMANCE_EX_SCENE=["뽑은 장면","비 오는 날 우산 하나를 같이 쓴다."];
const PRACTICE_ROMANCE_EXERCISES=[
  {id:"scene", num:"①", title:"장면 뽑기", summary:"로맨스 클리셰 장면 하나를 무작위로 뽑는다",
   concept:`[장면 뽑기]를 누르면 로맨스에서 너무 많이 본 장면 하나가 나옵니다. 이 장면이 이번 이야기의 <b>심장</b>입니다 — 나머지는 모두 이 장면을 설레게 만들기 위해 짓습니다.<br>
     뽑은 장면이 왜 설레는지(<b>설렘 포인트</b>)를 내 말로 적어 보세요. 장면의 겉모습(우산)이 아니라 그 안의 감정(한쪽 어깨만 젖는 배려)을 찾는 것이 핵심입니다.
     도저히 쓰고 싶지 않은 장면이면 다시 뽑아도 됩니다.`,
   examples:{"예시":{setup:ROMANCE_EX_SCENE,
     steps:[["설렘 포인트 (내 말로)","우산이 작아서 한 사람 어깨만 젖는다. 누가 젖는 쪽을 고르는지를 보면, 말하지 않은 마음이 보인다."],
            ["이 장면이 나오려면","우산이 하나뿐인 이유 · 같은 방향으로 가야 하는 이유","다음 단계 재료"],
            ["보통 놓이는 자리","2부 끌림 — 가까워지는 계기"]],
     point:"'비 오는 날 우산'은 겉모습일 뿐이다. 설렘 포인트를 '젖는 어깨'로 잡아 두면, 다음 단계에서 누구의 어깨가 왜 젖는지를 설계할 수 있다."}}},
  {id:"setup", num:"②", title:"인물 · 사건 · 배경", summary:"그 장면이 나올 수 있게 가볍게 설정한다",
   concept:`뽑은 장면이 <b>자연스럽게 일어날 수 있는</b> 두 사람과 세계를 가볍게 정합니다. 칸마다 한 줄이면 충분합니다.<br>
     인물은 <b>원하는 것</b>과 <b>숨기는 것</b>만 있어도 움직이기 시작합니다. 장애물(왜 쉽게 이어지지 못하나)이 없으면 로맨스는 1부에서 끝나 버립니다.<br>
     위쪽의 <b>"이 장면이 나오려면"</b> 목록을 설정 안에 하나씩 녹여 보세요.`,
   examples:{"예시":{setup:ROMANCE_EX_SCENE,
     steps:[["인물 A","한서윤 — 대학가 편의점 야간 알바생, 미대 휴학 중. 원하는 것: 학자금을 갚고 조용히 졸업하기. 숨기는 것: 그림을 그만둔 이유(공모전 표절 누명)."],
            ["인물 B","강도현 — 매일 새벽 2시 삼각김밥을 사 가는 손님, 웹툰 작가 지망생. 원하는 것: 연재 데뷔. 숨기는 것: 서윤의 옛 그림을 보고 그림을 시작했다."],
            ["처음 관계","이름도 모르는 점원과 단골손님"],
            ["배경","장마철, 대학가 24시 편의점","우산이 필요한 계절"],
            ["사건","도현이 계산대에 스케치북을 두고 간다"],
            ["장애물","서윤은 그림 이야기만 나오면 마음을 닫는다"]],
     point:"배경을 장마철 편의점으로 정하자 '우산이 하나뿐인 이유'와 '같은 방향'이 저절로 생겼다. 장면에 필요한 것을 설정이 미리 깔아 준다."}}},
  {id:"place", num:"③", title:"장면 자리 정하기", summary:"5부 중 어디에 그 장면을 둘지 고른다",
   concept:`플롯을 쓰기 전에 <b>뽑은 장면을 어디에 둘지</b>부터 정합니다. 짧은 5부 구성은 <b>만남 → 끌림 → 흔들림 → 고백 → 맺음</b>입니다.<br>
     같은 장면이라도 자리에 따라 역할이 바뀝니다. 1부에 두면 첫 만남, 3부에 두면 갈등의 불씨, 4부에 두면 감정이 터지는 클라이맥스가 됩니다.<br>
     장면마다 <b>보통 놓이는 자리</b>가 있습니다. 일부러 다른 자리에 두면 그것만으로도 작은 비틀기가 됩니다.`,
   examples:{"예시":{setup:ROMANCE_EX_SCENE,
     steps:[["고른 자리","4부 고백","보통은 2부"],
            ["이유","장마철이라 1부부터 비를 계속 깔 수 있다. 그동안 우산을 '빌려주기만' 하던 두 사람이 처음으로 같은 우산 아래 서는 순간을 고백으로 쓰고 싶다."]],
     point:"보통 2부에 오는 장면을 4부로 미뤘다. 그만큼 1~3부에서 '우산'을 여러 번 보여주며 기대를 쌓아야 한다."}}},
  {id:"plot", num:"④", title:"플롯 채우기", summary:"장면에서 출발해 앞뒤 칸을 하나씩 채운다",
   concept:`고른 칸에는 이미 클리셰 장면이 들어 있습니다. 이제 <b>장면과 붙어 있는 칸부터</b> 한 칸씩 채웁니다('다음에 채울 칸' 표시를 따라가면 됩니다).<br>
     장면 <b>앞</b> 칸은 "이 장면이 일어나려면 무엇이 먼저 있어야 하나?", 장면 <b>뒤</b> 칸은 "이 장면 때문에 무엇이 바뀌었나?"를 묻습니다. 칸마다 한두 문장이면 충분합니다.<br>
     칸마다 <b>감정 온도</b>(두 사람의 마음이 얼마나 가까운가)를 매기면 곡선이 그려집니다. 로맨스의 곡선은 한 번 <b>내려갔다가</b>(흔들림) 올라갈 때 가장 설렙니다.`,
   examples:{"예시":{setup:["장면 자리","4부 고백 — 비 오는 날 우산 하나를 같이 쓴다."],
     steps:[["1부 만남","새벽 2시, 비에 젖은 도현이 삼각김밥과 우산을 산다. 다음 날도, 그다음 날도 우산을 산다. 서윤: \"우산 모으세요?\"","",2],
            ["2부 끌림","도현이 두고 간 스케치북. 서윤은 자기 옛 그림을 닮은 그림을 발견하고, 몰래 한 장에 코멘트를 남긴다.","",5],
            ["3부 흔들림","코멘트의 주인을 알게 된 도현이 같이 그려 달라고 한다. 서윤은 표절 누명 이야기를 꺼내며 거절하고 근무 시간을 바꿔 버린다.","",3],
            ["4부 고백 ★","장마 마지막 날, 퇴근하는 서윤 앞에 도현이 우산 하나를 들고 서 있다. 같이 걷는 동안 도현의 어깨만 젖는다. \"당신 그림 보고 시작했어요. 그러니까 그 그림, 표절이라는 말 안 믿어요.\"","클리셰 장면",9],
            ["5부 맺음","도현의 첫 연재 날 새벽 2시. 계산대 위 휴대폰에 열린 1화의 마지막 컷 — 우산 하나를 같이 쓰는 두 사람. 그림: 한서윤.","",7]],
     curveLabels:["1부","2부","3부","4부","5부"],
     point:"4부(장면)에서 출발해 5부(그래서 어떻게 됐나) → 3부(왜 멀어졌나) → 2부(어떻게 가까워졌나) → 1부(우산의 시작) 순서로 채웠다. 3부에서 온도를 내려 둔 덕분에 4부가 더 높게 느껴진다."}}},
  {id:"write", num:"⑤", title:"글쓰기", summary:"플롯을 바탕으로 A4 1~2장 분량을 쓴다",
   concept:`완성한 플롯을 따라 실제 글로 씁니다. 칸마다 위에 내 플롯이 따라오니, 그 내용을 장면으로 풀어 쓰면 됩니다. 목표 분량은 <b>A4 한 장~두 장</b>(공백 포함 약 ${ROMANCE_MIN.toLocaleString()}~${ROMANCE_MAX.toLocaleString()}자)입니다.<br>
     분량을 고르게 나누지 않아도 됩니다. 오히려 <b>클리셰 장면이 들어간 부분은 넉넉히</b> — 손끝 · 소리 · 표정 같은 디테일로 그 순간을 늘려야 설렘이 생깁니다(빌드업 실습의 '순간 늘리기').
     나머지 칸은 요약하듯 빠르게 지나가도 괜찮습니다.`,
   examples:{"예시":{setup:["4부 고백 ★","비 오는 날 우산 하나를 같이 쓴다. (본문 일부)"],
     steps:[["본문","비는 그칠 생각이 없었다. 셔터를 내리고 돌아섰을 때, 서윤은 우산을 하나만 든 사람을 봤다.\n\"또 우산 사러 왔어요?\"\n도현은 대답 대신 우산을 조금 기울였다. 둘이 쓰기엔 작은 우산이었다. 횡단보도 세 개를 건너는 동안 서윤은 한 번도 젖지 않았고, 도현의 왼쪽 어깨는 점점 짙은 색이 되어 갔다."]],
     point:"우산 장면을 한 문장으로 지나치지 않고, 젖어 가는 어깨로 시간을 늘렸다. 고백 대사보다 행동이 마음을 먼저 말한다."}}}
];

function blankRomancePerson(){ return {name:"", desc:"", want:"", hide:""}; }
function blankRomanceState(){
  return {sceneIdx:null, sceneCustom:"", thrill:"",
    a:blankRomancePerson(), b:blankRomancePerson(), relation:"", world:"", event:"", obstacle:"",
    anchor:null, anchorWhy:"",
    plot:[3,4,5,6,7].map(t=>({text:"", temp:t})),
    title:"", parts:["","","","",""]};
}
function practiceRomanceStore(){
  if(!DB.practice||typeof DB.practice!=="object") DB.practice={};
  if(!DB.practice.romance||typeof DB.practice.romance!=="object") DB.practice.romance={};
  const st=DB.practice.romance;
  /* 빠진 칸만 채운다(예전 저장본 · 단계별 초기화 뒤에도 안전하게) */
  const blank=blankRomanceState();
  Object.keys(blank).forEach(k=>{ if(st[k]===undefined) st[k]=blank[k]; });
  ["a","b"].forEach(k=>{ if(!st[k]||typeof st[k]!=="object") st[k]=blankRomancePerson(); });
  if(!Array.isArray(st.plot)) st.plot=blank.plot;
  while(st.plot.length<5) st.plot.push({text:"", temp:5});
  if(!Array.isArray(st.parts)) st.parts=blank.parts;
  while(st.parts.length<5) st.parts.push("");
  return st;
}
/* 단계별 [처음부터 다시] — 그 단계에서 쓴 칸만 지운다 */
const ROMANCE_STEP_KEYS={scene:["sceneIdx","sceneCustom","thrill"], setup:["a","b","relation","world","event","obstacle"],
  place:["anchor","anchorWhy"], plot:["plot"], write:["title","parts"]};
function romanceResetStep(id){
  const st=practiceRomanceStore(), blank=blankRomanceState();
  (ROMANCE_STEP_KEYS[id]||[]).forEach(k=>{ st[k]=blank[k]; });
}
/* 지금 장면 — {t, thrill?, need?, part?, custom?} 또는 null */
function romanceScene(st){
  if(st.sceneIdx===-1){ const t=(st.sceneCustom||"").trim(); return t?{t, custom:true, need:[], part:null}:null; }
  if(typeof st.sceneIdx==="number" && ROMANCE_SCENES[st.sceneIdx]) return ROMANCE_SCENES[st.sceneIdx];
  return null;
}
const romancePartLabel=i=>`${i+1}부 ${ROMANCE_PARTS[i].name}`;
function romanceWriteCount(st){ return (st.parts||[]).reduce((n,p)=>n+String(p||"").trim().length, 0); }
/* 앞 단계에 쓴 게 있는지 — 장면을 바꿀 때 확인 · 요약 표시에 쓴다 */
function romanceHasSetup(st){ return [st.a.name,st.a.desc,st.b.name,st.b.desc,st.relation,st.world,st.event,st.obstacle].some(v=>String(v||"").trim()); }
function romanceHasPlot(st){ return st.plot.some(p=>String(p.text||"").trim()); }
function romanceGoStep(id){ romanceStep=id; practiceAsideGenre=null; render(); window.scrollTo(0,0); }

function rPracticeRomance(){
  if(!PRACTICE_ROMANCE_EXERCISES.some(e=>e.id===romanceStep)) romanceStep="scene";
  const st=practiceRomanceStore();
  const body=practicePageShell({title:"로맨스 글쓰기 실습", introSummary:"로맨스 글쓰기 실습이란? (클리셰 장면 하나에서 한 편까지)", introHtml:ROMANCE_INTRO,
    introOpen:st.sceneIdx===null, exercises:PRACTICE_ROMANCE_EXERCISES, current:romanceStep,
    onPick:id=>{ romanceStep=id; }});
  renderRomanceStep(body);
}

function renderRomanceStep(body){
  const ex=PRACTICE_ROMANCE_EXERCISES.find(e=>e.id===romanceStep);
  const st=practiceRomanceStore();
  body.innerHTML="";
  const rerender=()=>{ renderRomanceStep(body); body.querySelectorAll("textarea").forEach(autoGrowTextarea); };

  const concept=document.createElement("div"); concept.className="pr-concept";
  concept.innerHTML=`<h3 class="pr-h3">${esc(ex.num)} ${esc(ex.title)}</h3>
    <div class="pr-concept-text">${ex.concept}</div>
    <details class="pr-example"><summary>예시 보기</summary><div class="pr-example-body">${buildupExampleHtml(ex.examples["예시"])}</div></details>`;
  body.appendChild(concept);
  renderPracticeAside(ex.title, ex.examples, null);

  const work=document.createElement("div"); work.className="pr-work";
  body.appendChild(work);

  /* ① 이후 단계: 뽑은 장면이 없으면 먼저 뽑도록 */
  if(ex.id!=="scene" && !romanceScene(st)){
    work.appendChild(romanceEmptyNote(`아직 뽑은 장면이 없습니다. <b>① 장면 뽑기</b>에서 장면부터 뽑아 주세요.`, "① 장면 뽑기로 가기", "scene"));
    return;
  }
  const checksBox=document.createElement("div"); checksBox.className="pr-checks";
  const refreshChecks=()=>renderBuildupChecks(checksBox, romanceChecks(ex.id, st));
  const builders={scene:buildRomanceSceneWork, setup:buildRomanceSetupWork, place:buildRomancePlaceWork, plot:buildRomancePlotWork, write:buildRomanceWriteWork};
  builders[ex.id](work, st, rerender, refreshChecks);

  body.appendChild(checksBox);
  refreshChecks();

  const actions=document.createElement("div"); actions.className="pr-actions";
  const copyBtn=document.createElement("button"); copyBtn.type="button"; copyBtn.className="btn ghost sm";
  copyBtn.innerHTML=`${ICONS.copy} 텍스트로 복사`;
  copyBtn.title="작성한 내용을 글로 복사합니다 (과제 제출 · 메모에 붙여넣기용)";
  copyBtn.onclick=()=>{
    const txt=romancePlainText(ex, st);
    const done=()=>{ copyBtn.textContent="복사됨"; setTimeout(()=>{ copyBtn.innerHTML=`${ICONS.copy} 텍스트로 복사`; },1200); };
    if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, ()=>prompt("아래 내용을 복사하세요", txt));
    else prompt("아래 내용을 복사하세요", txt);
  };
  const resetBtn=document.createElement("button"); resetBtn.type="button"; resetBtn.className="btn danger sm";
  resetBtn.textContent="처음부터 다시";
  resetBtn.title="이 단계에서 쓴 내용만 지웁니다";
  resetBtn.onclick=()=>{
    if(!confirm(`'${ex.title}' 단계에 작성한 내용을 모두 지울까요?\n(다른 단계의 내용은 그대로 남습니다)`)) return;
    romanceResetStep(ex.id); save(); rerender();
  };
  actions.append(copyBtn, resetBtn);
  const next=PRACTICE_ROMANCE_EXERCISES[PRACTICE_ROMANCE_EXERCISES.indexOf(ex)+1];
  if(next){
    const nb=document.createElement("button"); nb.type="button"; nb.className="btn sm";
    nb.textContent=`다음: ${next.num} ${next.title} →`;
    nb.onclick=()=>romanceGoStep(next.id);
    actions.appendChild(nb);
  }
  body.appendChild(actions);
}

/* 앞 단계가 비어 있을 때의 안내 + 그 단계로 가는 버튼 */
function romanceEmptyNote(html, btnLabel, stepId){
  const d=document.createElement("div"); d.className="pr-ro-empty";
  d.innerHTML=`<div>${html}</div>`;
  if(btnLabel){
    const go=document.createElement("button"); go.type="button"; go.className="btn sm"; go.textContent=btnLabel;
    go.onclick=()=>romanceGoStep(stepId);
    d.appendChild(go);
  }
  return d;
}
/* 화면 위쪽에 따라오는 "내 장면" 띠 — 자리를 정했으면 그것도 */
function romanceSceneBanner(st, extra){
  const sc=romanceScene(st);
  const d=document.createElement("div"); d.className="pr-ro-banner";
  d.innerHTML=`<div><span class="pr-ex-tag">내 장면</span><b>${esc(sc?sc.t:"")}</b>`
    +(typeof st.anchor==="number"?` <span class="pr-ro-at">${esc(romancePartLabel(st.anchor))}</span>`:"")+`</div>`
    +(extra||"");
  return d;
}
/* 라벨 + 한 줄짜리 입력 */
function romanceLine(label, value, placeholder, onInput){
  const d=document.createElement("div"); d.className="pr-ro-line";
  d.innerHTML=`<label>${label}</label><textarea class="ta-line" placeholder="${esc(placeholder||"")}"></textarea>`;
  const ta=d.querySelector("textarea"); ta.value=value||"";
  ta.oninput=()=>onInput(ta.value);
  return d;
}
/* 설정 요약 (접어 두는 참고용) */
function romanceSetupRef(st){
  const s=document.createElement("details"); s.className="pr-ro-ref";
  const T=v=>esc(String(v||"").trim()||"—");
  const person=(p,l)=>`<div><b>${l}</b> ${T(p.name)} — ${T(p.desc)}<br><span class="pr-sub">원하는 것: ${T(p.want)} · 숨기는 것: ${T(p.hide)}</span></div>`;
  s.innerHTML=`<summary>내 설정 보기</summary><div class="pr-ro-ref-body">${person(st.a,"A")}${person(st.b,"B")}
    <div><b>관계</b> ${T(st.relation)} · <b>배경</b> ${T(st.world)}</div><div><b>사건</b> ${T(st.event)} · <b>장애물</b> ${T(st.obstacle)}</div></div>`;
  return s;
}

/* ① 장면 뽑기 */
function buildRomanceSceneWork(work, st, rerender, refreshChecks){
  const sc=romanceScene(st);
  /* 장면을 바꾸면 뒤 단계가 어긋날 수 있으니, 이미 쓴 게 있으면 한 번 묻는다 */
  const okToChange=()=>!(romanceHasSetup(st)||romanceHasPlot(st)||romanceWriteCount(st))
    || confirm("이미 이 장면으로 설정 · 플롯 · 글을 쓴 내용이 있습니다.\n장면을 바꿔도 쓴 내용은 지워지지 않지만, 새 장면에 맞게 고쳐야 합니다. 바꿀까요?");
  const draw=()=>{
    if(!okToChange()) return;
    let n; do{ n=Math.floor(Math.random()*ROMANCE_SCENES.length); }while(ROMANCE_SCENES.length>1 && n===st.sceneIdx);
    st.sceneIdx=n; save(); rerender();
  };

  const card=document.createElement("div"); card.className="pr-ro-card"+(sc?"":" empty");
  if(!sc){
    card.innerHTML=`<div class="pr-ro-card-q">?</div><p>로맨스 클리셰 장면 ${ROMANCE_SCENES.length}개 중 하나가 무작위로 나옵니다.</p>`;
    const b=document.createElement("button"); b.type="button"; b.className="btn"; b.textContent="장면 뽑기";
    b.onclick=draw;
    card.appendChild(b);
  }else{
    card.innerHTML=`<div class="pr-ro-card-label">${sc.custom?"직접 정한 장면":`로맨스 클리셰 장면 · ${st.sceneIdx+1} / ${ROMANCE_SCENES.length}`}</div>
      <div class="pr-ro-card-t">${esc(sc.t)}</div>
      ${sc.thrill?`<div class="pr-ro-card-row"><span class="pr-case-tag">흔히 말하는 설렘</span>${esc(sc.thrill)}</div>`:""}
      ${sc.need&&sc.need.length?`<div class="pr-ro-card-row"><span class="pr-case-tag">이 장면이 나오려면</span>${sc.need.map(n=>esc(n)).join(" · ")}</div>`:""}
      ${sc.part?`<div class="pr-ro-card-row"><span class="pr-case-tag">보통 놓이는 자리</span>${esc(romancePartLabel(sc.part-1))}</div>`:""}`;
    const again=document.createElement("button"); again.type="button"; again.className="btn ghost sm pr-ro-again"; again.textContent="다시 뽑기";
    again.onclick=draw;
    card.appendChild(again);
  }
  work.appendChild(card);

  /* 목록에서 직접 고르기 · 직접 입력 */
  const pick=document.createElement("details"); pick.className="pr-ro-pick";
  pick.open=st.sceneIdx===-1;
  pick.innerHTML=`<summary>목록에서 고르거나 직접 쓰기</summary>
    <select class="pr-prompt-sel"><option value="">— 장면 고르기 —</option>${ROMANCE_SCENES.map((s,i)=>`<option value="${i}">${esc(s.t)}</option>`).join("")}<option value="-1">직접 입력…</option></select>
    <textarea class="ta-line pr-custom" placeholder="직접 정한 로맨스 클리셰 장면 (예: 시험 기간 도서관에서 같은 책을 동시에 잡는다)" ${st.sceneIdx===-1?"":"hidden"}></textarea>`;
  const sel=pick.querySelector("select"), custom=pick.querySelector(".pr-custom");
  const showCur=()=>{ sel.value=st.sceneIdx===null?"":String(st.sceneIdx); };
  showCur();
  custom.value=st.sceneCustom||"";
  sel.onchange=()=>{
    if(sel.value==="" || !okToChange()){ showCur(); return; }
    st.sceneIdx=Number(sel.value); save(); rerender();
  };
  custom.oninput=()=>{ st.sceneCustom=custom.value; save(); refreshChecks(); };
  work.appendChild(pick);

  if(sc || st.sceneIdx===-1){
    work.appendChild(practiceField("설렘 포인트 — 내 말로","이 장면은 왜 설렐까? 겉모습(우산 · 벽 · 엘리베이터)이 아니라 그 안에서 오가는 감정을 한두 문장으로.",
      st.thrill, "예: 우산이 작아서 한 사람 어깨만 젖는다. 누가 젖는 쪽을 고르는지를 보면 말하지 않은 마음이 보인다.",
      v=>{ st.thrill=v; save(); refreshChecks(); }, "pr-expect"));
  }
}

/* ② 인물 · 사건 · 배경 */
function buildRomanceSetupWork(work, st, rerender, refreshChecks){
  const sc=romanceScene(st);
  work.appendChild(romanceSceneBanner(st, sc.need&&sc.need.length
    ? `<div class="pr-ro-need"><span class="pr-label">이 장면이 나오려면</span>${sc.need.map(n=>`<span class="pr-ro-need-item">${esc(n)}</span>`).join("")}</div>` : ""));
  const persons=document.createElement("div"); persons.className="pr-ro-persons";
  [["a","인물 A","주인공"],["b","인물 B","상대"]].forEach(([k,label,role])=>{
    const p=st[k];
    const box=document.createElement("div"); box.className="plan-block pr-ro-person";
    box.innerHTML=`<label>${label} <span class="pr-sub">${role}</span></label>`;
    const set=key=>v=>{ p[key]=v; save(); refreshChecks(); };
    box.appendChild(romanceLine("이름", p.name, k==="a"?"예: 한서윤":"예: 강도현", set("name")));
    box.appendChild(romanceLine("한 줄 소개", p.desc, k==="a"?"예: 대학가 편의점 야간 알바생, 미대 휴학 중":"예: 매일 새벽 2시 삼각김밥을 사 가는 웹툰 작가 지망생", set("desc")));
    box.appendChild(romanceLine("원하는 것", p.want, k==="a"?"예: 학자금을 갚고 조용히 졸업하기":"예: 연재 데뷔", set("want")));
    box.appendChild(romanceLine("숨기는 것 · 약점", p.hide, k==="a"?"예: 그림을 그만둔 이유(공모전 표절 누명)":"예: 서윤의 옛 그림을 보고 그림을 시작했다", set("hide")));
    persons.appendChild(box);
  });
  work.appendChild(persons);
  const world=document.createElement("div"); world.className="plan-block";
  world.innerHTML=`<label>관계 · 배경 · 사건</label><p class="plan-guide">한 줄씩. 장면에 필요한 것을 여기서 미리 깔아 두세요.</p>`;
  const set=key=>v=>{ st[key]=v; save(); refreshChecks(); };
  world.appendChild(romanceLine("처음 관계", st.relation, "처음 두 사람은 어떤 사이인가 — 예: 이름도 모르는 점원과 단골손님", set("relation")));
  world.appendChild(romanceLine("배경", st.world, "언제 · 어디서 — 예: 장마철, 대학가 24시 편의점", set("world")));
  world.appendChild(romanceLine("사건", st.event, "두 사람을 엮는 일 — 예: 도현이 계산대에 스케치북을 두고 간다", set("event")));
  world.appendChild(romanceLine("장애물", st.obstacle, "왜 쉽게 이어지지 못하나 — 예: 서윤은 그림 이야기만 나오면 마음을 닫는다", set("obstacle")));
  work.appendChild(world);
}

/* ③ 장면 자리 정하기 */
function buildRomancePlaceWork(work, st, rerender, refreshChecks){
  const sc=romanceScene(st);
  work.appendChild(romanceSceneBanner(st));
  const grid=document.createElement("div"); grid.className="pr-ro-parts";
  ROMANCE_PARTS.forEach((p,i)=>{
    const b=document.createElement("button"); b.type="button";
    b.className="pr-ro-part"+(st.anchor===i?" on":"");
    b.innerHTML=`<span class="pr-ro-part-n">${i+1}부</span><span class="pr-ro-part-name">${esc(p.name)}</span>
      <span class="pr-ro-part-g">${esc(p.guide)}</span>${sc.part===i+1?`<span class="pr-ro-usual">보통 이 자리</span>`:""}`;
    b.onclick=()=>{
      if(st.anchor===i) return;
      /* 플롯을 쓴 뒤 자리를 옮기면, 장면 칸에 쓴 내용도 새 자리로 함께 옮긴다(두 칸을 맞바꿈) */
      if(typeof st.anchor==="number" && romanceHasPlot(st)){
        if(!confirm(`장면 자리를 ${romancePartLabel(st.anchor)} → ${romancePartLabel(i)}(으)로 옮길까요?\n④ 플롯에서 두 칸에 쓴 내용이 서로 자리를 바꿉니다.`)) return;
        const t=st.plot[st.anchor]; st.plot[st.anchor]=st.plot[i]; st.plot[i]=t;
      }
      st.anchor=i; save(); rerender();
    };
    grid.appendChild(b);
  });
  work.appendChild(grid);
  if(typeof st.anchor==="number"){
    const info=document.createElement("div"); info.className="pr-ro-place-info";
    const off=sc.part && sc.part-1!==st.anchor;
    info.innerHTML=`<b>${esc(romancePartLabel(st.anchor))}에 두면</b> — ${esc(ROMANCE_PARTS[st.anchor].place)}`
      +(off?`<div class="pr-ro-off">이 장면은 보통 <b>${esc(romancePartLabel(sc.part-1))}</b>에 나옵니다. 다른 자리에 둔 것 자체가 작은 비틀기 — 독자가 익숙한 장면을 낯선 자리에서 만나게 됩니다.</div>`:"");
    work.appendChild(info);
  }
  work.appendChild(practiceField("왜 그 자리인가","이 장면을 거기에 두면 이야기에서 어떤 역할을 하나? 앞뒤에 무엇이 필요해지나?",
    st.anchorWhy, "예: 장마철이라 1부부터 비를 계속 깔 수 있다. 우산을 빌려주기만 하던 두 사람이 처음 같은 우산 아래 서는 순간을 고백으로 쓰고 싶다.",
    v=>{ st.anchorWhy=v; save(); refreshChecks(); }));
}

/* 장면에서 가장 가까운 빈 칸 — '다음에 채울 칸' 표시 (같은 거리면 뒤 칸 먼저: 장면의 결과) */
function romanceNextPart(st){
  if(typeof st.anchor!=="number") return -1;
  const empty=i=>!String(st.plot[i].text||"").trim();
  if(empty(st.anchor)) return st.anchor;
  for(let d=1; d<5; d++){
    if(st.anchor+d<5 && empty(st.anchor+d)) return st.anchor+d;
    if(st.anchor-d>=0 && empty(st.anchor-d)) return st.anchor-d;
  }
  return -1;
}
/* 칸마다 붙는 연결 질문 — 장면 앞인지 뒤인지에 따라 */
function romanceLinkQuestion(i, a){
  if(i===a) return "클리셰 장면이 이 이야기에서는 어떻게 벌어지나? 누가 · 어디서 · 어떻게 — 설렘 포인트가 보이게.";
  if(i===a-1) return "바로 다음이 클리셰 장면입니다. 그 장면이 일어날 수밖에 없게 만드는 일은?";
  if(i===a+1) return "클리셰 장면 직후 — 그 장면 때문에 두 사람 사이에 무엇이 바뀌었나?";
  if(i<a) return `다음 칸으로 이어지려면 여기서 무엇이 준비돼야 하나? (${ROMANCE_PARTS[i].guide})`;
  return `앞 칸의 결과로 이어지는 일은? (${ROMANCE_PARTS[i].guide})`;
}

/* ④ 플롯 채우기 */
function buildRomancePlotWork(work, st, rerender, refreshChecks){
  const sc=romanceScene(st);
  work.appendChild(romanceSceneBanner(st));
  if(typeof st.anchor!=="number"){
    work.appendChild(romanceEmptyNote(`먼저 <b>③ 장면 자리 정하기</b>에서 장면을 몇 부에 둘지 골라 주세요.`, "③ 장면 자리 정하기로 가기", "place"));
    return;
  }
  if(romanceHasSetup(st)) work.appendChild(romanceSetupRef(st));
  const boxes=[];
  /* '다음에 채울 칸' 표시 — 칸이 비었다↔찼다가 바뀔 때마다 제자리에서 옮긴다(다시 그리지 않아 입력 포커스 유지) */
  const markNext=()=>{ const n=romanceNextPart(st); boxes.forEach((b,i)=>b.classList.toggle("next", i===n)); };
  const curve=document.createElement("div"); curve.className="pr-curve";
  const drawCurve=()=>{
    curve.innerHTML=`<div class="pr-label">감정 온도 — 두 사람의 마음이 얼마나 가까운가</div>`
      +practiceCurveSvg(st.plot.map((p,i)=>({label:`${i+1}부`, v:p.temp, payoff:i===st.anchor})));
  };
  st.plot.forEach((p,i)=>{
    const isA=i===st.anchor;
    const box=document.createElement("div");
    box.className="plan-block pr-ro-plot-part"+(isA?" anchor":"");
    box.innerHTML=`<div class="pr-beat-head"><span class="pr-beat-num">${esc(romancePartLabel(i))}</span>
        ${isA?`<span class="pr-ro-at">★ 클리셰 장면</span>`:""}<span class="pr-ro-next">다음에 채울 칸</span></div>
      ${isA?`<div class="pr-ro-plot-scene">${esc(sc.t)}</div>`:""}
      <p class="plan-guide">${esc(romanceLinkQuestion(i, st.anchor))}</p>
      <textarea placeholder="${isA?"이 이야기에서 장면이 벌어지는 모습":"한두 문장"}"></textarea>
      <div class="pr-tension"><span>감정 온도</span><input type="range" min="1" max="10" step="1"><b class="pr-tension-val"></b></div>`;
    const ta=box.querySelector("textarea"); ta.value=p.text||"";
    ta.oninput=()=>{ p.text=ta.value; save(); refreshChecks(); markNext(); };
    const rng=box.querySelector("input[type=range]"), val=box.querySelector(".pr-tension-val");
    rng.value=String(p.temp); val.textContent=p.temp;
    rng.oninput=()=>{ p.temp=Number(rng.value); val.textContent=p.temp; save(); drawCurve(); refreshChecks(); };
    boxes.push(box);
    work.appendChild(box);
  });
  markNext();
  drawCurve();
  work.appendChild(curve);
}

/* ⑤ 글쓰기 */
function buildRomanceWriteWork(work, st, rerender, refreshChecks){
  const a=typeof st.anchor==="number"?st.anchor:-1;
  work.appendChild(romanceSceneBanner(st));
  if(!romanceHasPlot(st)) work.appendChild(romanceEmptyNote(`<b>④ 플롯 채우기</b>를 먼저 하면 칸마다 내 플롯이 따라와서 훨씬 쓰기 쉽습니다. 플롯 없이 바로 써도 괜찮습니다.`, "④ 플롯 채우기로 가기", "plot"));
  if(romanceHasSetup(st)) work.appendChild(romanceSetupRef(st));
  const title=romanceLine("제목", st.title, "이 이야기의 제목", v=>{ st.title=v; save(); refreshChecks(); });
  title.classList.add("pr-ro-title");
  work.appendChild(title);
  const meter=document.createElement("div");
  const drawMeter=()=>{
    const n=romanceWriteCount(st);
    meter.className="pr-ro-meter "+(n<ROMANCE_MIN?"low":n>ROMANCE_MAX?"over":"ok");
    meter.innerHTML=`<div class="pr-ro-meter-top"><span><b>${n.toLocaleString()}자</b> <span class="pr-sub">공백 포함 · A4 약 ${(n/ROMANCE_A4).toFixed(1)}장</span></span>
        <span class="pr-sub">목표 ${ROMANCE_MIN.toLocaleString()}~${ROMANCE_MAX.toLocaleString()}자 (A4 1~2장)</span></div>
      <div class="pr-ro-bar"><span class="pr-ro-bar-fill" style="width:${Math.min(100, n/ROMANCE_MAX*100)}%"></span><span class="pr-ro-bar-min" style="left:${ROMANCE_MIN/ROMANCE_MAX*100}%"></span></div>`;
  };
  drawMeter();
  work.appendChild(meter);
  st.parts.forEach((txt,i)=>{
    const isA=i===a;
    const plot=String(st.plot[i].text||"").trim();
    const box=document.createElement("div"); box.className="plan-block pr-ro-write"+(isA?" anchor":"");
    box.innerHTML=`<div class="pr-beat-head"><span class="pr-beat-num">${esc(romancePartLabel(i))}</span>
        ${isA?`<span class="pr-ro-at">★ 클리셰 장면 — 넉넉히</span>`:""}<span class="pr-ro-count"></span></div>
      ${plot?`<div class="pr-ro-plotline"><span class="pr-case-tag">플롯</span>${esc(plot)}</div>`:""}
      <textarea class="pr-ro-text" placeholder="${isA?"장면의 순간을 늘려 쓰세요 — 손끝 · 소리 · 표정 · 침묵":"플롯을 장면으로 풀어 쓰세요"}"></textarea>`;
    const ta=box.querySelector("textarea"), cnt=box.querySelector(".pr-ro-count");
    const drawCnt=()=>{ cnt.textContent=`${String(st.parts[i]||"").trim().length.toLocaleString()}자`; };
    ta.value=txt||""; drawCnt();
    ta.oninput=()=>{ st.parts[i]=ta.value; save(); drawCnt(); drawMeter(); refreshChecks(); };
    work.appendChild(box);
  });
}

/* 자가 점검 — [{ok, label, tip, optional}] (renderBuildupChecks로 그린다) */
function romanceChecks(id, st){
  const has=s=>!!(s&&String(s).trim());
  const out=[];
  const sc=romanceScene(st);
  if(id==="scene"){
    out.push({ok:!!sc, label:"장면을 하나 뽑았다", tip:"[장면 뽑기]를 누르거나, 목록에서 고르거나, 직접 써 주세요."});
    out.push({ok:has(st.thrill), label:"설렘 포인트를 내 말로 적었다", tip:"장면의 겉모습이 아니라, 그 순간 두 사람 사이에 오가는 감정을 찾아보세요."});
  }else if(id==="setup"){
    const pOk=p=>has(p.name)&&has(p.desc);
    out.push({ok:pOk(st.a)&&pOk(st.b), label:"두 인물의 이름과 한 줄 소개를 썼다", tip:""});
    out.push({ok:[st.a,st.b].some(p=>has(p.want)), label:"적어도 한 사람의 '원하는 것'이 있다", tip:"원하는 것이 있어야 인물이 움직입니다."});
    out.push({ok:has(st.world)&&has(st.event), label:"배경과 사건을 정했다", tip:""});
    out.push({ok:has(st.obstacle), label:"장애물을 정했다", tip:"쉽게 이어지면 로맨스는 1부에서 끝납니다. 두 사람 사이를 막는 것을 하나 두세요."});
    out.push({ok:[st.a,st.b].some(p=>has(p.hide)), label:"숨기는 것 · 약점이 있다", tip:"숨긴 것이 드러나는 순간이 3~4부의 재료가 됩니다.", optional:true});
  }else if(id==="place"){
    out.push({ok:typeof st.anchor==="number", label:"장면을 둘 자리를 골랐다", tip:""});
    out.push({ok:has(st.anchorWhy), label:"그 자리를 고른 이유를 적었다", tip:""});
    if(typeof st.anchor==="number" && sc && sc.part) out.push({ok:sc.part-1!==st.anchor, label:"보통과 다른 자리에 두어 봤다", tip:"익숙한 장면을 낯선 자리에 두면 그것만으로도 새로워집니다. 꼭 그럴 필요는 없습니다.", optional:true});
  }else if(id==="plot"){
    const a=st.anchor, filled=st.plot.filter(p=>has(p.text)).length, ts=st.plot.map(p=>p.temp);
    out.push({ok:typeof a==="number", label:"장면 자리가 정해져 있다", tip:"③에서 골라 주세요."});
    out.push({ok:typeof a==="number"&&has(st.plot[a].text), label:"클리셰 장면이 이 이야기에서 어떻게 벌어지는지 썼다", tip:""});
    out.push({ok:filled===5, label:`5부를 모두 채웠다 (${filled} / 5)`, tip:"'다음에 채울 칸' 표시를 따라 장면과 붙은 칸부터 채워 보세요."});
    out.push({ok:ts[2]<ts[1], label:"3부(흔들림)에서 감정 온도가 한 번 내려간다", tip:"한 번 멀어졌다가 다시 가까워질 때 가장 설렙니다.", optional:true});
    out.push({ok:ts[3]===Math.max(...ts), label:"4부(고백)가 가장 뜨겁다", tip:"", optional:true});
  }else if(id==="write"){
    const n=romanceWriteCount(st), a=st.anchor;
    const partsN=st.parts.filter(has).length;
    out.push({ok:has(st.title), label:"제목을 붙였다", tip:""});
    out.push({ok:partsN===5, label:`5부를 모두 썼다 (${partsN} / 5)`, tip:"짧게 요약하듯 지나가는 칸이 있어도 괜찮습니다."});
    out.push({ok:n>=ROMANCE_MIN, label:`A4 한 장 이상 썼다 (지금 ${n.toLocaleString()}자 / ${ROMANCE_MIN.toLocaleString()}자 이상)`, tip:""});
    out.push({ok:n<=ROMANCE_MAX, label:`A4 두 장을 넘지 않았다 (${ROMANCE_MAX.toLocaleString()}자 이하)`, tip:"덜어낼 칸을 찾아보세요. 클리셰 장면이 아닌 칸부터 줄이는 것이 좋습니다."});
    if(typeof a==="number" && n) out.push({ok:String(st.parts[a]||"").trim().length>=n*0.25, label:"클리셰 장면 부분을 넉넉히 썼다 (전체의 25% 이상)", tip:"설렘은 시간에서 나옵니다. 그 순간의 손끝 · 소리 · 표정을 더해 늘려 보세요.", optional:true});
  }
  return out;
}

/* 작성 내용 → [{id,label,text}] — 과제 제출(교수 첨삭 블럭)과 텍스트 복사에 같이 쓴다.
   ⑤ 글쓰기는 앞 단계 요약(장면 · 설정 · 플롯)을 함께 낸다 — 첨삭할 때 근거가 필요하므로 */
function romanceItems(ex, st){
  const items=[];
  const T=s=>String(s||"").trim();
  const add=(id,label,text)=>items.push({id, label, text:T(text)});
  const sc=romanceScene(st);
  const sceneLine=(sc?sc.t:"")+(typeof st.anchor==="number"&&(ex.id==="plot"||ex.id==="write")?` (${romancePartLabel(st.anchor)})`:"");
  const person=p=>[p.name,p.desc,p.want,p.hide].some(v=>T(v))
    ? [`${T(p.name)} — ${T(p.desc)}`, T(p.want)?`원하는 것: ${T(p.want)}`:"", T(p.hide)?`숨기는 것: ${T(p.hide)}`:""].filter(Boolean).join("\n") : "";
  if(ex.id==="scene"){
    add("prompt","뽑은 장면",sc?sc.t:"");
    add("thrill","설렘 포인트",st.thrill);
  }else if(ex.id==="setup"){
    add("prompt","장면",sceneLine);
    add("a","인물 A",person(st.a)); add("b","인물 B",person(st.b));
    add("relation","처음 관계",st.relation); add("world","배경",st.world); add("event","사건",st.event); add("obstacle","장애물",st.obstacle);
  }else if(ex.id==="place"){
    add("prompt","장면",sceneLine);
    add("anchor","놓을 자리", typeof st.anchor==="number" ? romancePartLabel(st.anchor) : "");
    add("anchorWhy","이유",st.anchorWhy);
  }else if(ex.id==="plot"){
    add("prompt","장면",sceneLine);
    st.plot.forEach((p,i)=>add("plot:"+i, `${romancePartLabel(i)}${i===st.anchor?" ★ 클리셰 장면":""} · 온도 ${p.temp}`, p.text));
  }else if(ex.id==="write"){
    const world=[["처음 관계",st.relation],["배경",st.world],["사건",st.event],["장애물",st.obstacle]].filter(x=>T(x[1])).map(x=>`${x[0]}: ${T(x[1])}`).join("\n");
    add("prompt","장면",sceneLine);
    add("setup","설정 요약",[person(st.a),person(st.b),world].filter(Boolean).join("\n\n"));
    add("plot","플롯", romanceHasPlot(st) ? st.plot.map((p,i)=>`${romancePartLabel(i)}${i===st.anchor?" ★":""} — ${T(p.text)}`).join("\n") : "");
    add("title","제목",st.title);
    st.parts.forEach((t,i)=>add("part:"+i, `본문 · ${romancePartLabel(i)}${i===st.anchor?" ★":""}`, t));
  }
  return items;
}
function romanceSubmissionData(){
  const ex=PRACTICE_ROMANCE_EXERCISES.find(e=>e.id===romanceStep)||PRACTICE_ROMANCE_EXERCISES[0];
  const st=practiceRomanceStore();
  const ttl=ex.id==="write"&&String(st.title||"").trim() ? ` — ${String(st.title).trim()}` : "";
  return {topic:"romance", exercise:ex.id, genre:"", title:`로맨스 글쓰기 실습 ${ex.num} ${ex.title}${ttl}`, items:romanceItems(ex, st)};
}
function romancePlainText(ex, st){
  const L=[`[로맨스 글쓰기 실습 ${ex.num} ${ex.title}]`];
  if(ex.id==="write"){
    /* 글쓰기는 원고처럼 — 제목 + 본문을 이어 붙이고, 앞 단계 요약은 아래에 */
    const body=st.parts.map(t=>String(t||"").trim()).filter(Boolean).join("\n\n");
    L.push("", String(st.title||"").trim()||"(제목 없음)", "", body||"(비어 있음)", "", `— ${romanceWriteCount(st).toLocaleString()}자 (공백 포함)`);
    romanceItems(ex, st).filter(it=>["prompt","setup","plot"].includes(it.id)).forEach(it=>L.push("", `■ ${it.label}\n${it.text||"(비어 있음)"}`));
    return L.join("\n");
  }
  romanceItems(ex, st).forEach(it=>{
    const t=it.text||"(비어 있음)";
    L.push("", t.includes("\n") ? `■ ${it.label}\n${t}` : `■ ${it.label}: ${t}`);
  });
  return L.join("\n");
}

/* ===== 🔍 복선과 반전 실습 (2026-10-15) =====
   「스토리 연출론 — 복선과 반전」 강의를 직접 해 보며 익히는 연습 5가지:
   장치 감별(복선 · 체호프의 총 · 레드헤링 · 맥거핀) → 실패한 반전 진단 → 반전 해부(P‑H‑P) → 숨기기 다섯 가지 → 반전 결말 이야기 → 반전 설계표(수업 과제 양식).
   화면 틀 · 예시 패널 · 자가 점검은 다른 실습과 같은 것을 쓴다(practicePageShell, renderPracticeAside, renderBuildupChecks).
   작성 내용은 계정 단위(DB.practice.twist)에 연습별로 저장. 감별 사례 · 숨기기 제시문은 data.js TWIST_DEVICE_CASES / TWIST_FAIL_CASES / TWIST_HIDE_PROMPTS */
let twistStep="devices";

const TWIST_INTRO=`<b>복선</b>은 뒤에 올 사건을 미리 엎드려 깔아 둔 정보이고, <b>반전</b>은 사건이 아니라 사건의 <b>의미</b>를 뒤집는 기술입니다. 좋은 반전 앞에서 독자는 "어? → 아…!" 하고 반응합니다 — <b>몰랐지만, 알 수 있었다.</b>
  <ul class="pr-intro-list">
    <li><b>복선의 3단계 P‑H‑P</b> — 심기(Plant) → 숨기기(Hide) → 거두기(Payoff). 심기만 하면 '설명', 숨기기만 하면 '반칙', 거두기만 하면 '우연'</li>
    <li><b>반전 = 놀라움 × 필연성</b> — 뜻밖이면서도 인과로 이어질 때 효과가 가장 크다(아리스토텔레스 『시학』)</li>
    <li><b>좋은 반전은 독자를 속이되, 독자에게 공정하다</b> — 단서는 처음부터 독자 눈앞에 있었다</li>
  </ul>
  아래 연습을 순서대로 해 보세요. <b>⑤ 반전 결말 이야기</b>에서 무작위로 뽑은 반전 결말에 맞춰 이야기를 거꾸로 지은 뒤, 그 반전을 <b>⑥ 반전 설계표</b>(수업 과제 — 반전 하나 + 복선 3개 P‑H‑P 표 + 실패 4유형 점검)로 가져가 완성합니다.`;

/* 비슷하지만 다른 네 장치 — 독자에게 보이나 · 회수되나 · 목적 */
const TWIST_DEVICES=[
  {id:"fore", name:"복선", seen:"은근히", paid:"회수된다", goal:"결말을 필연으로"},
  {id:"gun", name:"체호프의 총", seen:"분명히", paid:"회수된다", goal:"기대를 만들고 충족"},
  {id:"herring", name:"레드헤링", seen:"분명히", paid:"회수되지 않는다 (가짜 단서)", goal:"시선을 엉뚱한 곳으로"},
  {id:"macguffin", name:"맥거핀", seen:"분명히", paid:"정체는 의미 없음", goal:"인물을 움직이는 핑계"}
];
/* 반전의 5유형 — 무엇이 뒤집히나 */
const TWIST_TYPES=[
  {id:"identity", name:"정체 반전", q:"그 인물이 누구인가"},
  {id:"narrator", name:"서술자 반전", q:"지금까지 들은 이야기를 믿을 수 있나"},
  {id:"cause", name:"인과 반전", q:"그 사건이 왜 일어났나"},
  {id:"time", name:"시간 반전", q:"언제 일어난 일인가"},
  {id:"world", name:"세계관 반전", q:"이 세계는 어떤 곳인가"}
];
const TWIST_PLANT_KINDS=["사물","대사","습관 · 행동","공간","색 · 모티프","제목"];
/* 숨기기 다섯 가지 */
const TWIST_HIDES=[
  {id:"bury", name:"묻기", desc:"더 큰 정보 사이에 끼워 넣는다 — 긴 설명 · 목록 · 소동 속의 한 줄.", ph:"단서를 어떤 큰 정보 사이에 끼워 넣나"},
  {id:"cover", name:"덮기", desc:"웃음 · 감정의 순간에 흘린다 — 독자가 다른 데 마음을 뺏긴 사이에.", ph:"어떤 웃긴(뭉클한) 순간에 단서를 흘리나"},
  {id:"divert", name:"돌리기", desc:"레드헤링으로 시선을 다른 곳에 유도한다.", ph:"같은 장면에서 독자의 의심을 누구(무엇)에게 몰아주나"},
  {id:"double", name:"겹치기", desc:"두 가지로 읽히는 대사 · 행동 — 처음엔 A로, 반전 뒤엔 B로 읽힌다.", ph:"처음과 반전 뒤에 다르게 읽히는 대사 · 행동"},
  {id:"habit", name:"익히기", desc:"반복해서 '일상'으로 만든다 — 매번 나오니 아무도 의심하지 않는다.", ph:"단서를 매번 어떤 일상 장면으로 반복하나"}
];
/* 거두기 세 가지 */
const TWIST_PAYOFFS=[
  {id:"montage", name:"플래시백 몽타주", desc:"흩어진 단서를 한 번에 재생한다"},
  {id:"mirror", name:"미러링", desc:"같은 구도 · 대사를 반대 의미로 반복한다"},
  {id:"face", name:"깨달음의 얼굴", desc:"인물이 알아차리는 순간에 머문다"}
];
/* 실패의 4유형 (+ 감별용 '성공') */
const TWIST_FAILS=[
  {id:"unplanted", name:"① 심지 않은 반전", problem:"단서가 없다 (공정성 ✕)", react:"누구?"},
  {id:"void", name:"② 무효화 반전", problem:"앞의 이야기를 지운다", react:"그럼 지금까지 뭘 본 거지?"},
  {id:"logic", name:"③ 논리 충돌 반전", problem:"세계관 규칙과 어긋난다", react:"말이 안 되잖아"},
  {id:"obvious", name:"④ 다 보이는 반전", problem:"숨기기에 실패", react:"알고 있었어"},
  {id:"ok", name:"성공한 반전", problem:"공정하고 필연적이다", react:"어? → 아…!"}
];
/* 좋은 반전 체크리스트 (○ · △ · ✕로 매긴다) */
const TWIST_CRITERIA=[
  {id:"fair", name:"공정성", q:"독자도 단서를 볼 수 있었나"},
  {id:"nec", name:"필연성", q:"이야기의 인과에서 자라났나"},
  {id:"rewatch", name:"재관람 가치", q:"다시 보면 모든 장면이 다르게 읽히나"},
  {id:"theme", name:"주제 강화", q:"반전이 작품의 질문을 더 깊게 만드나"}
];
const TWIST_GRADES=[{id:"o",label:"○"},{id:"t",label:"△"},{id:"x",label:"✕"}];
const twistGradeLabel=id=>(TWIST_GRADES.find(g=>g.id===id)||{}).label||"";
/* ⑤ 설계표 — 스스로 점검(O/X). 실패 4유형 + 재관람 가치 · 주제 강화 */
const TWIST_SELF_CHECKS=[
  {id:"fair", q:"독자도 단서를 볼 수 있다 — ① 심지 않은 반전이 아니다", tip:"복선 3개가 모두 독자 눈앞에 있는지 보세요. 인물만 알고 독자에게 보여주지 않은 정보는 단서가 아닙니다."},
  {id:"void", q:"반전 뒤에도 앞 이야기의 감정이 살아 있다 — ② 무효화 반전이 아니다", tip:"\"모든 게 꿈이었다\"처럼 앞의 긴장을 가짜로 만들면 독자는 허무해집니다."},
  {id:"logic", q:"세계의 규칙과 어긋나지 않는다 — ③ 논리 충돌 반전이 아니다", tip:"복선이 완벽해도 세계의 논리가 무너지면 실패합니다(『싸인』의 물)."},
  {id:"hidden", q:"단서가 너무 드러나 미리 들키지 않는다 — ④ 다 보이는 반전이 아니다", tip:"단서마다 숨기기 기법이 있는지 보세요. 클로즈업 · 반복 강조는 오히려 '이게 단서'라고 알려 줍니다."},
  {id:"rewatch", q:"다시 보면 장면이 다르게 읽힌다 (재관람 가치)", tip:"복선마다 '처음 볼 땐'과 '다시 볼 땐'이 달라야 합니다."},
  {id:"theme", q:"반전이 이 이야기의 질문을 더 깊게 만든다 (주제 강화)", tip:"반전이 놀라움으로 끝나지 않고 주제와 이어지는지 보세요."}
];
const twistName=(list,id)=>(list.find(x=>x.id===id)||{}).name||"";

/* 오른쪽 예시 — 성공한 반전 세 편(강의 사례)을 P‑H‑P로 */
const TWIST_ANATOMY_EXAMPLES={
  "식스 센스":{setup:["반전","말콤은 오프닝에서 이미 죽었다 (정체 + 서술 반전)"],
    steps:[["심기","오프닝 총격 / 콜의 대사 \"죽은 사람들은 자기가 죽은 걸 몰라요\"","Plant"],
           ["숨기기","아내와의 '냉랭한 저녁' — 관객은 부부 갈등으로 읽는다","Hide · 겹치기"],
           ["거두기","떨어진 반지 → 플래시백 몽타주","Payoff"]],
    point:"1999, M. 나이트 샤말란. 다시 보면 말콤이 콜 말고 누구와도 대화하지 않았다는 것이 보인다 — 재관람 가치의 교과서."},
  "유주얼 서스펙트":{setup:["반전","진술하던 버벌이 바로 카이저 소제 (서술자 반전)"],
    steps:[["심기","취조실 사무실의 게시판, 커피잔","Plant"],
           ["숨기기","겁 많고 다리를 저는 '가장 약한 인물' — 아무도 의심하지 않는다","Hide · 돌리기"],
           ["거두기","깨진 커피잔 바닥의 '코바야시' → 이야기 전체가 즉흥 창작이었다","Payoff · 플래시백 몽타주"]],
    point:"1995, 브라이언 싱어. 단서가 공간(게시판)과 사물(커피잔)에 심겨 있었다. 서술자를 의심하게 만드는 반전이라 필연성은 △로 평가하기도 한다."},
  "기생충":{setup:["반전","저택 지하에 또 한 가족이 산다 (세계관 반전)"],
    steps:[["심기","\"지하실\" · 다송이의 '귀신' 트라우마 · 모스부호 · 수석","Plant"],
           ["숨기기","귀신 이야기 = 부잣집 아이의 해프닝으로 소비된다","Hide · 덮기"],
           ["거두기","귀신 = 근세 / 수석 = 흉기 / 모스부호 = 마지막 편지","Payoff · 미러링"]],
    point:"2019, 봉준호. 복선 하나가 반전 하나에만 쓰이지 않고 여러 번 거둬진다. 반전(지하의 또 다른 가족)이 계급이라는 주제를 더 깊게 만든다."}
};

const PRACTICE_TWIST_EXERCISES=[
  {id:"devices", num:"①", title:"장치 감별", summary:"복선 · 체호프의 총 · 레드헤링 · 맥거핀을 구분한다",
   concept:`네 장치는 모두 '앞에 놓아 두는 것'이라 헷갈리기 쉽습니다. 구분 기준은 두 가지 — <b>독자에게 얼마나 보이나</b>, 그리고 <b>나중에 회수되나</b>.<br>
     <b>복선</b>은 은근히 심어 두고 회수해 결말을 필연으로 만듭니다. <b>체호프의 총</b>은 분명히 보여 기대를 만들고 반드시 쏩니다 — 심고 거두지 않으면 '헛총'(실망), 심지 않고 거두면 '데우스 엑스 마키나'(불신).
     <b>레드헤링</b>은 분명히 보이지만 가짜 단서이고, <b>맥거핀</b>은 인물을 움직이는 핑계일 뿐 그 정체는 중요하지 않습니다.<br>
     아래 장면마다 어떤 장치인지 골라 보세요. 고르면 해설이 열립니다.`},
  {id:"fail", num:"②", title:"실패한 반전 진단", summary:"반전이 왜 실패했는지 4유형으로 진단하고 고쳐 쓴다",
   concept:`독자가 "속았다"고 느끼는 반전에는 이유가 있습니다. <b>① 심지 않은 반전</b>("누구?") · <b>② 무효화 반전</b>("그럼 지금까지 뭘 본 거지?") · <b>③ 논리 충돌 반전</b>("말이 안 되잖아") · <b>④ 다 보이는 반전</b>("알고 있었어").<br>
     아래 짧은 줄거리마다 어느 유형인지 진단해 보세요. 실패가 아닌 <b>성공한 반전</b>도 섞여 있습니다.<br>
     마지막으로 실패한 반전 하나를 골라 <b>고쳐 쓰세요</b>. 무엇을 심고, 어떻게 숨기면 살아날까요?`},
  {id:"anatomy", num:"③", title:"반전 해부", summary:"내가 본 작품의 반전을 P‑H‑P로 뜯어본다",
   concept:`두 번째 볼 때 완전히 다르게 보인 작품이 있나요? 그 작품의 반전을 <b>심기 → 숨기기 → 거두기</b>로 뜯어봅니다.<br>
     먼저 반전이 <b>무엇을 뒤집었는지</b>(5유형) 고르세요. 반전은 사건이 아니라 사건의 <b>의미</b>를 바꿉니다.
     그리고 단서가 처음엔 무엇으로 보였는지(숨기기), 어떻게 다시 불려 나왔는지(거두기)를 적습니다.<br>
     마지막으로 <b>좋은 반전 체크리스트</b> 네 가지를 ○ · △ · ✕로 매겨 보세요. 반대로 "이건 반칙이지" 싶었던 작품을 해부해도 좋습니다 — ✕가 어디서 나오는지 보입니다.`},
  {id:"hide", num:"④", title:"숨기기 다섯 가지", summary:"같은 단서를 묻기 · 덮기 · 돌리기 · 겹치기 · 익히기로 숨긴다",
   concept:`단서는 <b>보이되 눈에 띄지 않아야</b> 합니다. 너무 숨기면 반칙(공정성 ✕), 너무 드러내면 다 보이는 반전이 됩니다.<br>
     반전과 단서 하나를 받고, 그 단서를 <b>다섯 가지 숨기기 기법</b>으로 각각 한 장면씩 심어 보세요(세 가지 이상).
     원칙은 <b>한 장면에 두 가지 일을 시키는 것</b> — 장면은 표면의 기능(웃음 · 감동 · 다른 사건)을 하면서, 몰래 단서를 실어 나릅니다.<br>
     다 쓰면 가장 잘 숨긴 버전을 고르고, 그래도 독자가 <b>볼 수는 있는지</b>(공정한지) 따져 보세요.`},
  {id:"story", num:"⑤", title:"반전 결말 이야기", summary:"무작위로 뽑은 반전 결말을 위해 이야기를 거꾸로 짓는다",
   concept:`[반전 결말 뽑기]를 누르면 반전 결말 하나가 나옵니다. 이번엔 결말이 먼저 정해져 있고, 여러분은 그 결말이 <b>"어? → 아…!"</b>가 되도록 이야기를 <b>거꾸로</b> 짓습니다.<br>
     반전이 있는 이야기는 <b>두 겹</b>입니다. 독자가 처음 읽으며 믿는 <b>표면 이야기</b>와, 반전 뒤에 드러나는 <b>진짜 이야기</b>. 칸마다 두 겹을 함께 적고, 복선을 심을 칸에 ★을 표시해 숨기기 기법을 고르세요(3칸 이상).<br>
     마지막 칸 <b>반전 직전</b>은 독자의 믿음이 가장 단단해지는 순간입니다 — 그래야 반전이 가장 세게 터집니다. 다 쓰면 [⑥ 반전 설계표로 가져가기]로 과제 양식에 옮길 수 있습니다.`,
   examples:{
     "수호신 나무":{setup:["뽑은 결말","마을을 지키던 수호신은 사실 마을 사람들을 가둬 두던 간수였다. (세계관 반전)"],
       steps:[["표면 / 진짜","표면: 산골 소녀 단이가 시들어 가는 수호신 나무를 살리려 애쓴다. / 진짜: 나무가 시들수록 마을을 묶어 둔 속박이 풀리고 있다.","두 겹"],
              ["1 시작 ★","표면: 마을 사람들은 '산을 넘으면 병에 걸린다'며 아무도 떠나지 않는다. 매일 아침 나무에 절을 한다. / 진짜: 떠나려는 사람에게 병을 내리는 것이 나무다.","익히기"],
              ["2 전개 ★","표면: 나무가 시들자 단이가 약초를 구하러 산 중턱까지 간다. 웬일인지 그날 단이의 오랜 기침이 멎는다. / 진짜: 나무가 약해져 단이에게 걸린 병도 풀린 것.","덮기"],
              ["3 위기 ★","표면: 할머니가 \"나무가 살아야 우리가 산다\"며 단이를 말린다. / 진짜: 할머니는 진실을 알고, 나무를 건드린 단이가 벌받을까 봐 막는 것.","겹치기"],
              ["4 반전 직전","표면: 단이가 마지막 약초를 들고 나무 앞에 선다. 마을 사람들이 모두 나와 응원한다. / 진짜: 응원하는 얼굴들이 모두 겁에 질려 있다.",""],
              ["반전 장면","약초를 묻으려 뿌리를 파던 단이가 마을 사람들의 이름이 새겨진 쇠사슬을 발견한다. 기침이 멎던 날, 할머니의 말, 아침마다의 절이 한꺼번에 스친다.","플래시백 몽타주"]],
       point:"결말이 먼저 정해져 있으니 '진짜 이야기'부터 적고, 그것을 독자에게 어떻게 다르게 보이게 할지(표면)를 정했다. 복선 세 칸이 각각 다른 숨기기 기법을 쓴다."}
   }},
  {id:"design", num:"⑥", title:"반전 설계표", summary:"반전 하나 + 복선 3개를 P‑H‑P 표로 설계하고 점검한다",
   concept:`수업 과제 '반전 설계표'의 워크시트입니다. 반전 하나를 정하고, 그 반전을 위한 <b>복선 3개</b>를 P‑H‑P 표로 설계한 뒤, <b>실패 4유형</b>으로 스스로 점검합니다.<br>
     복선마다 <b>처음 볼 땐</b>(숨기기 — 독자가 무엇으로 받아들이나)과 <b>다시 볼 땐</b>(거두기 — 반전 뒤 무엇이 되나)을 나눠 적는 것이 핵심입니다. 처음 볼 땐 배경, 다시 볼 땐 증거.<br>
     비밀을 끝까지 <b>숨길지</b>(서프라이즈 — 15초의 충격), 독자에게 먼저 <b>보여줄지</b>(서스펜스 — 15분의 긴장)도 정해 보세요. 히치콕의 '테이블 밑 폭탄'입니다.`,
   examples:{
     "예약 문자":{setup:["반전","매일 밤 11시, 하린에게 경고 문자를 보내던 '모르는 번호'는 기억을 잃기 전의 하린 자신이 예약해 둔 문자였다. (정체 + 시간 반전)"],
       steps:[["복선 1 · 사물","심기: 문자마다 '됬어'라는 맞춤법 실수 / 처음 볼 땐: 친구가 하린의 카톡 오타를 놀리는 웃긴 장면에 섞여 지나간다 / 다시 볼 땐: 마지막에 하린이 새 예약 문자를 쓰며 똑같이 '됬어'라고 친다","덮기 → 미러링"],
              ["복선 2 · 습관","심기: 하린은 휴대폰 알람을 늘 10시 59분에 맞춰 둔다 / 처음 볼 땐: 매 화 반복되는 하린의 일상 / 다시 볼 땐: 문자 1분 전에 휴대폰을 보게 하려던 과거의 자신","익히기 → 플래시백 몽타주"],
              ["복선 3 · 대사","심기: 문자 \"넌 날 알아. 아주 잘.\" / 처음 볼 땐: 스토커의 협박 / 다시 볼 땐: 말 그대로의 사실","겹치기 → 깨달음의 얼굴"],
              ["숨길까 보여줄까","서프라이즈 — 독자도 하린처럼 문자의 주인을 끝까지 몰라야 '나를 가장 모르는 건 나'라는 주제가 산다"]],
       point:"세 복선이 모두 독자 눈앞에 있었다(공정성). 기억을 잃었다는 설정이 1화에 있어서 반전이 인과에서 자란다(필연성). 다시 보면 협박 문자가 자기 자신에게 쓴 편지로 읽힌다(재관람 가치)."}
   }}
];

function practiceTwistStore(){
  if(!DB.practice||typeof DB.practice!=="object") DB.practice={};
  if(!DB.practice.twist||typeof DB.practice.twist!=="object") DB.practice.twist={};
  return DB.practice.twist;
}
function blankTwistClue(){ return {kind:"", plant:"", hide:"", first:"", pay:"", second:""}; }
function blankTwistState(id){
  if(id==="devices") return {picks:{}, reflect:""};
  if(id==="anatomy") return {work:"", twist:"", type:"", plant:"", hide:"", payoff:"", rewatch:"", grades:{}, note:""};
  if(id==="hide")    return {prompt:0, customTwist:"", customClue:"", bury:"", cover:"", divert:"", double:"", habit:"", best:"", fair:""};
  if(id==="fail")    return {picks:{}, fixCase:"", fix:""};
  if(id==="story")   return {idx:null, custom:"", customType:"", surface:"", truth:"", hero:"", key:"", world:"", beats:TWIST_STORY_BEATS.map(blankTwistBeat), pay:"", reveal:"", after:""};
  if(id==="design")  return {twist:"", type:"", surprise:"", necessity:"", mode:"", modeWhy:"", clues:[blankTwistClue(),blankTwistClue(),blankTwistClue()], theme:"", self:{}};
  return {};
}
function twistState(id){
  const store=practiceTwistStore();
  if(!store[id]||typeof store[id]!=="object") store[id]=blankTwistState(id);
  return store[id];
}
/* ③ 제시문 — {twist, clue} (prompt가 -1이면 직접 입력) */
function twistHidePrompt(st){
  if(st.prompt===-1) return {twist:(st.customTwist||"").trim(), clue:(st.customClue||"").trim()};
  const list=typeof TWIST_HIDE_PROMPTS!=="undefined"?TWIST_HIDE_PROMPTS:[];
  return list[st.prompt]||list[0]||{twist:"", clue:""};
}

function rPracticeTwist(){
  if(!PRACTICE_TWIST_EXERCISES.some(e=>e.id===twistStep)) twistStep="devices";
  const body=practicePageShell({title:"복선과 반전 실습", introSummary:"복선과 반전이란? (몰랐지만, 알 수 있었다)", introHtml:TWIST_INTRO,
    introOpen:!Object.keys(practiceTwistStore()).length, exercises:PRACTICE_TWIST_EXERCISES, current:twistStep,
    onPick:id=>{ twistStep=id; }});
  renderTwistStep(body);
}

/* 지금 연습의 예시 묶음 — ①은 네 장치 표, ②는 실패 4유형과 강의 사례, ③은 강의 사례 세 편, ④는 숨기기 예시 */
function twistExamples(ex){
  if(ex.id==="devices") return {"네 장치":{setup:["기준","독자에게 얼마나 보이나 · 나중에 회수되나"],
    steps:TWIST_DEVICES.map(d=>[d.name, `${d.goal} — 보이는 정도: ${d.seen} · 회수: ${d.paid}`, d.seen]),
    point:"체호프의 총은 심고 거두지 않으면 '헛총', 심지 않고 거두면 '데우스 엑스 마키나'가 된다. 레드헤링과 맥거핀은 둘 다 분명히 보이지만, 레드헤링은 독자를 속이고 맥거핀은 인물을 움직인다."}};
  if(ex.id==="anatomy") return TWIST_ANATOMY_EXAMPLES;
  if(ex.id==="hide") return {"왼손잡이":{setup:["제시문","반전: 친절한 하숙집 주인이 범인이다 / 단서: 범인은 왼손잡이"],
    steps:[["묻기","형사가 용의자 다섯 명의 알리바이를 길게 정리하는 장면. 그 사이 하숙집 주인이 왼손으로 찻잔을 내려놓는 한 줄."],
           ["덮기","하숙집 주인이 주인공의 생일 케이크를 들고 나오는 뭉클한 장면 — 왼손으로 촛불을 붙인다."],
           ["돌리기","같은 장면에서 오른손에 붕대를 감은 옆방 남자를 클로즈업해, 독자의 의심을 그쪽으로 몰아준다."],
           ["겹치기","\"난 원래 손이 반대라서, 남들 하는 대로는 잘 안 돼요.\" — 처음엔 성격 이야기, 반전 뒤엔 자백."],
           ["익히기","매 화 아침 식사 장면마다 왼손으로 국을 뜨는 모습을 배경처럼 반복한다."]],
    point:"다섯 버전 모두 단서는 독자 눈앞에 있다(공정성). 다만 장면의 표면 기능(알리바이 정리 · 생일 · 아침 식사)이 독자의 주의를 가져간다 — 한 장면에 두 가지 일."}};
  if(ex.id==="fail") return {
    "실패 4유형":{setup:["질문","왜 독자는 \"속았다\"고 느끼는가"],
      steps:TWIST_FAILS.filter(f=>f.id!=="ok").map(f=>[f.name, `${f.problem} — 독자: "${f.react}"`, ""]),
      point:"①은 공정성, ②는 재관람 가치, ③은 필연성, ④는 숨기기의 실패다. 좋은 반전 체크리스트(공정성 · 필연성 · 재관람 가치 · 주제 강화)와 짝지어 보면 진단이 쉽다."},
    "강의 사례":{setup:["사례","강의에서 다룬 실패(논쟁)한 반전 세 편"],
      steps:[["20세기 소년","8년 연재를 끌고 온 '친구'의 정체 — 동창들조차 기억 못 하는 아이라 독자가 추리할 단서가 없다. 다만 '기억되지 못한 아이'라는 주제 자체가 의도였다는 해석도 있다.","유형 ①"],
             ["빌리지","괴물은 장로들의 연극, 시대는 현대 — 반전이 앞의 공포를 '가짜'로 만들어 긴장을 소급해서 지운다. 재평가도 있다.","유형 ②"],
             ["싸인","복선 회수는 모범적(아내의 유언 \"휘둘러\" · 물컵 · 천식). 그러나 외계인의 약점이 물 — 지구 표면의 70%가 물이다.","유형 ③"]],
      point:"Q. 주제를 위한 반전이라면, 공정성은 포기해도 될까? 복선이 완벽해도 세계의 논리가 무너지면 실패한다."}};
  return ex.examples||{};
}

/* 한 연습 화면(개념 → 작업 공간 → 자가 점검 → 버튼) */
function renderTwistStep(body){
  const ex=PRACTICE_TWIST_EXERCISES.find(e=>e.id===twistStep);
  const st=twistState(ex.id);
  body.innerHTML="";
  const rerender=()=>{ renderTwistStep(body); body.querySelectorAll("textarea").forEach(autoGrowTextarea); };
  const examples=twistExamples(ex);

  const concept=document.createElement("div"); concept.className="pr-concept";
  const firstEx=Object.values(examples)[0];
  concept.innerHTML=`<h3 class="pr-h3">${esc(ex.num)} ${esc(ex.title)}</h3>
    <div class="pr-concept-text">${ex.concept}</div>
    ${firstEx?`<details class="pr-example"><summary>예시 보기</summary><div class="pr-example-body">${buildupExampleHtml(firstEx)}</div></details>`:""}`;
  body.appendChild(concept);
  renderPracticeAside(ex.title, examples, null);

  const work=document.createElement("div"); work.className="pr-work";
  body.appendChild(work);
  const checksBox=document.createElement("div"); checksBox.className="pr-checks";
  const refreshChecks=()=>renderBuildupChecks(checksBox, twistChecks(ex.id, st));

  const builders={devices:buildTwistDevicesWork, anatomy:buildTwistAnatomyWork, hide:buildTwistHideWork, fail:buildTwistFailWork, design:buildTwistDesignWork, story:buildTwistStoryWork};
  builders[ex.id](work, st, rerender, refreshChecks);

  body.appendChild(checksBox);
  refreshChecks();

  const actions=document.createElement("div"); actions.className="pr-actions";
  const copyBtn=document.createElement("button"); copyBtn.type="button"; copyBtn.className="btn ghost sm";
  copyBtn.innerHTML=`${ICONS.copy} 텍스트로 복사`;
  copyBtn.title="작성한 내용을 글로 복사합니다 (과제 제출 · 메모에 붙여넣기용)";
  copyBtn.onclick=()=>{
    const txt=twistPlainText(ex, st);
    const done=()=>{ copyBtn.textContent="복사됨"; setTimeout(()=>{ copyBtn.innerHTML=`${ICONS.copy} 텍스트로 복사`; },1200); };
    if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, ()=>prompt("아래 내용을 복사하세요", txt));
    else prompt("아래 내용을 복사하세요", txt);
  };
  const resetBtn=document.createElement("button"); resetBtn.type="button"; resetBtn.className="btn danger sm";
  resetBtn.textContent="처음부터 다시";
  resetBtn.onclick=()=>{
    if(!confirm(`'${ex.title}'에 작성한 내용을 모두 지우고 처음부터 시작할까요?`)) return;
    practiceTwistStore()[ex.id]=blankTwistState(ex.id); save(); rerender();
  };
  actions.append(copyBtn, resetBtn);
  body.appendChild(actions);
}

/* 감별 퀴즈 공용(①, ②) — cases [{id,title,text,answer,why}], opts [{id,name,title?}] */
function twistQuiz(work, st, cases, opts, pillLabel, refreshChecks){
  if(!st.picks||typeof st.picks!=="object") st.picks={};
  const score=document.createElement("div"); score.className="pr-spot-score";
  const drawScore=()=>{
    const picked=cases.filter(c=>st.picks[c.id]), ok=picked.filter(c=>st.picks[c.id]===c.answer).length;
    score.innerHTML=`고른 장면 <b>${picked.length}</b> / ${cases.length} · 해설과 같은 답 <b>${ok}</b>`;
  };
  work.appendChild(score);
  cases.forEach((c,i)=>{
    const card=document.createElement("div"); card.className="plan-block pr-case";
    const draw=()=>{
      const pick=st.picks[c.id], ok=pick===c.answer;
      card.innerHTML=`<div class="pr-case-head"><b>${i+1}. ${esc(c.title)}</b></div><div class="pr-case-row">${esc(c.text)}</div>`;
      card.appendChild(practicePills(pillLabel, opts.map(o=>({id:o.id, label:o.name, title:o.title||""})), pick||"",
        v=>{ if(v) st.picks[c.id]=v; else delete st.picks[c.id]; save(); draw(); drawScore(); refreshChecks(); }, true));
      if(pick){
        const r=document.createElement("div"); r.className="pr-case-result "+(ok?"ok":"no");
        r.innerHTML=`<b>${ok?"✓ 해설과 같습니다":`해설에서는 '${esc(twistName(opts, c.answer))}'`}</b><br>${esc(c.why)}`;
        card.appendChild(r);
      }
    };
    draw();
    work.appendChild(card);
  });
  drawScore();
}

/* ① 장치 감별 */
function buildTwistDevicesWork(work, st, rerender, refreshChecks){
  twistQuiz(work, st, TWIST_DEVICE_CASES, TWIST_DEVICES.map(d=>({id:d.id, name:d.name, title:`${d.goal} (보이는 정도: ${d.seen} · 회수: ${d.paid})`})), "어떤 장치?", refreshChecks);
  work.appendChild(practiceField("돌아보기","가장 헷갈린 두 장치는? 둘을 가르는 기준을 내 말로 적어 보세요. 최근 본 작품에서 레드헤링이나 맥거핀을 찾았다면 함께.",
    st.reflect,"예: 체호프의 총과 복선이 헷갈렸다. 둘 다 회수되지만, 총은 독자가 '저거 언젠가 쓰이겠다'고 기대하게 만들고 복선은 기대조차 못 하게 숨긴다.",
    v=>{ st.reflect=v; save(); refreshChecks(); }));
}

/* ③ 반전 해부 */
function buildTwistAnatomyWork(work, st, rerender, refreshChecks){
  if(!st.grades||typeof st.grades!=="object") st.grades={};
  const f=(key,label,guide,ph,cls)=>work.appendChild(practiceField(label,guide,st[key],ph,v=>{ st[key]=v; save(); refreshChecks(); },cls));
  const head=document.createElement("div"); head.className="plan-block";
  head.innerHTML=`<label>작품</label><p class="plan-guide">두 번째 볼 때 완전히 다르게 보인 작품 — 또는 "이건 반칙이지" 싶었던 작품. 영화 · 웹툰 · 소설 · 드라마 무엇이든.</p>
    <textarea class="ta-line" placeholder="작품 이름 (예: 식스 센스)"></textarea>`;
  const wt=head.querySelector("textarea"); wt.value=st.work||"";
  wt.oninput=()=>{ st.work=wt.value; save(); refreshChecks(); };
  work.appendChild(head);
  const tw=practiceField("반전 한 줄","무엇이 밝혀졌나? 사건이 아니라 사건의 '의미'가 어떻게 바뀌었나.",
    st.twist,"예: 소년을 돕던 아동심리학자 말콤은 오프닝에서 이미 죽어 있었다.",v=>{ st.twist=v; save(); refreshChecks(); },"pr-expect");
  tw.appendChild(practicePills("뒤집힌 것", TWIST_TYPES.map(t=>({id:t.id, label:t.name, title:t.q})), st.type, v=>{ st.type=v; save(); refreshChecks(); }, true));
  work.appendChild(tw);
  const php=document.createElement("div"); php.className="pr-tw-php";
  php.appendChild(practiceField("심기 <span class=\"pr-sub\">Plant</span>","단서는 무엇이었고, 어디에 심겨 있었나? (사물 · 대사 · 습관 · 공간 · 색 · 제목)",
    st.plant,"예: 오프닝 총격 / \"죽은 사람들은 자기가 죽은 걸 몰라요\"",v=>{ st.plant=v; save(); refreshChecks(); }));
  php.appendChild(practiceField("숨기기 <span class=\"pr-sub\">Hide</span>","처음 볼 때 그 단서는 무엇으로 보였나? (묻기 · 덮기 · 돌리기 · 겹치기 · 익히기)",
    st.hide,"예: 아내와의 냉랭한 저녁 — 부부 갈등으로 읽혔다",v=>{ st.hide=v; save(); refreshChecks(); }));
  php.appendChild(practiceField("거두기 <span class=\"pr-sub\">Payoff</span>","단서는 어떻게 다시 불려 나왔나? (플래시백 몽타주 · 미러링 · 깨달음의 얼굴)",
    st.payoff,"예: 떨어진 반지 → 플래시백 몽타주",v=>{ st.payoff=v; save(); refreshChecks(); }));
  work.appendChild(php);
  f("rewatch","다시 볼 때 달라지는 장면","반전을 알고 다시 보면 완전히 다르게 읽히는 장면 하나.","예: 식당에서 아내가 말콤 쪽을 한 번도 보지 않고 계산서를 집는다 — 냉랭한 게 아니라, 아내에겐 말콤이 보이지 않았다.");
  const grade=document.createElement("div"); grade.className="plan-block pr-self";
  grade.innerHTML=`<label>좋은 반전 체크리스트</label><p class="plan-guide">○ 잘 됐다 · △ 반쯤 · ✕ 안 됐다. 강의의 '성공과 실패 한눈에' 표처럼 매겨 보세요.</p>`;
  TWIST_CRITERIA.forEach(c=>{
    const r=document.createElement("div"); r.className="pr-self-row";
    r.innerHTML=`<div class="pr-self-q">${esc(c.name)}<span class="pr-check-tip">${esc(c.q)}</span></div>`;
    r.appendChild(practicePills("", TWIST_GRADES, st.grades[c.id]||"", v=>{ if(v) st.grades[c.id]=v; else delete st.grades[c.id]; save(); refreshChecks(); }, true));
    grade.appendChild(r);
  });
  const note=document.createElement("textarea"); note.className="ta-line"; note.placeholder="△ · ✕를 준 이유 (있다면)";
  note.value=st.note||""; note.oninput=()=>{ st.note=note.value; save(); refreshChecks(); };
  grade.appendChild(note);
  work.appendChild(grade);
}

/* ④ 숨기기 다섯 가지 */
function buildTwistHideWork(work, st, rerender, refreshChecks){
  const list=TWIST_HIDE_PROMPTS;
  const d=document.createElement("div"); d.className="plan-block pr-prompt";
  d.innerHTML=`<label>반전과 단서</label>
    <div class="pr-prompt-row">
      <select class="pr-prompt-sel">${list.map((p,i)=>`<option value="${i}">${esc(p.clue)} → ${esc(p.twist)}</option>`).join("")}<option value="-1">직접 입력…</option></select>
      <button type="button" class="btn ghost sm pr-dice" title="다른 제시문을 무작위로 고릅니다">무작위</button>
    </div>
    <div class="pr-tw-given"></div>
    <div class="pr-tw-custom" ${st.prompt===-1?"":"hidden"}>
      <textarea class="ta-line pr-tw-ct" placeholder="반전 — 예: 친절한 하숙집 주인이 범인이다"></textarea>
      <textarea class="ta-line pr-tw-cc" placeholder="심을 단서 — 예: 범인은 왼손잡이"></textarea>
    </div>`;
  const sel=d.querySelector(".pr-prompt-sel");
  sel.value=String(st.prompt===-1?-1:Math.min(st.prompt, Math.max(list.length-1,0)));
  sel.onchange=()=>{ st.prompt=Number(sel.value); save(); rerender(); };
  d.querySelector(".pr-dice").onclick=()=>{
    if(list.length<2) return;
    let n; do{ n=Math.floor(Math.random()*list.length); }while(n===st.prompt);
    st.prompt=n; save(); rerender();
  };
  const given=d.querySelector(".pr-tw-given");
  if(st.prompt!==-1){ const p=twistHidePrompt(st);
    given.innerHTML=`<div class="pr-case-row"><span class="pr-case-tag twist">반전</span>${esc(p.twist)}</div><div class="pr-case-row"><span class="pr-case-tag">단서</span>${esc(p.clue)}</div>`; }
  const ct=d.querySelector(".pr-tw-ct"), cc=d.querySelector(".pr-tw-cc");
  ct.value=st.customTwist||""; cc.value=st.customClue||"";
  ct.oninput=()=>{ st.customTwist=ct.value; save(); refreshChecks(); };
  cc.oninput=()=>{ st.customClue=cc.value; save(); refreshChecks(); };
  work.appendChild(d);
  TWIST_HIDES.forEach(h=>{
    work.appendChild(practiceField(esc(h.name), esc(h.desc), st[h.id], h.ph, v=>{ st[h.id]=v; save(); refreshChecks(); }));
  });
  const best=document.createElement("div"); best.className="plan-block";
  best.innerHTML=`<label>가장 잘 숨긴 버전</label><p class="plan-guide">하나를 고르고, 그 버전에서도 독자가 단서를 <b>볼 수는 있는지</b>(공정한지) 적으세요. 너무 숨기면 반칙, 너무 드러내면 다 보이는 반전입니다.</p>`;
  best.appendChild(practicePills("", TWIST_HIDES.map(h=>({id:h.id, label:h.name})), st.best, v=>{ st.best=v; save(); refreshChecks(); }, true));
  const fair=document.createElement("textarea"); fair.placeholder="고른 이유 · 공정한가 — 예: 덮기. 케이크 장면에 눈이 가지만, 다시 보면 왼손이 화면 한가운데 있다.";
  fair.value=st.fair||""; fair.oninput=()=>{ st.fair=fair.value; save(); refreshChecks(); };
  best.appendChild(fair);
  work.appendChild(best);
}

/* ② 실패한 반전 진단 */
function buildTwistFailWork(work, st, rerender, refreshChecks){
  twistQuiz(work, st, TWIST_FAIL_CASES, TWIST_FAILS.map(f=>({id:f.id, name:f.name, title:`${f.problem} — "${f.react}"`})), "진단", refreshChecks);
  const fix=document.createElement("div"); fix.className="plan-block";
  fix.innerHTML=`<label>고쳐 쓰기</label><p class="plan-guide">실패한 반전 하나를 골라 살려 보세요. 반전 자체는 그대로 두고 — 무엇을 심고(Plant), 어떻게 숨기고(Hide), 어떻게 거둘지(Payoff).</p>`;
  const opts=TWIST_FAIL_CASES.filter(c=>c.answer!=="ok").map(c=>({id:c.id, label:c.title}));
  fix.appendChild(practicePills("", opts, st.fixCase, v=>{ st.fixCase=v; save(); refreshChecks(); }, true));
  const ta=document.createElement("textarea"); ta.placeholder="예: 쌍둥이 형을 1화 가족사진 속 '얼굴이 찢겨 나간 아이'로 심는다(사물). 형사의 사건 브리핑 속 한 줄로 묻고, 마지막에 찢긴 조각이 맞춰지는 미러링으로 거둔다.";
  ta.value=st.fix||""; ta.oninput=()=>{ st.fix=ta.value; save(); refreshChecks(); };
  fix.appendChild(ta);
  work.appendChild(fix);
}

/* ⑥ 반전 설계표 */
function buildTwistDesignWork(work, st, rerender, refreshChecks){
  if(!Array.isArray(st.clues)) st.clues=[];
  while(st.clues.length<3) st.clues.push(blankTwistClue());
  if(!st.self||typeof st.self!=="object") st.self={};
  const set=key=>v=>{ st[key]=v; save(); refreshChecks(); };

  const tw=practiceField("① 반전 한 줄","무엇이 밝혀지나? 사건이 아니라 사건의 '의미'가 바뀌어야 합니다.",
    st.twist,"예: 매일 밤 경고 문자를 보내던 '모르는 번호'는 기억을 잃기 전의 주인공 자신이 예약해 둔 문자였다.",set("twist"),"pr-expect");
  tw.appendChild(practicePills("뒤집히는 것", TWIST_TYPES.map(t=>({id:t.id, label:t.name, title:t.q})), st.type, set("type"), true));
  work.appendChild(tw);
  const row=document.createElement("div"); row.className="plan-row";
  row.appendChild(practiceField("② 놀라움 — \"어?\"","반전 전까지 독자는 무엇이라고 믿고 있나?",st.surprise,"예: 스토커가 주인공을 협박하고 있다",set("surprise")));
  row.appendChild(practiceField("② 필연성 — \"아…!\"","왜 그럴 수밖에 없었나? 이야기의 어떤 인과에서 자라났나?",st.necessity,"예: 1화에서 주인공은 사고로 반년 치 기억을 잃었다",set("necessity")));
  work.appendChild(row);

  const mode=document.createElement("div"); mode.className="plan-block";
  mode.innerHTML=`<label>③ 숨길까, 보여줄까</label><p class="plan-guide">히치콕의 '테이블 밑 폭탄' — 관객이 폭탄을 모르면 15초의 충격(서프라이즈), 알면 15분의 긴장(서스펜스).</p>`;
  mode.appendChild(practicePills("", [{id:"surprise",label:"서프라이즈 — 끝까지 숨긴다"},{id:"suspense",label:"서스펜스 — 독자에게 먼저 보여준다"}], st.mode, set("mode"), true));
  const mw=document.createElement("textarea"); mw.className="ta-line"; mw.placeholder="그렇게 고른 이유"; mw.value=st.modeWhy||"";
  mw.oninput=()=>{ st.modeWhy=mw.value; save(); refreshChecks(); };
  mode.appendChild(mw);
  work.appendChild(mode);

  const tbl=document.createElement("div"); tbl.className="plan-block";
  tbl.innerHTML=`<label>④ 복선 3개 — P‑H‑P 표</label><p class="plan-guide">복선마다 무엇에 심을지 · 어떻게 숨길지 · 어떻게 거둘지. 처음 볼 땐 배경, 다시 볼 땐 증거.</p>`;
  st.clues.slice(0,3).forEach((c,i)=>{
    const card=document.createElement("div"); card.className="pr-tw-clue";
    card.innerHTML=`<div class="pr-beat-head"><span class="pr-beat-num">복선 ${i+1}</span></div><div class="pr-tw-cols"></div>`;
    const cols=card.querySelector(".pr-tw-cols");
    const col=(title, pills, val, onPick, key, ph)=>{
      const d=document.createElement("div"); d.className="pr-tw-col";
      d.innerHTML=`<div class="pr-tw-col-h">${title}</div>`;
      d.appendChild(practicePills("", pills, val, onPick, true));
      const ta=document.createElement("textarea"); ta.placeholder=ph; ta.value=c[key]||"";
      ta.oninput=()=>{ c[key]=ta.value; save(); refreshChecks(); };
      d.appendChild(ta);
      cols.appendChild(d);
    };
    col("심기 <span class=\"pr-sub\">무엇에</span>", TWIST_PLANT_KINDS.map(k=>({id:k, label:k})), c.kind, v=>{ c.kind=v; save(); refreshChecks(); },
      "plant", "어디에 무엇을 심나 — 예: 문자마다 '됬어'라는 맞춤법 실수");
    col("숨기기 <span class=\"pr-sub\">처음 볼 땐</span>", TWIST_HIDES.map(h=>({id:h.id, label:h.name, title:h.desc})), c.hide, v=>{ c.hide=v; save(); refreshChecks(); },
      "first", "독자는 이걸 무엇으로 받아들이나 — 예: 친구가 오타를 놀리는 웃긴 장면");
    col("거두기 <span class=\"pr-sub\">다시 볼 땐</span>", TWIST_PAYOFFS.map(p=>({id:p.id, label:p.name, title:p.desc})), c.pay, v=>{ c.pay=v; save(); refreshChecks(); },
      "second", "반전 뒤 이 단서는 무엇이 되나 — 예: 새 예약 문자에도 똑같이 '됬어'");
    tbl.appendChild(card);
  });
  work.appendChild(tbl);
  work.appendChild(practiceField("⑤ 주제 강화","이 반전은 이야기가 던지는 질문을 어떻게 더 깊게 만드나?",
    st.theme,"예: 나를 위협하던 목소리가 사실 나를 지키려던 나 자신 — '나를 가장 모르는 건 나'라는 질문",set("theme")));

  const self=document.createElement("div"); self.className="plan-block pr-self";
  self.innerHTML=`<label>⑥ 실패 4유형으로 스스로 점검</label><p class="plan-guide">옆 사람과 바꿔 읽고 서로 매겨 봐도 좋습니다. X가 나온 항목은 고쳐 보세요.</p>`;
  TWIST_SELF_CHECKS.forEach(c=>{
    const r=document.createElement("div"); r.className="pr-self-row";
    r.innerHTML=`<div class="pr-self-q">${esc(c.q)}<span class="pr-check-tip">${esc(c.tip)}</span></div>`;
    r.appendChild(practicePills("", [{id:"o",label:"O"},{id:"x",label:"X"}], st.self[c.id]||"", v=>{ if(v) st.self[c.id]=v; else delete st.self[c.id]; save(); refreshChecks(); }, true));
    self.appendChild(r);
  });
  work.appendChild(self);
}

/* ⑤ 반전 결말 이야기 — 두 겹 플롯의 네 칸 */
const TWIST_STORY_BEATS=[
  {name:"시작", guide:"인물과 세계, 독자가 믿게 될 '표면 이야기'를 세운다. 첫 복선은 일상 속에."},
  {name:"전개", guide:"사건이 굴러가며 표면 이야기가 그럴듯해진다. 진짜 이야기의 흔적이 슬쩍 비친다."},
  {name:"위기", guide:"갈등이 커진다. 두 가지로 읽히는 대사 · 행동을 넣기 좋은 자리."},
  {name:"반전 직전", guide:"독자의 믿음이 가장 단단해지는 순간 — 그래야 반전이 가장 세게 터진다."}
];
function blankTwistBeat(){ return {surface:"", truth:"", clue:false, hide:""}; }
/* 지금 뽑은 반전 결말 — {t, type, need[], custom?} 또는 null */
function twistEnding(st){
  if(st.idx===-1){ const t=(st.custom||"").trim(); return t?{t, type:st.customType||"", need:[], custom:true}:null; }
  if(typeof st.idx==="number" && TWIST_ENDINGS[st.idx]) return TWIST_ENDINGS[st.idx];
  return null;
}
function twistStoryHasWriting(st){
  return [st.surface,st.truth,st.hero,st.key,st.world,st.reveal,st.after].some(v=>String(v||"").trim())
    || (st.beats||[]).some(b=>String(b.surface||"").trim()||String(b.truth||"").trim());
}

/* ⑤ 반전 결말 이야기 */
function buildTwistStoryWork(work, st, rerender, refreshChecks){
  if(!Array.isArray(st.beats)) st.beats=[];
  while(st.beats.length<TWIST_STORY_BEATS.length) st.beats.push(blankTwistBeat());
  const end=twistEnding(st);
  const okToChange=()=>!twistStoryHasWriting(st)
    || confirm("이미 이 결말로 쓴 이야기가 있습니다.\n결말을 바꿔도 쓴 내용은 지워지지 않지만, 새 결말에 맞게 고쳐야 합니다. 바꿀까요?");
  const draw=()=>{
    if(!okToChange()) return;
    let n; do{ n=Math.floor(Math.random()*TWIST_ENDINGS.length); }while(TWIST_ENDINGS.length>1 && n===st.idx);
    st.idx=n; save(); rerender();
  };

  /* 뽑은 결말 카드 (로맨스 실습의 장면 카드와 같은 모양) */
  const card=document.createElement("div"); card.className="pr-ro-card"+(end?"":" empty");
  if(!end){
    card.innerHTML=`<div class="pr-ro-card-q">?</div><p>반전 결말 ${TWIST_ENDINGS.length}개 중 하나가 무작위로 나옵니다.</p>`;
    const b=document.createElement("button"); b.type="button"; b.className="btn"; b.textContent="반전 결말 뽑기";
    b.onclick=draw;
    card.appendChild(b);
  }else{
    card.innerHTML=`<div class="pr-ro-card-label">${end.custom?"직접 정한 반전 결말":`반전 결말 · ${st.idx+1} / ${TWIST_ENDINGS.length}`}</div>
      <div class="pr-ro-card-t">${esc(end.t)}</div>
      ${end.type?`<div class="pr-ro-card-row"><span class="pr-case-tag">유형</span>${esc(twistName(TWIST_TYPES,end.type))} — ${esc((TWIST_TYPES.find(t=>t.id===end.type)||{}).q||"")}</div>`:""}
      ${end.need&&end.need.length?`<div class="pr-ro-card-row"><span class="pr-case-tag">이 반전이 서려면</span>${end.need.map(n=>esc(n)).join(" · ")}</div>`:""}`;
    const again=document.createElement("button"); again.type="button"; again.className="btn ghost sm pr-ro-again"; again.textContent="다시 뽑기";
    again.onclick=draw;
    card.appendChild(again);
  }
  work.appendChild(card);

  /* 목록에서 고르기 · 직접 입력 */
  const pick=document.createElement("details"); pick.className="pr-ro-pick";
  pick.open=st.idx===-1;
  pick.innerHTML=`<summary>목록에서 고르거나 직접 쓰기</summary>
    <select class="pr-prompt-sel"><option value="">— 반전 결말 고르기 —</option>${TWIST_ENDINGS.map((e,i)=>`<option value="${i}">${esc(e.t)}</option>`).join("")}<option value="-1">직접 입력…</option></select>
    <div class="pr-tw-custom" ${st.idx===-1?"":"hidden"}><textarea class="ta-line pr-custom" placeholder="직접 정한 반전 결말 (예: 주인공을 구해 준 은인이 사실 주인공을 위험에 빠뜨린 장본인이었다)"></textarea></div>`;
  const sel=pick.querySelector("select"), custom=pick.querySelector(".pr-custom");
  const showCur=()=>{ sel.value=st.idx===null||st.idx===undefined?"":String(st.idx); };
  showCur();
  custom.value=st.custom||"";
  sel.onchange=()=>{
    if(sel.value==="" || !okToChange()){ showCur(); return; }
    st.idx=Number(sel.value); save(); rerender();
  };
  custom.oninput=()=>{ st.custom=custom.value; save(); refreshChecks(); };
  if(st.idx===-1) pick.querySelector(".pr-tw-custom").appendChild(practicePills("유형", TWIST_TYPES.map(t=>({id:t.id, label:t.name, title:t.q})), st.customType, v=>{ st.customType=v; save(); refreshChecks(); }, true));
  work.appendChild(pick);
  if(!end) return;

  const set=key=>v=>{ st[key]=v; save(); refreshChecks(); };
  const row=document.createElement("div"); row.className="plan-row";
  row.appendChild(practiceField("표면 이야기 <span class=\"pr-sub\">처음 읽을 때</span>","반전 전까지 독자가 믿는 이야기를 한 줄로.",
    st.surface,"예: 산골 소녀 단이가 시들어 가는 수호신 나무를 살리려 애쓴다.",set("surface"),"pr-expect"));
  row.appendChild(practiceField("진짜 이야기 <span class=\"pr-sub\">반전 뒤</span>","같은 사건이 사실은 무엇이었나를 한 줄로. 결말에서 거꾸로 생각하세요.",
    st.truth,"예: 나무가 시들수록 마을을 묶어 둔 속박이 풀리고 있다.",set("truth")));
  work.appendChild(row);

  const who=document.createElement("div"); who.className="plan-block";
  who.innerHTML=`<label>인물 · 배경</label><p class="plan-guide">한 줄씩. 위의 <b>"이 반전이 서려면"</b>을 여기서 미리 깔아 두세요.</p>`;
  who.appendChild(romanceLine("주인공", st.hero, "누가 이 이야기를 겪나 — 예: 기침을 달고 사는 산골 소녀 단이", set("hero")));
  who.appendChild(romanceLine("반전의 열쇠를 쥔 인물 · 존재", st.key, "반전으로 정체 · 의미가 뒤집히는 것 — 예: 마을의 수호신 나무, 진실을 아는 할머니", set("key")));
  who.appendChild(romanceLine("배경 · 세계의 규칙", st.world, "언제 · 어디서 · 어떤 규칙 — 예: 산을 넘으면 병에 걸린다고 믿는 외딴 마을", set("world")));
  work.appendChild(who);

  const plot=document.createElement("div"); plot.className="plan-block";
  plot.innerHTML=`<label>두 겹 플롯</label><p class="plan-guide">칸마다 독자가 보는 것(표면)과 사실은 무엇인지(진짜)를 함께 적고, 복선을 심을 칸에 ★을 켜세요. 복선은 3칸 이상.</p>`;
  st.beats.slice(0,TWIST_STORY_BEATS.length).forEach((b,i)=>{
    const B=TWIST_STORY_BEATS[i];
    const box=document.createElement("div"); box.className="pr-tw-clue pr-tw-beat"+(b.clue?" on":"");
    box.innerHTML=`<div class="pr-beat-head"><span class="pr-beat-num">${i+1} ${esc(B.name)}</span><span class="pr-beat-role">${esc(B.guide)}</span></div>
      <div class="pr-tw-cols pr-tw-cols2">
        <div class="pr-tw-col"><div class="pr-tw-col-h">표면 <span class="pr-sub">처음 읽을 때</span></div><textarea class="pr-tw-s" placeholder="독자가 보고 믿는 것"></textarea></div>
        <div class="pr-tw-col"><div class="pr-tw-col-h">진짜 <span class="pr-sub">다시 읽을 때</span></div><textarea class="pr-tw-t" placeholder="사실은 무엇이었나"></textarea></div>
      </div>
      <div class="pr-tw-beat-clue"></div>`;
    const ts=box.querySelector(".pr-tw-s"), tt=box.querySelector(".pr-tw-t");
    ts.value=b.surface||""; tt.value=b.truth||"";
    ts.oninput=()=>{ b.surface=ts.value; save(); refreshChecks(); };
    tt.oninput=()=>{ b.truth=tt.value; save(); refreshChecks(); };
    const clueRow=box.querySelector(".pr-tw-beat-clue");
    const drawClue=()=>{
      clueRow.innerHTML="";
      clueRow.appendChild(practicePills("", [{id:"on", label:"★ 여기에 복선 심기"}], b.clue?"on":"", v=>{ b.clue=v==="on"; box.classList.toggle("on", b.clue); save(); drawClue(); refreshChecks(); }, true));
      if(b.clue) clueRow.appendChild(practicePills("숨기기", TWIST_HIDES.map(h=>({id:h.id, label:h.name, title:h.desc})), b.hide, v=>{ b.hide=v; save(); refreshChecks(); }, true));
    };
    drawClue();
    plot.appendChild(box);
  });
  work.appendChild(plot);

  const rev=document.createElement("div"); rev.className="plan-block pr-tw-reveal";
  rev.innerHTML=`<label>반전 장면</label><p class="plan-guide">뽑은 결말이 드러나는 순간. 심어 둔 복선을 어떻게 거둘지 고르고, 장면을 적으세요.</p>
    <div class="pr-case-row"><span class="pr-case-tag twist">결말</span>${esc(end.t)}</div>`;
  rev.appendChild(practicePills("거두기", TWIST_PAYOFFS.map(p=>({id:p.id, label:p.name, title:p.desc})), st.pay, set("pay"), true));
  const rt=document.createElement("textarea"); rt.placeholder="예: 약초를 묻으려 뿌리를 파던 단이가 마을 사람들의 이름이 새겨진 쇠사슬을 발견한다. 기침이 멎던 날, 할머니의 말이 한꺼번에 스친다.";
  rt.value=st.reveal||""; rt.oninput=()=>{ st.reveal=rt.value; save(); refreshChecks(); };
  rev.appendChild(rt);
  work.appendChild(rev);
  work.appendChild(practiceField("반전 뒤 <span class=\"pr-sub\">(선택)</span>","진실을 안 주인공은 무엇을 선택하나? 반전이 놀라움으로 끝나지 않고 이야기의 질문으로 이어지게.",
    st.after,"예: 단이는 나무를 살릴지, 그대로 시들게 둘지 선택해야 한다.",set("after")));

  /* ⑥ 반전 설계표로 — 반전 · 유형 · 놀라움/필연성 · 복선 칸을 옮긴다 */
  const go=document.createElement("button"); go.type="button"; go.className="btn sm pr-tw-to-design";
  go.textContent="이 반전을 ⑥ 반전 설계표로 가져가기 →";
  go.onclick=()=>{
    const d=twistState("design");
    const filled=[d.twist,d.surprise,d.necessity].some(v=>String(v||"").trim()) || (d.clues||[]).some(c=>String(c.plant||"").trim()||String(c.first||"").trim());
    if(filled && !confirm("⑥ 반전 설계표에 이미 쓴 내용이 있습니다. 반전 · 놀라움 · 필연성 · 복선 칸을 이 이야기로 덮어쓸까요?")) return;
    d.twist=end.t; d.type=end.type||"";
    d.surprise=String(st.surface||"").trim(); d.necessity=String(st.truth||"").trim();
    const clues=st.beats.filter(b=>b.clue).slice(0,3);
    if(!Array.isArray(d.clues)) d.clues=[];
    while(d.clues.length<3) d.clues.push(blankTwistClue());
    clues.forEach((b,i)=>{ d.clues[i]=Object.assign(blankTwistClue(), {hide:b.hide||"", first:String(b.surface||"").trim(), second:String(b.truth||"").trim(), pay:st.pay||""}); });
    save(); twistStep="design"; practiceAsideGenre=null; render(); window.scrollTo(0,0);
  };
  work.appendChild(go);
}

/* 자가 점검 — [{ok, label, tip, optional}] (renderBuildupChecks로 그린다) */
function twistChecks(id, st){
  const has=s=>!!(s&&String(s).trim());
  const out=[];
  const quiz=(cases, unit)=>{
    const picks=st.picks||{}, picked=cases.filter(c=>picks[c.id]), ok=picked.filter(c=>picks[c.id]===c.answer).length;
    out.push({ok:picked.length===cases.length, label:`모든 ${unit} 감별했다 (${picked.length} / ${cases.length})`, tip:""});
    return {picked, ok};
  };
  if(id==="devices"){
    const q=quiz(TWIST_DEVICE_CASES, "장면을");
    out.push({ok:has(st.reflect), label:"돌아보기를 적었다", tip:""});
    if(q.picked.length) out.push({ok:q.ok>=Math.ceil(TWIST_DEVICE_CASES.length*3/4), label:`해설과 같은 답 ${q.ok}개`, tip:"다르게 고른 장면은 두 기준(얼마나 보이나 · 회수되나)으로 다시 보세요.", optional:true});
  }else if(id==="anatomy"){
    const gN=TWIST_CRITERIA.filter(c=>(st.grades||{})[c.id]).length;
    out.push({ok:has(st.work)&&has(st.twist), label:"작품과 반전을 적었다", tip:""});
    out.push({ok:!!st.type, label:"반전 유형을 골랐다", tip:"무엇이 뒤집혔나 — 정체 · 서술자 · 인과 · 시간 · 세계관"});
    out.push({ok:has(st.plant)&&has(st.hide)&&has(st.payoff), label:"심기 · 숨기기 · 거두기를 모두 적었다", tip:"세 칸 중 비어 있는 칸이 있다면, 그 작품에서 그 단계가 약했던 것일 수도 있습니다."});
    out.push({ok:has(st.rewatch), label:"다시 볼 때 달라지는 장면을 찾았다", tip:""});
    out.push({ok:gN===TWIST_CRITERIA.length, label:`체크리스트 네 가지를 매겼다 (${gN} / ${TWIST_CRITERIA.length})`, tip:""});
    if(TWIST_CRITERIA.some(c=>["t","x"].includes((st.grades||{})[c.id]))) out.push({ok:has(st.note), label:"△ · ✕를 준 이유를 적었다", tip:"", optional:true});
  }else if(id==="hide"){
    const p=twistHidePrompt(st), n=TWIST_HIDES.filter(h=>has(st[h.id])).length;
    out.push({ok:has(p.twist)&&has(p.clue), label:"반전과 단서가 정해져 있다", tip:"직접 입력을 골랐다면 반전과 단서를 모두 써 주세요."});
    out.push({ok:n>=3, label:`숨기기 기법을 3가지 이상 써 봤다 (지금 ${n}가지)`, tip:""});
    out.push({ok:!!st.best&&has(st.fair), label:"가장 잘 숨긴 버전을 고르고 공정한지 적었다", tip:""});
    out.push({ok:n===TWIST_HIDES.length, label:"다섯 가지를 모두 써 봤다", tip:"", optional:true});
  }else if(id==="fail"){
    const q=quiz(TWIST_FAIL_CASES, "줄거리를");
    out.push({ok:!!st.fixCase&&has(st.fix), label:"실패한 반전 하나를 골라 고쳐 썼다", tip:"고쳐 쓸 때는 반전은 그대로 두고 심기 · 숨기기 · 거두기를 바꿔 보세요."});
    if(q.picked.length) out.push({ok:q.ok>=Math.ceil(TWIST_FAIL_CASES.length*2/3), label:`해설과 같은 답 ${q.ok}개`, tip:"독자의 반응(\"누구?\" · \"그럼 지금까지 뭘 본 거지?\" · \"말이 안 되잖아\" · \"알고 있었어\")을 떠올려 보세요.", optional:true});
  }else if(id==="design"){
    const clues=(st.clues||[]).slice(0,3);
    const full=clues.filter(c=>has(c.plant)&&has(c.first)&&has(c.second)).length;
    const selfN=TWIST_SELF_CHECKS.filter(c=>(st.self||{})[c.id]).length;
    out.push({ok:has(st.twist)&&!!st.type, label:"① 반전을 쓰고 유형을 골랐다", tip:""});
    out.push({ok:has(st.surprise)&&has(st.necessity), label:"② 놀라움과 필연성을 모두 적었다", tip:"반전 = 놀라움 × 필연성. 하나가 0이면 반전도 0입니다."});
    out.push({ok:!!st.mode, label:"③ 숨길지 보여줄지 정했다", tip:""});
    out.push({ok:full===3, label:`④ 복선 3개의 심기 · 처음 볼 땐 · 다시 볼 땐을 채웠다 (${full} / 3)`, tip:""});
    out.push({ok:clues.every(c=>c.kind&&c.hide&&c.pay), label:"④ 복선마다 심을 곳 · 숨기기 · 거두기 방식을 골랐다", tip:""});
    out.push({ok:selfN===TWIST_SELF_CHECKS.length, label:`⑥ 스스로 점검에 모두 답했다 (${selfN} / ${TWIST_SELF_CHECKS.length})`, tip:""});
    out.push({ok:has(st.theme), label:"⑤ 주제 강화를 적었다", tip:"", optional:true});
    if(new Set(clues.map(c=>c.hide).filter(Boolean)).size>=2) out.push({ok:true, label:"숨기기 기법을 두 가지 이상 섞었다", tip:"", optional:true});
    else out.push({ok:false, label:"숨기기 기법을 두 가지 이상 섞었다", tip:"같은 기법만 쓰면 독자가 패턴을 알아챕니다.", optional:true});
    if(selfN) out.push({ok:!TWIST_SELF_CHECKS.some(c=>(st.self||{})[c.id]==="x"), label:"스스로 점검에 X가 없다", tip:"X가 나온 항목의 설명을 읽고 설계표를 고쳐 보세요.", optional:true});
  }else if(id==="story"){
    const beats=(st.beats||[]).slice(0,TWIST_STORY_BEATS.length), clues=beats.filter(b=>b.clue);
    const sN=beats.filter(b=>has(b.surface)).length, diff=beats.filter(b=>has(b.truth)&&String(b.truth).trim()!==String(b.surface||"").trim()).length;
    out.push({ok:!!twistEnding(st), label:"반전 결말을 뽑았다", tip:"[반전 결말 뽑기]를 누르거나, 목록에서 고르거나, 직접 써 주세요."});
    out.push({ok:has(st.surface)&&has(st.truth), label:"표면 이야기와 진짜 이야기를 모두 적었다", tip:"반전이 있는 이야기는 두 겹입니다. 결말에서 거꾸로 '진짜 이야기'부터 적어 보세요."});
    out.push({ok:has(st.hero)&&has(st.world), label:"주인공과 배경을 정했다", tip:""});
    out.push({ok:sN===TWIST_STORY_BEATS.length, label:`네 칸의 표면을 모두 채웠다 (${sN} / ${TWIST_STORY_BEATS.length})`, tip:""});
    out.push({ok:clues.length>=3, label:`복선을 3칸 이상 심었다 (지금 ${clues.length}칸)`, tip:"★ 여기에 복선 심기를 켜세요. 단서가 없으면 '심지 않은 반전'이 됩니다."});
    out.push({ok:clues.length>0&&clues.every(b=>b.hide&&has(b.truth)), label:"복선 칸마다 숨기기 기법과 '진짜'를 적었다", tip:"진짜 칸이 비어 있으면 다시 볼 때 무엇이 보이는지 알 수 없습니다."});
    out.push({ok:!!st.pay&&has(st.reveal), label:"반전 장면과 거두기 방식을 정했다", tip:""});
    out.push({ok:diff>=3, label:"표면과 진짜가 다른 칸이 3칸 이상이다", tip:"같은 사건이 두 번 다르게 읽혀야 재관람 가치가 생깁니다.", optional:true});
    if(clues.length>=2) out.push({ok:new Set(clues.map(b=>b.hide).filter(Boolean)).size>=2, label:"숨기기 기법을 두 가지 이상 섞었다", tip:"같은 기법만 쓰면 독자가 패턴을 알아챕니다.", optional:true});
    out.push({ok:has(st.after), label:"반전 뒤 주인공의 선택을 적었다", tip:"", optional:true});
  }
  return out;
}

/* 작성 내용 → [{id,label,text}] — 과제 제출(교수 첨삭 블럭)과 텍스트 복사에 같이 쓴다 */
function twistItems(ex, st){
  const items=[];
  const T=s=>String(s||"").trim();
  const add=(id,label,text)=>items.push({id, label, text:T(text)});
  const quizItems=(cases, opts)=>cases.forEach(c=>{
    const p=(st.picks||{})[c.id];
    add("case:"+c.id, c.title, p ? `내 답: ${twistName(opts,p)}${p===c.answer?" (해설과 같음)":` (해설: ${twistName(opts,c.answer)})`}` : "");
  });
  if(ex.id==="devices"){
    quizItems(TWIST_DEVICE_CASES, TWIST_DEVICES);
    add("reflect","돌아보기",st.reflect);
  }else if(ex.id==="anatomy"){
    add("work","작품",st.work);
    add("twist","반전"+(st.type?` · ${twistName(TWIST_TYPES,st.type)}`:""),st.twist);
    add("plant","심기 (Plant)",st.plant); add("hide","숨기기 (Hide)",st.hide); add("payoff","거두기 (Payoff)",st.payoff);
    add("rewatch","다시 볼 때 달라지는 장면",st.rewatch);
    const g=TWIST_CRITERIA.filter(c=>(st.grades||{})[c.id]).map(c=>`${c.name} ${twistGradeLabel(st.grades[c.id])}`).join(" · ");
    add("grades","체크리스트", [g, T(st.note)?`이유: ${T(st.note)}`:""].filter(Boolean).join("\n"));
  }else if(ex.id==="hide"){
    const p=twistHidePrompt(st);
    add("prompt","반전과 단서", (p.twist||p.clue) ? `반전: ${p.twist}\n단서: ${p.clue}` : "");
    TWIST_HIDES.forEach(h=>{ if(T(st[h.id])) add(h.id, h.name, st[h.id]); });
    add("best","가장 잘 숨긴 버전", [twistName(TWIST_HIDES,st.best), T(st.fair)].filter(Boolean).join("\n"));
  }else if(ex.id==="fail"){
    quizItems(TWIST_FAIL_CASES, TWIST_FAILS);
    const fc=TWIST_FAIL_CASES.find(c=>c.id===st.fixCase);
    add("fix","고쳐 쓰기"+(fc?` · ${fc.title}`:""), st.fix);
  }else if(ex.id==="design"){
    add("twist","① 반전"+(st.type?` · ${twistName(TWIST_TYPES,st.type)}`:""),st.twist);
    add("arc","② 놀라움 × 필연성", [T(st.surprise)?`놀라움(반전 전 독자의 믿음): ${T(st.surprise)}`:"", T(st.necessity)?`필연성: ${T(st.necessity)}`:""].filter(Boolean).join("\n"));
    add("mode","③ 숨길까 보여줄까", [{surprise:"서프라이즈",suspense:"서스펜스"}[st.mode]||"", T(st.modeWhy)].filter(Boolean).join(" — "));
    (st.clues||[]).slice(0,3).forEach((c,i)=>{
      const hide=twistName(TWIST_HIDES,c.hide), pay=twistName(TWIST_PAYOFFS,c.pay);
      const lines=[(c.kind||T(c.plant))?`심기${c.kind?` (${c.kind})`:""}: ${T(c.plant)}`:"",
        (hide||T(c.first))?`숨기기${hide?` (${hide})`:""} — 처음 볼 땐: ${T(c.first)}`:"",
        (pay||T(c.second))?`거두기${pay?` (${pay})`:""} — 다시 볼 땐: ${T(c.second)}`:""].filter(Boolean);
      add("clue:"+i, `④ 복선 ${i+1}`, lines.join("\n"));
    });
    add("theme","⑤ 주제 강화",st.theme);
    add("self","⑥ 스스로 점검", TWIST_SELF_CHECKS.filter(c=>(st.self||{})[c.id]).map(c=>`${st.self[c.id]==="o"?"O":"X"}  ${c.q}`).join("\n"));
  }else if(ex.id==="story"){
    const end=twistEnding(st);
    add("ending","반전 결말"+(end&&end.type?` · ${twistName(TWIST_TYPES,end.type)}`:""), end?end.t:"");
    add("layers","표면 / 진짜 이야기", [T(st.surface)?`표면: ${T(st.surface)}`:"", T(st.truth)?`진짜: ${T(st.truth)}`:""].filter(Boolean).join("\n"));
    add("setting","인물 · 배경", [["주인공",st.hero],["열쇠",st.key],["배경",st.world]].filter(x=>T(x[1])).map(x=>`${x[0]}: ${T(x[1])}`).join("\n"));
    (st.beats||[]).slice(0,TWIST_STORY_BEATS.length).forEach((b,i)=>{
      const hide=twistName(TWIST_HIDES,b.hide);
      add("beat:"+i, `${i+1} ${TWIST_STORY_BEATS[i].name}${b.clue?` ★ 복선${hide?" · "+hide:""}`:""}`,
        [T(b.surface)?`표면: ${T(b.surface)}`:"", T(b.truth)?`진짜: ${T(b.truth)}`:""].filter(Boolean).join("\n"));
    });
    add("reveal","반전 장면"+(st.pay?` · ${twistName(TWIST_PAYOFFS,st.pay)}`:""), st.reveal);
    add("after","반전 뒤",st.after);
  }
  return items;
}
function twistSubmissionData(){
  const ex=PRACTICE_TWIST_EXERCISES.find(e=>e.id===twistStep)||PRACTICE_TWIST_EXERCISES[0];
  return {topic:"twist", exercise:ex.id, genre:"", title:`복선과 반전 실습 ${ex.num} ${ex.title}`, items:twistItems(ex, twistState(ex.id))};
}
function twistPlainText(ex, st){
  const L=[`[복선과 반전 실습 ${ex.num} ${ex.title}]`];
  twistItems(ex, st).forEach(it=>{
    const t=it.text||"(비어 있음)";
    L.push("", t.includes("\n") ? `■ ${it.label}\n${t}` : `■ ${it.label}: ${t}`);
  });
  return L.join("\n");
}

/* ===== 💡 아이디어 모음 ===== */
/* 드래그앤드롭 안전장치: 브라우저에 따라 'drop' 이벤트가 안정적으로 발생하지 않는 경우가 있어
   (특히 중첩된 드롭존 위에서 놓았을 때) 'dragend'에서 한 번 더 확인해 반영을 보장한다.
   드래그 하나당 하나씩만 처리되도록 dragstart에서 false로 초기화, drop에서 true로 표시 */
let dndDropHandled=false;

/* ===== 드래그 중 화면 자동 스크롤 (2026-09-11) =====
   블록을 화면 위/아래 가장자리로 끌고 가면 자연스럽게 스크롤되어, 멀리 떨어진 위치로도 쉽게 옮길 수 있다.
   스크롤 대상은 커서 아래 요소의 가장 가까운 스크롤 가능한 조상(미리보기·목차 패널 등),
   없으면 화면(window) 전체. 가장자리에 가까울수록 빨라진다. */
const DND_EDGE=80, DND_MAX_SPEED=24;
let dndScrollRAF=null, dndScrollSpeed=0, dndScrollBox=null;
function dndScrollableAncestor(el){
  for(let n=el; n && n!==document.body && n!==document.documentElement; n=n.parentElement){
    const ov=getComputedStyle(n).overflowY;
    if((ov==="auto"||ov==="scroll") && n.scrollHeight>n.clientHeight+4) return n;
  }
  return null;
}
function dndScrollStep(){
  if(!dndScrollSpeed){ dndScrollRAF=null; return; }
  if(dndScrollBox) dndScrollBox.scrollTop+=dndScrollSpeed;
  else window.scrollBy(0,dndScrollSpeed);
  dndScrollRAF=requestAnimationFrame(dndScrollStep);
}
function dndStopScroll(){
  dndScrollSpeed=0; dndScrollBox=null;
  if(dndScrollRAF){ cancelAnimationFrame(dndScrollRAF); dndScrollRAF=null; }
}
document.addEventListener("dragover", e=>{
  const under=document.elementFromPoint(e.clientX,e.clientY);
  const box=under?dndScrollableAncestor(under):null;
  let top=0, bottom=window.innerHeight;
  if(box){ const r=box.getBoundingClientRect(); top=r.top; bottom=r.bottom; }
  let sp=0;
  if(e.clientY<top+DND_EDGE) sp=-Math.ceil(DND_MAX_SPEED*Math.min(1,(top+DND_EDGE-e.clientY)/DND_EDGE));
  else if(e.clientY>bottom-DND_EDGE) sp=Math.ceil(DND_MAX_SPEED*Math.min(1,(e.clientY-(bottom-DND_EDGE))/DND_EDGE));
  dndScrollBox=box; dndScrollSpeed=sp;
  if(sp && !dndScrollRAF) dndScrollRAF=requestAnimationFrame(dndScrollStep);
}, true);
document.addEventListener("drop", dndStopScroll, true);

/* ===== 아이패드(터치·애플펜슬) 블록 이동 (2026-09-16) =====
   iPad Safari는 HTML 드래그앤드롭이 손잡이에서 사실상 시작되지 않는다(길게 누르기+페이지 스크롤과 충돌).
   그래서 손가락/펜으로 손잡이를 끌면 포인터 이벤트를 받아 dragstart/dragover/drop/dragend를 직접 만들어
   보낸다 → 마우스용으로 짜 둔 기존 드래그 처리 코드가 그대로 동작한다. 마우스는 기존 방식 그대로. */
const TOUCH_DND_HANDLES=".idea-handle,.plot-idea-handle,.plot-sec-move,.scene-handle,.sub-handle,.sb-row-handle,.class-row-handle";
const TOUCH_DND_SOURCES=".sub-branch,.sub-block,.rv-after-item,.scene-block,.plot-idea,.plot-section,.idea-block,.sb-row,.class-row";
let touchDnd=null;
function touchDndFire(target, type, x, y, related){
  if(!target) return null;
  const init={bubbles:true, cancelable:true, clientX:x, clientY:y, relatedTarget:related||null};
  let ev;
  try{ ev=new DragEvent(type, Object.assign({dataTransfer:touchDnd.dt}, init)); }
  catch(_){ ev=new MouseEvent(type, init); }
  if(ev.dataTransfer!==touchDnd.dt){ try{ Object.defineProperty(ev, "dataTransfer", {value:touchDnd.dt}); }catch(_){} }
  target.dispatchEvent(ev);
  return ev;
}
function touchDndMakeDT(){
  try{ return new DataTransfer(); }
  catch(_){ const data={}; return {effectAllowed:"all", dropEffect:"none", types:[], setData(k,v){data[k]=v;}, getData(k){return data[k]||"";}, clearData(){}, setDragImage(){}}; }
}
function touchDndOver(){
  const t=touchDnd; if(!t || !t.started) return;
  const under=document.elementFromPoint(t.x, t.y);
  if(under!==t.under){
    if(t.under) touchDndFire(t.under, "dragleave", t.x, t.y, under);
    if(under) touchDndFire(under, "dragenter", t.x, t.y, t.under);
    t.under=under;
  }
  const ev=touchDndFire(under, "dragover", t.x, t.y);
  t.canDrop=!!(ev && ev.defaultPrevented);
}
function touchDndEnd(cancel){
  const t=touchDnd; if(!t) return;
  touchDnd=null;
  clearInterval(t.timer);
  document.body.classList.remove("touch-dragging");
  if(!t.started) return;
  touchDnd=t;   // 이벤트 생성에 dt가 필요
  if(!cancel){
    touchDndOver();
    if(t.canDrop) touchDndFire(t.under, "drop", t.x, t.y);
  }
  touchDndFire(t.src, "dragend", t.x, t.y);
  touchDnd=null;
  dndStopScroll();
}
document.addEventListener("pointerdown", e=>{
  if(e.pointerType==="mouse" || touchDnd) return;
  const h=e.target.closest && e.target.closest(TOUCH_DND_HANDLES); if(!h) return;
  const src=h.closest(TOUCH_DND_SOURCES); if(!src) return;
  e.preventDefault();
  touchDnd={id:e.pointerId, src, x0:e.clientX, y0:e.clientY, x:e.clientX, y:e.clientY, started:false, under:null, canDrop:false, dt:null, timer:null};
}, true);
document.addEventListener("pointermove", e=>{
  const t=touchDnd; if(!t || e.pointerId!==t.id) return;
  e.preventDefault();
  t.x=e.clientX; t.y=e.clientY;
  if(!t.started){
    if(Math.hypot(t.x-t.x0, t.y-t.y0)<6) return;
    t.started=true;
    t.dt=touchDndMakeDT();
    document.body.classList.add("touch-dragging");
    t.src.draggable=true;
    touchDndFire(t.src, "dragstart", t.x0, t.y0);
    /* 손가락을 멈춘 채 가장자리에 두면 자동 스크롤로 내용이 움직이므로 주기적으로 위치를 다시 알린다 */
    t.timer=setInterval(touchDndOver, 120);
  }
  touchDndOver();
}, {capture:true, passive:false});
document.addEventListener("pointerup", e=>{ if(touchDnd && e.pointerId===touchDnd.id) touchDndEnd(false); }, true);
document.addEventListener("pointercancel", e=>{ if(touchDnd && e.pointerId===touchDnd.id) touchDndEnd(true); }, true);
/* 끄는 동안 화면이 같이 스크롤되지 않도록 (touch-action 미지원 대비) */
document.addEventListener("touchmove", e=>{ if(touchDnd) e.preventDefault(); }, {passive:false});
document.addEventListener("dragend", dndStopScroll, true);

let ideaFilterTags=[];
let ideaPendingTags=[];
let ideaTagPickerFor=null;
let ideaHighlightId=null; // 플롯 생성에서 "아이디어 수집으로 보내기"로 넘어온 뒤 한 번 스크롤·강조할 아이디어 id

/* 태그 색상 팔레트 & 유틸 */
const TAG_PALETTE=["#c4654a","#5a8f6b","#4a7fc4","#c4a34a","#8a4ac4","#c44a91","#3fada0","#c47a4a","#6a6ac4","#a0a842"];
function hashStr(s){ let h=0; for(let i=0;i<s.length;i++){ h=(h*31+s.charCodeAt(i))|0; } return Math.abs(h); }
function getTagColor(tag){
  if(!P.tagColors) P.tagColors={};
  if(P.tagColors[tag]) return P.tagColors[tag];
  return TAG_PALETTE[hashStr(tag)%TAG_PALETTE.length];
}
function setTagColor(tag,color){
  if(!P.tagColors) P.tagColors={};
  P.tagColors[tag]=color; save(); render();
}
function hexToRgba(hex, alpha){
  let h=(hex||"#999999").replace("#","");
  if(h.length===3) h=h.split("").map(c=>c+c).join("");
  const n=parseInt(h,16);
  const r=(n>>16)&255, g=(n>>8)&255, b=n&255;
  return `rgba(${r},${g},${b},${alpha})`;
}
/* 색상 점을 클릭하면 네이티브 컬러피커를 띄워 태그 색을 바꿈 */
function openTagColorPicker(tag){
  const inp=document.createElement("input");
  inp.type="color";
  inp.value=getTagColor(tag);
  inp.style.position="fixed"; inp.style.opacity="0"; inp.style.pointerEvents="none"; inp.style.left="-100px"; inp.style.top="0";
  document.body.appendChild(inp);
  inp.onchange=()=>{ setTagColor(tag, inp.value); inp.remove(); };
  inp.onblur=()=>{ setTimeout(()=>{ if(inp.parentNode) inp.remove(); },300); };
  setTimeout(()=>inp.click(),0);
}
/* 태그 칩 하나 생성 (색상 점 + 라벨 [+ 삭제버튼]) */
function makeTagChip(tag, opts){
  opts=opts||{};
  const wrap=document.createElement("span");
  let cls="idea-tag";
  if(opts.filterStyle) cls+=" filter";
  if(opts.pickStyle) cls+=" pick";
  if(opts.active) cls+=" on";
  wrap.className=cls;
  const color=getTagColor(tag);
  if(opts.active){
    wrap.style.background=color; wrap.style.borderColor=color; wrap.style.color="#fff";
  }else{
    wrap.style.background=hexToRgba(color,0.14);
    wrap.style.borderColor=hexToRgba(color,0.55);
    wrap.style.color=color;
  }
  const dot=document.createElement("span"); dot.className="tag-color-dot";
  dot.style.background=color; dot.title="태그 색상 변경";
  dot.onclick=(e)=>{ e.stopPropagation(); openTagColorPicker(tag); };
  wrap.appendChild(dot);
  const label=document.createElement("span"); label.textContent=tag;
  wrap.appendChild(label);
  if(opts.onClick) wrap.onclick=opts.onClick;
  if(opts.removable){
    const x=document.createElement("span"); x.className="idea-tag-x"; x.innerHTML=ICONS.close;
    x.onclick=(e)=>{ e.stopPropagation(); opts.onRemove&&opts.onRemove(); };
    wrap.appendChild(x);
  }
  return wrap;
}
/* 드래그 정렬: 마우스 y좌표 기준으로 삽입 위치 계산 */
function getDragAfterElement(container, y){
  const els=[...container.querySelectorAll(".idea-block:not(.dragging)")];
  return els.reduce((closest, child)=>{
    const box=child.getBoundingClientRect();
    const offset=y-box.top-box.height/2;
    if(offset<0 && offset>closest.offset) return {offset, element:child};
    return closest;
  }, {offset:-Infinity, element:null}).element;
}
/* 아이디어 저장소 — 보통은 계정 전체 공유(DB.ideaBlocks). 단, 샘플 작품(교수용 예시, P.isSampleProject)은
   따로 동작해야 하므로(2026-09-02 요청) 계정 아이디어 수집에 섞이지 않도록 작품 자신의 ideaBlocks를
   독립적으로 쓴다. 현재 열려 있는 작품(P) 기준으로 어느 저장소를 쓸지 고른다. */
function ideaStore(){
  if(P && P.isSampleProject){
    if(!Array.isArray(P.ideaBlocks)) P.ideaBlocks=[];
    return P;
  }
  if(!Array.isArray(DB.ideaBlocks)) DB.ideaBlocks=[];
  return DB;
}
/* 드롭 후 화면에 보이던 순서를 실제 저장 순서(ideaStore().ideaBlocks)에 반영 */
function reorderIdeaBlocks(orderedIdsTopToBottom){
  const store=ideaStore();
  const idToBlock={};
  store.ideaBlocks.forEach(b=>idToBlock[b.id]=b);
  const shownIds=new Set(orderedIdsTopToBottom);
  const newShownStorageOrder=orderedIdsTopToBottom.slice().reverse();
  let si=0;
  store.ideaBlocks=store.ideaBlocks.map(b=> shownIds.has(b.id) ? idToBlock[newShownStorageOrder[si++]] : b);
}
document.addEventListener("mouseup", ()=>{
  document.querySelectorAll(".idea-block[draggable=true], .plot-idea[draggable=true], .plot-section[draggable=true], .scene-block[draggable=true], .sub-block[draggable=true], .sub-branch[draggable=true]").forEach(el=>el.draggable=false);
});

function rIdea(){
  const ideaStoreObj=ideaStore();
  const allTags=[...new Set(ideaStoreObj.ideaBlocks.flatMap(b=>b.tags||[]))];

  const c=document.createElement("div");
  c.innerHTML=`<div class="card">
    <textarea id="ideaNewInput" class="ta-line" rows="1" placeholder="아이디어를 작성해보세요"></textarea>
    <div class="idea-compose-row idea-add-row">
      <input type="text" id="ideaNewTagInput" placeholder="태그 입력 후 Enter">
      <button type="button" id="ideaAddBtn" class="btn">등록</button>
    </div>
    <div class="idea-tag-row" id="ideaPendingTagRow"></div>
    ${allTags.length?'<label>기존 태그에서 선택</label><div class="idea-tag-row" id="ideaExistingTagRow"></div>':""}
  </div>`;
  app.appendChild(c);

  const pendingRow=c.querySelector("#ideaPendingTagRow");
  const existingRow=c.querySelector("#ideaExistingTagRow");
  function renderPending(){
    pendingRow.innerHTML="";
    ideaPendingTags.forEach(t=>{
      pendingRow.appendChild(makeTagChip(t,{
        removable:true,
        onRemove:()=>{ ideaPendingTags=ideaPendingTags.filter(x=>x!==t); renderPending(); renderExisting(); }
      }));
    });
  }
  function renderExisting(){
    if(!existingRow)return;
    existingRow.innerHTML="";
    allTags.forEach(t=>{
      existingRow.appendChild(makeTagChip(t,{
        filterStyle:true,
        active:ideaPendingTags.includes(t),
        onClick:()=>{
          ideaPendingTags=ideaPendingTags.includes(t)?ideaPendingTags.filter(x=>x!==t):[...ideaPendingTags,t];
          renderPending(); renderExisting();
        }
      }));
    });
  }
  renderPending(); renderExisting();

  const tagInput=c.querySelector("#ideaNewTagInput");
  tagInput.onkeydown=e=>{
    if(e.key==="Enter" && tagInput.value.trim()){
      const t=tagInput.value.trim();
      if(!ideaPendingTags.includes(t)) ideaPendingTags.push(t);
      tagInput.value=""; renderPending(); renderExisting();
    }
  };

  ideaFilterTags=ideaFilterTags.filter(t=>allTags.includes(t));
  if(allTags.length){
    const fc=document.createElement("div"); fc.className="card idea-filter-card";
    fc.innerHTML=`<div class="idea-filter-bar" id="ideaFilterBar"></div>`;
    app.appendChild(fc);
    const bar=fc.querySelector("#ideaFilterBar");
    const allBtn=document.createElement("span");
    allBtn.className="idea-tag filter"+(ideaFilterTags.length===0?" on":"");
    allBtn.textContent="전체";
    allBtn.onclick=()=>{ ideaFilterTags=[]; render(); };
    bar.appendChild(allBtn);
    allTags.forEach(t=>{
      bar.appendChild(makeTagChip(t,{
        filterStyle:true,
        active:ideaFilterTags.includes(t),
        onClick:()=>{
          ideaFilterTags=ideaFilterTags.includes(t)?ideaFilterTags.filter(x=>x!==t):[...ideaFilterTags,t];
          render();
        }
      }));
    });
  }

  const list=document.createElement("div"); list.className="idea-block-list";
  app.appendChild(list);
  const shown=ideaStoreObj.ideaBlocks.filter(b=>ideaFilterTags.length===0||ideaFilterTags.some(t=>(b.tags||[]).includes(t)));
  if(!shown.length){
    const e=document.createElement("p"); e.className="hint";
    e.textContent=ideaStoreObj.ideaBlocks.length?"이 태그에 해당하는 아이디어가 없습니다.":"위 입력창에 첫 아이디어를 적어보세요.";
    list.appendChild(e);
  }
  shown.slice().reverse().forEach(b=>list.appendChild(ideaBlockCard(b, allTags, list)));

  /* 드래그로 순서 변경 */
  list.addEventListener("dragover", e=>{
    e.preventDefault();
    const dragging=list.querySelector(".idea-block.dragging");
    if(!dragging) return;
    const after=getDragAfterElement(list, e.clientY);
    if(after==null) list.appendChild(dragging);
    else list.insertBefore(dragging, after);
  });
  list.addEventListener("drop", e=>{
    e.preventDefault();
    if(!list.querySelector(".idea-block.dragging")) return;
    commitIdeaOrder(list);
  });

  const input=c.querySelector("#ideaNewInput");
  function submitNewIdea(){
    if(!input.value.trim()) return;
    ideaStoreObj.ideaBlocks.push({id:uid(), text:input.value.trim(), tags:[...ideaPendingTags]});
    ideaPendingTags=[];
    input.value="";
    save(); render();
  }
  input.onkeydown=e=>{ if(e.key==="Enter") submitNewIdea(); };
  c.querySelector("#ideaAddBtn").onclick=submitNewIdea;
}

/* 아이디어 블록 순서를 화면(DOM) 순서대로 실제 저장 순서에 반영 */
function commitIdeaOrder(list){
  const ids=[...list.querySelectorAll(".idea-block")].map(el=>el.dataset.id);
  reorderIdeaBlocks(ids);
  dndDropHandled=true;
  save(); render();
}

function ideaBlockCard(b, allTags, list){
  const d=document.createElement("div"); d.className="idea-block"; d.dataset.id=b.id;
  d.draggable=false;

  const primaryColor=(b.tags&&b.tags.length)?getTagColor(b.tags[0]):null;
  if(primaryColor){
    d.style.borderLeftColor=primaryColor;
    d.style.background=hexToRgba(primaryColor,0.06);
  }

  const handle=document.createElement("span"); handle.className="idea-handle";
  handle.innerHTML=ICONS.grip; handle.title="드래그해서 순서 변경";
  handle.addEventListener("mousedown", ()=>{ d.draggable=true; });
  d.addEventListener("dragstart", e=>{
    dndDropHandled=false;
    e.dataTransfer.effectAllowed="move";
    e.dataTransfer.setData("text/plain", b.id);
    setTimeout(()=>d.classList.add("dragging"),0);
  });
  d.addEventListener("dragend", ()=>{
    d.draggable=false; d.classList.remove("dragging");
    /* 'drop' 이벤트가 발생하지 않은 경우를 대비한 안전장치 */
    if(!dndDropHandled && list && list.isConnected) commitIdeaOrder(list);
  });

  const head=document.createElement("div"); head.className="idea-block-text";
  head.contentEditable="true"; head.spellcheck=false; head.textContent=b.text;
  head.oninput=()=>{ b.text=head.textContent; save(); };
  const del=document.createElement("button"); del.className="idea-del"; del.innerHTML=ICONS.close; del.title="삭제";
  del.onclick=()=>{
    if(!confirm("이 아이디어를 삭제할까요?"))return;
    const store=ideaStore();
    store.ideaBlocks=store.ideaBlocks.filter(x=>x.id!==b.id); save(); render();
  };
  const tagsWrap=document.createElement("div"); tagsWrap.className="idea-block-tags";
  (b.tags||[]).forEach(t=>{
    tagsWrap.appendChild(makeTagChip(t,{
      removable:true,
      onRemove:()=>{ b.tags=b.tags.filter(x=>x!==t); save(); render(); }
    }));
  });
  const addTag=document.createElement("span"); addTag.className="idea-tag add"; addTag.textContent="＋ 태그";
  addTag.onclick=()=>{
    ideaTagPickerFor=(ideaTagPickerFor===b.id)?null:b.id;
    render();
  };
  tagsWrap.appendChild(addTag);
  d.appendChild(handle); d.appendChild(del); d.appendChild(head); d.appendChild(tagsWrap);

  if(ideaTagPickerFor===b.id){
    const picker=document.createElement("div"); picker.className="idea-tag-picker";
    const avail=(allTags||[]).filter(t=>!(b.tags||[]).includes(t));
    avail.forEach(t=>{
      picker.appendChild(makeTagChip(t,{
        pickStyle:true,
        onClick:()=>{
          b.tags=b.tags||[]; if(!b.tags.includes(t)) b.tags.push(t);
          ideaTagPickerFor=null; save(); render();
        }
      }));
    });
    const newInput=document.createElement("input");
    newInput.type="text"; newInput.placeholder="새 태그 입력 후 Enter";
    newInput.onkeydown=e=>{
      if(e.key==="Enter" && newInput.value.trim()){
        const t=newInput.value.trim();
        b.tags=b.tags||[]; if(!b.tags.includes(t)) b.tags.push(t);
        ideaTagPickerFor=null; save(); render();
      }
    };
    picker.appendChild(newInput);
    d.appendChild(picker);
  }
  /* 플롯 생성에서 "아이디어 수집으로 보내기"로 방금 넘어온 블록이면 스크롤 후 한 번 강조 */
  if(ideaHighlightId===b.id){
    ideaHighlightId=null;
    setTimeout(()=>{
      if(!d.isConnected) return;
      d.scrollIntoView({behavior:"smooth", block:"center"});
      d.classList.add("idea-flash");
      setTimeout(()=>d.classList.remove("idea-flash"),1600);
    },0);
  }
  return d;
}

/* ===== 🔎 아이디어 탐색 (선택형 스토리 작법 가이드) =====
   주인공의 성격/목적/변화/세계관/플롯의 종류/엔딩의 종류를 선택하면,
   선택 조합에 맞춰 이야기를 어떻게 써야 할지 안내 문구를 보여준다. (작품DB 매칭 방식은 폐지) */
function guideOptionFor(key,val){
  const slot=STORY_GUIDE_SLOTS.find(s=>s.key===key);
  return slot&&slot.options.find(o=>o.v===val);
}
/* 옵션 배열([{v,tip,group?}])을 <option>/<optgroup> HTML로 변환.
   group이 있는 항목들은 등장 순서대로 묶어 <optgroup>으로, 없으면 예전처럼 평평한 목록으로 렌더링한다. */
function optionsToHtml(options){
  const groups=[]; const byGroup={};
  options.forEach(o=>{
    const g=o.group||"";
    if(!byGroup[g]){ byGroup[g]={group:g, items:[]}; groups.push(byGroup[g]); }
    byGroup[g].items.push(o);
  });
  return groups.map(gr=>{
    const optsHtml=gr.items.map(o=>`<option value="${esc(o.v)}">${esc(o.v)}</option>`).join("");
    return gr.group ? `<optgroup label="${esc(gr.group)}">${optsHtml}</optgroup>` : optsHtml;
  }).join("");
}
function rExplore(){
  const c=document.createElement("div");
  c.innerHTML=`<div class="card">
    <h2>${ICONS.search} 아이디어 탐색</h2>
    <p class="hint">주인공의 성격·목적·변화, 세계관, 플롯의 종류, 엔딩의 종류를 선택하면 어떻게 이야기를 풀어가면 좋을지 작법을 안내해 드립니다.</p>
  </div>`;
  app.appendChild(c);

  const slotsCard=document.createElement("div"); slotsCard.className="card";
  slotsCard.innerHTML=`<h3>카테고리 선택</h3>
    <div class="explore-grid" id="slotGrid"></div>
    <div class="ai-box" id="loglinePreview"></div>
    <button class="btn ghost" id="saveAsIdea" style="margin-top:10px">＋ 이 줄거리를 아이디어로 저장</button>`;
  app.appendChild(slotsCard);
  const grid=slotsCard.querySelector("#slotGrid");
  function updatePreview(){
    const pv=slotsCard.querySelector("#loglinePreview");
    const sel=P.explore;
    const has=STORY_GUIDE_SLOTS.some(s=>sel[s.key]);
    if(!has){ pv.className="ai-box empty"; pv.textContent="카테고리를 선택하면 줄거리 초안이 여기에 만들어집니다."; return; }
    pv.className="ai-box";
    pv.textContent=`${sel.worldview||"(세계관 미정)"} 세계에서, ${sel.personality||"(성격 미정)"} 주인공이 `
      +`${sel.goal||"(목적 미정)"}을(를) 위해 나아간다. ${sel.plotType||"(플롯 미정)"} 전개 속에서 `
      +`${sel.change||"(변화 미정)"}의 과정을 거치고, 결국 ${sel.endingType||"(결말 미정)"}(으)로 이야기를 맺는다.`;
  }
  STORY_GUIDE_SLOTS.forEach(s=>{
    const wrap=document.createElement("div"); wrap.className="explore-slot";
    wrap.innerHTML=`<label>${s.label}</label>
      <select><option value="">선택 안 함</option>${optionsToHtml(s.options)}<option value="__custom__">직접 입력…</option></select>
      <input type="text" placeholder="${s.ph}" style="display:none;margin-top:6px">`;
    grid.appendChild(wrap);
    const sel=wrap.querySelector("select"), custom=wrap.querySelector("input");
    const cur=P.explore[s.key]||"";
    const opts=s.options.map(o=>o.v);
    if(cur && opts.includes(cur)) sel.value=cur;
    else if(cur){ sel.value="__custom__"; custom.style.display="block"; custom.value=cur; }
    sel.onchange=()=>{
      if(sel.value==="__custom__"){ custom.style.display="block"; custom.focus(); }
      else{ custom.style.display="none"; custom.value=""; P.explore[s.key]=sel.value; save(); updatePreview(); renderGuide(); }
    };
    custom.oninput=()=>{ P.explore[s.key]=custom.value.trim(); save(); updatePreview(); renderGuide(); };
  });
  updatePreview();
  slotsCard.querySelector("#saveAsIdea").onclick=()=>{
    const text=slotsCard.querySelector("#loglinePreview").textContent;
    ideaStore().ideaBlocks.push({id:uid(), text, tags:["탐색"]});
    save(); alert("아이디어 수집에 저장했습니다.");
  };

  const guideCard=document.createElement("div"); guideCard.className="card";
  guideCard.innerHTML=`<h3>작법 안내</h3><div id="guideResults" class="explore-results"></div>`;
  app.appendChild(guideCard);
  function renderGuide(){
    const box=guideCard.querySelector("#guideResults");
    const active=STORY_GUIDE_SLOTS.filter(s=>(P.explore[s.key]||"").trim());
    if(!active.length){ box.innerHTML=`<p class="hint">위에서 카테고리를 하나 이상 선택하면 각 선택에 맞는 작법 안내가 여기에 나타납니다.</p>`; return; }
    box.innerHTML="";
    active.forEach(s=>{
      const val=P.explore[s.key].trim();
      const opt=guideOptionFor(s.key,val);
      const d=document.createElement("div"); d.className="match-card";
      d.innerHTML=`<div class="match-head"><b>${esc(s.label)}</b><span class="match-score">${esc(val)}</span></div>
        <p class="hint" style="margin-top:8px">${esc(opt?opt.tip:"직접 입력한 항목입니다. 이 요소가 이야기 전체에서 어떤 역할을 하는지 스스로 점검하며 써보세요.")}</p>`;
      box.appendChild(d);
    });
  }
  renderGuide();
}

/* ① 캐릭터 */
let charDetailFor=null;     // 상세 수정 페이지(신규 생성 포함)가 열린 캐릭터 id
let charViewMode="gallery"; // "gallery" | "graph"
/* 존재하지 않는 캐릭터를 가리키는 관계 정리 */
function cleanCharRelationships(){
  const ids=new Set((P.characters||[]).map(c=>c.id));
  (P.characters||[]).forEach(c=>{ c.relationships=(c.relationships||[]).filter(r=>r&&ids.has(r.targetId)); });
}
function rChar(){
  if(feedbackPage && feedbackPage.type==="character"){ rFeedbackPage(); return; }
  if(!Array.isArray(P.characters)||!P.characters.length) P.characters=[blankChar()];
  cleanCharRelationships();
  if(charDetailFor){
    const dch=P.characters.find(x=>x.id===charDetailFor);
    if(dch){
      /* 배경 설정 페이지와 동일하게 오른쪽에 기획서 미리보기를 붙인다.
         캐릭터 이미지가 등록돼 있으면 [기획서 미리보기]/[캐릭터 이미지] 탭으로 골라 볼 수 있다 */
      const extraViews = charSheetKey(dch)
        ? [{key:"charSheet", label:"캐릭터 이미지", render:el=>renderCharSheetViewInto(el, dch)}] : [];
      mountWithPlanViewer(charDetailPage(dch), extraViews);
      return;
    }
    charDetailFor=null;
  }
  const c=document.createElement("div");
  c.innerHTML=`<div class="card"><div class="card-h2-row"><h2>${ICONS.user} 캐릭터 설정</h2>${submitBtnHtml()}</div>
    <p class="hint">MBTI와 에니어그램으로 성격의 뼈대를 잡고, 목표·결함·변화, 다른 인물과의 관계를 채워보세요.</p>
    <div class="char-toolbar">
      <div class="char-view-toggle">
        <button type="button" class="char-view-btn${charViewMode==="gallery"?" active":""}" data-view="gallery">${ICONS.group} 갤러리</button>
        <button type="button" class="char-view-btn${charViewMode==="graph"?" active":""}" data-view="graph">${ICONS.network} 관계도</button>
      </div>
      <button class="btn icon-btn" id="addCharBtn">${ICONS.plus} 캐릭터 추가</button>
    </div>
    <div id="charBody"></div></div>`;
  mountWithPlanViewer(c);
  wireSubmitBtn(c,"character");
  c.querySelectorAll(".char-view-btn").forEach(b=>b.onclick=()=>{ charViewMode=b.dataset.view; render(); });
  c.querySelector("#addCharBtn").onclick=()=>{
    const nc=blankChar(); P.characters.push(nc); save(); charDetailFor=nc.id; render();
  };
  const body=c.querySelector("#charBody");
  if(charViewMode==="graph"){
    body.appendChild(charRelationshipGraph());
  }else{
    const grid=document.createElement("div"); grid.className="char-gallery";
    if(!P.characters.length){
      grid.innerHTML='<p class="hint">아직 등록된 캐릭터가 없습니다. "＋ 캐릭터 추가"로 시작해 보세요.</p>';
    }else{
      P.characters.forEach(ch=>grid.appendChild(charGalleryCard(ch)));
    }
    body.appendChild(grid);
  }
}
/* 캐릭터 사진 업로드 — 500KB 이하만 허용, 300x300으로 잘라 압축(JPEG)한 뒤 데이터URL로 저장 */
function handleCharImageFile(file, ch, onDone){
  if(!file) return;
  if(!file.type||!file.type.startsWith("image/")){ alert("이미지 파일만 업로드할 수 있습니다."); return; }
  if(file.size>500*1024){ alert("이미지 용량은 500KB 이하만 업로드할 수 있습니다."); return; }
  const reader=new FileReader();
  reader.onload=()=>{
    const img=new Image();
    img.onload=()=>{
      const SIZE=300;
      const canvas=document.createElement("canvas"); canvas.width=SIZE; canvas.height=SIZE;
      const ctx=canvas.getContext("2d");
      const scale=Math.max(SIZE/img.width, SIZE/img.height);
      const w=img.width*scale, h=img.height*scale;
      ctx.drawImage(img, (SIZE-w)/2, (SIZE-h)/2, w, h);
      ch.image=canvas.toDataURL("image/jpeg", 0.85);
      save(); onDone&&onDone();
    };
    img.onerror=()=>alert("이미지를 불러오지 못했습니다.");
    img.src=reader.result;
  };
  reader.onerror=()=>alert("파일을 읽지 못했습니다.");
  reader.readAsDataURL(file);
}
/* 캐릭터 아바타 HTML(이미지 있으면 이미지, 없으면 이니셜) */
function charAvatarHtml(ch){
  const initial=esc((ch.name||"?").trim().charAt(0)||"?");
  return ch.image ? `<img src="${ch.image}" alt="">` : initial;
}
/* 갤러리 카드 (미리보기, 클릭 시 편집 팝업) */
function charGalleryCard(ch){
  const d=document.createElement("div"); d.className="char-card-mini";
  d.onclick=()=>{ charDetailFor=ch.id; render(); };
  const relCount=(ch.relationships||[]).length;
  d.innerHTML=`<div class="char-avatar"${ch.image?"":` style="background:${TAG_PALETTE[hashStr(ch.id)%TAG_PALETTE.length]}"`}>${charAvatarHtml(ch)}</div>
    <div class="char-card-name">${esc(ch.name)||"이름 없음"}</div>
    <div class="char-card-role">${esc(ch.role)||"-"}</div>
    <div class="char-card-badges">${ch.mbti?`<span class="char-badge">${esc(ch.mbti)}</span>`:""}${ch.enneagram?`<span class="char-badge">${esc(ch.enneagram)}유형</span>`:""}${(ch.arcBefore&&ch.arcAfter)?`<span class="char-badge arc-badge">변화 설정됨</span>`:""}</div>
    ${relCount?`<div class="char-card-rel">관계 ${relCount}개</div>`:""}
    <button type="button" class="char-card-del" title="삭제">${ICONS.trash}</button>`;
  d.querySelector(".char-card-del").onclick=e=>{
    e.stopPropagation();
    if(P.characters.length<=1){ alert("최소 1명의 캐릭터는 있어야 합니다."); return; }
    if(!confirm(`'${ch.name||"이 캐릭터"}'를 삭제할까요?`)) return;
    const sheetKeys=charSheetAllKeys(ch);   // 캐릭터를 지우면 등록된 캐릭터 이미지(층 포함)도 서버에서 지운다
    P.characters=P.characters.filter(c=>c.id!==ch.id);
    sheetKeys.forEach(deleteStoryboardImage);
    P.characters.forEach(c=>{ c.relationships=(c.relationships||[]).filter(r=>r.targetId!==ch.id); });
    save(); render();
  };
  return d;
}
/* MBTI/에니어그램 select 아래에 해당 유형의 상세 설명을 보여준다(선택 즉시 갱신) */
function wireTypeDesc(body){
  const mbtiSel=body.querySelector('[data-k="mbti"]');
  const enneaSel=body.querySelector('[data-k="enneagram"]');
  const mbtiBox=body.querySelector("#mbtiDescBox");
  const enneaBox=body.querySelector("#enneaDescBox");
  if(mbtiSel&&mbtiBox){
    const refresh=()=>{ mbtiBox.textContent=mbtiSel.value?(MBTI_DESC[mbtiSel.value]||""):""; };
    mbtiSel.addEventListener("change", refresh);
    refresh();
  }
  if(enneaSel&&enneaBox){
    const refresh=()=>{ const f=ENNEAGRAM.find(e=>e.n===enneaSel.value); enneaBox.textContent=f?(f.long||f.d):""; };
    enneaSel.addEventListener("change", refresh);
    refresh();
  }
  /* 에니어그램 "화살표" — 평소(원래 유형) → 스트레스(역방향) → 성장(정방향) 3단계 변화 안내.
     캐릭터가 이야기를 거치며 어떻게 무너지고 어떻게 나아지는지를 유형별로 보여준다 (2026-09-14). */
  const enneaArc=body.querySelector("#enneaArcBox");
  if(enneaSel&&enneaArc){
    const refreshArc=()=>{
      const f=ENNEAGRAM.find(e=>e.n===enneaSel.value);
      if(!f || !f.stress){ enneaArc.innerHTML=""; return; }
      enneaArc.innerHTML=`
        <div class="ennea-arc-title">이 유형의 변화 — 평소 → 스트레스(역방향) → 성장(정방향)</div>
        <div class="ennea-step ennea-normal">
          <div class="ennea-step-head">평소 · 원래 유형 <b>${esc(f.n)}</b></div>
          <p>${esc(f.d)}</p></div>
        <div class="ennea-step-arrow">↓ 전개를 통해 점점 스트레스를 받아갈 때 (역방향)</div>
        <div class="ennea-step ennea-stress">
          <div class="ennea-step-head">스트레스 · <b>${esc(f.stress)}</b>의 부정적인 면이 나온다</div>
          <p>${esc(f.stressDesc||"")}</p></div>
        <div class="ennea-step-arrow">↓ 사건의 해결로 더 나은 존재가 될 때 (정방향)</div>
        <div class="ennea-step ennea-growth">
          <div class="ennea-step-head">성장 · <b>${esc(f.growth)}</b>의 긍정적인 면을 얻는다</div>
          <p>${esc(f.growthDesc||"")}</p></div>`;
    };
    enneaSel.addEventListener("change", refreshArc);
    refreshArc();
  }
  /* 역할(보글러 원형) 설명 */
  const roleSel=body.querySelector('[data-k="role"]');
  const roleBox=body.querySelector("#roleDescBox");
  if(roleSel&&roleBox){
    const refresh=()=>{ const f=VOGLER_ROLES.find(r=>r.n===roleSel.value); roleBox.textContent=f?f.d:""; };
    roleSel.addEventListener("change", refresh);
    refresh();
  }
}
/* 캐릭터 상세 수정 페이지 — 신규 생성/기존 수정 공용. 기본 정보 + 관계 + 서사 확장 항목(외모/말투/과거사/취향/대사) */
function charDetailPage(ch){
  const wrap=document.createElement("div"); wrap.className="card char-detail-page";
  const top=document.createElement("div"); top.className="char-detail-top";
  const backBtn=document.createElement("button"); backBtn.type="button"; backBtn.className="btn ghost sm"; backBtn.textContent="← 캐릭터 목록으로";
  backBtn.onclick=()=>{ charDetailFor=null; render(); window.scrollTo(0,0); };
  const ttl=document.createElement("h2"); ttl.innerHTML=ICONS.edit+" "+esc(ch.name||"새 캐릭터");
  top.append(backBtn, ttl);
  wrap.appendChild(top);

  const body=document.createElement("div"); body.className="char-modal-body";
  const enOpts=ENNEAGRAM.map(e=>`<option value="${e.n}">${e.n} — ${e.d}</option>`).join("");
  const mbtiOpts=MBTI_TYPES.map(m=>`<option value="${m}">${m} — ${MBTI_SHORT[m]}</option>`).join("");
  const roleOpts=VOGLER_ROLES.map(r=>`<option value="${r.n}">${r.n} — ${r.d}</option>`).join("");
  const arcTypeList=(STORY_GUIDE_SLOTS.find(s=>s.key==="change")||{options:[]}).options.map(o=>o.v);
  const arcTypeOpts=arcTypeList.map(v=>`<option value="${v}">${v}</option>`).join("");
  body.innerHTML=`
    <div class="char-media-row">
      <section class="char-media-col">
        <h4 class="char-media-title">프로필 사진</h4>
        <div class="char-img-row">
          <div class="char-avatar char-avatar-lg" id="charImgPreview"${ch.image?"":` style="background:${TAG_PALETTE[hashStr(ch.id)%TAG_PALETTE.length]}"`}>${charAvatarHtml(ch)}</div>
          <div class="char-img-actions">
            <div class="char-media-btns">
              <label class="btn ghost sm">사진 선택<input type="file" id="charImgInput" accept="image/*" style="display:none"></label>
              <button type="button" class="btn ghost sm" id="charImgRemove"${ch.image?"":" disabled"}>제거</button>
            </div>
            <p class="hint">500KB 이하, 300×300px로 자동 압축됩니다.</p>
          </div>
        </div>
      </section>
      <section class="char-media-col">
        <h4 class="char-media-title">캐릭터 이미지(시트)</h4>
        <div class="char-sheet-row" id="charSheetRow"></div>
      </section>
    </div>
    <h3 class="char-detail-sub">${ICONS.user} 인물 정보</h3>
    <label>이름</label><input type="text" data-k="name">
    <label>역할 (보글러의 8가지 캐릭터 원형)</label><select data-k="role"><option value="">선택</option>${roleOpts}</select>
    <div class="type-desc-box" id="roleDescBox"></div>
    <label>역할의 변화</label>
    <p class="hint" style="margin:0 0 6px">조력자였다가 적대자가 되는 것처럼 역할이 바뀐다면, 바뀌는 순서대로 역할을 추가하세요.</p>
    <div class="char-rolearc-list" id="charRoleArcList"></div>
    <button type="button" class="btn ghost sm" id="charRoleArcAdd">${ICONS.plus} 역할 변화 추가</button>
    <div class="char-rolearc-flow" id="charRoleArcFlow"></div>
    <label>나이</label><input type="text" data-k="age" placeholder="예: 17세, 20대 초반">
    <label>성별</label><input type="text" data-k="gender" placeholder="예: 여성, 남성, 논바이너리 등">
    <label>직업/신분</label><textarea data-k="job" class="ta-line" rows="1" placeholder="예: 고등학생, 헌터 길드 마스터"></textarea>
    <label>소속/세력</label><textarea data-k="affiliation" class="ta-line" rows="1" placeholder="예: OO가문, OO길드, 무소속"></textarea>

    <h3 class="char-detail-sub">${ICONS.bolt} 인물 성격</h3>
    <label>MBTI</label><select data-k="mbti"><option value="">선택</option>${mbtiOpts}</select>
    <div class="type-desc-box" id="mbtiDescBox"></div>
    <label>에니어그램</label><select data-k="enneagram"><option value="">선택</option>${enOpts}</select>
    <div class="type-desc-box" id="enneaDescBox"></div>
    <div class="ennea-arc" id="enneaArcBox"></div>
    <label>목표 (원하는 것)</label><textarea data-k="goal" class="ta-line" rows="1"></textarea>
    <label>결함 (약점·트라우마)</label><textarea data-k="flaw" class="ta-line" rows="1"></textarea>
    <label>강점 (장점)</label><textarea data-k="strength" class="ta-line" rows="1"></textarea>
    <label>비밀</label><textarea data-k="secret" class="ta-line" rows="1" placeholder="아직 밝혀지지 않은 것"></textarea>

    <h3 class="char-detail-sub">${ICONS.building} 가족사</h3>
    <label>부모의 정보 및 관계</label><textarea data-k="parentsInfo" placeholder="부모님의 성격, 직업, 캐릭터와의 관계 등"></textarea>
    <label>가족 관계</label><textarea data-k="familyRelations" placeholder="형제자매 등 가족 구성, 갈등이나 유대감 등"></textarea>
    <label>성장배경 / 과거사</label><textarea data-k="backstory" placeholder="자라온 환경, 이야기 이전에 겪은 사건 등"></textarea>

    <h3 class="char-detail-sub">${ICONS.network} 인물의 변화</h3>
    <label>인물호 유형</label><select data-k="arcType"><option value="">선택 안 함</option>${arcTypeOpts}</select>
    <label>① 사건 발생 전</label><textarea data-k="arcBefore" placeholder="이야기 시작 시점의 성격·태도·상태"></textarea>
    <label>② 사건 중</label><textarea data-k="arcDuring" placeholder="사건에 휘말리며 흔들리는 모습 — 스트레스를 받을 때 드러나는 다른 얼굴"></textarea>
    <label>③ 사건 이후</label><textarea data-k="arcAfter" placeholder="사건을 겪고 난 뒤 달라진 성격·태도·상태"></textarea>
    <div class="char-arc-preview" id="charArcPreview"></div>

    <h3 class="char-detail-sub">${ICONS.book} 외모</h3>
    <label>키 / 체형</label><textarea data-k="apHeight" class="ta-line" rows="1" placeholder="예: 175cm, 마른 편 / 어깨가 넓은 근육질"></textarea>
    <label>얼굴형 / 인상</label><textarea data-k="apFace" class="ta-line" rows="1" placeholder="예: 갸름한 턱선, 웃으면 어려 보이는 인상"></textarea>
    <label>눈 (색·눈매)</label><textarea data-k="apEyes" class="ta-line" rows="1" placeholder="예: 짙은 갈색, 끝이 처진 순한 눈매"></textarea>
    <label>머리 (색·길이·스타일)</label><textarea data-k="apHair" class="ta-line" rows="1" placeholder="예: 검은색 단발, 늘 대충 묶은 머리"></textarea>
    <label>피부톤</label><textarea data-k="apSkin" class="ta-line" rows="1" placeholder="예: 창백한 편, 햇볕에 그을린 구릿빛"></textarea>
    <label>평소 복장 / 스타일</label><textarea data-k="apOutfit" class="ta-line" rows="1" placeholder="예: 낡은 후드티에 청바지, 교복은 늘 단정하게"></textarea>
    <label>신체 특징 (흉터·점·문신·장신구 등)</label><textarea data-k="apMark" class="ta-line" rows="1" placeholder="예: 왼쪽 눈 아래 흉터, 오른손 약지의 반지"></textarea>
    <label>전체 인상 / 기타</label><textarea data-k="appearance" placeholder="위 항목으로 담기 어려운 분위기, 첫인상, 그림에서 꼭 지켜야 할 점 등"></textarea>

    <h3 class="char-detail-sub">${ICONS.book} 특징</h3>
    <label>말투 / 버릇</label><textarea data-k="speechHabit" placeholder="자주 쓰는 말, 어투, 습관적 행동 등"></textarea>
    <label>매력 포인트 / 시그니처 소품</label><textarea data-k="charmPoint" class="ta-line" rows="1" placeholder="예: 항상 들고 다니는 낡은 만년필"></textarea>
    <label>좋아하는 것</label><textarea data-k="likes" class="ta-line" rows="1"></textarea>
    <label>싫어하는 것</label><textarea data-k="dislikes" class="ta-line" rows="1"></textarea>
    <label>대사 샘플</label><textarea data-k="dialogueSample" placeholder="이 캐릭터라면 할 법한 대사 예시"></textarea>

    <h3 class="char-detail-sub">기타 메모</h3>
    <textarea data-k="desc" placeholder="위 항목에 넣기 애매한 특이사항"></textarea>

    <h3 class="char-detail-sub">사용자 추가 항목</h3>
    <p class="hint" style="margin:0 0 10px">위 항목만으로 부족하다면 이 캐릭터만의 항목을 직접 추가해보세요.</p>
    <div class="wv-glossary-list" id="chCustomList"></div>
    <button type="button" class="btn ghost sm" id="chCustomAdd">${ICONS.plus} 항목 추가</button>

    <label>다른 캐릭터와의 관계</label>
    <div class="char-rel-list" id="charRelList"></div>
    <div class="char-rel-add" id="charRelAdd"></div>`;
  body.querySelectorAll("[data-k]").forEach(el=>bind(el,ch,el.dataset.k));
  const descEl=body.querySelector('[data-k="desc"]');
  if(descEl) renderAppliedMemoBlockAfter(descEl,"character",ch.id);
  wireTypeDesc(body);
  const nameInput=body.querySelector('[data-k="name"]');
  nameInput.addEventListener("input", ()=>{ ttl.innerHTML=ICONS.edit+" "+esc(nameInput.value||"새 캐릭터"); });

  const imgPreview=body.querySelector("#charImgPreview");
  const imgInput=body.querySelector("#charImgInput");
  const imgRemoveBtn=body.querySelector("#charImgRemove");
  function refreshImgPreview(){
    imgPreview.innerHTML=charAvatarHtml(ch);
    imgPreview.style.background=ch.image?"":TAG_PALETTE[hashStr(ch.id)%TAG_PALETTE.length];
    imgRemoveBtn.disabled=!ch.image;
  }
  imgInput.onchange=e=>{ handleCharImageFile(e.target.files[0], ch, refreshImgPreview); e.target.value=""; };
  imgRemoveBtn.onclick=()=>{ ch.image=""; save(); refreshImgPreview(); };

  /* 캐릭터 이미지(시트) — 프로필 사진과 별개로 세로 1000×가로 500px 이미지 한 장.
     직접 그리거나 파일로 올릴 수 있고, 등록되면 오른쪽 패널에서 크게 볼 수 있다 (2026-09-14) */
  const sheetRow=body.querySelector("#charSheetRow");
  function refreshSheetRow(){
    const has=!!charSheetKey(ch);
    sheetRow.innerHTML=`
      <div class="char-sheet-thumb${has?"":" empty"}">${has?`<img src="${charSheetUrl(ch)}" alt="">`:"이미지 없음"}</div>
      <div class="char-img-actions">
        <div class="char-media-btns">
          <button type="button" class="btn ghost sm icon-btn" id="chSheetDraw">${ICONS.pencil} ${has?"이어서 그리기":"직접 그리기"}</button>
          <label class="btn ghost sm">${has?"이미지 교체":"이미지 추가"}<input type="file" id="chSheetFile" accept="image/*" style="display:none"></label>
          <button type="button" class="btn ghost sm" id="chSheetDel"${has?"":" disabled"}>삭제</button>
        </div>
        <p class="hint">세로 1000 × 가로 500px, 500KB 이하로 자동 압축됩니다. 등록하면 오른쪽 [캐릭터 이미지] 탭에서 볼 수 있습니다.</p>
      </div>`;
    const thumb=sheetRow.querySelector(".char-sheet-thumb");
    if(has) thumb.onclick=()=>openStoryboardImageViewer((ch.name||"캐릭터")+" 이미지", charSheetKey(ch));
    sheetRow.querySelector("#chSheetDraw").onclick=()=>openCharSheetDrawPage(ch, ()=>render());
    sheetRow.querySelector("#chSheetFile").onchange=e=>{ handleCharSheetFile(e.target.files[0], ch, ()=>render()); e.target.value=""; };
    sheetRow.querySelector("#chSheetDel").onclick=()=>removeCharSheet(ch, ()=>render());
  }
  refreshSheetRow();

  /* 역할의 변화 — 처음 역할(위의 [역할])에서 바뀌어 가는 역할을 순서대로 추가한다 (2026-09-14).
     예: 협력자 → 그림자. 각 줄에 "언제/왜 바뀌는지"를 함께 적을 수 있다. */
  const roleArcList=body.querySelector("#charRoleArcList");
  const roleArcFlow=body.querySelector("#charRoleArcFlow");
  function refreshRoleArcFlow(){
    const chain=[ch.role||"(역할 없음)"].concat((ch.roleArcs||[]).map(r=>r.role||"(역할 없음)"));
    roleArcFlow.innerHTML=(ch.roleArcs||[]).length
      ? chain.map(r=>`<span class="rolearc-chip">${esc(r)}</span>`).join('<span class="rolearc-sep">→</span>')
      : "";
  }
  function renderRoleArcList(){
    roleArcList.innerHTML="";
    (ch.roleArcs||[]).forEach((ra,i)=>{
      const row=document.createElement("div"); row.className="char-rolearc-item";
      const step=document.createElement("span"); step.className="char-rolearc-step"; step.textContent="변화 "+(i+1);
      const sel=document.createElement("select");
      sel.innerHTML=`<option value="">역할 선택</option>`+VOGLER_ROLES.map(r=>`<option value="${r.n}">${r.n} — ${r.d}</option>`).join("");
      sel.value=ra.role||"";
      sel.onchange=()=>{ ra.role=sel.value; save(); refreshRoleArcFlow(); };
      const note=document.createElement("input"); note.type="text"; note.className="char-rolearc-note";
      note.placeholder="언제·왜 바뀌는가 (예: 비밀이 밝혀진 뒤)"; note.value=ra.note||"";
      note.oninput=()=>{ ra.note=note.value; save(); };
      const x=document.createElement("button"); x.type="button"; x.className="chip-x"; x.innerHTML=ICONS.close; x.title="삭제";
      x.onclick=()=>{ ch.roleArcs.splice(i,1); save(); renderRoleArcList(); };
      row.append(step, sel, note, x);
      roleArcList.appendChild(row);
    });
    refreshRoleArcFlow();
  }
  body.querySelector("#charRoleArcAdd").onclick=()=>{
    if(!Array.isArray(ch.roleArcs)) ch.roleArcs=[];
    ch.roleArcs.push({id:uid(), role:"", note:""});
    save(); renderRoleArcList();
  };
  renderRoleArcList();
  body.querySelector('[data-k="role"]').addEventListener("change", refreshRoleArcFlow);

  /* 인물의 변화(사건 전 → 중 → 후)를 위에서 아래로 보여주는 미리보기 -- 입력할 때마다 즉시 갱신 */
  const arcPreview=body.querySelector("#charArcPreview");
  const arcBox=t=>t?esc(t).replace(/\n/g,"<br>"):'<span class="arc-empty">아직 입력 안 됨</span>';
  function refreshArcPreview(){
    arcPreview.innerHTML=`<div class="arc-box arc-before"><div class="arc-box-label">① 사건 발생 전</div>${arcBox(ch.arcBefore)}</div>
      <div class="arc-arrow">↓</div>
      <div class="arc-box arc-during"><div class="arc-box-label">② 사건 중</div>${arcBox(ch.arcDuring)}</div>
      <div class="arc-arrow">↓</div>
      <div class="arc-box arc-after"><div class="arc-box-label">③ 사건 이후</div>${arcBox(ch.arcAfter)}</div>`;
  }
  ["arcBefore","arcDuring","arcAfter"].forEach(k=>{
    const el=body.querySelector('[data-k="'+k+'"]');
    if(el) el.addEventListener("input", refreshArcPreview);
  });
  refreshArcPreview();

  function renderRelList(){
    const listEl=body.querySelector("#charRelList");
    listEl.innerHTML="";
    if(!(ch.relationships||[]).length){ listEl.innerHTML='<p class="hint" style="margin:4px 0">아직 등록된 관계가 없습니다.</p>'; return; }
    ch.relationships.forEach((rel,i)=>{
      const target=P.characters.find(c=>c.id===rel.targetId);
      const row=document.createElement("div"); row.className="char-rel-item";
      const tgt=document.createElement("span"); tgt.className="char-rel-target";
      tgt.textContent=(rel.mutual?"↔ ":"→ ")+(target?target.name||"(이름 없음)":"(삭제된 캐릭터)");
      const lbl=document.createElement("span"); lbl.className="char-rel-label"; lbl.textContent=rel.label||"-";
      const x=document.createElement("button"); x.type="button"; x.className="chip-x"; x.innerHTML=ICONS.close; x.title="삭제";
      x.onclick=()=>{ ch.relationships.splice(i,1); save(); renderRelList(); };
      row.append(tgt, lbl, x);
      listEl.appendChild(row);
    });
  }
  renderRelList();

  const addWrap=body.querySelector("#charRelAdd");
  const others=P.characters.filter(c=>c.id!==ch.id);
  if(others.length){
    const sel=document.createElement("select");
    sel.innerHTML=others.map(c=>`<option value="${c.id}">${esc(c.name)||"(이름 없음)"}</option>`).join("");
    const txt=document.createElement("input"); txt.type="text"; txt.placeholder="관계 (예: 사랑, 증오, 무관심)";
    const mutualWrap=document.createElement("label"); mutualWrap.className="char-rel-mutual";
    const mutualChk=document.createElement("input"); mutualChk.type="checkbox";
    mutualWrap.append(mutualChk, document.createTextNode(" 양방향(서로 같은 관계)"));
    const addBtn=document.createElement("button"); addBtn.type="button"; addBtn.className="btn ghost sm"; addBtn.innerHTML=ICONS.plus+" 관계 추가";
    addBtn.onclick=()=>{
      ch.relationships=ch.relationships||[];
      ch.relationships.push({id:uid(), targetId:sel.value, label:txt.value.trim(), mutual:mutualChk.checked});
      txt.value=""; mutualChk.checked=false; save(); renderRelList();
    };
    addWrap.append(sel, txt, mutualWrap, addBtn);
  }else{
    addWrap.innerHTML='<p class="hint" style="margin:4px 0">관계를 맺으려면 캐릭터가 2명 이상 있어야 합니다.</p>';
  }
  wireCustomFields(body, "#chCustomList", "#chCustomAdd", ch);

  wrap.appendChild(body);
  return wrap;
}
/* 캐릭터 관계도 — SVG 원형 배치, 노드 클릭 시 편집 팝업 */
function charRelationshipGraph(){
  const wrap=document.createElement("div"); wrap.className="char-graph-card";
  const chars=(P.characters||[]).filter(c=>c.name && c.name.trim());
  if(!chars.length){
    wrap.innerHTML='<p class="hint">이름이 입력된 캐릭터가 있어야 관계도를 볼 수 있습니다.</p>';
    return wrap;
  }
  const totalRels=chars.reduce((n,ch)=>n+((ch.relationships||[]).length),0);
  /* 2026-08-20: 캐릭터가 적어도(3명 등) 관계가 많으면 라벨이 중앙에 몰려 겹쳐 보이던 문제 —
     관계 개수도 함께 반영해 캔버스를 넉넉하게 키운다 */
  const size=Math.max(420, chars.length*90, totalRels*80);
  const cx=size/2, cy=size/2, r=size/2-80;
  const pos={};
  chars.forEach((ch,i)=>{
    const angle=(i/chars.length)*Math.PI*2 - Math.PI/2;
    pos[ch.id]={x:cx+r*Math.cos(angle), y:cy+r*Math.sin(angle)};
  });
  const svgNS="http://www.w3.org/2000/svg";
  const svg=document.createElementNS(svgNS,"svg");
  svg.setAttribute("viewBox",`0 0 ${size} ${size}`); svg.setAttribute("width",size); svg.setAttribute("height",size);
  svg.setAttribute("class","char-graph-svg");
  /* 화살촉 마커 정의 */
  const defs=document.createElementNS(svgNS,"defs");
  const marker=document.createElementNS(svgNS,"marker");
  marker.setAttribute("id","charArrowHead"); marker.setAttribute("viewBox","0 0 10 10");
  marker.setAttribute("refX","8"); marker.setAttribute("refY","5");
  marker.setAttribute("markerWidth","7"); marker.setAttribute("markerHeight","7"); marker.setAttribute("orient","auto-start-reverse");
  const arrowPath=document.createElementNS(svgNS,"path");
  arrowPath.setAttribute("d","M0,0 L10,5 L0,10 Z"); arrowPath.setAttribute("class","char-graph-arrowhead");
  marker.appendChild(arrowPath); defs.appendChild(marker); svg.appendChild(defs);
  const NODE_R=26, SPACING=28;
  /* 관계(간선) 목록 수집 — 같은 두 캐릭터 사이에 관계가 여러 개면 평행하게 벌려서 겹치지 않도록 */
  const edges=[];
  chars.forEach(ch=>{
    (ch.relationships||[]).forEach(rel=>{
      if(pos[rel.targetId] && pos[ch.id]) edges.push({from:ch.id, to:rel.targetId, rel});
    });
  });
  const pairGroups={};
  edges.forEach(e=>{ const key=[e.from,e.to].sort().join("|"); (pairGroups[key]=pairGroups[key]||[]).push(e); });
  Object.values(pairGroups).forEach(group=>group.forEach((e,i)=>{ e._idx=i; e._count=group.length; }));
  /* 두 캐릭터 사이의 관계가 여럿이면(방향이 반대여도) 항상 같은 기준(정렬된 id쌍)으로 평행 오프셋을 계산해
     실제로 벌어지도록 한다 — 각 간선 자신의 from/to 방향으로 계산하면 부호가 서로 상쇄되어 겹쳐 보였음 */
  edges.forEach(e=>{
    const [idA,idB]=[e.from,e.to].slice().sort();
    const A=pos[idA], B=pos[idB];
    const dx=B.x-A.x, dy=B.y-A.y, dist=Math.sqrt(dx*dx+dy*dy)||1;
    const ux=dx/dist, uy=dy/dist, px=-uy, py=ux;
    const offset=(e._idx-(e._count-1)/2)*SPACING;
    const Ax=A.x+px*offset, Ay=A.y+py*offset;
    const Bx=B.x+px*offset, By=B.y+py*offset;
    if(e.from===idA){
      e._x1=Ax+ux*(NODE_R+4); e._y1=Ay+uy*(NODE_R+4);
      e._x2=Bx-ux*(NODE_R+10); e._y2=By-uy*(NODE_R+10);
    }else{
      e._x1=Bx-ux*(NODE_R+4); e._y1=By-uy*(NODE_R+4);
      e._x2=Ax+ux*(NODE_R+10); e._y2=Ay+uy*(NODE_R+10);
    }
    /* 라벨 박스는 평행 이동만으로는 폭이 넓어 서로 겹칠 수 있어, 같은 쌍 안에서 선을 따라 위치(t)도 함께
       벌린다. 2026-08-20: 예전엔 간격이 너무 좁아(±0.09) 두 라벨이 선 가운데 근처에 몰려 겹쳤음 —
       그룹 안에서 0.22~0.78 구간에 고르게 펼쳐 각 노드 쪽으로 더 붙게 한다(count=1이면 그대로 중앙) */
    const t=e._count<=1 ? 0.5 : 0.22+(e._idx/(e._count-1))*0.56;
    e._mx=Ax+(Bx-Ax)*t; e._my=Ay+(By-Ay)*t;
  });
  /* 1단계: 화살표 선을 모두 그린다 */
  edges.forEach(e=>{
    const line=document.createElementNS(svgNS,"line");
    line.setAttribute("x1",e._x1); line.setAttribute("y1",e._y1); line.setAttribute("x2",e._x2); line.setAttribute("y2",e._y2);
    line.setAttribute("class","char-graph-edge");
    line.setAttribute("marker-end","url(#charArrowHead)");
    if(e.rel.mutual) line.setAttribute("marker-start","url(#charArrowHead)");
    svg.appendChild(line);
  });
  /* 2026-08-20: 삼각형처럼 노드가 적은 그래프에서는, 서로 다른 쌍(pair)의 라벨이라도 같은 노드에서
     뻗어나가는 두 선의 시작 지점 근처에서는 여전히 가까이 모여 겹칠 수 있다(쌍 안에서만 t를 벌리는
     것으로는 부족함). 그래서 라벨 박스끼리 실제로 겹치는지 검사해, 겹치면 서로 반대 방향으로 조금씩
     밀어내는 것을 겹침이 없어질 때까지(또는 최대 반복 횟수까지) 반복하는 방식으로 최종 보정한다. */
  const labeled=edges.filter(e=>e.rel.label);
  labeled.forEach(e=>{ e._labelW=Math.max(28, e.rel.label.length*11+14); e._labelH=18; });
  for(let iter=0; iter<60; iter++){
    let moved=false;
    for(let i=0;i<labeled.length;i++){
      for(let j=i+1;j<labeled.length;j++){
        const a=labeled[i], b=labeled[j];
        const pad=4;
        const overlapX=Math.min(a._mx+a._labelW/2+pad,b._mx+b._labelW/2+pad)-Math.max(a._mx-a._labelW/2-pad,b._mx-b._labelW/2-pad);
        const overlapY=Math.min(a._my+a._labelH/2+pad,b._my+b._labelH/2+pad)-Math.max(a._my-a._labelH/2-pad,b._my-b._labelH/2-pad);
        if(overlapX>0 && overlapY>0){
          let dx=b._mx-a._mx, dy=b._my-a._my;
          if(Math.abs(dx)<0.01 && Math.abs(dy)<0.01){ dx=(i%2?1:-1); dy=0.5; }
          const dist=Math.sqrt(dx*dx+dy*dy)||1;
          const push=3;
          a._mx-=dx/dist*push; a._my-=dy/dist*push;
          b._mx+=dx/dist*push; b._my+=dy/dist*push;
          moved=true;
        }
      }
    }
    if(!moved) break;
  }
  /* 3단계: 관계 라벨 박스를 선 위에 전부 그린다(다른 화살표선에 가려지지 않도록 항상 나중에 그림).
     배경 박스와 글자를 같은 루프에서 번갈아 그리면, 뒤에 그려지는 라벨의 흰 배경 박스가 앞서 그려둔
     다른 라벨의 글자를 덮어 가려버리는 문제가 있었음 — 배경 박스를 전부 먼저 그린 뒤 글자를 전부 그
     위에 그려서, 어떤 라벨의 글자도 다른 라벨의 배경에 가려지지 않도록 함 */
  labeled.forEach(e=>{
    const w=e._labelW, h=e._labelH;
    const rect=document.createElementNS(svgNS,"rect");
    rect.setAttribute("x",e._mx-w/2); rect.setAttribute("y",e._my-h/2);
    rect.setAttribute("width",w); rect.setAttribute("height",h); rect.setAttribute("rx",5);
    rect.setAttribute("class","char-graph-edge-label-bg");
    svg.appendChild(rect);
  });
  labeled.forEach(e=>{
    const label=document.createElementNS(svgNS,"text");
    label.setAttribute("x",e._mx); label.setAttribute("y",e._my+4);
    label.setAttribute("class","char-graph-edge-label");
    label.textContent=e.rel.label;
    svg.appendChild(label);
  });
  chars.forEach(ch=>{
    const p=pos[ch.id];
    const g=document.createElementNS(svgNS,"g"); g.setAttribute("class","char-graph-node");
    g.setAttribute("transform",`translate(${p.x},${p.y})`);
    g.addEventListener("click", ()=>{ charDetailFor=ch.id; render(); });
    const circle=document.createElementNS(svgNS,"circle"); circle.setAttribute("r","26");
    circle.setAttribute("fill", TAG_PALETTE[hashStr(ch.id)%TAG_PALETTE.length]);
    g.appendChild(circle);
    const text=document.createElementNS(svgNS,"text"); text.setAttribute("y","5");
    text.textContent=ch.name;
    g.appendChild(text);
    svg.appendChild(g);
  });
  const inner=document.createElement("div"); inner.className="char-graph-wrap"; inner.appendChild(svg);
  wrap.appendChild(inner);
  /* 그래프 위 라벨은 인물이 많아지면 아무리 간격을 벌려도 겹칠 수 있으므로, 아래에 전체 관계를
     글로 정리한 목록을 항상 함께 보여준다(2026-08-20 추가) — 그래프가 복잡해도 여기서는 항상
     또렷하게 읽을 수 있다. 그래프의 원 색상과 같은 색 점으로 어느 화살표인지 짝지어 준다. */
  if(edges.length){
    const legend=document.createElement("div"); legend.className="char-graph-legend";
    const rows=edges.map(e=>{
      const fromCh=chars.find(c=>c.id===e.from), toCh=chars.find(c=>c.id===e.to);
      if(!fromCh||!toCh) return "";
      const dotColor=TAG_PALETTE[hashStr(fromCh.id)%TAG_PALETTE.length];
      const arrow=e.rel.mutual?"↔":"→";
      const labelText=e.rel.label?esc(e.rel.label):'<span class="char-graph-legend-empty">(설명 없음)</span>';
      return `<div class="char-graph-legend-row">
        <span class="char-graph-legend-dot" style="background:${dotColor}"></span>
        <span class="char-graph-legend-names">${esc(fromCh.name)} ${arrow} ${esc(toCh.name)}</span>
        <span class="char-graph-legend-text">${labelText}</span>
      </div>`;
    }).join("");
    legend.innerHTML=`<div class="char-graph-legend-title">관계 목록</div>${rows}`;
    wrap.appendChild(legend);
  }
  return wrap;
}

/* 기획서 뷰어 — "배경 설정"·"사건 설정" 탭 오른쪽에 "기획서 작성" 내용을 참고용(읽기 전용)으로
   블록 형태로 보여준다. 글쓰기 탭의 좌/우 분할 레이아웃과 같은 방식(.setting-split)을 사용한다. */
function renderPlanViewerInto(container){
  const pd=P.planDoc||blankPlanDoc();
  const items=[{label:"일시", val:pd.date}, {label:"작성자", val:pd.author}]
    .concat(PLAN_FIELDS.map(f=>({label:f.label, val:pd[f.k]})));
  const hasAny=items.some(it=>(it.val||"").trim());
  container.innerHTML=`<div class="card plan-viewer-card">
    <h3>${ICONS.file} 기획서 미리보기</h3>
    <p class="hint">"기획서 작성" 탭에 입력한 내용을 참고용으로 보여드립니다. 여기서는 수정할 수 없습니다.</p>
    ${hasAny ? items.map(it=>`<div class="plan-block plan-view-block">
        <label>${esc(it.label)}</label>
        <div class="plan-view-text${(it.val||"").trim()?"":" empty"}">${(it.val||"").trim()?esc(it.val):"아직 작성하지 않았습니다"}</div>
      </div>`).join("")
      : `<p class="hint">아직 "기획서 작성" 탭에 입력한 내용이 없습니다. 왼쪽 메뉴의 "기획서 작성"에서 먼저 채워보세요.</p>`}
  </div>`;
}
/* 캐릭터 이미지(시트) 미리보기 — 오른쪽 패널에서 기획서 대신 골라 볼 수 있다 (2026-09-14) */
function renderCharSheetViewInto(container, ch){
  container.innerHTML=`<div class="card plan-viewer-card">
    <h3>${ICONS.image} 캐릭터 이미지</h3>
    <p class="hint">등록한 캐릭터 이미지입니다. 클릭하면 크게 볼 수 있습니다.</p>
    <img class="char-sheet-view" src="${charSheetUrl(ch)}" alt="${esc(ch.name||"캐릭터")} 이미지">
  </div>`;
  const im=container.querySelector(".char-sheet-view");
  if(im) im.onclick=()=>openStoryboardImageViewer((ch.name||"캐릭터")+" 이미지", charSheetKey(ch));
}
/* 카드 하나를 좌측에, 오른쪽 패널(기획서 미리보기 + 추가 보기)을 우측에 배치한다.
   extraViews: [{key,label,render(container)}] — 2개 이상이면 위에 전환 탭이 붙는다. */
let sideViewMode="plan";
function mountWithPlanViewer(cardEl, extraViews){
  const layout=document.createElement("div"); layout.className="setting-split";
  const left=document.createElement("div"); left.className="setting-main";
  left.appendChild(cardEl);
  const right=document.createElement("div"); right.className="setting-planview";
  const views=[{key:"plan", label:"기획서 미리보기", render:renderPlanViewerInto}].concat(extraViews||[]);
  if(views.length>1){
    if(!views.some(v=>v.key===sideViewMode)) sideViewMode="plan";
    const tabs=document.createElement("div"); tabs.className="side-view-tabs";
    views.forEach(v=>{
      const b=document.createElement("button"); b.type="button";
      b.className="side-view-tab"+(v.key===sideViewMode?" active":"");
      b.textContent=v.label;
      if(v.title) b.title=v.title;
      if(v.cls) b.classList.add(v.cls);
      b.onclick=()=>{ sideViewMode=v.key; render(); };
      tabs.appendChild(b);
    });
    right.appendChild(tabs);
  }else sideViewMode="plan";
  const panel=document.createElement("div");
  right.appendChild(panel);
  (views.find(v=>v.key===sideViewMode)||views[0]).render(panel);
  layout.append(left, right);
  app.appendChild(layout);
}

/* 배경 설정 (세계관 + 배경을 하나로 통합) */
function rBg(){
  if(feedbackPage && feedbackPage.type==="background"){ rFeedbackPage(); return; }
  const c=document.createElement("div");
  const worldTypeOpts=(typeof STORY_GUIDE_SLOTS!=="undefined"?((STORY_GUIDE_SLOTS.find(s=>s.key==="worldview")||{}).options||[]):[]);
  c.innerHTML=`<div class="card"><div class="card-h2-row"><h2>${ICONS.globe} 배경 설정</h2>${submitBtnHtml()}</div>
    <p class="hint">이야기가 펼쳐지는 세계의 규칙과 분위기, 지리·역사·사회 구조를 정리합니다. 굵은 항목만 채워도 충분하며 나머지는 필요한 만큼만 채우세요.</p>

    <div class="section-title">기본 정보</div>
    <label>한 줄 요약</label><textarea id="w_summary" placeholder="이 세계는 어떤 곳인가"></textarea>
    <label>세계관 유형</label><select id="w_type"><option value="">선택 안 함</option>${optionsToHtml(worldTypeOpts)}</select>
    <label>시대</label><input type="text" id="w_era" placeholder="현대/중세/근미래…">
    <label>장소</label><input type="text" id="w_place" placeholder="도시/왕국/우주선…">
    <label>전체 분위기/톤</label><textarea id="b_mood" class="ta-line" rows="1" placeholder="어둡고 진중한 / 밝고 코믹한…"></textarea>

    <div class="section-title">지리 · 역사 (선택)</div>
    <label>주요 지역/장소</label><textarea id="w_regions" placeholder="이야기의 주 무대가 되는 지역들과 각각의 특징"></textarea>
    <label>연표 · 주요 사건</label><textarea id="w_timeline" placeholder="세계의 역사에서 이야기에 영향을 주는 사건들"></textarea>

    <div class="section-title">사회 구조 (선택)</div>
    <label>정치체제</label><textarea id="w_politics" placeholder="왕정 / 공화정 / 부족연합 등 통치 방식"></textarea>
    <label>계급 · 종족 · 세력 구도</label><textarea id="w_factions" placeholder="신분 구조, 종족, 주요 세력들"></textarea>
    <label>경제</label><textarea id="w_economy" placeholder="화폐, 산업, 계층별 생활수준"></textarea>
    <label>사회 전반 설명</label><textarea id="b_social"></textarea>

    <div class="section-title">규칙 체계</div>
    <label>마법 · 기술 · 초자연 규칙</label><textarea id="w_rules" placeholder="이 세계만의 마법·기술·금기의 기본 원리"></textarea>
    <label>절대 금기</label><textarea id="w_taboo" placeholder="어겨서는 안 되는 규칙과 대가"></textarea>

    <div class="section-title">문화 · 일상 (선택)</div>
    <label>풍습 · 종교</label><textarea id="w_culture"></textarea>
    <label>언어 · 호칭 특징</label><textarea id="w_language"></textarea>

    <div class="section-title">갈등 · 세력 구도 (선택)</div>
    <label>대립 세력 / 전쟁·분쟁 요소</label><textarea id="w_conflict"></textarea>
    <label>기타 세부 묘사</label><textarea id="b_detail"></textarea>

    <div class="section-title">설정 관리 (용어사전)</div>
    <p class="hint" style="margin:0 0 10px">연재 중 설정 실수를 막기 위한 항목입니다. 새로운 세계관 용어(장소·조직·아이템·규칙 등)가 등장할 때마다 카드를 추가해 관리하세요.</p>
    <div class="wv-glossary-list" id="wvGlossaryList"></div>
    <button type="button" class="btn ghost sm" id="wvGlossaryAdd">${ICONS.plus} 용어 추가</button>

    <div class="section-title">사용자 추가 항목</div>
    <p class="hint" style="margin:0 0 10px">위 항목만으로 부족하다면 직접 이름을 붙여 항목을 추가해보세요.</p>
    <div class="wv-glossary-list" id="bgCustomList"></div>
    <button type="button" class="btn ghost sm" id="bgCustomAdd">${ICONS.plus} 항목 추가</button>
  </div>`;
  mountWithPlanViewer(c);
  wireSubmitBtn(c,"background");
  bind(c.querySelector("#w_summary"),P.world,"summary");
  bind(c.querySelector("#w_type"),P.world,"type");
  bind(c.querySelector("#w_era"),P.world,"era");
  bind(c.querySelector("#w_place"),P.world,"place");
  bind(c.querySelector("#w_regions"),P.world,"regions");
  bind(c.querySelector("#w_timeline"),P.world,"timeline");
  bind(c.querySelector("#w_politics"),P.world,"politics");
  bind(c.querySelector("#w_factions"),P.world,"factions");
  bind(c.querySelector("#w_economy"),P.world,"economy");
  bind(c.querySelector("#w_rules"),P.world,"rules");
  bind(c.querySelector("#w_taboo"),P.world,"taboo");
  bind(c.querySelector("#w_culture"),P.world,"culture");
  bind(c.querySelector("#w_language"),P.world,"language");
  bind(c.querySelector("#w_conflict"),P.world,"conflict");
  bind(c.querySelector("#b_social"),P.background,"social");
  bind(c.querySelector("#b_mood"),P.background,"mood");
  bind(c.querySelector("#b_detail"),P.background,"detail");
  BG_FIELDS.forEach(f=>{
    const idPrefix=f.src==="world"?"w_":"b_";
    const el=c.querySelector("#"+idPrefix+f.k);
    if(el) renderAppliedMemoBlockAfter(el,"background",f.k);
  });

  /* 설정 관리(용어사전) — 반복 카드 리스트 */
  function renderGlossary(){
    const listEl=c.querySelector("#wvGlossaryList");
    listEl.innerHTML="";
    P.world.glossary=P.world.glossary||[];
    if(!P.world.glossary.length){
      listEl.innerHTML='<p class="hint" style="margin:0 0 10px">아직 등록된 용어가 없습니다.</p>';
      return;
    }
    P.world.glossary.forEach((g,i)=>{
      const box=document.createElement("div"); box.className="plan-block wv-term";
      box.innerHTML=`
        <div class="wv-term-head">
          <input type="text" class="wv-term-name" placeholder="용어명 (예: 마력석, 붉은 여단…)" value="${esc(g.term||"")}">
          <button type="button" class="chip-x" title="삭제">${ICONS.close}</button>
        </div>
        <label>한 줄 정의</label><textarea class="wv-term-def ta-line" rows="1">${esc(g.definition||"")}</textarea>
        <div class="row">
          <div><label>첫 등장 회차</label><input type="text" class="wv-term-ep" placeholder="예: 12화" value="${esc(g.firstEpisode||"")}"></div>
          <div><label>독자 공개 범위</label><select class="wv-term-disc">
            <option value=""${g.disclosure?"":" selected"}>선택 안 함</option>
            <option value="공개"${g.disclosure==="공개"?" selected":""}>공개</option>
            <option value="일부 공개"${g.disclosure==="일부 공개"?" selected":""}>일부 공개</option>
            <option value="비공개"${g.disclosure==="비공개"?" selected":""}>비공개</option>
          </select></div>
          <div><label>떡밥 회수 여부</label><select class="wv-term-res">
            <option value=""${g.resolved?"":" selected"}>선택 안 함</option>
            <option value="회수완료"${g.resolved==="회수완료"?" selected":""}>회수완료</option>
            <option value="미회수"${g.resolved==="미회수"?" selected":""}>미회수</option>
            <option value="해당없음"${g.resolved==="해당없음"?" selected":""}>해당없음</option>
          </select></div>
        </div>
        <label>절대 규칙 (이 설정이 절대 어겨서는 안 되는 선)</label><textarea class="wv-term-rule">${esc(g.absoluteRule||"")}</textarea>`;
      const nameEl=box.querySelector(".wv-term-name");
      const defEl=box.querySelector(".wv-term-def");
      const epEl=box.querySelector(".wv-term-ep");
      const discEl=box.querySelector(".wv-term-disc");
      const resEl=box.querySelector(".wv-term-res");
      const ruleEl=box.querySelector(".wv-term-rule");
      nameEl.oninput=()=>{ g.term=nameEl.value; save(); };
      defEl.oninput=()=>{ g.definition=defEl.value; save(); };
      epEl.oninput=()=>{ g.firstEpisode=epEl.value; save(); };
      discEl.onchange=()=>{ g.disclosure=discEl.value; save(); };
      resEl.onchange=()=>{ g.resolved=resEl.value; save(); };
      ruleEl.oninput=()=>{ g.absoluteRule=ruleEl.value; save(); };
      box.querySelector(".chip-x").onclick=()=>{ P.world.glossary.splice(i,1); save(); renderGlossary(); };
      listEl.appendChild(box);
    });
  }
  renderGlossary();
  c.querySelector("#wvGlossaryAdd").onclick=()=>{
    P.world.glossary=P.world.glossary||[];
    P.world.glossary.push({id:uid(), term:"", definition:"", firstEpisode:"", absoluteRule:"", disclosure:"", resolved:""});
    save(); renderGlossary();
  };
  wireCustomFields(c, "#bgCustomList", "#bgCustomAdd", P.background);
}

/* 사건 */
/* 2026-10-08: 강의노트 「플롯과 갈등」 기준으로 입력 항목 전면 개편.
   항목 정의(EVENT_SECTIONS) 하나로 화면 · 제출 · PDF · 첨삭 목록(EVENT_FIELDS)을 모두 만든다.
   type: "line"(한 줄) | "text"(여러 줄) | "combo"(드롭다운 + 직접 입력, options=[{v,tip}])
   기존 키(name·main·characters·agency·conflictType·goal·conflict·disaster·reaction·decision·
   transform·nextLink·ending)는 그대로 두어 예전 작품·제출물과 호환된다. */
const EVENT_SECTIONS=[
  {title:"사건 개요", hint:"사건은 인물의 욕망과 배경의 제약이 부딪치는 순간입니다. 먼저 무슨 일이, 왜 일어나는지부터 정리하세요.", fields:[
    {k:"name", label:"사건명", type:"line", ph:"예: 왕궁 습격, 첫 만남, 원고 파일 증발",
      guide:"이 사건을 한 줄로 부를 이름을 적으세요."},
    {k:"main", label:"사건 설명", type:"text", ph:"누가 · 어디서 · 무엇을 하다가 · 무엇과 부딪치는가",
      guide:"무슨 일이 일어나는지 적으세요. '주인공이 카페에서 커피를 마셨다'처럼 아무것도 부딪치지 않으면 사건이 아니라 '일어난 일'입니다."},
    {k:"characters", label:"관련 인물", type:"text", ph:"주도하는 인물 / 영향을 받는 인물",
      guide:"사건을 일으키거나 이끄는 인물과, 사건 때문에 영향을 받는 인물을 나눠서 적으세요."},
    {k:"agency", label:"사건의 원인", type:"combo",
      guide:"플롯은 사건과 사건 사이의 '왜'입니다(Forster). 독자가 '그다음엔?'이 아니라 '왜?'를 물을 수 있도록, 이 사건을 일으킨 것이 무엇인지 고르세요.",
      options:[
        {v:"주인공의 욕망·선택 (능동)", tip:"주인공이 원하는 것을 얻으려고 먼저 움직이다가 갈등이 터집니다. 독자는 주인공을 '이야기를 끌고 가는 사람'으로 느끼고, 사건의 책임이 주인공에게 돌아가 다음 선택이 무거워집니다. 예: 공모전 입상을 위해 마감 전날 무리하게 원고를 갈아엎는다."},
        {v:"적대자·타인의 행동 (피동)", tip:"적대자나 다른 인물이 먼저 갈등을 걸어옵니다. 1화·도입부에서 사건을 빠르게 터뜨리기 좋지만, 피동 사건만 이어지면 주인공이 끌려다니는 인상을 줍니다. 피동으로 시작했다면 '선택'과 '변화'에서는 주인공이 반격하거나 스스로 고르게 만드세요."},
        {v:"배경의 규칙·제약", tip:"세계의 규칙(신분제, 회사 위계, 계약직이라는 신분, '욕망이 커지면 괴물이 된다' 같은 설정)이 인물을 압박해 사건이 일어납니다. 배경이 '무대 그림'이 아니라 '압력'으로 작동하는 사건입니다. 예: 〈스위트홈〉에서는 괴물화 규칙 자체가 사건을 만든다."},
        {v:"앞 사건의 결과", tip:"앞 사건에서 인물이 한 선택과 그로 인한 변화가 새 사건의 원인이 됩니다. 인과 사슬이 가장 단단한 형태이고, '갈등 엔진이 다시 돈다'는 말이 바로 이것입니다. 앞 사건의 '변화' 칸과 이 사건의 원인이 실제로 이어지는지 확인하세요."},
        {v:"우연·외부 사고 (주의)", tip:"원인이 없는 사건은 독자에게 '우연'으로 읽힙니다. 이야기를 시작시키는 계기(사고, 우연한 만남)로는 쓸 수 있지만, 갈등을 '해결'하는 데 우연을 쓰면 '개연성이 없다'는 반응이 나옵니다. 우연으로 시작했다면 그 뒤의 전개는 인물의 선택으로 이어지게 하세요."},
      ]},
    {k:"drive", label:"플롯의 주된 동력", type:"combo",
      guide:"이 사건을 앞으로 밀고 가는 힘이 무엇인지 고르세요. 실제로 둘은 분리되지 않으므로(헨리 제임스 — 인물이 사건을 정하고, 사건이 인물을 드러낸다), 주된 쪽을 고른 뒤 다른 쪽도 함께 움직이는지 점검하세요.",
      options:[
        {v:"사건 중심 (목표 달성·문제 해결)", tip:"'이 문제를 해결할 수 있을까?'가 독자의 질문이 됩니다. 액션·스릴러·스포츠·추리물에 많습니다. 다만 독자가 오래 기억하는 것은 동료·라이벌과의 관계이므로, 사건 안에서 관계도 한 칸이라도 움직이게 하세요."},
        {v:"관계 중심 (인물 사이 관계의 변화)", tip:"'두 사람은 어떻게 될까?'가 독자의 질문이 됩니다. 로맨스·가족물·우정물에 많습니다. 관계를 실제로 움직이는 것은 오해 · 이별 통보 · 사고 같은 '사건'이므로, 관계를 바꾸는 구체적인 사건을 반드시 설계하세요."},
        {v:"사건과 관계가 함께", tip:"외적 목표와 관계 변화가 서로의 원인이 되어 함께 굴러갑니다. 예: 〈미생〉 — 업무 하나를 해내는 과정이 동기·상사와의 관계를 바꾸고, 바뀐 관계가 다음 업무의 방식을 바꾼다. 가장 단단한 형태입니다."},
      ]},
  ]},
  {title:"갈등 엔진 (욕망 → 장애 → 대가 → 선택 → 변화)", hint:"다섯 칸이 하나의 흐름으로 이어져야 갈등이 돌아갑니다. 막히면 '대가'부터 정하세요 — 무엇을 잃을까 → 그렇다면 무엇을 원할까.", fields:[
    {k:"goal", label:"욕망 (목표)", type:"text", ph:"예: 이번 공모전에서 입상한다 / 정규직으로 전환된다",
      guide:"인물이 이 사건에서 간절히 원하는 것. 구체적이어야 합니다 — '행복해지고 싶다' ✕ / '이번 공모전에서 입상' ○. 원하는 것이 없으면 장애도 없고, 장애가 없으면 이야기는 '일어난 일 목록'이 됩니다."},
    {k:"obstacleType", label:"장애의 종류", type:"combo",
      guide:"욕망을 가로막는 것이 어디에서 오는지 고르세요. 여러 개라면 가장 큰 것을 고르고 나머지는 아래 '장애' 칸에 함께 적으세요.",
      options:[
        {v:"내면 (두려움·결함·상처)", tip:"인물 자신의 성격적 결함, 두려움, 과거의 상처가 발목을 잡습니다. 겉으로는 조용해 보여도 웹툰에서는 독백 칸·표정 클로즈업·상상 컷으로 강하게 보여줄 수 있습니다. 예: 또 떨어질까 봐 완성한 원고를 제출하지 못한다."},
        {v:"가까운 타인 (가족·연인·친구·동료)", tip:"인물이 아끼거나 매일 마주치는 사람이 장애가 됩니다. 미워할 수 없는 상대라서 이겨도 잃는 것이 생기고, 갈등이 복잡해집니다. 예: 웹툰 작가가 되겠다는 꿈을 부모가 반대한다."},
        {v:"적대자 (라이벌·악역)", tip:"인물의 목표를 의도적으로 막는 상대. 적대자에게도 그만의 욕망과 이유가 있어야 '착한 쪽 vs 나쁜 쪽'을 넘어선 충돌이 됩니다. 적대자의 욕망을 한 줄로 적을 수 있는지 확인하세요."},
        {v:"사회·제도·조직", tip:"위계, 법, 학교 서열, 신분, 회사 규칙처럼 개인이 혼자 바꾸기 어려운 구조가 막습니다. 예: 〈미생〉 — 계약직이라는 신분과 회사 위계가 '말할 수 없는 구조'를 만든다."},
        {v:"세계관의 규칙 (마법·회귀·괴물화 등)", tip:"작품만의 설정 규칙이 장애가 됩니다. 규칙이 분명해야 갈등의 크기가 정해집니다 — '무엇은 되고 무엇은 안 되는지', '어기면 어떤 대가를 치르는지'를 배경 설정에 먼저 적어두세요."},
        {v:"자연·재난·생존", tip:"재난, 질병, 괴물, 고립처럼 살아남는 것 자체가 장애입니다. 외적 긴장은 크지만 그것만으로는 단조로워지므로, 생존 상황이 관계(협력과 불신)와 내면(나도 괴물이 될 수 있다)을 함께 건드리게 하세요."},
        {v:"시간·자원의 부족", tip:"마감, 시한부, 돈, 체력처럼 '모자람'이 장애가 됩니다. 시간 제한은 긴장을 만드는 가장 손쉬운 장치입니다. 예: 마감 10분 전, 원고 파일이 날아갔다."},
      ]},
    {k:"conflict", label:"장애 (목표를 가로막는 것)", type:"text", ph:"누가 / 무엇이, 어떻게 가로막는가",
      guide:"장애를 구체적으로 적으세요. '방해를 받는다'가 아니라 '누가 · 무엇이 · 어떤 방식으로' 막는지까지."},
    {k:"stakesType", label:"대가의 종류", type:"combo",
      guide:"대가(위험부담)가 클수록 독자는 긴장합니다. 장애가 있어도 '실패하면 무엇을 잃는가'가 비어 있으면 긴장이 생기지 않습니다.",
      options:[
        {v:"생명·안전", tip:"인물이나 소중한 사람의 목숨·몸이 걸려 있습니다. 가장 큰 대가지만 자주 쓰면 무뎌집니다. 독자가 그 인물을 충분히 아끼게 된 뒤에 걸어야 효과가 큽니다."},
        {v:"관계 (사랑·우정·가족)", tip:"실패하면 소중한 관계가 깨지거나 멀어집니다. 일상·학원·로맨스 웹툰에서 가장 강력한 대가입니다. 그 관계가 왜 소중한지를 앞 회차에서 먼저 보여줘야 합니다."},
        {v:"지위·생계·직업", tip:"일자리, 학업, 신분, 생활 기반을 잃습니다. 예: 〈미생〉 — 정규직 전환에 실패하면 갈 곳이 없다. 이것을 '잘려도 다른 회사 가면 된다'로 바꾸면 긴장이 사라집니다."},
        {v:"꿈·기회", tip:"다시 오지 않을 기회를 놓칩니다(데뷔, 입단, 대회, 합격). '마지막 기회'일수록, 그 기회를 위해 인물이 이미 많은 것을 걸었을수록 대가가 커집니다."},
        {v:"자존감·정체성", tip:"'나는 누구인가', '나는 쓸모 있는 사람인가'가 흔들립니다. 겉으로는 작은 사건이라도 내면의 대가를 크게 걸면 장면이 깊어집니다."},
        {v:"신념·양심", tip:"목표를 이루려면 자기가 믿는 가치를 버려야 합니다. 이겨도 잃는 구조라 선택이 가장 무거워지고, 인물의 정체가 가장 선명하게 드러납니다."},
        {v:"공동체·세계의 운명", tip:"인물 한 명을 넘어 마을·나라·세계가 걸려 있습니다. 규모는 크지만 독자가 체감하기 어렵습니다. 인물이 아끼는 구체적인 한 사람, 한 장소로 대가를 좁혀서 보여주세요."},
      ]},
    {k:"stakes", label:"대가 (실패하면 무엇을 잃는가)", type:"text", ph:"예: 이번에 떨어지면 부모님과 약속한 대로 꿈을 접어야 한다",
      guide:"실패했을 때 인물이 구체적으로 무엇을 잃는지 적으세요. 이 칸을 바꿔봤을 때 긴장이 줄어든다면, 지금의 대가가 제 역할을 하고 있는 것입니다."},
    {k:"choiceType", label:"선택의 성격", type:"combo",
      guide:"인물은 장애 앞에서 무언가를 '고르는' 순간 정체를 드러냅니다. '좋은 것 vs 나쁜 것'처럼 답이 뻔한 선택은 인물을 드러내지 못합니다.",
      options:[
        {v:"원하는 것 vs 지켜야 할 것", tip:"목표를 이루려면 관계 · 신념 · 안전 중 하나를 내려놓아야 합니다. 가장 흔하고 강력한 형태입니다. 예: 공모전 마감을 지키려면 아픈 친구의 부탁을 거절해야 한다."},
        {v:"좋은 것 둘 중 하나 (딜레마)", tip:"둘 다 원하지만 하나만 가질 수 있습니다. 어느 쪽을 골라도 무언가를 잃기 때문에 독자도 함께 고민하게 됩니다. 예: 서울에서 데뷔할 기회 vs 고향에서 가족 곁에 남기."},
        {v:"나쁜 것 둘 중 덜 나쁜 것", tip:"어느 쪽이든 손해지만 하나를 골라야 합니다. 무엇을 '덜 나쁘다'고 판단하는지에서 인물의 가치관이 드러납니다. 예: 동료의 실수를 보고할 것인가, 함께 책임을 질 것인가."},
        {v:"물러설 것인가, 더 걸 것인가", tip:"기대와 다른 결과(간극)를 마주한 뒤, 포기할지 더 큰 위험을 질지 고릅니다. 이 선택이 반복되면서 갈등이 계단처럼 올라가고, 마지막에는 물러설 수 없는 선택(절정)에 이릅니다."},
        {v:"말할 것인가, 숨길 것인가", tip:"비밀 · 거짓말 · 고백을 둘러싼 선택입니다. 숨기면 다음 사건의 복선이 되고, 말하면 관계가 크게 전환됩니다. 반전·발견과 함께 쓰기 좋습니다."},
      ]},
    {k:"decision", label:"선택 (인물이 실제로 고른 것)", type:"text", ph:"무엇과 무엇 사이에서, 무엇을 골랐고, 왜 그것을 골랐는가",
      guide:"인물이 무엇을 골랐는지와 그 이유를 적으세요. 이 선택이 인물의 성격에서 나온 것인지 확인하세요 — 다른 인물이었다면 다르게 골랐을까요?"},
    {k:"changeTarget", label:"변화가 일어나는 곳", type:"combo",
      guide:"선택의 결과로 무엇이 바뀌는지 고르세요. 변화가 다음 갈등의 출발점이 되어 엔진이 다시 돕니다. 사건이 지나갔는데 아무것도 변하지 않았다면 그 사건은 장식입니다.",
      options:[
        {v:"인물의 내면 (가치관·태도·자기 인식)", tip:"선택의 결과로 인물이 자신에 대해 새로 알게 되거나 태도가 바뀝니다. 예: 〈스위트홈〉 — 세상과 단절됐던 현수가 사람을 구하러 나선다. 캐릭터 설정의 '인물의 변화' 칸과 이어지는지 확인하세요."},
        {v:"인물 사이의 관계", tip:"신뢰 ↔ 배신, 적 ↔ 동료, 남 ↔ 연인처럼 관계의 값이 뒤집히거나 기울어집니다. 관계 중심 플롯에서 가장 중요한 변화입니다."},
        {v:"인물의 처지·지위", tip:"직업, 신분, 소속, 가진 것이 바뀝니다. 눈에 보이는 변화라 회차 끝 '절단'으로 쓰기 좋습니다. 예: 합격 / 해고 / 전학 / 계약 해지."},
        {v:"세계의 판도 (배경의 변화)", tip:"세력 구도, 규칙, 공동체의 상황이 바뀝니다. 장편 연재에서 시즌이 넘어가는 지점에 많이 쓰입니다. 배경 설정의 '연표'에도 함께 기록해두세요."},
        {v:"여러 층위가 함께", tip:"내면 · 관계 · 세계가 동시에 바뀌는 사건입니다. 보통 이야기의 절정이나 큰 전환점이 됩니다. 아래 '갈등의 3층위'를 모두 채워보세요."},
      ]},
    {k:"transform", label:"변화 (이 사건으로 달라진 것)", type:"text", ph:"사건 전 → 사건 후 (예: 수동적으로 버티던 인물 → 스스로 개입하기 시작한 인물)",
      guide:"사건 전과 후에 무엇이 어떻게 달라졌는지 '전 → 후' 형태로 적으세요. 이 변화가 다음 사건의 원인이 됩니다."},
  ]},
  {title:"갈등의 3층위 (McKee)", hint:"한 사건이 세 층위를 동시에 건드릴 때 장면이 깊어집니다. '외적 사건 하나 → 관계 압박 → 내면 흔들림' 순서로 적어보세요. 해당이 없는 층위는 비워도 됩니다.", fields:[
    {k:"conflictType", label:"주된 갈등 층위", type:"combo",
      guide:"이 사건에서 가장 크게 작동하는 층위를 고르세요. 문학의 갈등 유형(인간 vs 인간 · 자신 · 사회 · 자연)도 이 세 층위로 묶을 수 있습니다.",
      options:[
        {v:"내적 갈등 — 나 vs 나", tip:"인물 내면의 두려움 · 욕망 · 양심이 서로 부딪칩니다(인간 vs 자신). 소설이 강한 영역이지만, 웹툰에서는 독백 칸 · 표정 클로즈업 · 상상 컷으로 보여줄 수 있습니다."},
        {v:"개인적 갈등 — 나 vs 가까운 타인", tip:"가족 · 연인 · 친구 · 동료 · 라이벌과의 충돌입니다(인간 vs 인간). 연극이 강한 영역이며, 웹툰에서는 대사와 두 인물의 클로즈업 교차로 보여주기 좋습니다."},
        {v:"초개인적 갈등 — 나 vs 세계", tip:"사회 · 제도 · 자연 · 운명 · 초자연적 힘과의 충돌입니다(인간 vs 사회 · 자연). 영화가 강한 영역이며, 웹툰에서는 스펙터클 컷 · 큰 배경 컷이 힘을 발휘합니다."},
        {v:"세 층위가 맞물림", tip:"외적 사건이 관계를 압박하고, 관계의 압박이 내면을 흔듭니다. 이야기의 '복잡성'은 여기서 생깁니다. 이야기의 핵심 회차나 절정에 권장합니다. 아래 세 칸을 모두 채워보세요."},
      ]},
    {k:"extraConflict", label:"초개인적 갈등 (나 vs 세계)", type:"text", ph:"예: 회사가 구조조정 명단을 발표한다",
      guide:"이 사건에서 사회 · 제도 · 자연 · 세계관의 규칙과 부딪치는 부분."},
    {k:"personalConflict", label:"개인적 갈등 (나 vs 가까운 타인)", type:"text", ph:"예: 가장 믿던 선배가 '네가 나가는 게 맞다'고 말한다",
      guide:"이 사건에서 가까운 사람과 부딪치는 부분. 위의 외적 사건이 관계를 어떻게 압박하는지."},
    {k:"innerConflict", label:"내적 갈등 (나 vs 나)", type:"text", ph:"예: '나는 처음부터 여기 있을 자격이 없었던 걸까' 흔들린다",
      guide:"이 사건에서 인물의 내면이 흔들리는 부분. 관계의 압박이 내면의 어떤 두려움 · 욕망을 건드리는지."},
  ]},
  {title:"기대와 결과의 간극 (갈등의 상승)", hint:"인물은 결과를 기대하며 행동하지만 세계는 다르게 반응합니다(McKee). 간극이 생기면 인물은 더 큰 행동을 하고 더 큰 위험을 지게 되어, 갈등이 계단처럼 올라갑니다.", fields:[
    {k:"expectation", label:"인물이 기대한 결과", type:"text", ph:"예: 사과하면 풀릴 줄 알았다",
      guide:"인물이 행동하면서 '이렇게 하면 ~될 것'이라고 믿은 것."},
    {k:"disaster", label:"실제 결과 (세계의 반응)", type:"text", ph:"예: 오히려 더 화를 냈다",
      guide:"세계 · 상대가 실제로 어떻게 반응했는지. 성공했다면 그 성공이 만든 새로운 문제까지 적으세요."},
    {k:"reaction", label:"간극의 계단 (반응 → 더 큰 행동 → …)", type:"text", ph:"예: 사과하면 풀릴 줄 알았다 → 더 화를 냄 → 직접 찾아감 → 문을 닫아버림 → 모든 걸 걸고 공개 고백",
      guide:"간극을 마주할 때마다 인물이 어떻게 더 큰 행동을 하는지 화살표로 이어 적으세요. 계단마다 행동과 위험이 커져야 합니다. 같은 크기의 실패가 반복되면 '정체된 갈등'입니다."},
    {k:"escalation", label:"갈등 흐름 자가 점검 (Egri)", type:"combo",
      guide:"Lajos Egri의 갈등 4유형입니다. 지금 설계한 갈등이 어디에 가까운지 솔직하게 골라보세요. 앞의 둘은 좋은 갈등, 뒤의 둘은 고쳐야 할 갈등입니다.",
      options:[
        {v:"서서히 상승하는 갈등 (좋음)", tip:"동기가 분명한 행동이 한 단계씩 더 큰 반작용을 부르며 긴장이 올라갑니다. 독자는 '다음엔 더 큰 일이 터지겠구나'를 느낍니다. 목표로 삼아야 할 형태입니다."},
        {v:"예고하는 갈등 (좋음)", tip:"앞으로 닥칠 충돌을 미리 암시해 독자를 기다리게 만듭니다. 복선 · 경고 · 불길한 징조가 여기에 해당합니다. 회차 끝 '절단'과 함께 쓰면 다음 화를 읽게 만드는 힘이 큽니다."},
        {v:"정체된 갈등 (점검 필요)", tip:"같은 말다툼, 같은 실패가 반복되고 인물이 변하지 않습니다. 웹툰의 '고구마' 반응은 대개 여기서 나옵니다 — 답답함 자체가 아니라 '변화가 없음'이 문제입니다. 고치는 법: 계단마다 행동이나 대가를 키우거나, 인물이 새로운 방법을 시도하게 하세요."},
        {v:"도약하는 갈등 (점검 필요)", tip:"동기와 중간 단계 없이 갑자기 극단으로 갑니다(어제까지 친구였는데 오늘 원수). 독자가 '왜?'를 납득하지 못합니다. 고치는 법: 그 사이에 간극의 계단을 한두 개 더 넣고, 각 계단의 동기를 보여주세요."},
      ]},
  ]},
  {title:"반전 · 발견 (플롯의 형태)", hint:"아리스토텔레스는 반전과 발견이 함께 일어나는 복합 플롯을 가장 좋은 플롯으로 보았습니다. 모든 사건에 필요하지는 않으니, 핵심 사건에서 활용하세요.", fields:[
    {k:"plotKind", label:"플롯의 형태", type:"combo",
      guide:"이 사건이 인물의 운명을 한 방향으로 밀어주는지, 중간에 뒤집는지 고르세요.",
      options:[
        {v:"단순 플롯 (한 방향으로 직진)", tip:"운명이 한 방향으로 쭉 바뀝니다(가난 → 성공, 약체 → 우승). 이해하기 쉽고 카타르시스가 분명하지만 예측하기 쉽다는 약점이 있습니다. 성장 스포츠물이 우승까지 직진하는 경우."},
        {v:"복합 플롯 — 반전 (페리페테이아)", tip:"인물의 행동이 의도와 정반대의 결과로 뒤집힙니다. 예: 동료를 지키려고 한 거짓말이 오히려 동료를 위험에 빠뜨린다. '기대와 결과의 간극'이 가장 극적으로 벌어진 형태입니다."},
        {v:"복합 플롯 — 발견 (아나그노리시스)", tip:"모르던 진실을 깨닫는 순간입니다. 웹툰의 '떡밥 회수', '정체 폭로', '사실은 ~였다' 회차가 여기에 해당합니다. 예: 믿던 동료가 배신자였다. 반드시 앞에 복선을 깔아두세요."},
        {v:"복합 플롯 — 반전 + 발견", tip:"진실을 깨닫는 순간 상황도 함께 뒤집힙니다. 가장 강력한 형태입니다(『오이디푸스 왕』). 예: 배신자의 정체를 알게 되는 순간, 지금까지 한 모든 행동이 적을 도운 것이었음이 드러난다. 시즌의 핵심 회차에 권장합니다."},
      ]},
    {k:"twist", label:"반전 · 발견의 내용", type:"text", ph:"무엇이 뒤집히는가 / 인물이 무엇을 깨닫는가",
      guide:"반전이라면 '의도 → 정반대의 결과'를, 발견이라면 '몰랐던 진실 → 깨닫고 난 뒤 달라지는 것'을 적으세요."},
    {k:"foreshadow", label:"복선 (앞에 깔아둘 단서)", type:"text", ph:"예: 3화 — 선배가 통화를 급히 끊는 컷 / 5화 — 선배 책상 위의 낯선 명함",
      guide:"좋은 발견은 갑자기 튀어나오지 않고 앞에서 복선으로 깔려 있어야 합니다. 그래야 독자가 '다시 읽게' 됩니다. 몇 화에, 어떤 컷 · 대사 · 소품으로 깔지 적으세요."},
  ]},
  {title:"인물 · 사건 · 배경의 연결", hint:"인물은 욕망을 가진 주체, 배경은 규칙과 제약이 있는 세계, 사건은 둘이 부딪치는 순간입니다. 배경이 인물을 만들고, 인물이 사건을 만들고, 사건이 다시 인물과 배경을 바꿉니다.", fields:[
    {k:"settingPressure", label:"배경의 압력", type:"text", ph:"예: 신분제(넘을 수 없는 선) / 회사 위계(말할 수 없는 구조) / 학교(서열과 시선) / 괴물 세계(생존 자체가 장애)",
      guide:"배경은 무대가 아니라 '압력'입니다. 이 사건에서 시간 · 장소 · 그 세계의 규칙 중 무엇이 인물을 조이고 장애가 되는지 적으세요."},
    {k:"charDrive", label:"인물에게서 나온 원인", type:"text", ph:"예: 〈미생〉 장그래 — 학력 · 경력의 결핍, 바둑으로 익힌 사고방식",
      guide:"인물의 어떤 결핍 · 성격 · 과거가 이 사건을 부르거나, 사건을 대하는 방식을 정하는지 적으세요. 욕망 없는 인물은 구경꾼일 뿐입니다."},
    {k:"organicCheck", label:"유기성 점검 (하나를 바꾸면?)", type:"text", ph:"예: 장그래를 웹툰 회사에 넣으면 → 바둑이라는 렌즈, 위계의 압력, 계약직이라는 대가가 모두 달라진다",
      guide:"배경이나 인물의 성격 하나를 바꿔본다면 이 사건은 어떻게 달라질까요? 다른 요소도 함께 바뀐다면 플롯이 유기적인 것이고, 아무것도 안 바뀐다면 그 요소는 장식입니다."},
  ]},
  {title:"연재 속 위치 · 다음 사건", hint:"웹툰은 큰 플롯 안에 작은 플롯이 들어 있는 구조입니다. 작품 전체 · 시즌 · 회차마다 긴장 곡선이 반복됩니다. 전체 구조는 \"플롯 생성\" 탭에서 다룹니다.", fields:[
    {k:"tensionPos", label:"긴장 곡선상의 위치 (Freytag)", type:"combo",
      guide:"이 사건이 이야기 전체(또는 시즌)의 긴장 곡선에서 어디쯤인지 고르세요. 긴장은 계단을 오르듯 높아졌다가 절정을 지나 풀립니다.",
      options:[
        {v:"발단", tip:"인물과 세계를 소개하고, 그 균형을 깨는 사건이 일어납니다. '앞에 다른 것이 필요 없는 지점'입니다. 3막 구조로는 1막, 기승전결로는 '기'에 해당합니다."},
        {v:"상승", tip:"간극이 생기고 행동과 위험이 계단처럼 커지는 구간입니다. 연재 분량의 대부분이 여기에 들어갑니다. 3막 구조로는 2막, 기승전결로는 '승'에 해당합니다."},
        {v:"절정", tip:"물러설 수 없는 선택의 순간, 긴장이 가장 높은 지점입니다. 국면이 뒤집히는 '전'이 여기서 일어나는 경우가 많습니다. 반전 · 발견을 배치하기 가장 좋은 위치입니다."},
        {v:"하강", tip:"절정의 결과가 펼쳐지며 긴장이 풀립니다. 남은 떡밥과 관계를 정리하는 구간입니다. 너무 길면 늘어지므로 짧고 분명하게."},
        {v:"결말", tip:"새로운 균형에 도달합니다. '뒤에 다른 것이 필요 없는 지점'입니다. 3막 구조로는 3막의 끝, 기승전결로는 '결'에 해당합니다."},
      ]},
    {k:"episodeRole", label:"회차 안에서의 역할", type:"combo",
      guide:"매 회차는 작은 시작 · 중간 · 끝을 갖습니다. 이 사건이 한 회차 안에서 어떤 역할을 하는지 고르세요.",
      options:[
        {v:"회차 도입 (훅)", tip:"회차를 여는 사건입니다. 앞 화의 '절단'이 던진 질문에 답하거나, 새로운 질문을 던져 독자를 첫 컷부터 붙잡습니다."},
        {v:"회차 중간 (전개)", tip:"회차 안에서 간극이 한 단계 올라가는 사건입니다. 회차마다 이런 계단이 없으면 '진도가 안 나간다'는 반응이 나옵니다."},
        {v:"회차 끝 '절단' (클리프행어)", tip:"질문을 남기고 끝내 다음 화를 읽게 만드는 사건입니다. 정체가 드러나는 순간(발견), 위기 직전, 선택의 직전에서 끊는 것이 효과적입니다. 아래 '회차 끝에 남길 질문'을 채워보세요."},
        {v:"여러 회차에 걸친 큰 사건", tip:"시즌 · 에피소드 단위의 큰 플롯입니다. 큰 플롯이 약하면 '산으로 간다'는 반응이 나오므로 방향을 분명히 하고, 회차마다 작은 시작 · 중간 · 끝을 따로 설계하세요(아래 회차 일지 활용)."},
      ]},
    {k:"cliffQuestion", label:"회차 끝에 남길 질문", type:"text", ph:"예: 하람은 왜 경고를 멈췄을까?",
      guide:"이 사건이 독자에게 남기는 질문을 한 문장으로 적으세요. 질문이 분명할수록 다음 화를 읽고 싶어집니다."},
    {k:"nextLink", label:"다음 사건과의 연결", type:"text", ph:"이 사건의 변화 → 다음 사건의 원인",
      guide:"이 사건의 '변화'가 다음 사건의 '원인'이 되도록 이어 적으세요. 사건 사이가 '그리고'가 아니라 '그래서'로 이어지는지 확인하세요."},
    {k:"ending", label:"결말 방향 (선택)", type:"text", ph:"이 사건들이 궁극적으로 향하는 방향",
      guide:"전체 이야기의 결말 구조는 \"플롯 생성\" 탭에서 다뤄주세요. 여기서는 이 사건이 결말과 어떻게 이어지는지만 간단히 적습니다."},
  ]},
];
/* 드롭다운 + 직접 입력 + 선택지 설명. 값은 obj[f.k]에 문자열로 저장한다
   (목록에 없는 값이면 "직접 입력…" 상태로 열린다) */
function eventComboHtml(f){
  return `<select class="ev-combo-sel"><option value="">선택 안 함</option>${
      f.options.map(o=>`<option value="${esc(o.v)}">${esc(o.v)}</option>`).join("")
    }<option value="__custom__">직접 입력…</option></select>
    <input type="text" class="ev-combo-custom" placeholder="직접 입력" style="display:none">
    <div class="ev-combo-tip" hidden></div>
    <details class="ev-combo-all"><summary>선택지 설명 모두 보기</summary>
      <dl>${f.options.map(o=>`<dt>${esc(o.v)}</dt><dd>${esc(o.tip)}</dd>`).join("")}</dl>
    </details>`;
}
function wireEventCombo(box, f, obj){
  const sel=box.querySelector(".ev-combo-sel"), custom=box.querySelector(".ev-combo-custom"), tip=box.querySelector(".ev-combo-tip");
  const showTip=()=>{
    const opt=f.options.find(o=>o.v===sel.value);
    const text= opt ? opt.tip : (sel.value==="__custom__" ? "직접 입력한 항목입니다. 위 선택지 설명을 참고해, 이 선택이 사건 안에서 어떤 역할을 하는지 스스로 점검하며 써보세요." : "");
    tip.textContent=text; tip.hidden=!text;
  };
  const cur=obj[f.k]||"";
  if(cur && f.options.some(o=>o.v===cur)) sel.value=cur;
  else if(cur){ sel.value="__custom__"; custom.style.display="block"; custom.value=cur; }
  showTip();
  sel.onchange=()=>{
    if(sel.value==="__custom__"){ custom.style.display="block"; custom.focus(); obj[f.k]=custom.value.trim(); }
    else{ custom.style.display="none"; custom.value=""; obj[f.k]=sel.value; }
    save(); showTip();
  };
  custom.oninput=()=>{ obj[f.k]=custom.value.trim(); save(); };
}
/* 2026-10-08: 사건 여러 개 — 사건 1은 예전처럼 P.event 본체(회차 일지 log도 여기에 있음, 모든 사건 공통),
   사건 2부터는 P.event.more[] 에 같은 항목 키로 들어간다. 제출 · 첨삭 · 메모에서는 사건 1은 예전 키 그대로("goal"),
   사건 N(2~)은 "N:goal" 키를 쓴다 — 예전 제출물과 그대로 호환된다. */
let eventPage=0; // 왼쪽에서 작성 중인 사건 (0 = 사건 1)
function eventPageCount(){ return 1+((P.event&&P.event.more)||[]).length; }
function eventPageObj(i){ return i===0 ? P.event : ((P.event.more||[])[i-1]); }
function eventKey(i,k){ return i===0 ? k : `${i+1}:${k}`; }
function eventPageTitle(i){
  const nm=((eventPageObj(i)||{}).name||"").trim();
  return `사건 ${i+1}`+(nm?` — ${nm}`:"");
}
/* 제출물/첨삭 객체 안에 사건이 몇 개인지 ("N:" 키의 가장 큰 N) */
function eventPagesInData(d){
  let n=1;
  Object.keys(d||{}).forEach(k=>{ const m=/^(\d+):/.exec(k); if(m) n=Math.max(n,+m[1]); });
  return n;
}
/* 사건 n개 분량의 평평한 항목 목록 — 제출 · 첨삭 화면 · 첨삭 반영이 모두 이 순서를 쓴다 */
function eventFieldsFor(n){
  const out=[];
  for(let i=0;i<n;i++) EVENT_FIELDS.forEach(f=>out.push({
    k:eventKey(i,f.k), fk:f.k, page:i, label:(n>1?`사건 ${i+1} · `:"")+f.label,
  }));
  return out;
}
/* 사건 i를 지운다 — 사건 1을 지우면 사건 2의 내용을 P.event 본체로 올린다(회차 일지는 그대로 유지).
   반영된 첨삭 메모(appliedMemos.event)의 "N:" 키도 함께 당겨준다. */
function deleteEventPage(i){
  const more=P.event.more||[];
  if(!more.length) return;
  if(i===0){
    const nx=more.shift();
    EVENT_FIELDS.forEach(f=>{ P.event[f.k]=nx[f.k]||""; });
    P.event.customFields=Array.isArray(nx.customFields)?nx.customFields:[];
  }else more.splice(i-1,1);
  const old=(P.appliedMemos&&P.appliedMemos.event)||null;
  if(old){
    const next={};
    Object.keys(old).forEach(k=>{
      const m=/^(\d+):(.*)$/.exec(k);
      const pg=m?(+m[1]-1):0, fk=m?m[2]:k;
      if(pg===i) return;
      next[eventKey(pg>i?pg-1:pg, fk)]=old[k];
    });
    P.appliedMemos.event=next;
  }
}
/* 오른쪽 패널 — 사건 i를 읽기 전용으로 */
function renderEventViewInto(container, i){
  const ev=eventPageObj(i)||{};
  const isCur=i===eventPage;
  const secs=EVENT_SECTIONS.map(s=>{
    const rows=s.fields.filter(f=>((ev[f.k]||"")+"").trim());
    if(!rows.length) return "";
    return `<div class="section-title">${esc(s.title)}</div>`+rows.map(f=>`<div class="plan-block plan-view-block">
        <label>${esc(f.label)}</label><div class="plan-view-text">${esc((ev[f.k]+"").trim())}</div>
      </div>`).join("");
  }).join("");
  const customs=(Array.isArray(ev.customFields)?ev.customFields:[]).filter(f=>(f.value||"").trim());
  const customHtml=customs.length ? `<div class="section-title">사용자 추가 항목</div>`+customs.map(f=>`<div class="plan-block plan-view-block">
      <label>${esc((f.label||"추가 항목").trim()||"추가 항목")}</label><div class="plan-view-text">${esc(f.value.trim())}</div>
    </div>`).join("") : "";
  container.innerHTML=`<div class="card plan-viewer-card">
    <h3>${ICONS.bolt} ${esc(eventPageTitle(i))}</h3>
    <p class="hint">${isCur?"왼쪽에서 지금 작성 중인 사건입니다.":"참고용으로 보여드립니다. 여기서는 수정할 수 없습니다."}</p>
    ${isCur?"":`<button type="button" class="btn ghost sm ev-view-edit" style="margin-bottom:10px">${ICONS.edit} 이 사건 편집하기</button>`}
    ${(secs+customHtml) || `<p class="hint">아직 작성한 내용이 없습니다.</p>`}
  </div>`;
  const editBtn=container.querySelector(".ev-view-edit");
  if(editBtn) editBtn.onclick=()=>{ eventPage=i; sideViewMode="plan"; render(); window.scrollTo(0,0); };
}
function rEvent(){
  if(feedbackPage && feedbackPage.type==="event"){ rFeedbackPage(); return; }
  if(!Array.isArray(P.event.more)) P.event.more=[];
  const n=eventPageCount();
  if(eventPage>=n || eventPage<0) eventPage=0;
  const ev=eventPageObj(eventPage);
  const c=document.createElement("div");
  const fieldHtml=f=>`<div class="ev-field" data-k="${f.k}">
      <label>${esc(f.label)}</label>${f.guide?`<p class="plan-guide">${esc(f.guide)}</p>`:""}
      ${f.type==="combo" ? eventComboHtml(f)
        : `<textarea id="e_${f.k}"${f.type==="line"?' class="ta-line" rows="1"':""} placeholder="${esc(f.ph||"")}"></textarea>`}
    </div>`;
  const pageBtns=Array.from({length:n},(_,i)=>`<button type="button" class="ev-page-btn${i===eventPage?" active":""}" data-i="${i}" title="${esc(eventPageTitle(i))}">${i+1}</button>`).join("");
  c.innerHTML=`<div class="card"><div class="card-h2-row"><h2>${ICONS.bolt} 사건 설정</h2>${submitBtnHtml()}</div>
    <p class="hint">사건 하나를 "원인 → 욕망 · 장애 · 대가 · 선택 · 변화 → 다음 사건"의 흐름으로 설계합니다.
    이야기 전체의 구조(발단~결말)는 "플롯 생성" 탭에서 다룹니다. 모든 칸을 채울 필요는 없습니다 —
    <b>사건 개요</b>와 <b>갈등 엔진</b>부터 채워보세요. 드롭다운 항목은 목록에 없으면 "직접 입력…"을 고르세요.</p>
    <div class="ev-pages">
      <span class="ev-pages-label">작성할 사건</span>${pageBtns}
      <button type="button" class="btn ghost sm" id="evPageAdd">${ICONS.plus} 새 사건</button>
      ${n>1?`<button type="button" class="btn ghost sm" id="evPageDel">${ICONS.close} 이 사건 삭제</button>`:""}
    </div>
    <p class="hint" style="margin:6px 0 0">새 사건을 추가하면 빈 페이지가 열립니다. 오른쪽 위 숫자 탭으로 기획서와 다른 사건을 골라 보면서 작성하세요.</p>
    <h3 class="ev-page-title">${esc(eventPageTitle(eventPage))}</h3>
    ${EVENT_SECTIONS.map(s=>`<div class="section-title">${esc(s.title)}</div>
      ${s.hint?`<p class="hint" style="margin:0 0 6px">${esc(s.hint)}</p>`:""}
      ${s.fields.map(fieldHtml).join("")}`).join("")}

    <div class="section-title">사용자 추가 항목</div>
    <p class="hint" style="margin:0 0 10px">위 항목만으로 부족하다면 직접 이름을 붙여 항목을 추가해보세요. (이 사건에만 들어갑니다)</p>
    <div class="wv-glossary-list" id="evCustomList"></div>
    <button type="button" class="btn ghost sm" id="evCustomAdd">${ICONS.plus} 항목 추가</button>

    <div class="section-title">사건 관리 (회차 일지 · 모든 사건 공통)</div>
    <p class="hint" style="margin:0 0 10px">여러 사건이 얽히는 장편 연재에서 인과 사슬을 놓치지 않기 위한 항목입니다. 사건이 회차에 배치될 때마다 기록을 추가하세요.</p>
    <div class="wv-glossary-list" id="evLogList"></div>
    <button type="button" class="btn ghost sm" id="evLogAdd">${ICONS.plus} 회차 기록 추가</button>
  </div>`;
  mountWithPlanViewer(c, Array.from({length:n},(_,i)=>({
    key:"ev"+i, label:String(i+1), title:eventPageTitle(i)+(i===eventPage?" (작성 중)":""),
    cls:i===eventPage?"is-editing":"", render:el=>renderEventViewInto(el,i),
  })));
  wireSubmitBtn(c,"event");
  c.querySelectorAll(".ev-page-btn").forEach(b=>{ b.onclick=()=>{ eventPage=+b.dataset.i; render(); window.scrollTo(0,0); }; });
  c.querySelector("#evPageAdd").onclick=()=>{
    P.event.more.push({id:uid(), customFields:[]});
    eventPage=eventPageCount()-1;
    save(); render(); window.scrollTo(0,0);
  };
  const delBtn=c.querySelector("#evPageDel");
  if(delBtn) delBtn.onclick=()=>{
    if(!confirm(`"${eventPageTitle(eventPage)}"을(를) 삭제할까요? 입력한 내용이 모두 지워집니다.`)) return;
    deleteEventPage(eventPage);
    eventPage=Math.max(0,eventPage-1);
    sideViewMode="plan";
    save(); render(); window.scrollTo(0,0);
  };
  EVENT_SECTIONS.forEach(s=>s.fields.forEach(f=>{
    const box=c.querySelector(`.ev-field[data-k="${f.k}"]`);
    if(f.type==="combo") wireEventCombo(box, f, ev);
    else bind(box.querySelector("textarea"), ev, f.k);
    renderAppliedMemoBlockAfter(box,"event",eventKey(eventPage,f.k));
  }));

  /* 사건 관리(회차 일지) — 반복 카드 리스트 */
  function renderLog(){
    const listEl=c.querySelector("#evLogList");
    listEl.innerHTML="";
    P.event.log=P.event.log||[];
    if(!P.event.log.length){
      listEl.innerHTML='<p class="hint" style="margin:0 0 10px">아직 등록된 사건이 없습니다.</p>';
      return;
    }
    P.event.log.forEach((g,i)=>{
      const box=document.createElement("div"); box.className="plan-block wv-term";
      box.innerHTML=`
        <div class="wv-term-head">
          <textarea class="ev-log-name ta-line" rows="1" placeholder="사건명">${esc(g.name||"")}</textarea>
          <button type="button" class="chip-x" title="삭제">${ICONS.close}</button>
        </div>
        <label>관련 인물</label><textarea class="ev-log-char ta-line" rows="1">${esc(g.characters||"")}</textarea>
        <div class="row">
          <div><label>발생 회차</label><input type="text" class="ev-log-ep" placeholder="예: 12화" value="${esc(g.episode||"")}"></div>
          <div><label>클리프행어 여부</label><select class="ev-log-cliff">
            <option value=""${g.cliffhanger?"":" selected"}>선택 안 함</option>
            <option value="예"${g.cliffhanger==="예"?" selected":""}>예</option>
            <option value="아니오"${g.cliffhanger==="아니오"?" selected":""}>아니오</option>
          </select></div>
        </div>
        <label>파급효과 (이 사건으로 달라진 것)</label><textarea class="ev-log-impact">${esc(g.impact||"")}</textarea>
        <label>다음 사건과의 연결</label><textarea class="ev-log-next">${esc(g.nextLink||"")}</textarea>`;
      const nameEl=box.querySelector(".ev-log-name");
      const charEl=box.querySelector(".ev-log-char");
      const epEl=box.querySelector(".ev-log-ep");
      const cliffEl=box.querySelector(".ev-log-cliff");
      const impactEl=box.querySelector(".ev-log-impact");
      const nextEl=box.querySelector(".ev-log-next");
      nameEl.oninput=()=>{ g.name=nameEl.value; save(); };
      charEl.oninput=()=>{ g.characters=charEl.value; save(); };
      epEl.oninput=()=>{ g.episode=epEl.value; save(); };
      cliffEl.onchange=()=>{ g.cliffhanger=cliffEl.value; save(); };
      impactEl.oninput=()=>{ g.impact=impactEl.value; save(); };
      nextEl.oninput=()=>{ g.nextLink=nextEl.value; save(); };
      box.querySelector(".chip-x").onclick=()=>{ P.event.log.splice(i,1); save(); renderLog(); };
      listEl.appendChild(box);
    });
  }
  renderLog();
  c.querySelector("#evLogAdd").onclick=()=>{
    P.event.log=P.event.log||[];
    P.event.log.push({id:uid(), name:"", characters:"", episode:"", impact:"", nextLink:"", cliffhanger:""});
    save(); renderLog();
  };
  wireCustomFields(c, "#evCustomList", "#evCustomAdd", ev);
}

/* ===== 📋 기획서 작성 =====
   웹툰 기획안 표준 양식(첨부 양식)과 동일한 항목을 블럭 단위로 입력받는다.
   각 블럭 위에는 8pt 크기의 작성 가이드 문구를 붙여 무엇을 적어야 하는지 안내한다.
   내보내기(.docx)는 exportPlan()에서 같은 양식(표) 그대로 출력한다. */
const PLAN_FIELDS=[
  {k:"title", label:"제목", guide:"작품의 제목 또는 가제를 입력하세요.", type:"text"},
  {k:"genre", label:"장르", guide:"로맨스·판타지·액션·스릴러 등 장르와 톤을 적어주세요.", type:"textarea"},
  {k:"logline", label:"로그라인", guide:"작품 전체를 한두 문장으로 요약하세요. (주인공이 무엇을 원하고, 무엇이 가로막는가)", type:"textarea"},
  {k:"mainReaders", label:"주요 독자", guide:"이 작품을 즐길 핵심 독자층(연령대·성별·취향)을 구체적으로 적어주세요.", type:"textarea"},
  {k:"length", label:"웹툰 분량", guide:"예상 총 화수, 연재 주기, 회당 컷 수 등을 적어주세요.", type:"textarea"},
  {k:"material", label:"중심 소재", guide:"이야기의 핵심이 되는 소재나 컨셉을 적어주세요.", type:"textarea"},
  {k:"situation", label:"상황", guide:"이야기가 시작되는 시점의 배경 상황을 설명하세요.", type:"textarea"},
  {k:"characters", label:"등장인물", guide:"주요 인물의 이름과 특징, 관계를 간단히 소개하세요. (자세한 설정은 '캐릭터 설정' 메뉴를 이용하세요)", type:"textarea"},
  {k:"incident", label:"사건", guide:"이야기를 이끌어가는 핵심 사건과 갈등을 적어주세요.", type:"textarea"},
  {k:"ending", label:"결말", guide:"이야기가 어떻게 마무리되는지 적어주세요.", type:"textarea"},
  {k:"intent", label:"기획의도", guide:"이 작품을 왜 만들고자 하는지, 기획 배경과 목적을 적어주세요.", type:"textarea-lg"},
  {k:"synopsis", label:"시놉시스", guide:"기승전결에 따라 전체 줄거리를 상세하게 서술하세요.", type:"textarea-xl"},
];
function rPlan(){
  if(feedbackPage && feedbackPage.type==="plan"){ rFeedbackPage(); return; }
  if(!P.planDoc) P.planDoc=blankPlanDoc();
  const pd=P.planDoc;
  const c=document.createElement("div");
  c.innerHTML=`<div class="card"><div class="card-h2-row"><h2>${ICONS.file} 기획서 작성</h2>${submitBtnHtml()}</div>
    <p class="hint">항목별로 작성하면 상단 '내보내기 → 기획서 출력(.docx)'에서 정해진 양식의 워드 파일로 받을 수 있습니다.</p>
    <div class="plan-row">
      <div class="plan-block"><label>일시</label><p class="plan-guide">작성한 날짜를 입력하세요. (예: 2026년 8월 18일)</p><input type="text" id="pd_date" placeholder="2026년 8월 18일"></div>
      <div class="plan-block"><label>작성자</label><p class="plan-guide">이름과 학번 등 작성자 정보를 입력하세요.</p><input type="text" id="pd_author" placeholder="홍길동 (2024000000)"></div>
    </div>
    ${PLAN_FIELDS.map(f=>`<div class="plan-block">
      <label>${f.label}</label>
      <p class="plan-guide">${f.guide}</p>
      ${f.type==="text"
        ? `<input type="text" id="pd_${f.k}">`
        : `<textarea id="pd_${f.k}" class="${f.type==="textarea-xl"?"plan-ta-xl":f.type==="textarea-lg"?"plan-ta-lg":""}"></textarea>`}
    </div>`).join("")}
  </div>`;
  app.appendChild(c);
  bind(c.querySelector("#pd_date"),pd,"date");
  bind(c.querySelector("#pd_author"),pd,"author");
  PLAN_FIELDS.forEach(f=>{ bind(c.querySelector("#pd_"+f.k),pd,f.k); renderAppliedMemoBlock(c.querySelector("#pd_"+f.k).closest(".plan-block"),"plan",f.k); });
  wireSubmitBtn(c,"plan");
}

/* ===== 📖 플롯 생성 ===== */
let plotPickerFor=null;       // 현재 아이디어 피커가 열린 섹션 id
let plotPickerFilter=[];      // 피커 내 태그 필터
const plotCollapsed=new Set();// 접힌 섹션 id (화면 상태, 저장 안 함)
/* 아이디어 id로 블록 찾기 */
function findIdea(id){ return (ideaStore().ideaBlocks||[]).find(b=>b.id===id); }
/* 플롯에서 표시할 아이디어 텍스트 — 오버라이드가 있으면 그것(아이디어 수집과 독립), 없으면 원본 */
function plotIdeaText(id){
  const ov=P.plotDoc.ideaOverrides||{};
  if(Object.prototype.hasOwnProperty.call(ov,id)) return ov[id];
  const idea=findIdea(id); return idea?(idea.text||""):"";
}
function setPlotIdeaText(id, text){
  if(!P.plotDoc.ideaOverrides) P.plotDoc.ideaOverrides={};
  P.plotDoc.ideaOverrides[id]=text; save();
}
/* 플롯 단계(섹션)별 고정 색상 — 같은 섹션이면 항상 같은 색 (id 해시 기반) */
function getSectionColor(secId){ return TAG_PALETTE[hashStr(secId)%TAG_PALETTE.length]; }
/* 어느 섹션에도 배치되지 않은 아이디어 목록 */
function unplacedIdeas(){
  const placed=new Set();
  (P.plotDoc.sections||[]).forEach(s=>(s.ideaIds||[]).forEach(id=>placed.add(id)));
  return (ideaStore().ideaBlocks||[]).filter(b=>!placed.has(b.id));
}
/* 존재하지 않는 아이디어 참조 정리 */
function cleanPlotRefs(){
  const exist=new Set((ideaStore().ideaBlocks||[]).map(b=>b.id));
  (P.plotDoc.sections||[]).forEach(s=>{ s.ideaIds=(s.ideaIds||[]).filter(id=>exist.has(id)); });
}

/* ===== 플롯 카드 목록 (2026-11-05) =====
   [플롯 생성]과 [글쓰기] 탭은 먼저 이 작품의 플롯들을 카드로 보여주고, 카드를 누르면
   그 플롯을 열어 플롯 작성(plotEditOpen) / 글쓰기 작성(writeEditOpen) 화면으로 들어간다. */
let plotEditOpen=false;
let writeEditOpen=false;
function plotBackBtn(mode){
  const b=document.createElement("button"); b.type="button"; b.className="btn ghost sm";
  b.textContent=mode==="write"?"← 글쓰기 목록":"← 플롯 목록";
  b.onclick=()=>{ if(mode==="write") writeEditOpen=false; else plotEditOpen=false; render(); window.scrollTo(0,0); };
  return b;
}
/* ===== 오른쪽에 다른 플롯 함께 보기 (2026-11-05) =====
   플롯 작성 화면에서 다른 플롯 하나를 오른쪽에 읽기 전용으로 띄워 비교·참고한다.
   [플롯]/[글] 보기 전환, [이 플롯 열기]로 왼쪽·오른쪽 맞바꾸기. 화면 상태라 저장하지 않는다. */
let plotCompareId=null;
function plotCompareTarget(){
  if(!plotCompareId || !Array.isArray(P.plots)) return null;
  if(plotCompareId===P.activePlotId){ plotCompareId=null; return null; }
  const pl=P.plots.find(x=>x.id===plotCompareId && x.kind==="plot");
  if(!pl){ plotCompareId=null; return null; }
  return pl;
}
function renderPlotCompareInto(box, pl){
  const {plotDoc:pd}=plotDataOf(pl);
  const struct=PLOT_STRUCTURES[pd.structure];
  const head=document.createElement("div"); head.className="plot-compare-head";
  const ttl=document.createElement("div"); ttl.className="plot-compare-title";
  ttl.innerHTML=`<span class="plot-name-tag">${esc(pl.name)}</span><span class="plot-compare-struct">${pd.structure?esc(struct?struct.label:"사용자 구조"):"구조 없음"}</span>`;
  const swap=document.createElement("button"); swap.type="button"; swap.className="btn ghost sm";
  swap.textContent="⇄ 이 플롯 열기"; swap.title="이 플롯을 왼쪽(작성)으로, 지금 플롯을 오른쪽(참고)으로 바꿉니다";
  swap.onclick=()=>{ const prev=P.activePlotId; selectPlot(pl.id); plotCompareId=prev; render(); };
  const close=document.createElement("button"); close.type="button"; close.className="btn ghost sm";
  close.innerHTML=ICONS.close; close.title="오른쪽 플롯 닫기";
  close.onclick=()=>{ plotCompareId=null; render(); };
  head.append(ttl, swap, close);
  box.appendChild(head);

  const body=document.createElement("div"); body.className="plot-compare-body";
  box.appendChild(body);
  const secs=pd.sections||[];
  if(!secs.length){ body.innerHTML='<p class="hint">이 플롯은 아직 구조를 고르지 않았습니다.</p>'; return; }
  const ov=pd.ideaOverrides||{};
  const ideaText=id=>{
    if(Object.prototype.hasOwnProperty.call(ov,id)) return ov[id];
    const idea=findIdea(id); return idea?(idea.text||""):"";
  };
  secs.forEach((sec,i)=>{
    const s=document.createElement("div"); s.className="plot-compare-sec";
    s.style.borderLeftColor=getSectionColor(sec.id);
    let html=`<div class="plot-compare-sec-name"><b>${i+1}</b> ${esc(sec.name)}</div>`;
    {
      if(sec.desc) html+=`<div class="plot-compare-desc">${esc(sec.desc)}</div>`;
      const ids=sec.ideaIds||[];
      html+=ids.length
        ? `<ul class="plot-compare-ideas">${ids.map(id=>`<li>${esc(ideaText(id))||'<span class="muted">(빈 아이디어)</span>'}</li>`).join("")}</ul>`
        : '<div class="plot-compare-empty">아이디어 없음</div>';
    }
    s.innerHTML=html;
    body.appendChild(s);
  });
}
function openPlotFrom(mode, id){
  selectPlot(id);
  if(mode==="write") writeEditOpen=true; else plotEditOpen=true;
  render(); window.scrollTo(0,0);
}
function rPlotCards(mode){
  ensurePlots(P);
  const isWrite=mode==="write";
  const c=document.createElement("div");
  c.innerHTML=`<div class="card"><h2>${isWrite?ICONS.edit+" 글쓰기":ICONS.book+" 플롯 생성"}</h2>
    <p class="hint">${isWrite
      ?"[＋ 새 글쓰기]로 플롯 없이 바로 쓰기 시작할 수 있고, 글쓰기 화면의 [플롯 불러오기]로 [플롯 생성]에서 만든 플롯을 골라 그 단계·아이디어를 가져올 수 있습니다. 카드를 누르면 글쓰기 화면이 열립니다."
      :"한 작품에 플롯을 여러 개 만들 수 있습니다. 카드를 누르면 플롯 작성 화면이 열립니다. 플롯으로 글을 쓰려면 [글쓰기]에서 플롯을 불러오거나, 플롯 작성 화면의 [이 플롯으로 글쓰기]를 누르세요."}</p>
    <div class="home-grid plot-card-grid"></div></div>`;
  app.appendChild(c);
  const grid=c.querySelector(".plot-card-grid");

  /* [+ 새 플롯] → 플롯 작성 화면, [+ 새 글쓰기] → 플롯 없이 바로 글쓰기 화면 */
  const add=document.createElement("button"); add.type="button"; add.className="home-card home-card-new";
  add.title=isWrite?"새 글쓰기 만들기":"새 플롯 만들기";
  add.innerHTML=`<span class="home-card-plus">${ICONS.plus}</span><span class="home-card-new-label">${isWrite?"새 글쓰기":"새 플롯"}</span>`;
  add.onclick=()=>{
    if(isWrite){ if(!addWriting()) return; writeEditOpen=true; }
    else{ if(!addPlot()) return; plotEditOpen=true; }
    render(); window.scrollTo(0,0);
  };
  grid.appendChild(add);

  (isWrite?writeEntries():plotEntries()).forEach((pl,i)=>{
    const {plotDoc:pd, writeDoc:wd}=plotDataOf(pl);
    const struct=PLOT_STRUCTURES[pd.structure];
    const structLabel=pd.structure ? (struct?struct.label:"사용자 구조") : "";
    const secs=pd.sections||[];
    const ideas=secs.reduce((n,s)=>n+(s.ideaIds||[]).length,0);
    const blocks=(wd.blocks||[]);
    const chars=blocks.reduce((n,b)=>n+blockChars(b),0);
    const wrap=document.createElement("div"); wrap.className="home-card-wrap";
    const card=document.createElement("button"); card.type="button";
    card.className="home-card plot-card"+(pl.id===P.activePlotId?" current":"");
    card.title=pl.name;
    const secLine=secs.length ? secs.map(s=>esc(s.name)).join(" · ")
      : `<span class="home-card-empty">${isWrite?"단계 없음 — 열면 '본문'으로 시작합니다":"아직 플롯 구조를 고르지 않았습니다"}</span>`;
    const srcPlot=isWrite && pl.srcPlotId ? P.plots.find(x=>x.id===pl.srcPlotId && x.kind==="plot") : null;
    const tagLabel=isWrite ? (srcPlot ? "플롯: "+srcPlot.name : "플롯 없음") : structLabel;
    const stats=isWrite
      ? [blocks.length?`글 ${blocks.length}칸`:"", chars?`${chars.toLocaleString()}자`:""].filter(Boolean).join(" · ")||"아직 쓴 글 없음"
      : [secs.length?`섹션 ${secs.length}`:"", ideas?`아이디어 ${ideas}`:""].filter(Boolean).join(" · ");
    card.innerHTML=`<div class="home-card-cover"><span>${i+1}</span>
        ${pl.id===P.activePlotId?'<em class="home-card-badge">열림</em>':""}</div>
      <div class="home-card-body">
        <div class="home-card-title">${esc(pl.name)}</div>
        ${tagLabel?`<div class="home-card-genres"><span>${esc(tagLabel)}</span></div>`:""}
        <div class="home-card-logline">${secLine}</div>
        <div class="home-card-meta"><span>${esc(stats)}</span></div>
      </div>`;
    card.onclick=()=>openPlotFrom(mode, pl.id);
    const del=document.createElement("button"); del.type="button"; del.className="home-card-del";
    const kind=isWrite?"글쓰기":"플롯";
    del.title=kind+" 삭제"; del.setAttribute("aria-label", `'${pl.name}' ${kind} 삭제`); del.innerHTML=ICONS.trash;
    del.onclick=()=>deletePlot(pl.id);
    const ren=document.createElement("button"); ren.type="button"; ren.className="home-card-del plot-card-rename";
    ren.title="이름 변경"; ren.setAttribute("aria-label", `'${pl.name}' 이름 변경`); ren.innerHTML=ICONS.edit;
    ren.onclick=()=>renamePlot(pl.id);
    wrap.append(card, del, ren);
    grid.appendChild(wrap);
  });
}

function rPlot(){
  if(feedbackPage && feedbackPage.type==="plot"){ rFeedbackPage(); return; }
  const curPlot=activePlot();
  if(!plotEditOpen || !curPlot || curPlot.kind!=="plot"){ plotEditOpen=false; rPlotCards("plot"); return; }
  if(!P.plotDoc) P.plotDoc={structure:"", sections:[]};
  cleanPlotRefs();
  const plotNameHtml=curPlot?` <span class="plot-name-tag">${esc(curPlot.name)}</span>`:"";

  /* 아직 구조를 고르지 않았으면 선택 화면 */
  if(!P.plotDoc.structure){
    const c=document.createElement("div"); c.className="card";
    c.innerHTML=`<div class="char-detail-top"></div><h2>${ICONS.book} 플롯 생성${plotNameHtml}</h2>
      <p class="hint">먼저 이야기의 뼈대가 될 플롯 구조를 선택하세요. 선택한 구조에 맞춰 기본 섹션이 만들어지고, 그 안에 <b>아이디어 수집</b>에서 모은 아이디어를 끌어다 배치할 수 있습니다.</p>
      <div class="plot-structure-choices" id="structChoices"></div>`;
    c.querySelector(".char-detail-top").appendChild(plotBackBtn("plot"));
    app.appendChild(c);
    const box=c.querySelector("#structChoices");
    Object.keys(PLOT_STRUCTURES).forEach(key=>{
      const st=PLOT_STRUCTURES[key];
      const b=document.createElement("button"); b.className="plot-struct-btn";
      b.innerHTML=`<div class="ps-title">${st.label}</div>
        <div class="ps-sub">${st.sections.map(s=>esc(s.name)).join(" · ")}</div>
        ${st.guide?`<div class="ps-guide">${esc(st.guide)}</div>`:""}`;
      b.onclick=()=>{
        P.plotDoc={structure:key, sections:st.sections.map(s=>({id:uid(), name:s.name, desc:s.desc||"", ideaIds:[]}))};
        save(); render();
      };
      box.appendChild(b);
    });
    return;
  }

  /* 헤더 */
  const struct=PLOT_STRUCTURES[P.plotDoc.structure];
  const head=document.createElement("div"); head.className="card";
  head.innerHTML=`<div class="char-detail-top"></div><div class="card-h2-row"><h2>${ICONS.book} 플롯 생성${plotNameHtml}</h2>${submitBtnHtml()}</div>
    <p class="hint">현재 구조: <b>${struct?struct.label:"사용자 구조"}</b>${struct&&struct.guide?` — ${esc(struct.guide)}`:""}</p>
    <p class="hint">각 섹션의 <b>＋ 아이디어 가져오기</b>로 아이디어 수집에서 아이디어를 담거나, <b>＋ 아이디어 생성</b>으로 여기서 바로 새 아이디어를 만들 수 있습니다. 아이디어 카드를 우클릭하면 아이디어 수집 페이지로 보낼 수 있어요. 드래그 핸들로 순서를 바꿀 수 있고, 아이디어 텍스트를 클릭하거나 수정 아이콘을 누르면 바로 수정할 수 있어요(아이디어 수집 원본과 별개).</p>
    <div class="plot-toolbar">
      <button class="btn ghost sm" id="addSection">＋ 섹션 추가</button>
      <button class="btn ghost sm" id="goWrite">${ICONS.edit} 이 플롯으로 글쓰기</button>
      <button class="btn danger sm" id="changeStruct">구조 변경</button>
    </div>`;
  head.querySelector(".char-detail-top").appendChild(plotBackBtn("plot"));
  /* 2026-11-05: 오른쪽에 다른 플롯 함께 열기(참고용) */
  const others=plotEntries().filter(x=>x.id!==P.activePlotId);
  if(others.length){
    const cmp=document.createElement("select"); cmp.className="plot-switch-select plot-compare-select";
    cmp.title="오른쪽에 다른 플롯을 함께 띄워 참고합니다(읽기 전용)";
    cmp.innerHTML=`<option value="">${plotCompareTarget()?"오른쪽 플롯 닫기":"오른쪽에 다른 플롯 열기…"}</option>`
      +others.map(o=>`<option value="${esc(o.id)}"${o.id===plotCompareId?" selected":""}>${esc(o.name)}</option>`).join("");
    cmp.onchange=()=>{ plotCompareId=cmp.value||null; render(); };
    head.querySelector(".plot-toolbar").appendChild(cmp);
  }
  app.appendChild(head);
  wireSubmitBtn(head,"plot");
  head.querySelector("#goWrite").onclick=()=>writeFromPlot(curPlot.id);
  head.querySelector("#addSection").onclick=()=>{
    const name=prompt("새 섹션 이름:","새 섹션"); if(name===null)return;
    P.plotDoc.sections.push({id:uid(), name:name||"새 섹션", desc:"", ideaIds:[]});
    save(); render();
  };
  head.querySelector("#changeStruct").onclick=()=>{
    if(!confirm("구조를 변경하면 현재 섹션 구성이 초기화됩니다. (아이디어 원본은 아이디어 수집에 그대로 남습니다.) 계속할까요?"))return;
    P.plotDoc={structure:"", sections:[]}; save(); render();
  };

  /* 섹션들 */
  const secWrap=document.createElement("div"); secWrap.className="plot-sections";
  app.appendChild(secWrap);
  P.plotDoc.sections.forEach((sec,idx)=>{
    secWrap.appendChild(plotSectionCard(sec, idx, secWrap));
  });

  /* 섹션 순서 드래그 */
  secWrap.addEventListener("dragover", e=>{
    const dragging=secWrap.querySelector(".plot-section.sec-dragging");
    if(!dragging) return;
    e.preventDefault();
    const after=getDragAfterEl(secWrap, e.clientY, ".plot-section:not(.sec-dragging)");
    if(after==null) secWrap.appendChild(dragging);
    else secWrap.insertBefore(dragging, after);
  });
  secWrap.addEventListener("drop", e=>{
    if(!secWrap.querySelector(".plot-section.sec-dragging")) return;
    e.preventDefault();
    commitSectionOrder(secWrap);
  });

  /* 다른 플롯을 함께 열었으면 왼쪽(지금 플롯) / 오른쪽(참고 플롯)으로 나눈다 */
  const cmpPlot=plotCompareTarget();
  if(cmpPlot){
    const split=document.createElement("div"); split.className="plot-compare-split";
    const left=document.createElement("div"); left.className="plot-compare-main";
    left.append(head, secWrap);
    const right=document.createElement("div"); right.className="plot-compare-panel";
    renderPlotCompareInto(right, cmpPlot);
    split.append(left, right);
    app.appendChild(split);
  }

  /* 아이디어 선택 팝업 (열려 있을 때만) */
  if(plotPickerFor){
    const sec=P.plotDoc.sections.find(s=>s.id===plotPickerFor);
    if(sec) app.appendChild(plotPickerModal(sec));
    else plotPickerFor=null;
  }
}

/* 화면(DOM) 순서대로 plotDoc.sections 배열 자체를 재정렬 */
function commitSectionOrder(secWrap){
  const order=[...secWrap.querySelectorAll(".plot-section")].map(el=>el.dataset.secid);
  P.plotDoc.sections.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));
  dndDropHandled=true;
  save(); render();
}

/* 섹션 카드 하나 렌더 */
function plotSectionCard(sec, idx, secWrap){
  const card=document.createElement("div"); card.className="card plot-section"; card.dataset.secid=sec.id;
  const collapsed=plotCollapsed.has(sec.id);

  /* 헤더 */
  const h=document.createElement("div"); h.className="plot-section-head";
  const num=document.createElement("span"); num.className="plot-sec-num"; num.textContent=idx+1;
  const nameEl=document.createElement("span"); nameEl.className="plot-sec-name"; nameEl.textContent=sec.name;
  const spacer=document.createElement("span"); spacer.className="plot-sec-spacer";
  const cnt=document.createElement("span"); cnt.className="plot-sec-count"; cnt.textContent=`${(sec.ideaIds||[]).length}개`;
  // 이름 수정
  const editBtn=iconBtn(ICONS.edit,"이름 수정",()=>{
    const nm=prompt("섹션 이름:",sec.name); if(nm===null)return;
    sec.name=nm||sec.name; save(); render();
  });
  // 섹션 이동 핸들
  const moveBtn=iconBtn(ICONS.grip,"드래그해서 섹션 순서 변경",null);
  moveBtn.classList.add("plot-sec-move");
  moveBtn.addEventListener("mousedown", ()=>{ card.draggable=true; });
  card.addEventListener("dragstart", e=>{
    if(!card.draggable) return;
    dndDropHandled=false;
    e.dataTransfer.effectAllowed="move";
    setTimeout(()=>card.classList.add("sec-dragging"),0);
  });
  card.addEventListener("dragend", ()=>{
    card.draggable=false; card.classList.remove("sec-dragging");
    if(!dndDropHandled && secWrap && secWrap.isConnected) commitSectionOrder(secWrap);
  });
  // 접기/펼치기
  const collBtn=iconBtn(collapsed?"▸":"▾", collapsed?"펼치기":"접기", ()=>{
    if(collapsed) plotCollapsed.delete(sec.id); else plotCollapsed.add(sec.id);
    render();
  });
  // 삭제
  const delBtn=iconBtn(ICONS.trash,"섹션 삭제",()=>{
    if((sec.ideaIds||[]).length && !confirm("이 섹션의 아이디어 배치가 해제됩니다. (원본은 유지) 삭제할까요?"))return;
    P.plotDoc.sections=P.plotDoc.sections.filter(x=>x.id!==sec.id); save(); render();
  });
  delBtn.classList.add("plot-sec-del");
  h.append(moveBtn, num, nameEl, spacer, cnt, editBtn, collBtn, delBtn);
  card.appendChild(h);

  if(collapsed) return card;

  /* 예시 설명 */
  if(sec.desc){ const dsc=document.createElement("p"); dsc.className="plot-sec-desc"; dsc.textContent=sec.desc; card.appendChild(dsc); }
  renderAppliedMemoBlock(card,"plot",sec.id);

  /* 배치된 아이디어 (드롭존) */
  const body=document.createElement("div"); body.className="plot-drop plot-section-body"; body.dataset.sec=sec.id;
  const ids=(sec.ideaIds||[]);
  ids.forEach(id=>{ const b=findIdea(id); if(b) body.appendChild(plotIdeaCard(b, secWrap, sec.id)); });
  card.appendChild(body);
  // 아이디어 카드 드래그(섹션 간 이동/정렬)
  body.addEventListener("dragover", e=>{
    const dragging=document.querySelector(".plot-idea.dragging");
    if(!dragging) return;
    e.preventDefault();
    const after=getDragAfterEl(body, e.clientY, ".plot-idea:not(.dragging)");
    if(after==null) body.appendChild(dragging);
    else body.insertBefore(dragging, after);
  });
  body.addEventListener("drop", e=>{
    if(!document.querySelector(".plot-idea.dragging")) return;
    e.preventDefault();
    commitPlotIdeaOrder(secWrap);
  });

  /* ＋ 아이디어 가져오기 / ＋ 아이디어 생성 박스 (드래그로 이 섹션에 떨어뜨리는 것도 가능) */
  const addRow=document.createElement("div"); addRow.className="plot-add-row";
  const importBox=document.createElement("div"); importBox.className="plot-add-box";
  importBox.innerHTML=`<span class="plot-add-plus">${ICONS.download}</span><span class="plot-add-label">아이디어 가져오기</span>`;
  importBox.onclick=()=>togglePicker(sec);
  const createBox=document.createElement("div"); createBox.className="plot-add-box";
  createBox.innerHTML=`<span class="plot-add-plus">＋</span><span class="plot-add-label">아이디어 생성</span>`;
  createBox.onclick=()=>createIdeaInSection(sec);
  [importBox, createBox].forEach(box=>{
    box.addEventListener("dragover", e=>{
      const dragging=document.querySelector(".plot-idea.dragging");
      if(!dragging) return;
      e.preventDefault();
      body.appendChild(dragging); box.classList.add("drop-hover");
    });
    box.addEventListener("dragleave", ()=>box.classList.remove("drop-hover"));
    box.addEventListener("drop", e=>{
      if(!document.querySelector(".plot-idea.dragging")) return;
      e.preventDefault();
      commitPlotIdeaOrder(secWrap);
    });
  });
  addRow.append(importBox, createBox);
  card.appendChild(addRow);

  return card;
}

/* 아이콘 버튼 헬퍼 */
function iconBtn(label, title, onClick){
  const b=document.createElement("button"); b.className="plot-icon-btn"; b.innerHTML=label; b.title=title;
  if(onClick) b.onclick=onClick;
  return b;
}
/* 피커 토글 (다른 섹션 열면 필터 초기화) */
function togglePicker(sec){
  if(plotPickerFor===sec.id){ plotPickerFor=null; }
  else { plotPickerFor=sec.id; plotPickerFilter=[]; }
  render();
}
/* 플롯 생성 페이지에서 바로 새 아이디어 블록을 만들어 이 섹션에 배치
   (아이디어 수집과 같은 저장소(ideaStore())를 쓰므로 아이디어 수집 목록에도 자동으로 나타난다) */
function createIdeaInSection(sec){
  /* 브라우저 기본 prompt() 창은 화면 상단에 고정으로 뜨고 CSS로 위치를 바꿀 수 없어서,
     다른 팝업들과 같은 모양(.plot-modal-overlay/.plot-modal, 작업 영역 가운데 정렬)으로 대체 */
  const overlay=document.createElement("div"); overlay.className="plot-modal-overlay center-content";
  overlay.onclick=e=>{ if(e.target===overlay) document.body.removeChild(overlay); };
  const box=document.createElement("div"); box.className="plot-modal";
  const top=document.createElement("div"); top.className="plot-picker-top";
  const ttl=document.createElement("span"); ttl.className="plot-picker-title"; ttl.textContent=`아이디어 생성 · ${sec.name}`;
  top.append(ttl, iconBtn(ICONS.close,"닫기",()=>document.body.removeChild(overlay)));
  box.appendChild(top);
  box.insertAdjacentHTML("beforeend",
    `<textarea id="newIdeaText" placeholder="새 아이디어 내용을 입력하세요" style="min-height:90px"></textarea>
     <button class="btn" id="newIdeaSaveBtn" style="margin-top:14px;width:100%">${ICONS.plus} 추가</button>`);
  overlay.appendChild(box); document.body.appendChild(overlay);
  const ta=box.querySelector("#newIdeaText"); ta.focus();
  const doSave=()=>{
    const trimmed=ta.value.trim();
    if(!trimmed) return;
    const id=uid();
    ideaStore().ideaBlocks.push({id, text:trimmed, tags:[]});
    sec.ideaIds=sec.ideaIds||[];
    sec.ideaIds.push(id);
    save();
    if(overlay.isConnected) document.body.removeChild(overlay);
    render();
  };
  box.querySelector("#newIdeaSaveBtn").onclick=doSave;
  ta.addEventListener("keydown", e=>{ if(e.key==="Enter" && (e.metaKey||e.ctrlKey)) doSave(); });
}
/* 플롯 생성의 아이디어 블록 우클릭 메뉴 — 아이디어 수집 페이지로 이동해서 보여주기 */
function openPlotIdeaCtxMenu(x, y, b){
  const m=document.getElementById("ctxMenu"); if(!m) return;
  const items=[
    ["아이디어 수집으로 보내기",ICONS.upload,()=>goToIdeaCollection(b.id)]
  ];
  m.innerHTML="";
  items.forEach(([label,icon,fn])=>{
    const btn=document.createElement("button");
    btn.innerHTML=icon+" "+label;
    btn.onclick=()=>{ hideCtxMenu(); fn(); };
    m.appendChild(btn);
  });
  m.hidden=false;
  const vw=window.innerWidth, vh=window.innerHeight;
  m.style.left=Math.min(x, vw-190)+"px";
  m.style.top=Math.min(y, vh-(items.length*36+20))+"px";
}
/* 아이디어 수집 탭으로 전환하고 해당 아이디어 블록으로 스크롤·강조 */
function goToIdeaCollection(id){
  document.querySelectorAll(".tab").forEach(x=>x.classList.remove("active"));
  const btn=document.querySelector('.tab[data-tab="idea"]');
  if(btn) btn.classList.add("active");
  activeTab="idea"; localStorage.setItem(TAB_KEY, activeTab);
  ideaHighlightId=id;
  render();
  window.scrollTo(0,0);
}
/* 아이디어 선택 팝업 (미배치 아이디어 + 태그 필터) */
function plotPickerModal(sec){
  /* center-content: 왼쪽 사이드바 폭만큼 빼고 "화면(작업 영역)" 가운데에 뜨도록 함
     (그냥 inset:0만 쓰면 사이드바까지 포함한 브라우저 창 전체 기준으로 가운데 계산돼서,
     실제 콘텐츠 영역에서 보면 왼쪽으로 치우쳐 보임) */
  const overlay=document.createElement("div"); overlay.className="plot-modal-overlay center-content";
  overlay.onclick=e=>{ if(e.target===overlay){ plotPickerFor=null; render(); } };
  const box=document.createElement("div"); box.className="plot-modal";
  const avail=unplacedIdeas();
  const tags=[...new Set(avail.flatMap(b=>b.tags||[]))];
  plotPickerFilter=plotPickerFilter.filter(t=>tags.includes(t));

  const top=document.createElement("div"); top.className="plot-picker-top";
  const ttl=document.createElement("span"); ttl.className="plot-picker-title"; ttl.textContent=`아이디어 선택 · ${sec.name}`;
  const closeBtn=iconBtn(ICONS.close,"닫기",()=>{ plotPickerFor=null; render(); });
  top.append(ttl, closeBtn);
  box.appendChild(top);

  if(tags.length){
    const fbar=document.createElement("div"); fbar.className="plot-picker-filter";
    const all=document.createElement("span");
    all.className="idea-tag filter"+(plotPickerFilter.length===0?" on":"");
    all.textContent="전체";
    all.onclick=()=>{ plotPickerFilter=[]; render(); };
    fbar.appendChild(all);
    tags.forEach(t=>{
      fbar.appendChild(makeTagChip(t,{
        filterStyle:true, active:plotPickerFilter.includes(t),
        onClick:()=>{ plotPickerFilter=plotPickerFilter.includes(t)?plotPickerFilter.filter(x=>x!==t):[...plotPickerFilter,t]; render(); }
      }));
    });
    box.appendChild(fbar);
  }

  const listed=avail.filter(b=>plotPickerFilter.length===0||plotPickerFilter.some(t=>(b.tags||[]).includes(t)));
  const list=document.createElement("div"); list.className="plot-picker-list";
  if(!listed.length){
    const e=document.createElement("p"); e.className="hint plot-empty";
    e.textContent=avail.length?"이 태그에 해당하는 아이디어가 없습니다.":"추가할 아이디어가 없습니다. (아이디어 수집에서 먼저 작성하세요)";
    list.appendChild(e);
  }
  listed.forEach(b=>{
    const it=document.createElement("div"); it.className="plot-pick-item";
    const color=(b.tags&&b.tags.length)?getTagColor(b.tags[0]):"var(--line)";
    it.style.borderLeftColor=color;
    const txt=document.createElement("span"); txt.className="plot-pick-text"; txt.textContent=b.text||"(빈 아이디어)";
    it.appendChild(txt);
    (b.tags||[]).forEach(t=>{
      const chip=document.createElement("span"); chip.className="plot-idea-tag";
      const cc=getTagColor(t);
      chip.style.background=hexToRgba(cc,0.14); chip.style.color=cc; chip.style.borderColor=hexToRgba(cc,0.5);
      chip.textContent=t; it.appendChild(chip);
    });
    it.onclick=()=>{
      sec.ideaIds=sec.ideaIds||[];
      if(!sec.ideaIds.includes(b.id)) sec.ideaIds.push(b.id);
      save(); render(); // 피커는 계속 열린 상태 유지(여러 개 연속 추가)
    };
    list.appendChild(it);
  });
  box.appendChild(list);
  overlay.appendChild(box);
  return overlay;
}
/* 삽입 위치 계산 (selector로 대상 지정) */
function getDragAfterEl(container, y, selector){
  const els=[...container.querySelectorAll(selector)];
  return els.reduce((closest, child)=>{
    const box=child.getBoundingClientRect();
    const offset=y-box.top-box.height/2;
    if(offset<0 && offset>closest.offset) return {offset, element:child};
    return closest;
  }, {offset:-Infinity, element:null}).element;
}
/* 화면(DOM)의 배치 상태를 plotDoc.sections에 반영 */
function rebuildPlotFromDOM(secWrap){
  secWrap.querySelectorAll(".plot-section-body").forEach(body=>{
    const secId=body.dataset.sec;
    const sec=P.plotDoc.sections.find(s=>s.id===secId);
    if(sec) sec.ideaIds=[...body.querySelectorAll(".plot-idea")].map(el=>el.dataset.id);
  });
}
function commitPlotIdeaOrder(secWrap){
  rebuildPlotFromDOM(secWrap);
  dndDropHandled=true;
  save(); render();
}
/* 플롯용 아이디어 미니 카드 (드래그 가능, × 로 배치 해제) */
function plotIdeaCard(b, secWrap, secId){
  const d=document.createElement("div"); d.className="plot-idea"; d.dataset.id=b.id; d.draggable=false;
  const color=(b.tags&&b.tags.length)?getTagColor(b.tags[0]):"var(--line)";
  d.style.borderLeftColor=color;
  d.addEventListener("contextmenu", e=>{ e.preventDefault(); e.stopPropagation(); openPlotIdeaCtxMenu(e.clientX, e.clientY, b); });
  const handle=document.createElement("span"); handle.className="plot-idea-handle"; handle.innerHTML=ICONS.grip; handle.title="드래그해서 이동";
  handle.addEventListener("mousedown", ()=>{ d.draggable=true; });
  d.addEventListener("dragstart", e=>{
    dndDropHandled=false;
    e.dataTransfer.effectAllowed="move";
    e.dataTransfer.setData("text/plain", b.id);
    setTimeout(()=>d.classList.add("dragging"),0);
  });
  d.addEventListener("dragend", ()=>{
    d.draggable=false; d.classList.remove("dragging");
    if(!dndDropHandled && secWrap && secWrap.isConnected) commitPlotIdeaOrder(secWrap);
  });
  const content=document.createElement("div"); content.className="plot-idea-content";
  const txt=document.createElement("div"); txt.className="plot-idea-text";
  txt.contentEditable="true"; txt.spellcheck=false; txt.dataset.ph="아이디어 내용";
  txt.textContent=plotIdeaText(b.id);
  txt.oninput=()=>{ setPlotIdeaText(b.id, txt.textContent); };
  content.appendChild(txt);
  if((b.tags||[]).length){
    const tags=document.createElement("div"); tags.className="plot-idea-tags";
    (b.tags||[]).forEach(t=>{
      const chip=document.createElement("span"); chip.className="plot-idea-tag";
      const cc=getTagColor(t);
      chip.style.background=hexToRgba(cc,0.14); chip.style.color=cc; chip.style.borderColor=hexToRgba(cc,0.5);
      chip.textContent=t;
      tags.appendChild(chip);
    });
    content.appendChild(tags);
  }
  const editBtn=document.createElement("button"); editBtn.className="plot-idea-edit"; editBtn.innerHTML=ICONS.edit; editBtn.title="아이디어 수정 (원본과 별개)";
  editBtn.onclick=()=>{
    txt.focus();
    try{ const r=document.createRange(); r.selectNodeContents(txt); r.collapse(false);
      const sel=window.getSelection(); sel.removeAllRanges(); sel.addRange(r); }catch(e){}
  };
  const rm=document.createElement("button"); rm.className="plot-idea-rm"; rm.innerHTML=ICONS.close; rm.title="이 섹션에서 빼기";
  rm.onclick=()=>{
    P.plotDoc.sections.forEach(s=>{ s.ideaIds=(s.ideaIds||[]).filter(x=>x!==b.id); });
    save(); render();
  };
  /* 교수님이 이 아이디어 카드에 남긴 메모(첨삭 반영 시 저장됨) */
  if(secId) renderAppliedMemoBlock(content,"plot",secId+"::"+b.id);
  d.appendChild(handle); d.appendChild(content); d.appendChild(editBtn); d.appendChild(rm);
  return d;
}

/* ===== ✍️ 글쓰기 ===== */
let writeDlgFor=null;       // 대사 추가 팝업이 열린 블록 id
let writeFocusTitle=null;   // 렌더 후 제목 입력에 포커스할 블록 id
let writeSelectMode=false;  // 본문 블록 선택 모드(그룹화용)
let writeCutMode=false;     // 2026-11-12: [칸 자르기] 모드 — 지문/대사 사이를 누르면 칸이 둘로 나뉜다
let writeSelAnchor=null;    // 2026-11-12: Shift 범위 선택의 기준(마지막으로 누른 칸)
/* 칸 선택/해제 — shift면 기준 칸부터 이 칸까지(화면 순서) 모두 on 상태로 맞춘다 */
function writeToggleSelect(id, on, shift){
  const ord=allWriteBlocksOrdered().map(b=>b.id);
  if(shift && writeSelAnchor && ord.indexOf(writeSelAnchor)>=0 && ord.indexOf(id)>=0){
    let a=ord.indexOf(writeSelAnchor), b=ord.indexOf(id); if(a>b){ const t=a; a=b; b=t; }
    for(let i=a;i<=b;i++){ if(on) writeSelectedIds.add(ord[i]); else writeSelectedIds.delete(ord[i]); }
  }else{
    if(on) writeSelectedIds.add(id); else writeSelectedIds.delete(id);
  }
  writeSelAnchor=id;
  render();
}
let writeSelectedIds=new Set(); // 선택된 본문 블록 id들
let ctxMenuTargetBlock=null;    // 우클릭 메뉴가 열린 블록

/* 섹션에 속한 장면 블록(배열 순서 유지) */
function blocksOfSection(secId){ return (P.writeDoc.blocks||[]).filter(b=>b.sectionId===secId); }
/* 블록 글자수 (모든 하위블록 텍스트 합) */
function blockChars(bl){
  let n=0; (bl.items||[]).forEach(it=>{ n+=(it.text||"").length; });
  return n;
}
/* 섹션별/전체 글자수 */
function sectionCharCounts(){
  const bySection={}; let total=0;
  (P.plotDoc.sections||[]).forEach(s=>{ bySection[s.id]=0; });
  (P.writeDoc.blocks||[]).forEach(b=>{
    const n=blockChars(b);
    if(bySection[b.sectionId]!=null) bySection[b.sectionId]+=n;
    total+=n;
  });
  return {bySection, total};
}

function rWrite(){
  if(feedbackPage && feedbackPage.type==="write"){ rFeedbackPage(); return; }
  if(!P.writeDoc) P.writeDoc={blocks:[]};
  if(!Array.isArray(P.writeDoc.groups)) P.writeDoc.groups=[];
  const curPlot=activePlot();
  if(!writeEditOpen || !curPlot || curPlot.kind!=="write"){ writeEditOpen=false; rPlotCards("write"); return; }
  const pd=P.plotDoc;
  let fixed=false;
  /* 2026-11-05: 플롯 없이도 글쓰기 가능 — 단계(섹션)가 하나도 없으면 "본문" 단계 하나로 시작한다.
     구조(structure)는 비워 두므로, 나중에 [플롯 생성]에서 구조를 고르면 그 단계들로 바뀌고 쓴 칸은 첫 단계로 모인다 */
  if(!Array.isArray(pd.sections)) pd.sections=[];
  if(!pd.sections.length){ pd.sections.push({id:uid(), name:"본문", desc:"", ideaIds:[]}); fixed=true; }
  if(repairDuplicateIds()) fixed=true;
  /* 구조에 없는(고아) 블록은 첫 섹션으로 회수 */
  const secIds=new Set(pd.sections.map(s=>s.id));
  (P.writeDoc.blocks||[]).forEach(b=>{ if(!secIds.has(b.sectionId)){ b.sectionId=pd.sections[0].id; fixed=true; } });
  /* 예전에 불러온 블록(제목 없음)은 원본 아이디어 텍스트를 제목으로 1회 스냅샷 → 이후 독립 수정 */
  (P.writeDoc.blocks||[]).forEach(b=>{ if(b.fromIdea && !b.title){ const t=plotIdeaText(b.fromIdea); if(t){ b.title=t; fixed=true; } } });
  if(fixed) save();

  const layout=document.createElement("div"); layout.className="write-layout";
  app.appendChild(layout);

  /* 목차(플롯 목록)·미리보기 접기/펼치기 버튼 — 각 패널 바로 앞/뒤에 붙여서, 패널이 display:none으로
     접혀도 이 버튼만은 그 자리에 그대로 남는다 (곰국을끼리오너라 프로젝트 참고) */
  const tocToggleBtn=document.createElement("button"); tocToggleBtn.className="panel-toggle toc-toggle"; tocToggleBtn.title="플롯 목록 접기/펼치기";
  tocToggleBtn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>';
  tocToggleBtn.onclick=()=>{ UICOL.toc=!UICOL.toc; saveUiCollapse(); applyUiCollapse(); };
  layout.appendChild(tocToggleBtn);

  /* 좌: 플롯 목록 + 글자수/% */
  const left=document.createElement("div"); left.className="write-plotlist";
  renderLeftInto(left);
  layout.appendChild(left);

  /* 중앙: 장면 블록 */
  const main=document.createElement("div"); main.className="write-main";
  { const savedMainW=loadMainWidth(); if(savedMainW) main.style.flex="0 0 "+savedMainW+"px"; }
  const bar=document.createElement("div"); bar.className="write-toolbar";
  const loadBtn=document.createElement("button"); loadBtn.className="btn ghost sm icon-btn";
  loadBtn.innerHTML=ICONS.load+" 플롯 불러오기";
  loadBtn.title="[플롯 생성]에서 만든 플롯을 골라 그 단계와 배치한 아이디어를 섹션 블럭(그룹)으로 불러옵니다 — 그 안에 칸을 여러 개 만들 수 있습니다";
  loadBtn.onclick=()=>{ writePlotPickerOpen=true; render(); };
  const nameTag=document.createElement("span"); nameTag.className="plot-name-tag"; nameTag.textContent=curPlot?curPlot.name:"";
  nameTag.title="지금 쓰고 있는 글쓰기";
  const plotHead=document.createElement("div"); plotHead.className="write-plot-head";
  plotHead.append(plotBackBtn("write"), nameTag);
  { const src=curPlot.srcPlotId ? P.plots.find(x=>x.id===curPlot.srcPlotId && x.kind==="plot") : null;
    const st=document.createElement("span"); st.className="write-src-plot";
    st.textContent=src ? "불러온 플롯: "+src.name : "플롯 없음";
    plotHead.appendChild(st); }
  main.appendChild(plotHead);
  bar.append(loadBtn);
  const barRight=document.createElement("div"); barRight.className="write-toolbar-right";
  const selBtn=document.createElement("button"); selBtn.className="btn ghost sm icon-btn"+(writeSelectMode?" wt-selecting":"");
  selBtn.innerHTML=ICONS.check+(writeSelectMode?" 선택 중":" 블록 선택");
  selBtn.title="여러 본문 블록을 선택해 그룹으로 묶을 수 있습니다";
  selBtn.onclick=()=>{ writeSelectMode=!writeSelectMode; if(!writeSelectMode){ writeSelectedIds.clear(); writeSelAnchor=null; } render(); };
  /* 2026-11-12: [칸 자르기] — 켜고 칸 안의 지문/대사 사이를 누르면 그 자리에서 칸이 둘로 나뉜다 */
  const cutBtn=document.createElement("button"); cutBtn.className="btn ghost sm icon-btn"+(writeCutMode?" wt-selecting":"");
  cutBtn.innerHTML=ICONS.cut+(writeCutMode?" 자르기·합치기 끝내기":" 칸 자르기·합치기");
  cutBtn.title="켜고 칸 안의 지문/대사 사이를 누르면 칸이 둘로 나뉘고, 칸 머리의 [합치기]로 위 칸과 하나로 합칩니다";
  cutBtn.onclick=()=>{ writeCutMode=!writeCutMode; render(); };
  barRight.append(cutBtn, selBtn);
  if(writeSelectMode){
    const groupBtn=document.createElement("button"); groupBtn.className="btn ghost sm icon-btn";
    groupBtn.innerHTML=ICONS.group+" 그룹으로 묶기 ("+writeSelectedIds.size+")";
    groupBtn.disabled=writeSelectedIds.size<2;
    if(groupBtn.disabled) groupBtn.style.opacity=.45;
    groupBtn.onclick=groupSelectedBlocks;
    barRight.appendChild(groupBtn);
    /* 2026-11-12: 선택한 칸들을 복사해서 새 글쓰기 카드로 저장 */
    const saveNewBtn=document.createElement("button"); saveNewBtn.className="btn ghost sm icon-btn";
    saveNewBtn.innerHTML=ICONS.copy+" 새 글쓰기로 저장 ("+writeSelectedIds.size+")";
    saveNewBtn.title="선택한 칸들을 복사해 새 글쓰기로 저장합니다 (지금 글쓰기는 그대로)";
    saveNewBtn.disabled=!writeSelectedIds.size;
    if(saveNewBtn.disabled) saveNewBtn.style.opacity=.45;
    saveNewBtn.onclick=saveSelectionAsNewWriting;
    barRight.appendChild(saveNewBtn);
  }
  if(typeof currentUser!=="undefined" && currentUser && currentUser.role!=="professor"){
    const submitBtn=document.createElement("button"); submitBtn.className="btn ghost sm icon-btn";
    submitBtn.innerHTML=ICONS.upload+" 제출";
    submitBtn.onclick=()=>openSubmitModal("write");
    barRight.appendChild(submitBtn);
    const feedbackBtn=document.createElement("button"); feedbackBtn.className="btn ghost sm icon-btn";
    feedbackBtn.innerHTML=ICONS.chat+" 피드백 보기";
    feedbackBtn.onclick=()=>showFeedbackPage("write");
    barRight.appendChild(feedbackBtn);
  }
  bar.appendChild(barRight);
  main.appendChild(bar);

  /* 우: 미리보기 (넓은 화면에서 상시 표시, 좁으면 CSS로 숨김) */
  const right=document.createElement("div"); right.className="write-preview";

  function liveRefresh(){
    renderLeftInto(left);
    renderPreviewInto(right);
  }

  let writeBlockNo=0; // 섹션 구분 없이 전체 연속 번호
  pd.sections.forEach((sec,i)=>{
    const group=document.createElement("div"); group.className="write-group"; group.id="wsec-"+sec.id;
    const div=document.createElement("div"); div.className="write-divider";
    div.innerHTML=`<span class="wd-num">${i+1}</span><span class="wd-name">${esc(sec.name)}</span><span class="wd-spacer"></span>`;
    const loadBtn=document.createElement("button"); loadBtn.className="wd-icon"; loadBtn.innerHTML=ICONS.load; loadBtn.title="아이디어 불러오기";
    loadBtn.onclick=()=>loadSectionIdeas(sec);
    const createBtn=document.createElement("button"); createBtn.className="wd-icon wd-add"; createBtn.innerHTML=ICONS.plus+'<span>칸 블럭 추가</span>'; createBtn.title="칸 블럭 추가";
    createBtn.onclick=()=>addSceneBlock(sec);
    div.append(loadBtn, createBtn);
    group.appendChild(div);
    group.addEventListener("contextmenu", e=>{ e.preventDefault(); e.stopPropagation(); openSectionCtxMenu(e.clientX, e.clientY, sec); });
    const list=document.createElement("div"); list.className="write-blocklist"; list.dataset.sec=sec.id;
    let curGroupWrap=null, curGroupId=null;
    blocksOfSection(sec.id).forEach((bl)=>{
      const card=sceneBlockCard(bl, main, liveRefresh, ++writeBlockNo);
      const gid=bl.groupId||"";
      if(gid){
        if(gid!==curGroupId){ curGroupWrap=blockGroupWrap(gid, list); curGroupId=gid; }
        curGroupWrap.querySelector(".wg-body").appendChild(card);
      }else{
        curGroupWrap=null; curGroupId=null;
        list.appendChild(card);
      }
    });
    /* 2026-09-10: 칸을 모두 지운 섹션 블럭(그룹)도 빈 상자로 남겨서 [＋]로 다시 칸을 만들 수 있게 한다.
       (그룹 상자는 소속 블록을 그릴 때 만들어지므로, 블록이 없으면 이렇게 따로 그려줘야 한다) */
    const usedGids=new Set(blocksOfSection(sec.id).map(b=>b.groupId).filter(Boolean));
    (P.writeDoc.groups||[]).forEach(g=>{ if(g.sectionId===sec.id && !usedGids.has(g.id)) blockGroupWrap(g.id, list); });
    group.appendChild(list);
    setupBlockDnD(list, main);
    main.appendChild(group);
  });
  layout.appendChild(main);
  const resizer=document.createElement("div"); resizer.className="write-resizer"; resizer.title="드래그해서 폭 조절";
  layout.appendChild(resizer);
  setupPanelResizer(resizer, main);
  renderPreviewInto(right);
  layout.appendChild(right);
  const previewToggleBtn=document.createElement("button"); previewToggleBtn.className="panel-toggle preview-toggle"; previewToggleBtn.title="미리보기 접기/펼치기";
  previewToggleBtn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="15" y1="3" x2="15" y2="21"/></svg>';
  previewToggleBtn.onclick=()=>{ UICOL.preview=!UICOL.preview; saveUiCollapse(); applyUiCollapse(); };
  layout.appendChild(previewToggleBtn);
  requestAnimationFrame(()=>{ main.querySelectorAll(".sub-textarea").forEach(autoGrowTextarea); });

  if(writePlotPickerOpen) app.appendChild(writePlotPickerModal());
  /* 대사 추가 팝업 */
  if(writeDlgFor){
    const bl=(P.writeDoc.blocks||[]).find(b=>b.id===writeDlgFor);
    if(bl) app.appendChild(dialogueModal(bl));
    else writeDlgFor=null;
  }
}

/* ===== 플롯 아이디어 → 글쓰기 (2026-09-10 변경) =====
   예전에는 아이디어 하나가 장면 블록(칸) 하나가 됐지만, 이제는 아이디어 하나가 그룹(섹션 블럭) 하나가
   되고 그 안에 칸 블록을 여러 개 만들 수 있다. 그룹 머리의 [＋]로 칸을 계속 추가하면 된다.
   예전 방식으로 이미 불러와 둔 낱개 블록은 그대로 두고 건드리지 않는다. */

/* 이미 글쓰기로 불러온 아이디어 id 모음 — 예전 방식(블록의 fromIdea)과 새 방식(그룹의 fromIdea) 둘 다 */
function loadedIdeaIds(){
  const s=new Set();
  (P.writeDoc.blocks||[]).forEach(b=>{ if(b.fromIdea) s.add(b.fromIdea); });
  (P.writeDoc.groups||[]).forEach(g=>{ if(g.fromIdea) s.add(g.fromIdea); });
  return s;
}
/* 아이디어 하나 → 그룹(섹션 블럭) + 그 안의 빈 칸 블록 하나.
   칸 블록에는 fromIdea를 남기지 않는다 — 아이디어와의 연결은 그룹이 갖고 있고, 블록에 남기면
   "제목이 비면 아이디어 문구로 채우는" 보정(2356행)이 걸려 그룹 이름과 제목이 중복되기 때문. */
function createIdeaGroup(sec, ideaId){
  const gid=uid();
  P.writeDoc.groups=P.writeDoc.groups||[];
  P.writeDoc.groups.push({id:gid, name:plotIdeaText(ideaId)||"아이디어", fromIdea:ideaId, sectionId:sec.id});
  P.writeDoc.blocks.push({id:uid(), sectionId:sec.id, fromIdea:"", title:"", items:[], groupId:gid, backgrounds:[], characters:[]});
}
/* 그룹(섹션 블럭) 안에 칸 블록 하나 추가 — 같은 그룹 블록들이 목록에서 이어져 보여야 하므로
   그 그룹의 마지막 블록 바로 뒤에 끼워 넣는다(칸이 하나도 없으면 목록 끝에 붙인다). */
function addBlockToGroup(gid){
  const g=(P.writeDoc.groups||[]).find(x=>x.id===gid); if(!g) return;
  const blocks=P.writeDoc.blocks||[];
  let lastIdx=-1;
  blocks.forEach((b,i)=>{ if(b.groupId===gid) lastIdx=i; });
  const secId = lastIdx>=0 ? (blocks[lastIdx].sectionId||g.sectionId||"") : (g.sectionId||"");
  const nb={id:uid(), sectionId:secId, fromIdea:"", title:"", items:[], groupId:gid, backgrounds:[], characters:[]};
  if(lastIdx>=0) blocks.splice(lastIdx+1, 0, nb); else blocks.push(nb);
  P.writeDoc.blocks=blocks;
  writeFocusTitle=nb.id; save(); render();
}

/* [플롯 불러오기] — 플롯 고르기 팝업 (2026-11-05: 글쓰기와 플롯이 따로라 어느 플롯을 불러올지 고른다) */
let writePlotPickerOpen=false;
function writePlotPickerModal(){
  const overlay=document.createElement("div"); overlay.className="plot-modal-overlay center-content";
  const close=()=>{ writePlotPickerOpen=false; render(); };
  overlay.onclick=e=>{ if(e.target===overlay) close(); };
  const box=document.createElement("div"); box.className="plot-modal";
  const top=document.createElement("div"); top.className="plot-picker-top";
  const ttl=document.createElement("span"); ttl.className="plot-picker-title"; ttl.textContent="불러올 플롯 고르기";
  top.append(ttl, iconBtn(ICONS.close,"닫기",close));
  box.appendChild(top);
  const cur=activePlot();
  const plots=plotEntries();
  const list=document.createElement("div"); list.className="write-plot-pick-list";
  if(!plots.length){
    list.innerHTML='<p class="hint plot-empty">아직 만든 플롯이 없습니다. [플롯 생성]에서 플롯을 먼저 만들어 주세요.</p>';
  }
  plots.forEach(pl=>{
    const pd=plotDataOf(pl).plotDoc;
    const struct=PLOT_STRUCTURES[pd.structure];
    const secs=pd.sections||[];
    const ideas=secs.reduce((n,x)=>n+(x.ideaIds||[]).length,0);
    const b=document.createElement("button"); b.type="button";
    b.className="write-plot-pick"+(cur && cur.srcPlotId===pl.id?" current":"");
    b.innerHTML=`<div class="wpp-name">${esc(pl.name)}${cur && cur.srcPlotId===pl.id?' <em>불러온 플롯</em>':""}</div>
      <div class="wpp-sub">${pd.structure?esc(struct?struct.label:"사용자 구조"):"구조 없음"} · 섹션 ${secs.length} · 아이디어 ${ideas}</div>
      <div class="wpp-secs">${secs.length?secs.map(x=>esc(x.name)).join(" · "):"(아직 섹션이 없습니다)"}</div>`;
    b.onclick=()=>{
      const added=applyPlotToWriting(pl.id);
      writePlotPickerOpen=false; render();
      if(added>0) alert(`'${pl.name}'에서 ${added}개의 아이디어를 섹션 블럭으로 불러왔습니다.\n각 섹션 블럭 머리의 ＋ 버튼으로 그 안에 칸을 추가할 수 있습니다.`);
      else if(added===0) alert(`'${pl.name}'의 단계를 불러왔습니다.\n새로 불러올 아이디어는 없습니다. (플롯 생성에서 섹션에 아이디어를 배치하면 다시 불러올 수 있어요.)`);
    };
    list.appendChild(b);
  });
  box.appendChild(list);
  overlay.appendChild(box);
  return overlay;
}
/* 플롯 작성 화면의 [이 플롯으로 글쓰기] — 이 플롯을 불러온 글쓰기가 있으면 그것을, 없으면 새로 만들어 연다 */
function writeFromPlot(plotId){
  const src=P.plots.find(x=>x.id===plotId && x.kind==="plot"); if(!src) return;
  let w=writeEntries().find(x=>x.srcPlotId===plotId);
  if(w) selectPlot(w.id);
  else{
    w=newEntry("write", src.name);
    selectPlot(w.id);
    applyPlotToWriting(plotId);
  }
  writeEditOpen=true; forceTab("write"); render(); window.scrollTo(0,0);
}
/* 특정 플롯 단계(섹션)에 빈 장면 블록 하나 생성 */
function addSceneBlock(sec){
  const nb={id:uid(), sectionId:sec.id, fromIdea:"", title:"", items:[], groupId:"", backgrounds:[], characters:[]};
  /* 2026-09-16: 배열 맨 끝이 아니라 이 단계의 마지막 칸 바로 뒤에 넣는다(단계 순서대로 데이터 유지) */
  const blocks=P.writeDoc.blocks||(P.writeDoc.blocks=[]);
  let lastIdx=-1; blocks.forEach((b,i)=>{ if(b.sectionId===sec.id) lastIdx=i; });
  if(lastIdx>=0) blocks.splice(lastIdx+1, 0, nb); else blocks.push(nb);
  writeFocusTitle=nb.id; save(); render();
}
/* 특정 플롯 단계(섹션)의 배치 아이디어만 불러오기 */
function loadSectionIdeas(sec){
  const existing=loadedIdeaIds();
  let added=0;
  (sec.ideaIds||[]).forEach(id=>{
    if(existing.has(id)) return;
    createIdeaGroup(sec, id);
    existing.add(id); added++;
  });
  if(added){ save(); render(); }
  else alert("이 단계에 새로 불러올 아이디어가 없습니다.\n(위쪽 [플롯 불러오기]로 플롯을 불러오면 그 플롯에서 이 단계에 배치한 아이디어를 가져올 수 있어요.)");
}

/* 좌측 플롯 목록 렌더 (글자수/% 실시간 갱신용으로 분리) */
function renderLeftInto(left){
  left.innerHTML="";
  const counts=sectionCharCounts();
  const total=counts.total;
  const head=document.createElement("div"); head.className="wpl-head";
  head.innerHTML=`<span>플롯 단계</span><span class="wpl-total">${total}자</span>`;
  left.appendChild(head);
  (P.plotDoc.sections||[]).forEach((sec,i)=>{
    const cc=counts.bySection[sec.id]||0;
    const pct= total ? Math.round(cc/total*100) : 0;
    const item=document.createElement("div"); item.className="wpl-item";
    item.innerHTML=`<div class="wpl-name">${i+1}. ${esc(sec.name)}</div>
      <div class="wpl-meta"><span>${cc}자</span><span class="wpl-pct">${pct}%</span></div>
      <div class="wpl-bar"><div class="wpl-bar-fill" style="width:${pct}%"></div></div>`;
    item.onclick=()=>{ const el=document.getElementById("wsec-"+sec.id); if(el) el.scrollIntoView({behavior:"smooth", block:"start"}); };
    /* 섹션에 속한 장면 블록(아이디어)을 순서대로 표시 */
    const blocks=blocksOfSection(sec.id);
    if(blocks.length){
      const bl=document.createElement("div"); bl.className="wpl-blocks";
      blocks.forEach((b,bi)=>{
        let label=(b.title&&b.title.trim())||"";
        if(!label){ const idea=b.fromIdea?findIdea(b.fromIdea):null; label=idea?(idea.text||""):""; }
        if(!label) label=blockFirstText(b)||"(빈 블록)";
        const li=document.createElement("div"); li.className="wpl-block"; li.textContent=`${bi+1}. ${label}`; li.title=label;
        li.onclick=(e)=>{ e.stopPropagation(); const el=document.getElementById("wblk-"+b.id); if(el) el.scrollIntoView({behavior:"smooth", block:"center"}); };
        bl.appendChild(li);
      });
      item.appendChild(bl);
    }
    left.appendChild(item);
  });
  /* 플롯 단계(섹션) 추가 */
  const addSec=document.createElement("button"); addSec.className="wpl-add-section"; addSec.textContent="＋ 플롯 단계 추가";
  addSec.onclick=()=>{
    const name=prompt("새 플롯 단계 이름:","새 단계"); if(name===null)return;
    P.plotDoc.sections.push({id:uid(), name:name||"새 단계", desc:"", ideaIds:[]}); save(); render();
  };
  left.appendChild(addSec);
}
/* 블록의 첫 텍스트(본문/대사) 미리보기용 */
function blockFirstText(bl){
  const it=(bl.items||[]).find(x=>(x.text||"").trim());
  return it? it.text.trim() : "";
}

/* contenteditable 요소의 내용을 전체 선택 */
function selectAllEditable(el){
  try{
    const r=document.createRange(); r.selectNodeContents(el);
    const sel=window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
  }catch(e){}
}
/* textarea 높이를 내용에 맞춰 자동 조절 (빈 여백 제거) */
function autoGrowTextarea(ta){
  ta.style.height="auto";
  ta.style.height=ta.scrollHeight+"px";
}
/* 앱 전체의 모든 textarea에 자동 높이 조절 적용 — 타이핑할 때마다(위임 리스너) 자동 실행됨.
   화면이 새로 그려질 때(저장된 긴 글 표시)의 초기 크기 맞춤은 render()에서 별도로 처리 */
document.addEventListener("input", e=>{
  if(e.target.tagName==="TEXTAREA") autoGrowTextarea(e.target);
});
/* 원래 <input type=text>였다가 줄바꿈 가능한 textarea(.ta-line)로 바꾼 항목들은 한 줄 입력창처럼
   동작해야 하므로, Enter 키로 줄바꿈이 생기지 않도록 막음 */
document.addEventListener("keydown", e=>{
  if(e.key==="Enter" && e.target.classList && e.target.classList.contains("ta-line")) e.preventDefault();
});

/* 여러 본문 블록을 하나의 그룹 상자로 묶어 보여주는 래퍼 생성 */
function blockGroupWrap(gid, list){
  const wrap=document.createElement("div"); wrap.className="write-blockgroup"; wrap.dataset.group=gid;
  const g=(P.writeDoc.groups||[]).find(x=>x.id===gid);
  const head=document.createElement("div"); head.className="wg-head";
  const title=document.createElement("span"); title.className="wg-title"; title.textContent=(g&&g.name)||"그룹";
  const actions=document.createElement("div"); actions.className="wg-actions";
  const renameBtn=document.createElement("button"); renameBtn.title="그룹 이름 변경"; renameBtn.innerHTML=ICONS.edit;
  renameBtn.onclick=()=>{
    const nm=prompt("그룹 이름:", (g&&g.name)||"그룹"); if(nm===null||!nm.trim()) return;
    if(g) g.name=nm.trim(); save(); render();
  };
  const ungroupBtn=document.createElement("button"); ungroupBtn.title="그룹 해제"; ungroupBtn.innerHTML=ICONS.ungroup;
  ungroupBtn.onclick=()=>ungroupBlocks(gid);
  /* 2026-09-10: 이 섹션 블럭 안에 칸 블록을 바로 추가 */
  const addBtn=document.createElement("button"); addBtn.className="wg-add"; addBtn.title="이 아이디어에서 칸 블럭 추가"; addBtn.innerHTML=ICONS.plus+'<span>칸 블럭 추가</span>';
  addBtn.onclick=()=>addBlockToGroup(gid);
  /* 2026-09-11: 아이디어(섹션 블럭) 통째로 삭제 — 안에 든 칸 블록도 함께 지운다 */
  const delBtn=document.createElement("button"); delBtn.className="wg-del"; delBtn.title="이 아이디어 삭제(칸 블록 포함)"; delBtn.innerHTML=ICONS.trash;
  delBtn.onclick=()=>deleteBlockGroup(gid);
  actions.append(addBtn, renameBtn, ungroupBtn, delBtn);
  head.append(title, actions);
  const body=document.createElement("div"); body.className="wg-body";
  /* 2026-09-11: 그룹 밖 칸 블록을 이 안으로 끌어다 넣을 수 있게 하는 드롭존.
     stopPropagation으로 바깥 목록(.write-blocklist) 핸들러가 다시 꺼내가지 않도록 막는다. */
  body.addEventListener("dragover", e=>{
    const dragging=document.querySelector(".scene-block.dragging");
    if(!dragging) return;
    e.preventDefault(); e.stopPropagation();
    wrap.classList.add("wg-drop");
    const after=getDragAfterEl(body, e.clientY, ".scene-block:not(.dragging)");
    if(after==null) body.appendChild(dragging);
    else body.insertBefore(dragging, after);
  });
  body.addEventListener("dragleave", e=>{
    if(!body.contains(e.relatedTarget)) wrap.classList.remove("wg-drop");
  });
  body.addEventListener("drop", e=>{
    if(!document.querySelector(".scene-block.dragging")) return;
    e.preventDefault(); e.stopPropagation();
    wrap.classList.remove("wg-drop");
    const main=list.closest(".write-main")||document.querySelector(".write-main");
    if(main) commitWriteBlockOrder(main);
  });
  wrap.append(head, body);
  list.appendChild(wrap);
  return wrap;
}
/* 선택된 본문 블록들을 하나의 그룹으로 묶기 */
/* 2026-11-12: 선택한 칸 → 새 글쓰기 카드. 칸은 복사본(새 id)이고 지금 글쓰기는 그대로 둔다.
   칸이 속한 단계(섹션)와 섹션 블럭(그룹)만 함께 옮겨 같은 모양을 유지한다. 콘티 그림은 R2에 새로 복제해서
   한쪽에서 다시 그리거나 지워도 다른 쪽 그림이 사라지지 않게 한다(복제에 실패한 그림은 빼고 알려준다). */
async function saveSelectionAsNewWriting(){
  const sel=allWriteBlocksOrdered().filter(b=>writeSelectedIds.has(b.id));
  if(!sel.length) return;
  const cur=activePlot();
  const n=nextEntryNo("write","글쓰기");
  const name=prompt(`선택한 칸 ${sel.length}개를 새 글쓰기로 저장합니다.\n새 글쓰기 이름:`, cur?`${cur.name} (선택)`:`글쓰기 ${n}`);
  if(name===null) return;
  const secIds=new Set(sel.map(b=>b.sectionId)), grpIds=new Set(sel.map(b=>b.groupId).filter(Boolean));
  const pd=deepCopy(P.plotDoc||fillPlotDoc(null));
  pd.sections=(pd.sections||[]).filter(s=>secIds.has(s.id));
  if(!pd.sections.length) pd.sections=[{id:uid(), name:"본문", desc:"", ideaIds:[]}];
  const groups=((P.writeDoc&&P.writeDoc.groups)||[]).filter(g=>grpIds.has(g.id)).map(deepCopy);
  const blocks=sel.map(b=>{ const c=deepCopy(b); c.id=uid(); (c.items||[]).forEach(it=>{ it.id=uid(); }); return c; });
  let lost=0;
  for(const c of blocks){
    if(c.storyboard && c.storyboard.key){
      const key=await duplicateStoryboardImage(c.storyboard.key);
      if(key) c.storyboard={key, size:c.storyboard.size}; else { c.storyboard=null; lost++; }
    }
  }
  const e={id:uid(), name:name.trim()||`글쓰기 ${n}`, kind:"write", srcPlotId:cur?(cur.srcPlotId||""):"",
    plotDoc:fillPlotDoc(pd), writeDoc:fillWriteDoc({blocks, groups})};
  ensurePlots(P);
  P.plots.push(e);
  writeSelectMode=false; writeSelectedIds.clear(); writeSelAnchor=null;
  save();
  const msg=`'${e.name}' 글쓰기로 저장했습니다. (칸 ${blocks.length}개)`+(lost?`\n콘티 그림 ${lost}개는 복사하지 못해 빠졌습니다.`:"")+"\n\n새 글쓰기를 지금 열까요?";
  if(confirm(msg)){ selectPlot(e.id); writeEditOpen=true; }
  render(); window.scrollTo(0,0);
}
function groupSelectedBlocks(){
  if(writeSelectedIds.size<2) return;
  const name=prompt("그룹 이름:", "그룹"); if(name===null) return;
  const gid=uid();
  P.writeDoc.groups=P.writeDoc.groups||[];
  P.writeDoc.groups.push({id:gid, name:name.trim()||"그룹"});
  const selected=new Set(writeSelectedIds);
  /* 선택된 블록들이 목록에서 서로 붙어 보이도록, 첫 선택 블록 위치로 나머지를 모아온다 */
  const blocks=P.writeDoc.blocks||[];
  const picked=blocks.filter(b=>selected.has(b.id));
  const rest=blocks.filter(b=>!selected.has(b.id));
  const firstIdx=blocks.findIndex(b=>selected.has(b.id));
  picked.forEach(b=>{ b.groupId=gid; });
  const insertAt=Math.min(firstIdx, rest.length);
  rest.splice(insertAt, 0, ...picked);
  P.writeDoc.blocks=rest;
  writeSelectedIds.clear(); writeSelectMode=false;
  save(); render();
}
/* 아이디어(섹션 블럭) 삭제 — 그룹과 그 안의 칸 블록을 모두 지운다.
   플롯 생성 탭의 아이디어 자체는 그대로 남으므로, [플롯 불러오기]로 다시 가져올 수 있다. */
function deleteBlockGroup(gid){
  const g=(P.writeDoc.groups||[]).find(x=>x.id===gid);
  const cnt=(P.writeDoc.blocks||[]).filter(b=>b.groupId===gid).length;
  const name=(g&&g.name)||"아이디어";
  const msg=cnt
    ? `"${name}"를 삭제할까요?\n안에 있는 칸 블록 ${cnt}개도 함께 지워집니다.`
    : `"${name}"를 삭제할까요?`;
  if(!confirm(msg)) return;
  P.writeDoc.blocks=(P.writeDoc.blocks||[]).filter(b=>b.groupId!==gid);
  P.writeDoc.groups=(P.writeDoc.groups||[]).filter(x=>x.id!==gid);
  save(); render();
}
/* 그룹 해제 (그룹 자체 삭제, 소속 블록은 그대로 남음) */
function ungroupBlocks(gid){
  (P.writeDoc.blocks||[]).forEach(b=>{ if(b.groupId===gid) b.groupId=""; });
  P.writeDoc.groups=(P.writeDoc.groups||[]).filter(g=>g.id!==gid);
  save(); render();
}

/* 장면 블록 카드 */
function sceneBlockCard(bl, main, liveRefresh, num){
  const d=document.createElement("div"); d.className="scene-block"+(writeSelectedIds.has(bl.id)?" selected":""); d.dataset.id=bl.id; d.id="wblk-"+bl.id; d.draggable=false;
  d.addEventListener("contextmenu", e=>{ e.preventDefault(); e.stopPropagation(); openBlockCtxMenu(e.clientX, e.clientY, bl); });
  /* 블록 왼쪽 컬러 바 — 같은 플롯 단계(섹션)에 속한 블록은 모두 같은 색 */
  d.style.borderLeftColor=getSectionColor(bl.sectionId);
  const head=document.createElement("div"); head.className="scene-head";
  const handle=document.createElement("span"); handle.className="scene-handle"; handle.innerHTML=ICONS.grip; handle.title="드래그해서 블록 이동";
  const numEl=document.createElement("span"); numEl.className="scene-num"; numEl.textContent=(num!=null?num:"");
  handle.addEventListener("mousedown", ()=>{ d.draggable=true; });
  d.addEventListener("dragstart", e=>{
    if(!d.draggable) return;
    dndDropHandled=false;
    e.dataTransfer.effectAllowed="move";
    setTimeout(()=>d.classList.add("dragging"),0);
  });
  d.addEventListener("dragend", ()=>{
    d.draggable=false; d.classList.remove("dragging");
    if(!dndDropHandled && main && main.isConnected) commitWriteBlockOrder(main);
  });
  /* 플롯/제목 — 헤더 한 줄에 배치. 길면 이 칸만 줄바꿈되어 늘어나고, 핸들·번호·버튼은 위치 고정.
     기본은 잠금(읽기전용), 텍스트를 클릭하면 바로 편집 */
  const titleEl=document.createElement("div"); titleEl.className="scene-title"; titleEl.contentEditable="false";
  titleEl.spellcheck=false; titleEl.dataset.ph="플롯 / 제목 (클릭해서 편집)";
  titleEl.textContent=bl.title||"";
  titleEl.oninput=()=>{ bl.title=titleEl.textContent; save(); liveRefresh&&liveRefresh(); };
  titleEl.addEventListener("blur", ()=>{ titleEl.contentEditable="false"; });
  titleEl.addEventListener("click", ()=>{ if(titleEl.contentEditable!=="true"){ titleEl.contentEditable="true"; titleEl.focus(); selectAllEditable(titleEl); } });
  const bgBtn=document.createElement("button"); bgBtn.className="scene-tagbtn"; bgBtn.innerHTML=ICONS.plus+" 배경"; bgBtn.title="배경 메모 추가";
  bgBtn.onclick=e=>{ e.stopPropagation(); const nm=prompt("배경 메모:"); if(nm&&nm.trim()){ bl.backgrounds=bl.backgrounds||[]; bl.backgrounds.push(nm.trim()); save(); render(); } };
  const charBtn=document.createElement("button"); charBtn.className="scene-tagbtn"; charBtn.innerHTML=ICONS.plus+" 캐릭터"; charBtn.title="캐릭터 추가";
  charBtn.onclick=e=>{ e.stopPropagation(); openCharacterPicker(charBtn, bl); };
  const delBtn=document.createElement("button"); delBtn.className="scene-del-btn"; delBtn.innerHTML=ICONS.close; delBtn.title="블록 삭제";
  delBtn.onclick=()=>{ if(!confirm("이 장면 블록을 삭제할까요?"))return; P.writeDoc.blocks=P.writeDoc.blocks.filter(x=>x.id!==bl.id); save(); render(); };
  if(writeSelectMode){
    const chk=document.createElement("input"); chk.type="checkbox"; chk.className="scene-select-chk";
    chk.title="선택 (Shift+클릭: 마지막으로 누른 칸부터 여기까지 한꺼번에)"; chk.checked=writeSelectedIds.has(bl.id);
    chk.onclick=e=>{ e.stopPropagation(); writeToggleSelect(bl.id, chk.checked, e.shiftKey); };
    head.appendChild(chk);
    /* 2026-11-12: 선택 모드에서는 칸의 빈 곳을 눌러도 선택/해제(입력칸·버튼은 제외) — Shift를 누르면 범위 선택 */
    d.addEventListener("click", e=>{
      if(!writeSelectMode) return;
      if(e.target.closest("input,textarea,button,select,a,[contenteditable='true'],.dlg-text,.scene-title")) return;
      if(e.shiftKey){ e.preventDefault(); const s=window.getSelection&&window.getSelection(); if(s) s.removeAllRanges(); }
      writeToggleSelect(bl.id, !writeSelectedIds.has(bl.id), e.shiftKey);
    });
  }
  /* 2026-09-11: 섹션 블럭(그룹)에 속한 칸은 그룹 머리에 이미 플롯(아이디어) 제목이 있으므로
     칸 안의 "플롯 / 제목" 칸을 두지 않는다. 그룹 밖 낱개 칸 블록은 그대로 제목을 쓴다. */
  const inGroup=!!(bl.groupId && (P.writeDoc.groups||[]).some(g=>g.id===bl.groupId));
  if(inGroup){
    /* 제목 자리에 배경/캐릭터 메모를 표시 (2026-09-11) */
    const spacer=document.createElement("div"); spacer.className="scene-title-spacer";
    const mr=sceneMetaRow(bl); if(mr) spacer.appendChild(mr);
    head.append(handle, numEl, spacer, bgBtn, charBtn, delBtn);
  }else{
    head.append(handle, numEl, titleEl, bgBtn, charBtn, delBtn);
  }
  /* 2026-11-12: [칸 자르기·합치기] 켜짐 — 같은 단계에서 바로 위 칸이 있으면 [위 칸과 합치기] */
  if(writeCutMode){
    const secBlocks=blocksOfSection(bl.sectionId), prev=secBlocks[secBlocks.indexOf(bl)-1];
    if(prev){
      const mg=document.createElement("button"); mg.type="button"; mg.className="rv-act rv-merge-btn";
      mg.innerHTML=ICONS.group+" 합치기"; mg.title="위 칸과 합치기 — 이 칸의 지문/대사를 바로 위 칸 끝에 붙이고 이 칸은 없앱니다";
      mg.onclick=e=>{ e.stopPropagation(); mergeWriteBlockUp(prev, bl); };
      head.insertBefore(mg, delBtn);
    }
  }
  d.appendChild(head);
  if(bl.id===writeFocusTitle){
    writeFocusTitle=null;
    setTimeout(()=>{
      if(!inGroup){ titleEl.contentEditable="true"; titleEl.focus(); selectAllEditable(titleEl); }
      if(d.scrollIntoView) d.scrollIntoView({behavior:"smooth", block:"center"});
    },0);
  }

  /* 배경/캐릭터 메모 — 그룹 밖 칸 블록은 예전처럼 제목 아래 줄에 표시
     (그룹 안 칸 블록은 위에서 제목 자리에 이미 넣었다) */
  if(!inGroup){
    const metaRow=sceneMetaRow(bl);
    if(metaRow) d.appendChild(metaRow);
  }

  /* 하위 블록(본문/대사) */
  const itemsEl=document.createElement("div"); itemsEl.className="scene-items"; itemsEl.dataset.block=bl.id;
  (bl.items||[]).forEach((it,k)=>{
    /* 2026-11-12: [칸 자르기] 켜짐 — 지문/대사 사이의 가위 선을 누르면 그 아래 줄들이 새 칸으로 나뉜다 */
    if(writeCutMode && k>0) itemsEl.appendChild(writeCutLine(bl, k));
    itemsEl.appendChild(subBlockEl(bl, it, liveRefresh, main));
  });
  setupItemDnD(itemsEl, main);
  d.appendChild(itemsEl);
  /* 2026-09-16: 지문·대사를 다른 칸으로 옮길 때 — 대상 칸의 지문/대사 목록 위가 아니라
     칸 머리(제목줄)나 빈 칸 위에 놓아도 그 칸으로 들어가게 칸 전체를 드롭존으로 쓴다. */
  d.addEventListener("dragover", e=>{
    const dragging=document.querySelector(".sub-block.dragging");
    if(!dragging) return;
    e.preventDefault();
    if(itemsEl.contains(e.target)) return;   // 목록 위는 setupItemDnD가 처리
    const r=itemsEl.getBoundingClientRect();
    const top=itemsEl.children.length ? r.top : d.getBoundingClientRect().bottom;
    if(e.clientY<top){ if(itemsEl.firstChild!==dragging) itemsEl.insertBefore(dragging, itemsEl.firstChild); }
    else if(itemsEl.lastChild!==dragging) itemsEl.appendChild(dragging);
  });
  d.addEventListener("drop", e=>{
    if(!document.querySelector(".sub-block.dragging") || itemsEl.contains(e.target)) return;
    e.preventDefault();
    commitWriteItemOrder(main);
  });
  renderAppliedMemoBlock(d,"write",bl.id);

  /* 본문 블록 아래 점선 추가 버튼 — 본문/대사 추가를 한 행에 5:5로 배치 */
  const addRow=document.createElement("div"); addRow.className="scene-dashed-row";
  const addTextDashed=document.createElement("button"); addTextDashed.type="button"; addTextDashed.className="scene-dashed-add";
  addTextDashed.innerHTML=ICONS.plus+" 지문추가"; addTextDashed.title="지문 추가";
  addTextDashed.onclick=()=>{ bl.items=bl.items||[]; bl.items.push({id:uid(), type:"text", char:"", text:""}); save(); render(); };
  const addDlgDashed=document.createElement("button"); addDlgDashed.type="button"; addDlgDashed.className="scene-dashed-add";
  addDlgDashed.innerHTML=ICONS.plus+" 대사추가"; addDlgDashed.title="대사 추가";
  addDlgDashed.onclick=()=>{ writeDlgFor=bl.id; render(); };
  addRow.append(addTextDashed, addDlgDashed);
  d.appendChild(addRow);
  return d;
}
/* [칸 자르기] 가위 선 — 누르면 bl의 k번째 줄부터를 새 칸으로 떼어 바로 뒤에 넣는다.
   새 칸은 같은 단계·섹션 블럭에 들어가고 배경/캐릭터 메모를 그대로 물려받는다(콘티 그림은 앞 칸에 남음). */
function writeCutLine(bl, k){
  const cut=document.createElement("button"); cut.type="button"; cut.className="rv-cut-line"; cut.title="여기서 칸을 둘로 자릅니다";
  cut.innerHTML=`<span>${ICONS.cut} 여기서 자르기</span>`;
  cut.onclick=e=>{
    e.stopPropagation();
    const items=bl.items||[];
    const nb={id:uid(), sectionId:bl.sectionId, fromIdea:"", title:"", items:items.slice(k), groupId:bl.groupId||"",
      backgrounds:(bl.backgrounds||[]).slice(), characters:(bl.characters||[]).slice(), storyboard:null};
    bl.items=items.slice(0,k);
    const at=P.writeDoc.blocks.indexOf(bl);
    P.writeDoc.blocks.splice(at+1, 0, nb);
    save(); render();
  };
  return cut;
}
/* [위 칸과 합치기] — bl의 줄들을 prev 끝에 붙이고 bl을 없앤다. 배경/캐릭터 메모는 겹치지 않게 합치고,
   콘티 그림은 위 칸 것을 쓰되 위 칸에 없으면 아래 칸 것을 가져온다. */
function mergeWriteBlockUp(prev, bl){
  prev.items=(prev.items||[]).concat(bl.items||[]);
  const uniq=(a,b)=>{ const out=(a||[]).slice(); (b||[]).forEach(x=>{ if(out.indexOf(x)<0) out.push(x); }); return out; };
  prev.backgrounds=uniq(prev.backgrounds, bl.backgrounds);
  prev.characters=uniq(prev.characters, bl.characters);
  if(!(prev.storyboard && prev.storyboard.key) && bl.storyboard && bl.storyboard.key) prev.storyboard=bl.storyboard;
  P.writeDoc.blocks=P.writeDoc.blocks.filter(x=>x.id!==bl.id);
  save(); render();
}
/* 배경/캐릭터 메모 줄 — 내용이 없으면 null */
function sceneMetaRow(bl){
  if(!((bl.backgrounds&&bl.backgrounds.length) || (bl.characters&&bl.characters.length))) return null;
  const row=document.createElement("div"); row.className="scene-meta-row";
  const bgCol=metaCol("배경", bl.backgrounds, i=>{ bl.backgrounds.splice(i,1); save(); render(); });
  const charCol=metaCol("캐릭터", bl.characters, i=>{ bl.characters.splice(i,1); save(); render(); });
  row.append(bgCol||document.createElement("div"), charCol||document.createElement("div"));
  return row;
}
/* 배경/캐릭터 열 하나 — "라벨: 이름1, 이름2" 형식, 항목마다 x로 개별 삭제 */
function metaCol(label, list, onRemoveAt){
  if(!list || !list.length) return null;
  const col=document.createElement("div"); col.className="scene-meta-col";
  const lbl=document.createElement("span"); lbl.className="scene-meta-label"; lbl.textContent=label+": ";
  col.appendChild(lbl);
  list.forEach((name,i)=>{
    if(i>0){ const comma=document.createElement("span"); comma.className="scene-meta-comma"; comma.textContent=", "; col.appendChild(comma); }
    const item=document.createElement("span"); item.className="scene-meta-item";
    const txt=document.createElement("span"); txt.textContent=name; item.appendChild(txt);
    const xBtn=document.createElement("button"); xBtn.type="button"; xBtn.className="chip-x"; xBtn.innerHTML=ICONS.close; xBtn.title="삭제";
    xBtn.onclick=e=>{ e.stopPropagation(); onRemoveAt(i); };
    item.appendChild(xBtn);
    col.appendChild(item);
  });
  return col;
}
/* ===== 2026-11-15: 글쓰기에서 바로 등록하는 캐릭터 이름 =====
   캐릭터 설정에 없는 인물(행인, 선생님 등)도 대사 블럭에서 이름을 한 번 등록하면 작품에 저장되어(P.writeCharNames)
   다음부터 대사 추가 · 대사 인물 바꾸기 · 칸의 [+캐릭터]에서 목록으로 고를 수 있다. 캐릭터 설정의 인물이 먼저 나온다. */
function writeCharChoices(){
  const out=[], seen=new Set();
  (P.characters||[]).forEach(c=>{ const n=(c.name||"").trim(); if(n && !seen.has(n)){ seen.add(n); out.push({name:n, role:c.role||"", fromSettings:true}); } });
  (Array.isArray(P.writeCharNames)?P.writeCharNames:[]).forEach(n=>{ n=(n||"").trim(); if(n && !seen.has(n)){ seen.add(n); out.push({name:n, fromSettings:false}); } });
  return out;
}
function registerWriteCharName(name){
  name=(name||"").trim(); if(!name) return "";
  if(writeCharChoices().some(c=>c.name===name)) return name;
  if(!Array.isArray(P.writeCharNames)) P.writeCharNames=[];
  P.writeCharNames.push(name);
  return name;
}
function unregisterWriteCharName(name){
  if(!Array.isArray(P.writeCharNames)) return;
  P.writeCharNames=P.writeCharNames.filter(n=>n!==name);
}
/* 대사 인물 고르기 메뉴 — 목록 + [새 이름 등록] (+ 글쓰기에서 등록한 이름은 목록에서 빼기) */
function openWriteCharMenu(x, y, current, onPick){
  const m=document.getElementById("ctxMenu"); if(!m) return;
  const draw=()=>{
    m.innerHTML="";
    const list=writeCharChoices();
    list.forEach(c=>{
      const row=document.createElement("div"); row.className="wchar-row";
      const b=document.createElement("button"); b.className="wchar-pick"+(c.name===current?" on":"");
      b.innerHTML=esc(c.name)+(c.fromSettings?(c.role?` <span class="wchar-sub">${esc(c.role)}</span>`:""):` <span class="wchar-sub">글쓰기 등록</span>`);
      b.onclick=()=>{ hideCtxMenu(); onPick(c.name); };
      row.appendChild(b);
      if(!c.fromSettings){
        const x2=document.createElement("button"); x2.className="wchar-del"; x2.innerHTML=ICONS.close; x2.title="목록에서 빼기 (이미 쓴 대사는 그대로)";
        x2.onclick=e=>{ e.stopPropagation(); unregisterWriteCharName(c.name); save(); draw(); };
        row.appendChild(x2);
      }
      m.appendChild(row);
    });
    const none=document.createElement("button"); none.textContent="(미지정)"; none.onclick=()=>{ hideCtxMenu(); onPick(""); };
    m.appendChild(none);
    m.appendChild(document.createElement("hr"));
    const add=document.createElement("button"); add.innerHTML=ICONS.plus+" 새 이름 등록";
    add.onclick=()=>{ hideCtxMenu(); const nm=prompt("등록할 캐릭터 이름 (다음부터 목록에서 고를 수 있습니다):"); const v=registerWriteCharName(nm); if(v){ save(); onPick(v); } };
    m.appendChild(add);
    m.hidden=false;
    const vw=window.innerWidth, vh=window.innerHeight;
    m.style.left=Math.min(x, vw-210)+"px";
    m.style.top=Math.max(8, Math.min(y, vh-((list.length+3)*36+20)))+"px";
  };
  draw();
}
/* [+캐릭터] 버튼 — 캐릭터 설정에 등록된 인물 + 글쓰기에서 등록한 이름 드롭다운(+직접입력) */
function openCharacterPicker(btn, bl){
  const m=document.getElementById("ctxMenu"); if(!m) return;
  m.innerHTML="";
  const names=writeCharChoices().map(c=>c.name);
  names.forEach(name=>{
    const b=document.createElement("button"); b.textContent=name;
    b.onclick=()=>{ hideCtxMenu(); bl.characters=bl.characters||[]; if(!bl.characters.includes(name)) bl.characters.push(name); save(); render(); };
    m.appendChild(b);
  });
  if(names.length){ const hr=document.createElement("hr"); m.appendChild(hr); }
  const custom=document.createElement("button"); custom.innerHTML=ICONS.edit+" 직접 입력";
  custom.onclick=()=>{ hideCtxMenu(); const nm=registerWriteCharName(prompt("캐릭터 이름 (다음부터 목록에서 고를 수 있습니다):")); if(nm){ bl.characters=bl.characters||[]; if(!bl.characters.includes(nm)) bl.characters.push(nm); save(); render(); } };
  m.appendChild(custom);
  m.hidden=false;
  const rect=btn.getBoundingClientRect();
  const vw=window.innerWidth, vh=window.innerHeight;
  m.style.left=Math.min(rect.left, vw-190)+"px";
  m.style.top=Math.min(rect.bottom+4, vh-((names.length+1)*36+20))+"px";
}

/* 하위 블록 하나 (본문 type=text / 대사 type=line) */
/* 장면 블록 우클릭 메뉴 */
function openBlockCtxMenu(x, y, bl){
  const m=document.getElementById("ctxMenu"); if(!m) return;
  ctxMenuTargetBlock=bl;
  const items=[];
  items.push(["수정",ICONS.edit,()=>{ writeFocusTitle=bl.id; render(); }]);
  items.push(["지문 추가",ICONS.plus,()=>{ bl.items=bl.items||[]; bl.items.push({id:uid(), type:"text", char:"", text:""}); save(); render(); }]);
  items.push(["대사 추가",ICONS.chat,()=>{ writeDlgFor=bl.id; render(); }]);
  if(writeSelectMode && writeSelectedIds.size>=2 && writeSelectedIds.has(bl.id)){
    items.push(["그룹으로 묶기",ICONS.group,groupSelectedBlocks]);
  }
  if(bl.groupId){
    items.push(["그룹 해제",ICONS.ungroup,()=>ungroupBlocks(bl.groupId)]);
  }
  items.push(["삭제",ICONS.trash,()=>{ if(!confirm("이 장면 블록을 삭제할까요?"))return; P.writeDoc.blocks=P.writeDoc.blocks.filter(b=>b.id!==bl.id); save(); render(); },"danger"]);
  m.innerHTML="";
  items.forEach(([label,icon,fn,cls])=>{
    const b=document.createElement("button"); if(cls) b.className=cls;
    b.innerHTML=icon+" "+label;
    b.onclick=()=>{ hideCtxMenu(); fn(); };
    m.appendChild(b);
  });
  m.hidden=false;
  const vw=window.innerWidth, vh=window.innerHeight;
  m.style.left=Math.min(x, vw-190)+"px";
  m.style.top=Math.min(y, vh-(items.length*36+20))+"px";
}
/* 플롯 단계(섹션) 빈 여백 우클릭 메뉴 — 아이디어 불러오기 / 블럭 생성 */
function openSectionCtxMenu(x, y, sec){
  const m=document.getElementById("ctxMenu"); if(!m) return;
  const items=[
    ["아이디어 불러오기",ICONS.load,()=>loadSectionIdeas(sec)],
    ["블럭 생성",ICONS.plus,()=>addSceneBlock(sec)]
  ];
  m.innerHTML="";
  items.forEach(([label,icon,fn])=>{
    const b=document.createElement("button");
    b.innerHTML=icon+" "+label;
    b.onclick=()=>{ hideCtxMenu(); fn(); };
    m.appendChild(b);
  });
  m.hidden=false;
  const vw=window.innerWidth, vh=window.innerHeight;
  m.style.left=Math.min(x, vw-190)+"px";
  m.style.top=Math.min(y, vh-(items.length*36+20))+"px";
}
/* 본문(지문) 블록 우클릭 메뉴 — 분기 만들기 / 분기 블럭 추가
   - 아직 분기가 없으면 [분기 만들기] (누르면 절반 크기 본문 블록 2개를 2열로 생성)
   - 이미 분기된 블록이면 [분기 블럭 추가]만 표시 (분기 나누기는 한 번만) */
function openTextBlockCtxMenu(x, y, bl, it){
  const m=document.getElementById("ctxMenu"); if(!m) return;
  ctxMenuTargetBlock=bl;
  const items=[];
  items.push(["수정",ICONS.edit,()=>{ writeFocusTitle=bl.id; render(); }]);
  items.push(["지문 추가",ICONS.plus,()=>{ bl.items=bl.items||[]; bl.items.push({id:uid(), type:"text", char:"", text:""}); save(); render(); }]);
  items.push(["대사 추가",ICONS.chat,()=>{ writeDlgFor=bl.id; render(); }]);
  const hasBranches=!!(it.branches && it.branches.length);
  if(!hasBranches){
    items.push(["분기 만들기",ICONS.plus,()=>{
      it.branches=[{id:uid(), text:""},{id:uid(), text:""}];
      save(); render();
    }]);
  }else{
    items.push(["분기 블럭 추가",ICONS.plus,()=>{
      /* 한 줄(2개)씩 생성 */
      it.branches.push({id:uid(), text:""},{id:uid(), text:""});
      save(); render();
    }]);
  }
  if(writeSelectMode && writeSelectedIds.size>=2 && writeSelectedIds.has(bl.id)){
    items.push(["그룹으로 묶기",ICONS.group,groupSelectedBlocks]);
  }
  if(bl.groupId){
    items.push(["그룹 해제",ICONS.ungroup,()=>ungroupBlocks(bl.groupId)]);
  }
  items.push(["삭제",ICONS.trash,()=>{ if(!confirm("이 장면 블록을 삭제할까요?"))return; P.writeDoc.blocks=P.writeDoc.blocks.filter(b=>b.id!==bl.id); save(); render(); },"danger"]);
  m.innerHTML="";
  items.forEach(([label,icon,fn,cls])=>{
    const b=document.createElement("button"); if(cls) b.className=cls;
    b.innerHTML=icon+" "+label;
    b.onclick=()=>{ hideCtxMenu(); fn(); };
    m.appendChild(b);
  });
  m.hidden=false;
  const vw=window.innerWidth, vh=window.innerHeight;
  m.style.left=Math.min(x, vw-190)+"px";
  m.style.top=Math.min(y, vh-(items.length*36+20))+"px";
}
/* 대사 블록 우클릭 메뉴 — 텍스트는 클릭으로 바로 편집하므로 "수정" 항목은 없음 */
function openLineBlockCtxMenu(x, y, bl){
  const m=document.getElementById("ctxMenu"); if(!m) return;
  ctxMenuTargetBlock=bl;
  const items=[];
  items.push(["지문 추가",ICONS.plus,()=>{ bl.items=bl.items||[]; bl.items.push({id:uid(), type:"text", char:"", text:""}); save(); render(); }]);
  items.push(["대사 추가",ICONS.chat,()=>{ writeDlgFor=bl.id; render(); }]);
  if(writeSelectMode && writeSelectedIds.size>=2 && writeSelectedIds.has(bl.id)){
    items.push(["그룹으로 묶기",ICONS.group,groupSelectedBlocks]);
  }
  if(bl.groupId){
    items.push(["그룹 해제",ICONS.ungroup,()=>ungroupBlocks(bl.groupId)]);
  }
  items.push(["삭제",ICONS.trash,()=>{ if(!confirm("이 장면 블록을 삭제할까요?"))return; P.writeDoc.blocks=P.writeDoc.blocks.filter(b=>b.id!==bl.id); save(); render(); },"danger"]);
  m.innerHTML="";
  items.forEach(([label,icon,fn,cls])=>{
    const b=document.createElement("button"); if(cls) b.className=cls;
    b.innerHTML=icon+" "+label;
    b.onclick=()=>{ hideCtxMenu(); fn(); };
    m.appendChild(b);
  });
  m.hidden=false;
  const vw=window.innerWidth, vh=window.innerHeight;
  m.style.left=Math.min(x, vw-190)+"px";
  m.style.top=Math.min(y, vh-(items.length*36+20))+"px";
}
function hideCtxMenu(){ const m=document.getElementById("ctxMenu"); if(m){ m.hidden=true; m.innerHTML=""; } ctxMenuTargetBlock=null; }
document.addEventListener("click", ()=>hideCtxMenu());
document.addEventListener("keydown", e=>{ if(e.key==="Escape") hideCtxMenu(); });
/* 2026-09-16: 우클릭 메뉴에 [복사/잘라내기/붙여넣기] 추가 (모든 우클릭 메뉴 공통)
   - 작업 영역(#app)은 브라우저 기본 메뉴를 막으므로, 우클릭 순간의 입력칸·선택 범위를 기억해 뒀다가
     각 화면의 자체 메뉴가 열리면 맨 위에 붙이고, 자체 메뉴가 없는 곳(입력칸 등)이면 이 3개만 띄운다.
   - 글자를 바꿀 때는 execCommand(insertText/delete)를 써서 input 이벤트(자동저장)와 Ctrl+Z가 그대로 동작. */
const CLIP_EDITABLE_SEL='textarea, input:not([type]), input[type=text], input[type=search], input[type=url], input[type=email], input[type=number], [contenteditable=""], [contenteditable="true"]';
function clipSnapshot(target){
  const el=(target && target.closest) ? target.closest(CLIP_EDITABLE_SEL) : null;
  const snap={el:null, text:"", start:0, end:0, range:null, editable:false};
  if(el && (el.tagName==="TEXTAREA" || el.tagName==="INPUT")){
    snap.el=el; snap.editable=!el.readOnly && !el.disabled;
    try{ snap.start=el.selectionStart||0; snap.end=el.selectionEnd||0; }catch(_){ /* number 칸은 선택 범위 없음 */ }
    snap.text=el.value.slice(snap.start, snap.end);
  }else{
    const sel=window.getSelection();
    if(sel && sel.rangeCount && !sel.isCollapsed) snap.range=sel.getRangeAt(0).cloneRange();
    snap.text=sel ? String(sel) : "";
    if(el){ snap.el=el; snap.editable=true;
      if(!snap.range || !el.contains(snap.range.commonAncestorContainer)){
        const r=document.createRange(); r.selectNodeContents(el); r.collapse(false); snap.range=r; snap.text="";
      }
    }
  }
  return snap;
}
function clipRestore(snap){
  const el=snap.el; if(!el) return false;
  el.focus();
  if(el.tagName==="TEXTAREA" || el.tagName==="INPUT"){ try{ el.setSelectionRange(snap.start, snap.end); }catch(_){} }
  else if(snap.range){ const sel=window.getSelection(); sel.removeAllRanges(); sel.addRange(snap.range); }
  return true;
}
function clipInsert(snap, text){
  if(!clipRestore(snap)) return;
  let ok=false;
  try{ ok=document.execCommand(text ? "insertText" : "delete", false, text); }catch(_){}
  if(!ok && (snap.el.tagName==="TEXTAREA" || snap.el.tagName==="INPUT")){
    try{ snap.el.setRangeText(text, snap.start, snap.end, "end"); }
    catch(_){ const v=snap.el.value; snap.el.value=v.slice(0,snap.start)+text+v.slice(snap.end); }
    snap.el.dispatchEvent(new Event("input", {bubbles:true}));
  }
}
async function clipWrite(text){
  try{ await navigator.clipboard.writeText(text); return true; }
  catch(_){
    const ta=document.createElement("textarea"); ta.value=text; ta.style.cssText="position:fixed;left:-9999px;top:0";
    document.body.appendChild(ta); ta.select();
    let ok=false; try{ ok=document.execCommand("copy"); }catch(__){}
    ta.remove(); return ok;
  }
}
async function clipCopy(snap){ if(snap.text) await clipWrite(snap.text); }
async function clipCut(snap){ if(!snap.text) return; if(await clipWrite(snap.text)) clipInsert(snap, ""); }
async function clipPaste(snap){
  let text=null;
  try{ text=await navigator.clipboard.readText(); }catch(_){}
  if(text===null){ alert("브라우저가 클립보드 읽기를 허용하지 않았습니다.\n붙여넣기는 Ctrl+V 를 사용해 주세요."); clipRestore(snap); return; }
  if(text) clipInsert(snap, text);
}
function buildClipButtons(snap){
  const has=!!snap.text, ed=snap.editable;
  const defs=[["잘라내기",ICONS.cut,()=>clipCut(snap),ed&&has,"Ctrl+X"],["복사",ICONS.copy,()=>clipCopy(snap),has,"Ctrl+C"],["붙여넣기",ICONS.paste,()=>clipPaste(snap),ed,"Ctrl+V"]];
  return defs.filter(d=>ed || d[0]==="복사").map(([label,icon,fn,enabled,key])=>{
    const b=document.createElement("button"); b.className="clip-item";
    b.innerHTML=icon+" "+label+'<span class="ctx-key">'+key+'</span>';
    b.disabled=!enabled;
    b.addEventListener("mousedown", e=>e.preventDefault());  // 입력칸 포커스·선택 유지
    b.onclick=e=>{ e.stopPropagation(); hideCtxMenu(); fn(); };
    return b;
  });
}
document.addEventListener("contextmenu", e=>{
  const snap=clipSnapshot(e.target);
  hideCtxMenu();
  const x=e.clientX, y=e.clientY;
  setTimeout(()=>{
    if(!e.defaultPrevented) return;                 // 브라우저 기본 메뉴가 뜨는 곳은 그대로 둔다
    if(!snap.editable && !snap.text) return;        // 입력칸도, 선택한 글자도 없으면 추가하지 않음
    const m=document.getElementById("ctxMenu"); if(!m) return;
    const btns=buildClipButtons(snap);
    if(m.hidden){
      m.innerHTML=""; btns.forEach(b=>m.appendChild(b)); m.hidden=false;
      m.style.left=Math.min(x, window.innerWidth-190)+"px";
      m.style.top=y+"px";
    }else{
      const first=m.firstChild;
      btns.forEach(b=>m.insertBefore(b, first));
      m.insertBefore(document.createElement("hr"), first);
    }
    const r=m.getBoundingClientRect();
    if(r.bottom>window.innerHeight-4) m.style.top=Math.max(4, window.innerHeight-r.height-8)+"px";
  },0);
}, true);

function subBlockEl(bl, it, liveRefresh, main){
  const d=document.createElement("div"); d.className="sub-block "+(it.type==="line"?"sub-line":"sub-text"); d.dataset.id=it.id; d.draggable=false;
  const handle=document.createElement("span"); handle.className="sub-handle"; handle.innerHTML=ICONS.grip; handle.title="드래그해서 이동(다른 블록으로도)";
  handle.addEventListener("mousedown", ()=>{ d.draggable=true; });
  d.addEventListener("dragstart", e=>{ if(!d.draggable) return; dndDropHandled=false; e.dataTransfer.effectAllowed="move"; setTimeout(()=>d.classList.add("dragging"),0); });
  d.addEventListener("dragend", ()=>{
    d.draggable=false; d.classList.remove("dragging");
    if(!dndDropHandled && main && main.isConnected) commitWriteItemOrder(main);
  });

  const del=document.createElement("button"); del.className="sub-del"; del.innerHTML=ICONS.close; del.title="삭제";
  del.onclick=()=>{ bl.items=(bl.items||[]).filter(x=>x.id!==it.id); save(); render(); };

  if(it.type==="line"){
    const who=document.createElement("span"); who.className="dlg-who dlg-who-pick"; who.textContent=it.char||"(미지정)";
    /* 2026-11-15: 이름을 누르면 인물 바꾸기 — 목록에 없으면 [새 이름 등록]으로 바로 등록 */
    who.title="눌러서 인물 바꾸기 / 새 이름 등록";
    who.addEventListener("click", e=>{
      e.stopPropagation();
      const r=who.getBoundingClientRect();
      openWriteCharMenu(r.left, r.bottom+4, it.char||"", name=>{ it.char=name; save(); render(); });
    });
    /* 대사 텍스트 — 클릭하면 바로 편집(플롯/제목과 동일한 방식) */
    const tx=document.createElement("span"); tx.className="dlg-text"; tx.contentEditable="false"; tx.spellcheck=false;
    tx.textContent=it.text;
    /* 2026-09-15: 대사 한 칸은 늘 한 줄로 다룬다 — 이 칸은 줄바꿈을 그대로 보여주지 않아서(한 줄로 보임)
       엔터로 넣은 개행이 눈에 띄지 않은 채 데이터에만 남고, 교수 첨삭 화면에서는 그 아랫줄이 지문 칸으로
       떨어져 나갔다. 엔터는 편집 끝내기로 쓰고, 붙여넣기 등으로 들어온 개행은 공백으로 바꾼다. */
    tx.addEventListener("keydown", e=>{ if(e.key==="Enter"){ e.preventDefault(); tx.blur(); } });
    tx.oninput=()=>{ it.text=tx.textContent.replace(/[\r\n]+/g, " "); save(); liveRefresh&&liveRefresh(); };
    tx.addEventListener("blur", ()=>{ tx.contentEditable="false"; });
    tx.addEventListener("click", ()=>{ if(tx.contentEditable!=="true"){ tx.contentEditable="true"; tx.focus(); selectAllEditable(tx); } });
    d.append(handle, who, tx, del);
    d.addEventListener("contextmenu", e=>{ e.preventDefault(); e.stopPropagation(); openLineBlockCtxMenu(e.clientX, e.clientY, bl); });
  }else{
    const mainRow=document.createElement("div"); mainRow.className="sub-main-row";
    const ta=document.createElement("textarea"); ta.className="sub-textarea"; ta.placeholder="본문을 써보세요"; ta.rows=1; ta.value=it.text||"";
    ta.oninput=()=>{ it.text=ta.value; save(); autoGrowTextarea(ta); liveRefresh&&liveRefresh(); };
    mainRow.append(handle, ta, del);
    d.appendChild(mainRow);
    /* 분기 본문 블록 — 2열로 나열, 폰트 1pt 작게, 핸들을 드래그해서 순서 이동 가능 */
    if(it.branches && it.branches.length){
      const brWrap=document.createElement("div"); brWrap.className="sub-branches";
      it.branches.forEach(br=>{
        const cell=document.createElement("div"); cell.className="sub-branch"; cell.dataset.id=br.id; cell.draggable=false;
        const bHandle=document.createElement("span"); bHandle.className="sub-handle branch-handle"; bHandle.innerHTML=ICONS.grip; bHandle.title="드래그해서 순서 이동";
        bHandle.addEventListener("mousedown", ()=>{ cell.draggable=true; });
        cell.addEventListener("dragstart", e=>{ if(!cell.draggable) return; dndDropHandled=false; e.dataTransfer.effectAllowed="move"; setTimeout(()=>cell.classList.add("dragging"),0); });
        cell.addEventListener("dragend", ()=>{
          cell.draggable=false; cell.classList.remove("dragging");
          if(!dndDropHandled && brWrap.isConnected) commitBranchOrder(brWrap, it);
        });
        const bta=document.createElement("textarea"); bta.className="sub-textarea branch-textarea"; bta.placeholder="분기 내용을 써보세요"; bta.rows=1; bta.value=br.text||"";
        bta.oninput=()=>{ br.text=bta.value; save(); autoGrowTextarea(bta); liveRefresh&&liveRefresh(); };
        const bdel=document.createElement("button"); bdel.className="sub-del branch-del"; bdel.innerHTML=ICONS.close; bdel.title="분기 삭제";
        bdel.onclick=()=>{ it.branches=it.branches.filter(x=>x.id!==br.id); save(); render(); };
        cell.append(bHandle, bta, bdel);
        brWrap.appendChild(cell);
      });
      setupBranchDnD(brWrap, it);
      d.appendChild(brWrap);
    }
    d.addEventListener("contextmenu", e=>{ e.preventDefault(); e.stopPropagation(); openTextBlockCtxMenu(e.clientX, e.clientY, bl, it); });
  }
  return d;
}

/* 장면 블록 드래그앤드롭 (섹션 간 이동/정렬) */
/* 목록의 직계 자식(낱개 칸 블록 + 섹션 블럭 상자)만 보고 삽입 위치를 정한다.
   (그룹 안쪽 블록까지 후보로 잡으면 insertBefore가 실패한다 — 직계 자식이 아니기 때문) */
function getDragAfterChild(container, y){
  const els=[...container.children].filter(el=>
    (el.classList.contains("scene-block") || el.classList.contains("write-blockgroup")) && !el.classList.contains("dragging"));
  return els.reduce((closest, child)=>{
    const box=child.getBoundingClientRect();
    const offset=y-box.top-box.height/2;
    if(offset<0 && offset>closest.offset) return {offset, element:child};
    return closest;
  }, {offset:-Infinity, element:null}).element;
}
function setupBlockDnD(list, main){
  list.addEventListener("dragover", e=>{
    const dragging=main.querySelector(".scene-block.dragging");
    if(!dragging) return;
    e.preventDefault();
    /* 섹션 블럭(그룹) 상자 위에서는 그쪽 핸들러가 처리하고 여기까지 오지 않는다(stopPropagation).
       여기로 왔다는 건 그룹 밖에 놓겠다는 뜻이므로, 목록의 직계 자식으로 꺼낸다. */
    const after=getDragAfterChild(list, e.clientY);
    if(after==null) list.appendChild(dragging);
    else list.insertBefore(dragging, after);
  });
  list.addEventListener("drop", e=>{
    if(!main.querySelector(".scene-block.dragging")) return;
    e.preventDefault();
    commitWriteBlockOrder(main);
  });
}
function rebuildWriteFromDOM(main){
  const map={}; (P.writeDoc.blocks||[]).forEach(b=>map[b.id]=b);
  const arr=[];
  main.querySelectorAll(".write-blocklist").forEach(list=>{
    const secId=list.dataset.sec;
    list.querySelectorAll(".scene-block").forEach(el=>{
      const b=map[el.dataset.id];
      if(b){
        b.sectionId=secId;
        /* 2026-09-11: 그룹 상자 안/밖으로 옮긴 결과를 반영 (밖으로 뺐으면 groupId 제거) */
        const gw=el.closest(".write-blockgroup");
        if(gw) b.groupId=gw.dataset.group; else delete b.groupId;
        arr.push(b);
      }
    });
  });
  (P.writeDoc.blocks||[]).forEach(b=>{ if(arr.indexOf(b)<0) arr.push(b); });
  P.writeDoc.blocks=arr;
}
function commitWriteBlockOrder(main){
  rebuildWriteFromDOM(main);
  dndDropHandled=true;
  save(); render();
}

/* 하위 블록 드래그앤드롭 (블록 내부 정렬 + 다른 블록으로 이동) */
function setupItemDnD(container, main){
  container.addEventListener("dragover", e=>{
    const dragging=document.querySelector(".sub-block.dragging");
    if(!dragging) return;
    e.preventDefault();
    const after=getDragAfterEl(container, e.clientY, ".sub-block:not(.dragging)");
    if(after==null) container.appendChild(dragging);
    else container.insertBefore(dragging, after);
  });
  container.addEventListener("drop", e=>{
    if(!document.querySelector(".sub-block.dragging")) return;
    e.preventDefault();
    commitWriteItemOrder(main);
  });
}
function rebuildItemsFromDOM(main){
  const map={}; (P.writeDoc.blocks||[]).forEach(b=>(b.items||[]).forEach(it=>map[it.id]=it));
  main.querySelectorAll(".scene-items").forEach(cont=>{
    const b=(P.writeDoc.blocks||[]).find(x=>x.id===cont.dataset.block);
    if(b) b.items=[...cont.querySelectorAll(".sub-block")].map(el=>map[el.dataset.id]).filter(Boolean);
  });
}
function commitWriteItemOrder(main){
  rebuildItemsFromDOM(main);
  dndDropHandled=true;
  save(); render();
}

/* 분기 블록 드래그앤드롭 (2열 그리드 — 커서와 가장 가까운 칸을 기준으로 앞/뒤 삽입) */
function setupBranchDnD(container, it){
  container.addEventListener("dragover", e=>{
    const dragging=container.querySelector(".sub-branch.dragging");
    if(!dragging) return;
    e.preventDefault();
    const els=[...container.querySelectorAll(".sub-branch:not(.dragging)")];
    let closest=null, closestDist=Infinity, insertBefore=true;
    els.forEach(el=>{
      const box=el.getBoundingClientRect();
      const cx=box.left+box.width/2, cy=box.top+box.height/2;
      const dist=Math.hypot(e.clientX-cx, e.clientY-cy);
      if(dist<closestDist){
        closestDist=dist; closest=el;
        insertBefore=(e.clientY<cy) || (Math.abs(e.clientY-cy)<box.height/2 && e.clientX<cx);
      }
    });
    if(!closest) container.appendChild(dragging);
    else if(insertBefore) container.insertBefore(dragging, closest);
    else container.insertBefore(dragging, closest.nextSibling);
  });
  container.addEventListener("drop", e=>{
    if(!container.querySelector(".sub-branch.dragging")) return;
    e.preventDefault();
    commitBranchOrder(container, it);
  });
}
function commitBranchOrder(container, it){
  const map={}; (it.branches||[]).forEach(b=>map[b.id]=b);
  it.branches=[...container.querySelectorAll(".sub-branch")].map(el=>map[el.dataset.id]).filter(Boolean);
  dndDropHandled=true;
  save(); render();
}

/* 대사 추가 팝업 */
let dialogueLastChar="";
function dialogueModal(bl){
  const overlay=document.createElement("div"); overlay.className="plot-modal-overlay";
  overlay.onclick=e=>{ if(e.target===overlay){ writeDlgFor=null; render(); } };
  const box=document.createElement("div"); box.className="plot-modal dlg-modal";
  const top=document.createElement("div"); top.className="plot-picker-top";
  const ttl=document.createElement("span"); ttl.className="plot-picker-title"; ttl.textContent="대사 추가";
  const closeBtn=iconBtn(ICONS.close,"닫기",()=>{ writeDlgFor=null; render(); });
  top.append(ttl, closeBtn);
  box.appendChild(top);

  /* 2026-11-15: 캐릭터 설정의 인물 + 글쓰기에서 등록한 이름을 목록으로. 맨 아래 [＋ 새 이름 등록…]을 고르면
     입력칸이 열리고, 추가할 때 그 이름이 작품에 등록되어 다음부터 목록에 나온다. 직전에 고른 인물을 기억한다. */
  const chars=writeCharChoices();
  const lbl1=document.createElement("label"); lbl1.textContent="캐릭터";
  box.appendChild(lbl1);
  const NEW="__new__";
  const charSel=document.createElement("select");
  charSel.innerHTML=`<option value="">(미지정)</option>`
    +chars.map(c=>`<option value="${esc(c.name)}">${esc(c.name)}${c.fromSettings?(c.role?` (${esc(c.role)})`:""):" (글쓰기 등록)"}</option>`).join("")
    +`<option value="${NEW}">＋ 새 이름 등록…</option>`;
  const newInput=document.createElement("input"); newInput.type="text"; newInput.className="dlg-new-char";
  newInput.placeholder="새 캐릭터 이름 — 등록하면 다음부터 목록에서 고를 수 있습니다";
  const syncNew=()=>{ newInput.hidden=charSel.value!==NEW; if(!newInput.hidden) newInput.focus(); };
  if(!chars.length) charSel.value=NEW;
  else if(dialogueLastChar && chars.some(c=>c.name===dialogueLastChar)) charSel.value=dialogueLastChar;
  charSel.onchange=syncNew;
  box.append(charSel, newInput);
  newInput.hidden=charSel.value!==NEW;
  const charInput={ get value(){ return charSel.value===NEW ? newInput.value : charSel.value; } };

  const lbl2=document.createElement("label"); lbl2.textContent="대사"; box.appendChild(lbl2);
  const ta=document.createElement("textarea"); ta.className="dlg-input-text"; ta.placeholder="대사를 입력하세요"; box.appendChild(ta);

  const actions=document.createElement("div"); actions.className="dlg-modal-actions";
  const addBtn=document.createElement("button"); addBtn.className="btn"; addBtn.textContent="추가";
  const addMore=document.createElement("button"); addMore.className="btn ghost"; addMore.textContent="추가하고 계속";
  function doAdd(keepOpen){
    const text=ta.value.trim(); if(!text){ ta.focus(); return; }
    let char=charInput.value.trim();
    if(char) char=registerWriteCharName(char);   /* 목록에 없던 이름이면 등록 */
    dialogueLastChar=char;
    bl.items=bl.items||[]; bl.items.push({id:uid(), type:"line", char, text});
    save();
    if(keepOpen){ ta.value=""; ta.focus(); /* 팝업 유지 */ render(); setTimeout(()=>{ const m=document.querySelector(".dlg-modal .dlg-input-text"); if(m) m.focus(); },0); }
    else { writeDlgFor=null; render(); }
  }
  addBtn.onclick=()=>doAdd(false);
  addMore.onclick=()=>doAdd(true);
  actions.append(addMore, addBtn);
  box.appendChild(actions);

  overlay.appendChild(box);
  setTimeout(()=>{ ta.focus(); },0);
  return overlay;
}

/* 미리보기 (A4 페이지, 가로선으로 페이지 구분) */
function renderPreviewInto(right){
  right.innerHTML="";
  const page=document.createElement("div"); page.className="wp-page";
  const inner=document.createElement("div"); inner.className="wp-inner";
  let any=false;
  (P.plotDoc.sections||[]).forEach(sec=>{
    blocksOfSection(sec.id).forEach(bl=>{
      const blk=document.createElement("div"); blk.className="wp-block";
      (bl.items||[]).forEach(it=>{
        if(!(it.text||"").length && it.type!=="line") return;
        if(it.type==="line"){
          const dp=document.createElement("p"); dp.className="wp-line";
          dp.innerHTML=(it.char?`<b>${esc(it.char)}</b>: `:"")+esc(it.text);
          blk.appendChild(dp); any=true;
        }else{
          const p=document.createElement("p"); p.className="wp-text"; p.textContent=it.text; blk.appendChild(p); any=true;
        }
      });
      if(blk.children.length) inner.appendChild(blk);
    });
  });
  if(!any){ const e=document.createElement("p"); e.className="hint"; e.textContent="작성한 내용이 여기에 문서 형태로 표시됩니다."; inner.appendChild(e); }
  page.appendChild(inner);
  right.appendChild(page);
  /* 페이지 구분선 */
  requestAnimationFrame(()=>paginatePreview(right));
}
function paginatePreview(right){
  const inner=right.querySelector(".wp-inner"); if(!inner) return;
  inner.querySelectorAll(".wp-pagebreak").forEach(x=>x.remove());
  const w=inner.clientWidth; if(!w) return;
  const pageH=w*1.414; // A4 세로 비율(297/210)
  const totalH=inner.scrollHeight;
  for(let y=pageH; y<totalH; y+=pageH){
    const hr=document.createElement("div"); hr.className="wp-pagebreak"; hr.style.top=y+"px";
    inner.appendChild(hr);
  }
}

/* 내보내기: 대본 출력(.docx) / 대사만 출력(.docx) / 콘티 출력(.pdf) */
/* 2026-08-20 보안 점검 후 수정: 따옴표(", ')도 함께 이스케이프한다. 예전에는 &,<,>만 처리해서
   value="${esc(x)}" 처럼 속성값 안에 넣을 때 x에 큰따옴표가 들어있으면 속성을 빠져나가 새 속성
   (예: onmouseover=...)을 주입할 수 있었다(관리자 회원명단 등에서 실제로 가능했던 저장형 XSS). */
function esc(s){return(s||"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[m])).replace(/\n/g,"<br>");}

/* 플롯 섹션 순서대로 이어붙인 전체 글쓰기 블록 목록(글쓰기 탭에서 보이는 순서와 동일) */
function noWriteBlocksMsg(){
  const a=activePlot();
  if(!a || a.kind!=="write") return "내보낼 글쓰기가 열려 있지 않습니다.\n[글쓰기]에서 내보낼 글쓰기 카드를 연 뒤 다시 시도해 주세요.";
  return "글쓰기 탭에 작성된 블록이 없습니다.";
}
function allWriteBlocksOrdered(){
  const list=[];
  (P.plotDoc.sections||[]).forEach(sec=>{ blocksOfSection(sec.id).forEach(bl=>list.push(bl)); });
  return list;
}
/* 블록 내용 HTML — 지문/대사 블럭을 구분하지 않고 줄바꿈으로만 나열, 대사는 "캐릭터: 대사" 형식 */
function blockBodyHtml(bl){
  const lines=(bl.items||[]).filter(it=>(it.text||"").trim().length)
    .map(it=> it.type==="line" ? (esc(it.char||"(미지정)")+": "+esc(it.text.trim())) : esc(it.text.trim()));
  return lines.join("<br>");
}

/* 블록 내용 → Word 문단 배열(줄바꿈=문단 구분, 대사는 "캐릭터: 대사" 형식, 지문/대사 구분 없이 나열) */
function blockBodyParagraphs(bl){
  const {Paragraph,TextRun}=docx;
  const items=(bl.items||[]).filter(it=>(it.text||"").trim().length);
  if(!items.length) return [new Paragraph("")];
  return items.map(it=> it.type==="line"
    ? new Paragraph({children:[new TextRun({text:(it.char||"(미지정)")+": ", bold:true}), new TextRun({text:it.text.trim(), bold:true})]})
    : new Paragraph({children:[new TextRun(it.text.trim())]})
  );
}

/* 1) 대본 출력 — Word(.docx), 표(번호 | 내용) */
async function exportScript(){
  const blocks=allWriteBlocksOrdered();
  if(!blocks.length){ alert(noWriteBlocksMsg()); return; }
  if(typeof docx==="undefined"){ alert("Word 변환 기능을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요."); return; }
  const {Document,Packer,Paragraph,TextRun,Table,TableRow,TableCell,WidthType,VerticalAlign,AlignmentType,HeadingLevel}=docx;
  /* 표 전체 너비를 dxa(트윕) 고정값으로 지정하고 columnWidths를 함께 명시해야
     tblGrid가 실제 칸 너비와 일치한다. columnWidths를 생략하면 docx 라이브러리가
     기본값(모든 칸 100dxa)으로 tblGrid를 채워버려 tblGrid와 각 셀의 실제 너비(tcW)가
     어긋난 "구조가 깨진" 표가 되고, MS워드는 이를 눈감아주지만 한컴 오피스 등 더 엄격한
     OOXML 파서는 표/문서를 아예 열지 못하거나 빈 것으로 처리한다. 표 너비도 퍼센트(pct)
     대신 dxa 정수로 고정해 파서마다 다르게 해석될 여지를 없앤다. */
  const NUM_COL_W=700, CONTENT_COL_W=8300;
  const rows=blocks.map((bl,i)=> new TableRow({children:[
    new TableCell({
      width:{size:NUM_COL_W,type:WidthType.DXA}, verticalAlign:VerticalAlign.TOP,
      children:[new Paragraph({alignment:AlignmentType.CENTER, children:[new TextRun(String(i+1))]})]
    }),
    new TableCell({ width:{size:CONTENT_COL_W,type:WidthType.DXA}, children:blockBodyParagraphs(bl) })
  ]}));
  const doc=new Document({sections:[{children:[
    new Paragraph({text:(P.name||"")+" — 대본", heading:HeadingLevel.HEADING_2}),
    new Table({width:{size:NUM_COL_W+CONTENT_COL_W,type:WidthType.DXA}, columnWidths:[NUM_COL_W,CONTENT_COL_W], rows})
  ]}]});
  const blob=await Packer.toBlob(doc);
  triggerDownload(blob, (P.name||"story")+"_대본.docx");
}

/* 2) 대사만 출력 — Word(.docx), 캐릭터명은 제외하고 대사만. 대사 한 줄마다 문단을 따로 만들고,
   그 사이를 빈 줄 1개(1줄)로 띄운다. 글꼴은 맑은 고딕 10pt 고정.
   (2026-08-20 수정 — 예전엔 같은 블록 안 대사를 공백으로 이어붙여 한 줄로 출력했었음)
   (2026-09-15 수정 — 빈 줄 2개 → 1개, 맑은 고딕 10pt 지정. docx의 size는 half-point 단위라
   10pt = 20. font에 문자열을 주면 ascii/hAnsi/eastAsia/cs에 모두 적용되어 한글도 같은 글꼴로 나온다.
   빈 줄 문단에도 같은 글꼴·크기를 줘야 줄 간격이 들쭉날쭉하지 않다.) */
async function exportDialogueOnly(){
  const blocks=allWriteBlocksOrdered();
  if(typeof docx==="undefined"){ alert("Word 변환 기능을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요."); return; }
  const {Document,Packer,Paragraph,TextRun}=docx;
  const DLG_FONT="맑은 고딕", DLG_SIZE=20; /* size는 half-point 단위 → 20 = 10pt */
  const lines=[];
  blocks.forEach(bl=>{
    (bl.items||[]).forEach(it=>{
      if(it.type==="line" && (it.text||"").trim().length) lines.push(it.text.trim());
    });
  });
  if(!lines.length){ alert("작성된 대사가 없습니다."); return; }
  const paras=[];
  lines.forEach((text,i)=>{
    paras.push(new Paragraph({children:[new TextRun({text, bold:true, font:DLG_FONT, size:DLG_SIZE})]}));
    if(i<lines.length-1){ paras.push(new Paragraph({children:[new TextRun({text:"", font:DLG_FONT, size:DLG_SIZE})]})); }
  });
  const doc=new Document({
    styles:{default:{document:{run:{font:DLG_FONT, size:DLG_SIZE}}}},
    sections:[{children:paras}]});
  const blob=await Packer.toBlob(doc);
  triggerDownload(blob, (P.name||"story")+"_대사.docx");
}

/* 0) 기획서 출력 — Word(.docx), 첨부 양식(표)과 동일한 구성으로 출력 */
async function exportPlan(){
  if(typeof docx==="undefined"){ alert("Word 변환 기능을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요."); return; }
  const {Document,Packer,Paragraph,TextRun,Table,TableRow,TableCell,WidthType,VerticalAlign,AlignmentType,ShadingType,PageBreak}=docx;
  const pd=P.planDoc||blankPlanDoc();
  const shade={fill:"E8D9C5", type:ShadingType.CLEAR, color:"auto"};
  const LW=1600, VW=3350, LW2=1600, VW2=7500;
  function labelCell(text,width){
    return new TableCell({width:{size:width,type:WidthType.DXA}, shading:shade, verticalAlign:VerticalAlign.CENTER,
      children:[new Paragraph({alignment:AlignmentType.CENTER, children:[new TextRun({text, bold:true})]})]});
  }
  function valueCell(text,width){
    const lines=(text||"").split("\n");
    return new TableCell({width:{size:width,type:WidthType.DXA}, verticalAlign:VerticalAlign.TOP,
      children: lines.length ? lines.map(l=>new Paragraph({children:[new TextRun(l)]})) : [new Paragraph("")]});
  }
  const table1=new Table({width:{size:LW+VW+LW+VW,type:WidthType.DXA}, columnWidths:[LW,VW,LW,VW],
    rows:[new TableRow({children:[labelCell("일 시",LW), valueCell(pd.date,VW), labelCell("작성자",LW), valueCell(pd.author,VW)]})]});
  const table2=new Table({width:{size:LW2+VW2,type:WidthType.DXA}, columnWidths:[LW2,VW2],
    rows:[
      ["제 목",pd.title],["장 르",pd.genre],["로그라인",pd.logline],
    ].map(([label,val])=>new TableRow({children:[labelCell(label,LW2), valueCell(val,VW2)]}))});
  const table3=new Table({width:{size:LW2+VW2,type:WidthType.DXA}, columnWidths:[LW2,VW2],
    rows:[
      ["주요 독자",pd.mainReaders],["웹툰 분량",pd.length],["중심 소재",pd.material],
      ["상 황",pd.situation],["등장인물",pd.characters],["사 건",pd.incident],
      ["결 말",pd.ending],["기획의도",pd.intent],
    ].map(([label,val])=>new TableRow({children:[labelCell(label,LW2), valueCell(val,VW2)]}))});
  const table4=new Table({width:{size:LW2+VW2,type:WidthType.DXA}, columnWidths:[LW2,VW2],
    rows:[new TableRow({children:[labelCell("시놉시스",LW2), valueCell(pd.synopsis,VW2)]})]});
  const doc=new Document({sections:[{children:[
    table1, new Paragraph(""), table2, new Paragraph(""), table3,
    new Paragraph({children:[new PageBreak()]}), table4,
  ]}]});
  const blob=await Packer.toBlob(doc);
  triggerDownload(blob, (P.name||"story")+"_기획서.docx");
}

function triggerDownload(blob, filename){
  const a=document.createElement("a");
  a.href=URL.createObjectURL(blob); a.download=filename; a.click();
}

/* 3) 콘티 출력 — PDF, 표(왼쪽: 글 블록 내용 / 오른쪽: 콘티 이미지). 미리보기를 만든 뒤 인쇄(대상: PDF로 저장) */
function exportStoryboardPdf(){
  const blocks=allWriteBlocksOrdered();
  if(!blocks.length){ alert(noWriteBlocksMsg()); return; }
  const pv=document.getElementById("preview"); if(!pv) return;
  const rows=blocks.map(bl=>{
    const title=bl.title?("<b>"+esc(bl.title)+"</b><br>"):"";
    const body=blockBodyHtml(bl);
    const left=title+(body||'<span class="muted">(내용 없음)</span>');
    let right='<span class="muted">(콘티 없음)</span>';
    if(bl.storyboard && bl.storyboard.key){
      right=`<img src="/api/storyboard-image?key=${encodeURIComponent(bl.storyboard.key)}" style="max-width:100%;max-height:260px">`;
    }
    return `<tr><td style="width:50%;vertical-align:top;padding:8px">${left}</td><td style="width:50%;vertical-align:top;padding:8px;text-align:center">${right}</td></tr>`;
  }).join("");
  pv.innerHTML=`<h2 style="border-bottom:2px solid var(--accent);padding-bottom:8px">${esc(P.name)} — 콘티</h2>
    <table border="1" style="border-collapse:collapse;width:100%">${rows}</table>`;
  const imgs=Array.from(pv.querySelectorAll("img"));
  if(!imgs.length){ window.print(); return; }
  let remaining=imgs.length, done=false;
  const finish=()=>{ if(done) return; done=true; window.print(); };
  imgs.forEach(img=>{
    if(img.complete){ remaining--; if(remaining<=0) finish(); return; }
    img.onload=img.onerror=()=>{ remaining--; if(remaining<=0) finish(); };
  });
  setTimeout(finish, 4000);
}

/* 3-2) 콘티 출력 — JPG, 여러 블록(칸)을 A4 한 장에 격자(2열x3행=6칸)로 모아서 출력.
   각 칸 안에서 이미지는 object-fit:contain으로 자동 축소되어 잘리지 않는다(칸 텍스트가 아주 길면
   칸 안 글자 영역은 줄여서 일부만 보일 수 있음). 블록이 6개 넘으면 페이지를 나누고, 페이지가
   여러 장이면 ZIP으로, 한 장이면 JPG 파일 하나로 받는다. */
async function exportStoryboardJpg(btn){
  const blocks=allWriteBlocksOrdered().filter(bl=> (bl.storyboard&&bl.storyboard.key) || blockBodyHtml(bl) || bl.title);
  if(!blocks.length){ alert(noWriteBlocksMsg()); return; }
  const origText=btn?btn.textContent:null;
  if(btn) btn.disabled=true;
  const A4W=794, A4H=1123; // 96dpi 기준 A4 비율(210x297mm)
  const COLS=2, ROWS=3, PER_PAGE=COLS*ROWS;
  const totalPages=Math.ceil(blocks.length/PER_PAGE);
  function loadImg(src){
    return new Promise(resolve=>{
      const img=new Image();
      img.onload=()=>resolve(img); img.onerror=()=>resolve(null);
      img.src=src;
    });
  }
  try{
    if(btn) btn.textContent="라이브러리를 불러오는 중…";
    await ensureBulkPdfLibs();
    const zip = totalPages>1 ? new window.JSZip() : null;
    for(let p=0;p<totalPages;p++){
      if(btn) btn.textContent=`이미지 생성 중… (${p+1}/${totalPages})`;
      const chunk=blocks.slice(p*PER_PAGE, p*PER_PAGE+PER_PAGE);
      const page=document.createElement("div");
      page.style.cssText=`position:fixed;left:-99999px;top:0;width:${A4W}px;height:${A4H}px;box-sizing:border-box;`
        +`padding:32px;background:#fff;color:#222;font-family:'Malgun Gothic','Apple SD Gothic Neo',sans-serif;`
        +`display:flex;flex-direction:column`;
      const cellsHtml=chunk.map((bl,ci)=>{
        const gi=p*PER_PAGE+ci;
        const title=bl.title?("<b>"+esc(bl.title)+"</b><br>"):"";
        const body=blockBodyHtml(bl);
        const textHtml=(title||body) ? (title+body) : '<span style="color:#bbb">(내용 없음)</span>';
        return `<div style="display:flex;flex-direction:column;border:1px solid #ddd;border-radius:8px;overflow:hidden;background:#fafafa;padding:8px;box-sizing:border-box;min-height:0">
          <div style="display:flex;align-items:flex-start;gap:6px;margin-bottom:6px;flex:0 0 auto">
            <span style="width:18px;height:18px;flex:0 0 auto;background:#333;color:#fff;font-size:10px;border-radius:4px;display:flex;align-items:center;justify-content:center">${gi+1}</span>
            <span style="font-size:11px;line-height:1.5;max-height:48px;overflow:hidden;color:#333">${textHtml}</span>
          </div>
          <div class="jpg-img-slot" data-gi="${gi}" style="flex:1 1 auto;min-height:0;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#fff;border-radius:6px"></div>
        </div>`;
      }).join("");
      page.innerHTML=`<div style="font-size:12px;color:#999;margin-bottom:10px;flex:0 0 auto">${esc(P.name||"")} · 콘티 ${p+1}/${totalPages}</div>
        <div style="flex:1 1 auto;min-height:0;display:grid;grid-template-columns:repeat(${COLS},1fr);grid-template-rows:repeat(${ROWS},1fr);gap:12px">${cellsHtml}</div>`;
      document.body.appendChild(page);
      for(let ci=0;ci<chunk.length;ci++){
        const bl=chunk[ci];
        const slot=page.querySelector(`.jpg-img-slot[data-gi="${p*PER_PAGE+ci}"]`);
        if(bl.storyboard && bl.storyboard.key){
          const img=await loadImg(`/api/storyboard-image?key=${encodeURIComponent(bl.storyboard.key)}`);
          if(img){ img.style.cssText="max-width:100%;max-height:100%;object-fit:contain"; slot.appendChild(img); }
          else{ slot.innerHTML='<span style="color:#bbb;font-size:11px">(이미지 로드 실패)</span>'; }
        }else{
          slot.innerHTML='<span style="color:#bbb;font-size:11px">(콘티 없음)</span>';
        }
      }
      await new Promise(r=>setTimeout(r,30)); // 레이아웃/이미지 렌더 반영 대기
      let canvas;
      try{
        canvas=await window.html2canvas(page, {scale:2, useCORS:true, backgroundColor:"#ffffff"});
      }finally{
        document.body.removeChild(page);
      }
      const dataUrl=canvas.toDataURL("image/jpeg", 0.92);
      const fname=`콘티_${String(p+1).padStart(2,"0")}.jpg`;
      if(zip){ zip.file(fname, dataUrl.split(",")[1], {base64:true}); }
      else{ const a=document.createElement("a"); a.href=dataUrl; a.download=fname; a.click(); }
    }
    if(zip){
      if(btn) btn.textContent="압축 중…";
      const zipBlob=await zip.generateAsync({type:"blob"});
      triggerDownload(zipBlob, (P.name||"story")+"_콘티.zip");
    }
  }catch(e){
    alert("JPG 내보내기 중 오류가 발생했습니다: "+((e&&e.message)||e));
  }finally{
    if(btn){ btn.disabled=false; btn.textContent=origText; }
  }
}

/* 3-3) 설정 출력 — PDF. 캐릭터 설정 · 배경 설정 · 사건 설정을 한 파일로 묶어 내려받는다.
   캐릭터는 프로필 사진과 캐릭터 이미지(시트)를 함께 싣는다.
   화면 밖에 인쇄용 HTML을 잠깐 그려 html2canvas로 캡처한 뒤 jsPDF에 담는 방식
   (제출물 PDF 일괄 다운로드와 같은 방식이라 라이브러리도 그대로 재사용한다).
   블록(캐릭터 한 명 / 배경 / 사건) 하나가 새 페이지에서 시작한다. */
const SETTINGS_PDF_CSS="position:fixed;left:-99999px;top:0;width:760px;padding:32px;background:#fff;color:#222;"
  +"font-family:'Malgun Gothic','Apple SD Gothic Neo',sans-serif;font-size:13px;line-height:1.65;box-sizing:border-box";
/* 캡처 전에 이미지가 다 뜨기를 기다린다(안 기다리면 빈 칸으로 찍힌다). 8초가 지나면 그냥 진행. */
function waitForImagesIn(root){
  const imgs=Array.from(root.querySelectorAll("img"));
  if(!imgs.length) return Promise.resolve();
  return new Promise(resolve=>{
    let remaining=imgs.length, done=false;
    const finish=()=>{ if(!done){ done=true; resolve(); } };
    const tick=()=>{ remaining--; if(remaining<=0) finish(); };
    imgs.forEach(im=>{ if(im.complete) tick(); else { im.onload=im.onerror=tick; } });
    setTimeout(finish, 8000);
  });
}
function settingsPdfRows(rows){
  if(!rows.length) return "";
  return `<table style="width:100%;border-collapse:collapse;margin:0 0 6px">${rows.map(r=>
    `<tr>
       <td style="width:150px;vertical-align:top;padding:5px 8px;background:#f6f3ec;border:1px solid #e2dccd;font-weight:700;white-space:pre-wrap">${esc(r.label)}</td>
       <td style="vertical-align:top;padding:5px 10px;border:1px solid #e2dccd;white-space:pre-wrap">${esc(r.v)}</td>
     </tr>`).join("")}</table>`;
}
function settingsPdfHead(title, sub){
  return `<h2 style="margin:0 0 ${sub?"2px":"12px"};font-size:19px;border-bottom:2px solid #8a3f2a;padding-bottom:6px">${esc(title)}</h2>`
    +(sub?`<p style="margin:0 0 12px;color:#777;font-size:12px">${esc(sub)}</p>`:"");
}
function settingsPdfSubHead(t){
  return `<div style="margin:14px 0 6px;font-weight:700;font-size:14px;color:#8a3f2a">${esc(t)}</div>`;
}
function settingsPdfCustomRows(target){
  const list=Array.isArray(target&&target.customFields)?target.customFields:[];
  return list.map(f=>({label:(f.label||"추가 항목").trim()||"추가 항목", v:(f.value||"").trim()}))
    .filter(x=>x.v);
}
/* 캐릭터 한 명 */
function settingsPdfCharHtml(ch, idx, total){
  const rows=CHAR_FIELDS.filter(f=>f.k!=="name")
    .map(f=>({label:f.label, v:charFieldValue(ch,f.k).trim()})).filter(x=>x.v);
  const customs=settingsPdfCustomRows(ch);
  const rels=(ch.relationships||[]).map(rel=>{
    const t=(P.characters||[]).find(c=>c.id===rel.targetId);
    return `${rel.mutual?"↔":"→"} ${t?(t.name||"(이름 없음)"):"(삭제된 캐릭터)"}${rel.label?" — "+rel.label:""}`;
  });
  const sheet=charSheetUrl(ch);
  const imgCells=[];
  if(ch.image) imgCells.push(`<div style="text-align:center">
      <div style="font-size:11px;color:#888;margin-bottom:4px">프로필 사진</div>
      <img src="${esc(ch.image)}" style="width:140px;height:140px;object-fit:cover;border:1px solid #ddd;border-radius:8px">
    </div>`);
  if(sheet) imgCells.push(`<div style="text-align:center">
      <div style="font-size:11px;color:#888;margin-bottom:4px">캐릭터 이미지(시트)</div>
      <img src="${esc(sheet)}" style="max-width:230px;max-height:440px;border:1px solid #ddd;border-radius:8px">
    </div>`);
  const imgRow=imgCells.length
    ? `<div style="display:flex;gap:18px;align-items:flex-start;justify-content:center;margin:0 0 14px">${imgCells.join("")}</div>`
    : "";
  const body=[
    settingsPdfRows(rows),
    rels.length ? settingsPdfSubHead("인물 관계")+settingsPdfRows(rels.map((t,i)=>({label:"관계 "+(i+1), v:t}))) : "",
    customs.length ? settingsPdfSubHead("추가 항목")+settingsPdfRows(customs) : "",
  ].join("");
  return settingsPdfHead("캐릭터 설정 — "+(ch.name||"(이름 없음)"), `${P.name||""} · ${idx}/${total}`)
    + imgRow
    + (body || '<p style="color:#999">작성된 내용이 없습니다.</p>');
}
/* 배경 설정 */
function settingsPdfBackgroundHtml(){
  const rows=BG_FIELDS.map(f=>{
    const src=(f.src==="background"?(P.background||{}):(P.world||{}));
    return {label:f.label, v:((src[f.k]||"")+"").trim()};
  }).filter(x=>x.v);
  const gloss=((P.world&&P.world.glossary)||[]).filter(g=>(g.term||"").trim()||(g.definition||"").trim())
    .map(g=>({label:(g.term||"(용어 없음)").trim(), v:[
      (g.definition||"").trim(),
      g.firstEpisode?("첫 등장: "+g.firstEpisode):"",
      g.absoluteRule?("절대 규칙: "+g.absoluteRule):"",
      g.disclosure?("공개 시점: "+g.disclosure):"",
      g.resolved?("해소 여부: "+g.resolved):"",
    ].filter(Boolean).join("\n")}));
  const customs=settingsPdfCustomRows(P.background);
  const body=[
    settingsPdfRows(rows),
    gloss.length ? settingsPdfSubHead("용어사전")+settingsPdfRows(gloss) : "",
    customs.length ? settingsPdfSubHead("추가 항목")+settingsPdfRows(customs) : "",
  ].join("");
  if(!body) return "";
  return settingsPdfHead("배경 설정", P.name||"")+body;
}
/* 사건 설정 */
function settingsPdfEventHtml(){
  const ev=P.event||{};
  const n=eventPageCount();
  const pages=Array.from({length:n},(_,i)=>{
    const pe=eventPageObj(i)||{};
    const r=EVENT_FIELDS.map(f=>({label:f.label, v:((pe[f.k]||"")+"").trim()})).filter(x=>x.v);
    const cu=settingsPdfCustomRows(pe);
    if(!r.length && !cu.length) return "";
    return (n>1?settingsPdfSubHead(eventPageTitle(i)):"")+settingsPdfRows(r)+(cu.length?settingsPdfSubHead("추가 항목")+settingsPdfRows(cu):"");
  }).join("");
  const log=(ev.log||[]).filter(g=>(g.name||"").trim()||(g.impact||"").trim()||(g.characters||"").trim())
    .map((g,i)=>({label:"회차 "+(i+1)+(g.episode?` (${g.episode})`:""), v:[
      (g.name||"").trim(),
      g.characters?("관련 인물: "+g.characters):"",
      g.impact?("파급효과: "+g.impact):"",
      g.nextLink?("다음 사건과의 연결: "+g.nextLink):"",
      g.cliffhanger?("클리프행어: "+g.cliffhanger):"",
    ].filter(Boolean).join("\n")}));
  const body=[
    pages,
    log.length ? settingsPdfSubHead("사건 관리 (회차 일지)")+settingsPdfRows(log) : "",
  ].join("");
  if(!body) return "";
  return settingsPdfHead("사건 설정", P.name||"")+body;
}
/* 블록 하나를 캡처해 PDF에 붙인다(길면 여러 페이지로 잘라 담는다) */
async function appendSettingsBlockToPdf(doc, html, isFirstBlock){
  const wrap=document.createElement("div");
  wrap.style.cssText=SETTINGS_PDF_CSS;
  wrap.innerHTML=html;
  document.body.appendChild(wrap);
  let canvas;
  try{
    await waitForImagesIn(wrap);
    await new Promise(r=>setTimeout(r,30)); // 레이아웃 반영 대기
    canvas=await window.html2canvas(wrap,{scale:2, useCORS:true, backgroundColor:"#ffffff"});
  }finally{
    document.body.removeChild(wrap);
  }
  const pageW=doc.internal.pageSize.getWidth(), pageH=doc.internal.pageSize.getHeight();
  const imgW=pageW, imgH=canvas.height*(imgW/canvas.width);
  const imgData=canvas.toDataURL("image/jpeg", 0.92);
  let heightLeft=imgH, position=0, first=true;
  while(heightLeft>0){
    if(!(isFirstBlock && first)) doc.addPage();
    doc.addImage(imgData, "JPEG", 0, position, imgW, imgH);
    heightLeft-=pageH; position-=pageH; first=false;
  }
}
/* 진행 상황은 상단 가운데 저장 배너 자리를 빌려 표시한다(메뉴 버튼은 아이콘이 들어 있어 글자만 바꿀 수 없다) */
function settingsPdfToast(msg){
  const el=document.getElementById("saveToast");
  if(!el) return;
  clearTimeout(saveToastTimer);
  if(!msg){ el.hidden=true; return; }
  el.className="save-toast saving"; el.textContent=msg; el.hidden=false;
}
async function exportSettingsPdf(){
  const chars=(P.characters||[]).filter(ch=>
    (ch.name||"").trim() || CHAR_FIELDS.some(f=>charFieldValue(ch,f.k).trim()) ||
    ch.image || charSheetKey(ch) || (ch.relationships||[]).length || settingsPdfCustomRows(ch).length);
  const blocks=chars.map((ch,i)=>settingsPdfCharHtml(ch, i+1, chars.length));
  const bgHtml=settingsPdfBackgroundHtml(); if(bgHtml) blocks.push(bgHtml);
  const evHtml=settingsPdfEventHtml(); if(evHtml) blocks.push(evHtml);
  if(!blocks.length){ alert("캐릭터 · 배경 · 사건 설정에 작성된 내용이 없습니다."); return; }
  try{
    settingsPdfToast("라이브러리를 불러오는 중…");
    await ensureBulkPdfLibs();
    const {jsPDF}=window.jspdf;
    const doc=new jsPDF({unit:"pt", format:"a4"});
    for(let i=0;i<blocks.length;i++){
      settingsPdfToast(`설정 PDF 만드는 중… (${i+1}/${blocks.length})`);
      await appendSettingsBlockToPdf(doc, blocks[i], i===0);
    }
    triggerDownload(doc.output("blob"), ((P.name||"story")+"_설정.pdf").replace(/[\\/:*?"<>|]/g,"_"));
    settingsPdfToast(null);
  }catch(e){
    settingsPdfToast(null);
    alert("설정 PDF 내보내기 중 오류가 발생했습니다: "+((e&&e.message)||e));
  }
}

function exportStory(){
  const blob=new Blob([JSON.stringify(P,null,2)],{type:"application/json"});
  const a=document.createElement("a");
  a.href=URL.createObjectURL(blob); a.download=(P.name||"story")+".story"; a.click();
}
function importStory(e){
  const f=e.target.files[0]; if(!f)return;
  const rd=new FileReader();
  rd.onload=()=>{
    try{
      const obj=JSON.parse(rd.result);
      if(!obj.plot||!obj.characters)throw 0;
      obj.id=uid(); obj.name=obj.name||"가져온 작품"; // 2026-08-20: 불러온 이름 그대로 사용(예전엔 " (복원)"을 자동으로 붙였음)
      // 예전 파일(작품별 ideaBlocks 저장 방식)을 불러올 때 그 안의 아이디어도 계정 단위(DB.ideaBlocks)로 합쳐준다.
      // 단, 샘플 작품을 내보냈다가 다시 불러온 경우(obj.isSampleProject)는 계정 아이디어와 분리된 채로
      // 유지해야 하므로 병합하지 않고 작품 자신의 ideaBlocks를 그대로 둔다.
      if(!obj.isSampleProject){
        const importedIdeas=Array.isArray(obj.ideaBlocks)?obj.ideaBlocks:[];
        delete obj.ideaBlocks;
        if(importedIdeas.length){
          if(!Array.isArray(DB.ideaBlocks)) DB.ideaBlocks=[];
          const existingIds=new Set(DB.ideaBlocks.map(b=>b.id));
          importedIdeas.forEach(b=>{ if(b&&b.id&&!existingIds.has(b.id)){ DB.ideaBlocks.push(b); existingIds.add(b.id); } });
        }
      }else if(!Array.isArray(obj.ideaBlocks)){
        obj.ideaBlocks=[];
      }
      DB.projects.push(obj); DB.openIds.push(obj.id); DB.current=obj.id; P=currentProject();
      resetUndoHistory(); save(); refreshProjSelect(); render();
      alert("불러오기 완료!");
    }catch(_){ alert("올바른 작품 파일(.story)이 아닙니다."); }
  };
  rd.readAsText(f);
}

/* ===== 🖼 콘티제작 (글쓰기 탭의 장면 블록과 행 단위로 연동) ===== */

/* (2026-09-15) 칸 크기를 웹툰 원고 실치수로 바꿨다. 가로는 모두 690px 고정이고 세로만 다르다.
   예전에는 캔버스를 350px로 만들고 화면 문구만 2배로 적었는데, 이제는 캔버스 해상도 자체가
   아래 숫자 그대로다(= 표시 배율 1). */
const SB_SIZES = {
  large: {w:690, h:1500, label:"큰 칸"},
  medium:{w:690, h:750,  label:"중간 칸"},
  small: {w:690, h:500,  label:"작은 칸"}
};
/* 프리사이즈 — 가로 690px 고정, 세로만 사용자가 정한다(최대 3000px).
   저장되는 크기 값은 "free:1200" 꼴의 문자열이라 기존 3종("large"/"medium"/"small")과 섞이지 않는다. */
const SB_FREE_W=690, SB_FREE_MIN_H=200, SB_FREE_MAX_H=3000, SB_FREE_DEFAULT_H=1000;
const SB_SIZE_LABEL_SCALE = 1;
function sbFreeKey(h){
  let n=Math.round(Number(h)||0);
  if(!(n>0)) n=SB_FREE_DEFAULT_H;
  n=Math.min(SB_FREE_MAX_H, Math.max(SB_FREE_MIN_H, n));
  return "free:"+n;
}
/* 크기 값(문자열) → {w,h,label}. 정해진 3종이 아니면 프리사이즈로 풀어 읽고, 그것도 아니면 중간 칸. */
function sbSizeOf(key){
  if(SB_SIZES[key]) return SB_SIZES[key];
  const m=/^free:(\d+)$/.exec(String(key||""));
  if(m){
    const h=Math.min(SB_FREE_MAX_H, Math.max(SB_FREE_MIN_H, parseInt(m[1],10)||SB_FREE_DEFAULT_H));
    return {w:SB_FREE_W, h:h, label:"프리사이즈"};
  }
  return SB_SIZES.medium;
}
function sbNormalizeSize(key){
  if(SB_SIZES[key]) return key;
  const m=/^free:(\d+)$/.exec(String(key||""));
  return m ? sbFreeKey(m[1]) : "medium";
}
function sbSizeText(s){
  return `가로 ${s.w*SB_SIZE_LABEL_SCALE} · 세로 ${s.h*SB_SIZE_LABEL_SCALE}px`;
}
/* 화면 미리보기 배율 — 실제 캔버스가 690×최대 3000px이라 그대로 걸면 너무 크다.
   기본 절반으로 줄이고, 아주 긴 프리사이즈는 세로 900px 안쪽으로 더 줄인다. */
function sbThumbScale(s){ return Math.min(0.5, 900/Math.max(1, s.h)); }
function sbThumbStyle(img, s){
  const k=sbThumbScale(s);
  img.style.width=Math.round(s.w*k)+"px";
  img.style.height=Math.round(s.h*k)+"px";
}

function rStoryboard(){
  if(feedbackPage && feedbackPage.type==="storyboard"){ rFeedbackPage(); return; }
  if(!P.writeDoc) P.writeDoc={blocks:[], groups:[]};
  if(P.writeDoc && repairDuplicateIds()) save();
  const pd=P.plotDoc;
  const head=document.createElement("div"); head.className="card";
  head.innerHTML=`<div class="card-h2-row"><h2>${ICONS.image} 콘티제작</h2>${submitBtnHtml()}</div>`
    +'<p class="hint">글쓰기 탭에서 만든 장면 블록과 같은 행에 콘티를 배치합니다. 왼쪽은 글, 오른쪽은 콘티예요. 순서를 옮기면 글과 콘티가 함께 움직입니다.</p>';
  app.appendChild(head);
  /* 2026-11-05: 플롯이 여러 개면 어느 플롯의 글로 콘티를 만들지 고른다 */
  ensurePlots(P);
  const writes=writeEntries();
  const actW=writes.some(x=>x.id===P.activePlotId);
  if(writes.length>1 || (writes.length && !actW)){
    const row=document.createElement('div'); row.className='plot-switch-row';
    const lb=document.createElement('label'); lb.textContent='글쓰기 ';
    const sel=document.createElement('select'); sel.className='plot-switch-select';
    if(!actW){ const o=document.createElement('option'); o.value=''; o.textContent='고르세요…'; o.selected=true; o.disabled=true; sel.appendChild(o); }
    writes.forEach(pl=>{ const o=document.createElement('option'); o.value=pl.id; o.textContent=pl.name; if(pl.id===P.activePlotId) o.selected=true; sel.appendChild(o); });
    sel.onchange=()=>{ selectPlot(sel.value); render(); };
    lb.appendChild(sel); row.appendChild(lb); head.appendChild(row);
  }
  wireSubmitBtn(head,"storyboard");

  if(!pd || !(pd.sections||[]).length || !(P.writeDoc.blocks||[]).length){
    const c2=document.createElement("div"); c2.className="card";
    c2.innerHTML='<p class="hint">먼저 <b>글쓰기</b> 탭에서 장면 블록을 만들어 주세요.</p>';
    app.appendChild(c2);
    return;
  }
  if(typeof getToken!=="function" || !getToken()){
    const c3=document.createElement("div"); c3.className="card";
    c3.innerHTML='<p class="hint">콘티 이미지를 서버에 저장하려면 로그인이 필요합니다.</p>';
    app.appendChild(c3);
    return;
  }

  const layout=document.createElement("div"); layout.className="storyboard-layout";
  app.appendChild(layout);

  let rowNo=0;
  /* 2026-09-10: 대사 번호 — 콘티 전체를 통틀어 1부터 이어지는 연속 번호(칸이 바뀌어도 이어짐).
     칸 순서(위 → 아래)대로 세야 하므로 행을 그리는 순서 그대로 하나의 카운터를 넘겨준다. */
  const dlgNo={n:0};
  pd.sections.forEach(sec=>{
    const secBlocks=blocksOfSection(sec.id);
    if(!secBlocks.length) return;
    const section=document.createElement("div"); section.className="sb-section";
    const div=document.createElement("div"); div.className="sb-divider";
    div.innerHTML=`<span class="wd-name">${esc(sec.name)}</span>`;
    section.appendChild(div);
    const list=document.createElement("div"); list.className="sb-rowlist"; list.dataset.sec=sec.id;
    secBlocks.forEach(bl=>{ list.appendChild(storyboardRow(bl, ++rowNo, dlgNo)); });
    section.appendChild(list);
    setupStoryboardRowDnD(list, layout);
    layout.appendChild(section);
  });
}

function storyboardRow(bl, no, dlgNo){
  const row=document.createElement("div"); row.className="sb-row"; row.draggable=true; row.dataset.id=bl.id;
  row.addEventListener("dragstart", ()=>{ row.classList.add("dragging"); dndDropHandled=false; });
  row.addEventListener("dragend", ()=>{ row.classList.remove("dragging"); if(!dndDropHandled) commitStoryboardOrder(row.closest(".storyboard-layout")); });

  const handle=document.createElement("span"); handle.className="sb-row-handle"; handle.innerHTML=ICONS.grip; handle.title="드래그해서 순서 이동 (글과 콘티가 함께 이동합니다)";
  row.appendChild(handle);
  const num=document.createElement("span"); num.className="sb-row-num"; num.textContent=no;
  row.appendChild(num);

  const textCell=document.createElement("div"); textCell.className="sb-text-cell";
  const title=document.createElement("div"); title.className="sb-text-title"; title.textContent=bl.title||"(제목 없음)";
  textCell.appendChild(title);
  const body=document.createElement("div"); body.className="sb-text-body";
  const texts=(bl.items||[]).filter(it=>(it.text||"").trim().length)
    .map(it=> it.type==="line"
      ? ((dlgNo ? (++dlgNo.n)+". " : "")+(it.char||"(미지정)")+": "+it.text.trim())
      : it.text.trim());
  body.textContent=texts.length?texts.join("\n"):"(내용 없음)";
  textCell.appendChild(body);
  row.appendChild(textCell);

  const sbCell=document.createElement("div"); sbCell.className="sb-storyboard-cell";
  sbCell.appendChild(storyboardSlot(bl));
  row.appendChild(sbCell);

  return row;
}

function storyboardSlot(bl){
  const wrap=document.createElement("div"); wrap.className="sb-slot";
  if(bl.storyboard && bl.storyboard.key){
    const sz=sbSizeOf(bl.storyboard.size);
    const tw=document.createElement("div"); tw.className="sb-thumb-wrap";
    const img=document.createElement("img");
    img.src="/api/storyboard-image?key="+encodeURIComponent(bl.storyboard.key);
    sbThumbStyle(img, sz);
    img.alt="콘티";
    tw.appendChild(img);
    const actions=document.createElement("div"); actions.className="sb-thumb-actions";
    actions.appendChild(iconBtn(ICONS.pencil, "다시 그리기", ()=>openSizePicker(bl, size=>openDrawPage(bl, size))));
    actions.appendChild(iconBtn(ICONS.upload, "이미지로 교체", ()=>triggerStoryboardUpload(bl)));
    actions.appendChild(iconBtn(ICONS.trash, "삭제", ()=>deleteStoryboardSlot(bl)));
    tw.appendChild(actions);
    wrap.appendChild(tw);
  }else{
    const ph=document.createElement("div"); ph.className="sb-placeholder";
    ph.innerHTML='<span class="hint">아직 콘티가 없습니다</span>';
    const btnRow=document.createElement("div"); btnRow.className="sb-placeholder-actions";
    const upBtn=document.createElement("button"); upBtn.type="button"; upBtn.className="btn ghost sm icon-btn";
    upBtn.innerHTML=ICONS.upload+" 이미지 업로드";
    upBtn.onclick=()=>triggerStoryboardUpload(bl);
    const drawBtn=document.createElement("button"); drawBtn.type="button"; drawBtn.className="btn ghost sm icon-btn";
    drawBtn.innerHTML=ICONS.pencil+" 직접 그리기";
    drawBtn.onclick=()=>openSizePicker(bl, size=>openDrawPage(bl, size));
    btnRow.append(upBtn, drawBtn);
    ph.appendChild(btnRow);
    wrap.appendChild(ph);
  }
  return wrap;
}

/* 콘티 블록 드래그앤드롭 — 글쓰기 탭과 동일한 P.writeDoc.blocks 배열을 그대로 재정렬하므로
   글 블록·콘티 블록이 항상 하나의 그룹으로 함께 움직인다 */
function setupStoryboardRowDnD(list, layout){
  list.addEventListener("dragover", e=>{
    const dragging=layout.querySelector(".sb-row.dragging");
    if(!dragging) return;
    e.preventDefault();
    const after=getDragAfterEl(list, e.clientY, ".sb-row:not(.dragging)");
    if(after==null) list.appendChild(dragging);
    else list.insertBefore(dragging, after);
  });
  list.addEventListener("drop", e=>{
    if(!layout.querySelector(".sb-row.dragging")) return;
    e.preventDefault();
    commitStoryboardOrder(layout);
  });
}
function commitStoryboardOrder(layout){
  const map={}; (P.writeDoc.blocks||[]).forEach(b=>map[b.id]=b);
  const arr=[];
  layout.querySelectorAll(".sb-rowlist").forEach(list=>{
    const secId=list.dataset.sec;
    list.querySelectorAll(".sb-row").forEach(el=>{ const b=map[el.dataset.id]; if(b){ b.sectionId=secId; arr.push(b); } });
  });
  (P.writeDoc.blocks||[]).forEach(b=>{ if(arr.indexOf(b)<0) arr.push(b); });
  P.writeDoc.blocks=arr;
  dndDropHandled=true;
  save(); render();
}

/* 이미지 업로드 — 원본 크기와 무관하게 항상 압축을 거쳐 300KB 이하로 맞춘 뒤 서버(R2)에 저장 */
function triggerStoryboardUpload(bl){
  const input=document.createElement("input");
  input.type="file"; input.accept="image/*"; input.style.display="none";
  document.body.appendChild(input);
  input.onchange=()=>{
    const file=input.files && input.files[0];
    document.body.removeChild(input);
    if(!file) return;
    if(!file.type || !file.type.startsWith("image/")){ alert("이미지 파일만 업로드할 수 있습니다."); return; }
    const reader=new FileReader();
    reader.onload=()=>{
      const img=new Image();
      img.onload=()=>{
        compressImageToLimit(img, 300*1024, blob=>{
          if(!blob){ alert("이미지 처리에 실패했습니다."); return; }
          saveStoryboardDrawing(bl, blob, null, (bl.storyboard && bl.storyboard.size) || "medium");
        });
      };
      img.onerror=()=>alert("이미지를 불러오지 못했습니다.");
      img.src=reader.result;
    };
    reader.onerror=()=>alert("파일을 읽지 못했습니다.");
    reader.readAsDataURL(file);
  };
  input.click();
}

/* 업로드 이미지 압축: 화질을 먼저 낮추고, 그래도 크면 크기까지 단계적으로 줄여 300KB 이하로 맞춘다 */
function compressImageToLimit(img, maxBytes, cb){
  const MAX_DIM=1400;
  const scaleCap=Math.min(1, MAX_DIM/Math.max(img.width, img.height, 1));
  let w=Math.max(1, Math.round(img.width*scaleCap)), h=Math.max(1, Math.round(img.height*scaleCap));
  const canvas=document.createElement("canvas");
  const ctx=canvas.getContext("2d");
  function render(cw,ch){
    canvas.width=cw; canvas.height=ch;
    ctx.fillStyle="#fff"; ctx.fillRect(0,0,cw,ch);
    ctx.drawImage(img,0,0,cw,ch);
  }
  render(w,h);
  let quality=0.9, scale=1, attempts=0;
  function attempt(){
    attempts++;
    canvas.toBlob(blob=>{
      if(!blob){ cb(null); return; }
      if(blob.size<=maxBytes || attempts>18){ cb(blob); return; }
      if(quality>0.4){ quality-=0.1; }
      else { scale*=0.85; render(Math.max(1,Math.round(w*scale)), Math.max(1,Math.round(h*scale))); quality=0.7; }
      attempt();
    }, "image/jpeg", quality);
  }
  attempt();
}
/* 콘티 칸별 업로드 용량 상한 — 큰 칸은 세로가 길어 선이 많이 들어가므로 여유를 더 준다.
   (2026-09-09) 서버(functions/api/storyboard-image.js)의 상한 600KB보다 반드시 작아야 한다. */
function sbMaxBytes(sizeKey){ const s=sbSizeOf(sizeKey); return (s.w*s.h)>=600000 ? 500*1024 : 300*1024; }

/* 캔버스(직접 그리기) 압축 — 화질을 단계적으로 낮추고, 그래도 모자라면 그림 크기(해상도)까지 줄여
   maxBytes 이하로 맞춘다.
   (2026-09-09) 예전에는 화질만 낮췄기 때문에(최저 0.3에서 포기) 큰 칸에 색을 꽉 채워 그리면 목표
   용량을 못 맞춘 채 그대로 업로드돼 서버에서 "용량이 너무 큽니다"로 거부됐고, 그 순간 그림이
   사라졌다. 이제는 반드시 상한 아래로 줄여서 올린다. */
function compressCanvasToLimit(canvas, maxBytes, cb){
  const w0=canvas.width, h0=canvas.height;
  let work=canvas, quality=0.92, scale=1, attempts=0;
  function shrink(){
    scale*=0.85;
    const w=Math.max(1,Math.round(w0*scale)), h=Math.max(1,Math.round(h0*scale));
    const c=document.createElement("canvas"); c.width=w; c.height=h;
    const cx=c.getContext("2d");
    cx.fillStyle="#fff"; cx.fillRect(0,0,w,h);
    cx.drawImage(canvas,0,0,w,h);
    work=c; quality=0.7;
  }
  function attempt(){
    attempts++;
    work.toBlob(blob=>{
      if(!blob){ cb(null); return; }
      if(blob.size<=maxBytes || attempts>20){ cb(blob); return; }
      if(quality>0.4) quality-=0.1; else shrink();
      attempt();
    }, "image/jpeg", quality);
  }
  attempt();
}

/* blob.type을 그대로 보낸다 — 합친 그림은 image/jpeg, 층 3장은 투명도를 지켜야 하므로 image/png */
/* opts.fileCheck(2026-11-24, 파일 제출 과제): 원본 크기를 X-File-Size로 보내 서버가 받은 바이트 수와 대조하고
   (전송 중 잘림 방지), 서버도 JPEG/PNG가 끝까지 온전한지 검사한다. 응답의 size도 다시 맞춰 본다. */
/* 2026-12-14: 파일 제출이 "파일을 올리는 데 실패했습니다"로만 끝나 원인을 알 수 없던 문제 — 실패 이유를
   lastUploadError에 남겨 제출 화면의 알림에 함께 보여 주고, 서버가 이유를 말하지 않은 실패(인터넷 끊김,
   Cloudflare 5xx, 덜 받은 전송)는 한 번 더 자동으로 올려 본다. 서버가 이유를 말한 거절(용량·손상)은 다시 하지 않는다. */
let lastUploadError="";
async function uploadStoryboardBlob(blob, opts){
  const token=typeof getToken==="function" ? getToken() : null;
  if(!token){ lastUploadError="로그인이 풀렸습니다. 다시 로그인한 뒤 제출해 주세요"; return null; }
  const check=!!(opts && opts.fileCheck);
  const tries=check?2:1;
  for(let t=0;t<tries;t++){
    try{
      const headers={"Authorization":"Bearer "+token, "Content-Type":(blob&&blob.type)||"image/jpeg"};
      if(check){ headers["X-File-Check"]="1"; headers["X-File-Size"]=String(blob.size); }
      const r=await fetch("/api/storyboard-image", {method:"POST", headers, body:blob});
      if(!r.ok){
        const e=await r.json().catch(()=>null);
        if(e && e.error){ lastUploadError=e.error; return null; }      /* 서버가 거절 이유를 말함 — 다시 해도 같다 */
        lastUploadError=`서버가 응답하지 않았습니다(오류 ${r.status})`;
        continue;
      }
      const j=await r.json().catch(()=>null);
      if(check && j && j.size!=null && Number(j.size)!==blob.size){ lastUploadError="파일이 끝까지 전송되지 않았습니다"; continue; }
      if(j && j.key) return j.key;
      lastUploadError="서버 응답을 읽지 못했습니다";
    }catch(e){ lastUploadError="인터넷 연결이 끊겼거나 서버에 닿지 못했습니다"; }
  }
  return null;
}
async function deleteStoryboardImage(key){
  const token=typeof getToken==="function" ? getToken() : null;
  if(!token || !key) return;
  /* 2026-11-24: 아직 이 계정 데이터 어딘가에서 쓰는 그림이면 지우지 않는다 — [이전 버전에서 꺼내오기]로 꺼낸 사본 작품은
     원본과 같은 그림(key)을 함께 쓰므로, 한쪽에서 지우면 다른 쪽 그림까지 사라졌다. (호출하는 곳은 모두 참조를 먼저 뺀 뒤 부른다) */
  try{ if(JSON.stringify(DB).indexOf(key)>=0) return; }catch(e){}
  try{ await fetch("/api/storyboard-image?key="+encodeURIComponent(key), {method:"DELETE", headers:{"Authorization":"Bearer "+token}}); }catch(e){}
}
/* 콘티 이미지를 R2에서 새 key로 복제(다시 업로드) — 과제 제출 시 스냅샷을 만들거나(원본이 이후
   학생이 콘티를 다시 그려도 안 바뀌게), 교수 피드백 라운드에서 현재 이미지를 그대로 이어서
   그리기 시작할 때 사용한다. 실패하면 null 반환. */
async function duplicateStoryboardImage(key){
  try{
    const r=await fetch("/api/storyboard-image?key="+encodeURIComponent(key));
    if(!r.ok) return null;
    const blob=await r.blob();
    return await uploadStoryboardBlob(blob);
  }catch(e){ return null; }
}
/* 손에 들고 있는 콘티 블록(bl)이 아직 현재 작품에 실제로 들어있는지 확인한다.
   (2026-09-09) 그림을 그리는 동안 서버에서 작품을 다시 불러오면(auth.js loadFromServer가 DB를 통째로
   교체한다 — 인터넷이 잠깐 끊겼다가 3초 뒤 재시도로 복구되는 경우 등) bl은 버려진 옛 객체가 되고,
   거기에 저장하면 아무런 오류 없이 그림이 사라졌다. 같은 id의 블록을 현재 작품에서 다시 찾아 준다. */
function liveWriteBlock(bl){
  if(!bl) return null;
  try{
    const list=allWriteBlocksOrdered();
    if(list.indexOf(bl)>=0) return bl;
    return list.find(x=>x.id===bl.id) || null;
  }catch(e){ return bl; }
}
/* 콘티 한 칸에 딸린 모든 이미지 key(합친 그림 + 층 3장) */
function sbAllKeys(sb){
  if(!sb) return [];
  const out=[]; if(sb.key) out.push(sb.key);
  const L=sb.layers||{};
  ["sketch","color","line"].forEach(id=>{ if(L[id]) out.push(L[id]); });
  return out;
}
/* 그린 그림을 서버(R2)에 올리고 콘티 칸에 붙인다. 성공하면 true, 실패하면 false를 돌려준다 —
   호출한 쪽(그리기 페이지)은 false일 때 화면을 벗어나지 말아야 한다.
   (2026-09-14) 합친 그림 한 장에 더해 층 3장도 투명 PNG로 함께 올려 다음에 이어서 고칠 수 있게 한다. */
async function saveStoryboardDrawing(bl, flatBlob, layerBlobs, size){
  const key=await uploadStoryboardBlob(flatBlob);
  if(!key){
    alert("그림을 서버에 올리지 못했습니다.\n\n인터넷 연결을 확인한 뒤 [저장하고 나가기]를 다시 눌러 주세요.\n(그림은 화면에 그대로 남아 있습니다.)");
    return false;
  }
  const layerKeys={};
  for(const id of ["sketch","color","line"]){
    const b=layerBlobs && layerBlobs[id]; if(!b) continue;
    const k=await uploadStoryboardBlob(b);
    if(k) layerKeys[id]=k;   /* 층 하나가 실패해도 합친 그림은 이미 올라갔으므로 저장 자체는 살린다 */
  }
  const target=liveWriteBlock(bl);
  if(!target){
    alert("그리는 동안 작품 정보가 새로 불러와져서 이 칸을 찾지 못했습니다.\n\n화면을 새로고침(F5)한 뒤 다시 그려 주세요.");
    deleteStoryboardImage(key);
    Object.keys(layerKeys).forEach(id=>deleteStoryboardImage(layerKeys[id]));
    return false;
  }
  const oldKeys=sbAllKeys(target.storyboard);
  target.storyboard={key, size:sbNormalizeSize(size), layers:layerKeys};
  save();
  /* 0.6초 디바운스를 기다리지 않고 바로 서버에 올린다 — 저장 직후 창을 닫아도 유실되지 않게 */
  if(typeof forceSaveToServer==="function") forceSaveToServer();
  render();   /* 그리기 페이지가 열려 있는 동안에는 render()가 그 페이지를 그대로 두므로 안전하다 */
  const fresh=sbAllKeys(target.storyboard);
  oldKeys.filter(k=>fresh.indexOf(k)<0).forEach(deleteStoryboardImage);
  if(typeof serverSaveReady==="function" && !serverSaveReady()){
    alert("그림은 이 브라우저에 저장했지만, 지금 서버와 연결되어 있지 않아 서버에는 올라가지 않았습니다.\n\n화면을 새로고침(F5)해 서버 연결을 되살린 뒤 다시 확인해 주세요.\n이 상태로 다른 컴퓨터에서 열면 이 그림이 보이지 않습니다.");
  }
  return true;
}
function deleteStoryboardSlot(bl){
  if(!confirm("이 콘티를 삭제할까요?")) return;
  const keys=sbAllKeys(bl.storyboard);
  bl.storyboard=null; save(); render();
  keys.forEach(deleteStoryboardImage);
}


/* (2026-09-14) 콘티 칸 크기 고르기 · 캔버스를 PNG로 내려받기 — 그리기 도구를 개편할 때
   실수로 함께 지워졌다가 되살린 부분이다. 그리기 페이지(openDrawPage)와 PNG 저장 버튼이 이 둘을 쓴다. */
function openSizePicker(bl, onPick){
  const overlay=document.createElement("div"); overlay.className="plot-modal-overlay";
  overlay.onclick=e=>{ if(e.target===overlay) document.body.removeChild(overlay); };
  const box=document.createElement("div"); box.className="plot-modal";
  const top=document.createElement("div"); top.className="plot-picker-top";
  const ttl=document.createElement("span"); ttl.className="plot-picker-title"; ttl.textContent="캔버스 크기 선택";
  top.append(ttl, iconBtn(ICONS.close, "닫기", ()=>document.body.removeChild(overlay)));
  box.appendChild(top);
  const list=document.createElement("div"); list.className="sb-size-list";
  Object.keys(SB_SIZES).forEach(k=>{
    const s=SB_SIZES[k];
    const b=document.createElement("button"); b.type="button"; b.className="btn ghost sb-size-btn";
    b.innerHTML=`<b>${s.label}</b><span class="hint">${sbSizeText(s)}</span>`;
    b.onclick=()=>{ document.body.removeChild(overlay); onPick(k); };
    list.appendChild(b);
  });
  /* (2026-09-15) 프리사이즈 — 가로는 690px 그대로, 세로만 직접 적는다(200~3000px) */
  const free=document.createElement("div"); free.className="sb-size-free";
  const freeTitle=document.createElement("b"); freeTitle.textContent="프리사이즈";
  const freeHint=document.createElement("span"); freeHint.className="hint";
  freeHint.textContent=`가로 ${SB_FREE_W}px 고정 · 세로는 직접 (${SB_FREE_MIN_H}~${SB_FREE_MAX_H}px)`;
  const freeRow=document.createElement("div"); freeRow.className="sb-size-free-row";
  const freeInput=document.createElement("input");
  freeInput.type="number"; freeInput.min=String(SB_FREE_MIN_H); freeInput.max=String(SB_FREE_MAX_H);
  freeInput.step="10"; freeInput.value=String(SB_FREE_DEFAULT_H); freeInput.className="sb-size-free-input";
  const freeUnit=document.createElement("span"); freeUnit.className="hint"; freeUnit.textContent="px";
  const freeBtn=document.createElement("button"); freeBtn.type="button"; freeBtn.className="btn sm";
  freeBtn.textContent="이 크기로";
  const pickFree=()=>{
    const raw=Number(freeInput.value);
    if(!(raw>=SB_FREE_MIN_H && raw<=SB_FREE_MAX_H)){
      alert(`세로는 ${SB_FREE_MIN_H}px부터 ${SB_FREE_MAX_H}px까지 정할 수 있습니다.`); return;
    }
    document.body.removeChild(overlay); onPick(sbFreeKey(raw));
  };
  freeBtn.onclick=pickFree;
  freeInput.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); pickFree(); } };
  freeRow.append(freeInput, freeUnit, freeBtn);
  free.append(freeTitle, freeHint, freeRow);
  list.appendChild(free);
  box.appendChild(list);
  overlay.appendChild(box);
  document.body.appendChild(overlay);
}

/* 그리는 중인 캔버스를 내 컴퓨터에 PNG 파일로 내려받는다 (저장 후 종료와는 별개로, 서버에
   올리지 않고 그림만 따로 보관하고 싶을 때 쓴다 — 2026-09-14) */
function downloadCanvasPng(canvas, baseName){
  const stamp=new Date().toISOString().slice(0,16).replace(/[-:]/g,"").replace("T","_");
  const name=(baseName||"콘티").replace(/[\\/:*?"<>|]/g,"_")+"_"+stamp+".png";
  const finish=url=>{
    const a=document.createElement("a"); a.href=url; a.download=name;
    document.body.appendChild(a); a.click(); a.remove();
  };
  try{
    if(canvas.toBlob){
      canvas.toBlob(blob=>{
        if(!blob){ alert("PNG로 저장하지 못했습니다."); return; }
        const url=URL.createObjectURL(blob);
        finish(url);
        setTimeout(()=>URL.revokeObjectURL(url), 10000);
      }, "image/png");
    } else finish(canvas.toDataURL("image/png"));
  }catch(_){ alert("PNG로 저장하지 못했습니다."); }
}

/* ===== 🎨 그리기 도구 (2026-09-14 전면 개편) =====
   콘티 그리기 · 캐릭터 이미지 그리기 · 교수 첨삭이 모두 이 엔진 하나를 함께 쓴다.

   [레이어] <canvas> 세 장을 CSS로 겹쳐 놓았다. 아래에서 위로 스케치 → 채색 → 선 순서.
     합성을 따로 계산하지 않으므로 확대해도 느려지지 않는다. 맨 아래 base 캔버스는 흰 종이
     (교수 첨삭에서는 학생이 낸 원본 그림)이며 사용자가 직접 그릴 수 없다.
   [저장] 화면에 보이는 그대로 한 장(JPEG)으로 합쳐 올리고, 레이어 세 장도 투명 PNG로 따로 올린다.
     그래서 다음에 다시 열면 레이어가 그대로 살아난다(용량은 합친 그림의 약 1.4배 — 2026-09-14 실측).
   [실행 취소] 획 하나가 끝날 때마다 "바뀐 레이어 한 장"만 PNG로 기억한다(30단계).
*/
const DRAW_UNDO_LIMIT=30;
/* 아래에서 위로 쌓이는 순서 그대로 나열한다(스케치가 맨 아래, 선이 맨 위) */
const DRAW_LAYERS=[
  {id:"sketch", label:"스케치", opacity:0.45},
  {id:"color",  label:"채색",   opacity:1},
  {id:"line",   label:"선",     opacity:1}
];
const DRAW_BRUSHES=[
  {id:"pen",    label:"펜",   hint:"또렷한 선. 태블릿에서는 누르는 힘에 따라 굵기가 변합니다"},
  {id:"marker", label:"마커", hint:"반투명하게 겹쳐 칠해집니다. 넓은 면을 칠할 때"},
  {id:"pencil", label:"연필", hint:"거친 질감. 밑그림·스케치에 어울립니다"}
];
const DRAW_GUIDES=[
  {id:"none",   label:"없음"},
  {id:"thirds", label:"3분할"},
  {id:"cross",  label:"중앙선"},
  {id:"grid",   label:"격자"},
  {id:"persp",  label:"소실점"}
];
/* 팔레트 — 5줄 × 5칸. 무채색 / 살구·갈색 / 파랑 / 초록 / 노랑·보라 계열 */
const DRAW_PALETTE=[
  "#2c2a26","#6b6560","#9a948d","#c9c4bd","#ffffff",
  "#7d2b1f","#c4654a","#e08b62","#f0c9a0","#f7e4d0",
  "#1f4470","#4a7fc4","#7ba7dd","#a9cbe8","#d7e7f5",
  "#2e6b52","#5a8f6b","#8fbf90","#c8dfae","#e7f0cf",
  "#8a6b2a","#c4a34a","#e2cc74","#8a4ac4","#c44a91"
];

/* 그리기 설정은 브라우저(개인)별로 마지막에 고른 값을 기억한다 */
function drawLsGet(k,d){ try{ const v=localStorage.getItem(k); return v===null?d:v; }catch(_){ return d; } }
function drawLsSet(k,v){ try{ localStorage.setItem(k,String(v)); }catch(_){ } }
function loadDrawWidth(){ const n=Number(drawLsGet("storyhelper_drawWidth",4)); return (n>=1 && n<=40) ? n : 4; }
function saveDrawWidth(n){ drawLsSet("storyhelper_drawWidth", n); }
/* 지우개는 붓과 굵기를 따로 기억한다(기본 12) */
function loadDrawEraserWidth(){ const n=Number(drawLsGet("storyhelper_drawEraserWidth",12)); return (n>=1 && n<=40) ? n : 12; }
function saveDrawEraserWidth(n){ drawLsSet("storyhelper_drawEraserWidth", n); }
function loadDrawRecentColors(){
  try{ const a=JSON.parse(drawLsGet("storyhelper_drawRecent","[]")); return Array.isArray(a)?a.slice(0,8):[]; }
  catch(_){ return []; }
}
function pushDrawRecentColor(c){
  const list=loadDrawRecentColors().filter(x=>x!==c);
  list.unshift(c);
  drawLsSet("storyhelper_drawRecent", JSON.stringify(list.slice(0,8)));
}

/* 지금 화면에 열려 있는 그리기 편집기(Ctrl+Z가 어디로 갈지 결정한다). 편집기를 닫으면 null로 되돌린다 */
let activeDrawEditor=null;

/* 레이어 한 장이 완전히 비어 있는지(아무것도 안 그렸는지) 확인 — 빈 레이어는 서버에 올리지 않는다 */
function isCanvasEmpty(canvas){
  try{
    const d=canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height).data;
    for(let i=3;i<d.length;i+=4){ if(d[i]!==0) return false; }
    return true;
  }catch(_){ return false; }   /* 읽지 못하면 "내용이 있다"고 보고 그대로 올린다 */
}
/* 투명 PNG를 maxBytes 이하로 맞춘다(투명도를 지켜야 하므로 JPEG로 바꿀 수 없어 해상도를 줄인다) */
function compressLayerPng(canvas, maxBytes, cb){
  let work=canvas, scale=1, tries=0;
  function attempt(){
    tries++;
    work.toBlob(blob=>{
      if(!blob){ cb(null); return; }
      if(blob.size<=maxBytes){ cb(blob); return; }
      if(tries>8){ cb(null); return; }   /* 끝내 못 줄이면 레이어 보관은 포기하고 합친 그림만 남긴다 */
      scale*=0.8;
      const w=Math.max(1,Math.round(canvas.width*scale)), h=Math.max(1,Math.round(canvas.height*scale));
      const c=document.createElement("canvas"); c.width=w; c.height=h;
      c.getContext("2d").drawImage(canvas,0,0,w,h);
      work=c; attempt();
    }, "image/png");
  }
  attempt();
}

/* ---------------------------------------------------------------------------
   그리기 편집기 본체. 화면에 붙일 DOM(el)과 조작용 함수들을 돌려준다.
   opts = {
     w,h        : 그림의 실제 해상도(px)
     baseUrl    : (선택) 맨 아래 고정 배경으로 깔 이미지 주소 — 교수 첨삭에서 학생 원본
     preload    : (선택) {sketch,color,line} 레이어 이미지 주소 / {flat} 옛 방식으로 저장된 그림 한 장
     onReady    : (선택) 불러오기가 끝났을 때 호출
     compact    : (선택) true면 도구 패널을 좁게(팝업용)
   }
--------------------------------------------------------------------------- */
function createDrawEditor(opts){
  const W=opts.w, H=opts.h;
  /* 굵기 1이 그림 크기와 상관없이 비슷해 보이도록 보정(1600px 원본에서 실처럼 얇아지는 것 방지) */
  const wScale=Math.max(1, Math.max(W,H)/560);

  const el=document.createElement("div"); el.className="draw-editor"+(opts.compact?" compact":"");
  const side=document.createElement("div"); side.className="draw-side";
  const main=document.createElement("div"); main.className="draw-main";
  el.append(side, main);

  /* ---- 상태 ---- */
  let curColor=drawLsGet("storyhelper_drawColor", DRAW_PALETTE[0]);
  let curWidth=loadDrawWidth();
  let curEraserWidth=loadDrawEraserWidth();
  let brush=drawLsGet("storyhelper_drawBrush","pen");
  let guide=drawLsGet("storyhelper_drawGuide","none");
  let usePressure=drawLsGet("storyhelper_drawPressure","1")==="1";
  let erasing=false, filling=false, activeId="line", scale=1, ready=false, failed=false;
  let fillTol=Number(drawLsGet("storyhelper_drawFillTol",32)); if(!(fillTol>=0&&fillTol<=120)) fillTol=32;
  if(!DRAW_BRUSHES.some(b=>b.id===brush)) brush="pen";
  if(!DRAW_GUIDES.some(g=>g.id===guide)) guide="none";
  const layers={};

  /* ---- 캔버스 쌓기 ---- */
  const viewport=document.createElement("div"); viewport.className="draw-viewport";
  const pad=document.createElement("div"); pad.className="draw-pad";
  const stage=document.createElement("div"); stage.className="draw-stage";
  pad.appendChild(stage); viewport.appendChild(pad);
  function mkCanvas(cls){
    const c=document.createElement("canvas"); c.className="draw-layer-canvas "+cls;
    c.width=W; c.height=H; stage.appendChild(c); return c;
  }
  const baseCanvas=mkCanvas("is-base"), baseCtx=baseCanvas.getContext("2d");
  baseCtx.fillStyle="#fff"; baseCtx.fillRect(0,0,W,H);
  DRAW_LAYERS.forEach(L=>{
    const c=mkCanvas("is-"+L.id);
    c.style.opacity=String(L.opacity);
    layers[L.id]={canvas:c, ctx:c.getContext("2d"), visible:true, opacity:L.opacity, label:L.label};
  });
  const guideCanvas=mkCanvas("is-guide"), guideCtx=guideCanvas.getContext("2d");

  /* ---- 확대/축소 ---- */
  function applyScale(){
    const cssW=Math.max(1,Math.round(W*scale)), cssH=Math.max(1,Math.round(H*scale));
    stage.style.width=cssW+"px"; stage.style.height=cssH+"px";
    stage.querySelectorAll("canvas").forEach(c=>{ c.style.width=cssW+"px"; c.style.height=cssH+"px"; });
    if(zoomLabel) zoomLabel.textContent=Math.round(scale*100)+"%";
    drawGuides();
  }
  function setScale(next, anchor){
    const old=scale;
    scale=Math.min(8, Math.max(0.1, next));
    /* 화면에서 보던 지점이 그대로 남도록 스크롤 위치를 함께 옮긴다 */
    const r=viewport.getBoundingClientRect();
    const ax=anchor ? anchor.x-r.left : r.width/2;
    const ay=anchor ? anchor.y-r.top  : r.height/2;
    const sx=(viewport.scrollLeft+ax)/old, sy=(viewport.scrollTop+ay)/old;
    applyScale();
    viewport.scrollLeft=sx*scale-ax; viewport.scrollTop=sy*scale-ay;
  }
  function fitToViewport(){
    const r=viewport.getBoundingClientRect();
    const availW=Math.max(120, r.width-36), availH=Math.max(120, r.height-36);
    scale=Math.min(availW/W, availH/H);
    if(scale>2) scale=2;
    if(!(scale>0.05)) scale=1;
    applyScale();
  }

  /* ---- 가이드선 ---- */
  function drawGuides(){
    guideCtx.clearRect(0,0,W,H);
    if(guide==="none") return;
    const lw=Math.max(0.5, 1/Math.max(scale,0.05));
    guideCtx.save();
    guideCtx.strokeStyle="rgba(40,120,220,0.45)"; guideCtx.lineWidth=lw;
    guideCtx.setLineDash([lw*6, lw*5]);
    const line=(x0,y0,x1,y1)=>{ guideCtx.beginPath(); guideCtx.moveTo(x0,y0); guideCtx.lineTo(x1,y1); guideCtx.stroke(); };
    if(guide==="thirds"){
      for(let i=1;i<3;i++){ line(W*i/3,0,W*i/3,H); line(0,H*i/3,W,H*i/3); }
    }else if(guide==="cross"){
      line(W/2,0,W/2,H); line(0,H/2,W,H/2);
    }else if(guide==="grid"){
      const step=Math.max(20, Math.round(Math.min(W,H)/10));
      for(let x=step;x<W;x+=step) line(x,0,x,H);
      for(let y=step;y<H;y+=step) line(0,y,W,y);
    }else if(guide==="persp"){
      const cx=W/2, cy=H/2;
      line(0,cy,W,cy);
      const R=Math.hypot(W,H);
      for(let a=0;a<180;a+=15){
        const rad=a*Math.PI/180;
        line(cx-Math.cos(rad)*R, cy-Math.sin(rad)*R, cx+Math.cos(rad)*R, cy+Math.sin(rad)*R);
      }
    }
    guideCtx.restore();
  }

  /* ---- 실행 취소 ---- */
  const undoStack=[], redoStack=[];
  function grab(id){ try{ return layers[id].canvas.toDataURL("image/png"); }catch(_){ return null; } }
  function paint(id, url, done){
    const L=layers[id];
    const img=new Image();
    img.onload=()=>{ L.ctx.globalCompositeOperation="source-over"; L.ctx.globalAlpha=1;
      L.ctx.clearRect(0,0,W,H); L.ctx.drawImage(img,0,0,W,H); done&&done(); };
    img.onerror=()=>done&&done();
    img.src=url;
  }
  function snapshot(id){
    const url=grab(id||activeId); if(!url) return;
    undoStack.push({id:id||activeId, url});
    if(undoStack.length>DRAW_UNDO_LIMIT) undoStack.shift();
    redoStack.length=0;
    refreshUndoBtns();
  }
  let busy=false;
  function undo(){
    if(busy || !undoStack.length) return;
    const e=undoStack.pop(), cur=grab(e.id); busy=true;
    paint(e.id, e.url, ()=>{ if(cur){ redoStack.push({id:e.id, url:cur}); if(redoStack.length>DRAW_UNDO_LIMIT) redoStack.shift(); } busy=false; refreshUndoBtns(); });
  }
  function redo(){
    if(busy || !redoStack.length) return;
    const e=redoStack.pop(), cur=grab(e.id); busy=true;
    paint(e.id, e.url, ()=>{ if(cur){ undoStack.push({id:e.id, url:cur}); } busy=false; refreshUndoBtns(); });
  }

  /* ---- 그리기 ---- */
  let drawing=false, lastX=0, lastY=0, markerPts=null, strokeBase=null;
  function pos(e){
    const r=stage.getBoundingClientRect();
    return {x:(e.clientX-r.left)*(W/r.width), y:(e.clientY-r.top)*(H/r.height)};
  }
  function pressureOf(e){
    if(!usePressure || e.pointerType==="mouse" || !(e.pressure>0)) return 1;
    return 0.3+1.4*e.pressure;   /* 0.3배 ~ 1.7배 (보통 힘 0.5에서 1배) */
  }
  function strokeWidth(e){
    /* 지우개일 때는 지우개 전용 굵기를 쓴다(붓 종류·마커 보정은 적용하지 않는다) */
    if(erasing) return Math.max(0.5, curEraserWidth*wScale*pressureOf(e));
    return Math.max(0.5, curWidth*wScale*pressureOf(e)*(brush==="marker"?1.8:1));
  }
  function ctxOf(){ return layers[activeId].ctx; }
  function beginCtx(){
    const ctx=ctxOf();
    ctx.globalCompositeOperation = erasing ? "destination-out" : "source-over";
    ctx.globalAlpha = erasing ? 1 : (brush==="pencil" ? 0.30 : 1);
    ctx.strokeStyle=curColor; ctx.fillStyle=curColor;
    ctx.lineCap="round"; ctx.lineJoin="round";
  }
  function resetCtx(){ const ctx=ctxOf(); ctx.globalCompositeOperation="source-over"; ctx.globalAlpha=1; }
  function pencilSeg(ctx,x0,y0,x1,y1,w){
    const dx=x1-x0, dy=y1-y0, dist=Math.hypot(dx,dy);
    const n=Math.max(1, Math.ceil(dist/Math.max(0.8,w*0.22)));
    for(let i=0;i<=n;i++){
      const t=i/n;
      const jx=(Math.random()-0.5)*w*0.75, jy=(Math.random()-0.5)*w*0.75;
      ctx.beginPath();
      ctx.arc(x0+dx*t+jx, y0+dy*t+jy, w*(0.16+Math.random()*0.2), 0, Math.PI*2);
      ctx.fill();
    }
  }
  /* ===== 채우기(페인트통) =====
     경계는 "지금 화면에 보이는 그대로"(base + 보이는 층 전부)에서 찾고, 색은 고른 층에만 칠한다.
     그래야 선 층에 그린 윤곽 안쪽을 채색 층에 칠할 수 있다(층마다 따로 보면 빈 층은 화면 전체가 칠해진다).
     칠한 뒤 2px 넓히는 이유: 선 가장자리는 부드럽게(반투명하게) 그려져서, 딱 맞게 칠하면 흰 테두리가 남는다. */
  const FILL_EXPAND=2;
  function hexToRgb(h){
    const m=/^#?([0-9a-f]{6})$/i.exec(String(h).trim());
    if(!m) return {r:0,g:0,b:0};
    const n=parseInt(m[1],16);
    return {r:(n>>16)&255, g:(n>>8)&255, b:n&255};
  }
  function floodFill(fx, fy){
    const x0=Math.round(fx), y0=Math.round(fy);
    if(x0<0||y0<0||x0>=W||y0>=H) return;
    let data;
    try{ data=flatten().getContext("2d").getImageData(0,0,W,H).data; }
    catch(_){ alert("채우기를 할 수 없습니다. 화면을 새로고침(F5)한 뒤 다시 시도해 주세요."); return; }
    const s0=(y0*W+x0)*4, r0=data[s0], g0=data[s0+1], b0=data[s0+2];
    const tol=fillTol*fillTol*3;
    const match=i=>{
      const q=i*4, dr=data[q]-r0, dg=data[q+1]-g0, db=data[q+2]-b0;
      return dr*dr+dg*dg+db*db<=tol;
    };
    /* 가로줄 단위로 번져 나가는 방식(재귀보다 빠르고 큰 그림에서도 안전하다) */
    let mask=new Uint8Array(W*H);
    const stack=[y0*W+x0]; mask[y0*W+x0]=1;
    while(stack.length){
      const seed=stack.pop(), sy=(seed/W)|0;
      let xl=seed-sy*W, xr=xl;
      while(xl>0 && match(sy*W+xl-1)) xl--;
      while(xr<W-1 && match(sy*W+xr+1)) xr++;
      for(let x=xl;x<=xr;x++){
        const i=sy*W+x; mask[i]=1;
        if(sy>0){ const j=i-W; if(!mask[j] && match(j)){ mask[j]=1; stack.push(j); } }
        if(sy<H-1){ const j=i+W; if(!mask[j] && match(j)){ mask[j]=1; stack.push(j); } }
      }
    }
    for(let k=0;k<FILL_EXPAND;k++){
      const next=new Uint8Array(mask);
      for(let y=0;y<H;y++) for(let x=0;x<W;x++){
        const i=y*W+x; if(mask[i]) continue;
        if((x>0&&mask[i-1])||(x<W-1&&mask[i+1])||(y>0&&mask[i-W])||(y<H-1&&mask[i+W])) next[i]=1;
      }
      mask=next;
    }
    const tmp=document.createElement("canvas"); tmp.width=W; tmp.height=H;
    const tctx=tmp.getContext("2d");
    const out=tctx.createImageData(W,H), od=out.data, col=hexToRgb(curColor);
    for(let i=0;i<W*H;i++){
      if(!mask[i]) continue;
      const q=i*4; od[q]=col.r; od[q+1]=col.g; od[q+2]=col.b; od[q+3]=255;
    }
    tctx.putImageData(out,0,0);
    const ctx=ctxOf();
    ctx.globalCompositeOperation="source-over"; ctx.globalAlpha=1;
    ctx.drawImage(tmp,0,0);   /* putImageData는 기존 그림을 덮어쓰므로 캔버스로 한 번 거쳐 얹는다 */
  }
  function redrawMarker(){
    /* 마커는 획 전체를 한 번에 반투명하게 그려야 이음매가 진해지지 않는다.
       획을 긋기 직전의 레이어를 복사해 두고, 점이 늘어날 때마다 통째로 다시 그린다. */
    const ctx=ctxOf();
    ctx.globalCompositeOperation="source-over"; ctx.globalAlpha=1;
    ctx.clearRect(0,0,W,H); ctx.drawImage(strokeBase,0,0);
    ctx.globalAlpha=0.35; ctx.strokeStyle=curColor; ctx.lineCap="round"; ctx.lineJoin="round";
    ctx.lineWidth=markerPts.w;
    ctx.beginPath(); ctx.moveTo(markerPts.pts[0].x, markerPts.pts[0].y);
    for(let i=1;i<markerPts.pts.length;i++) ctx.lineTo(markerPts.pts[i].x, markerPts.pts[i].y);
    if(markerPts.pts.length===1) ctx.lineTo(markerPts.pts[0].x+0.01, markerPts.pts[0].y);
    ctx.stroke(); ctx.globalAlpha=1;
  }

  /* 손 도구 / 스페이스바 / 가운데 버튼으로 화면 밀기 */
  let panning=false, panX=0, panY=0, spaceDown=false, handTool=false;
  const pointers=new Map(); let pinchDist=0, pinchScale=1;
  /* 2026-09-17: 손바닥 무시(팜 리젝션) — 패드에서 펜으로 그릴 때 손바닥·손날이 닿으면 "두 손가락"으로
     인식돼 확대/이동이 되던 문제. 펜 모드(penOnly)면 손 터치(pointerType "touch")는 그리기·이동·확대에
     전혀 쓰지 않는다. 저장값: "1"=펜 모드, "0"=사용자가 [손 터치 허용]을 직접 켬, 없음=아직 모름
     (이때 펜이 처음 닿으면 자동으로 펜 모드가 된다). */
  let penPref=drawLsGet("storyhelper_drawPenOnly", "");
  let penOnly = penPref==="1";
  const ignoreTouch=e=>penOnly && e.pointerType==="touch";
  function setPenOnly(on, remember){
    penOnly=!!on;
    if(remember){ penPref=penOnly?"1":"0"; drawLsSet("storyhelper_drawPenOnly", penPref); }
    el.classList.toggle("pen-only", penOnly);
    if(penOnly){ pointers.forEach((v,id)=>{ if(v.touch) pointers.delete(id); }); if(pointers.size<2) pinchDist=0; }
    if(typeof refreshTouchBtn==="function") refreshTouchBtn();
  }

  /* 2026-09-17: 캔버스 바깥 회색 여백에서 시작한 획도 그려지도록, 누르기는 캔버스가 아니라
     viewport 전체에서 받는다(포인터는 stage가 붙잡으므로 이후 움직임은 캔버스 기준으로 이어진다).
     viewport에 touch-action:none을 줘서 펜·터치로 여백을 쓸어도 크롬의 뒤로가기 제스처가 걸리지 않는다. */
  viewport.addEventListener("pointerdown", e=>{
    if(!ready) return;
    /* 스크롤 막대를 누른 경우는 그리기로 치지 않는다 */
    if(e.target===viewport && (e.offsetX>=viewport.clientWidth || e.offsetY>=viewport.clientHeight)) return;
    if(e.pointerType!=="mouse" || e.button===0) e.preventDefault();
    if(e.pointerType==="pen" && !penOnly && penPref===""){ setPenOnly(true, true); }
    if(ignoreTouch(e)) return;
    pointers.set(e.pointerId, {x:e.clientX, y:e.clientY, touch:e.pointerType==="touch"});
    if(pointers.size===2){   /* 두 손가락 → 확대/축소 */
      drawing=false;
      const p=[...pointers.values()];
      pinchDist=Math.hypot(p[0].x-p[1].x, p[0].y-p[1].y); pinchScale=scale;
      return;
    }
    if(handTool || spaceDown || e.button===1){
      panning=true; panX=e.clientX; panY=e.clientY;
      stage.setPointerCapture(e.pointerId);
      return;
    }
    if(e.button!==0 && e.pointerType==="mouse") return;
    if(!layers[activeId].visible){ alert("지금 고른 층("+layers[activeId].label+")이 숨김 상태입니다. 눈 버튼을 눌러 보이게 한 뒤 그려 주세요."); return; }
    if(filling){
      const fp=pos(e);
      if(fp.x<0 || fp.y<0 || fp.x>=W || fp.y>=H) return;   /* 여백을 눌렀으면 채우지 않는다 */
      snapshot(activeId);
      floodFill(fp.x, fp.y);
      return;   /* 채우기는 한 번 누르면 끝이라 드래그로 이어 그리지 않는다 */
    }
    snapshot(activeId);
    drawing=true; stage.setPointerCapture(e.pointerId);
    const p=pos(e); lastX=p.x; lastY=p.y;
    beginCtx();
    const w=strokeWidth(e);
    if(brush==="marker" && !erasing){
      if(!strokeBase){ strokeBase=document.createElement("canvas"); strokeBase.width=W; strokeBase.height=H; }
      const sb=strokeBase.getContext("2d");
      sb.clearRect(0,0,W,H); sb.drawImage(layers[activeId].canvas,0,0);
      markerPts={pts:[p], w};
      redrawMarker();
    }else if(brush==="pencil" && !erasing){
      pencilSeg(ctxOf(), p.x,p.y,p.x,p.y, w);
    }else{
      const ctx=ctxOf();
      ctx.beginPath(); ctx.arc(p.x,p.y,w/2,0,Math.PI*2); ctx.fill();
    }
  });
  viewport.addEventListener("pointermove", e=>{
    if(ignoreTouch(e)) return;
    if(pointers.has(e.pointerId)) pointers.set(e.pointerId, {x:e.clientX, y:e.clientY, touch:e.pointerType==="touch"});
    if(pointers.size===2 && pinchDist>0){
      const p=[...pointers.values()];
      const d=Math.hypot(p[0].x-p[1].x, p[0].y-p[1].y);
      setScale(pinchScale*(d/pinchDist), {x:(p[0].x+p[1].x)/2, y:(p[0].y+p[1].y)/2});
      return;
    }
    if(panning){
      viewport.scrollLeft-=e.clientX-panX; viewport.scrollTop-=e.clientY-panY;
      panX=e.clientX; panY=e.clientY; return;
    }
    if(!drawing) return;
    const p=pos(e), w=strokeWidth(e);
    if(brush==="marker" && !erasing){
      markerPts.pts.push(p); markerPts.w=Math.max(markerPts.w, w); redrawMarker();
    }else if(brush==="pencil" && !erasing){
      pencilSeg(ctxOf(), lastX,lastY,p.x,p.y, w);
    }else{
      const ctx=ctxOf();
      ctx.lineWidth=w;
      ctx.beginPath(); ctx.moveTo(lastX,lastY); ctx.lineTo(p.x,p.y); ctx.stroke();
    }
    lastX=p.x; lastY=p.y;
  });
  function endStroke(e){
    if(e && ignoreTouch(e)) return;   /* 손바닥이 떨어져도 펜으로 긋던 선은 계속 */
    if(e && e.pointerType==="mouse" && e.type==="pointerleave" && !drawing && !panning) return;
    if(e) pointers.delete(e.pointerId);
    if(pointers.size<2) pinchDist=0;
    if(drawing){ resetCtx(); markerPts=null; }
    drawing=false; panning=false;
  }
  viewport.addEventListener("pointerup", endStroke);
  viewport.addEventListener("pointerleave", endStroke);
  viewport.addEventListener("pointercancel", endStroke);
  viewport.addEventListener("wheel", e=>{
    if(!(e.ctrlKey||e.metaKey)) return;   /* 그냥 굴리면 화면 스크롤, Ctrl+굴리면 확대/축소 */
    e.preventDefault();
    setScale(scale*(e.deltaY<0?1.12:0.89), {x:e.clientX, y:e.clientY});
  }, {passive:false});

  /* 스페이스바 = 누르고 있는 동안 화면 이동(2026-09-16 보강).
     예전에는 포커스가 body일 때만 동작해서, 도구 버튼·색·슬라이더를 한 번 누른 뒤에는 스페이스가
     그 버튼을 다시 누르는 키로 먹혔다(방식 전환·이동 토글 등이 엉뚱하게 눌림). 이제 그리기 편집기가
     켜져 있으면 글자 입력칸(텍스트·숫자 입력, textarea, 편집 가능한 영역, 선택 상자)을 빼고는 어디에
     포커스가 있든 스페이스를 화면 이동으로 가로챈다. 크게 보기 창이 떠 있을 때는 건드리지 않는다. */
  const spaceTypingTarget=t=>{
    if(!t || !t.tagName) return false;
    if(t.isContentEditable || t.tagName==="TEXTAREA" || t.tagName==="SELECT") return true;
    if(t.tagName==="INPUT") return !/^(range|checkbox|radio|button|submit|color|file)$/i.test(t.type||"");
    return false;
  };
  const spaceOwned=e=>e.code==="Space" && el.isConnected && activeDrawEditor===api
    && !spaceTypingTarget(e.target) && !document.querySelector(".draw-modal-overlay");
  const setSpacePan=on=>{ spaceDown=on; stage.classList.toggle("panning", on||handTool); };
  const onKeyDown=e=>{
    if(!spaceOwned(e)) return;
    e.preventDefault(); e.stopPropagation();
    if(!spaceDown) setSpacePan(true);
  };
  const onKeyUp=e=>{
    if(e.code!=="Space") return;
    if(spaceDown) setSpacePan(false);
    /* 버튼은 스페이스를 "뗄 때" 눌리므로 keyup도 막아야 한다 */
    if(spaceOwned(e)){ e.preventDefault(); e.stopPropagation(); }
  };
  const onBlurWin=()=>{ if(spaceDown) setSpacePan(false); };
  window.addEventListener("keydown", onKeyDown, true);
  window.addEventListener("keyup", onKeyUp, true);
  window.addEventListener("blur", onBlurWin);
  const onResize=()=>{ if(!el.isConnected){ cleanup(); return; } drawGuides(); };
  window.addEventListener("resize", onResize);
  function cleanup(){
    window.removeEventListener("keydown", onKeyDown, true);
    window.removeEventListener("keyup", onKeyUp, true);
    window.removeEventListener("blur", onBlurWin);
    window.removeEventListener("resize", onResize);
    if(activeDrawEditor===api) activeDrawEditor=null;
  }

  /* ---- 도구 패널 ---- */
  function section(title){
    const s=document.createElement("div"); s.className="draw-sec";
    if(title){ const h=document.createElement("div"); h.className="draw-sec-title"; h.textContent=title; s.appendChild(h); }
    side.appendChild(s); return s;
  }
  function toolBtn(label, title, on){
    const b=document.createElement("button"); b.type="button"; b.className="draw-tool-btn";
    b.innerHTML=label; if(title) b.title=title; b.onclick=on; return b;
  }

  /* 색 */
  const colSec=section("색");
  const swatchGrid=document.createElement("div"); swatchGrid.className="draw-swatch-grid";
  const swatchEls=[];
  function markActiveColor(){
    swatchEls.forEach(s=>s.classList.toggle("active", s.dataset.c===curColor));
    colorPreview.style.background=curColor;
  }
  function pickColor(c){
    curColor=c;
    drawLsSet("storyhelper_drawColor", c); pushDrawRecentColor(c);
    markActiveColor(); renderRecent();
  }
  DRAW_PALETTE.forEach(c=>{
    const s=document.createElement("button"); s.type="button"; s.className="draw-color-swatch";
    s.style.background=c; s.dataset.c=c; s.title=c; s.onclick=()=>pickColor(c);
    swatchGrid.appendChild(s); swatchEls.push(s);
  });
  colSec.appendChild(swatchGrid);
  const colorRow=document.createElement("div"); colorRow.className="draw-color-row";
  const colorPreview=document.createElement("span"); colorPreview.className="draw-color-preview";
  const customColor=document.createElement("input"); customColor.type="color"; customColor.className="draw-color-custom";
  customColor.value=/^#[0-9a-f]{6}$/i.test(curColor)?curColor:"#2c2a26";
  customColor.title="다른 색 고르기";
  customColor.oninput=()=>pickColor(customColor.value);
  colorRow.append(colorPreview, customColor);
  colSec.appendChild(colorRow);
  const recentWrap=document.createElement("div"); recentWrap.className="draw-recent";
  function renderRecent(){
    recentWrap.innerHTML="";
    const list=loadDrawRecentColors();
    if(!list.length) return;
    const lab=document.createElement("span"); lab.className="draw-mini-label"; lab.textContent="최근";
    recentWrap.appendChild(lab);
    list.forEach(c=>{
      const s=document.createElement("button"); s.type="button"; s.className="draw-color-swatch sm";
      s.style.background=c; s.title=c; s.onclick=()=>pickColor(c);
      recentWrap.appendChild(s);
    });
  }
  colSec.appendChild(recentWrap);

  /* 브러시 · 굵기 */
  const brushSec=section("붓");
  const brushRow=document.createElement("div"); brushRow.className="draw-btn-row";
  const brushEls={};
  DRAW_BRUSHES.forEach(b=>{
    const btn=toolBtn(b.label, b.hint, ()=>{
      brush=b.id; erasing=false; filling=false;
      drawLsSet("storyhelper_drawBrush", b.id); markBrush();
    });
    brushEls[b.id]=btn; brushRow.appendChild(btn);
  });
  function markBrush(){
    Object.keys(brushEls).forEach(k=>brushEls[k].classList.toggle("on", k===brush && !erasing && !filling));
    eraserBtn.classList.toggle("on", erasing);
    fillBtn.classList.toggle("on", filling);
    fillRow.hidden=!filling;
    stage.classList.toggle("filling", filling);
    syncWidthUI();
  }
  brushSec.appendChild(brushRow);

  const toolRow=document.createElement("div"); toolRow.className="draw-btn-row"; toolRow.style.marginTop="7px";
  const eraserBtn=toolBtn(ICONS.eraser+" 지우개", "진짜로 지웁니다(흰색을 덧칠하는 것이 아니라 그 층에서 사라집니다)", ()=>{
    erasing=!erasing; if(erasing) filling=false; markBrush();
  });
  const fillBtn=toolBtn(ICONS.bucket+" 채우기", "선으로 둘러싸인 곳을 한 번에 칠합니다. 경계는 화면에 보이는 모든 층의 선을 함께 보고, 색은 지금 고른 층에만 칠해집니다", ()=>{
    filling=!filling; if(filling) erasing=false; markBrush();
  });
  toolRow.append(eraserBtn, fillBtn);
  brushSec.appendChild(toolRow);

  /* 채우기를 골랐을 때만 보이는 허용 범위 조절 */
  const fillRow=document.createElement("div"); fillRow.className="draw-width-wrap"; fillRow.hidden=true;
  const fillLab=document.createElement("span"); fillLab.className="draw-mini-label"; fillLab.textContent="비슷한 색까지 함께 "+fillTol;
  const fillInput=document.createElement("input"); fillInput.type="range"; fillInput.min="0"; fillInput.max="120"; fillInput.value=String(fillTol);
  fillInput.title="값이 클수록 조금 다른 색까지 같은 칸으로 보고 함께 칠합니다. 선이 흐리거나 끊겨 색이 새어 나가면 값을 줄여 보세요.";
  fillInput.oninput=()=>{ fillTol=Number(fillInput.value); drawLsSet("storyhelper_drawFillTol", fillTol); fillLab.textContent="비슷한 색까지 함께 "+fillTol; };
  fillRow.append(fillLab, fillInput);
  brushSec.appendChild(fillRow);

  const widthWrap=document.createElement("div"); widthWrap.className="draw-width-wrap";
  const widthLab=document.createElement("span"); widthLab.className="draw-mini-label";
  const widthInput=document.createElement("input"); widthInput.type="range"; widthInput.min="1"; widthInput.max="40";
  /* 지우개를 켜면 이 슬라이더가 지우개 굵기를 조절한다. 붓 굵기는 그대로 남아 있고, 둘 다 따로 기억된다. */
  function syncWidthUI(){
    const v = erasing ? curEraserWidth : curWidth;
    widthInput.value=String(v);
    widthLab.textContent=(erasing ? "지우개 굵기 " : "굵기 ")+v;
  }
  widthInput.oninput=()=>{
    const v=Number(widthInput.value);
    if(erasing){ curEraserWidth=v; saveDrawEraserWidth(v); }
    else { curWidth=v; saveDrawWidth(v); }
    widthLab.textContent=(erasing ? "지우개 굵기 " : "굵기 ")+v;
  };
  syncWidthUI();
  widthWrap.append(widthLab, widthInput);
  brushSec.insertBefore(widthWrap, toolRow);   /* 붓 → 굵기 → 지우개/채우기 순으로 보이게 */

  const pressLab=document.createElement("label"); pressLab.className="draw-check";
  const pressBox=document.createElement("input"); pressBox.type="checkbox"; pressBox.checked=usePressure;
  pressBox.onchange=()=>{ usePressure=pressBox.checked; drawLsSet("storyhelper_drawPressure", usePressure?"1":"0"); };
  pressLab.append(pressBox, document.createTextNode(" 필압(누르는 힘) 사용"));
  pressLab.title="태블릿·아이패드 펜에서 세게 누르면 굵게, 살살 그으면 가늘게 그려집니다(마우스는 해당 없음)";
  brushSec.appendChild(pressLab);

  /* 레이어 */
  const laySec=section("층(레이어)");
  const layRows={};
  [...DRAW_LAYERS].reverse().forEach(L=>{   /* 위에 있는 층을 목록에서도 위에 */
    const S=layers[L.id];
    const row=document.createElement("div"); row.className="draw-layer-row";
    const pick=document.createElement("button"); pick.type="button"; pick.className="draw-layer-pick";
    pick.textContent=L.label;
    pick.onclick=()=>{ activeId=L.id; markLayer(); };
    const eye=document.createElement("button"); eye.type="button"; eye.className="draw-layer-eye on";
    eye.textContent="👁"; eye.title="이 층을 숨기거나 다시 보이게 합니다";
    eye.onclick=()=>{
      S.visible=!S.visible;
      S.canvas.style.display=S.visible?"":"none";
      eye.classList.toggle("on", S.visible); eye.textContent=S.visible?"👁":"◦";
    };
    const op=document.createElement("input"); op.type="range"; op.min="10"; op.max="100"; op.value=String(Math.round(S.opacity*100));
    op.className="draw-layer-op"; op.title="이 층의 진하기";
    op.oninput=()=>{ S.opacity=Number(op.value)/100; S.canvas.style.opacity=String(S.opacity); };
    const del=document.createElement("button"); del.type="button"; del.className="draw-layer-del";
    del.innerHTML=ICONS.trash; del.title="이 층만 깨끗이 지웁니다";
    del.onclick=()=>{
      if(!confirm(L.label+" 층을 모두 지울까요? (다른 층은 그대로 남습니다)")) return;
      snapshot(L.id);
      S.ctx.globalCompositeOperation="source-over"; S.ctx.globalAlpha=1; S.ctx.clearRect(0,0,W,H);
    };
    row.append(pick, eye, op, del);
    laySec.appendChild(row);
    layRows[L.id]=pick;
  });
  function markLayer(){ Object.keys(layRows).forEach(k=>layRows[k].classList.toggle("on", k===activeId)); }
  const layHint=document.createElement("p"); layHint.className="hint draw-hint";
  layHint.textContent="아래에서 위로 스케치 → 채색 → 선 순서로 겹쳐집니다. 고른 층에만 그려지니 선을 지워도 채색은 그대로입니다. 채우기는 화면에 보이는 선을 경계로 삼되 색은 고른 층에 칠합니다.";
  laySec.appendChild(layHint);

  /* ---- 캔버스 위쪽 막대(확대/축소·실행취소) ---- */
  const bar=document.createElement("div"); bar.className="draw-bar";
  const undoBtn=toolBtn("↶ 되돌리기", "Ctrl+Z", undo);
  const redoBtn=toolBtn("↷ 다시", "Ctrl+Shift+Z", redo);
  function refreshUndoBtns(){ undoBtn.disabled=!undoStack.length; redoBtn.disabled=!redoStack.length; }
  const outBtn=toolBtn("−","축소", ()=>setScale(scale*0.8));
  const zoomLabel=document.createElement("span"); zoomLabel.className="draw-zoom-label"; zoomLabel.textContent="100%";
  const inBtn=toolBtn("+","확대", ()=>setScale(scale*1.25));
  const fitBtn=toolBtn("맞춤","화면에 맞게", ()=>fitToViewport());
  const oneBtn=toolBtn("100%","원래 크기", ()=>setScale(1));
  const handBtn=toolBtn("✋ 이동","누른 채로 끌면 화면을 밀 수 있습니다(스페이스바를 누른 채로 끌어도 됩니다)", ()=>{
    handTool=!handTool; handBtn.classList.toggle("on", handTool); stage.classList.toggle("panning", handTool||spaceDown);
  });
  /* 가이드선 — 화면에서 구도를 잡을 때만 보이고 저장한 그림에는 들어가지 않는다 */
  const guideWrap=document.createElement("label"); guideWrap.className="draw-guide-wrap";
  guideWrap.title="구도를 잡을 때만 화면에 보이는 선입니다. 저장한 그림에는 들어가지 않습니다.";
  const guideLab=document.createElement("span"); guideLab.className="draw-mini-label"; guideLab.textContent="가이드";
  const guideSel=document.createElement("select"); guideSel.className="draw-select sm";
  DRAW_GUIDES.forEach(g=>{
    const o=document.createElement("option"); o.value=g.id; o.textContent=g.label; guideSel.appendChild(o);
  });
  guideSel.value=guide;
  guideSel.onchange=()=>{ guide=guideSel.value; drawLsSet("storyhelper_drawGuide", guide); drawGuides(); };
  guideWrap.append(guideLab, guideSel);
  const spacer=document.createElement("span"); spacer.className="draw-bar-gap";
  const touchBtn=toolBtn("☝ 손 터치 허용","켜면 손가락으로 그리기·두 손가락 확대가 됩니다. 펜을 쓸 때는 꺼 두면 손바닥이 닿아도 화면이 움직이지 않습니다.", ()=>{
    setPenOnly(!penOnly, true);
  });
  function refreshTouchBtn(){
    touchBtn.classList.toggle("on", !penOnly);
    touchBtn.textContent = penOnly ? "✍ 펜 전용(손 터치 무시)" : "☝ 손 터치 허용";
  }
  setPenOnly(penOnly, false);
  bar.append(undoBtn, redoBtn, guideWrap, spacer, touchBtn, outBtn, zoomLabel, inBtn, fitBtn, oneBtn, handBtn);
  main.append(bar, viewport);
  const loadMsg=document.createElement("div"); loadMsg.className="draw-loading"; loadMsg.textContent="불러오는 중…";
  viewport.appendChild(loadMsg);

  markActiveColor(); renderRecent(); markBrush(); markLayer(); refreshUndoBtns();

  /* ---- 기존 그림 불러오기 ---- */
  let pending=0;
  function done(){
    if(--pending>0) return;
    ready=true; loadMsg.remove();
    requestAnimationFrame(()=>fitToViewport());
    opts.onReady&&opts.onReady(failed);
  }
  function loadInto(drawFn, url){
    pending++;
    const img=new Image();
    img.onload=()=>{ drawFn(img); done(); };
    img.onerror=()=>{ failed=true; done(); };
    img.src=url;
  }
  pending=1;   /* 아무것도 불러올 게 없어도 done()이 한 번은 돌도록 */
  if(opts.baseUrl) loadInto(img=>{
    /* 원본 비율이 캔버스와 다를 수 있으므로 비율을 지켜 가운데 맞춤 */
    const sc=Math.min(W/img.width, H/img.height);
    const w=img.width*sc, h=img.height*sc;
    baseCtx.drawImage(img,(W-w)/2,(H-h)/2,w,h);
  }, opts.baseUrl);
  const pre=opts.preload||{};
  DRAW_LAYERS.forEach(L=>{ if(pre[L.id]) loadInto(img=>layers[L.id].ctx.drawImage(img,0,0,W,H), pre[L.id]); });
  if(pre.flat) loadInto(img=>layers.color.ctx.drawImage(img,0,0,W,H), pre.flat);
  done();

  /* ---- 밖으로 내보내는 기능들 ---- */
  function flatten(){
    const c=document.createElement("canvas"); c.width=W; c.height=H;
    const cx=c.getContext("2d");
    cx.fillStyle="#fff"; cx.fillRect(0,0,W,H);
    cx.drawImage(baseCanvas,0,0);
    DRAW_LAYERS.forEach(L=>{
      const S=layers[L.id];
      if(!S.visible) return;   /* 숨긴 층은 화면에 안 보이므로 합친 그림에도 넣지 않는다 */
      cx.globalAlpha=S.opacity; cx.drawImage(S.canvas,0,0);
    });
    cx.globalAlpha=1;
    return c;
  }
  /* 레이어 세 장을 각각 투명 PNG로 만든다(빈 층은 null). maxBytes를 넘기면 그 층은 보관하지 않는다 */
  function exportLayers(maxBytes, cb){
    const out={}; const ids=DRAW_LAYERS.map(L=>L.id); let i=0;
    (function step(){
      if(i>=ids.length){ cb(out); return; }
      const id=ids[i++];
      if(isCanvasEmpty(layers[id].canvas)){ out[id]=null; step(); return; }
      compressLayerPng(layers[id].canvas, maxBytes, blob=>{ out[id]=blob; step(); });
    })();
  }
  const api={
    el, flatten, exportLayers, undo, redo,
    isReady:()=>ready, loadFailed:()=>failed,
    hasAnything:()=>DRAW_LAYERS.some(L=>!isCanvasEmpty(layers[L.id].canvas)),
    destroy:cleanup
  };
  activeDrawEditor=api;
  return api;
}

/* ===== 캐릭터 시트(캐릭터 이미지) — 2026-09-14 =====
   프로필 사진(ch.image: 300×300 데이터URL)과는 별개로, 전신/설정용 이미지를 한 장 등록한다.
   세로 1000 × 가로 500px 고정, 500KB 이하로 압축해서 콘티와 같은 저장소(R2)에 올리고
   ch.sheet={key} 만 작품 데이터에 남긴다(데이터URL로 넣으면 작품 JSON이 너무 커진다). */
const CHAR_SHEET_W=500, CHAR_SHEET_H=1000, CHAR_SHEET_MAX_BYTES=500*1024;
function charSheetKey(ch){ return (ch && ch.sheet && ch.sheet.key) || ""; }
function charSheetUrl(ch){
  const k=charSheetKey(ch);
  return k ? "/api/storyboard-image?key="+encodeURIComponent(k) : "";
}
/* 캔버스를 500KB 이하로 압축 → 업로드 → ch.sheet에 연결. 성공하면 done(true)
   (이미지 파일을 올려 등록하는 경로. 직접 그리기는 층 3장을 함께 올리는 saveCharSheetDrawing을 쓴다) */
function saveCharSheetFromCanvas(ch, canvas, done){
  compressCanvasToLimit(canvas, CHAR_SHEET_MAX_BYTES, async blob=>{
    if(!blob){ alert("이미지를 저장하지 못했습니다. 다시 시도해 주세요."); done&&done(false); return; }
    const ok=await saveCharSheetDrawing(ch, blob, null);
    done&&done(ok);
  });
}
/* 고른 이미지 파일을 500×1000 캔버스 안에 비율 그대로 넣는다(남는 부분은 흰 여백) */
function handleCharSheetFile(file, ch, onDone){
  if(!file) return;
  if(!file.type||!file.type.startsWith("image/")){ alert("이미지 파일만 올릴 수 있습니다."); return; }
  const reader=new FileReader();
  reader.onload=()=>{
    const img=new Image();
    img.onload=()=>{
      const c=document.createElement("canvas"); c.width=CHAR_SHEET_W; c.height=CHAR_SHEET_H;
      const cx=c.getContext("2d");
      cx.fillStyle="#fff"; cx.fillRect(0,0,c.width,c.height);
      const sc=Math.min(c.width/img.width, c.height/img.height);
      const w=img.width*sc, h=img.height*sc;
      cx.drawImage(img,(c.width-w)/2,(c.height-h)/2,w,h);
      saveCharSheetFromCanvas(ch, c, ok=>{ if(ok) onDone&&onDone(); });
    };
    img.onerror=()=>alert("이미지를 불러오지 못했습니다.");
    img.src=reader.result;
  };
  reader.onerror=()=>alert("파일을 읽지 못했습니다.");
  reader.readAsDataURL(file);
}
function removeCharSheet(ch, onDone){
  const key=charSheetKey(ch);
  if(!key) return;
  if(!confirm("등록된 캐릭터 이미지를 삭제할까요?")) return;
  ch.sheet=null; save();
  if(typeof forceSaveToServer==="function") forceSaveToServer();
  deleteStoryboardImage(key);
  onDone&&onDone();
}
/* 캐릭터 이미지 저장 — 합친 그림 한 장(JPEG)과 층 3장(투명 PNG)을 올려 ch.sheet에 연결한다 */
function charSheetLayerKeys(ch){ return (ch && ch.sheet && ch.sheet.layers) || {}; }
function charSheetAllKeys(ch){
  const out=[]; const k=charSheetKey(ch); if(k) out.push(k);
  const L=charSheetLayerKeys(ch);
  ["sketch","color","line"].forEach(id=>{ if(L[id]) out.push(L[id]); });
  return out;
}
async function saveCharSheetDrawing(ch, flatBlob, layerBlobs){
  const key=await uploadStoryboardBlob(flatBlob);
  if(!key){ alert("이미지를 서버에 올리지 못했습니다.\n\n인터넷 연결을 확인한 뒤 다시 시도해 주세요."); return false; }
  const layerKeys={};
  for(const id of ["sketch","color","line"]){
    const b=layerBlobs && layerBlobs[id]; if(!b) continue;
    const k=await uploadStoryboardBlob(b); if(k) layerKeys[id]=k;
  }
  /* 올리는 동안 서버에서 작품을 다시 불러왔을 수 있으므로 같은 id의 캐릭터를 다시 찾는다 */
  const target=(P.characters||[]).find(c=>c.id===ch.id) || ch;
  const oldKeys=charSheetAllKeys(target);
  target.sheet={key, layers:layerKeys};
  save();
  if(typeof forceSaveToServer==="function") forceSaveToServer();
  const fresh=charSheetAllKeys(target);
  oldKeys.filter(k2=>fresh.indexOf(k2)<0).forEach(deleteStoryboardImage);
  return true;
}


/* ===== 그리기 "페이지" (2026-09-14) =====
   예전에는 그리기가 팝업(모달)이었는데, 도구가 늘어나면서 화면이 좁아 페이지로 옮겼다.
   drawPage에 "이 페이지를 어떻게 그릴지"를 담아 두면 render()가 다른 탭 대신 이 페이지를 그린다.
   (render()는 서버에서 작품을 다시 불러올 때도 불리므로, 이미 그리기 페이지가 떠 있으면
    다시 만들지 않고 그대로 둔다 — 그리던 그림이 지워지면 안 되기 때문) */
let drawPage=null;
function openDrawPageWith(build){ drawPage={build}; render(); window.scrollTo(0,0); }
function closeDrawPage(){ drawPage=null; render(); window.scrollTo(0,0); }
/* 그리는 중에 새로고침·창닫기를 누르면 브라우저가 한 번 더 물어보게 한다 */
window.addEventListener("beforeunload", e=>{
  if(drawPage && activeDrawEditor && activeDrawEditor.hasAnything()){ e.preventDefault(); e.returnValue=""; }
});

/* 그리기 페이지의 공통 껍데기(제목줄 + 편집기). cfg로 저장 버튼이 할 일을 넘겨준다 */
function buildDrawPageShell(host, cfg){
  const page=document.createElement("div"); page.className="card draw-page";
  const top=document.createElement("div"); top.className="draw-page-top";
  const back=document.createElement("button"); back.type="button"; back.className="btn ghost sm";
  back.textContent="← 나가기";
  const ttl=document.createElement("h2"); ttl.className="draw-page-title"; ttl.textContent=cfg.title;
  const spacer=document.createElement("span"); spacer.className="draw-bar-gap";
  const pngBtn=document.createElement("button"); pngBtn.type="button"; pngBtn.className="btn ghost sm icon-btn";
  pngBtn.innerHTML=ICONS.download+" PNG 저장";
  pngBtn.title="지금 화면의 그림을 내 컴퓨터에 PNG 파일로 내려받습니다(서버 저장과는 별개)";
  const saveBtn=document.createElement("button"); saveBtn.type="button"; saveBtn.className="btn";
  saveBtn.textContent="저장하고 나가기";
  top.append(back, ttl, spacer, pngBtn, saveBtn);
  page.appendChild(top);

  if(cfg.hint){
    const h=document.createElement("p"); h.className="hint draw-page-hint"; h.textContent=cfg.hint;
    page.appendChild(h);
  }

  const ed=createDrawEditor(cfg.editorOpts);
  page.appendChild(ed.el);
  host.appendChild(page);

  pngBtn.onclick=()=>downloadCanvasPng(ed.flatten(), cfg.pngName||"그림");
  back.onclick=()=>{
    if(ed.hasAnything() && !confirm("저장하지 않고 나가면 지금 그린 내용이 사라집니다. 나갈까요?")) return;
    ed.destroy(); closeDrawPage();
  };
  saveBtn.onclick=()=>{
    if(!ed.isReady()){ alert("그림을 아직 불러오는 중입니다. 잠시 뒤에 다시 눌러 주세요."); return; }
    if(ed.loadFailed() && !confirm("기존 그림 일부를 불러오지 못한 상태입니다.\n지금 저장하면 그 부분이 사라집니다. 그래도 저장할까요?")) return;
    cfg.onSave(ed, saveBtn);
  };
  return ed;
}

/* 저장된 콘티에서 "다시 열어 편집할 때 쓸 그림 주소"를 뽑는다.
   레이어가 보관돼 있으면 레이어 3장을, 예전에 한 장으로만 저장된 그림이면 그 한 장을
   채색 층에 올려 이어서 고칠 수 있게 한다. */
function sbImgUrl(k){ return "/api/storyboard-image?key="+encodeURIComponent(k); }
function drawPreloadFrom(rec){
  if(!rec) return {};
  const L=rec.layers||{}, o={};
  let any=false;
  ["sketch","color","line"].forEach(id=>{ if(L[id]){ o[id]=sbImgUrl(L[id]); any=true; } });
  if(any) return o;
  return rec.key ? {flat:sbImgUrl(rec.key)} : {};
}
const SB_LAYER_MAX_BYTES=500*1024;   /* 서버 상한 600KB보다 작게 */

/* ---- 콘티 그리기 페이지 ---- */
function openDrawPage(bl, sizeKey){
  const blId=bl && bl.id;
  openDrawPageWith(host=>{
    /* 목록에서 같은 id를 다시 찾되, 못 찾으면 넘겨받은 블록을 그대로 쓴다
       (여기서 되돌려 보내면 버튼이 아무 반응 없는 것처럼 보인다) */
    const cur=allWriteBlocksOrdered().find(x=>x.id===blId) || bl;
    if(!cur){ alert("이 콘티 칸을 찾지 못했습니다. 화면을 새로고침(F5)해 주세요."); closeDrawPage(); return; }
    const sz=sbSizeOf(sizeKey);
    buildDrawPageShell(host, {
      title:"콘티 그리기 — "+sz.label+" ("+sbSizeText(sz)+")",
      hint:"저장하면 지금 화면에 보이는 그대로 한 장으로 합쳐집니다. 숨긴 층은 그림에서 빠지지만 지워지지는 않아서, 다음에 다시 열면 층이 그대로 살아 있습니다.",
      pngName:"콘티",
      editorOpts:{w:sz.w, h:sz.h, preload:drawPreloadFrom(cur.storyboard)},
      onSave:(ed, btn)=>{
        btn.disabled=true; btn.textContent="저장 중…";
        const undoBtn=()=>{ btn.disabled=false; btn.textContent="저장하고 나가기"; };
        compressCanvasToLimit(ed.flatten(), sbMaxBytes(sizeKey), flatBlob=>{
          if(!flatBlob){ alert("저장에 실패했습니다. 다시 시도해 주세요."); undoBtn(); return; }
          ed.exportLayers(SB_LAYER_MAX_BYTES, async layerBlobs=>{
            const live=allWriteBlocksOrdered().find(x=>x.id===blId);
            const ok=await saveStoryboardDrawing(live||cur, flatBlob, layerBlobs, sizeKey);
            if(!ok){ undoBtn(); return; }
            ed.destroy(); closeDrawPage();
          });
        });
      }
    });
  });
}

/* ---- 캐릭터 이미지 그리기 페이지 ---- */
function openCharSheetDrawPage(ch, onSaved){
  const chId=ch && ch.id;
  openDrawPageWith(host=>{
    const cur=(P.characters||[]).find(c=>c.id===chId) || ch;
    buildDrawPageShell(host, {
      title:"캐릭터 이미지 그리기 — "+((cur.name||"새 캐릭터")+" · 세로 "+CHAR_SHEET_H+" × 가로 "+CHAR_SHEET_W+"px"),
      hint:"저장하면 지금 화면에 보이는 그대로 한 장으로 합쳐집니다. 층(스케치·채색·선)은 따로 보관되어 다음에 다시 열면 그대로 이어서 고칠 수 있습니다.",
      pngName:"캐릭터_"+(cur.name||""),
      editorOpts:{w:CHAR_SHEET_W, h:CHAR_SHEET_H, preload:drawPreloadFrom(cur.sheet)},
      onSave:(ed, btn)=>{
        btn.disabled=true; btn.textContent="저장 중…";
        const undoBtn=()=>{ btn.disabled=false; btn.textContent="저장하고 나가기"; };
        compressCanvasToLimit(ed.flatten(), CHAR_SHEET_MAX_BYTES, flatBlob=>{
          if(!flatBlob){ alert("저장에 실패했습니다. 다시 시도해 주세요."); undoBtn(); return; }
          ed.exportLayers(SB_LAYER_MAX_BYTES, async layerBlobs=>{
            const ok=await saveCharSheetDrawing(cur, flatBlob, layerBlobs);
            if(!ok){ undoBtn(); return; }
            ed.destroy(); closeDrawPage(); onSaved&&onSaved();
          });
        });
      }
    });
  });
}

/* ---- 교수 첨삭 그리기 (2026-09-16: 팝업 → 전체 페이지) ----
   학생이 낸 그림은 맨 아래 고정 배경으로 깔고, 교수는 그 위 층에 그린다. 그래서 지우개로
   아무리 지워도 학생 원본은 지워지지 않는다. 저장하면 합친 그림 한 장의 key만 돌려준다
   (첨삭본은 그때그때의 스냅샷이라 층을 따로 보관하지 않는다).
   예전에는 채점 화면(rProfSubmissionReview) 상태를 지키려고 팝업이었지만, 채점 화면은
   profReviewId/profReviewVersion 전역값으로 다시 그려지므로 페이지로 바꿔도 돌아올 수 있다.
   나가기 전 스크롤 위치와 작성 중인 "평가" 글은 profReviewReturn에 담아 두었다가 되살린다.
   그리기 방식 두 가지 — "학생 그림 위에 그리기"(기본) / "빈 캔버스에 그리기"(옵션, 2026-09-16).
   onSave(newKey, {blank}) → 저장 결과 {ok}를 돌려주면, 성공일 때만 페이지를 닫는다
   (실패하면 그림을 잃지 않도록 페이지에 머문다). */
let profReviewReturn=null;
function restoreProfReviewScroll(){
  const y=profReviewReturn && profReviewReturn.scrollY;
  if(!y) return;
  let n=0;
  const t=setInterval(()=>{
    if(document.querySelector("#app .sb-fb-row") || ++n>50){ clearInterval(t); window.scrollTo(0,y); }
  },100);
}
function openStoryboardFeedbackDrawPage(title, sizeKey, refKey, onSave){
  const FB_MAX_DIM=1600;
  const evalEl=document.getElementById("reviewEvalInput");
  profReviewReturn={scrollY:window.scrollY, reviewId:profReviewId, evalText:evalEl?evalEl.value:null};
  let fbEd=null, blank=false;
  const leave=()=>{
    if(fbEd){ fbEd.destroy(); fbEd=null; }
    closeDrawPage();
    restoreProfReviewScroll();
  };
  openDrawPageWith(host=>{
    const page=document.createElement("div"); page.className="card draw-page";
    const top=document.createElement("div"); top.className="draw-page-top";
    const back=document.createElement("button"); back.type="button"; back.className="btn ghost sm";
    back.textContent="← 나가기";
    const ttl=document.createElement("h2"); ttl.className="draw-page-title"; ttl.textContent="콘티 피드백 그리기 — "+(title||"");
    const spacer=document.createElement("span"); spacer.className="draw-bar-gap";
    const pngBtn=document.createElement("button"); pngBtn.type="button"; pngBtn.className="btn ghost sm icon-btn";
    pngBtn.innerHTML=ICONS.download+" PNG 저장";
    const saveBtn=document.createElement("button"); saveBtn.type="button"; saveBtn.className="btn";
    saveBtn.textContent="저장하고 나가기";
    top.append(back, ttl, spacer, pngBtn, saveBtn);
    page.appendChild(top);
    const wait=document.createElement("p"); wait.className="hint draw-page-hint"; wait.textContent="학생이 낸 그림을 불러오는 중…";
    page.appendChild(wait);
    host.appendChild(page);

    back.onclick=()=>{
      if(fbEd && fbEd.hasAnything() && !confirm("저장하지 않고 나가면 지금 그린 내용이 사라집니다. 나갈까요?")) return;
      leave();
    };
    pngBtn.onclick=()=>{ if(fbEd) downloadCanvasPng(fbEd.flatten(), "콘티피드백_"+(title||"")); };
    saveBtn.onclick=()=>{
      if(!fbEd || !fbEd.isReady()){ alert("그림을 아직 불러오는 중입니다. 잠시 뒤에 다시 눌러 주세요."); return; }
      if(blank && !fbEd.hasAnything() && !confirm("빈 캔버스에 아무것도 그리지 않았습니다. 그대로 저장할까요?")) return;
      saveBtn.disabled=true; saveBtn.textContent="저장 중…";
      const undoBtn=()=>{ saveBtn.disabled=false; saveBtn.textContent="저장하고 나가기"; };
      compressCanvasToLimit(fbEd.flatten(), sbMaxBytes(sizeKey), async blob=>{
        if(!blob){ alert("저장에 실패했습니다. 다시 시도해 주세요."); undoBtn(); return; }
        const key=await uploadStoryboardBlob(blob);
        if(!key){ alert("업로드에 실패했습니다. 잠시 후 다시 시도해 주세요."); undoBtn(); return; }
        const r=await onSave(key, {blank});
        if(r && r.ok===false){ undoBtn(); return; }
        leave();
      });
    };

    const sz=sbSizeOf(sizeKey);
    const probe=new Image();
    probe.onload=()=>build(probe.naturalWidth||sz.w, probe.naturalHeight||sz.h);
    probe.onerror=()=>build(sz.w, sz.h);
    probe.src=sbImgUrl(refKey);

    function build(nw, nh){
      if(!page.isConnected) return;
      wait.remove();
      const cap=Math.min(1, FB_MAX_DIM/Math.max(nw,nh,1));
      const W=Math.max(1,Math.round(nw*cap)), H=Math.max(1,Math.round(nh*cap));

      const modeBar=document.createElement("div"); modeBar.className="sb-fb-mode";
      const mkMode=(label, isBlank)=>{
        const b=document.createElement("button"); b.type="button"; b.className="btn sm"; b.textContent=label;
        b.onclick=()=>switchMode(isBlank);
        modeBar.appendChild(b); return b;
      };
      const overBtn=mkMode("학생 그림 위에 그리기", false);
      const blankBtn=mkMode("빈 캔버스에 그리기", true);
      const hint=document.createElement("span"); hint.className="hint";
      modeBar.appendChild(hint);
      const refWrap=document.createElement("div"); refWrap.className="sb-fb-ref";
      const refCap=document.createElement("span"); refCap.className="sb-fb-imglabel"; refCap.textContent="참고: 학생 그림(클릭하면 크게)";
      const refImg=document.createElement("img"); refImg.src=sbImgUrl(refKey); refImg.alt="학생 그림";
      refImg.onclick=()=>openStoryboardImageViewer((title||"콘티")+" — 학생 그림", refKey, null);
      refWrap.append(refCap, refImg);
      const holder=document.createElement("div");
      page.append(modeBar, refWrap, holder);

      function paintMode(){
        overBtn.classList.toggle("ghost", blank);
        blankBtn.classList.toggle("ghost", !blank);
        refWrap.style.display=blank?"":"none";
        hint.textContent=blank
          ? "학생 그림과 같은 크기의 빈 캔버스에 새로 그립니다."
          : "학생 그림은 맨 아래 고정 배경이라 지우개로 지워지지 않습니다.";
      }
      function makeEditor(){
        if(fbEd) fbEd.destroy();
        holder.innerHTML="";
        fbEd=createDrawEditor(blank ? {w:W, h:H} : {w:W, h:H, baseUrl:sbImgUrl(refKey)});
        holder.appendChild(fbEd.el);
      }
      function switchMode(toBlank){
        if(toBlank===blank) return;
        if(fbEd && fbEd.hasAnything() && !confirm("방식을 바꾸면 지금까지 그린 내용이 지워집니다. 바꿀까요?")) return;
        blank=toBlank; paintMode(); makeEditor();
      }
      paintMode(); makeEditor();
    }
  });
}

/* 콘티 이미지 크게 보기 (2026-09-11 추가).
   제출한 콘티(직접 그린 것이든 업로드한 이미지든)를 클릭하면 화면 크기에 맞춰 크게 띄운다.
   교수 화면에서는 이 창에서 바로 [이 그림에 피드백 그리기]로 넘어갈 수 있다. */
function openStoryboardImageViewer(title, key, onDraw){
  /* 2026-11-17: 뷰어 창은 화면 전체를 채운다(sb-view-overlay) */
  const overlay=document.createElement("div"); overlay.className="draw-modal-overlay sb-view-overlay";
  const close=()=>{ if(overlay.isConnected) document.body.removeChild(overlay); };
  overlay.onclick=e=>{ if(e.target===overlay) close(); };
  const box=document.createElement("div"); box.className="draw-modal sb-view-modal";

  const top=document.createElement("div"); top.className="plot-picker-top";
  const ttl=document.createElement("span"); ttl.className="plot-picker-title"; ttl.textContent=title||"콘티 크게 보기";
  top.append(ttl, iconBtn(ICONS.close, "닫기", close));
  box.appendChild(top);

  /* 2026-11-17: 확대·축소 — 휠/핀치/버튼(＋ − 화면 맞춤)으로 배율을 바꾸고, 확대한 뒤에는 끌어서 옮긴다.
     더블클릭(더블탭)은 화면 맞춤 ↔ 2배 전환. 파일 제출 과제의 jpg·png도 이 창을 쓴다. */
  const stage=document.createElement("div"); stage.className="sb-view-stage";
  /* 2026-11-24: "파일 제출 이미지가 잘려서 올라간다" 신고 — 실제 저장된 파일은 원본 그대로였고, 이 창이
     그림을 원본 해상도(예: 2480×3508)로 무대 왼쪽 위에 깔아 둔 채 다 불러온 뒤에야 transform으로 줄였기 때문에
     ① 불러오는 동안(큰 파일·느린 회선) ② 무대 크기를 아직 못 잰 채 load가 끝났을 때 ③ 아주 큰 그림을 transform으로
     줄여 그리다 일부 브라우저(특히 iPad·아이폰 Safari)가 큰 레이어를 끝까지 못 그릴 때, 그림의 왼쪽 위 일부만
     보여 "잘린" 것처럼 보였다. 이제 화면에 맞춘 크기를 계산하기 전에는 그림을 숨기고, 크기는 transform이 아니라
     width/height·left/top으로 직접 지정한다(원본 크기의 거대한 상자를 만들지 않는다). */
  const img=document.createElement("img"); img.className="sb-view-img"; img.draggable=false;
  img.style.visibility="hidden";
  img.alt=title||"콘티"; img.src="/api/storyboard-image?key="+encodeURIComponent(key);
  const loading=document.createElement("div"); loading.className="sb-view-loading"; loading.textContent="이미지를 불러오는 중…";
  stage.append(img, loading);
  box.appendChild(stage);

  const zbar=document.createElement("div"); zbar.className="sb-zoom-bar";
  const mkZ=(label,tip,fn)=>{ const b=document.createElement("button"); b.type="button"; b.className="btn ghost sm"; b.textContent=label; b.title=tip; b.onclick=fn; return b; };
  const pct=document.createElement("span"); pct.className="sb-zoom-pct";
  let fit=1, s=1, tx=0, ty=0, shown=false;
  const MAXS=8;
  const apply=()=>{ if(!shown) return;
    img.style.width=(img.naturalWidth*s)+"px"; img.style.height=(img.naturalHeight*s)+"px";
    img.style.left=tx+"px"; img.style.top=ty+"px";
    pct.textContent=Math.round(s*100)+"%";
    stage.style.cursor = s>fit+1e-6 ? "grab" : "zoom-in"; };
  /* 그림이 화면보다 작으면 가운데, 크면 가장자리가 안쪽으로 들어오지 않게 묶는다 */
  const clamp=()=>{ const W=stage.clientWidth, H=stage.clientHeight, w=img.naturalWidth*s, h=img.naturalHeight*s;
    tx = w<=W ? (W-w)/2 : Math.min(0, Math.max(W-w, tx));
    ty = h<=H ? (H-h)/2 : Math.min(0, Math.max(H-h, ty)); };
  const zoomAt=(ns,cx,cy)=>{ if(!shown) return; ns=Math.max(fit*0.5, Math.min(MAXS, ns));
    if(cx==null){ cx=stage.clientWidth/2; cy=stage.clientHeight/2; }
    tx = cx-(cx-tx)*(ns/s); ty = cy-(cy-ty)*(ns/s); s=ns; clamp(); apply(); };
  /* 무대 크기를 아직 못 쟀으면(창이 막 붙는 중) 다음 프레임에 다시 맞춘다 — 그 전에는 그림을 보여주지 않는다 */
  let fitTries=0;
  const fitNow=()=>{ const W=stage.clientWidth, H=stage.clientHeight;
    if(!img.naturalWidth) return;
    if(!W||!H){ if(overlay.isConnected && ++fitTries<60) requestAnimationFrame(fitNow); return; }
    fit=Math.min(1, W/img.naturalWidth, H/img.naturalHeight); s=fit;
    if(!shown){ shown=true; img.style.visibility=""; loading.remove(); }
    clamp(); apply(); };
  zbar.append(
    mkZ("−","축소",()=>zoomAt(s/1.25)),
    pct,
    mkZ("＋","확대",()=>zoomAt(s*1.25)),
    mkZ("화면 맞춤","그림 전체를 화면에 맞춥니다",fitNow),
    mkZ("원본 크기","실제 해상도(100%)로 봅니다",()=>zoomAt(1))
  );
  /* 2026-11-17: 이미지 내려받기 — 서버에 저장된 원본 그대로(확대 배율과 무관). 파일 이름은 창 제목 + 실제 형식의 확장자 */
  const dlBtn=document.createElement("button"); dlBtn.type="button"; dlBtn.className="btn ghost sm icon-btn";
  dlBtn.innerHTML=ICONS.download+" 다운로드"; dlBtn.title="이 이미지를 파일로 내려받습니다";
  dlBtn.onclick=async ()=>{
    if(dlBtn.disabled) return;
    dlBtn.disabled=true;
    try{
      const r=await fetch(img.src);
      if(!r.ok) throw new Error();
      const blob=await r.blob();
      const base=String(title||"이미지").replace(/[\\/:*?"<>|]+/g,"_").replace(/\s+/g," ").trim().slice(0,80)||"이미지";
      triggerDownload(blob, base+bulkExtOf(blob.type||""));
    }catch(e){ alert("이미지를 내려받지 못했습니다. 잠시 후 다시 시도해 주세요."); }
    dlBtn.disabled=false;
  };
  zbar.appendChild(dlBtn);
  const zhint=document.createElement("span"); zhint.className="sb-zoom-hint";
  zhint.textContent="휠·두 손가락으로 확대/축소, 끌어서 이동, 더블클릭으로 2배";
  zbar.appendChild(zhint);
  box.appendChild(zbar);

  img.onload=fitNow;
  img.onerror=()=>{ loading.textContent="이미지를 불러오지 못했습니다. 잠시 후 다시 열어 주세요."; };
  stage.addEventListener("wheel", e=>{ e.preventDefault();
    const r=stage.getBoundingClientRect();
    zoomAt(s*Math.exp(-e.deltaY*0.0015), e.clientX-r.left, e.clientY-r.top); }, {passive:false});
  stage.addEventListener("dblclick", e=>{ const r=stage.getBoundingClientRect();
    if(s>fit*1.05) fitNow(); else zoomAt(Math.max(fit*2, Math.min(1,MAXS)), e.clientX-r.left, e.clientY-r.top); });
  /* 끌어서 이동 + 두 손가락 핀치 (Pointer Events) */
  const pts=new Map(); let pinch=null;
  stage.addEventListener("pointerdown", e=>{ stage.setPointerCapture(e.pointerId);
    pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pts.size===2){ const [a,b]=[...pts.values()]; pinch={d:Math.hypot(a.x-b.x,a.y-b.y)||1, s}; }
    if(s>fit+1e-6) stage.style.cursor="grabbing"; });
  stage.addEventListener("pointermove", e=>{ const p=pts.get(e.pointerId); if(!p) return;
    const r=stage.getBoundingClientRect();
    if(pts.size>=2 && pinch){ pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
      const [a,b]=[...pts.values()];
      zoomAt(pinch.s*Math.hypot(a.x-b.x,a.y-b.y)/pinch.d, (a.x+b.x)/2-r.left, (a.y+b.y)/2-r.top); return; }
    tx+=e.clientX-p.x; ty+=e.clientY-p.y; p.x=e.clientX; p.y=e.clientY; clamp(); apply(); });
  const up=e=>{ pts.delete(e.pointerId); if(pts.size<2) pinch=null; apply(); };
  stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
  const onKey=e=>{ if(!overlay.isConnected){ document.removeEventListener("keydown", onKey); return; }
    if(e.key==="Escape") close();
    else if(e.key==="+"||e.key==="=") zoomAt(s*1.25);
    else if(e.key==="-") zoomAt(s/1.25);
    else if(e.key==="0") fitNow(); };
  document.addEventListener("keydown", onKey);
  const onResize=()=>{ if(!overlay.isConnected){ window.removeEventListener("resize", onResize); return; }
    const wasFit = Math.abs(s-fit)<1e-6; if(wasFit) fitNow(); else { clamp(); apply(); } };
  window.addEventListener("resize", onResize);

  if(typeof onDraw==="function"){
    const actions=document.createElement("div"); actions.className="dlg-modal-actions";
    const drawBtn=document.createElement("button"); drawBtn.type="button"; drawBtn.className="btn icon-btn";
    drawBtn.innerHTML=ICONS.pencil+" 이 그림에 피드백 그리기";
    drawBtn.onclick=()=>{ close(); onDraw(); };
    actions.appendChild(drawBtn);
    box.appendChild(actions);
  }
  overlay.appendChild(box); document.body.appendChild(overlay);
  if(img.complete && img.naturalWidth) fitNow();   /* 이미 캐시에 있던 그림이면 바로 맞춘다 */
}

/* 콘티 피드백 그리기 (2026-09-11) — 캔버스는 SB_SIZES 고정 크기가 아니라 실제 이미지의 가로세로
   비율과 해상도를 그대로 쓴다(업로드한 세로 스캔본이 찌그러지던 문제). */

/* ===== 🛠 관리자 — 회원 관리 · 서버 초기화 =====
   /api/admin (GET: 회원 명단, POST {mode:"data"|"all"}: 초기화) 를 사용한다.
   접근 자체는 사이드바에서 isAdmin()으로 이미 가려져 있지만, 서버(functions/api/admin.js)도
   ADMIN_USERNAME으로 한 번 더 확인하므로 다른 계정이 URL을 직접 두드려도 안전하다. */
let adminUsersCache=null;
async function loadAdminUsers(force){
  if(!force && adminUsersCache) return adminUsersCache;
  const res=await apiFetch("admin");
  adminUsersCache=(res.ok && res.body && Array.isArray(res.body.users)) ? res.body.users : [];
  return adminUsersCache;
}
function fmtDate(sec){
  if(!sec) return "-";
  const d=new Date(sec*1000);
  return `${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,"0")}.${String(d.getDate()).padStart(2,"0")}`;
}
/* 2026-09-15: 제출 차수 목록용 — 같은 날 여러 번 낸 경우가 많아 날짜만으로는 구분이 안 된다 */
function fmtDateTime(sec){
  if(!sec) return "-";
  const d=new Date(sec*1000);
  return `${fmtDate(sec)} ${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;
}
function rAdmin(){
  const c=document.createElement("div");
  c.innerHTML=`<div class="card"><h2>${ICONS.user} 회원 관리</h2>
    <p class="hint">가입한 회원 명단입니다. 교수 계정에는 학생이 그룹 가입 시 입력할 6자리 코드가 함께 표시됩니다.</p>
    <div id="adminUsersWrap"><p class="hint">불러오는 중…</p></div>
  </div>
  <div class="card"><h2>${ICONS.file} 파일 제출 용량 제한</h2>
    <p class="hint">"파일 제출" 과제에서 학생이 올릴 수 있는 <b>파일 하나당 최대 용량</b>입니다(0.5MB ~ 10MB).
      바꾸면 모든 계정에 바로 적용되며, 서버에서도 같은 값으로 막습니다. 값을 키우면 서버 저장 용량이 더 빨리 찹니다.</p>
    <div class="assign-folder-actions">
      <input type="number" id="adminFileMaxMb" min="0.5" max="10" step="0.5" style="width:110px" value="${FILE_MAX_MB}">
      <span class="hint">MB</span>
      <button class="btn" id="adminFileMaxSaveBtn">저장</button>
      <span class="hint" id="adminFileMaxMsg"></span>
    </div>
  </div>
  <div class="card"><h2>${ICONS.trash} 서버 초기화</h2>
    <p class="hint">아래 버튼은 되돌릴 수 없습니다. 눌러도 바로 실행되지 않고, 두 번의 확인을 거쳐야 실행됩니다.</p>
    <div class="admin-reset-row">
      <div class="admin-reset-box">
        <b>데이터 초기화</b>
        <p class="plan-guide">모든 회원의 작품(아이디어·기획서·플롯·글쓰기 등) 데이터만 삭제합니다. 회원 계정(아이디/비밀번호)은 그대로 유지됩니다.</p>
        <button class="btn danger" id="adminResetDataBtn">데이터 초기화</button>
      </div>
      <div class="admin-reset-box">
        <b>계정 + 데이터 초기화</b>
        <p class="plan-guide">관리자(byeorie) 계정을 제외한 모든 회원 계정과 데이터를 전부 삭제합니다. 새 학기를 시작할 때 사용하세요.</p>
        <button class="btn danger" id="adminResetAllBtn">계정 + 데이터 초기화</button>
      </div>
    </div>
  </div>`;
  app.appendChild(c);
  renderAdminUsers();
  c.querySelector("#adminFileMaxSaveBtn").onclick=()=>doAdminSaveFileMax(c);
  c.querySelector("#adminResetDataBtn").onclick=()=>doAdminReset("data");
  c.querySelector("#adminResetAllBtn").onclick=()=>doAdminReset("all");
}
/* ===== (2026-11-24) 학생 작품 복구 — 회원 명단의 줄마다 [이전 버전] 드롭다운 + [복구] 버튼 =====
   서버가 저장 때마다 보관한 이전 버전(functions/api/admin-data-history.js)을 고르면 그 버전으로 되돌린다.
   목록은 마우스를 드롭다운에 올리거나 포커스할 때 그 회원 것만 불러온다(전체를 한꺼번에 읽으면 서버 부담이 크다).
   되돌리기 직전 상태도 서버가 "복구 직전"으로 따로 보관하므로, 잘못 되돌렸으면 다시 되돌릴 수 있다. */
function fmtKB(n){ return n>=1024*1024 ? (n/1024/1024).toFixed(1)+"MB" : Math.max(1,Math.round(n/1024))+"KB"; }
function adminHistLabel(v){
  const s=v.summary||{};
  if(s.broken) return `${fmtDateTime(v.savedAt)} · 손상된 데이터`;
  return `${fmtDateTime(v.savedAt)}${v.reason==="before-restore"?" (복구 직전)":""} · 작품 ${s.projectCount||0} · 아이디어 ${s.ideaCount||0} · ${Number(s.chars||0).toLocaleString()}자`;
}
async function loadAdminHistOptions(sel, force){
  if(sel.dataset.loaded==="1" && !force) return;
  if(sel.dataset.loading==="1") return;
  sel.dataset.loading="1";
  sel.innerHTML=`<option value="">불러오는 중…</option>`;
  const res=await apiFetch("admin-data-history?username="+encodeURIComponent(sel.dataset.username));
  sel.dataset.loading="";
  if(!res.ok || !res.body){ sel.innerHTML=`<option value="">불러오지 못함</option>`; return; }
  const vs=res.body.versions||[], cur=res.body.current;
  sel.dataset.loaded="1";
  sel.title=cur ? "지금: "+adminHistLabel({savedAt:cur.updatedAt, summary:cur.summary}) : "서버에 저장된 작품 없음";
  sel.innerHTML=(vs.length ? `<option value="">이전 버전 ${vs.length}개 — 고르세요</option>` : `<option value="">보관된 버전 없음</option>`)
    + vs.map(v=>`<option value="${v.id}" data-at="${v.savedAt}" ${v.summary&&v.summary.broken?"disabled":""} title="${esc((v.summary&&v.summary.projects||[]).join(", "))}">${esc(adminHistLabel(v))}</option>`).join("");
}
function wireAdminHistRow(wrap){
  wrap.querySelectorAll(".admin-hist-select").forEach(sel=>{
    const btn=sel.parentElement.querySelector(".admin-hist-btn");
    const load=()=>loadAdminHistOptions(sel);
    sel.addEventListener("pointerenter", load);
    sel.addEventListener("focus", load);
    sel.onchange=()=>{ btn.disabled=!sel.value; };
    btn.onclick=async()=>{
      const opt=sel.options[sel.selectedIndex]; if(!sel.value || !opt) return;
      const when=fmtDateTime(Number(opt.dataset.at));
      if(!confirm(`${sel.dataset.name}(${sel.dataset.username})의 작품 데이터를 ${when} 버전으로 되돌릴까요?\n\n`+
        `· ${opt.textContent}\n`+
        `· 지금 상태도 "복구 직전" 버전으로 남으므로 나중에 다시 되돌릴 수 있습니다.\n`+
        `· 학생에게 사이트 창을 모두 닫았다가 다시 열어 달라고 안내해 주세요.`)) return;
      btn.disabled=true; sel.disabled=true; btn.textContent="복구 중…";
      const r=await apiFetch("admin-data-history", {method:"POST", body:JSON.stringify({userId:Number(sel.dataset.uid), historyId:Number(sel.value)})});
      sel.disabled=false; btn.textContent="복구";
      if(r.ok && r.body && r.body.ok){ alert(`${when} 버전으로 되돌렸습니다.`); await loadAdminHistOptions(sel, true); btn.disabled=true; }
      else{ alert((r.body&&r.body.error)||"되돌리지 못했습니다."); btn.disabled=false; }
    };
  });
}
/* ===== (2026-11-24) 학생: [이전 버전에서 꺼내오기] — 사용자 메뉴 =====
   서버가 저장할 때 1시간에 한 번 보관한 내 이전 버전(functions/api/my-data-history.js)을 골라,
   그 안의 작품을 "새 작품(사본)"으로 꺼내 오고 지금 없는 아이디어만 되살린다.
   지금 데이터는 바꾸지 않으므로 잘못 골라도 꺼낸 사본만 지우면 된다(전체 되돌리기는 관리자 화면에만 있다).
   꺼낸 사본은 원본과 같은 콘티·캐릭터 그림을 함께 쓴다 — deleteStoryboardImage가 아직 쓰이는 그림은 지우지 않는다. */
function myHistStamp(sec){
  const d=new Date(sec*1000), p=n=>String(n).padStart(2,"0");
  return `${p(d.getMonth()+1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
function myHistChars(v){
  let n=0;
  const walk=(x,depth)=>{
    if(depth>40||x==null) return;
    if(typeof x==="string"){ if(!x.startsWith("data:")) n+=x.length; return; }
    if(Array.isArray(x)){ x.forEach(y=>walk(y,depth+1)); return; }
    if(typeof x==="object") Object.keys(x).forEach(k=>{ if(k!=="id" && k!=="key" && !/Ids?$/.test(k)) walk(x[k],depth+1); });
  };
  walk(v,0); return n;
}
function openMyHistory(){
  if(!(typeof serverSaveReady==="function" && serverSaveReady())){
    alert("서버에서 작품을 불러온 뒤에 사용할 수 있습니다. 잠시 후 다시 눌러 주세요.");
    return;
  }
  const {overlay, body}=openAccountModal("이전 버전에서 꺼내오기",
    `<p class="hint">서버는 <b>접속하거나 저장할 때 1시간에 한 번</b> 작품 상태를 보관합니다(최근 6개 + 최근 5일 동안 날짜별 1개).
      버전을 고르면 그 안의 작품을 <b>새 작품(사본)</b>으로 꺼내 옵니다. <b>지금 작품은 바뀌지 않습니다.</b></p>
     <div id="myHistBody"><p class="hint">불러오는 중…</p></div>`);
  const box=body.querySelector("#myHistBody");
  const close=()=>{ if(overlay.parentNode) overlay.parentNode.removeChild(overlay); };

  async function showList(){
    box.innerHTML=`<p class="hint">불러오는 중…</p>`;
    const res=await apiFetch("my-data-history");
    if(!box.isConnected) return;
    if(!res.ok || !res.body){ box.innerHTML=`<p class="hint">${esc((res.body&&res.body.error)||"목록을 불러오지 못했습니다.")}</p>`; return; }
    const vs=(res.body.versions||[]).filter(v=>!(v.summary&&v.summary.broken));
    if(!vs.length){
      box.innerHTML=`<p class="hint">아직 보관된 버전이 없습니다(서버에 저장된 작품이 없습니다). 작품을 저장하면 그때부터 1시간에 한 번씩 보관됩니다.</p>`;
      return;
    }
    box.innerHTML=`<div class="my-hist-list">${vs.map(v=>{
      const s=v.summary||{};
      return `<button type="button" class="my-hist-ver" data-id="${v.id}" data-at="${v.savedAt}">
        <b>${myHistStamp(v.savedAt)}</b>${v.reason==="before-restore"?` <span class="hint">(교수님 복구 직전)</span>`:""}
        <span class="hint">작품 ${s.projectCount||0}개${(s.projects||[]).length?` (${esc(s.projects.join(", "))})`:""} · 아이디어 ${s.ideaCount||0}개 · ${Number(s.chars||0).toLocaleString()}자</span>
      </button>`;}).join("")}</div>`;
    box.querySelectorAll(".my-hist-ver").forEach(b=>{ b.onclick=()=>showVersion(Number(b.dataset.id)); });
  }

  async function showVersion(id){
    box.innerHTML=`<p class="hint">불러오는 중…</p>`;
    const res=await apiFetch("my-data-history?id="+id);
    if(!box.isConnected) return;
    if(!res.ok || !res.body || !res.body.data){ box.innerHTML=`<p class="hint">${esc((res.body&&res.body.error)||"불러오지 못했습니다.")}</p><button type="button" class="btn ghost sm" id="myHistBack">← 다른 버전</button>`;
      box.querySelector("#myHistBack").onclick=showList; return; }
    const {version, data}=res.body;
    const stamp=myHistStamp(version.savedAt);
    const projects=data.projects||[];
    const haveIdea=new Set((DB.ideaBlocks||[]).map(b=>b&&b.id));
    const missingIdeas=(data.ideaBlocks||[]).filter(b=>b && b.id && !haveIdea.has(b.id));
    const curNames=new Set((DB.projects||[]).map(p=>p.name));
    box.innerHTML=`
      <p><b>${stamp}</b> 버전 — 꺼내 올 것을 고르세요.</p>
      ${projects.length?`<div class="my-hist-picks">${projects.map((p,i)=>`
        <label class="my-hist-pick"><input type="checkbox" class="my-hist-proj" data-i="${i}" checked>
          ${esc(p.name||"제목 없음")} <span class="hint">· ${myHistChars(p).toLocaleString()}자${curNames.has(p.name)?" · 지금도 같은 이름의 작품이 있음":""}</span></label>`).join("")}</div>`
        :`<p class="hint">이 버전에는 작품이 없습니다.</p>`}
      ${missingIdeas.length?`<label class="my-hist-pick"><input type="checkbox" id="myHistIdeas" checked> 지금 없는 아이디어 ${missingIdeas.length}개 되살리기</label>`
        :`<p class="hint">아이디어는 지금 모두 그대로 있습니다.</p>`}
      <p class="hint">꺼낸 작품은 "이름 (${stamp} 버전)"으로 새로 추가됩니다. 지금 작품과 비교해 필요한 내용을 옮긴 뒤, 필요 없는 쪽은 지우세요.</p>
      <div class="my-hist-actions">
        <button type="button" class="btn ghost" id="myHistBack">← 다른 버전</button>
        <button type="button" class="btn" id="myHistGo">꺼내오기</button>
      </div>`;
    box.querySelector("#myHistBack").onclick=showList;
    box.querySelector("#myHistGo").onclick=()=>{
      const picked=[...box.querySelectorAll(".my-hist-proj:checked")].map(c=>projects[Number(c.dataset.i)]).filter(Boolean);
      const ideaChk=box.querySelector("#myHistIdeas");
      const ideas=(ideaChk && ideaChk.checked) ? missingIdeas : [];
      if(!picked.length && !ideas.length){ alert("꺼내 올 작품이나 아이디어를 하나 이상 골라 주세요."); return; }
      if(!Array.isArray(DB.ideaBlocks)) DB.ideaBlocks=[];
      if(!Array.isArray(DB.openIds)) DB.openIds=[];
      const newIds=[];
      picked.forEach(p=>{
        const c=fillProject(JSON.parse(JSON.stringify(p)));
        c.id=uid(); c.name=`${p.name||"제목 없음"} (${stamp} 버전)`; c.isSampleProject=false;
        DB.projects.push(c); DB.openIds.push(c.id); newIds.push(c.id);
      });
      ideas.forEach(b=>DB.ideaBlocks.push(JSON.parse(JSON.stringify(b))));
      if(newIds.length){ DB.current=newIds[0]; P=currentProject(); resetUndoHistory(); }
      save();
      if(typeof forceSaveToServer==="function") forceSaveToServer();
      refreshProjSelect(); render();
      close();
      alert(`${stamp} 버전에서 꺼내 왔습니다.\n\n`+
        (picked.length?`· 작품 ${picked.length}개: 상단 탭에 "(${stamp} 버전)"으로 추가했습니다.\n`:"")+
        (ideas.length?`· 아이디어 ${ideas.length}개를 아이디어 수집에 되살렸습니다.\n`:"")+
        `\n지금 작품은 그대로입니다. 비교해 필요한 내용을 옮긴 뒤, 필요 없는 쪽은 지우세요.`);
    };
  }
  showList();
}
/* 파일 제출 용량 제한 저장 — 서버(server_meta)에 넣고, 이 화면의 FILE_MAX_MB도 바로 갱신한다 */
async function doAdminSaveFileMax(c){
  const input=c.querySelector("#adminFileMaxMb"), msg=c.querySelector("#adminFileMaxMsg");
  const mb=Number(input.value);
  if(!(mb>=0.5 && mb<=10)){ msg.textContent="0.5 ~ 10 사이의 숫자를 넣어주세요."; return; }
  msg.textContent="저장 중…";
  const res=await apiFetch("app-settings", { method:"POST", body: JSON.stringify({fileMaxMb:mb}) });
  if(res.ok && res.body && Number(res.body.fileMaxMb)>0){
    FILE_MAX_MB=Number(res.body.fileMaxMb); FILE_MAX_BYTES=Math.round(FILE_MAX_MB*1024*1024);
    input.value=FILE_MAX_MB;
    msg.textContent=`저장되었습니다 (파일 하나당 ${FILE_MAX_MB}MB).`;
  }else msg.textContent=(res.body && res.body.error) || "저장에 실패했습니다.";
}
async function renderAdminUsers(){
  const wrap=document.getElementById("adminUsersWrap"); if(!wrap) return;
  const users=await loadAdminUsers();
  if(!wrap.isConnected) return; /* 렌더링 도중 탭을 벗어난 경우 무시 */
  if(!users.length){ wrap.innerHTML=`<p class="hint">회원 명단을 불러오지 못했습니다.</p>`; return; }
  const profCount=users.filter(u=>u.role==="professor").length;
  /* 2026-11-24: 칸마다 클래스(c-…)와 data-label — 화면이 좁아지면 덜 중요한 칸을 숨기고, 휴대폰 폭에서는 줄 하나를 카드로 쌓는다(style.css) */
  const rows=users.map(u=>`<tr>
    <td class="c-school" data-label="학교">${esc(u.school)}</td><td class="c-name" data-label="이름">${esc(u.name)}</td><td class="c-id" data-label="아이디">${esc(u.username)}</td>
    <td class="c-role" data-label="등급"><select class="admin-role-select" data-uid="${u.id}" ${u.username===ADMIN_USERNAME?"disabled":""}>
      <option value="student" ${u.role==="professor"?"":"selected"}>학생</option>
      <option value="professor" ${u.role==="professor"?"selected":""}>교수</option>
    </select></td>
    <td class="c-gm" data-label="RPG 게임">${u.role==="professor"?`<label class="admin-gm-label"><input type="checkbox" class="admin-gm-chk" data-uid="${u.id}" ${u.game_gm?"checked":""}> GM</label>`:""}</td>
    <td class="c-email" data-label="이메일">${esc(u.email)}</td><td class="c-date" data-label="가입일">${fmtDate(u.created_at)}</td>
    <td class="c-hist" data-label="이전 버전 복구"><div class="admin-hist-cell"><select class="admin-hist-select" data-uid="${u.id}" data-username="${esc(u.username)}" data-name="${esc(u.name)}"><option value="">이전 버전 보기</option></select><button type="button" class="btn ghost sm admin-hist-btn" disabled>복구</button></div></td>
    <td class="c-del">${u.username===ADMIN_USERNAME?"":`<button type="button" class="btn ghost sm admin-user-del" data-uid="${u.id}" data-name="${esc(u.name)}">${ICONS.trash} 삭제</button>`}</td>
  </tr>`).join("");
  wrap.innerHTML=`<div class="admin-table-scroll"><table class="admin-table"><thead><tr>
    <th class="c-school">학교</th><th class="c-name">이름</th><th class="c-id">아이디</th><th class="c-role">등급</th><th class="c-gm" title="체크한 교수는 [수업 관리]에서 RPG 게임을 수업에 켤 수 있습니다">RPG</th><th class="c-email">이메일</th><th class="c-date">가입일</th><th class="c-hist" title="학생이 접속하거나 저장할 때 서버가 자동으로 보관한 작품 데이터(1시간에 한 번, 최근 6개 + 5일간 날짜별 1개)">이전 버전 복구</th><th class="c-del"></th>
  </tr></thead><tbody>${rows}</tbody></table></div>
  <p class="hint">총 ${users.length}명 (교수 ${profCount}명 · 학생 ${users.length-profCount}명) · 등급을 클릭해 바꿀 수 있습니다.
    작품이 사라졌다는 학생은 [이전 버전 복구]에서 버전을 골라 [복구]를 누르세요. <span id="adminHistTotal"></span></p>`;
  wireAdminHistRow(wrap);
  apiFetch("admin-data-history").then(r=>{
    const t=document.getElementById("adminHistTotal");
    if(t && r.ok && r.body && r.body.total) t.textContent=`(서버 보관 이전 버전 ${r.body.total.count}개 · ${fmtKB(r.body.total.bytes)})`;
  });
  wrap.querySelectorAll(".admin-role-select").forEach(sel=>{
    sel.onchange=()=>doAdminSetRole(sel);
  });
  wrap.querySelectorAll(".admin-user-del").forEach(btn=>{
    btn.onclick=()=>doAdminDeleteUser(btn);
  });
  wrap.querySelectorAll(".admin-gm-chk").forEach(chk=>{
    chk.onchange=()=>doAdminSetGameGm(chk);
  });
}
/* 2026-10-15: RPG 게임 GM 지정 — 체크하면 그 교수의 [수업 관리]에 수업별 "RPG 게임" 스위치가 생긴다 */
async function doAdminSetGameGm(chk){
  const on=chk.checked;
  chk.disabled=true;
  const res=await apiFetch("admin", { method:"POST", body: JSON.stringify({mode:"setGameGm", userId:Number(chk.dataset.uid), on}) });
  chk.disabled=false;
  if(res.ok){ adminUsersCache=null; }
  else { alert((res.body && res.body.error) || "변경에 실패했습니다."); chk.checked=!on; }
}
async function doAdminDeleteUser(btn){
  const uid=Number(btn.dataset.uid), name=btn.dataset.name;
  if(!confirm(`'${name}' 회원을 삭제할까요?\n이 회원의 계정과 제출물 등 관련 데이터가 모두 영구적으로 삭제되며 되돌릴 수 없습니다.`)) return;
  btn.disabled=true; btn.textContent="삭제 중…";
  const res=await apiFetch("admin", { method:"POST", body: JSON.stringify({mode:"deleteUser", userId:uid}) });
  if(res.ok){ adminUsersCache=null; renderAdminUsers(); }
  else { alert((res.body && res.body.error) || "삭제에 실패했습니다."); btn.disabled=false; btn.innerHTML=`${ICONS.trash} 삭제`; }
}
async function doAdminSetRole(selectEl){
  const uid=selectEl.dataset.uid, role=selectEl.value, prevRole=role==="professor"?"student":"professor";
  const label=role==="professor"?"교수":"학생";
  if(!confirm(`이 회원의 등급을 '${label}'(으)로 변경할까요?`)){ selectEl.value=prevRole; return; }
  selectEl.disabled=true;
  const res=await apiFetch("admin", { method:"POST", body: JSON.stringify({mode:"setRole", userId:Number(uid), role}) });
  if(res.ok){ adminUsersCache=null; renderAdminUsers(); }
  else { alert((res.body && res.body.error) || "등급 변경에 실패했습니다."); selectEl.value=prevRole; selectEl.disabled=false; }
}
async function doAdminReset(mode){
  const label = mode==="all" ? "계정 + 데이터 초기화" : "데이터 초기화";
  if(!confirm(`정말 '${label}'를 실행할까요?\n이 작업은 되돌릴 수 없습니다.`)) return;
  const warn = mode==="all"
    ? "마지막 확인입니다.\n관리자 계정을 제외한 모든 회원 계정과 데이터가 영구적으로 삭제됩니다.\n정말 진행할까요?"
    : "마지막 확인입니다.\n모든 회원의 작품 데이터가 영구적으로 삭제됩니다.\n정말 진행할까요?";
  if(!confirm(warn)) return;
  const res=await apiFetch("admin", { method:"POST", body: JSON.stringify({mode}) });
  if(res.ok){ alert("초기화가 완료되었습니다."); adminUsersCache=null; renderAdminUsers(); }
  else alert((res.body && res.body.error) || "초기화에 실패했습니다.");
}

/* ===== 🎓 교수 그룹 설정 — 학생-교수 연결 / 수업 관리 / 제출·첨삭 =====
   학생: 설정에서 강의 코드 입력 → 등록 → 기획서/플롯/글쓰기 탭의 "제출" 버튼으로 과제 폴더 선택해 제출
   교수: 수업 관리(전체 학생 명단 · 수업 생성 · 수강 학생 배정 · 과제 등록·마감 스위치·제출함 열람·첨삭)
   제출물은 교수 계정 자신의 작품(P/DB)에 절대 합쳐지지 않는다 — 항상 /api/professor-* 로 별도 조회해서
   "과제 관리" 탭 안에서 페이지 전환으로 보여주고(과제 폴더 → 제출함 → 첨삭, 팝업 아님) 저장도
   professor-submission API로만 하므로, 교수 자신의 프로젝트 데이터와 완전히 분리되어 있다. */
const TYPE_LABEL={plan:"기획서", plot:"플롯", write:"글쓰기", character:"캐릭터 설정", background:"배경 설정", event:"사건 설정", storyboard:"콘티", file:"파일 제출", practice:"스토리텔링 실습"};

/* ===== 2026-09-22: 과제 점수 =====
   교수가 제출물에 매기는 점수. 제출함 목록(loadProfAssignmentFolder)과 첨삭 화면(rProfSubmissionReview)
   두 곳에서 입력할 수 있지만, 둘 다 같은 값(submissions.score)을 고치므로 서로 연동된다.
   (과제 폴더의 "배점"(assignments.max_score)은 이 과제가 몇 점짜리인지 적어두는 값으로 점수와 별개다) */
function scoreInputHtml(id, score, maxScore){
  const v=(score==null||score==="")?"":score;
  return `<span class="score-box">점수
    <input type="number" class="submit-score-input" data-id="${id}" value="${v}" min="0" step="0.5" placeholder="-"
      title="이 제출물의 점수입니다. 제출함과 첨삭 화면 어느 쪽에서 고쳐도 같은 점수가 저장됩니다.">
    <span class="hint">${maxScore!=null?`/ ${maxScore}점`:"점"}</span></span>`;
}
/* 점수 입력칸 공통 동작 — 칸을 벗어나면(값이 바뀌었을 때) 바로 서버에 저장한다 */
function bindScoreInputs(root){
  if(!root) return;
  root.querySelectorAll(".submit-score-input").forEach(inp=>{
    inp.onclick=e=>e.stopPropagation();   /* 목록 줄 전체가 "열기" 버튼이므로 클릭이 새어나가지 않게 */
    inp.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); inp.blur(); } };
    inp.onchange=async ()=>{
      const id=Number(inp.dataset.id);
      const raw=String(inp.value).trim();
      const score = raw==="" ? null : Number(raw);
      if(score!==null && !(Number.isFinite(score) && score>=0)){ alert("점수는 0 이상의 숫자로 입력해주세요."); inp.focus(); return; }
      inp.disabled=true;
      const r=await apiFetch("professor-submission", {method:"POST", body:JSON.stringify({id, score})});
      inp.disabled=false;
      if(!r.ok){ alert((r.body&&r.body.error)||"점수를 저장하지 못했습니다."); return; }
      inp.classList.add("saved"); setTimeout(()=>inp.classList.remove("saved"), 1200);
      /* 제출함 목록이 다음 새로고침 때 새 점수로 다시 그려지도록 서명을 비운다 */
      assignFolderSig="";
    };
  });
}
/* "과제 관리" 탭 안의 현재 화면 상태(팝업 대신 같은 탭 안에서 페이지처럼 전환) */
/* ===== 제출 / 첨삭 알림 토스트 (2026-09-11 추가) =====
   상단바 아래 오른쪽 구석에 [과목명-과제명 제출 n개] 형태의 팝업을 띄운다.
   - 20초마다 /api/notifications를 불러 "가능한 실시간"으로 갱신한다(브라우저 탭이 숨겨져 있으면 쉰다).
   - 교수: 아직 "과제 확인"도 첨삭도 하지 않은 제출물이 과제 단위로 묶여서 뜬다.
           전부 확인하면 자동으로 사라지고, [x]를 누르면 그 과제에 새 제출이 들어올 때까지만 숨긴다.
   - 학생: 교수님이 첨삭을 보냈거나 과제 확인을 한 제출물이 뜬다. 첨삭을 열어보거나 [x]를 누르면 사라진다
           (이쪽은 서버에 기록되므로 다른 컴퓨터에서도 다시 뜨지 않는다).
   - 팝업 바깥은 클릭이 그대로 통과해서(style.css .notify-stack) 알림이 떠 있어도 작업을 계속할 수 있다. */
const NOTIFY_POLL_MS = 20000;
const NOTIFY_MAX_TOASTS = 6;          // 한 번에 보여줄 최대 개수(나머지는 "외 N개"로 묶음)
const NOTIFY_DISMISS_KEY = "storyhelper_notify_dismissed";
let notifyTimer = null;
let notifySignature = "";             // 같은 내용이면 다시 그리지 않아 깜빡임을 막는다
let notifyDismissed = null;           // 교수용 [x] 기억 { "a12": 마지막제출물id }
/* 2026-09-14: 알림 목록 접기 — 접으면 붉은 원 안에 알림 개수만 남는다(상단바 아래 오른쪽) */
const NOTIFY_COLLAPSE_KEY = "storyhelper_notify_collapsed";
let notifyCollapsed = null;           // null이면 아직 localStorage에서 안 읽음
let notifyLastRender = null;          // 접기/펼치기 때 서버를 다시 부르지 않고 바로 다시 그리기 위한 직전 자료

function notifyIsCollapsed(){
  if(notifyCollapsed===null){
    try{ notifyCollapsed = localStorage.getItem(NOTIFY_COLLAPSE_KEY)==="1"; }catch(e){ notifyCollapsed=false; }
  }
  return notifyCollapsed;
}
function notifySetCollapsed(v){
  notifyCollapsed=!!v;
  try{ localStorage.setItem(NOTIFY_COLLAPSE_KEY, notifyCollapsed?"1":"0"); }catch(e){}
  notifySignature="";                 // 모양이 바뀌므로 다시 그리게 한다
  if(notifyLastRender) renderNotifyToasts(notifyLastRender.role, notifyLastRender.items);
}

function notifyLoadDismissed(){
  if(notifyDismissed) return notifyDismissed;
  try{ notifyDismissed = JSON.parse(localStorage.getItem(NOTIFY_DISMISS_KEY) || "{}") || {}; }
  catch(e){ notifyDismissed = {}; }
  return notifyDismissed;
}
function notifySaveDismissed(){
  try{ localStorage.setItem(NOTIFY_DISMISS_KEY, JSON.stringify(notifyDismissed || {})); }catch(e){}
}
function notifyStackEl(){ return document.getElementById("notifyStack"); }

/* 로그인/로그아웃 때마다 폴링을 켜고 끈다 */
function refreshNotifyPolling(){
  if(notifyTimer){ clearInterval(notifyTimer); notifyTimer=null; }
  if(typeof currentUser==="undefined" || !currentUser){ notifyClearToasts(); return; }
  fetchNotifications(true);
  /* 2026-12-14: 교수 알림은 주기 호출을 막았다 — 교수 알림 쿼리가 부를 때마다 그 교수의 제출물 전체를 훑어
     D1 하루 읽기 한도(5M)의 90%를 썼다. 교수는 접속(로그인·새로고침)할 때 한 번만 불러온다. */
  if(isProfessor()) return;
  notifyTimer = setInterval(fetchNotifications, NOTIFY_POLL_MS);
}
function notifyClearToasts(){
  const st=notifyStackEl(); if(st) st.innerHTML="";
  notifySignature=""; notifyLastRender=null;
}
/* 다른 탭을 보다가 돌아오면 기다리지 않고 바로 한 번 갱신한다 */
document.addEventListener("visibilitychange", ()=>{ if(!document.hidden) fetchNotifications(); });

async function fetchNotifications(onLogin){
  if(typeof currentUser==="undefined" || !currentUser) return;
  /* 교수: 접속할 때 한 번만(refreshNotifyPolling) — 탭 복귀·과제 확인 후 다시 부르기도 막는다 */
  if(isProfessor() && onLogin!==true) return;
  if(document.hidden) return;  // 숨겨진 탭에서는 서버를 부르지 않는다
  const res=await apiFetch("notifications");
  if(!res.ok || !res.body) return;   // 서버가 잠시 안 될 때는 조용히 넘어간다(직전 알림 유지)
  renderNotifyToasts(res.body.role, res.body.items||[]);
}

function renderNotifyToasts(role, itemsRaw){
  const stack=notifyStackEl(); if(!stack) return;
  const isProf = role==="professor";
  const dismissed = notifyLoadDismissed();
  notifyLastRender={role, items:(itemsRaw||[]).slice()};

  /* 교수 쪽 [x]는 "그 과제에 새 제출이 들어오기 전까지" 숨기는 의미 — 마지막 제출물 id로 판단한다 */
  const items=(itemsRaw||[]).filter(it=> isProf ? !(Number(dismissed[it.key])>=Number(it.lastId)) : true);

  /* 상단바 높이에 맞춰 "상단탭 바로 아래"에 붙인다(화면 폭에 따라 상단바 높이가 달라지므로 매번 계산) */
  const bar=document.querySelector(".topbar");
  if(bar) stack.style.top=(bar.getBoundingClientRect().height+8)+"px";

  const collapsed=notifyIsCollapsed();
  /* 접었을 때 붉은 원에 넣을 숫자 — 교수는 제출 건수 합, 학생은 알림 개수 */
  const total=items.reduce((n,it)=>n+(Number(it.count)||1),0);
  const shown=items.slice(0, NOTIFY_MAX_TOASTS);
  const rest=items.length-shown.length;
  const sig=(collapsed?"C":"E")+"|"+role+"|"+shown.map(it=>it.key+":"+it.count+":"+(it.lastId||it.lastAt||0)).join(",")+"|"+rest;
  if(sig===notifySignature) return;
  notifySignature=sig;

  stack.innerHTML="";
  stack.classList.toggle("notify-collapsed", collapsed);
  if(!items.length) return;

  /* 접힌 상태 — 붉은 원 안에 개수만. 누르면 다시 펼쳐진다 */
  if(collapsed){
    const badge=document.createElement("button");
    badge.type="button"; badge.className="notify-badge";
    badge.title="읽지 않은 알림 "+total+"개 — 누르면 펼쳐집니다";
    badge.textContent = total>99 ? "99+" : String(total);
    badge.onclick=()=>notifySetCollapsed(false);   // 펼치기
    stack.appendChild(badge);
    return;
  }

  /* 펼친 상태 — 맨 위에 [알림 n] 과 접기 버튼 */
  const head=document.createElement("div");
  head.className="notify-head";
  const headTitle=document.createElement("span");
  headTitle.className="notify-head-title"; headTitle.textContent="알림 "+total;
  const fold=document.createElement("button");
  fold.type="button"; fold.className="notify-fold"; fold.title="접기"; fold.textContent="─";
  fold.onclick=()=>notifySetCollapsed(true);
  head.append(headTitle, fold);
  stack.appendChild(head);

  shown.forEach(it=>{
    const el=document.createElement("div");
    el.className="notify-toast";
    el.dataset.notifyKey=it.key;
    const main=document.createElement("button");
    main.type="button"; main.className="notify-toast-main";
    if(isProf){
      main.innerHTML=`<span class="notify-title">${esc(it.className)}-${esc(it.assignmentTitle)} 제출 ${it.count}개</span>
        <span class="notify-sub">클릭하면 제출함이 열립니다</span>`;
      main.onclick=()=>notifyOpenProfessor(it);
    }else{
      if(it.noticeId){
        const kindLabel = it.kind==="assignmentNotice" ? "새 과제 공지" : "새 공지";
        main.innerHTML=`<span class="notify-title">${esc(it.className)} ${kindLabel}: ${esc(it.noticeTitle)}</span>
          <span class="notify-sub">클릭하면 수업 공지가 열립니다</span>`;
        main.onclick=()=>notifyOpenNotice(it);
      }else{
      const what = it.kind==="feedback" ? "피드백이 도착했습니다" : "교수님이 확인했습니다";
      main.innerHTML=`<span class="notify-title">${esc(it.className)}-${esc(it.assignmentTitle)} ${esc(what)}</span>
        <span class="notify-sub">${esc(TYPE_LABEL[it.type]||it.type)} · 클릭하면 바로 볼 수 있습니다</span>`;
      main.onclick=()=>notifyOpenStudent(it);
      }
    }
    const close=document.createElement("button");
    close.type="button"; close.className="notify-toast-close"; close.title="닫기";
    close.textContent="×";
    close.onclick=(e)=>{ e.stopPropagation(); notifyDismiss(isProf, it); };
    el.append(main, close);
    stack.appendChild(el);
  });

  if(rest>0){
    const more=document.createElement("div");
    more.className="notify-toast notify-more";
    more.innerHTML=`<span class="notify-toast-main">외 ${rest}개 과제에도 알림이 있습니다</span>`;
    stack.appendChild(more);
  }
}

function notifyDismiss(isProf, it){
  if(isProf){
    /* 교수: 브라우저에만 기억 — 이 과제에 새 제출(id가 더 큰 것)이 들어오면 다시 뜬다 */
    notifyLoadDismissed()[it.key]=Number(it.lastId)||0;
    notifySaveDismissed();
  }else{
    /* 학생: 서버에 "확인함"으로 기록해서 다른 컴퓨터에서도 다시 뜨지 않게 한다 */
    if(it.noticeId) apiFetch("class-notices", {method:"POST", body:JSON.stringify({action:"read", ids:[it.noticeId]})});
    else apiFetch("notifications", {method:"POST", body:JSON.stringify({ids:[it.submissionId]})});
  }
  notifyRemoveByKey(it.key);       // 서버 응답을 기다리지 않고 화면에서 바로 없앤다
  notifySignature="";              // 다음 폴링 때 다시 그리도록 서명 초기화
  /* 2026-09-14: 머리말의 개수(와 접었을 때의 붉은 원 숫자)도 바로 줄어들게 다시 그린다 */
  if(notifyLastRender){
    notifyLastRender.items=(notifyLastRender.items||[]).filter(x=>x.key!==it.key);
    renderNotifyToasts(notifyLastRender.role, notifyLastRender.items);
  }
}
function notifyRemoveByKey(key){
  const stack=notifyStackEl(); if(!stack) return;
  const el=stack.querySelector('.notify-toast[data-notify-key="'+key+'"]');
  if(el) el.remove();
}

/* 교수 — 알림을 누르면 그 과제의 제출함 화면으로 이동 */
function notifyOpenProfessor(it){
  forceTab("profClasses");
  profClassId = it.classId!=null ? it.classId : "none";
  profClassTab = "assignments";
  profAssignFolderId = it.assignmentId;
  profReviewId = null; profReviewVersion = null;
  render();
}
/* 학생 — 수업 공지 알림을 누르면 [수업 공지]에서 그 수업을 연다(열면 읽음 처리되어 알림이 사라진다) */
function notifyOpenNotice(it){
  forceTab("classBoard");
  boardClassId=it.classId;
  try{ localStorage.setItem(BOARD_CLASS_KEY, String(boardClassId)); }catch(e){}
  feedbackPage=null;
  render();
}
/* 학생 — 알림을 누르면 해당 과제의 첨삭 보기 화면으로 이동 (열면 서버가 "확인함"으로 기록한다) */
function notifyOpenStudent(it){
  const type=it.type;
  forceTab(type==="file"?"fileAssign":type);  // 파일 과제는 탭 이름(fileAssign)이 종류 이름과 다르다
  feedbackPage={type, mode:"detail", id:it.submissionId};
  render();
  notifySignature="";
  setTimeout(fetchNotifications, 800);
}

let profAssignFolderId=null; // 열려있는 과제 폴더(제출함) id — null이면 과제 목록 화면
let profReviewId=null;       // 열려있는 첨삭 화면의 제출물 id — null이면 제출함/목록 화면
/* 2026-11-24 (과제 관리 허브): [과제별] | [학생별] 보기 — 학생별은 학생 한 명이 낸 제출물을 과제 폴더·차수별로 모아 본다 */
let profHubView=(()=>{ try{ return sessionStorage.getItem("sh_hubView")==="students"?"students":"folders"; }catch(e){ return "folders"; } })();
let profReviewVersion=null;  // 과제 관리 목록의 버전 드롭다운으로 옛 버전을 골랐을 때 그 버전 번호 — null이면 최신(=이어서 편집 가능)
let profClassId=null;        // 2026-08-24: 열려있는 수업 id — null이면 수업 목록 화면, "none"이면 수업 미지정(전체 공개) 과제함
let profClassTab="assignments"; // 수업 상세 화면에서 활성 탭: "notices"(공지) | "assignments"(과제 관리) | "students"(수강 학생)
/* 학생 계정의 [첨삭 보기] — 팝업 대신 그 탭(기획서/플롯/글쓰기) 안에서 페이지로 전환.
   null이면 평소 탭 화면, {type, mode:'list'}면 그 타입의 제출 목록, {type, mode:'detail', id}면 상세 */
let feedbackPage=null;

/* ===== 브라우저 뒤로/앞으로 가기 (2026-10-05) =====
   예전에는 앱 안에서 화면을 바꿔도 브라우저 기록이 쌓이지 않아, 뒤로가기를 누르면 스토리 가이드를
   통째로 떠나 이전 사이트로 가 버렸다. 이제 render()가 끝날 때마다 "지금 어떤 화면인지"(탭·열린 상세
   페이지 등)를 기록과 비교해 달라졌으면 pushState로 한 칸 쌓고, popstate(뒤로/앞으로)에서 그 값을
   되돌려 다시 그린다. 같은 화면을 다시 그리는 경우(자동 새로고침 등)는 기록이 늘지 않는다.
   그리기 페이지가 열려 있을 때는 그림을 잃지 않도록 뒤로가기를 막고 제자리에 둔다. */
let navRestoring=false;
function navSnapshot(){
  try{
    return {activeTab, plotEditOpen, writeEditOpen, learnDetailFor, practiceFor, practiceStep, clicheStep, romanceStep, twistStep, charDetailFor, charViewMode, sideViewMode,
      profClassId, profClassTab, profAssignFolderId, profReviewId, profReviewVersion, profHubView,
      feedbackPage: feedbackPage ? {type:feedbackPage.type, mode:feedbackPage.mode, id:feedbackPage.id||null} : null};
  }catch(e){ return null; }
}
function navSync(){
  if(navRestoring) return;
  const snap=navSnapshot(); if(!snap) return;
  const cur=history.state && history.state.shNav;
  const json=JSON.stringify(snap);
  try{
    if(!cur) history.replaceState({shNav:snap}, "");
    else if(JSON.stringify(cur)!==json) history.pushState({shNav:snap}, "");
  }catch(e){}
}
window.addEventListener("popstate", e=>{
  const st=e.state && e.state.shNav;
  if(!st) return;
  if(drawPage){
    /* 그리는 중에는 화면을 바꾸지 않는다 — 방금 빠져나온 기록을 다시 쌓아 제자리 유지 */
    try{ history.pushState({shNav:navSnapshot()}, ""); }catch(err){}
    alert("그리기 화면에서는 뒤로가기 대신 위쪽의 [저장하고 나가기] 또는 [← 나가기] 버튼을 눌러 주세요.");
    return;
  }
  activeTab=st.activeTab; plotEditOpen=!!st.plotEditOpen; writeEditOpen=!!st.writeEditOpen; learnDetailFor=st.learnDetailFor; charDetailFor=st.charDetailFor;
  practiceFor=st.practiceFor||null; practiceStep=st.practiceStep||"reverse"; clicheStep=st.clicheStep||"map"; romanceStep=st.romanceStep||"scene"; twistStep=st.twistStep||"devices";
  charViewMode=st.charViewMode; sideViewMode=st.sideViewMode;
  profClassId=st.profClassId; profClassTab=st.profClassTab; profAssignFolderId=st.profAssignFolderId;
  profReviewId=st.profReviewId; profReviewVersion=st.profReviewVersion; feedbackPage=st.feedbackPage;
  if(st.profHubView==="folders"||st.profHubView==="students"){ profHubView=st.profHubView; try{ sessionStorage.setItem("sh_hubView", profHubView); }catch(err){} }
  try{ localStorage.setItem(TAB_KEY, activeTab); }catch(err){}
  document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("active", t.dataset.tab===activeTab));
  navRestoring=true;
  try{ render(); } finally { navRestoring=false; }
  window.scrollTo(0,0);
});

/* 두 텍스트를 단어 단위로 비교해, 이전 텍스트(before)에서 지금(after)과 달라진 부분만
   <span class="diff-bg">로 감싼 HTML을 만든다 (LCS 기반의 간단한 단어 단위 diff) */
/* diffPrevHtml과 같은 단어 비교로, 첨삭에서 빠진(바뀐) 단어의 원문 위치 [{start,end,diff:true}]를 돌려준다.
   글쓰기 "이전 버전"을 지문/대사 칸 모양으로 그리면서 그 위에 붉은 표시를 얹을 때 쓴다(2026-11-12). */
function diffRemovedRanges(beforeText, afterText){
  const a=(beforeText||"").split(/(\s+)/), b=(afterText||"").split(/(\s+)/);
  const n=a.length, m=b.length, out=[];
  if(!n || beforeText===afterText) return out;
  const dp=Array.from({length:n+1},()=>new Array(m+1).fill(0));
  for(let i=n-1;i>=0;i--) for(let j=m-1;j>=0;j--) dp[i][j]= a[i]===b[j] ? dp[i+1][j+1]+1 : Math.max(dp[i+1][j], dp[i][j+1]);
  let i=0, j=0, pos=0;
  const mark=(tok)=>{ if(tok.trim()){ const last=out[out.length-1]; if(last && last.end===pos) last.end=pos+tok.length; else out.push({start:pos, end:pos+tok.length, diff:true}); } };
  while(i<n && j<m){
    if(a[i]===b[j]){ pos+=a[i].length; i++; j++; }
    else if(dp[i+1][j]>=dp[i][j+1]){ mark(a[i]); pos+=a[i].length; i++; }
    else j++;
  }
  while(i<n){ mark(a[i]); pos+=a[i].length; i++; }
  return out;
}
function diffPrevHtml(beforeText, afterText){
  const a=(beforeText||"").split(/(\s+)/);
  const b=(afterText||"").split(/(\s+)/);
  const n=a.length, m=b.length;
  if(!n) return '<span class="muted">(내용 없음)</span>';
  const dp=Array.from({length:n+1},()=>new Array(m+1).fill(0));
  for(let i=n-1;i>=0;i--){
    for(let j=m-1;j>=0;j--){
      dp[i][j]= a[i]===b[j] ? dp[i+1][j+1]+1 : Math.max(dp[i+1][j], dp[i][j+1]);
    }
  }
  let i=0,j=0, out="";
  while(i<n && j<m){
    if(a[i]===b[j]){ out+=esc(a[i]); i++; j++; }
    else if(dp[i+1][j]>=dp[i][j+1]){ out+= a[i].trim() ? `<span class="diff-bg">${esc(a[i])}</span>` : esc(a[i]); i++; }
    else { j++; }
  }
  while(i<n){ out+= a[i].trim() ? `<span class="diff-bg">${esc(a[i])}</span>` : esc(a[i]); i++; }
  return out;
}

/* 배경 설정 제출용 항목 — P.world/P.background 두 객체에 나뉘어 있는 필드를 하나의 평평한
   목록으로 다룬다(키가 서로 겹치지 않으므로 안전). src로 원래 어느 객체 소속인지 기억해둔다. */
const BG_FIELDS=[
  {k:"summary", label:"한 줄 요약", src:"world"},
  {k:"type", label:"세계관 유형", src:"world"},
  {k:"era", label:"시대", src:"world"},
  {k:"place", label:"장소", src:"world"},
  {k:"mood", label:"전체 분위기/톤", src:"background"},
  {k:"regions", label:"주요 지역/장소", src:"world"},
  {k:"timeline", label:"연표 · 주요 사건", src:"world"},
  {k:"politics", label:"정치체제", src:"world"},
  {k:"factions", label:"계급 · 종족 · 세력 구도", src:"world"},
  {k:"economy", label:"경제", src:"world"},
  {k:"social", label:"사회 전반 설명", src:"background"},
  {k:"rules", label:"마법 · 기술 · 초자연 규칙", src:"world"},
  {k:"taboo", label:"절대 금기", src:"world"},
  {k:"culture", label:"풍습 · 종교", src:"world"},
  {k:"language", label:"언어 · 호칭 특징", src:"world"},
  {k:"conflict", label:"대립 세력 / 전쟁·분쟁 요소", src:"world"},
  {k:"detail", label:"기타 세부 묘사", src:"background"},
];
/* 사건 설정 제출용 항목 — 모두 P.event 하나의 객체에 있다 */
const EVENT_FIELDS=EVENT_SECTIONS.flatMap(sec=>sec.fields.map(f=>({k:f.k, label:f.label})));
/* 캐릭터 설정 제출용 항목 — 캐릭터 한 명당 하나의 텍스트 블록("라벨: 값" 줄들)으로 합쳐서 제출한다
   (여러 캐릭터 × 여러 항목을 전부 개별 칸으로 나누면 목록이 지나치게 길어지므로, 플롯/글쓰기 탭과
   같은 방식을 따름). 값에 줄바꿈이 있어도 다음 "라벨:"이 나오기 전까지는 같은 항목으로 이어붙인다. */
const CHAR_FIELDS=[
  {k:"name", label:"이름"}, {k:"role", label:"역할"}, {k:"roleArcs", label:"역할의 변화"},
  {k:"age", label:"나이"}, {k:"gender", label:"성별"},
  {k:"job", label:"직업/신분"}, {k:"affiliation", label:"소속/세력"},
  {k:"mbti", label:"MBTI"}, {k:"enneagram", label:"에니어그램"},
  {k:"goal", label:"목표"}, {k:"flaw", label:"결함"}, {k:"strength", label:"강점"}, {k:"secret", label:"비밀"},
  {k:"parentsInfo", label:"부모의 정보 및 관계"}, {k:"familyRelations", label:"가족 관계"}, {k:"backstory", label:"성장배경 / 과거사"},
  {k:"arcType", label:"인물호 유형"},
  {k:"arcBefore", label:"사건 발생 전"}, {k:"arcDuring", label:"사건 중"}, {k:"arcAfter", label:"사건 이후"},
  {k:"apHeight", label:"키 / 체형"}, {k:"apFace", label:"얼굴형 / 인상"}, {k:"apEyes", label:"눈"},
  {k:"apHair", label:"머리"}, {k:"apSkin", label:"피부톤"}, {k:"apOutfit", label:"평소 복장 / 스타일"},
  {k:"apMark", label:"신체 특징"}, {k:"appearance", label:"전체 인상 / 기타"},
  {k:"speechHabit", label:"말투 / 버릇"}, {k:"charmPoint", label:"매력 포인트"},
  {k:"likes", label:"좋아하는 것"}, {k:"dislikes", label:"싫어하는 것"}, {k:"dialogueSample", label:"대사 샘플"},
  {k:"desc", label:"기타 메모"},
];
/* 항목 값을 제출용 한 줄 텍스트로 — roleArcs처럼 배열인 항목은 "A → B (계기)" 형태로 합친다 */
function charFieldValue(ch, k){
  if(k==="roleArcs"){
    const list=Array.isArray(ch.roleArcs)?ch.roleArcs:[];
    if(!list.length) return "";
    return [ch.role||"(역할 없음)"].concat(list.map(r=>(r.role||"(역할 없음)")+(r.note?` (${r.note})`:""))).join(" → ");
  }
  return (ch[k]||"").toString();
}
function charFieldsToText(ch){
  return CHAR_FIELDS.map(f=>({label:f.label, v:charFieldValue(ch,f.k).trim()}))
    .filter(x=>x.v).map(x=>`${x.label}: ${x.v}`).join("\n");
}
/* charFieldsToText의 역변환 — "라벨: 값" 줄로 시작하는 지점마다 새 항목을 열고, 그다음 줄부터
   다음 라벨이 나오기 전까지는 같은 항목에 줄바꿈으로 이어붙인다(여러 줄 항목도 손실 없이 복원). */
function parseCharFeedbackText(text){
  const labelToKey={}; CHAR_FIELDS.forEach(f=>{ labelToKey[f.label]=f.k; });
  const out={}; let curKey=null;
  (text||"").split("\n").forEach(line=>{
    const m=line.match(/^([^:：\n]+):\s(.*)$/);
    const key=m && labelToKey[m[1].trim()];
    if(key){ curKey=key; out[curKey]=m[2]; }
    else if(curKey){ out[curKey]+="\n"+line; }
  });
  return out;
}

/* 현재 프로젝트에서 제출용 스냅샷을 만든다 (탭 종류별로 모양이 다름, 서버는 그대로 JSON 저장만 함) */
async function buildSubmissionData(type){
  if(type==="storyboard"){
    /* 2026-09-14: 콘티 그림만 보내던 것을 그 칸의 글쓰기 지문·대사와 함께 보낸다 —
       피드백/첨삭 화면에서 교수도 학생도 그림 옆에서 대본을 같이 볼 수 있게 하기 위함.
       칸 번호(no)와 대사 번호(item.no)는 콘티 화면과 똑같이 매겨야 하므로, 그림이 없는 칸까지
       포함해 전체를 세면서(카운터는 계속 증가) 제출에는 그림이 있는 칸만 담는다. */
    const out=[]; let rowNo=0, dlgNo=0;
    for(const bl of allWriteBlocksOrdered()){
      rowNo++;
      const items=(bl.items||[]).filter(it=>(it.text||"").trim()).map(it=> it.type==="line"
        ? {type:"line", char:it.char||"", text:it.text.trim(), no:++dlgNo}
        : {type:"text", char:"", text:it.text.trim()});
      if(!(bl.storyboard && bl.storyboard.key)) continue;
      const key=await duplicateStoryboardImage(bl.storyboard.key);
      if(key) out.push({id:bl.id, no:rowNo, title:bl.title||"", key, size:sbNormalizeSize(bl.storyboard.size), items});
    }
    return out;
  }
  if(type==="file"){
    /* 2026-09-15: 파일 과제 — 고른 파일을 지금 올리고, 콘티 피드백 화면이 그대로 쓸 수 있는 모양으로 돌려준다
       (블록 하나 = 파일 하나). 하나라도 업로드에 실패하면 null을 돌려 제출을 멈춘다. */
    if(!pendingFiles.length) return [];
    lastUploadError="";
    const out=[];
    for(let i=0;i<pendingFiles.length;i++){
      const it=pendingFiles[i];
      const fail=()=>{ lastUploadError=`${it.file.name} — ${lastUploadError||"알 수 없는 오류"}`; return null; };
      if(it.kind==="image"){
        /* 2026-11-24: 고른 뒤 파일이 바뀌었을 수 있으니 올리기 직전에 한 번 더 검사하고, 서버에도 원본 크기를 알려 대조한다 */
        const bad=await imageFileProblem(it.file);
        if(bad){ lastUploadError=`손상된 이미지입니다: ${bad}. 그림 프로그램에서 다시 저장(내보내기)한 뒤 다시 골라 주세요`; return fail(); }
        const key=await uploadStoryboardBlob(it.file, {fileCheck:true});
        if(!key) return fail();
        out.push({id:it.id, no:i+1, title:it.file.name, key, size:await imageSizeKeyOf(it.file),
                  fileKind:"image", fileName:it.file.name, bytes:it.file.size});
      }else{
        const key=await uploadAssignmentFile(it.file);
        if(!key) return fail();
        out.push({id:it.id, no:i+1, title:it.file.name, key, clip:true,
                  fileKind:"clip", fileName:it.file.name, bytes:it.file.size});
      }
    }
    return out;
  }
  if(type==="plan") return P.planDoc || blankPlanDoc();
  if(type==="plot"){
    /* 2026-09-11: 아이디어를 하나의 덩어리 텍스트로 합치지 않고 카드별(id+text)로 보낸다 —
       교수 첨삭 화면에서도 학생 화면처럼 섹션 안의 아이디어 카드가 각각 따로 보이게 하기 위함.
       ideaTexts는 예전 버전 호환용으로 함께 남긴다. */
    const sections=(P.plotDoc.sections||[]).map(s=>{
      const ideas=(s.ideaIds||[]).map(id=>({id, text:plotIdeaText(id)})).filter(it=>it.text&&it.text.trim());
      /* 2026-10-05: 섹션 설명(desc)은 구조 안내문일 뿐 학생 과제 블럭이 아니라서 제출에서 뺀다 */
      return {id:s.id, name:s.name, ideas, ideaTexts:ideas.map(it=>it.text)};
    });
    return {structure:P.plotDoc.structure||"", sections};
  }
  if(type==="write"){
    /* 2026-09-11: 블록만 평평하게 보내던 것을 소속 플롯 섹션·섹션 블럭(그룹) 정보와 함께 보낸다 —
       교수 첨삭 화면에서도 학생 글쓰기 화면과 같은 블럭 구성으로 보이게 하기 위함. */
    const secName={}; (P.plotDoc.sections||[]).forEach(s=>{ secName[s.id]=s.name||""; });
    const grpName={}; (P.writeDoc.groups||[]).forEach(g=>{ grpName[g.id]=g.name||""; });
    /* 2026-09-15: 지문/대사 칸(items)을 구조 그대로 함께 보낸다 — 첨삭 화면이 합친 text를 줄 단위로
       다시 쪼개다 보니, 대사 한 칸 안에 줄바꿈이 들어 있으면 그 아랫줄이 지문 칸으로 떨어져 나갔다.
       text는 예전과 똑같이 items를 "\n"으로 이어붙인 것이라 기존 기능([내 작업물에 반영] 등)은 그대로다. */
    return allWriteBlocksOrdered().map(bl=>{
      const kept=(bl.items||[]).filter(it=>(it.text||"").trim()).map(it=>({
        type: it.type==="line" ? "line" : "text",
        char: it.type==="line" ? (it.char||"(미지정)") : "",
        text: (it.text||"").trim(),
      }));
      return {
        id:bl.id, title:bl.title||"",
        sectionId:bl.sectionId||"", sectionName:secName[bl.sectionId]||"",
        groupId:bl.groupId||"", groupName:bl.groupId?(grpName[bl.groupId]||"그룹"):"",
        /* 2026-11-12: 칸의 배경/캐릭터 메모도 보낸다 — 피드백·첨삭 화면을 학생 글쓰기 화면과 똑같이 그리기 위함 */
        backgrounds:(bl.backgrounds||[]).slice(), characters:(bl.characters||[]).slice(),
        items:kept,
        text:kept.map(it=> it.type==="line" ? `${it.char}: ${it.text}` : it.text).join("\n"),
      };
    });
  }
  if(type==="background"){
    const obj={};
    BG_FIELDS.forEach(f=>{ obj[f.k]=(f.src==="world"?((P.world||{})[f.k]):((P.background||{})[f.k]))||""; });
    return obj;
  }
  if(type==="event"){
    const obj={};
    eventFieldsFor(eventPageCount()).forEach(f=>{ obj[f.k]=(eventPageObj(f.page)||{})[f.fk]||""; });
    return obj;
  }
  if(type==="character"){
    return (P.characters||[]).map(ch=>({id:ch.id, name:ch.name||"", text:charFieldsToText(ch)}));
  }
  if(type==="practice") return practiceSubmissionData();
  return null;
}

/* 제출 버튼(학생 계정에서만 노출) — innerHTML 템플릿 안에서 쓰는 버전 */
/* ===== 📎 파일 과제 (2026-09-15) =====
   다른 탭(작품 데이터)과 전혀 연결되지 않는 과제 종류. 학생이 파일만 골라서 낸다.
   - jpg · png : /api/storyboard-image 에 올린다 → 교수 첨삭 화면에서 크게 보기와 "그림 위 피드백
     그리기"(콘티와 똑같은 기능)를 그대로 쓸 수 있다.
   - clip      : 브라우저가 열 수 없으므로 /api/assignment-file 에 올리고 내려받기만 제공한다.
   파일 하나당 용량 제한은 관리자(byeorie) 계정의 [관리자] 탭에서 바꿀 수 있다(기본 1.5MB, 0.5~10MB).
   서버(server_meta 표)에 저장된 값을 로그인 직후 loadAppSettings()로 받아 FILE_MAX_MB에 넣고,
   서버(assignment-file.js · storyboard-image.js)에서도 같은 값으로 다시 막는다. 한 번에 10개까지. */
const FILE_MAX_COUNT=10;
const FILE_MAX_MB_DEFAULT=1.5;
let FILE_MAX_MB=FILE_MAX_MB_DEFAULT;                         /* 관리자 설정값 — 서버에서 받아 갱신 */
let FILE_MAX_BYTES=Math.round(FILE_MAX_MB_DEFAULT*1024*1024);
/* 로그인 직후(auth.js의 setLoggedInUI)에서 한 번 부른다. 실패하면 기본값(1.5MB)을 그대로 쓴다. */
async function loadAppSettings(){
  try{
    const res=await apiFetch("app-settings");
    const mb=res && res.ok && res.body && Number(res.body.fileMaxMb);
    if(mb>0){ FILE_MAX_MB=mb; FILE_MAX_BYTES=Math.round(mb*1024*1024); }
  }catch(e){}
}
const FILE_IMAGE_EXT=["jpg","jpeg","png"], FILE_ETC_EXT=["clip"];
let pendingFiles=[];   /* 고른 파일들 — [제출]을 눌러 과제를 고르는 순간 업로드된다 */

function fileExtOf(name){ const m=/\.([A-Za-z0-9]+)$/.exec(String(name||"")); return m?m[1].toLowerCase():""; }
function fileSizeText(bytes){
  const n=Number(bytes)||0;
  return n>=1024*1024 ? (n/1024/1024).toFixed(1)+"MB" : Math.max(1,Math.round(n/1024))+"KB";
}
function fileDownloadUrl(key, name){
  return "/api/assignment-file?key="+encodeURIComponent(key)+"&name="+encodeURIComponent(name||"assignment.clip");
}
async function uploadAssignmentFile(file){
  const token=typeof getToken==="function" ? getToken() : null;
  if(!token){ lastUploadError="로그인이 풀렸습니다. 다시 로그인한 뒤 제출해 주세요"; return null; }
  for(let t=0;t<2;t++){   /* 이유 없는 실패는 한 번 더 (uploadStoryboardBlob과 같은 규칙) */
    try{
      const r=await fetch("/api/assignment-file?name="+encodeURIComponent(file.name),
        {method:"POST", headers:{"Authorization":"Bearer "+token, "Content-Type":"application/octet-stream"}, body:file});
      if(!r.ok){
        const e=await r.json().catch(()=>null);
        if(e && e.error){ lastUploadError=e.error; return null; }
        lastUploadError=`서버가 응답하지 않았습니다(오류 ${r.status})`;
        continue;
      }
      const j=await r.json().catch(()=>null);
      if(j && j.key) return j.key;
      lastUploadError="서버 응답을 읽지 못했습니다";
    }catch(e){ lastUploadError="인터넷 연결이 끊겼거나 서버에 닿지 못했습니다"; }
  }
  return null;
}
/* 올린 그림의 실제 비율을 콘티 "프리사이즈"(가로 690 고정) 값으로 바꾼다 —
   첨삭 화면의 미리보기 크기와 피드백 그리기 캔버스가 이 값을 쓴다(그리기 모달은 실제 해상도를 다시 잰다) */
function imageSizeKeyOf(file){
  return new Promise(resolve=>{
    const url=URL.createObjectURL(file);
    const img=new Image();
    img.onload=()=>{ const w=img.naturalWidth||1, h=img.naturalHeight||1; URL.revokeObjectURL(url); resolve(sbFreeKey(Math.round(690*h/w))); };
    img.onerror=()=>{ URL.revokeObjectURL(url); resolve("medium"); };
    img.src=url;
  });
}
/* 2026-11-24: "파일 제출 이미지가 잘려서 올라간다" — 실제로 저장된 파일을 받아 보니 JPEG가 정확히 864KB에서
   끊겨 끝 표시(FF D9)가 없었다(학생 PC에서 저장·동기화가 덜 끝난 파일이거나 전송 중 잘린 파일). 크롬은 이런 JPEG도
   오류 없이 위쪽만 그리고 아래는 비워 두기 때문에 학생도 교수도 "잘려서 올라갔다"로만 보였다.
   그래서 고를 때 파일이 끝까지 온전한지 바이트로 검사한다(확장자가 아니라 파일 내용의 형식으로 판단).
   - JPEG: 첫 SOS(그림 데이터 시작) 뒤에 FF D9가 있어야 한다(EXIF 미리보기 그림의 FF D9는 SOS 앞에 있으므로 제외된다).
   - PNG : IEND 덩어리가 있어야 한다.
   그 밖의 형식(이름만 .jpg인 webp 등)은 막지 않는다. 문제가 없으면 null, 있으면 사유 문자열. */
function imageBytesProblem(u8){
  const n=u8.length;
  if(n>=4 && u8[0]===0xFF && u8[1]===0xD8){
    let i=2, sos=-1;
    while(i+3<n){
      if(u8[i]!==0xFF){ i++; continue; }
      const m=u8[i+1];
      if(m===0xFF){ i++; continue; }                       /* 채움 바이트 */
      if(m===0xD8 || m===0x01 || (m>=0xD0 && m<=0xD7)){ i+=2; continue; }
      if(m===0xDA){ sos=i; break; }
      if(m===0xD9) return "그림 데이터가 없습니다";
      i+=2+((u8[i+2]<<8)|u8[i+3]);
    }
    if(sos<0) return "그림 데이터가 없습니다";
    for(let k=n-2;k>sos;k--) if(u8[k]===0xFF && u8[k+1]===0xD9) return null;
    return "파일 끝부분이 없습니다(저장이 덜 끝난 파일)";
  }
  if(n>=8 && u8[0]===0x89 && u8[1]===0x50 && u8[2]===0x4E && u8[3]===0x47){
    for(let k=n-8;k>=8;k--) if(u8[k]===0x49 && u8[k+1]===0x45 && u8[k+2]===0x4E && u8[k+3]===0x44) return null;   /* "IEND" */
    return "파일 끝부분이 없습니다(저장이 덜 끝난 파일)";
  }
  return null;
}
async function imageFileProblem(file){
  try{ return imageBytesProblem(new Uint8Array(await file.arrayBuffer())); }
  catch(e){ return "파일을 읽지 못했습니다(다른 프로그램이 쓰는 중이거나 클라우드에서 아직 내려받는 중일 수 있습니다)"; }
}
async function addPendingFiles(files){
  const errs=[];
  for(const f of files){
    const ext=fileExtOf(f.name);
    if(!FILE_IMAGE_EXT.includes(ext) && !FILE_ETC_EXT.includes(ext)){ errs.push(`${f.name} — jpg · png · clip 파일만 낼 수 있습니다.`); continue; }
    if(f.size>FILE_MAX_BYTES){ errs.push(`${f.name} — ${fileSizeText(f.size)} (파일 하나당 ${FILE_MAX_MB}MB까지)`); continue; }
    if(pendingFiles.length>=FILE_MAX_COUNT){ errs.push(`${f.name} — 한 번에 ${FILE_MAX_COUNT}개까지만 낼 수 있습니다.`); continue; }
    if(pendingFiles.some(x=>x.file.name===f.name && x.file.size===f.size)) continue;   /* 같은 파일 두 번 담기 방지 */
    const kind=FILE_IMAGE_EXT.includes(ext)?"image":"clip";
    if(kind==="image"){
      const bad=await imageFileProblem(f);
      if(bad){ errs.push(`${f.name} — 손상된 이미지입니다: ${bad}. 그림 프로그램에서 다시 저장(내보내기)한 뒤 올려 주세요.`); continue; }
    }
    pendingFiles.push({id:uid(), file:f, ext, kind});
  }
  renderFilePickList();
  if(errs.length) alert("다음 파일은 목록에서 제외했습니다:\n\n"+errs.join("\n"));
}
function renderFilePickList(){
  const wrap=document.getElementById("filePickList"); if(!wrap) return;
  if(!pendingFiles.length){ wrap.innerHTML=`<p class="hint">아직 고른 파일이 없습니다. [파일 고르기]로 낼 파일을 고른 뒤 [제출]을 누르세요.</p>`; return; }
  wrap.innerHTML="";
  pendingFiles.forEach(it=>{
    const row=document.createElement("div"); row.className="file-pick-row";
    if(it.kind==="image"){
      const img=document.createElement("img"); img.className="file-pick-thumb";
      img.src=URL.createObjectURL(it.file); img.alt=it.file.name;
      img.onload=()=>URL.revokeObjectURL(img.src);
      row.appendChild(img);
    }else{
      const badge=document.createElement("span"); badge.className="file-pick-ext"; badge.textContent=it.ext.toUpperCase();
      row.appendChild(badge);
    }
    const name=document.createElement("span"); name.className="file-pick-name"; name.textContent=it.file.name;
    const size=document.createElement("span"); size.className="hint file-pick-size"; size.textContent=fileSizeText(it.file.size);
    row.append(name, size, iconBtn(ICONS.close, "목록에서 빼기", ()=>{
      const i=pendingFiles.indexOf(it); if(i>-1) pendingFiles.splice(i,1);
      renderFilePickList();
    }));
    wrap.appendChild(row);
  });
  const note=document.createElement("p"); note.className="hint";
  note.textContent=`${pendingFiles.length}개 선택됨 (최대 ${FILE_MAX_COUNT}개) · [제출]을 누르면 과제를 고른 뒤 올라갑니다.`;
  wrap.appendChild(note);
}
function rFileAssign(){
  if(feedbackPage && feedbackPage.type==="file"){ rFeedbackPage(); return; }
  const canSubmit = !isProfessor();
  const c=document.createElement("div"); c.className="card";
  c.innerHTML=`<div class="card-h2-row"><h2>${ICONS.file} 파일 과제</h2>${submitBtnHtml()}</div>
    <p class="hint">다른 탭의 작업물과 상관없이 <b>파일만 내는 과제</b>입니다. 교수님이 "파일 제출" 종류로 낸 과제에만 제출됩니다.
      <b>jpg · png · clip</b> 파일을 파일 하나당 <b>${FILE_MAX_MB}MB 이하</b>로, 한 번에 <b>${FILE_MAX_COUNT}개</b>까지 낼 수 있습니다.
      jpg · png는 교수님 화면에 바로 보이고 그 위에 첨삭을 받을 수 있으며, clip 파일은 내려받기만 됩니다.</p>
    ${canSubmit?`<div class="assign-folder-actions">
      <button class="btn ghost" id="filePickBtn">${ICONS.plus} 파일 고르기</button>
      <button class="btn ghost sm" id="fileClearBtn">${ICONS.trash} 모두 비우기</button>
    </div>
    <input type="file" id="filePickInput" multiple accept=".jpg,.jpeg,.png,.clip,image/jpeg,image/png" hidden>
    <div id="filePickList" class="file-pick-list"></div>`
    :`<p class="hint">교수 계정에서는 제출할 수 없습니다. 학생이 낸 파일은 [수업 관리] → 과제 관리 → 제출함에서 보고 첨삭할 수 있습니다.</p>`}`;
  app.appendChild(c);
  wireSubmitBtn(c, "file");
  if(canSubmit){
    const input=c.querySelector("#filePickInput");
    c.querySelector("#filePickBtn").onclick=()=>input.click();
    c.querySelector("#fileClearBtn").onclick=()=>{ pendingFiles=[]; renderFilePickList(); };
    input.onchange=()=>{ addPendingFiles(Array.from(input.files||[])); input.value=""; };
    renderFilePickList();
  }
}
function submitBtnHtml(){
  return (typeof currentUser!=="undefined" && currentUser && currentUser.role!=="professor")
    ? `<div class="submit-btn-group">
        <button type="button" class="btn ghost sm icon-btn submit-tab-btn">${ICONS.upload} 제출</button>
        <button type="button" class="btn ghost sm icon-btn feedback-tab-btn">${ICONS.chat} 피드백 보기</button>
      </div>` : "";
}
function wireSubmitBtn(container, type){
  const btn=container.querySelector(".submit-tab-btn");
  if(btn) btn.onclick=()=>openSubmitModal(type);
  const fbBtn=container.querySelector(".feedback-tab-btn");
  if(fbBtn) fbBtn.onclick=()=>showFeedbackPage(type);
}
/* [첨삭 보기] 버튼 클릭 — 그 탭 안에서 제출 목록 페이지로 전환 */
function showFeedbackPage(type){ feedbackPage={type, mode:"list"}; render(); }

/* 상단 툴바에서 고른 교수를 localStorage에 기억해뒀다가 다음에 열 때도 그대로 쓴다
   (제출/첨삭 화면에서 다시 고르지 않고 refreshProfBar가 정한 profBarSel을 그대로 사용). */
const SELECTED_PROF_KEY="shl_selected_class"; // 2026-09-03: 교수 단위→수업 단위 선택으로 바뀌며 이름 변경(옛 값은 자동 무시됨)
function rememberSelectedProf(key){ try{ localStorage.setItem(SELECTED_PROF_KEY, key||""); }catch(e){} }
function recalledSelectedProf(){ try{ return localStorage.getItem(SELECTED_PROF_KEY)||null; }catch(e){ return null; } }

/* 제출 대상 과제 선택 모달 (학생) — 대상 수업은 상단 툴바에서 고른 profBarSel 고정 */
async function openSubmitModal(type){
  const overlay=document.createElement("div"); overlay.className="plot-modal-overlay";
  overlay.onclick=e=>{ if(e.target===overlay) document.body.removeChild(overlay); };
  const box=document.createElement("div"); box.className="plot-modal";
  const top=document.createElement("div"); top.className="plot-picker-top";
  const ttl=document.createElement("span"); ttl.className="plot-picker-title"; ttl.textContent=`${TYPE_LABEL[type]} 제출`;
  if(type==="practice") ttl.textContent+=` — ${practiceSubmissionData().title}`;  /* 지금 열려 있는 연습 하나를 낸다 */
  top.append(ttl, iconBtn(ICONS.close,"닫기",()=>document.body.removeChild(overlay)));
  box.appendChild(top);
  const body=document.createElement("div"); body.innerHTML=`<p class="hint">불러오는 중…</p>`;
  box.appendChild(body);
  overlay.appendChild(box); document.body.appendChild(overlay);

  if(!profBarSel){
    body.innerHTML=`<p class="hint">아직 등록한 강의가 없습니다. 오른쪽 위 사용자 메뉴 → 설정에서 강의 코드를 먼저 입력해주세요.</p>`;
    return;
  }
  const res=await apiFetch("student-assignments?"+(profBarSel.classId!=null?("classId="+profBarSel.classId):("profId="+profBarSel.profId)));
  if(!overlay.isConnected) return;
  if(!res.ok || !res.body){ body.innerHTML=`<p class="hint">불러오지 못했습니다.</p>`; return; }
  const prof=res.body.prof, assignments=res.body.assignments||[];
  /* 2026-09-12: 과제에 종류가 지정돼 있으면 그 종류의 탭에서만 목록에 보인다(종류 미지정 과제는 늘 보임).
     "글쓰기 과제"에 플롯을 제출하는 등, 과제 폴더와 다른 형식이 섞여 들어오던 실수를 막는다. */
  /* 2026-10-08: 제출기한이 지난 과제도 "제출할 수 있는 과제"에서 뺀다(서버도 같은 기준으로 거부) */
  const openAll=assignments.filter(a=>isAssignOpen(a));
  const openList=openAll.filter(a=>!a.type || a.type===type);
  const hiddenCount=openAll.length-openList.length;
  body.innerHTML=!openList.length
    ? `<p class="hint">${esc(prof?prof.name:"교수")}님이 등록한, 지금 제출할 수 있는 ${esc(TYPE_LABEL[type])} 과제가 없습니다.${
        hiddenCount?` (다른 종류로 지정된 과제 ${hiddenCount}개는 그 탭에서 제출해주세요.)`:""}</p>`
    : `<p class="hint">제출할 과제 폴더를 선택하세요. (${esc(prof?prof.name:"")} 교수님)${
        hiddenCount?` · 다른 종류로 지정된 과제 ${hiddenCount}개는 여기 보이지 않습니다.`:""}</p>
      <div class="submit-assign-list">${openList.map(a=>{
        const mine=(a.mySubmissions||[]).filter(s=>s.type===type);
        /* 2026-09-15: 여러 번 냈으면 "N차까지 제출함" — 눌렀을 때 열리는 것은 늘 최신 차수 */
        const lastRound=mine.length?(mine[0].submit_round||mine.length):0;
        const already=mine.length
          ? `<span class="submit-already" data-view-id="${mine[0].id}">${lastRound>1?`${lastRound}차까지 제출함`:"이미 제출함"}${mine[0].has_feedback?" · 첨삭 완료(보기)":(mine[0].checked_at?" · 교수님 확인함":"")}</span>`
          : "";
        return `<button type="button" class="submit-assign-item" data-id="${a.id}" data-title="${esc(a.title)}">
          <b>${esc(a.title)}</b>${a.class_name?` <span class="assign-type-badge">${esc(a.class_name)}</span>`:""}
          <span class="hint">${a.due_at?("제출기한 "+fmtDue(a.due_at)):"제출기한 없음"}</span>
          ${already}
        </button>`;
      }).join("")}</div>`;
  body.querySelectorAll(".submit-already[data-view-id]").forEach(el=>{
    el.onclick=(e)=>{
      e.stopPropagation();
      if(overlay.isConnected) document.body.removeChild(overlay);
      feedbackPage={type, mode:"detail", id:Number(el.dataset.viewId)}; render();
    };
  });
  body.querySelectorAll(".submit-assign-item").forEach(btn=>{
    btn.onclick=async ()=>{
      btn.disabled=true; btn.textContent="제출 중…";
      const restore=()=>{ btn.disabled=false; btn.textContent=""; btn.innerHTML=`<b>${esc(btn.dataset.title||"")}</b>`; };
      const data=await buildSubmissionData(type);
      if(type==="storyboard" && (!data || !data.length)){ alert("아직 만든 콘티가 없습니다."); restore(); return; }
      if(type==="file" && !data){ alert(`파일을 올리는 데 실패했습니다.\n\n${lastUploadError||"알 수 없는 오류"}\n\n잠시 후 다시 시도해 주세요. 계속 안 되면 이 화면을 캡처해 교수님께 보내 주세요.`); restore(); return; }
      if(type==="file" && !data.length){ alert("먼저 [파일 고르기]로 낼 파일을 골라주세요."); restore(); return; }
      if(type==="practice" && !data.items.some(it=>it.id!=="prompt" && (it.text||"").trim())){ alert("아직 작성한 내용이 없습니다."); restore(); return; }
      const r=await apiFetch("student-submit", {method:"POST", body:JSON.stringify({
        assignmentId:Number(btn.dataset.id), type, projectName:type==="practice"?data.title:(P.name||""), data,
      })});
      /* 2026-09-15: 재제출은 덮어쓰지 않고 "N차 제출"로 따로 저장된다(이전 차수는 그대로 남는다) */
      if(r.ok){
        const rd=r.body&&r.body.round;
        alert(rd&&rd>1
          ? `${rd}차 제출로 저장되었습니다.\n이전에 낸 내용은 지워지지 않고 "이전 제출 보기"에서 확인할 수 있습니다.`
          : "제출되었습니다.");
        if(overlay.isConnected) document.body.removeChild(overlay);
        if(type==="file"){ pendingFiles=[]; render(); }   /* 낸 파일 목록은 비운다 */
      }
      else{ alert((r.body&&r.body.error)||"제출에 실패했습니다."); restore(); }
    };
  });
}

/* [첨삭 보기] 페이지 — feedbackPage.mode에 따라 목록/상세 중 하나를 그 탭 안에 그림(팝업 아님) */
function rFeedbackPage(){
  if(feedbackPage.mode==="detail") return rFeedbackDetail(feedbackPage.type, feedbackPage.id, feedbackPage.version);
  return rFeedbackList(feedbackPage.type);
}
/* 이 탭(기획서/플롯/글쓰기) 종류로 내가 제출한 것들을 한 번에 모아 보여주는 목록 페이지
   (기존엔 [제출] 모달을 열어야만 "이미 제출함 · 첨삭 완료(보기)" 링크를 찾을 수 있었음) */
async function rFeedbackList(type){
  const c=document.createElement("div"); c.className="card";
  c.innerHTML=`<button class="btn ghost sm" id="feedbackListBackBtn" style="margin-bottom:10px">${ICONS.close} 돌아가기</button>
    <h2>${ICONS.chat} ${esc(TYPE_LABEL[type])} 피드백 보기</h2>
    <div id="feedbackListWrap"><p class="hint">불러오는 중…</p></div>`;
  app.appendChild(c);
  c.querySelector("#feedbackListBackBtn").onclick=()=>{ feedbackPage=null; render(); };

  const wrap=document.getElementById("feedbackListWrap");
  if(!profBarSel){ wrap.innerHTML=`<p class="hint">아직 등록한 강의가 없습니다. 오른쪽 위 사용자 메뉴 → 설정에서 강의 코드를 먼저 입력해주세요.</p>`; return; }
  const res=await apiFetch("student-assignments?"+(profBarSel.classId!=null?("classId="+profBarSel.classId):("profId="+profBarSel.profId)));
  if(!c.isConnected) return;
  if(!res.ok || !res.body){ wrap.innerHTML=`<p class="hint">불러오지 못했습니다.</p>`; return; }
  const assignments=res.body.assignments||[];
  /* 2026-09-15: 재제출 차수 — 같은 과제에 여러 번 냈어도 목록에는 최신 차수 하나만 보여준다
     (이전 차수는 상세 화면의 "제출 차수" 드롭다운에서 열어본다). 예전에는 같은 과제명이 여러 줄로
     늘어서 어느 것이 최신인지 섞여 보였다. */
  const list=[];
  assignments.forEach(a=>{
    const mine=(a.mySubmissions||[]).filter(s=>s.type===type);
    if(!mine.length) return;
    mine.sort((x,y)=>(x.submit_round||0)-(y.submit_round||0)||(x.submitted_at||0)-(y.submitted_at||0)||x.id-y.id);
    const last=mine[mine.length-1];
    list.push({...last, assignmentTitle:a.title, roundCount:mine.length});
  });
  list.sort((x,y)=>(y.submitted_at||0)-(x.submitted_at||0));
  if(!list.length){ wrap.innerHTML=`<p class="hint">아직 제출한 ${esc(TYPE_LABEL[type])} 과제가 없습니다.</p>`; return; }
  wrap.innerHTML=`<div class="submit-assign-list">${list.map(s=>`
    <button type="button" class="submit-assign-item" data-id="${s.id}">
      <b>${esc(s.assignmentTitle)}</b>${(s.submit_round||s.roundCount||1)>1?`<span class="assign-type-badge round-badge">${s.submit_round||s.roundCount}차 제출</span>`:""}
      <span class="hint">제출 ${fmtDate(s.submitted_at)}${s.has_feedback?" · 첨삭 완료(보기)":(s.checked_at?" · 교수님 확인함(첨삭 전)":" · 첨삭 전")}</span>
    </button>`).join("")}</div>`;
  wrap.querySelectorAll(".submit-assign-item").forEach(btn=>{
    btn.onclick=()=>{ feedbackPage={type, mode:"detail", id:Number(btn.dataset.id)}; render(); };
  });
}
/* 내가 제출한 것 + 교수 첨삭 결과 보기(+ 내 작업물에 반영) 상세 페이지.
   version을 주면(버전 드롭다운으로 과거 기록을 고르면) 그 버전을 보여준다 — 항상 읽기 전용이며,
   교수님이 원본 블록에 단 메모는 학생이 직접 지울 수 있다(첨삭 텍스트 자체는 학생이 수정할 수 없음). */
async function rFeedbackDetail(type, id, version){
  const c=document.createElement("div"); c.className="card";
  c.innerHTML=`<button class="btn ghost sm" id="feedbackDetailBackBtn" style="margin-bottom:10px">${ICONS.close} 목록으로</button>
    <h2 id="feedbackDetailTitle">${ICONS.chat} 불러오는 중…</h2>
    <div id="feedbackDetailWrap"><p class="hint">불러오는 중…</p></div>`;
  app.appendChild(c);
  c.querySelector("#feedbackDetailBackBtn").onclick=()=>{ feedbackPage={type, mode:"list"}; render(); };

  const res=await apiFetch("student-submission?id="+id+(version?("&version="+version):""));
  if(!c.isConnected) return;
  const titleEl=document.getElementById("feedbackDetailTitle");
  const wrap=document.getElementById("feedbackDetailWrap");
  if(!res.ok || !res.body){ if(titleEl) titleEl.textContent="불러오지 못했습니다"; return; }
  const sub=res.body.submission;
  /* 2026-09-15: 제출 차수 — 같은 과제에 여러 번 냈으면 1차·2차…로 따로 보관되고, 여기서 골라본다 */
  const subRounds=Array.isArray(sub.rounds)?sub.rounds:[];
  const subRoundNo=sub.round||subRounds.length||1;
  if(titleEl) titleEl.innerHTML=`${ICONS.chat} ${esc(TYPE_LABEL[sub.type])} — ${esc(sub.assignmentTitle)}${subRoundNo>1?` <span class="assign-type-badge round-badge">${subRoundNo}차 제출</span>`:""}`;
  if(titleEl && subRounds.length>1){
    titleEl.insertAdjacentHTML("afterend", `<p class="hint" style="display:flex;align-items:center;gap:8px;margin:0 0 10px">제출 차수
      <select id="feedbackRoundSelect" style="font-size:12px;padding:2px 4px;border:1px solid var(--line);border-radius:6px">
        ${subRounds.slice().reverse().map(rd=>`<option value="${rd.id}"${rd.id===sub.id?" selected":""}>${rd.round}차 제출${rd.round===subRounds.length?" (최신)":""} · ${fmtDateTime(rd.submittedAt)}${rd.hasFeedback?" · 첨삭 완료":""}</option>`).join("")}
      </select></p>`);
    const roundSel=document.getElementById("feedbackRoundSelect");
    if(roundSel) roundSel.onchange=()=>{ feedbackPage={type, mode:"detail", id:Number(roundSel.value)}; render(); };
  }
  /* 2026-09-10: 교수님이 남긴 "평가"(총평) — 있으면 첨삭 내용보다 먼저 보여준다 */
  const evalHtml=(sub.evaluation||"").trim()
    ? `<div class="review-eval"><div class="review-eval-label">${ICONS.check} 교수님 평가</div><div class="review-eval-view">${esc(sub.evaluation)}</div></div>`
    : "";
  if(!sub.feedback){
    wrap.innerHTML=evalHtml+(sub.checkedAt
      ? `<p class="hint">교수님이 이 과제를 확인하셨습니다. (${esc(fmtDate(sub.checkedAt))}) 첨삭 내용은 아직 없습니다.</p>`
      : `<p class="hint">아직 첨삭 전입니다.</p>`);
    /* 2026-12-12: 첨삭 전이라도 파일 과제·콘티는 내가 낸 파일(그림)을 보여준다 — 예전엔 안내 문구만 떠서
       학생이 "내가 뭘 냈는지"조차 볼 수 없었다 */
    if(sub.type==="storyboard" || sub.type==="file"){
      const own=document.createElement("div"); own.style.marginTop="12px";
      wrap.appendChild(own);
      renderSbFeedbackBlocks(own, Array.isArray(sub.data)?sub.data:[], null, {
        editable:false, memos:[],
        submittedLabel: sub.type==="file" ? "내가 낸 파일" : "내가 제출한 콘티",
        emptyText: sub.type==="file" ? "제출된 파일이 없습니다." : undefined,
      });
    }
    return;
  }
  if(sub.type==="storyboard" || sub.type==="file"){
    const versionPicker=(sub.versions && sub.versions.length>1)
      ? `<label class="hint" style="display:inline-flex;align-items:center;gap:5px;margin:0 0 10px">버전
          <select id="feedbackVersionSelect" style="font-size:12px;padding:2px 4px;border:1px solid var(--line);border-radius:6px">
            ${sub.versions.slice().reverse().map(v=>`<option value="${v.version}"${v.version===sub.viewingVersion?" selected":""}>버전 ${v.version}${v.version===sub.latestVersion?" (최신)":""}</option>`).join("")}
          </select></label>`
      : "";
    wrap.innerHTML=`${evalHtml}${versionPicker}<div id="feedbackPairs"></div>`;
    const verSel=document.getElementById("feedbackVersionSelect");
    if(verSel) verSel.onchange=()=>{ feedbackPage={type, mode:"detail", id, version:Number(verSel.value)}; render(); };
    renderSbFeedbackBlocks(document.getElementById("feedbackPairs"), Array.isArray(sub.data)?sub.data:[], sub.feedback, {
      editable:false,
      memos: Array.isArray(sub.memos)?sub.memos:[],
      submittedLabel: sub.type==="file" ? "내가 낸 파일" : "내가 제출한 콘티",
      emptyText: sub.type==="file" ? "제출된 파일이 없습니다." : undefined,
    });
    return;
  }
  const caveat={
    plan:"",
    plot:" 섹션 설명과 아이디어 카드가 각각 따로 반영됩니다(아이디어 문구는 플롯 화면에서만 바뀌고 아이디어 수집의 원본은 그대로입니다).",
    write:" \"이름: 대사\" 형식의 줄만 대사로 인식해서 되돌리며, 분기 블록은 복원되지 않습니다.",
    background:"", event:"",
    character:" \"항목명: 내용\" 형식의 줄로 각 항목을 인식해 되돌립니다.",
  }[sub.type]||"";
  const mismatch = sub.projectName && P.name && sub.projectName!==P.name;
  const memos=Array.isArray(sub.memos)?sub.memos:[];
  const memoNote = memos.length ? ` 교수님이 남긴 메모(${memos.length}개)도 해당 항목 끝에 "[교수님 메모]"로 함께 반영됩니다.` : "";
  /* 2026-11-15: 왼쪽 = 내가 제출한 원본, 오른쪽 = 탭 패널([피드백] + 그 탭에서 원래 오른쪽에 두던 참고 보기
     — 기획서 미리보기 · 다른 사건 · 다른 플롯 · 글쓰기 미리보기). 피드백 탭 맨 위에서 첨삭 버전을 고른다. */
  const versionPicker=(sub.versions && sub.versions.length>1)
    ? `<label class="hint rv-ver-pick">피드백 버전
        <select class="feedbackVersionSelect">
          ${sub.versions.slice().reverse().map(v=>`<option value="${v.version}"${v.version===sub.viewingVersion?" selected":""}>버전 ${v.version}${v.version===sub.latestVersion?" (최신)":""}</option>`).join("")}
        </select></label>`
    : "";
  /* 2026-10-08: 스토리텔링 실습은 작품에 딸린 내용이 아니라 [내 작업물에 반영]이 없다 — 첨삭과 메모만 본다 */
  const isPractice=sub.type==="practice";
  wrap.innerHTML = isPractice ? "" : `<p class="hint">이 첨삭 내용을 지금 작업 중인 <b>${esc(P.name||"")}</b>의 ${esc(TYPE_LABEL[sub.type])}에 그대로 반영할 수 있습니다.${caveat}${memoNote} 지금 작업물의 해당 내용을 덮어쓰므로, 제출 이후 더 수정한 내용이 있다면 먼저 백업해두세요.
    ${mismatch?`<br><b style="color:#b3503a">※ 이 과제는 "${esc(sub.projectName)}" 작품에서 제출했는데, 지금 열려있는 작품은 "${esc(P.name)}"입니다. 다른 작품에 반영될 수 있으니 확인해주세요.</b>`:""}</p>
    <button class="btn" id="applyFeedbackBtn" style="width:100%">${ICONS.download} 이 첨삭 내용을 내 작업물에 반영</button>`;
  const pairs=buildReviewPairs(sub.type, sub.data, sub.feedback);
  const ctx=makeReviewCtx({type:sub.type, pairs, editable:false, memos, memoOpts:{
    canDelete:true,
    onDelete:(m)=>{ apiFetch("student-submission-memo", {method:"POST", body:JSON.stringify({id, version:sub.viewingVersion, memoId:m.id})}); },
  }});
  const layout=document.createElement("div"); layout.className="setting-split rv-fb-split";
  const main=document.createElement("div"); main.className="setting-main";
  const leftCard=document.createElement("div"); leftCard.className="card";
  const colL=document.createElement("div");
  leftCard.appendChild(colL); main.appendChild(leftCard);
  const side=document.createElement("div"); side.className="setting-planview";
  const tabs=document.createElement("div"); tabs.className="side-view-tabs";
  const panel=document.createElement("div");
  side.append(tabs, panel);
  layout.append(main, side);
  c.after(layout);
  ctx.left=colL;
  ctx.headRender=(head, s)=>{
    if(s==="orig"){
      head.innerHTML=`<div class="rv-col-title">${ICONS.file} 내가 제출한 원본</div>
        <p class="hint rv-col-hint">제출한 그대로입니다. 교수님이 고친 곳은 오른쪽 피드백과 같은 색으로 표시됩니다(색에 마우스를 올리면 짝이 진해집니다).</p>`;
      return;
    }
    head.innerHTML=`<div class="rv-col-title">${ICONS.chat} 교수님 피드백</div>${versionPicker}${evalHtml}`;
    const vs=head.querySelector(".feedbackVersionSelect");
    if(vs) vs.onchange=()=>{ feedbackPage={type, mode:"detail", id, version:Number(vs.value)}; render(); };
  };
  const views=[{key:"fb", label:"피드백", render:el=>{
    const card=document.createElement("div"); card.className="card";
    const colR=document.createElement("div"); card.appendChild(colR); el.appendChild(card);
    ctx.right=colR; renderReviewSide(colR, "fb", ctx);
  }}].concat(fbExtraViews(sub.type));
  let mode="fb";
  const show=()=>{
    tabs.innerHTML="";
    views.forEach(v=>{
      const b=document.createElement("button"); b.type="button";
      b.className="side-view-tab"+(v.key===mode?" active":"")+(v.cls?" "+v.cls:"");
      b.textContent=v.label; if(v.title) b.title=v.title;
      b.onclick=()=>{ mode=v.key; show(); };
      tabs.appendChild(b);
    });
    tabs.hidden=views.length<2;
    panel.innerHTML=""; ctx.right=null;
    const fbOn=mode==="fb";
    side.classList.toggle("rv-fb-on", fbOn); layout.classList.toggle("fb-mode", fbOn);
    (views.find(v=>v.key===mode)||views[0]).render(panel);
    rvObserve(ctx); rvAlign(ctx);
  };
  renderReviewSide(colL, "orig", ctx);
  show();
  rvWatch(ctx, layout);
  const applyBtn=document.getElementById("applyFeedbackBtn");
  if(applyBtn) applyBtn.onclick=()=>{
    const kindNeed=sub.type==="plot"?"plot":sub.type==="write"?"write":"";
    const actE=activePlot();
    const plotLbl=!kindNeed ? "" : (actE && actE.kind===kindNeed ? ` (${actE.name})` : ` (새 ${kindNeed==="plot"?"플롯":"글쓰기"} 카드로)`);
    if(!confirm(`이 첨삭 내용을 지금 작업 중인 "${P.name||""}"의 ${TYPE_LABEL[sub.type]}${plotLbl}에 덮어씁니다.\n제출 이후 더 수정한 내용이 있다면 사라질 수 있습니다. 계속할까요?`)) return;
    /* 2026-09-15: sub.data(제출 당시 원본)를 함께 넘긴다 — 로컬에서 블록이 사라졌거나 플롯이 비어 있어도
       제출물 정보로 블록·섹션을 되살려 첨삭 내용이 반드시 글쓰기에 들어오게 하기 위함. */
    if(kindNeed) ensureActiveKind(kindNeed);
    applyFeedbackToProject(sub.type, sub.feedback, memos, sub.data);
    alert("내 작업물에 반영했습니다.");
    if(sub.type==="plot") plotEditOpen=true;
    if(sub.type==="write") writeEditOpen=true;
    feedbackPage=null; render();
  };
}
/* 학생 피드백 화면 오른쪽 탭 — 그 탭의 평소 화면에서 오른쪽에 두던 참고 보기를 그대로 탭으로 */
function fbExtraViews(type){
  const plan={key:"plan", label:"기획서 미리보기", render:renderPlanViewerInto};
  if(type==="background" || type==="character") return [plan];
  if(type==="event") return [plan].concat(Array.from({length:eventPageCount()}, (_,i)=>({
    key:"ev"+i, label:"사건 "+(i+1), title:eventPageTitle(i), render:el=>renderEventViewInto(el,i) })));
  if(type==="plot") return [{key:"plots", label:"다른 플롯", render:renderFbPlotView}];
  if(type==="write") return [{key:"preview", label:"글쓰기 미리보기", render:renderFbWritePreview}];
  return [];
}
let fbPlotViewId=null;
function renderFbPlotView(el){
  const plots=(Array.isArray(P.plots)?P.plots:[]).filter(x=>x.kind==="plot");
  const card=document.createElement("div"); card.className="card plan-viewer-card";
  el.appendChild(card);
  if(!plots.length){ card.innerHTML=`<p class="hint">이 작품에는 아직 만든 플롯이 없습니다.</p>`; return; }
  const cur=plots.find(x=>x.id===fbPlotViewId) || plots.find(x=>x.id===plotCompareId) || plots.find(x=>x.id===P.activePlotId) || plots[0];
  const sel=document.createElement("select"); sel.className="plot-switch-select";
  sel.innerHTML=plots.map(x=>`<option value="${esc(x.id)}"${x.id===cur.id?" selected":""}>${esc(x.name)}</option>`).join("");
  const box=document.createElement("div");
  const draw=(pl)=>{
    box.innerHTML="";
    renderPlotCompareInto(box, pl);
    box.querySelectorAll(".plot-compare-head button").forEach(b=>b.remove());   /* 열기·닫기 버튼은 플롯 화면에서만 */
  };
  sel.onchange=()=>{ fbPlotViewId=sel.value; const pl=plots.find(x=>x.id===sel.value); if(pl) draw(pl); };
  card.innerHTML=`<h3>${ICONS.file} 내 플롯 보기</h3><p class="hint">지금 작품의 플롯을 참고용으로 보여드립니다. 여기서는 수정할 수 없습니다.</p>`;
  card.append(sel, box);
  draw(cur);
}
function renderFbWritePreview(el){
  const card=document.createElement("div"); card.className="card plan-viewer-card";
  el.appendChild(card);
  const a=activePlot();
  if(!a || a.kind!=="write"){
    card.innerHTML=`<h3>${ICONS.file} 글쓰기 미리보기</h3><p class="hint">[글쓰기]에서 글쓰기 카드를 열어 두면, 지금 쓰고 있는 글을 여기서 함께 볼 수 있습니다.</p>`;
    return;
  }
  card.innerHTML=`<h3>${ICONS.file} 글쓰기 미리보기 — ${esc(a.name||"")}</h3><p class="hint">지금 쓰고 있는 글을 문서 모양으로 보여드립니다(읽기 전용).</p>`;
  const pv=document.createElement("div"); pv.className="rv-write-preview";
  card.appendChild(pv);
  renderPreviewInto(pv);
}

/* ===== 교수 — 학생 관리 ===== */
/* 2026-08-24: 예전엔 독립된 "학생 관리" 탭이었으나, [수업 관리] 안의 "전체 학생 명단" 항목으로
   흡수됨 — 내 코드로 가입한 전체 학생(수업 배정과 무관) 명단을 보여준다. container에 그려 넣는
   형태로 바꿔 rProfClassDetail에서 재사용한다. */
async function renderProfRosterView(container){
  container.innerHTML=`<p class="hint">학생이 [수업 관리]의 어느 수업이든 그 등록 코드로 가입하면 아래 전체 명단에 함께 나타납니다.</p>
    <div id="profStudentsWrap"><p class="hint">불러오는 중…</p></div>`;
  const res=await apiFetch("professor-students");
  const wrap=document.getElementById("profStudentsWrap"); if(!wrap) return;
  if(!res.ok || !res.body){ wrap.innerHTML=`<p class="hint">불러오지 못했습니다.</p>`; return; }
  const students=res.body.students||[];
  if(!students.length){ wrap.innerHTML=`<p class="hint">아직 가입한 학생이 없습니다.</p>`; return; }
  wrap.innerHTML=`<table class="admin-table"><thead><tr>
    <th>학교</th><th>이름</th><th>아이디</th><th>이메일</th><th>가입일</th>
  </tr></thead><tbody>${students.map(s=>`<tr>
    <td>${esc(s.school)}</td><td>${esc(s.name)}</td><td>${esc(s.username)}</td><td>${esc(s.email)}</td><td>${fmtDate(s.created_at)}</td>
  </tr>`).join("")}</tbody></table><p class="hint">총 ${students.length}명</p>`;
}

/* ===== 교수 — 샘플 데이터 (2026-08-20 추가)
   앱의 모든 기능(아이디어 수집·탐색, 기획서, 캐릭터, 배경, 사건, 플롯, 글쓰기)을 미리 채워둔 예시
   작품을 목록에서 바로 열 수 있게 한다 — 학생들에게 사용법을 시연할 때 쓰기 위함. 예시 데이터 원본은
   data.js의 SAMPLE_PROJECTS. "열기"를 누를 때마다 깊은 복사본을 새 작품 탭으로 추가한다(원본은 그대로). */
function rSampleData(){
  const c=document.createElement("div"); c.className="card";
  c.innerHTML=`<h2>${ICONS.file} 샘플 데이터</h2>
    <p class="hint">앱의 모든 기능(아이디어 수집·탐색, 기획서, 캐릭터, 배경, 사건, 플롯, 글쓰기)을 미리 채워둔 예시 작품입니다. 학생들에게 사용법을 보여줄 때 활용해보세요. "열기"를 누르면 새 작품 탭으로 추가됩니다(원본은 그대로 남아 있어 여러 번 열 수 있어요).</p>
    <div id="sampleDataList"></div>`;
  app.appendChild(c);
  const list=c.querySelector("#sampleDataList");
  const samples=(typeof SAMPLE_PROJECTS!=="undefined") ? SAMPLE_PROJECTS : [];
  if(!samples.length){
    list.innerHTML='<p class="hint">등록된 샘플이 없습니다.</p>';
    return;
  }
  samples.forEach(s=>{
    const row=document.createElement("div"); row.className="sample-data-row";
    row.innerHTML=`<div class="sample-data-info"><b>${esc(s.label)}</b><p class="hint" style="margin:4px 0 0">${esc(s.desc||"")}</p></div>`;
    const btn=document.createElement("button"); btn.className="btn"; btn.textContent="열기";
    btn.onclick=()=>openSampleProject(s);
    row.appendChild(btn);
    list.appendChild(row);
  });
}
function openSampleProject(sample){
  const obj=JSON.parse(JSON.stringify(sample.data));
  obj.id=uid();
  // 2026-09-02: 샘플 작품은 계정 아이디어 수집과 완전히 분리해서 별도로 동작해야 하므로, 이 작품
  // 자신의 ideaBlocks를 그대로 유지한다(계정 단위 DB.ideaBlocks로 합치지 않음) — isSampleProject 플래그로
  // ideaStore()가 이 작품이 열려 있는 동안은 계정 저장소 대신 이 작품 자신의 목록을 쓰도록 한다.
  obj.isSampleProject=true;
  if(!Array.isArray(obj.ideaBlocks)) obj.ideaBlocks=[];
  DB.projects.push(obj);
  openProjectTab(obj.id); // openIds에 추가 + 전환 + 저장 + refreshProjSelect + render
  forceTab("idea"); render();
}

/* ===== 🎲 RPG 게임 (2026-10-15) =====
   섬 탈출 MUD-TRPG로 들어가는 입구. 학생: 게임이 켜진 내 수업마다 [게임 접속].
   GM 교수: 게임이 켜진 내 수업마다 [GM 화면]. 버튼을 누르면 서버가 1회용 입장권(60초)을 만들고
   게임을 새 창으로 연다(팝업 차단을 피하려고 창을 먼저 열고 주소를 나중에 넣는다). */
function rRpgGame(){
  const c=document.createElement("div");
  const info=rpgGameInfo, list=info.gm ? info.classes.filter(cl=>cl.game_on) : info.classes;
  const meta=cl=>[cl.school_name, cl.section, cl.class_day, cl.class_time, cl.prof_name].filter(Boolean).map(esc).join(" · ");
  c.innerHTML=`<div class="card"><h2>${ICONS.globe} RPG 게임</h2>
    <p class="hint">${info.gm
      ? "게임을 켠 모든 수업이 한 월드를 씁니다. GM 화면 하나에서 월드 전체를 관리하고, 수업은 그 안의 탭으로 나뉩니다. 수업에 게임을 켜고 끄는 것은 [수업 관리]의 수업 카드에서 합니다."
      : "수업에서 함께 하는 텍스트 RPG입니다. 버튼을 누르면 새 창에서 게임이 열립니다."}</p>
    <div class="prof-assign-grid class-rows">${info.gm ? (list.length ? `<div class="assign-folder class-row">
      <div class="assign-folder-top"><span class="assign-folder-title">${ICONS.globe} 월드 GM 화면</span>
        <div class="assign-folder-controls"><button class="btn rpg-go">GM 화면</button></div></div>
      <div class="hint">수업 ${list.length}개: ${list.map(cl=>esc(cl.name)+(cl.section?" "+esc(cl.section):"")).join(" · ")}</div></div>`
      : `<p class="hint">아직 게임을 켠 수업이 없습니다. [수업 관리]에서 수업 카드의 RPG 게임 스위치를 켜 주세요.</p>`)
      : list.length ? list.map(cl=>`<div class="assign-folder class-row">
      <div class="assign-folder-top"><span class="assign-folder-title">${ICONS.book} ${esc(cl.name)}</span>
        <div class="assign-folder-controls"><button class="btn rpg-go" data-id="${cl.id}">게임 접속</button></div></div>
      <div class="hint">${meta(cl)}</div></div>`).join("")
      : `<p class="hint">게임이 열린 수업이 없습니다.</p>`}</div>
    ${info.admin?`<div class="assign-folder class-row"><div class="assign-folder-top"><span class="assign-folder-title">${ICONS.globe} 내 시험 서버 (운영자)</span>
        <div class="assign-folder-controls"><button class="btn rpg-test">시험 서버 열기</button></div></div>
      <div class="hint">수업·GM 지정 없이, 나만의 서버에서 오프닝부터 4페이즈까지 혼자 돌려 봅니다. 학생이 있는 월드와는 따로입니다.</div></div>
    <div class="assign-folder class-row"><div class="assign-folder-top"><span class="assign-folder-title">${ICONS.globe} 게임 편집기 (운영자)</span>
        <div class="assign-folder-controls"><button class="btn rpg-editor">게임 편집기 열기</button></div></div>
      <div class="hint">NPC·퀘스트·대사·아이템·지도 등을 서버에서 고칩니다. PC의 게임 편집기와 같은 화면이고, [게임에 반영]하면 게임에 바로 들어갑니다. 처음 켤 때 1~2분 걸립니다.</div></div>`:""}
    <p class="hint" id="rpgMsg"></p></div>`;
  app.appendChild(c);
  // (2026-11-09) 서버 게임 편집기: 1회용 입장권을 받아 편집기를 새 창으로 연다 (운영자만)
  const eb=c.querySelector(".rpg-editor");
  if(eb) eb.onclick=async ()=>{
    const msg=c.querySelector("#rpgMsg");
    const w=window.open("about:blank","_blank");
    eb.disabled=true; msg.textContent="입장권을 받는 중…";
    const r=await apiFetch("game", {method:"POST", body:JSON.stringify({mode:"ticket", editor:true})});
    eb.disabled=false;
    if(r.ok && r.body && r.body.url){ msg.textContent=""; if(w) w.location.href=r.body.url; else location.href=r.body.url; }
    else { if(w) w.close(); msg.textContent=(r.body&&r.body.error)||"게임 편집기를 열지 못했습니다."; }
  };
  const tb=c.querySelector(".rpg-test");
  if(tb) tb.onclick=async ()=>{
    const msg=c.querySelector("#rpgMsg");
    const w=window.open("about:blank","_blank");
    tb.disabled=true; msg.textContent="입장권을 받는 중…";
    const r=await apiFetch("game", {method:"POST", body:JSON.stringify({mode:"ticket", admin:true})});
    tb.disabled=false;
    if(r.ok && r.body && r.body.url){ msg.textContent=""; if(w) w.location.href=r.body.url; else location.href=r.body.url; }
    else { if(w) w.close(); msg.textContent=(r.body&&r.body.error)||"시험 서버에 들어가지 못했습니다."; }
  };
  c.querySelectorAll(".rpg-go").forEach(btn=>{
    btn.onclick=async ()=>{
      const msg=c.querySelector("#rpgMsg");
      const w=window.open("about:blank","_blank");
      btn.disabled=true; msg.textContent="입장권을 받는 중…";
      // GM 화면(월드 하나)은 수업을 고르지 않는다: 서버가 게임을 켠 내 수업 하나로 입장권을 만든다
      const r=await apiFetch("game", {method:"POST", body:JSON.stringify(btn.dataset.id ? {mode:"ticket", classId:Number(btn.dataset.id)} : {mode:"ticket"})});
      btn.disabled=false;
      if(r.ok && r.body && r.body.url){ msg.textContent=""; if(w) w.location.href=r.body.url; else location.href=r.body.url; }
      else { if(w) w.close(); msg.textContent=(r.body&&r.body.error)||"게임에 들어가지 못했습니다."; }
    };
  });
}

/* ===== 교수 — 수업 관리 (2026-08-24: 기존 "과제 관리" 페이지를 이 페이지가 흡수함) =====
   팝업이 아니라 이 탭 안에서 화면만 바뀐다:
   수업 목록 → (수업 클릭) 수업 상세(과제 관리/수강 학생 탭) → (과제 관리 탭에서 폴더 클릭) 제출함
   → (제출물 클릭) 첨삭 화면.
   profClassId/profAssignFolderId/profReviewId 상태값으로 어느 화면을 보여줄지 결정한다
   (뒤로가기 버튼이 각각 null로 리셋). 교수가 여러 과목을 진행할 때 "수업"으로 학생을 나누고,
   과제를 특정 수업에 연결해 그 수업 수강생에게만 공개할 수 있다. 수업에 연결하지 않은 과제(과거
   과제 포함)는 "전체 학생 (수업 미지정)" 항목에서 예전처럼 모든 등록 학생에게 공개된다. */
function rProfClasses(){
  if(profReviewId){ rProfSubmissionReview(profReviewId, profReviewVersion); return; }
  if(profAssignFolderId){ rProfAssignmentFolder(profAssignFolderId); return; }
  if(profClassId!=null){ rProfClassDetail(profClassId); return; }
  const c=document.createElement("div");
  c.innerHTML=`<div class="card"><h2>${ICONS.book} 수업 관리</h2>
    <p class="hint">과목별로 수업을 만들어 학생을 나누고, 수업마다 따로 과제를 낼 수 있습니다. 학생은 자신이 속한 수업의 과제만 보게 됩니다. 수업에 넣지 않은 과제는 위의 [수업 미지정 과제] 버튼에서 관리하며 모든 등록 학생에게 공개됩니다. 내 코드로 가입한 전체 학생 명단은 [전체 학생 명단] 버튼에서 볼 수 있습니다. 수업 목록은 왼쪽 손잡이(⠿)를 잡아 끌어 순서를 바꿀 수 있습니다.</p>
    <div class="assign-folder-actions">
      <button class="btn" id="profNewClassBtn">${ICONS.plus} 수업 만들기</button>
      <button class="btn ghost" id="profRosterBtn">${ICONS.user} 전체 학생 명단</button>
      <button class="btn ghost" id="profUnassignedBtn">${ICONS.book} 수업 미지정 과제</button>
    </div>
    <div id="profClassWrap" class="prof-assign-grid class-rows"><p class="hint">불러오는 중…</p></div>
  </div>`;
  app.appendChild(c);
  c.querySelector("#profNewClassBtn").onclick=openNewClassModal;
  /* 2026-09-14: "전체 학생 명단"·"수업 미지정 과제"는 목록 카드가 아니라 상단 버튼으로 옮김 */
  c.querySelector("#profRosterBtn").onclick=()=>{ profClassId="roster"; profClassTab="assignments"; render(); };
  c.querySelector("#profUnassignedBtn").onclick=()=>{ profClassId="none"; profClassTab="assignments"; render(); };
  renderProfClassList();
}
async function renderProfClassList(){
  const wrap=document.getElementById("profClassWrap"); if(!wrap) return;
  const res=await apiFetch("professor-classes");
  if(!wrap.isConnected) return;
  if(!res.ok || !res.body){ wrap.innerHTML=`<p class="hint">불러오지 못했습니다.</p>`; return; }
  const classes=res.body.classes||[], unassignedCount=res.body.unassignedCount||0;
  /* 2026-10-15: RPG 게임 GM 교수면 수업마다 게임 켜짐 여부를 함께 불러온다 */
  const gameRes=await apiFetch("game");
  if(!wrap.isConnected) return;
  const gameGm=!!(gameRes.ok && gameRes.body && gameRes.body.gm);
  const gameOn=new Set(gameGm ? (gameRes.body.classes||[]).filter(g=>g.game_on).map(g=>g.id) : []);
  /* 수업 미지정 과제 건수는 상단 버튼 라벨에 표시 (2026-09-14: 목록 카드에서 버튼으로 이동) */
  const unBtn=document.getElementById("profUnassignedBtn");
  if(unBtn) unBtn.innerHTML=`${ICONS.book} 수업 미지정 과제 (${unassignedCount})`;
  let html=classes.map(cl=>`<div class="assign-folder class-row" data-class="${cl.id}" data-id="${cl.id}">
    <div class="assign-folder-top">
      <span class="assign-folder-title"><span class="class-row-handle" title="드래그해서 순서 변경">${ICONS.grip}</span>${ICONS.book} ${esc(cl.name)}</span>
      <div class="assign-folder-controls">
        <button type="button" class="assign-folder-edit" data-id="${cl.id}" title="수업 정보 수정">${ICONS.edit}</button>
        ${cl.code?`<button type="button" class="assign-folder-code-big" data-name="${esc(cl.name)}" data-code="${esc(cl.code)}" title="등록 코드 크게 보기">${ICONS.search}</button>`:""}
        <button type="button" class="assign-folder-del" data-id="${cl.id}" title="수업 삭제">${ICONS.trash}</button>
      </div>
    </div>
    <div class="hint">${[classMetaLine(cl,true),`수강생 ${cl.student_count}명`,`과제 ${cl.assignment_count}건`].filter(Boolean).join(" · ")}${cl.code?` · 등록 코드 <b>${esc(cl.code)}</b>`:""}</div>
    ${gameGm?`<label class="class-game-switch" title="켜면 이 수업 학생들에게 [RPG 게임] 메뉴가 보입니다"><input type="checkbox" class="class-game-chk" data-id="${cl.id}" ${gameOn.has(cl.id)?"checked":""}> RPG 게임</label>`:""}
  </div>`).join("");
  wrap.innerHTML=html||`<p class="hint">아직 만든 수업이 없습니다. [수업 만들기]로 첫 수업을 만들어 보세요.</p>`;
  wrap.querySelectorAll(".assign-folder-edit").forEach(btn=>{
    btn.onclick=(e)=>{ e.stopPropagation(); openEditClassModal(classes.find(cl=>cl.id===Number(btn.dataset.id))); };
  });
  wrap.querySelectorAll(".assign-folder-code-big").forEach(btn=>{
    btn.onclick=(e)=>{ e.stopPropagation(); openClassCodeBigModal(btn.dataset.name, btn.dataset.code); };
  });
  wrap.querySelectorAll(".assign-folder-del").forEach(btn=>{
    btn.onclick=async (e)=>{
      e.stopPropagation();
      const id=Number(btn.dataset.id);
      const item=classes.find(cl=>cl.id===id);
      const warn=(item&&(item.assignment_count||item.student_count))?`\n\n등록된 수강생 배정과 과제(제출물 포함)도 모두 함께 영구 삭제됩니다.`:"";
      if(!confirm(`'${(item&&item.name)||"이 수업"}'을 삭제할까요?${warn}`)) return;
      btn.disabled=true;
      const r=await apiFetch("professor-class?id="+id, {method:"DELETE"});
      if(!r.ok){ alert((r.body&&r.body.error)||"삭제에 실패했습니다."); btn.disabled=false; return; }
      renderProfClassList();
    };
  });
  wrap.querySelectorAll(".class-game-switch").forEach(lb=>{ lb.onclick=e=>e.stopPropagation(); });
  wrap.querySelectorAll(".class-game-chk").forEach(chk=>{
    chk.onchange=async ()=>{
      const on=chk.checked; chk.disabled=true;
      const r=await apiFetch("game", {method:"POST", body:JSON.stringify({mode:"toggleClass", classId:Number(chk.dataset.id), on})});
      chk.disabled=false;
      if(!r.ok){ alert((r.body&&r.body.error)||"변경에 실패했습니다."); chk.checked=!on; return; }
      refreshRpgNav();
    };
  });
  wrap.querySelectorAll(".assign-folder").forEach(el=>{
    el.onclick=()=>{
      const key=el.dataset.class;
      profClassId=(key==="none"||key==="roster")?key:Number(key);
      profClassTab="assignments"; render();
    };
  });
  bindClassRowDnd(wrap);
}
/* ===== 수업 목록 순서 바꾸기 (2026-09-14) =====
   한 줄에 하나씩 놓인 수업 카드를 왼쪽 손잡이로 잡아 끌면 순서가 바뀌고, 그 순서를 서버
   (classes.sort_order)에 저장해 다른 기기에서도 같은 순서로 보이게 한다.
   앱의 다른 드래그(플롯 섹션 등)와 같은 방식: 손잡이 mousedown에서만 draggable=true. */
let classRowDropHandled=false;
function bindClassRowDnd(wrap){
  wrap.querySelectorAll(".class-row-handle").forEach(h=>{
    const row=h.closest(".class-row"); if(!row) return;
    h.onclick=e=>e.stopPropagation();                       // 손잡이 클릭으로 수업이 열리지 않게
    h.addEventListener("mousedown", ()=>{ row.draggable=true; });
  });
  wrap.querySelectorAll(".class-row").forEach(row=>{
    row.addEventListener("dragstart", e=>{
      if(!row.draggable) return;
      classRowDropHandled=false;
      e.dataTransfer.effectAllowed="move";
      setTimeout(()=>row.classList.add("class-dragging"),0);
    });
    row.addEventListener("dragend", ()=>{
      row.draggable=false; row.classList.remove("class-dragging");
      if(!classRowDropHandled && wrap.isConnected) commitClassOrder(wrap);
    });
  });
  if(wrap.dataset.dndBound) return;                          // 목록만 다시 그릴 때 중복 등록 방지
  wrap.dataset.dndBound="1";
  wrap.addEventListener("dragover", e=>{
    const dragging=wrap.querySelector(".class-row.class-dragging"); if(!dragging) return;
    e.preventDefault();
    const after=getDragAfterEl(wrap, e.clientY, ".class-row:not(.class-dragging)");
    if(after==null) wrap.appendChild(dragging); else wrap.insertBefore(dragging, after);
  });
  wrap.addEventListener("drop", e=>{
    if(!wrap.querySelector(".class-row.class-dragging")) return;
    e.preventDefault(); commitClassOrder(wrap);
  });
}
async function commitClassOrder(wrap){
  classRowDropHandled=true;
  const order=[...wrap.querySelectorAll(".class-row")].map(el=>Number(el.dataset.id)).filter(Boolean);
  if(!order.length) return;
  const r=await apiFetch("professor-classes", {method:"PUT", body:JSON.stringify({order})});
  if(!r.ok){ alert((r.body&&r.body.error)||"순서를 저장하지 못했습니다."); renderProfClassList(); }
}
/* 수업 목록/상세에 보여줄 "OO대학교 · 2분반 · 화요일 14:00~16:50" 형태의 부가정보 한 줄
   (2026-09-01 (2): 수업명과 별개로 학교이름/분반/요일/시간을 입력할 수 있게 하며 추가)
   2026-09-14: 수업 목록에서는 tagSchool=true로 불러 학교 이름만 태그(알약 모양)로 도드라지게 표시한다. */
function classMetaLine(cl, tagSchool){
  if(!cl) return "";
  const day=cl.class_day?`${cl.class_day}요일`:"";
  const dayTime=[day, cl.class_time].filter(Boolean).join(" ");
  const rest=[cl.section?`${cl.section}분반`:"", dayTime].filter(Boolean).map(esc).join(" · ");
  if(!cl.school_name) return rest;
  if(!tagSchool) return [esc(cl.school_name), rest].filter(Boolean).join(" · ");
  return [`<span class="class-tag">${esc(cl.school_name)}</span>`, rest].filter(Boolean).join(" ");
}
const CLASS_DAY_OPTS=["월","화","수","목","금","토","일"];
/* 수업 만들기/수정 모달에 공통으로 쓰는 학교이름·분반·요일·시간 입력 필드 (수업명과 별개 항목) */
function classDetailFieldsHtml(v){
  v=v||{};
  return `<label>학교이름</label><input type="text" id="classFieldSchool" placeholder="예: OO대학교" value="${esc(v.school_name||"")}">
    <div class="row"><div><label>분반</label><input type="text" id="classFieldSection" placeholder="예: 2분반" value="${esc(v.section||"")}"></div>
    <div><label>수업 요일</label><select id="classFieldDay"><option value="">선택 안 함</option>${CLASS_DAY_OPTS.map(d=>`<option value="${d}" ${v.class_day===d?"selected":""}>${d}요일</option>`).join("")}</select></div></div>
    <label>수업 시간</label><input type="text" id="classFieldTime" placeholder="예: 14:00~16:50" value="${esc(v.class_time||"")}">`;
}
function readClassDetailFields(box){
  return {
    school: box.querySelector("#classFieldSchool").value.trim(),
    section: box.querySelector("#classFieldSection").value.trim(),
    day: box.querySelector("#classFieldDay").value,
    time: box.querySelector("#classFieldTime").value.trim(),
  };
}
function openNewClassModal(){
  const overlay=document.createElement("div"); overlay.className="plot-modal-overlay";
  overlay.onclick=e=>{ if(e.target===overlay) document.body.removeChild(overlay); };
  const box=document.createElement("div"); box.className="plot-modal";
  const top=document.createElement("div"); top.className="plot-picker-top";
  const ttl=document.createElement("span"); ttl.className="plot-picker-title"; ttl.textContent="수업 만들기";
  top.append(ttl, iconBtn(ICONS.close,"닫기",()=>document.body.removeChild(overlay)));
  box.appendChild(top);
  box.insertAdjacentHTML("beforeend",
    `<label>수업명</label><input type="text" id="newClassName" placeholder="예: 스토리텔링 기초 2026-2">
     ${classDetailFieldsHtml()}
     <button class="btn" id="newClassSaveBtn" style="margin-top:14px;width:100%">만들기</button>`);
  overlay.appendChild(box); document.body.appendChild(overlay);
  const input=box.querySelector("#newClassName"); input.focus();
  box.querySelector("#newClassSaveBtn").onclick=async ()=>{
    const name=input.value.trim();
    if(!name){ alert("수업명을 입력해주세요."); return; }
    const fields=readClassDetailFields(box);
    const r=await apiFetch("professor-classes", {method:"POST", body:JSON.stringify({name, ...fields})});
    if(r.ok){ if(overlay.isConnected) document.body.removeChild(overlay); renderProfClassList(); }
    else alert((r.body&&r.body.error)||"만들기에 실패했습니다.");
  };
}
/* 수업 이름·학교이름·분반·요일·시간을 함께 수정하는 모달 (수업 목록의 연필 아이콘, 수업 상세 제목 옆에서 연다) */
function openEditClassModal(cls){
  if(!cls) return;
  const overlay=document.createElement("div"); overlay.className="plot-modal-overlay";
  overlay.onclick=e=>{ if(e.target===overlay) document.body.removeChild(overlay); };
  const box=document.createElement("div"); box.className="plot-modal";
  const top=document.createElement("div"); top.className="plot-picker-top";
  const ttl=document.createElement("span"); ttl.className="plot-picker-title"; ttl.textContent="수업 정보 수정";
  top.append(ttl, iconBtn(ICONS.close,"닫기",()=>document.body.removeChild(overlay)));
  box.appendChild(top);
  box.insertAdjacentHTML("beforeend",
    `<label>수업명</label><input type="text" id="newClassName" value="${esc(cls.name||"")}">
     ${classDetailFieldsHtml(cls)}
     <button class="btn" id="newClassSaveBtn" style="margin-top:14px;width:100%">저장</button>`);
  overlay.appendChild(box); document.body.appendChild(overlay);
  const input=box.querySelector("#newClassName"); input.focus();
  box.querySelector("#newClassSaveBtn").onclick=async ()=>{
    const name=input.value.trim();
    if(!name){ alert("수업명을 입력해주세요."); return; }
    const fields=readClassDetailFields(box);
    const r=await apiFetch("professor-class", {method:"POST", body:JSON.stringify({id:cls.id, name, ...fields})});
    if(r.ok){
      if(overlay.isConnected) document.body.removeChild(overlay);
      renderProfClassList();
      if(profClassId===cls.id) render();
    } else alert((r.body&&r.body.error)||"저장에 실패했습니다.");
  };
}
/* 수업 등록 코드를 화면 가득 크게 띄우는 팝업 — 강의실에서 학생들에게 보여줄 때 사용.
   ESC/바깥 클릭/닫기 버튼으로 닫을 수 있다. */
function openClassCodeBigModal(name, code){
  const overlay=document.createElement("div"); overlay.className="plot-modal-overlay class-code-big-overlay";
  const close=()=>{ if(overlay.isConnected) document.body.removeChild(overlay); document.removeEventListener("keydown", onKey); };
  overlay.onclick=e=>{ if(e.target===overlay) close(); };
  const onKey=e=>{ if(e.key==="Escape") close(); };
  document.addEventListener("keydown", onKey);
  const box=document.createElement("div"); box.className="class-code-big-box";
  box.innerHTML=`<button type="button" class="btn ghost sm class-code-big-close">${ICONS.close} 닫기</button>
    <div class="class-code-big-name">${esc(name||"")}</div>
    <div class="class-code-big-code">${esc(code||"")}</div>
    <div class="class-code-big-hint">이 코드로 [계정] → [등록 코드]에서 등록하세요</div>`;
  box.querySelector(".class-code-big-close").onclick=close;
  overlay.appendChild(box); document.body.appendChild(overlay);
}
/* 수업 상세 화면 — "과제 관리"/"수강 학생" 두 탭.
   classId==="none"이면 수업 미지정 과제함(탭 없이 과제만), classId==="roster"이면 전체 학생 명단
   (2026-08-24: 예전 독립 "학생 관리" 탭이 여기로 흡수됨, 탭 없이 명단만). */
async function rProfClassDetail(classId){
  const c=document.createElement("div"); c.className="card";
  const isNone=classId==="none";
  const isRoster=classId==="roster";
  const plainTitle=isRoster?"전체 학생 명단":(isNone?"수업 미지정 과제":null);
  c.innerHTML=`<div class="assign-folder-actions">
      <button class="btn ghost sm" id="classBackBtn">${ICONS.close} 수업 목록으로</button>
    </div>
    <h2 id="classDetailTitle">${ICONS.book} ${plainTitle||"불러오는 중…"}</h2>
    ${plainTitle?"":`<div class="auth-tabs class-tabs">
      <button type="button" class="auth-tab class-tab-btn" data-tab="notices">${ICONS.chat} 공지</button>
      <button type="button" class="auth-tab class-tab-btn" data-tab="assignments">${ICONS.book} 과제 관리</button>
      <button type="button" class="auth-tab class-tab-btn" data-tab="students">${ICONS.user} 수강 학생</button>
    </div>`}
    <div id="classDetailBody"></div>`;
  app.appendChild(c);
  c.querySelector("#classBackBtn").onclick=()=>{ profClassId=null; render(); };

  if(isRoster){
    renderProfRosterView(document.getElementById("classDetailBody"));
    return;
  }
  if(isNone){
    renderClassAssignmentsTab(document.getElementById("classDetailBody"), "none");
    return;
  }

  const res=await apiFetch("professor-class?id="+classId);
  if(!c.isConnected) return;
  const titleEl=document.getElementById("classDetailTitle");
  if(!res.ok || !res.body){ if(titleEl) titleEl.textContent="불러오지 못했습니다"; return; }
  const cls=res.body.class;
  const metaLine=classMetaLine(cls);
  if(titleEl) titleEl.innerHTML=`${ICONS.book} ${esc(cls.name)}${metaLine?` <span class="hint" style="font-weight:400">· ${metaLine}</span>`:""}${cls.code?` <span class="hint" style="font-weight:400">· 등록 코드 ${esc(cls.code)}</span> <button type="button" class="btn ghost sm" id="classCodeBigBtn">코드 크게 보기</button>`:""} <button type="button" class="btn ghost sm" id="classEditBtn">${ICONS.edit} 정보 수정</button>`;
  const bigBtn=document.getElementById("classCodeBigBtn");
  if(bigBtn) bigBtn.onclick=()=>openClassCodeBigModal(cls.name, cls.code);
  const editBtn=document.getElementById("classEditBtn");
  if(editBtn) editBtn.onclick=()=>openEditClassModal(cls);

  c.querySelectorAll(".class-tab-btn").forEach(btn=>{
    btn.classList.toggle("active", btn.dataset.tab===profClassTab);
    btn.onclick=()=>{ profClassTab=btn.dataset.tab; render(); };
  });

  const body=document.getElementById("classDetailBody"); if(!body) return;
  if(profClassTab==="students") renderClassStudentsTab(body, classId, res.body);
  else if(profClassTab==="notices") renderClassNoticesTab(body, classId);
  else renderClassAssignmentsTab(body, classId);
}
/* 수업 상세 — "수강 학생" 탭: 현재 수강생 명단(제외 가능) + 추가 가능한(내 코드로 등록됐지만 이
   수업엔 없는) 학생을 고르는 모달 */
function renderClassStudentsTab(container, classId, data){
  const enrolled=data.enrolled||[], available=data.available||[];
  container.innerHTML=`<p class="hint">이 수업에 추가된 학생만 이 수업의 과제를 볼 수 있습니다. 먼저 학생이 [전체 학생 명단]에 나오도록(내 코드로 가입) 해야 여기서 고를 수 있습니다.</p>
    <button class="btn" id="classAddStudentBtn" style="margin-bottom:8px">${ICONS.plus} 수강생 추가</button>
    <div id="classStudentListWrap">${enrolled.length?`<table class="admin-table"><thead><tr>
      <th>학교</th><th>이름</th><th>아이디</th><th>이메일</th><th></th>
    </tr></thead><tbody>${enrolled.map(s=>`<tr>
      <td>${esc(s.school)}</td><td>${esc(s.name)}</td><td>${esc(s.username)}</td><td>${esc(s.email)}</td>
      <td><button type="button" class="btn ghost sm class-student-remove" data-id="${s.id}">제외</button></td>
    </tr>`).join("")}</tbody></table><p class="hint">총 ${enrolled.length}명</p>`:`<p class="hint">아직 수강생이 없습니다.</p>`}</div>`;
  container.querySelector("#classAddStudentBtn").onclick=()=>openAddClassStudentModal(classId, available);
  container.querySelectorAll(".class-student-remove").forEach(btn=>{
    btn.onclick=async ()=>{
      if(!confirm("이 학생을 수업에서 제외할까요? (학생 계정 자체는 삭제되지 않습니다)")) return;
      btn.disabled=true;
      const r=await apiFetch("professor-class-students?classId="+classId+"&studentId="+btn.dataset.id, {method:"DELETE"});
      if(!r.ok){ alert((r.body&&r.body.error)||"제외에 실패했습니다."); btn.disabled=false; return; }
      render();
    };
  });
}
function openAddClassStudentModal(classId, available){
  if(!available.length){ alert("추가할 수 있는 학생이 없습니다. 먼저 학생이 [전체 학생 명단]에 나오도록(내 코드로 가입) 해주세요."); return; }
  const overlay=document.createElement("div"); overlay.className="plot-modal-overlay";
  overlay.onclick=e=>{ if(e.target===overlay) document.body.removeChild(overlay); };
  const box=document.createElement("div"); box.className="plot-modal";
  const top=document.createElement("div"); top.className="plot-picker-top";
  const ttl=document.createElement("span"); ttl.className="plot-picker-title"; ttl.textContent="수강생 추가";
  top.append(ttl, iconBtn(ICONS.close,"닫기",()=>document.body.removeChild(overlay)));
  box.appendChild(top);
  box.insertAdjacentHTML("beforeend", `<div class="class-add-list">${available.map(s=>`
    <label class="class-add-row"><input type="checkbox" value="${s.id}"> ${esc(s.name)} <span class="hint">(${esc(s.username)})</span></label>
  `).join("")}</div>
  <button class="btn" id="classAddSaveBtn" style="margin-top:14px;width:100%">추가</button>`);
  overlay.appendChild(box); document.body.appendChild(overlay);
  box.querySelector("#classAddSaveBtn").onclick=async ()=>{
    const ids=[...box.querySelectorAll('input[type="checkbox"]:checked')].map(i=>Number(i.value));
    if(!ids.length){ alert("추가할 학생을 선택해주세요."); return; }
    const r=await apiFetch("professor-class-students", {method:"POST", body:JSON.stringify({classId, studentIds:ids})});
    if(r.ok){ if(overlay.isConnected) document.body.removeChild(overlay); render(); }
    else alert((r.body&&r.body.error)||"추가에 실패했습니다.");
  };
}
/* ===== 수업 공지 · 교수 자료실 (2026-10-31) =====
   - 교수 [자료실] 탭(rProfMaterials): 교수 계정에 묶인 자료. 수업마다 "공유"를 걸면 그 수업 학생이 받는다.
     3/1·9/1 정기 초기화 대상이 아니라 학기가 바뀌어도 남는다(서버 materials.js 설명 참고).
   - 수업 상세 [공지] 탭(renderClassNoticesTab): 일반 공지와 과제 공지(공개 수업마다 과제 폴더 여러 개 연결 가능)를 한 목록에.
     자료실 자료를 첨부할 수 있다.
   - [수업 공지] 탭(rClassBoard): 학생은 내가 등록된 수업을 골라 공지와 공유 자료를 본다(열면 읽음 처리).
     교수는 내 수업을 골라 같은 화면에서 공지를 보고 쓴다(2026-11-01, 수업 상세 [공지] 탭과 같은 화면).
   자료 내려받기는 로그인 토큰이 필요해서(<a href>로는 헤더를 못 붙인다) fetch → blob으로 저장한다. */
const MATERIAL_MAX_MB=30;        /* 서버 materials.js MATERIAL_MAX_MB와 같은 값 */
const BOARD_CLASS_KEY="storyhelper_board_class";
let boardClassId=null;           /* 학생 [수업 공지]에서 고른 수업 id */
try{ boardClassId=Number(localStorage.getItem(BOARD_CLASS_KEY))||null; }catch(e){}

function pickFiles(multiple){
  return new Promise(resolve=>{
    const inp=document.createElement("input"); inp.type="file"; inp.multiple=!!multiple;
    inp.onchange=()=>resolve([...inp.files]);
    inp.click();
  });
}
async function uploadMaterial(file){
  if(file.size>MATERIAL_MAX_MB*1024*1024) return {error:`${file.name} — ${fileSizeText(file.size)} (자료는 파일 하나당 ${MATERIAL_MAX_MB}MB까지)`};
  const token=getToken(); if(!token) return {error:"로그인이 필요합니다."};
  try{
    const r=await fetch("/api/materials?name="+encodeURIComponent(file.name),
      {method:"POST", headers:{"Authorization":"Bearer "+token, "Content-Type":"application/octet-stream"}, body:file});
    const j=await r.json().catch(()=>null);
    if(!r.ok || !j || !j.material) return {error:`${file.name} — ${(j&&j.error)||"올리지 못했습니다."}`};
    return {material:j.material};
  }catch(e){ return {error:`${file.name} — 서버에 연결할 수 없습니다.`}; }
}
/* 여러 파일을 차례로 올린다. 버튼에 진행 상황을 보여주고, 실패한 파일은 한 번에 알린다 */
async function uploadMaterials(files, btn){
  const label=btn?btn.innerHTML:"";
  const done=[], errs=[];
  for(let i=0;i<files.length;i++){
    if(btn) btn.textContent=`올리는 중… (${i+1}/${files.length})`;
    const r=await uploadMaterial(files[i]);
    if(r.material) done.push(r.material); else errs.push(r.error);
  }
  if(btn) btn.innerHTML=label;
  if(errs.length) alert("다음 파일은 올리지 못했습니다.\n\n"+errs.join("\n"));
  return done;
}
async function downloadMaterial(m, btn){
  const token=getToken(); if(!token){ alert("로그인이 필요합니다."); return; }
  if(btn) btn.disabled=true;
  try{
    const r=await fetch("/api/material-file?id="+m.id, {headers:{"Authorization":"Bearer "+token}});
    if(!r.ok){ const j=await r.json().catch(()=>null); alert((j&&j.error)||"내려받지 못했습니다."); return; }
    const url=URL.createObjectURL(await r.blob());
    const a=document.createElement("a"); a.href=url; a.download=m.file_name||"자료";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url), 10000);
  }catch(e){ alert("서버에 연결할 수 없습니다."); }
  finally{ if(btn) btn.disabled=false; }
}
function materialChipHtml(m){
  return `<button type="button" class="material-chip" data-mat="${m.id}" title="내려받기">${ICONS.download} ${esc(m.title)}
    <span class="material-chip-meta">${esc(fileExtOf(m.file_name).toUpperCase())} · ${fileSizeText(m.size)}</span></button>`;
}
function bindMaterialChips(root, list){
  const byId={}; (list||[]).forEach(m=>{ byId[m.id]=m; });
  root.querySelectorAll(".material-chip").forEach(b=>{
    b.onclick=()=>{ const m=byId[b.dataset.mat]; if(m) downloadMaterial(m, b); };
  });
}
/* 공지 본문 — esc()로 감싼 뒤(줄바꿈은 <br>) 주소만 링크로 바꾼다 */
function linkifyEscaped(html){
  return html.replace(/(https?:\/\/[^\s<]+)/g, u=>`<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);
}
/* 2026-12-09: 공지 본문 이미지 — 본문에 [이미지:KEY] 줄로 들어가고(KEY는 /api/storyboard-image에 올린 R2 key),
   보여줄 때 그 자리에 그림을 그린다. 누르면 크게 보기 창이 열린다. */
const NOTICE_IMG_RE=/\[이미지:(\d+\/[0-9a-f-]{36}\.(?:jpg|png))\]/g;
function noticeBodyHtml(body){
  return linkifyEscaped(esc(body)).replace(NOTICE_IMG_RE,
    (m,k)=>`<img class="notice-img" src="${sbImgUrl(k)}" data-key="${esc(k)}" alt="공지 이미지" loading="lazy">`);
}
function bindNoticeImages(root){
  root.querySelectorAll(".notice-img").forEach(i=>{ i.onclick=()=>openStoryboardImageViewer("공지 이미지", i.dataset.key); });
}
/* 고른(또는 붙여넣은) 그림을 줄여서(최대 1400px · 700KB JPEG) 올리고 key 목록을 돌려준다 */
async function uploadNoticeImages(files){
  const keys=[];
  for(const f of files){
    if(!f || !/^image\//.test(f.type)) continue;
    const url=URL.createObjectURL(f);
    try{
      const img=await new Promise((res,rej)=>{ const im=new Image(); im.onload=()=>res(im); im.onerror=rej; im.src=url; });
      const blob=await new Promise(res=>compressImageToLimit(img, 700*1024, res));
      const key=blob ? await uploadStoryboardBlob(blob) : null;
      if(key) keys.push(key); else alert(`'${f.name||"이미지"}'를 올리지 못했습니다.`);
    }catch(e){ alert(`'${f.name||"이미지"}'는 열 수 없는 이미지입니다.`); }
    finally{ URL.revokeObjectURL(url); }
  }
  return keys;
}
function classLabel(cl){ return cl.name+(cl.section?` (${cl.section})`:""); }

/* ----- 교수 [자료실] ----- */
function rProfMaterials(){
  const c=document.createElement("div"); c.className="card";
  c.innerHTML=`<h2>${ICONS.file} 자료실</h2>
    <p class="hint">수업 시간에 쓸 자료를 올려두고 [공유 수업]에서 수업을 고르면 그 수업 학생들이 [수업 공지] 메뉴에서 내려받을 수 있습니다. 수업 공지를 쓸 때 첨부할 수도 있습니다.
    자료실의 파일은 <b>매년 3월 1일·9월 1일 서버 초기화 때도 지워지지 않습니다</b> — 새 학기에는 새 수업에 공유만 다시 걸어 주세요. (파일 하나당 ${MATERIAL_MAX_MB}MB까지)</p>
    <div class="assign-folder-actions"><button class="btn" id="matUploadBtn">${ICONS.upload} 자료 올리기</button></div>
    <div id="matListWrap"><p class="hint">불러오는 중…</p></div>`;
  app.appendChild(c);
  const up=c.querySelector("#matUploadBtn");
  up.onclick=async ()=>{
    if(up.disabled) return;
    const files=await pickFiles(true); if(!files.length) return;
    up.disabled=true;
    await uploadMaterials(files, up);
    up.disabled=false;
    renderProfMaterialList();
  };
  renderProfMaterialList();
}
async function renderProfMaterialList(){
  const wrap=document.getElementById("matListWrap"); if(!wrap) return;
  const [res, cres]=await Promise.all([apiFetch("materials"), apiFetch("professor-classes")]);
  if(!wrap.isConnected) return;
  if(!res.ok || !res.body){ wrap.innerHTML=`<p class="hint">${esc((res.body&&res.body.error)||"불러오지 못했습니다.")}</p>`; return; }
  const list=res.body.materials||[], classes=(cres.ok && cres.body && cres.body.classes)||[];
  const cname={}; classes.forEach(cl=>{ cname[cl.id]=classLabel(cl); });
  if(!list.length){ wrap.innerHTML=`<p class="hint">아직 올린 자료가 없습니다. [자료 올리기]로 첫 자료를 올려 보세요.</p>`; return; }
  wrap.innerHTML=`<div class="material-table-wrap"><table class="admin-table material-table"><thead><tr>
      <th>제목</th><th>파일</th><th>올린 날짜</th><th>공유 수업</th><th></th>
    </tr></thead><tbody>${list.map(m=>{
      const tags=m.classIds.filter(id=>cname[id]).map(id=>`<span class="material-class-tag">${esc(cname[id])}</span>`).join("");
      return `<tr data-id="${m.id}">
        <td class="material-title">${esc(m.title)}</td>
        <td class="hint">${esc(m.file_name)}<br>${fileSizeText(m.size)}</td>
        <td>${fmtDate(m.created_at)}</td>
        <td>${tags||`<span class="hint">공유 안 함</span>`}</td>
        <td class="material-actions">
          <button type="button" class="btn ghost sm" data-act="share">${ICONS.group} 공유 수업</button>
          <button type="button" class="btn ghost sm" data-act="rename" title="제목 바꾸기">${ICONS.edit}</button>
          <button type="button" class="btn ghost sm" data-act="down" title="내려받기">${ICONS.download}</button>
          <button type="button" class="btn ghost sm" data-act="del" title="삭제">${ICONS.trash}</button>
        </td></tr>`;
    }).join("")}</tbody></table></div>
    <p class="hint">총 ${list.length}개 · ${fileSizeText(list.reduce((n,m)=>n+(m.size||0),0))}</p>`;
  wrap.querySelectorAll("tr[data-id]").forEach(tr=>{
    const m=list.find(x=>x.id===Number(tr.dataset.id)); if(!m) return;
    tr.querySelector('[data-act="share"]').onclick=()=>openMaterialShareModal(m, classes);
    tr.querySelector('[data-act="down"]').onclick=e=>downloadMaterial(m, e.currentTarget);
    tr.querySelector('[data-act="rename"]').onclick=async ()=>{
      const t=prompt("자료 제목", m.title); if(t==null) return;
      if(!t.trim()){ alert("제목을 입력해주세요."); return; }
      const r=await apiFetch("materials", {method:"PUT", body:JSON.stringify({id:m.id, title:t.trim()})});
      if(r.ok) renderProfMaterialList(); else alert((r.body&&r.body.error)||"저장에 실패했습니다.");
    };
    tr.querySelector('[data-act="del"]').onclick=async ()=>{
      if(!confirm(`'${m.title}' 자료를 삭제할까요?\n공유한 수업과 이 자료를 첨부한 공지에서도 사라집니다.`)) return;
      const r=await apiFetch("materials?id="+m.id, {method:"DELETE"});
      if(r.ok) renderProfMaterialList(); else alert((r.body&&r.body.error)||"삭제에 실패했습니다.");
    };
  });
}
function openMaterialShareModal(m, classes){
  if(!classes.length){ alert("먼저 [수업 관리]에서 수업을 만들어 주세요."); return; }
  const overlay=document.createElement("div"); overlay.className="plot-modal-overlay";
  const close=()=>{ if(overlay.isConnected) document.body.removeChild(overlay); };
  overlay.onclick=e=>{ if(e.target===overlay) close(); };
  const box=document.createElement("div"); box.className="plot-modal";
  const top=document.createElement("div"); top.className="plot-picker-top";
  const ttl=document.createElement("span"); ttl.className="plot-picker-title"; ttl.textContent="공유할 수업 — "+m.title;
  top.append(ttl, iconBtn(ICONS.close,"닫기",close));
  box.appendChild(top);
  const on=new Set(m.classIds);
  box.insertAdjacentHTML("beforeend", `<p class="hint">체크한 수업의 학생들이 [수업 공지] → [수업 자료]에서 이 파일을 내려받을 수 있습니다.</p>
    <div class="class-add-list">${classes.map(cl=>`<label class="class-add-row"><input type="checkbox" value="${cl.id}"${on.has(cl.id)?" checked":""}> ${esc(classLabel(cl))}</label>`).join("")}</div>
    <button class="btn" id="matShareSaveBtn" style="margin-top:14px;width:100%">저장</button>`);
  overlay.appendChild(box); document.body.appendChild(overlay);
  box.querySelector("#matShareSaveBtn").onclick=async ()=>{
    const ids=[...box.querySelectorAll('input[type="checkbox"]:checked')].map(i=>Number(i.value));
    const r=await apiFetch("materials", {method:"PUT", body:JSON.stringify({id:m.id, classIds:ids})});
    if(r.ok){ close(); renderProfMaterialList(); }
    else alert((r.body&&r.body.error)||"저장에 실패했습니다.");
  };
}

/* ----- 공지 목록(교수·학생 공용 모양) ----- */
function noticeCardsHtml(notices, opt){
  const prof=!!opt.prof;
  return notices.map(n=>{
    /* 2026-11-17: 이 수업에 연결된 과제 전부(서버가 지금 보는 수업 것만 보내므로 학생은 자기 분반 과제만 본다) */
    const as=Array.isArray(n.assignments) ? n.assignments : (n.assignment ? [n.assignment] : []);
    const unread=!prof && !n.read;
    const assignHtml=as.map(a=>{
      const goType=(!prof && a.type && TYPE_LABEL[a.type]) ? a.type : null;
      return `<div class="notice-assign">${ICONS.book} 과제 <b>${esc(a.title)}</b>${a.due_at?` · 제출기한 ${fmtDateTime(a.due_at)}`:""}${a.open?"":" · 제출 마감"}
        ${goType?`<button type="button" class="btn ghost sm notice-go" data-type="${goType}">${esc(TYPE_LABEL[goType])}에서 제출하기</button>`:""}</div>`;
    }).join("");
    return `<div class="notice-card${n.pinned?" pinned":""}${unread?" unread":""}" data-id="${n.id}">
      <div class="notice-head">
        ${n.pinned?`<span class="notice-tag pin">고정</span>`:""}
        <span class="notice-tag ${n.kind==="assignment"?"assign":"normal"}">${n.kind==="assignment"?"과제 공지":"공지"}</span>
        <span class="notice-title">${esc(n.title)}</span>
        ${unread?`<span class="notice-tag new">새 글</span>`:""}
        <span class="hint notice-date">${fmtDateTime(n.created_at)}${n.updated_at>n.created_at+60?" · 수정됨":""}</span>
      </div>
      ${assignHtml}
      ${n.body?`<div class="notice-body">${noticeBodyHtml(n.body)}</div>`:""}
      ${n.materials.length?`<div class="notice-files">${n.materials.map(materialChipHtml).join("")}</div>`:""}
      ${prof?`<div class="notice-foot">
        <span class="hint">읽은 학생 ${n.readCount||0}/${opt.studentCount||0}명${(n.classes||[]).length>1?` · 공개 수업 ${n.classes.map(c=>`<span class="material-class-tag">${esc(classLabel(c))}</span>`).join("")}`:""}</span>
        <button type="button" class="btn ghost sm notice-edit">${ICONS.edit} 수정</button>
        <button type="button" class="btn ghost sm notice-del">${ICONS.trash} 삭제</button>
      </div>`:""}
    </div>`;
  }).join("");
}

/* ----- 교수: 수업 상세 [공지] 탭 ----- */
async function renderClassNoticesTab(container, classId){
  container.innerHTML=`<p class="hint">이 수업 학생들에게 보이는 공지입니다. <b>과제 공지</b>로 쓰면 공개한 수업마다 과제 폴더를 여러 개 연결할 수 있고(학생에게는 자기 분반 과제만 보입니다), [자료실]의 자료를 첨부할 수 있습니다.
    학생에게는 왼쪽 메뉴 [수업 공지]와 알림 팝업으로 보입니다.</p>
    <div class="assign-folder-actions">
      <button class="btn" id="noticeNewBtn">${ICONS.plus} 공지 쓰기</button>
      <button class="btn ghost sm" id="noticeMatBtn">${ICONS.file} 자료실로</button>
    </div>
    <div id="noticeListWrap"><p class="hint">불러오는 중…</p></div>`;
  container.querySelector("#noticeMatBtn").onclick=()=>{ forceTab("profMaterials"); render(); };
  const reload=()=>renderClassNoticesTab(container, classId);
  container.querySelector("#noticeNewBtn").onclick=()=>openNoticeModal(classId, null, reload);
  const res=await apiFetch("class-notices?classId="+classId);
  const wrap=container.querySelector("#noticeListWrap");
  if(!wrap || !wrap.isConnected) return;
  if(!res.ok || !res.body){ wrap.innerHTML=`<p class="hint">${esc((res.body&&res.body.error)||"불러오지 못했습니다.")}</p>`; return; }
  const d=res.body;
  wrap.innerHTML=(d.notices.length ? `<div class="notice-list">${noticeCardsHtml(d.notices, {prof:true, studentCount:d.studentCount})}</div>`
      : `<p class="hint">아직 공지가 없습니다. [공지 쓰기]로 첫 공지를 올려 보세요.</p>`)
    + `<h3 class="board-sub">${ICONS.file} 이 수업에 공유한 자료 (${d.materials.length})</h3>`
    + (d.materials.length ? `<div class="notice-files">${d.materials.map(materialChipHtml).join("")}</div>`
      : `<p class="hint">[자료실]에서 자료의 [공유 수업]에 이 수업을 체크하면 여기와 학생 화면에 보입니다.</p>`);
  bindMaterialChips(wrap, [...d.materials, ...d.notices.flatMap(n=>n.materials)]);
  bindNoticeImages(wrap);
  wrap.querySelectorAll(".notice-card").forEach(card=>{
    const n=d.notices.find(x=>x.id===Number(card.dataset.id)); if(!n) return;
    card.querySelector(".notice-edit").onclick=()=>openNoticeModal(classId, n, reload);
    card.querySelector(".notice-del").onclick=async ()=>{
      const multi=(n.classes||[]).length>1 ? `
이 공지를 공개한 수업 ${n.classes.length}곳 모두에서 사라집니다.` : "";
      if(!confirm(`'${n.title}' 공지를 삭제할까요?${multi}
(첨부한 자료는 자료실에 그대로 남습니다)`)) return;
      const r=await apiFetch("class-notices?id="+n.id, {method:"DELETE"});
      if(r.ok) reload(); else alert((r.body&&r.body.error)||"삭제에 실패했습니다.");
    };
  });
}
/* 공지 쓰기/수정 팝업 — notice가 있으면 수정.
   2026-11-04: [공개할 수업]을 여러 개 체크하면 공지 하나가 그 수업들에 함께 보인다(처음엔 지금 수업이 체크됨).
   과제 공지는 체크한 수업마다 그 수업의 과제를 고른다 — 학생에게는 자기 수업의 과제만 보인다.
   2026-11-17: 수업마다 과제 폴더를 여러 개 체크할 수 있다(드롭다운 → 체크 목록). */
async function openNoticeModal(classId, notice, onSaved){
  const overlay=document.createElement("div"); overlay.className="plot-modal-overlay";
  const close=()=>{ if(overlay.isConnected) document.body.removeChild(overlay); };
  overlay.onclick=e=>{ if(e.target===overlay) close(); };
  const box=document.createElement("div"); box.className="plot-modal notice-modal";
  const top=document.createElement("div"); top.className="plot-picker-top";
  const ttl=document.createElement("span"); ttl.className="plot-picker-title"; ttl.textContent=notice?"공지 수정":"공지 쓰기";
  top.append(ttl, iconBtn(ICONS.close,"닫기",close));
  box.appendChild(top);
  const n=notice||{kind:"notice", title:"", body:"", pinned:false, materials:[], classes:[], assignmentIds:[]};
  box.insertAdjacentHTML("beforeend", `
    <div class="notice-kind-row">
      <label><input type="radio" name="noticeKind" value="notice"${n.kind!=="assignment"?" checked":""}> 일반 공지</label>
      <label><input type="radio" name="noticeKind" value="assignment"${n.kind==="assignment"?" checked":""}> 과제 공지</label>
      <label class="notice-pin-chk"><input type="checkbox" id="noticePinned"${n.pinned?" checked":""}> 맨 위에 고정</label>
    </div>
    <label>공개할 수업 <span class="hint">(여러 개 고르면 이 공지 하나가 그 수업들에 함께 보입니다)</span></label>
    <div id="noticeClassList" class="notice-class-list"><p class="hint">불러오는 중…</p></div>
    <div id="noticeAssignRow" class="notice-assign-row">
      <label>연결할 과제 <span class="hint">(선택 — 수업마다 그 수업의 과제 폴더를 여러 개 고를 수 있습니다. 학생에게는 자기 수업의 과제만 이름·제출기한과 함께 보입니다)</span></label>
      <div id="noticeAssignList"></div>
    </div>
    <label>제목</label><input type="text" id="noticeTitle" maxlength="200" value="${esc(n.title)}">
    <label>내용</label><textarea id="noticeBody" rows="8" placeholder="공지 내용 (인터넷 주소는 자동으로 링크가 됩니다. 그림은 [이미지 넣기]나 붙여넣기(Ctrl+V)로 넣을 수 있습니다)"></textarea>
    <div class="notice-img-bar">
      <button type="button" class="btn ghost sm" id="noticeImgBtn">${ICONS.upload} 이미지 넣기</button>
      <span class="hint">글자 커서가 있는 자리에 [이미지:…] 줄로 들어가고, 공지에서는 그 자리에 그림이 보입니다. 그 줄을 지우면 그림도 빠집니다.</span>
    </div>
    <div id="noticeImgPreview" class="notice-img-preview"></div>
    <label>첨부 자료 <span class="hint">(자료실의 자료 중에서 고르거나 새로 올립니다)</span></label>
    <div id="noticeMatList" class="class-add-list notice-mat-list"><p class="hint">불러오는 중…</p></div>
    <button type="button" class="btn ghost sm" id="noticeMatUpload" style="margin-top:6px">${ICONS.upload} 새 파일 올리기</button>
    <button class="btn" id="noticeSaveBtn" style="margin-top:14px;width:100%">${notice?"저장":"올리기"}</button>`);
  const bodyEl=box.querySelector("#noticeBody");
  bodyEl.value=n.body||"";
  overlay.appendChild(box); document.body.appendChild(overlay);
  box.querySelector("#noticeTitle").focus();

  /* 2026-12-09: 본문 이미지 — 올린 그림은 커서 자리에 [이미지:KEY] 줄로 넣고, 아래에 미리보기를 보여준다 */
  const imgPrev=box.querySelector("#noticeImgPreview");
  const drawImgPrev=()=>{
    const keys=[...bodyEl.value.matchAll(NOTICE_IMG_RE)].map(m=>m[1]);
    imgPrev.innerHTML=keys.map(k=>`<img class="notice-img" src="${sbImgUrl(k)}" data-key="${esc(k)}" alt="공지 이미지">`).join("");
    bindNoticeImages(imgPrev);
  };
  bodyEl.addEventListener("input", drawImgPrev);
  drawImgPrev();
  const imgBtn=box.querySelector("#noticeImgBtn");
  const insertImages=async files=>{
    if(imgBtn.disabled || !files.length) return;
    const label=imgBtn.innerHTML;
    imgBtn.disabled=true; imgBtn.textContent="이미지 올리는 중…";
    const keys=await uploadNoticeImages(files);
    imgBtn.disabled=false; imgBtn.innerHTML=label;
    if(!keys.length) return;
    const v=bodyEl.value, s=bodyEl.selectionStart ?? v.length, e=bodyEl.selectionEnd ?? v.length;
    const before=v.slice(0,s), after=v.slice(e);
    const ins=(before && !before.endsWith("\n")?"\n":"")+keys.map(k=>`[이미지:${k}]`).join("\n")+(after.startsWith("\n")?"":"\n");
    bodyEl.value=before+ins+after;
    bodyEl.focus(); bodyEl.selectionStart=bodyEl.selectionEnd=(before+ins).length;
    drawImgPrev();
  };
  imgBtn.onclick=async ()=>{
    const inp=document.createElement("input"); inp.type="file"; inp.accept="image/*"; inp.multiple=true;
    inp.onchange=()=>insertImages([...inp.files]);
    inp.click();
  };
  bodyEl.addEventListener("paste", ev=>{
    const files=[...((ev.clipboardData && ev.clipboardData.files)||[])].filter(f=>/^image\//.test(f.type));
    if(!files.length) return;
    ev.preventDefault(); insertImages(files);
  });

  const assignRow=box.querySelector("#noticeAssignRow");
  const kindVal=()=>box.querySelector('input[name="noticeKind"]:checked').value;
  const syncKind=()=>{ assignRow.style.display=kindVal()==="assignment"?"":"none"; };
  box.querySelectorAll('input[name="noticeKind"]').forEach(r=>{ r.onchange=syncKind; });
  syncKind();

  /* 내 수업·과제·자료실 목록을 함께 불러온다 */
  const [cres, ares, mres]=await Promise.all([apiFetch("professor-classes"), apiFetch("professor-assignments"), apiFetch("materials")]);
  if(!overlay.isConnected) return;
  const classes=(cres.ok && cres.body && cres.body.classes)||[];
  const assigns=(ares.ok && ares.body && ares.body.assignments)||[];

  /* 공개 수업 — 수정이면 지금 공개된 수업들, 새 공지면 지금 보고 있는 수업 */
  const onClasses=new Set(notice && n.classes.length ? n.classes.map(cl=>cl.id) : [classId]);
  /* 수업별로 고른 과제 {classId: [assignmentId, ...]} — 2026-11-17: 수업마다 여러 개(체크한 순서대로) */
  const pickA={};
  (n.assignmentIds||[]).forEach(id=>{ const a=assigns.find(x=>x.id===id); if(a) (pickA[a.class_id]=pickA[a.class_id]||[]).push(a.id); });

  const drawAssigns=()=>{
    const list=box.querySelector("#noticeAssignList");
    const rows=classes.filter(cl=>onClasses.has(cl.id));
    list.innerHTML=rows.map(cl=>{
      const own=assigns.filter(a=>a.class_id===cl.id);
      const on=new Set(pickA[cl.id]||[]);
      return `<div class="notice-assign-pick"><div class="notice-assign-cls">${esc(classLabel(cl))}
          <span class="hint notice-assign-cnt" data-class="${cl.id}">${on.size?`${on.size}개 연결`:"연결 안 함"}</span></div>
        <div class="notice-assign-opts">${own.length ? own.map(a=>`<label class="notice-assign-opt"><input type="checkbox" data-class="${cl.id}" value="${a.id}"${on.has(a.id)?" checked":""}>
          <span>${esc(a.title)}${a.due_at?` <span class="hint">— 기한 ${fmtDateTime(a.due_at)}</span>`:""}</span></label>`).join("")
          : `<p class="hint">이 수업에 과제 폴더가 없습니다.</p>`}</div></div>`;
    }).join("") || `<p class="hint">공개할 수업을 먼저 골라 주세요.</p>`;
    list.querySelectorAll('input[type="checkbox"]').forEach(chk=>{
      chk.onchange=()=>{
        const cid=Number(chk.dataset.class), aid=Number(chk.value);
        const arr=(pickA[cid]=(pickA[cid]||[]).filter(x=>x!==aid));
        if(chk.checked) arr.push(aid);
        if(!arr.length) delete pickA[cid];
        const cnt=list.querySelector(`.notice-assign-cnt[data-class="${cid}"]`);
        if(cnt) cnt.textContent=arr.length?`${arr.length}개 연결`:"연결 안 함";
        /* 제목이 비어 있으면 처음 고른 과제 이름으로 채워준다 */
        const t=box.querySelector("#noticeTitle"), a=assigns.find(x=>x.id===aid);
        if(chk.checked && a && !t.value.trim()) t.value=`[과제] ${a.title}`;
      };
    });
  };
  const cl=box.querySelector("#noticeClassList");
  cl.innerHTML=classes.length ? classes.map(c=>`<label class="notice-class-chk"><input type="checkbox" value="${c.id}"${onClasses.has(c.id)?" checked":""}> ${esc(classLabel(c))}</label>`).join("")
    : `<p class="hint">수업이 없습니다.</p>`;
  cl.querySelectorAll("input").forEach(i=>{
    i.onchange=()=>{ const id=Number(i.value); if(i.checked) onClasses.add(id); else { onClasses.delete(id); delete pickA[id]; } drawAssigns(); };
  });
  drawAssigns();

  const checked=new Set(n.materials.map(m=>m.id));
  let mats=(mres.ok && mres.body && mres.body.materials)||[];
  const drawMats=()=>{
    const ml=box.querySelector("#noticeMatList");
    ml.innerHTML=mats.length ? mats.map(m=>`<label class="class-add-row"><input type="checkbox" value="${m.id}"${checked.has(m.id)?" checked":""}>
      ${esc(m.title)} <span class="hint">${esc(m.file_name)} · ${fileSizeText(m.size)}</span></label>`).join("")
      : `<p class="hint">자료실이 비어 있습니다. [새 파일 올리기]로 올리면 자료실에도 저장됩니다.</p>`;
    ml.querySelectorAll("input").forEach(i=>{ i.onchange=()=>{ const id=Number(i.value); if(i.checked) checked.add(id); else checked.delete(id); }; });
  };
  drawMats();

  const upBtn=box.querySelector("#noticeMatUpload");
  upBtn.onclick=async ()=>{
    if(upBtn.disabled) return;
    const files=await pickFiles(true); if(!files.length) return;
    upBtn.disabled=true;
    const added=await uploadMaterials(files, upBtn);
    upBtn.disabled=false;
    added.forEach(m=>{ checked.add(m.id); mats.unshift(m); });
    drawMats();
  };

  box.querySelector("#noticeSaveBtn").onclick=async e=>{
    const btn=e.currentTarget;
    const title=box.querySelector("#noticeTitle").value.trim();
    if(!title){ alert("제목을 입력해주세요."); return; }
    const classIds=classes.map(c=>c.id).filter(id=>onClasses.has(id));
    if(!classIds.length){ alert("공개할 수업을 하나 이상 골라주세요."); return; }
    const kind=kindVal();
    const payload={id:notice?notice.id:undefined, classIds, kind, title,
      body:box.querySelector("#noticeBody").value, pinned:box.querySelector("#noticePinned").checked,
      assignmentIds:kind==="assignment" ? classIds.flatMap(id=>pickA[id]||[]) : [],
      materialIds:[...checked].filter(id=>mats.some(m=>m.id===id))};
    btn.disabled=true;
    const r=await apiFetch("class-notices", {method:"POST", body:JSON.stringify(payload)});
    btn.disabled=false;
    if(r.ok){ close(); onSaved(); }
    else alert((r.body&&r.body.error)||"저장에 실패했습니다.");
  };
}

/* ----- 학생: [수업 공지] 탭 ----- */
function rClassBoard(){
  const c=document.createElement("div"); c.className="card";
  c.innerHTML=`<h2>${ICONS.chat} 수업 공지</h2>
    <div id="boardClassBar" class="board-class-bar"></div>
    <div id="boardBody"><p class="hint">불러오는 중…</p></div>`;
  app.appendChild(c);
  if(typeof currentUser==="undefined" || !currentUser){
    c.querySelector("#boardBody").innerHTML=`<p class="hint">로그인하면 등록한 수업의 공지와 자료를 볼 수 있습니다.</p>`;
    return;
  }
  loadClassBoard(c);
}
/* 교수 — 내 수업 버튼 + 고른 수업의 공지 관리 화면(수업 상세 [공지] 탭과 같은 화면) */
async function loadProfBoard(c){
  const bar=c.querySelector("#boardClassBar"), body=c.querySelector("#boardBody");
  const res=await apiFetch("professor-classes");
  if(!c.isConnected) return;
  const classes=(res.ok && res.body && res.body.classes)||[];
  if(!classes.length){
    body.innerHTML=`<p class="hint">아직 만든 수업이 없습니다. [수업 관리]에서 수업을 만들면 수업마다 공지를 쓸 수 있습니다.</p>`;
    return;
  }
  if(!classes.some(x=>x.id===boardClassId)) boardClassId=classes[0].id;
  bar.innerHTML=classes.map(cl=>`<button type="button" class="board-class-btn${cl.id===boardClassId?" active":""}" data-id="${cl.id}">${esc(classLabel(cl))}</button>`).join("");
  bar.querySelectorAll(".board-class-btn").forEach(b=>{
    b.onclick=()=>{ boardClassId=Number(b.dataset.id); try{ localStorage.setItem(BOARD_CLASS_KEY, String(boardClassId)); }catch(e){} render(); };
  });
  renderClassNoticesTab(body, boardClassId);
}
async function loadClassBoard(c){
  if(isProfessor()) return loadProfBoard(c);
  const bar=c.querySelector("#boardClassBar"), body=c.querySelector("#boardBody");
  const res=await apiFetch("class-notices");
  if(!c.isConnected) return;
  if(!res.ok || !res.body){ body.innerHTML=`<p class="hint">${esc((res.body&&res.body.error)||"불러오지 못했습니다.")}</p>`; return; }
  const classes=res.body.classes||[];
  if(!classes.length){
    bar.innerHTML="";
    body.innerHTML=`<p class="hint">등록된 수업이 없습니다. 왼쪽 아래 [수업 코드 입력]으로 수업에 등록하면 그 수업의 공지와 자료가 여기에 보입니다.</p>`;
    return;
  }
  if(!classes.some(x=>x.classId===boardClassId)) boardClassId=classes[0].classId;
  bar.innerHTML=classes.map(cl=>`<button type="button" class="board-class-btn${cl.classId===boardClassId?" active":""}" data-id="${cl.classId}">
    ${esc(cl.className)} <span class="hint">${esc(cl.profName||"")}</span>${cl.unread?` <span class="board-unread">${cl.unread}</span>`:""}</button>`).join("");
  bar.querySelectorAll(".board-class-btn").forEach(b=>{
    b.onclick=()=>{ boardClassId=Number(b.dataset.id); try{ localStorage.setItem(BOARD_CLASS_KEY, String(boardClassId)); }catch(e){} render(); };
  });

  const r=await apiFetch("class-notices?classId="+boardClassId);
  if(!c.isConnected) return;
  if(!r.ok || !r.body){ body.innerHTML=`<p class="hint">${esc((r.body&&r.body.error)||"불러오지 못했습니다.")}</p>`; return; }
  const d=r.body;
  body.innerHTML=`<h3 class="board-sub">공지</h3>`
    + (d.notices.length ? `<div class="notice-list">${noticeCardsHtml(d.notices, {prof:false})}</div>` : `<p class="hint">아직 공지가 없습니다.</p>`)
    + `<h3 class="board-sub">${ICONS.file} 수업 자료</h3>`
    + (d.materials.length ? `<div class="notice-files">${d.materials.map(materialChipHtml).join("")}</div>` : `<p class="hint">교수님이 공유한 자료가 아직 없습니다.</p>`);
  bindMaterialChips(body, [...d.materials, ...d.notices.flatMap(n=>n.materials)]);
  bindNoticeImages(body);
  body.querySelectorAll(".notice-go").forEach(b=>{
    b.onclick=()=>{ const t=b.dataset.type; forceTab(t==="file"?"fileAssign":t); render(); };
  });
  /* 화면에 보인 안 읽은 공지는 읽음으로 — "새 글" 표시는 이번 화면에서는 그대로 두고 다음부터 사라진다 */
  const unreadIds=d.notices.filter(n=>!n.read).map(n=>n.id);
  if(unreadIds.length){
    await apiFetch("class-notices", {method:"POST", body:JSON.stringify({action:"read", ids:unreadIds})});
    const cur=bar.querySelector(`.board-class-btn[data-id="${boardClassId}"] .board-unread`); if(cur) cur.remove();
    notifySignature=""; fetchNotifications();
  }
}

/* ===== 과제 관리 자동 새로고침 (2026-09-15) =====
   과제 목록·제출함은 한 번 그리면 그대로여서, 학생이 새로 제출해도 탭을 다시 눌러야 보였다.
   화면을 통째로 다시 그리면(render()) 스크롤이 맨 위로 튀고 열어둔 팝업이 닫히므로, 목록 부분만
   다시 불러온다. 지켜야 할 점:
   - 타이머는 언제나 하나만 돈다. render()가 화면을 지울 때 profAutoStop()으로 끄고, 목록을 그린
     화면이 bindProfRefreshBar()로 다시 켠다(다른 탭으로 옮겨가도 타이머가 남지 않는다).
   - 다른 브라우저 탭을 보고 있거나(document.hidden) 팝업(.plot-modal-overlay 등)이 열려 있으면
     그 차례는 건너뛴다 — 입력하던 내용이 사라지거나 팝업 뒤 목록이 흔들리는 것을 막기 위함.
   - [자동] 체크 상태는 localStorage에 기억한다. */
const PROF_AUTO_SEC=60;            /* 자동 새로고침 주기(초) — 2026-09-15 20초 → 1분 */
const PROF_AUTO_LABEL="1분";        /* 화면에 보여줄 주기 문구 */
/* 2026-12-14: 기본값을 "끔"으로 — 자동 새로고침도 D1 읽기를 쓴다(과제함 목록 한 번에 그 수업 제출물 전체).
   키 이름을 바꿔 예전에 켜져 있던 브라우저도 모두 꺼진 상태로 시작한다. [자동]을 직접 켠 사람만 켜진다. */
const PROF_AUTO_KEY="storyhelper_prof_autorefresh_v2";
let profAutoTimer=null;
/* 자동 새로고침이 내용이 똑같은 목록을 20초마다 새로 그리면, 마침 누르려던 버튼이 사라졌다 생기며
   클릭이 헛나간다. 직전에 그린 HTML을 기억해 두고 같으면 건너뛴다(화면을 새로 만들 때 ""로 초기화). */
let profAssignSig="", assignFolderSig="";
function profAutoOn(){ try{ return localStorage.getItem(PROF_AUTO_KEY)==="1"; }catch(e){ return false; } }
function profAutoSet(on){ try{ localStorage.setItem(PROF_AUTO_KEY, on?"1":"0"); }catch(e){} }
function profAutoStop(){ if(profAutoTimer){ clearInterval(profAutoTimer); profAutoTimer=null; } }
function profAutoStart(reload){
  profAutoStop();
  if(!profAutoOn()) return;
  profAutoTimer=setInterval(()=>{
    if(document.hidden) return;
    if(document.querySelector(".plot-modal-overlay, .draw-modal-overlay")) return;
    reload();
  }, PROF_AUTO_SEC*1000);
}
/* [새로고침] 버튼 + [자동] 체크 + 마지막 갱신 시각 — 과제 목록·제출함이 같은 모양을 쓴다 */
function profRefreshBarHtml(id){
  return `<span class="refresh-bar">
    <button type="button" class="btn ghost sm" id="${id}Btn" title="지금 다시 불러옵니다">${ICONS.refresh} 새로고침</button>
    <label class="refresh-auto" title="${PROF_AUTO_LABEL}마다 저절로 다시 불러옵니다"><input type="checkbox" id="${id}Auto"${profAutoOn()?" checked":""}> 자동 (${PROF_AUTO_LABEL})</label>
    <span class="hint refresh-stamp" id="${id}Stamp"></span>
  </span>`;
}
function bindProfRefreshBar(root, id, reload){
  const btn=root.querySelector("#"+id+"Btn"), chk=root.querySelector("#"+id+"Auto");
  if(btn) btn.onclick=()=>reload();
  if(chk) chk.onchange=()=>{ profAutoSet(chk.checked); if(chk.checked) profAutoStart(reload); else profAutoStop(); };
  profAutoStart(reload);
}
/* 목록을 다 그린 뒤 "hh:mm:ss 기준"을 찍는다(자동으로 갱신됐는지 눈으로 확인할 수 있게) */
function profRefreshStamp(id){
  const el=document.getElementById(id+"Stamp"); if(!el) return;
  const d=new Date(), p=n=>String(n).padStart(2,"0");
  el.textContent=`${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())} 기준`;
}

/* 수업 상세 — "과제 관리" 탭: 기존 과제 관리 페이지와 동일하되 classId로 스코프가 좁혀진다
   (classId==="none"이면 수업 미지정 과제만) */
function renderClassAssignmentsTab(container, classId){
  container.innerHTML=`<p class="hint">과제를 등록하면 아래에 폴더 형태로 표시됩니다. 폴더를 클릭하면 학생 제출함이 열립니다. 스위치를 끄면 학생이 더 이상 제출할 수 없습니다.</p>
    <div class="assign-folder-actions">
      <button class="btn" id="profNewAssignBtn">${ICONS.plus} 과제 등록</button>
      <button class="btn ghost sm" id="profClassPdfBtn">${ICONS.download} PDF 일괄 내보내기</button>
      <button class="btn ghost sm" id="profClassImgBtn">${ICONS.download} 이미지 내보내기</button>
      ${profRefreshBarHtml("profAssignRefresh")}
    </div>
    <div id="profAssignWrap" class="prof-assign-grid"><p class="hint">불러오는 중…</p></div>`;
  container.querySelector("#profNewAssignBtn").onclick=()=>openNewAssignmentModal(classId);
  const cPdf=container.querySelector("#profClassPdfBtn"), cImg=container.querySelector("#profClassImgBtn");
  cPdf.onclick=()=>{ if(!cPdf.dataset.busy) askExportScope("PDF 일괄 내보내기", null, all=>bulkExportClass(classId, "pdf", cPdf, null, all)); };
  cImg.onclick=()=>{ if(!cImg.dataset.busy) openClassImageExportModal(classId, cImg); };
  profAssignSig="";
  bindProfRefreshBar(container, "profAssignRefresh", ()=>renderProfAssignList(classId));
  renderProfAssignList(classId);
}
async function renderProfAssignList(classId){
  const wrap=document.getElementById("profAssignWrap"); if(!wrap) return;
  const res=await apiFetch("professor-assignments?classId="+encodeURIComponent(classId));
  if(!wrap.isConnected) return;
  profRefreshStamp("profAssignRefresh");
  if(!res.ok || !res.body){ wrap.innerHTML=`<p class="hint">불러오지 못했습니다.</p>`; return; }
  const list=res.body.assignments||[];
  if(!list.length){ wrap.innerHTML=`<p class="hint">등록된 과제가 없습니다.</p>`; profAssignSig=""; return; }
  const listHtml=list.map(a=>`<div class="assign-folder" data-id="${a.id}">
    <div class="assign-folder-top">
      <span class="assign-folder-title">${ICONS.book} ${esc(a.title)}</span>
      <div class="assign-folder-controls">
        <label class="assign-switch" title="제출 마감 스위치">
          <input type="checkbox" ${a.open?"checked":""} data-id="${a.id}">
          <span class="assign-switch-slider"></span>
        </label>
        <button type="button" class="assign-folder-edit" data-id="${a.id}" title="과제 설정 변경">${ICONS.pencil}</button>
        <button type="button" class="assign-folder-del" data-id="${a.id}" title="과제 삭제">${ICONS.trash}</button>
      </div>
    </div>
    <div class="hint">${a.type?(esc(TYPE_LABEL[a.type]||a.type)+" 과제 · "):""}${a.max_score!=null?("배점 "+a.max_score+"점 · "):""}${a.due_at?("제출기한 "+fmtDue(a.due_at)):"제출기한 없음"} · 제출 ${subCount(a)}건 ${gradedCountHtml(a)} · ${a.open?(isAssignPastDue(a)?"기한 지남(제출 불가)":"제출 가능"):"마감됨"}</div>
  </div>`).join("");
  if(profAssignSig===listHtml) return;   // 바뀐 게 없으면 그대로 둔다
  profAssignSig=listHtml;
  wrap.innerHTML=listHtml;
  /* 2026-08-20 보안 점검 후 수정: 아래 stopPropagation을 예전엔 HTML 속성(onclick="...")으로 직접
     넣었는데, 그렇게 하면 XSS를 원천 차단하는 CSP(script-src에서 인라인 스크립트 금지)를 걸 수
     없어서 addEventListener 방식으로 바꿨다 — 동작은 동일하다. */
  wrap.querySelectorAll(".assign-switch").forEach(lbl=>{
    lbl.addEventListener("click", (e)=>e.stopPropagation());
  });
  wrap.querySelectorAll(".assign-switch input").forEach(inp=>{
    inp.onchange=async ()=>{
      const r=await apiFetch("professor-assignment", {method:"POST", body:JSON.stringify({id:Number(inp.dataset.id), open:inp.checked})});
      if(!r.ok){ alert((r.body&&r.body.error)||"변경에 실패했습니다."); inp.checked=!inp.checked; return; }
      renderProfAssignList(classId);
    };
  });
  wrap.querySelectorAll(".assign-folder-edit").forEach(btn=>{
    btn.onclick=(e)=>{
      e.stopPropagation();
      const item=list.find(a=>a.id===Number(btn.dataset.id));
      if(item) openAssignmentModal(classId, item);
    };
  });
  wrap.querySelectorAll(".assign-folder-del").forEach(btn=>{
    btn.onclick=async (e)=>{
      e.stopPropagation();
      const id=Number(btn.dataset.id);
      const item=list.find(a=>a.id===id);
      const submCount=item?item.submission_count:0;
      const warn=submCount?`\n\n제출된 과제 ${submCount}건도 함께 영구 삭제됩니다.`:"";
      if(!confirm(`'${(item&&item.title)||"이 과제"}'를 삭제할까요?${warn}`)) return;
      btn.disabled=true;
      const r=await apiFetch("professor-assignment?id="+id, {method:"DELETE"});
      if(!r.ok){ alert((r.body&&r.body.error)||"삭제에 실패했습니다."); btn.disabled=false; return; }
      renderProfAssignList(classId);
    };
  });
  wrap.querySelectorAll(".assign-folder").forEach(el=>{
    el.onclick=()=>{ profAssignFolderId=Number(el.dataset.id); render(); };
  });
}
/* ===== 교수 — 과제 관리 허브 (2026-11-17) =====
   [수업 관리]가 "수업 → 과제" 순서라면, 여기는 "과제 → 분반" 순서로 본다.
   과제명(앞뒤·연속 공백 무시)과 과제 종류가 같은 폴더를 한 묶음으로 보고, 묶음마다 모든 수업(분반)을 칸으로 보여준다.
   - 폴더가 있는 분반 칸: 클릭하면 그 분반의 제출함(이 탭 안에서 열리고, [과제 목록으로]로 이 화면에 돌아온다)
   - 폴더가 없는 분반 칸: 클릭하면 같은 과제명·종류·배점·제출기한으로 그 분반에 "따로" 새 폴더를 만든다(합치지 않음)
   과제 폴더 자체는 예전과 똑같이 수업마다 하나씩이라 제출함·마감·설정 변경은 분반별로 독립. */
/* 2026-12-12: 과제함 목록의 채점 현황 "채점 n/총" — professor-assignments가 내려주는 entry_count(제출함 줄 수: 학생+종류마다 1건,
   재제출 차수는 묶음)와 graded_count(그중 최근 차수에 점수가 있는 줄). 값이 없으면(예전 서버) 표시하지 않는다. */
/* "제출 N건"도 같은 학생 기준(entry_count — 재제출 차수는 한 건). 예전 서버면 차수까지 센 submission_count */
const subCount=a=>a.entry_count!=null?a.entry_count:(a.submission_count||0);
function gradedCountHtml(a){
  /* 2026-12-12: 과제함 종류와 다른 종류로 낸 제출물(종류 제한 전 제출)이 있으면 경고 배지 — 제출함에서 [정리하기] */
  const mis=a.mismatch_count?`<span class="grade-cnt mismatch" title="과제 종류(${esc(TYPE_LABEL[a.type]||a.type||"")})와 다른 종류로 낸 제출물이 ${a.mismatch_count}건 있습니다. 제출함에서 [정리하기]로 「과제명 (잘못 제출)」 과제함에 모을 수 있습니다.">종류 다름 ${a.mismatch_count}</span>`:"";
  if(a.entry_count==null || a.graded_count==null || !a.entry_count) return mis;
  const done=a.graded_count>=a.entry_count;
  return `<span class="grade-cnt${done?" done":""}" title="제출함에 있는 ${a.entry_count}건 중 ${a.graded_count}건에 점수를 매겼습니다(재제출은 학생마다 한 건, 최근 차수 기준)">채점 ${a.graded_count}/${a.entry_count}</span>`+mis;
}
const assignHubKey=a=>String(a.title||"").replace(/\s+/g," ").trim()+"\u0000"+(a.type||"");
function rProfAssignHub(){
  if(profReviewId){ rProfSubmissionReview(profReviewId, profReviewVersion); return; }
  if(profAssignFolderId){ rProfAssignmentFolder(profAssignFolderId); return; }
  const c=document.createElement("div"); c.className="card";
  const tabs=`<div class="auth-tabs class-tabs hub-view-tabs">
      <button type="button" class="auth-tab${profHubView==="folders"?" active":""}" data-view="folders">${ICONS.book} 과제별</button>
      <button type="button" class="auth-tab${profHubView==="students"?" active":""}" data-view="students">${ICONS.user} 학생별</button>
    </div>`;
  if(profHubView==="students"){
    c.innerHTML=`<h2>${ICONS.book} 과제 관리</h2>${tabs}
      <p class="hint">학생 한 명이 낸 제출물을 과제 폴더·차수별로 모아 봅니다. 학생 줄을 누르면 펼쳐지고, 제출물을 누르면 첨삭 화면이 열립니다(<b>[목록으로]</b>로 돌아옵니다).
        초록 = 첨삭 완료, 노랑 = 확인만 함, 흰색 = 아직 손대지 않음.</p>
      <div class="assign-folder-actions">
        <details id="hubStuClass" class="hub-cls-dd"><summary title="분반(수업)으로 거르기 — 여러 개를 고를 수 있습니다">전체 분반</summary><div class="hub-cls-panel"></div></details>
        <label class="hint hub-stu-only"><input type="checkbox" id="hubStuOnly"> 제출한 학생만</label>
        <button type="button" class="btn ghost sm" id="hubStuReload">${ICONS.refresh} 새로고침</button>
        <button type="button" class="btn ghost sm hub-grade-btn" title="과목을 골라 학생×과제 점수표를 엑셀(.xlsx)로 내려받습니다">${ICONS.download} 성적 엑셀</button>
        <input type="search" id="hubStuFilter" class="hub-filter" placeholder="이름·학번 검색">
      </div>
      <div id="hubStuWrap"><p class="hint">불러오는 중…</p></div>`;
  } else {
    c.innerHTML=`<h2>${ICONS.book} 과제 관리</h2>${tabs}
    <p class="hint">과제마다 분반 폴더를 한 줄씩 보여줍니다(과제명과 종류가 같으면 같은 과제로 묶습니다). 줄을 누르면 그 분반의 제출함이 열립니다.
      줄 앞 <b>체크박스</b>로 여러 폴더를 고르면 위쪽 막대에서 <b>기한 변경 · 제출 열기 · 제출 닫기</b>를 한 번에 할 수 있습니다(과제 줄의 체크박스 = 그 과제의 분반 전체).
      과제명 오른쪽 <b>[수정]</b>은 과제명·종류·배점, <b>＋ 분반</b>은 같은 설정의 폴더를 그 분반에 <b>따로</b> 하나 만듭니다.</p>
    <div class="assign-folder-actions">
      <button class="btn" id="hubNewBtn">${ICONS.plus} 과제 등록</button>
      <button type="button" class="btn ghost hub-grade-btn" title="과목을 골라 학생×과제 점수표를 엑셀(.xlsx)로 내려받습니다">${ICONS.download} 성적 엑셀</button>
      <details id="hubClassSel" class="hub-cls-dd"><summary title="수업(분반)별로 거르기 — 여러 개를 고를 수 있습니다">전체 수업</summary><div class="hub-cls-panel"></div></details>
      <input type="search" id="hubFilter" class="hub-filter" placeholder="과제명 검색">
    </div>
    <div id="hubWrap"><p class="hint">불러오는 중…</p></div>`;
  }
  app.appendChild(c);
  c.querySelectorAll(".hub-view-tabs .auth-tab").forEach(b=>{
    b.onclick=()=>{ if(b.dataset.view===profHubView) return; profHubView=b.dataset.view; try{ sessionStorage.setItem("sh_hubView", profHubView); }catch(e){} render(); };
  });
  c.querySelectorAll(".hub-grade-btn").forEach(b=>{ b.onclick=()=>openGradeExportModal(b); });
  if(profHubView==="students"){ initProfHubStudents(c); return; }
  const reload=()=>loadProfAssignHub(c);
  c.querySelector("#hubNewBtn").onclick=()=>openAssignmentModal(null, null, reload);
  const f=c.querySelector("#hubFilter");
  try{ f.value=sessionStorage.getItem("sh_hubFilter")||""; }catch(e){}
  f.oninput=()=>{ try{ sessionStorage.setItem("sh_hubFilter", f.value); }catch(e){} applyHubFilter(c); };
  reload();
}
/* ===== 과제 관리 — 학생별 보기 (2026-11-24) =====
   professor-student-submissions(내 과제의 제출물 전체 + 학생 명단 + 분반 배정)를 한 번에 받아,
   학생 → 과제 폴더(+종류) → 차수 순서로 묶는다. 필터(분반·검색·제출한 학생만)와 펼친 학생은
   sessionStorage에 남겨, 첨삭 화면에서 [목록으로] 돌아와도 보던 자리가 그대로다. */
function hubSS(k, v){ try{ if(v===undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); }catch(e){} return null; }
function hubOpenStudents(){ try{ return new Set(JSON.parse(hubSS("sh_hubStuOpen")||"[]").map(Number)); }catch(e){ return new Set(); } }
function initProfHubStudents(c){
  const sel=c.querySelector("#hubStuClass"), q=c.querySelector("#hubStuFilter"), only=c.querySelector("#hubStuOnly");
  q.value=hubSS("sh_hubStuFilter")||"";
  only.checked=hubSS("sh_hubStuOnly")==="1";
  let data=null;
  const draw=()=>{ if(data) drawProfHubStudents(c, data); };
  q.oninput=()=>{ hubSS("sh_hubStuFilter", q.value); draw(); };
  only.onchange=()=>{ hubSS("sh_hubStuOnly", only.checked?"1":"0"); draw(); };
  const load=async ()=>{
    const wrap=c.querySelector("#hubStuWrap");
    const [cres, ares, sres]=await Promise.all([apiFetch("professor-classes"), apiFetch("professor-assignments"), apiFetch("professor-student-submissions")]);
    if(!wrap.isConnected) return;
    if(!cres.ok || !ares.ok || !sres.ok || !sres.body){ wrap.innerHTML=`<p class="hint">불러오지 못했습니다.</p>`; return; }
    data={classes:(cres.body&&cres.body.classes)||[], assigns:(ares.body&&ares.body.assignments)||[],
      students:sres.body.students||[], memberships:sres.body.memberships||[], submissions:sres.body.submissions||[]};
    fillHubClassFilter(sel, "sh_hubStuClass", "전체 분반", data.classes, data.assigns, draw);
    draw();
  };
  c.querySelector("#hubStuReload").onclick=load;
  load();
}
function drawProfHubStudents(c, data){
  const wrap=c.querySelector("#hubStuWrap"); if(!wrap) return;
  const cls=hubClassPicked("sh_hubStuClass");
  const q=(c.querySelector("#hubStuFilter").value||"").trim().toLowerCase();
  const onlySub=c.querySelector("#hubStuOnly").checked;
  const aMap=new Map(data.assigns.map(a=>[a.id, a]));
  const clMap=new Map(data.classes.map(cl=>[cl.id, cl]));
  const memberOf=new Map();
  data.memberships.forEach(m=>{ if(!memberOf.has(m.student_id)) memberOf.set(m.student_id, new Set()); memberOf.get(m.student_id).add(m.class_id); });
  /* 분반 필터 — 그 분반 과제 폴더에 낸 제출물만 남기고, 학생은 그 분반 수강생이거나 거기에 낸 적 있는 학생 */
  const subOk=s=>{ const a=aMap.get(s.assignment_id); if(!a) return false;
    return !cls.size || cls.has(a.class_id==null?"none":String(a.class_id)); };
  const subsBy=new Map();
  data.submissions.filter(subOk).forEach(s=>{ if(!subsBy.has(s.student_id)) subsBy.set(s.student_id, []); subsBy.get(s.student_id).push(s); });
  const people=data.students.filter(st=>{
    const mine=subsBy.get(st.id)||[];
    if(onlySub && !mine.length) return false;
    if(cls.size && !mine.length && ![...(memberOf.get(st.id)||[])].some(id=>cls.has(String(id)))) return false;
    if(q && !(String(st.name||"").toLowerCase().includes(q) || String(st.username||"").toLowerCase().includes(q))) return false;
    return true;
  });
  if(!data.students.length){ wrap.innerHTML=`<p class="hint">아직 등록한 학생이 없습니다.</p>`; return; }
  if(!people.length){ wrap.innerHTML=`<p class="hint">조건과 맞는 학생이 없습니다.</p>`; return; }
  const open=hubOpenStudents();
  const stateText=a=>a.open?(isAssignPastDue(a)?"기한 지남":"제출 가능"):"마감됨";
  const rowState=s=>s.has_feedback?" row-done":(s.checked_at?" row-checked":"");
  const stuFolders={};   // 학생 id → 과제 폴더별 제출물(차수 순) — [과제 다운로드]가 쓴다
  wrap.innerHTML=`<p class="hint hub-stu-count">학생 ${people.length}명</p>`+people.map(st=>{
    const mine=subsBy.get(st.id)||[];
    /* 과제 폴더(+종류)별로 묶기 — 최근에 낸 폴더가 위로 */
    const folders=new Map();
    mine.forEach(s=>{ const k=s.assignment_id+"|"+s.type; if(!folders.has(k)) folders.set(k, []); folders.get(k).push(s); });
    const fl=[...folders.values()].map(rows=>rows.sort((x,y)=>(x.submit_round||0)-(y.submit_round||0)||(x.submitted_at||0)-(y.submitted_at||0)||x.id-y.id))
      .sort((x,y)=>Math.max(...y.map(s=>s.submitted_at||0))-Math.max(...x.map(s=>s.submitted_at||0)));
    stuFolders[st.id]=fl;
    const latest=fl.map(rows=>rows[rows.length-1]);
    const nDone=latest.filter(s=>s.has_feedback).length, nTodo=latest.filter(s=>!s.has_feedback&&!s.checked_at).length;
    const clNames=[...(memberOf.get(st.id)||[])].map(id=>clMap.get(id)).filter(Boolean).map(classLabel);
    const isOpen=open.has(st.id);
    const body=!isOpen?"":(!fl.length?`<p class="hint">이 조건에서 낸 과제가 없습니다.</p>`:fl.map(rows=>{
      const a=aMap.get(rows[0].assignment_id)||{};
      const cl=a.class_id!=null?clMap.get(a.class_id):null;
      const ms=a.max_score!=null?a.max_score:null;
      const items=rows.map((s,i)=>{
        const late=a.due_at && s.submitted_at>Number(a.due_at);
        const score=s.score!=null?`점수 ${s.score}${ms!=null?` / ${ms}`:""}점`:"점수 없음";
        const st2=s.has_feedback?`${ICONS.check} 첨삭 완료`:(s.checked_at?`${ICONS.check} 확인함`:"미확인");
        return `<button type="button" class="hub-sub-item${rowState(s)}" data-review="${s.id}" title="첨삭 화면 열기">
          <span class="assign-type-badge round-badge">${s.submit_round||(i+1)}차</span>
          <span>제출 ${fmtDateTime(s.submitted_at)}</span>${late?`<span class="assign-type-badge hub-late">기한 후 제출</span>`:""}
          <span class="hint">${score}</span><span class="hub-sub-state">${st2}</span></button>`;
      }).join("");
      return `<div class="hub-sub-folder">
        <div class="hub-sub-head"><b>${esc(a.title||"(삭제된 과제)")}</b>
          <span class="assign-type-badge">${esc(TYPE_LABEL[rows[0].type]||rows[0].type||"")}</span>
          <span class="hint">${esc(cl?classLabel(cl):"수업 미지정")} · ${a.due_at?("기한 "+esc(fmtDue(a.due_at))):"기한 없음"} · ${stateText(a)}</span></div>
        <div class="hub-sub-items">${items}</div></div>`;
    }).join(""));
    return `<div class="hub-group hub-stu${isOpen?" open":""}"><div class="hub-stu-top">
      <button type="button" class="hub-stu-head" data-stu="${st.id}">
        <span class="hub-stu-caret">${isOpen?"▾":"▸"}</span>
        <span class="hub-group-title">${esc(st.name||"")}</span><span class="hint">(${esc(st.username||"")})</span>
        ${clNames.length?`<span class="hint">${esc(clNames.join(", "))}</span>`:""}
        <span class="hint hub-stu-sum">${fl.length?`과제 ${fl.length}건 · 첨삭 완료 ${nDone} · 미확인 ${nTodo}`:"제출 없음"}</span>
      </button>${fl.length?`<button type="button" class="btn ghost sm hub-stu-dl" data-dl="${st.id}" title="이 학생이 낸 과제를 zip 하나로 내려받습니다. 다시 낸 과제는 이전 제출물까지 받을지 고를 수 있습니다${cls.size?" — 지금 고른 분반의 과제만":""}">${ICONS.download} 과제 다운로드 <span class="hint">(${fl.length}건)</span></button>`:""}</div>
      ${isOpen?`<div class="hub-stu-body">${body}</div>`:""}</div>`;
  }).join("");
  wrap.querySelectorAll(".hub-stu-head").forEach(b=>{
    b.onclick=()=>{
      const id=Number(b.dataset.stu), set=hubOpenStudents();
      if(set.has(id)) set.delete(id); else set.add(id);
      hubSS("sh_hubStuOpen", JSON.stringify([...set]));
      drawProfHubStudents(c, data);
    };
  });
  wrap.querySelectorAll(".hub-stu-dl").forEach(b=>{
    b.onclick=e=>{
      e.stopPropagation();
      if(b.dataset.busy) return;
      const st=data.students.find(x=>x.id===Number(b.dataset.dl)); if(!st) return;
      const fl=stuFolders[st.id]||[];
      askExportScope(`${st.name||"학생"} — 과제 다운로드`, fl.reduce((n,rows)=>n+rows.length-1,0),
        all=>exportStudentSubmissionsZip(st, all?fl:fl.map(rows=>rows.slice(-1)), data, b));
    };
  });
  wrap.querySelectorAll(".hub-sub-item").forEach(b=>{
    b.onclick=()=>{ profReviewId=Number(b.dataset.review); profReviewVersion=null; profAssignFolderId=null; render(); window.scrollTo(0,0); };
  });
}
/* 2026-12-24: 수업 필터([과제별]·[학생별] 공용) — 여러 수업을 체크. 아무것도 안 고르면 전체.
   sessionStorage(key)에 수업 id 문자열 배열로 남긴다(수업 미지정은 "none") */
function hubClassPicked(key){
  try{ const v=JSON.parse(hubSS(key)||"[]"); return new Set((Array.isArray(v)?v:[v]).map(String)); }catch(e){ return new Set(); }
}
function fillHubClassFilter(dd, key, allLabel, classes, assigns, onChange){
  const opts=classes.map(cl=>({v:String(cl.id), label:classLabel(cl)}));
  if(assigns.some(a=>a.class_id==null)) opts.push({v:"none", label:"수업 미지정 과제"});
  const saved=hubClassPicked(key);
  const sum=dd.querySelector("summary"), panel=dd.querySelector(".hub-cls-panel");
  panel.innerHTML=`<button type="button" class="btn ghost sm hub-cls-all">${allLabel} 보기</button>`
    +opts.map(o=>`<label><input type="checkbox" value="${esc(o.v)}"${saved.has(o.v)?" checked":""}> <span>${esc(o.label)}</span></label>`).join("");
  const boxes=[...panel.querySelectorAll("input")];
  const sync=()=>{
    const on=opts.filter((o,i)=>boxes[i].checked);
    hubSS(key, JSON.stringify(on.map(o=>o.v)));
    sum.textContent=!on.length?allLabel:on.length===1?on[0].label:`${on[0].label} 외 ${on.length-1}개`;
    sum.classList.toggle("on", on.length>0);
    panel.querySelector(".hub-cls-all").disabled=!on.length;
  };
  boxes.forEach(i=>{ i.onchange=()=>{ sync(); onChange(); }; });
  panel.querySelector(".hub-cls-all").onclick=()=>{ boxes.forEach(i=>{ i.checked=false; }); sync(); onChange(); };
  sync();   // 사라진 수업은 저장값에서도 빠진다
}
/* 펼친 수업 목록은 바깥을 누르거나 Esc를 누르면 닫는다 */
document.addEventListener("click", e=>{ document.querySelectorAll("details.hub-cls-dd[open]").forEach(d=>{ if(!d.contains(e.target)) d.open=false; }); });
document.addEventListener("keydown", e=>{ if(e.key==="Escape") document.querySelectorAll("details.hub-cls-dd[open]").forEach(d=>{ d.open=false; }); });
function applyHubFilter(c){
  const q=(c.querySelector("#hubFilter").value||"").trim().toLowerCase();
  let shown=0;
  const cls=hubClassPicked("sh_hubClass");
  c.querySelectorAll("#hubWrap [data-title]").forEach(g=>{
    let rowsOn=0;
    g.querySelectorAll(".hub-row").forEach(r=>{ const ok=!cls.size || cls.has(r.dataset.cls); r.style.display=ok?"":"none"; if(ok) rowsOn++; });
    const on=(!q || g.dataset.title.toLowerCase().includes(q)) && rowsOn>0;
    g.style.display=on?"":"none"; if(on) shown++; });
  const empty=c.querySelector("#hubNoMatch"); if(empty) empty.style.display=((q || cls.size) && !shown)?"":"none";
  if(c._hubSyncSel) c._hubSyncSel();
}
/* 2026-11-27: [과제별] 화면을 카드 → 리스트(표)로. 과제 묶음마다 머리 줄(과제명·종류·배점·[수정]·없는 분반 ＋) 아래에
   분반 폴더 한 줄씩. 줄 앞 체크박스로 여러 폴더를 골라 위쪽 막대에서 [기한 변경]·[제출 열기]·[제출 닫기]를 한 번에.
   선택은 새로고침(저장 후 다시 불러오기)해도 남아 있게 모듈 변수에 둔다(사라진 폴더는 뺀다). */
const hubSelected=new Set();
async function loadProfAssignHub(c){
  const wrap=c.querySelector("#hubWrap");
  const [cres, ares]=await Promise.all([apiFetch("professor-classes"), apiFetch("professor-assignments")]);
  if(!wrap.isConnected) return;
  if(!cres.ok || !ares.ok){ wrap.innerHTML=`<p class="hint">불러오지 못했습니다.</p>`; return; }
  const classes=(cres.body&&cres.body.classes)||[];
  const assigns=(ares.body&&ares.body.assignments)||[];
  if(!classes.length && !assigns.length){ wrap.innerHTML=`<p class="hint">아직 수업도 과제도 없습니다. [수업 관리]에서 수업을 먼저 만들어 주세요.</p>`; return; }
  if(!assigns.length){ wrap.innerHTML=`<p class="hint">등록된 과제가 없습니다. [과제 등록]으로 첫 과제를 만들어 보세요.</p>`; return; }
  [...hubSelected].forEach(id=>{ if(!assigns.some(a=>a.id===id)) hubSelected.delete(id); });
  /* 묶기 — 묶음 순서는 가장 최근에 만든 폴더 기준 */
  const groups=new Map();
  assigns.forEach(a=>{ const k=assignHubKey(a); if(!groups.has(k)) groups.set(k, []); groups.get(k).push(a); });
  const list=[...groups.values()].sort((x,y)=>Math.max(...y.map(a=>a.created_at||0))-Math.max(...x.map(a=>a.created_at||0)));
  const reload=()=>loadProfAssignHub(c);
  const labelOf=a=>{ const cl=classes.find(x=>x.id===(a.class_id??null)); return cl?classLabel(cl):"수업 미지정"; };
  const stateHtml=a=>!a.open?`<span class="hub-state closed">닫힘</span>`
    : isAssignPastDue(a)?`<span class="hub-state past">기한 지남</span>`:`<span class="hub-state open">제출 가능</span>`;
  const rowHtml=a=>`<tr class="hub-row${isAssignOpen(a)?"":" closed"}" data-open="${a.id}" data-cls="${a.class_id==null?"none":a.class_id}" title="${esc(labelOf(a))} 제출함 열기">
      <td class="hub-chk"><input type="checkbox" class="hub-sel" value="${a.id}"${hubSelected.has(a.id)?" checked":""} aria-label="${esc(labelOf(a))} 선택"></td>
      <td class="hub-cls">${esc(labelOf(a))}</td>
      <td class="hub-due">${a.due_at?esc(fmtDue(a.due_at)):`<span class="hint">기한 없음</span>`}</td>
      <td class="hub-cnt">${subCount(a)}건 ${gradedCountHtml(a)}</td>
      <td class="hub-st">${stateHtml(a)}</td>
      <td class="hub-act"><button type="button" class="btn ghost sm hub-due-btn" data-due="${a.id}" title="${esc(labelOf(a))} 마감일·시간 설정">${ICONS.edit} 기한</button></td>
    </tr>`;
  const groupHtml=(g,gi)=>{
    const src=g[0];
    const rows=g.slice().sort((x,y)=>{
      const ix=classes.findIndex(cl=>cl.id===(x.class_id??null)), iy=classes.findIndex(cl=>cl.id===(y.class_id??null));
      return (ix<0?1e9:ix)-(iy<0?1e9:iy) || (x.created_at||0)-(y.created_at||0);
    });
    const have=new Set(g.map(a=>a.class_id??null));
    const missing=classes.filter(cl=>!have.has(cl.id));
    const adds=missing.map(cl=>`<button type="button" class="hub-add-btn" data-group="${gi}" data-class="${cl.id}" title="같은 과제(과제명·종류·배점·제출기한)를 ${esc(classLabel(cl))}에 따로 새로 만듭니다">${ICONS.plus} ${esc(classLabel(cl))}</button>`).join("");
    return `<tbody class="hub-lgroup" data-title="${esc(src.title||"")}">
      <tr class="hub-ghead"><td class="hub-chk"><input type="checkbox" class="hub-gsel" data-group="${gi}" aria-label="이 과제의 분반 전체 선택"></td>
        <td colspan="5"><div class="hub-ghead-in">
          <span class="hub-group-title">${ICONS.book} ${esc(src.title||"")}</span>
          <span class="hint">${src.type?esc(TYPE_LABEL[src.type]||src.type)+" 과제":"종류 미지정"}${src.max_score!=null?` · 배점 ${src.max_score}점`:""} · ${have.size}개 분반</span>
          <button type="button" class="btn ghost sm hub-edit-btn" data-edit="${gi}" title="과제명·종류·배점 수정">${ICONS.edit} 수정</button>
        </div>${adds?`<div class="hub-adds"><span class="hint">다른 분반에도 만들기:</span>${adds}</div>`:""}</td></tr>
      ${rows.map(rowHtml).join("")}
    </tbody>`;
  };
  wrap.innerHTML=`<div class="hub-bulk" id="hubBulk">
      <label class="hub-bulk-all"><input type="checkbox" id="hubSelAll"> 전체</label>
      <span class="hub-bulk-n" id="hubSelN">선택한 폴더 없음</span>
      <button type="button" class="btn ghost sm" id="hubBulkDue" disabled>${ICONS.edit} 기한 변경</button>
      <button type="button" class="btn ghost sm" id="hubBulkOpen" disabled>제출 열기</button>
      <button type="button" class="btn ghost sm" id="hubBulkClose" disabled>제출 닫기</button>
      <button type="button" class="btn ghost sm" id="hubBulkClear" disabled>선택 해제</button>
    </div>
    <div class="hub-table-wrap"><table class="hub-table">
      <thead><tr><th class="hub-chk"></th><th>분반</th><th>제출기한</th><th>제출</th><th>상태</th><th></th></tr></thead>
      ${list.map(groupHtml).join("")}
    </table></div>
    <p class="hint" id="hubNoMatch" style="display:none">조건과 맞는 과제가 없습니다.</p>`;
  /* 2026-12-20: 수업(분반)별 필터 — 고른 수업의 폴더 줄만 보이고, 줄이 하나도 없는 과제 묶음은 숨긴다 */
  fillHubClassFilter(c.querySelector("#hubClassSel"), "sh_hubClass", "전체 수업", classes, assigns, ()=>applyHubFilter(c));

  /* 선택 — 검색으로 숨긴 줄은 [전체]·묶음 체크에서 빼고, 일괄 작업도 보이는 줄만 대상으로 한다 */
  const visible=el=>{ const tb=el.closest("tbody"), tr=el.closest("tr"); return (!tb || tb.style.display!=="none") && (!tr || tr.style.display!=="none"); };
  const selIds=()=>[...wrap.querySelectorAll(".hub-sel:checked")].filter(visible).map(i=>Number(i.value));
  const setChk=(el, list)=>{ const on=list.filter(i=>i.checked).length; el.checked=list.length>0 && on===list.length; el.indeterminate=on>0 && on<list.length; };
  const syncSel=()=>{
    if(!wrap.isConnected) return;
    hubSelected.clear(); wrap.querySelectorAll(".hub-sel:checked").forEach(i=>hubSelected.add(Number(i.value)));
    const ids=selIds(), n=ids.length;
    wrap.querySelector("#hubSelN").innerHTML=n?`<b>${n}</b>개 폴더 선택`:"선택한 폴더 없음";
    ["#hubBulkDue","#hubBulkOpen","#hubBulkClose","#hubBulkClear"].forEach(s=>{ wrap.querySelector(s).disabled=!n; });
    wrap.querySelector("#hubBulk").classList.toggle("on", n>0);
    wrap.querySelectorAll(".hub-gsel").forEach(gc=>setChk(gc, [...gc.closest("tbody").querySelectorAll(".hub-sel")].filter(visible)));
    setChk(wrap.querySelector("#hubSelAll"), [...wrap.querySelectorAll(".hub-sel")].filter(visible));
    wrap.querySelectorAll(".hub-row").forEach(r=>r.classList.toggle("sel", r.querySelector(".hub-sel").checked));
  };
  c._hubSyncSel=syncSel;
  wrap.querySelectorAll(".hub-sel").forEach(i=>{ i.onchange=syncSel; i.onclick=e=>e.stopPropagation(); });
  wrap.querySelectorAll(".hub-chk").forEach(td=>{ td.onclick=e=>{ e.stopPropagation(); if(e.target===td){ const i=td.querySelector("input"); if(i){ i.click(); } } }; });
  wrap.querySelectorAll(".hub-gsel").forEach(gc=>{
    gc.onchange=()=>{ gc.closest("tbody").querySelectorAll(".hub-sel").forEach(i=>{ if(visible(i)) i.checked=gc.checked; }); syncSel(); };
  });
  wrap.querySelector("#hubSelAll").onchange=e=>{
    const on=e.target.checked;
    wrap.querySelectorAll(".hub-sel").forEach(i=>{ if(visible(i)) i.checked=on; }); syncSel();
  };
  wrap.querySelector("#hubBulkClear").onclick=()=>{ wrap.querySelectorAll(".hub-sel").forEach(i=>{ i.checked=false; }); syncSel(); };
  applyHubFilter(c);

  /* 일괄 작업 — 폴더마다 professor-assignment POST(보낸 항목만 바뀜) */
  const runBulk=async (btn, ids, makeBody, doneMsg)=>{
    const bar=wrap.querySelector("#hubBulk"); bar.querySelectorAll("button,input").forEach(x=>x.disabled=true);
    const old=btn.innerHTML; btn.textContent="처리 중…";
    const fails=[];
    for(const id of ids){
      const r=await apiFetch("professor-assignment", {method:"POST", body:JSON.stringify({id, ...makeBody(id)})});
      if(!r.ok){ const a=assigns.find(x=>x.id===id); fails.push(`${a?(a.title+" · "+labelOf(a)):id}: ${(r.body&&r.body.error)||"실패"}`); }
    }
    btn.innerHTML=old;
    if(fails.length) alert(`${ids.length-fails.length}개는 ${doneMsg}, ${fails.length}개는 실패했습니다.\n`+fails.join("\n"));
    reload();
  };
  wrap.querySelector("#hubBulkOpen").onclick=e=>{
    const ids=selIds(); if(!ids.length) return;
    const past=ids.filter(id=>{ const a=assigns.find(x=>x.id===id); return a && isAssignPastDue(a); }).length;
    if(past && !confirm(`고른 폴더 중 ${past}개는 제출기한이 지나서, 열어도 기한을 바꾸기 전까지 학생이 제출할 수 없습니다. 계속할까요?`)) return;
    runBulk(e.currentTarget, ids, ()=>({open:1}), "열었고");
  };
  wrap.querySelector("#hubBulkClose").onclick=e=>{
    const ids=selIds(); if(!ids.length) return;
    if(!confirm(`고른 ${ids.length}개 폴더를 닫을까요? 닫으면 학생이 그 과제에 제출할 수 없습니다(이미 낸 제출물은 그대로).`)) return;
    runBulk(e.currentTarget, ids, ()=>({open:0}), "닫았고");
  };
  wrap.querySelector("#hubBulkDue").onclick=()=>{
    const ids=selIds(); if(!ids.length) return;
    const items=ids.map(id=>assigns.find(x=>x.id===id)).filter(Boolean);
    openDueEditModal(items, items.length===1?labelOf(items[0]):`${items.length}개 폴더`, reload);
  };

  wrap.querySelectorAll(".hub-row").forEach(r=>{
    r.onclick=()=>{ profAssignFolderId=Number(r.dataset.open); profReviewId=null; render(); window.scrollTo(0,0); };
  });
  wrap.querySelectorAll(".hub-due-btn").forEach(b=>{
    b.onclick=e=>{
      e.stopPropagation();
      const a=assigns.find(x=>x.id===Number(b.dataset.due)); if(!a) return;
      openDueEditModal([a], labelOf(a), reload);
    };
  });
  /* 2026-11-27: 묶음 머리의 [수정] — 과제명·종류·배점을 분반 폴더 여러 개에 한 번에 */
  wrap.querySelectorAll(".hub-edit-btn").forEach(b=>{
    b.onclick=()=>openHubGroupEditModal(list[Number(b.dataset.edit)], classes, reload);
  });
  wrap.querySelectorAll(".hub-add-btn").forEach(b=>{
    b.onclick=async ()=>{
      if(b.disabled) return;
      const g=list[Number(b.dataset.group)], cid=Number(b.dataset.class);
      /* 원본 설정 — 묶음에서 가장 최근에 만든 폴더 */
      const src=g.slice().sort((x,y)=>(y.created_at||0)-(x.created_at||0))[0];
      const old=b.innerHTML;
      b.disabled=true; b.classList.add("busy"); b.textContent="만드는 중…";
      const r=await apiFetch("professor-assignments", {method:"POST", body:JSON.stringify({
        title:String(src.title||"").replace(/\s+/g," ").trim(), dueAt:src.due_at||null, classIds:[cid], type:src.type||null, maxScore:src.max_score!=null?src.max_score:null})});
      if(!r.ok){ alert((r.body&&r.body.error)||"만들지 못했습니다."); b.disabled=false; b.classList.remove("busy"); b.innerHTML=old; return; }
      reload();
    };
  });
}

/* unix초 → <input type="date">가 쓰는 "YYYY-MM-DD" (현지 시간 기준) */
function unixToDateInput(sec){
  if(!sec) return "";
  const d=new Date(sec*1000);
  const p=n=>String(n).padStart(2,"0");
  return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`;
}
/* 제출기한의 시각 부분 (2026-09-15)
   [시간 지정]을 켜지 않으면 그날 23:59로 저장한다 — 예전에 날짜만 고르던 때와 같은 뜻(그날까지).
   그래서 23:59로 저장된 기한은 "시간 미지정"으로 되돌려 읽는다(예전에 만든 과제도 그대로 맞는다).
   분은 10분 단위로 내림한다(저장된 값이 15분이면 10분 칸이 선택됨). */
const DUE_END_H=23, DUE_END_M=59;
function dueTimeState(sec){
  if(!sec) return {on:false, h:"23", m:"50"};
  const d=new Date(sec*1000), p=n=>String(n).padStart(2,"0");
  const hh=d.getHours(), mm=d.getMinutes();
  if(hh===DUE_END_H && mm>=DUE_END_M) return {on:false, h:"23", m:"50"};
  return {on:true, h:p(hh), m:p(Math.floor(mm/10)*10)};
}
/* 목록에 보여줄 제출기한 — 시간 미지정(23:59)이면 날짜만, 지정했으면 시각까지 */
function fmtDue(sec){
  if(!sec) return "-";
  const d=new Date(sec*1000);
  return (d.getHours()===DUE_END_H && d.getMinutes()>=DUE_END_M) ? fmtDate(sec) : fmtDateTime(sec);
}
/* 2026-10-08: 제출 가능 = 마감 스위치가 켜져 있고 제출기한이 아직 안 지났을 때 (서버 student-submit과 같은 기준) */
function isAssignPastDue(a){ return !!a.due_at && Date.now()/1000>Number(a.due_at); }
function isAssignOpen(a){ return !!a.open && !isAssignPastDue(a); }
function openNewAssignmentModal(classId){ openAssignmentModal(classId, null); }

/* 2026-11-20: 과제 관리 허브 — 과제 폴더(분반 칸) 하나의 제출기한만 바꾸는 작은 창.
   같은 과제라도 분반마다 폴더가 따로라서, 여기서 바꾼 기한은 그 분반 폴더에만 적용된다.
   서버는 { id, dueAt }만 보내면 기한만 바꾼다(professor-assignment POST). 시간 규칙은 등록 창과 같다
   ([시간 지정]을 끄면 그날 23:59, 10분 단위, 날짜를 비우면 기한 없음).
   2026-11-27: 폴더 배열을 받는다 — 체크박스로 여러 폴더를 골랐을 때 같은 기한을 한 번에 적용(폴더마다 POST). */
function openDueEditModal(items, label, onSaved){
  if(!Array.isArray(items)) items=[items];
  const multi=items.length>1;
  /* 처음 보여줄 값 — 고른 폴더의 기한이 모두 같으면 그 값, 다르면 비워둔다 */
  const same=items.every(x=>(x.due_at||null)===(items[0].due_at||null));
  const a={title: multi?"":items[0].title, due_at: same?items[0].due_at:null};
  const overlay=document.createElement("div"); overlay.className="plot-modal-overlay";
  const close=()=>{ if(overlay.isConnected) document.body.removeChild(overlay); };
  overlay.onclick=e=>{ if(e.target===overlay) close(); };
  const box=document.createElement("div"); box.className="plot-modal";
  const top=document.createElement("div"); top.className="plot-picker-top";
  const ttl=document.createElement("span"); ttl.className="plot-picker-title"; ttl.textContent="마감일·시간 설정";
  top.append(ttl, iconBtn(ICONS.close,"닫기",close));
  box.appendChild(top);
  const t=dueTimeState(a.due_at);
  box.insertAdjacentHTML("beforeend",
    (multi
      ? `<p class="hint" style="margin:0 0 8px"><b>${esc(label)}</b>에 같은 기한을 적용합니다${same?"":" (지금 기한이 서로 달라 칸을 비워 두었습니다)"}.<br>
           <span class="due-multi-list">${esc([...new Set(items.map(x=>String(x.title||"").trim()))].join(", "))}</span></p>`
      : `<p class="hint" style="margin:0 0 8px"><b>${esc(a.title||"")}</b> · ${esc(label)}<br>이 분반의 과제 폴더에만 적용됩니다(다른 분반 기한은 그대로).</p>`)+
    `
     <label>제출기한</label>
     <div class="due-row">
       <input type="date" id="dueEditDate" value="${unixToDateInput(a.due_at)}">
       <label class="due-time-on"><input type="checkbox" id="dueEditTimeOn"${t.on?" checked":""}> 시간 지정</label>
       <select id="dueEditH" title="시 (24시간)"${t.on?"":" disabled"}>${Array.from({length:24},(_,i)=>String(i).padStart(2,"0")).map(h=>`<option value="${h}"${h===t.h?" selected":""}>${h}시</option>`).join("")}</select>
       <select id="dueEditM" title="분 (10분 단위)"${t.on?"":" disabled"}>${["00","10","20","30","40","50"].map(m=>`<option value="${m}"${m===t.m?" selected":""}>${m}분</option>`).join("")}</select>
     </div>
     <p class="hint" style="margin:4px 0 0">[시간 지정]을 켜지 않으면 그날 23:59까지입니다. 날짜를 비우면 기한이 없습니다.</p>
     <div style="display:flex;gap:8px;margin-top:14px">
       <button class="btn ghost" id="dueEditClear" style="flex:1">기한 없애기</button>
       <button class="btn" id="dueEditSave" style="flex:2">저장</button>
     </div>`);
  overlay.appendChild(box); document.body.appendChild(overlay);
  const on=box.querySelector("#dueEditTimeOn");
  on.onchange=()=>{ box.querySelector("#dueEditH").disabled=!on.checked; box.querySelector("#dueEditM").disabled=!on.checked; };
  const save=async (dueAt, btn)=>{
    btn.disabled=true;
    const fails=[];
    for(const x of items){
      const r=await apiFetch("professor-assignment", {method:"POST", body:JSON.stringify({id:x.id, dueAt})});
      if(!r.ok) fails.push((r.body&&r.body.error)||"저장에 실패했습니다.");
    }
    btn.disabled=false;
    if(fails.length){
      alert(multi?`${items.length-fails.length}개는 저장했고 ${fails.length}개는 실패했습니다.\n${fails[0]}`:fails[0]);
      if(fails.length===items.length) return;
    }
    close(); if(typeof onSaved==="function") onSaved();
  };
  box.querySelector("#dueEditSave").onclick=e=>{
    const d=box.querySelector("#dueEditDate").value;
    if(multi && !d){ alert("날짜를 골라 주세요. 기한을 모두 없애려면 [기한 없애기]를 누르세요."); return; }
    const tm=on.checked ? `${box.querySelector("#dueEditH").value}:${box.querySelector("#dueEditM").value}:00` : "23:59:59";
    save(d ? Math.floor(new Date(`${d}T${tm}`).getTime()/1000) : null, e.currentTarget);
  };
  box.querySelector("#dueEditClear").onclick=e=>{
    if(multi ? !confirm(`고른 ${items.length}개 폴더의 제출기한을 모두 없앨까요?`) : (a.due_at && !confirm("이 분반 과제의 제출기한을 없앨까요?"))) return;
    save(null, e.currentTarget);
  };
}

/* 2026-11-27: 과제 관리 허브 — 과제 묶음(같은 과제명·종류의 분반 폴더들)의 과제명·종류·배점 수정.
   적용할 분반을 체크로 고른다(처음엔 전부). 고른 분반 폴더마다 professor-assignment POST로
   { id, title, type, maxScore }만 보내므로 제출기한·마감·제출물은 그대로다.
   일부 분반만 바꾸면 과제명·종류가 달라진 폴더는 허브에서 다른 묶음으로 나뉘어 보인다. */
function openHubGroupEditModal(g, classes, onSaved){
  const src=g.slice().sort((x,y)=>(y.created_at||0)-(x.created_at||0))[0];
  const overlay=document.createElement("div"); overlay.className="plot-modal-overlay";
  const close=()=>{ if(overlay.isConnected) document.body.removeChild(overlay); };
  overlay.onclick=e=>{ if(e.target===overlay) close(); };
  const box=document.createElement("div"); box.className="plot-modal";
  const top=document.createElement("div"); top.className="plot-picker-top";
  const ttl=document.createElement("span"); ttl.className="plot-picker-title"; ttl.textContent="과제 수정";
  top.append(ttl, iconBtn(ICONS.close,"닫기",close));
  box.appendChild(top);
  const labelOf=a=>{ const cl=classes.find(x=>x.id===(a.class_id??null)); return cl?classLabel(cl):"수업 미지정"; };
  const typeOpts=Object.keys(TYPE_LABEL).map(k=>`<option value="${k}"${src.type===k?" selected":""}>${esc(TYPE_LABEL[k])}</option>`).join("");
  box.insertAdjacentHTML("beforeend",
    `<label>과제명</label><input type="text" id="hubEditTitle" value="${esc(src.title||"")}">
     <label>과제 종류</label>
     <select id="hubEditType"><option value="none"${src.type?"":" selected"}>지정 안 함(어느 탭에서든 제출 가능)</option>${typeOpts}</select>
     <label>배점 (선택 · 비워두면 배점 없음)</label>
     <input type="number" id="hubEditMax" min="0" step="0.5" value="${src.max_score!=null?src.max_score:""}">
     <label>적용할 분반 <span class="hint">(체크한 분반의 과제 폴더만 바뀝니다 — 제출기한·마감·제출물은 그대로)</span></label>
     <div id="hubEditClasses" class="notice-class-list">${g.map(a=>
       `<label class="notice-class-chk"><input type="checkbox" value="${a.id}" checked> ${esc(labelOf(a))} <span class="hint">(제출 ${subCount(a)}건)</span></label>`).join("")}</div>
     <p class="hint" style="margin:4px 0 0">일부 분반만 바꾸면, 과제명·종류가 달라진 폴더는 목록에서 다른 과제로 나뉘어 보입니다.</p>
     <button class="btn" id="hubEditSave" style="margin-top:14px;width:100%">변경 내용 저장</button>`);
  overlay.appendChild(box); document.body.appendChild(overlay);
  const titleEl=box.querySelector("#hubEditTitle"); titleEl.focus(); titleEl.select();
  box.querySelector("#hubEditSave").onclick=async e=>{
    const btn=e.currentTarget;
    const title=titleEl.value.replace(/\s+/g," ").trim();
    if(!title){ alert("과제명을 입력해주세요."); return; }
    const typeVal=box.querySelector("#hubEditType").value;
    const maxStr=(box.querySelector("#hubEditMax").value||"").trim();
    const maxScore = maxStr==="" ? null : Number(maxStr);
    if(maxScore!==null && !(Number.isFinite(maxScore) && maxScore>=0)){ alert("배점은 0 이상의 숫자로 입력해주세요."); return; }
    const ids=[...box.querySelectorAll("#hubEditClasses input:checked")].map(i=>Number(i.value));
    if(!ids.length){ alert("적용할 분반을 하나 이상 골라주세요."); return; }
    btn.disabled=true; btn.textContent="저장 중…";
    const fails=[];
    for(const id of ids){
      const r=await apiFetch("professor-assignment", {method:"POST", body:JSON.stringify({id, title, type:typeVal==="none"?null:typeVal, maxScore})});
      if(!r.ok){ const a=g.find(x=>x.id===id); fails.push(`${labelOf(a)}: ${(r.body&&r.body.error)||"실패"}`); }
    }
    if(fails.length){ alert("일부 분반은 저장하지 못했습니다.\n"+fails.join("\n")); btn.disabled=false; btn.textContent="변경 내용 저장"; if(fails.length<ids.length && typeof onSaved==="function") onSaved(); return; }
    close(); if(typeof onSaved==="function") onSaved();
  };
}

/* 과제 등록 / 설정 변경 공용 모달 (2026-09-08:등록 후에도 과제명·제출기한·수업·마감 여부를 고칠 수
   있게 확장. 예전에는 마감 스위치만 바꿀 수 있어서, 과제명을 잘못 적으면 과제를 지우고 다시 만드는
   수밖에 없었고 그때 학생 제출물까지 함께 사라졌다) */
/* 2026-11-17: onSaved를 주면 저장 후 그걸 부른다(과제 관리 허브). classId가 null이면 등록 화면에서 처음엔 아무 수업도 체크하지 않는다 */
function openAssignmentModal(classId, assignment, onSaved){
  const editing=!!assignment;
  const overlay=document.createElement("div"); overlay.className="plot-modal-overlay";
  overlay.onclick=e=>{ if(e.target===overlay) document.body.removeChild(overlay); };
  const box=document.createElement("div"); box.className="plot-modal";
  const top=document.createElement("div"); top.className="plot-picker-top";
  const ttl=document.createElement("span"); ttl.className="plot-picker-title"; ttl.textContent=editing?"과제 설정 변경":"과제 등록";
  top.append(ttl, iconBtn(ICONS.close,"닫기",()=>document.body.removeChild(overlay)));
  box.appendChild(top);
  /* 2026-09-12: 과제 종류 — 지정해두면 학생은 그 종류의 탭에서만 이 과제에 제출할 수 있다
     (예: "글쓰기" 과제에 플롯을 제출하던 실수 방지). 미지정이면 예전처럼 모든 종류를 받는다. */
  const dueTime=dueTimeState(editing?assignment.due_at:null);
  const typeOpts=Object.keys(TYPE_LABEL).map(k=>
    `<option value="${k}"${(editing&&assignment.type===k)?" selected":""}>${esc(TYPE_LABEL[k])}</option>`).join("");
  box.insertAdjacentHTML("beforeend",
    `<label>과제명</label><input type="text" id="newAssignTitle" placeholder="예: 1차 기획서 과제" value="${editing?esc(assignment.title||""):""}">
     <label>과제 종류</label>
     <select id="newAssignType"><option value="none"${(editing&&assignment.type)?"":" selected"}>지정 안 함(어느 탭에서든 제출 가능)</option>${typeOpts}</select>
     <p class="hint" style="margin:4px 0 0" id="newAssignTypeHint">종류를 지정하면 학생이 그 탭에서 제출할 때만 이 과제가 목록에 보입니다.</p>
     <label>배점 (선택 · 비워두면 배점 없음)</label>
     <input type="number" id="newAssignMax" min="0" step="0.5" placeholder="예: 20" value="${(editing&&assignment.max_score!=null)?assignment.max_score:""}">
     <p class="hint" style="margin:4px 0 0">이 과제가 몇 점짜리인지 적어두는 값입니다. 과제 목록과 제출함에 표시되고, 점수를 매길 때 기준(/ N점)으로 보입니다.</p>
     <label>제출기한 (선택 · 비워두면 기한 없음)</label>
     <div class="due-row">
       <input type="date" id="newAssignDue" value="${editing?unixToDateInput(assignment.due_at):""}">
       <label class="due-time-on"><input type="checkbox" id="newAssignDueTimeOn"${dueTime.on?" checked":""}> 시간 지정</label>
       <select id="newAssignDueH" title="시 (24시간)"${dueTime.on?"":" disabled"}>${Array.from({length:24},(_,i)=>String(i).padStart(2,"0")).map(h=>`<option value="${h}"${h===dueTime.h?" selected":""}>${h}시</option>`).join("")}</select>
       <select id="newAssignDueM" title="분 (10분 단위)"${dueTime.on?"":" disabled"}>${["00","10","20","30","40","50"].map(m=>`<option value="${m}"${m===dueTime.m?" selected":""}>${m}분</option>`).join("")}</select>
     </div>
     <p class="hint" style="margin:4px 0 0">[시간 지정]을 켜면 24시간 · 10분 단위로 고를 수 있고, 켜지 않으면 그날 23:59까지입니다. 날짜를 비워두면 기한이 없습니다.</p>
     ${editing?`<label>소속 수업</label><select id="newAssignClass"><option value="none">수업 미지정(전체 공개)</option></select>
     <label style="display:flex;align-items:center;gap:8px;margin-top:12px">
       <input type="checkbox" id="newAssignOpen" style="width:auto;margin:0"${assignment.open?" checked":""}> 학생이 제출할 수 있음(마감 안 함)
     </label>`:`<label>만들 수업 <span class="hint">(여러 개 고르면 같은 설정의 과제 폴더가 수업마다 <b>따로</b> 하나씩 생깁니다 — 제출함·마감은 수업별로 따로 관리)</span></label>
     <div id="newAssignClassList" class="notice-class-list"><p class="hint">불러오는 중…</p></div>`}
     <button class="btn" id="newAssignSaveBtn" style="margin-top:14px;width:100%">${editing?"변경 내용 저장":"등록"}</button>`);
  overlay.appendChild(box); document.body.appendChild(overlay);

  /* 2026-09-15: "파일 제출"을 고르면 이 종류가 어떤 과제인지 바로 알려준다
     (다른 종류와 달리 작품 탭이 아니라 [파일 과제] 탭에서 파일만 받는다) */
  const typeSel=box.querySelector("#newAssignType"), typeHint=box.querySelector("#newAssignTypeHint");
  const syncTypeHint=()=>{
    if(!typeSel || !typeHint) return;
    typeHint.innerHTML = typeSel.value==="file"
      ? `학생은 왼쪽 <b>[파일 과제]</b> 탭에서 <b>jpg · png · clip</b> 파일을 올려 냅니다(파일 하나당 ${FILE_MAX_MB}MB, 한 번에 ${FILE_MAX_COUNT}개까지).
         작품 내용(다른 탭)과는 연결되지 않으며, 제출함에서 jpg · png는 바로 보이고 clip은 내려받게 됩니다.`
      : "종류를 지정하면 학생이 그 탭에서 제출할 때만 이 과제가 목록에 보입니다.";
  };
  if(typeSel){ typeSel.onchange=syncTypeHint; syncTypeHint(); }

  /* [시간 지정] 체크를 끄면 시·분 칸을 잠근다(끈 상태로 저장하면 23:59) */
  const dueOnChk=box.querySelector("#newAssignDueTimeOn");
  dueOnChk.onchange=()=>{
    box.querySelector("#newAssignDueH").disabled=!dueOnChk.checked;
    box.querySelector("#newAssignDueM").disabled=!dueOnChk.checked;
  };

  // 수업 이동용 목록은 열어본 뒤 채운다(등록 화면에서는 이미 그 수업 안에 있으므로 필요 없음)
  if(editing){
    const sel=box.querySelector("#newAssignClass");
    apiFetch("professor-classes").then(res=>{
      if(!overlay.isConnected || !sel) return;
      const classes=(res.ok && res.body && res.body.classes)||[];
      classes.forEach(cl=>{
        const op=document.createElement("option");
        op.value=String(cl.id); op.textContent=cl.name||("수업 "+cl.id);
        sel.appendChild(op);
      });
      sel.value = assignment.class_id ? String(assignment.class_id) : "none";
    });
  }
  /* 2026-11-17: 등록 화면 — 같은 과제를 여러 수업에 동시에(수업마다 별도 폴더로) 만든다. 처음엔 지금 수업만 체크.
     목록을 못 불러오면 예전처럼 지금 수업에만 만든다. */
  let createClassesLoaded=false;
  if(!editing){
    const list=box.querySelector("#newAssignClassList");
    apiFetch("professor-classes").then(res=>{
      if(!overlay.isConnected || !list) return;
      const classes=(res.ok && res.body && res.body.classes)||[];
      if(!classes.length){ list.innerHTML=`<p class="hint">지금 보고 있는 수업에만 만듭니다.</p>`; return; }
      const cur=classId==null?"":classId==="none"?"none":String(classId);
      const rows=classes.map(cl=>({v:String(cl.id), label:classLabel(cl)}));
      if(cur==="none") rows.unshift({v:"none", label:"수업 미지정(전체 공개)"});
      else if(cur==="") rows.push({v:"none", label:"수업 미지정(전체 공개)"});
      list.innerHTML=rows.map(r=>`<label class="notice-class-chk"><input type="checkbox" value="${r.v}"${r.v===cur?" checked":""}> ${esc(r.label)}</label>`).join("");
      createClassesLoaded=true;
      const syncBtn=()=>{ const n=list.querySelectorAll("input:checked").length;
        box.querySelector("#newAssignSaveBtn").textContent = n>1 ? `${n}개 수업에 각각 등록` : "등록"; };
      list.querySelectorAll("input").forEach(i=>{ i.onchange=syncBtn; });
    });
  }

  box.querySelector("#newAssignSaveBtn").onclick=async ()=>{
    const btn=box.querySelector("#newAssignSaveBtn");
    const title=box.querySelector("#newAssignTitle").value.trim();
    if(!title){ alert("과제명을 입력해주세요."); return; }
    const dueStr=box.querySelector("#newAssignDue").value;
    const useTime=box.querySelector("#newAssignDueTimeOn").checked;
    const dueH=box.querySelector("#newAssignDueH").value, dueM=box.querySelector("#newAssignDueM").value;
    /* 시간을 지정하지 않으면 그날 23:59:59 — 예전(날짜만 고르던 때)과 같은 뜻 */
    const dueTimeStr = useTime ? `${dueH}:${dueM}:00` : "23:59:59";
    const dueAt=dueStr ? Math.floor(new Date(`${dueStr}T${dueTimeStr}`).getTime()/1000) : null;
    /* 2026-09-22: 배점 — 비워두면 null(배점 없음) */
    const maxStr=(box.querySelector("#newAssignMax").value||"").trim();
    const maxScoreVal = maxStr==="" ? null : Number(maxStr);
    if(maxScoreVal!==null && !(Number.isFinite(maxScoreVal) && maxScoreVal>=0)){ alert("배점은 0 이상의 숫자로 입력해주세요."); return; }
    btn.disabled=true;
    let r;
    if(editing){
      const selEl=box.querySelector("#newAssignClass");
      const payload={id:assignment.id, title, dueAt, open:box.querySelector("#newAssignOpen").checked?1:0,
        type: box.querySelector("#newAssignType").value==="none" ? null : box.querySelector("#newAssignType").value,
        maxScore: maxScoreVal};
      // 수업 목록이 아직 안 채워졌으면(네트워크 지연) 수업은 건드리지 않는다
      if(selEl && selEl.options.length>1) payload.classId = selEl.value==="none" ? null : Number(selEl.value);
      r=await apiFetch("professor-assignment", {method:"POST", body:JSON.stringify(payload)});
    }else{
      const typeVal=box.querySelector("#newAssignType").value;
      let classIds=[classId==="none"?null:classId];
      if(classId==null && !createClassesLoaded){ btn.disabled=false; alert("수업 목록을 아직 불러오지 못했습니다. 잠시 후 다시 눌러 주세요."); return; }
      if(createClassesLoaded){
        classIds=[...box.querySelectorAll("#newAssignClassList input:checked")].map(i=>i.value==="none"?null:Number(i.value));
        if(!classIds.length){ btn.disabled=false; alert("과제를 만들 수업을 하나 이상 골라주세요."); return; }
      }
      r=await apiFetch("professor-assignments", {method:"POST", body:JSON.stringify({title, dueAt,
        classIds, type: typeVal==="none"?null:typeVal, maxScore: maxScoreVal})});
    }
    btn.disabled=false;
    if(r.ok){ if(overlay.isConnected) document.body.removeChild(overlay); if(typeof onSaved==="function") onSaved(); else renderProfAssignList(classId); }
    else alert((r.body&&r.body.error)||(editing?"저장에 실패했습니다.":"등록에 실패했습니다."));
  };
}

/* 과제 폴더 — 제출한 학생 목록 (교수). "과제 관리" 탭 안에서 페이지처럼 전환(팝업 아님) */
function rProfAssignmentFolder(id){
  const c=document.createElement("div"); c.className="card";
  c.innerHTML=`<div class="assign-folder-actions">
      <button class="btn ghost sm" id="assignBackBtn">${ICONS.close} 과제 목록으로</button>
      <button class="btn ghost sm" id="assignPdfBtn" disabled>${ICONS.download} PDF 내보내기</button>
      <button class="btn ghost sm" id="assignImgBtn" style="display:none" disabled>${ICONS.download} 이미지 내보내기</button>
      ${profRefreshBarHtml("assignFolderRefresh")}
    </div>
    <h2 id="assignFolderTitle">${ICONS.book} 불러오는 중…</h2>
    <div id="assignMaxBar"></div>
    <div id="assignMismatchBar"></div>
    <div id="assignFolderWrap"><p class="hint">불러오는 중…</p></div>`;
  app.appendChild(c);
  c.querySelector("#assignBackBtn").onclick=()=>{ profAssignFolderId=null; render(); };
  assignFolderSig="";
  bindProfRefreshBar(c, "assignFolderRefresh", ()=>loadProfAssignmentFolder(c, id));
  loadProfAssignmentFolder(c, id);
}
/* 제출함 "내용"만 다시 불러오기 — [새로고침] 버튼과 자동 새로고침이 이 함수를 부른다.
   화면 껍데기를 만드는 rProfAssignmentFolder를 다시 부르면 카드가 하나 더 붙기 때문에(2026-09-14
   같은 버그를 이미 겪음) 목록을 채우는 부분만 이렇게 떼어 두었다. */
async function loadProfAssignmentFolder(c, id){
  const res=await apiFetch("professor-assignment?id="+id);
  if(!c.isConnected) return;
  profRefreshStamp("assignFolderRefresh");
  const titleEl=document.getElementById("assignFolderTitle");
  const wrap=document.getElementById("assignFolderWrap");
  const pdfBtn=c.querySelector("#assignPdfBtn");
  if(!res.ok || !res.body){ if(titleEl) titleEl.textContent="불러오지 못했습니다"; return; }
  const assignment=res.body.assignment, submissions=res.body.submissions||[];
  if(titleEl) titleEl.innerHTML=`${ICONS.book} ${esc(assignment.title)} — 제출함`;
  /* 2026-09-22: 배점(만점)을 제출함에서 바로 고칠 수 있게 한다 — 과제 설정 모달을 열지 않아도 된다.
     여기서 바꾼 값은 과제 폴더 자체의 값(assignments.max_score)이라 과제 목록에도 함께 반영된다.
     입력하는 중에는 자동 새로고침이 칸을 다시 그리지 않도록 건너뛴다. */
  const maxBar=document.getElementById("assignMaxBar");
  const maxInpOld=maxBar && maxBar.querySelector("#assignMaxInput");
  if(maxBar && !(maxInpOld && document.activeElement===maxInpOld)){
    maxBar.innerHTML=`<p class="hint" style="display:flex;align-items:center;gap:8px;margin:0 0 10px;flex-wrap:wrap">
      <span class="score-box">배점(만점)
        <input type="number" class="submit-score-input" id="assignMaxInput" min="0" step="0.5" placeholder="없음"
          value="${assignment.max_score!=null?assignment.max_score:""}" title="이 과제가 몇 점짜리인지 정해둡니다. 비워두면 배점 없음입니다.">
        <span class="hint">점</span></span>
      <span>비워두면 배점 없음입니다. 정해두면 아래 학생마다 있는 점수 칸에 기준(/ N점)으로 보입니다.</span></p>`;
    const maxInp=maxBar.querySelector("#assignMaxInput");
    maxInp.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); maxInp.blur(); } };
    maxInp.onchange=async ()=>{
      const raw=String(maxInp.value).trim();
      const ms = raw==="" ? null : Number(raw);
      if(ms!==null && !(Number.isFinite(ms) && ms>=0)){ alert("배점은 0 이상의 숫자로 입력해주세요."); maxInp.focus(); return; }
      maxInp.disabled=true;
      const r=await apiFetch("professor-assignment", {method:"POST", body:JSON.stringify({id:assignment.id, maxScore:ms})});
      maxInp.disabled=false;
      if(!r.ok){ alert((r.body&&r.body.error)||"배점을 저장하지 못했습니다."); return; }
      maxInp.classList.add("saved"); setTimeout(()=>maxInp.classList.remove("saved"), 1200);
      /* 학생별 점수 칸의 "/ N점" 표시를 새 배점으로 다시 그린다 */
      assignFolderSig=""; profAssignSig="";
      loadProfAssignmentFolder(c, id);
    };
  }
  /* PDF 일괄 다운로드가 돌고 있는 중이면(dataset.busy) 버튼을 건드리지 않는다 —
     자동 새로고침이 진행 표시를 지우고 버튼을 다시 켜 버리는 것을 막는다 */
  if(pdfBtn && !pdfBtn.dataset.busy){
    pdfBtn.disabled=!submissions.length;
    pdfBtn.onclick=()=>bulkDownloadAssignmentPdfs(assignment, submissions, pdfBtn);
  }
  /* 2026-10-05: 이미지 내보내기 — 콘티·파일 과제에서만 보인다 */
  const imgBtn=c.querySelector("#assignImgBtn");
  if(imgBtn && !imgBtn.dataset.busy){
    const imgTypes=s=>s.type==="storyboard"||s.type==="file";
    const showImg = assignment.type ? imgTypes(assignment) : submissions.some(imgTypes);
    imgBtn.style.display=showImg?"":"none";
    const imgSubs=submissions.filter(imgTypes);
    imgBtn.disabled=!imgSubs.length;
    imgBtn.onclick=()=>bulkDownloadAssignmentImages(assignment, imgSubs, imgBtn);
  }
  /* 2026-12-12: 과제함 종류와 다른 종류로 낸 제출물 — 「과제명 (잘못 제출)」 과제함으로 모아 정리 */
  const misBar=document.getElementById("assignMismatchBar");
  const mismatched=assignment.type?submissions.filter(s=>s.type!==assignment.type):[];
  if(misBar){
    const misTypes=[...new Set(mismatched.map(s=>s.type_label||s.type))];
    misBar.innerHTML=mismatched.length?`<div class="mismatch-bar">
      <span>이 과제함은 <b>${esc(TYPE_LABEL[assignment.type]||assignment.type)}</b> 과제인데, 다른 종류(${esc(misTypes.join(", "))})로 낸 제출물이 <b>${mismatched.length}건</b> 있습니다.
        <span class="hint">과제 종류 제한이 생기기 전에 낸 것입니다.</span></span>
      <button type="button" class="btn sm" id="assignMismatchBtn">정리하기</button></div>`:"";
    const mb=misBar.querySelector("#assignMismatchBtn");
    if(mb) mb.onclick=()=>openMoveMismatchModal(assignment, mismatched, ()=>{ assignFolderSig=""; profAssignSig=""; loadProfAssignmentFolder(c, id); });
  }
  if(!submissions.length){ wrap.innerHTML=`<p class="hint">아직 제출한 학생이 없습니다.</p>`; assignFolderSig=""; return; }
  /* 2026-09-15: 재제출 차수 — 서버가 학생(·종류)당 한 줄(최신 차수)만 내려주고, 이전 차수는
     s.rounds 목록으로 함께 온다. 예전에는 재제출할 때마다 줄이 늘어 같은 학생의 옛 제출물과
     새 제출물이 섞여 보였다. */
  /* 2026-09-15(2): 줄마다 드롭다운을 놓으니 목록이 가로로 너무 길어져서, 작은 [이전 버전] 버튼
     하나로 합치고 목록은 팝업에서 고르게 했다. 버튼에 필요한 자료는 아래 map을 도는 동안 모아둔다. */
  const historyMap={};
  const listHtml=`<div class="submit-assign-list submit-assign-list--compact">${submissions.map(s=>{
    /* version_count는 버전 테이블 기준(2026-08-20 이 기능 이후 저장분만) — 그 이전에 저장된 첨삭 1건은
       버전 테이블엔 없지만 has_feedback만으로도 "버전 1" 하나로 취급해 보여준다(서버 GET과 동일한 규칙) */
    const effCount = s.version_count || (s.has_feedback?1:0);
    /* 2026-09-08: "과제 확인" — 첨삭을 하지 않았어도 읽어봤다는 표시를 남길 수 있다(학생 화면에도 보임) */
    const isChecked = !!s.checked_at;
    const rounds = Array.isArray(s.rounds)?s.rounds:[];
    const roundNo = s.round || rounds.length || 1;
    const hasHistory = rounds.length>1 || effCount>1;
    if(hasHistory) historyMap[s.id]={
      id:s.id, studentName:s.student_name, typeLabel:s.type_label,
      rounds, roundNo, versionCount:effCount,
    };
    /* 2026-09-15: 피드백이 끝난 학생과 아직 손대지 않은 학생을 색으로 구분한다
       (첨삭 완료 = 초록, 확인함만 = 노랑, 아무것도 안 했으면 흰색) */
    const rowState = s.has_feedback ? " row-done" : (isChecked ? " row-checked" : "");
    return `<div class="submit-assign-row${rowState}">
      <button type="button" class="submit-assign-item" data-id="${s.id}">
        <b>${esc(s.student_name)}</b> <span class="hint">(${esc(s.student_username)})</span>
        <span class="assign-type-badge${assignment.type&&s.type!==assignment.type?" type-mismatch":""}"${assignment.type&&s.type!==assignment.type?` title="이 과제함 종류(${esc(TYPE_LABEL[assignment.type]||assignment.type)})와 다른 제출물"`:""}>${esc(s.type_label)}</span>${roundNo>1?`<span class="assign-type-badge round-badge">${roundNo}차 제출</span>`:""}
        <span class="hint">제출 ${fmtDateTime(s.submitted_at)}</span>
      </button>
      ${scoreInputHtml(s.id, s.score, assignment.max_score!=null?assignment.max_score:null)}
      <div class="submit-row-btns">
        <button type="button" class="btn ghost sm submit-check-btn${isChecked?" checked":""}" data-id="${s.id}" data-checked="${isChecked?1:0}" title="첨삭과 별개로, 이 제출물을 확인했다는 표시입니다">${isChecked?ICONS.check+" 확인함":"과제 확인"}</button>${hasHistory?`
        <button type="button" class="btn ghost sm submit-history-btn" data-id="${s.id}" title="이전 제출 차수와 지난 첨삭 버전을 골라 볼 수 있습니다">이전 버전</button>`:""}
      </div>
    </div>`;
  }).join("")}</div>`;
  /* 점수를 입력하는 중(칸에 커서가 있음)에는 자동 새로고침이 화면을 다시 그려 입력을 지우지 않게 한다 */
  const activeEl=document.activeElement;
  if(activeEl && activeEl.classList && activeEl.classList.contains("submit-score-input") && wrap.contains(activeEl)) return;
  if(assignFolderSig===listHtml) return;   // 바뀐 게 없으면 그대로 둔다
  assignFolderSig=listHtml;
  wrap.innerHTML=listHtml;
  bindSubmitCheckBtns(wrap);
  bindScoreInputs(wrap);
  wrap.querySelectorAll(".submit-assign-item").forEach(btn=>{
    btn.onclick=()=>{ profReviewId=Number(btn.dataset.id); profReviewVersion=null; render(); window.scrollTo(0,0); };
  });
  /* [이전 버전] — 제출 차수와 지난 첨삭 버전을 한 팝업에서 고른다 */
  wrap.querySelectorAll(".submit-history-btn").forEach(btn=>{
    btn.onclick=(e)=>{ e.stopPropagation(); openSubmitHistoryModal(historyMap[btn.dataset.id]); };
  });
}

/* ===== 종류가 다른 제출물 정리 (2026-12-12) =====
   예: 「글쓰기」 과제함에 낸 플롯 → 같은 분반에 「원래 과제명 (잘못 제출)」 과제함을 만들어(있으면 다시 씀) 종류와 상관없이 모두 모은다
   (professor-move-submissions). 기존 플롯 과제함으로 옮기면 플롯 과제가 여러 개일 때 섞이므로 따로 모아둔다.
   새 과제함은 종류 미지정 · 제출 닫힘. 재제출 차수 · 첨삭 · 점수가 함께 간다. */
async function openMoveMismatchModal(assignment, mismatched, onDone){
  const names=[...new Map(mismatched.map(s=>[s.student_id+"|"+s.type, `· ${s.student_name||""}(${s.student_username||""}) — ${s.type_label||TYPE_LABEL[s.type]||s.type}${(s.round_count||1)>1?` ${s.round_count}개 차수`:""}`])).values()];
  const target=String(assignment.title||"").trim()+" (잘못 제출)";
  const list=names.length>15?names.slice(0,15).join("\n")+`\n… 외 ${names.length-15}건`:names.join("\n");
  if(!confirm(`「${assignment.title}」(${TYPE_LABEL[assignment.type]||assignment.type})에 다른 종류로 낸 제출물 ${names.length}건을\n「${target}」 과제함으로 옮깁니다.\n\n${list}\n\n같은 분반에 이 과제함을 새로 만들고(이미 있으면 거기에) 종류와 상관없이 모읍니다.\n제출은 닫힌 상태로 만들어지고, 재제출 차수 · 첨삭 · 점수는 그대로 따라갑니다.`)) return;
  const r=await apiFetch("professor-move-submissions", {method:"POST", body:JSON.stringify({fromAssignmentId:assignment.id})});
  if(!r.ok || !r.body){ alert((r.body&&r.body.error)||"옮기지 못했습니다."); return; }
  alert(`제출물 ${r.body.moved||0}건(재제출 차수 포함)을 「${r.body.targetTitle||target}」 과제함${r.body.created?"을 새로 만들어":"으로"} 옮겼습니다.`);
  if(onDone) onDone();
}
/* [이전 버전] 팝업 (교수 제출함) — 2026-09-15
   한 줄에 드롭다운을 여러 개 놓으면 목록이 가로로 길어지고 좁은 화면에서 줄이 무너져서, 작은 버튼
   하나로 모으고 여기서 고르게 했다.
   - "제출 차수": 학생이 다시 낸 횟수(1차·2차…). 고르면 그 차수의 제출물과 그때의 첨삭을 연다.
   - "첨삭 버전": 교수가 첨삭을 저장한 횟수. 고르면 최신 차수의 그 버전을 읽기 전용으로 연다. */
function openSubmitHistoryModal(info){
  if(!info) return;
  const overlay=document.createElement("div"); overlay.className="plot-modal-overlay";
  const close=()=>{ if(overlay.isConnected) document.body.removeChild(overlay); };
  overlay.onclick=e=>{ if(e.target===overlay) close(); };
  const box=document.createElement("div"); box.className="plot-modal";
  const top=document.createElement("div"); top.className="plot-picker-top";
  const ttl=document.createElement("span"); ttl.className="plot-picker-title";
  ttl.textContent=`${info.studentName} · ${info.typeLabel} — 이전 버전`;
  top.append(ttl, iconBtn(ICONS.close,"닫기",close));
  box.appendChild(top);

  const body=document.createElement("div");
  const rounds=Array.isArray(info.rounds)?info.rounds:[];
  const vCount=info.versionCount||0;
  body.innerHTML=`${rounds.length>1?`<p class="hint">제출 차수 — 학생이 다시 제출한 기록입니다. 고른 차수의 내용과 그때의 첨삭이 열립니다.</p>
    <div class="submit-assign-list">${rounds.slice().reverse().map(rd=>`
      <button type="button" class="submit-assign-item" data-round-id="${rd.id}">
        <b>${rd.round}차 제출${rd.id===info.id?" (최신)":""}</b>
        <span class="hint">${fmtDateTime(rd.submitted_at)} · ${rd.has_feedback?"첨삭 완료":"첨삭 전"}</span>
      </button>`).join("")}</div>`:""}
    ${vCount>1?`<p class="hint" style="margin-top:14px">첨삭 버전 — 최신 차수(${info.roundNo}차)에 교수님이 저장한 첨삭 기록입니다. 과거 버전은 읽기 전용입니다.</p>
    <div class="submit-assign-list">${Array.from({length:vCount},(_,i)=>vCount-i).map(v=>`
      <button type="button" class="submit-assign-item" data-version="${v}">
        <b>첨삭 버전 ${v}${v===vCount?" (최신)":""}</b>
      </button>`).join("")}</div>`:""}`;
  box.appendChild(body);
  overlay.appendChild(box); document.body.appendChild(overlay);

  body.querySelectorAll("[data-round-id]").forEach(btn=>{
    btn.onclick=()=>{ close(); profReviewId=Number(btn.dataset.roundId); profReviewVersion=null; render(); window.scrollTo(0,0); };
  });
  body.querySelectorAll("[data-version]").forEach(btn=>{
    btn.onclick=()=>{ close(); profReviewId=info.id; profReviewVersion=Number(btn.dataset.version); render(); window.scrollTo(0,0); };
  });
}

/* "과제 확인" 버튼(.submit-check-btn) 공통 동작 — 누를 때마다 확인함/해제를 토글하고 서버에 바로 저장한다.
   (2026-09-08 추가 · 첨삭을 하지 않아도 "이 과제는 확인했다"는 표시를 남기기 위한 기능) */
function bindSubmitCheckBtns(root, onChecked){
  if(!root) return;
  root.querySelectorAll(".submit-check-btn").forEach(btn=>{
    btn.onclick=async (e)=>{
      e.stopPropagation();
      const id=Number(btn.dataset.id);
      const next=btn.dataset.checked!=="1";
      const prevHtml=btn.innerHTML;
      btn.disabled=true; btn.textContent="저장 중…";
      const r=await apiFetch("professor-submission-check", {method:"POST", body:JSON.stringify({id, checked:next})});
      btn.disabled=false;
      if(!r.ok){ btn.innerHTML=prevHtml; alert((r.body&&r.body.error)||"확인 표시를 저장하지 못했습니다."); return; }
      btn.dataset.checked=next?"1":"0";
      btn.classList.toggle("checked", next);
      btn.innerHTML=next?(ICONS.check+" 확인함"):"과제 확인";
      /* 줄 색도 함께 바꾼다 — 첨삭이 이미 끝난 줄(row-done)은 그대로 둔다 */
      const row=btn.closest(".submit-assign-row");
      if(row && !row.classList.contains("row-done")) row.classList.toggle("row-checked", next);
      root.querySelectorAll(`.submit-check-state[data-id="${id}"]`).forEach(el=>{ el.textContent=next?" · 확인함":""; });
      /* 2026-09-11: 확인하자마자 오른쪽 위 알림도 바로 줄어들게(20초 폴링을 기다리지 않도록) */
      notifySignature=""; fetchNotifications();
      /* 2026-09-27: 첨삭 화면에서는 확인 표시를 켜면 [피드백 전달]처럼 제출함으로 바로 나간다 */
      if(next && onChecked) onChecked(id);
    };
  });
}

/* ===== 과제 폴더 — 제출물 PDF 일괄 다운로드 (교수) =====
   각 제출물을 화면 밖에 잠깐 그려 html2canvas로 캡처한 뒤 jsPDF로 여러 페이지 PDF를 만들고,
   학생별 PDF를 JSZip으로 묶어 zip 파일 하나로 내려받는다. 세 라이브러리는 이 버튼을 처음 눌렀을
   때만 CDN에서 불러온다(다른 사용자는 로드 비용을 치르지 않도록). */
function loadScriptOnce(src){
  return new Promise((resolve,reject)=>{
    if(document.querySelector(`script[src="${src}"]`)){ resolve(); return; }
    const s=document.createElement("script"); s.src=src;
    s.onload=()=>resolve(); s.onerror=()=>reject(new Error("스크립트를 불러오지 못했습니다."));
    document.head.appendChild(s);
  });
}
async function ensureBulkPdfLibs(){
  if(!window.jspdf) await loadScriptOnce("https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js");
  if(!window.html2canvas) await loadScriptOnce("https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js");
  if(!window.JSZip) await loadScriptOnce("https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js");
}
/* ===== 일괄 내보내기 공통 (2026-10-05) =====
   파일명 규칙: [과목명_분반_과제명_학생이름] — 수업 미지정 과제면 과목명·분반은 빠진다. */
function bulkSafeName(s){ return String(s||"").replace(/[\\/:*?"<>|\r\n\t]/g,"_").replace(/\s+/g," ").trim(); }
function bulkBaseName(assignment, studentName){
  let sec=String(assignment.class_section||"").trim();
  if(sec && !/분반$/.test(sec)) sec+="분반";
  return [assignment.class_name, sec, assignment.title, studentName].map(bulkSafeName).filter(Boolean).join("_");
}
function bulkUniqueName(used, base, ext){
  let name=base+ext, n=2;
  while(used.has(name)){ name=`${base}(${n})${ext}`; n++; }
  used.add(name); return name;
}
function bulkSaveBlob(blob, fileName){
  const a=document.createElement("a");
  a.href=URL.createObjectURL(blob); a.download=fileName; a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href), 60000);
}
function exportScopeHtml(prevCount){
  return `<div class="export-scope">
      <label><input type="radio" name="exportScope" value="last" checked> <span><b>최종 제출물만</b><br><span class="hint">학생마다 가장 최근에 낸 제출물만 받습니다.</span></span></label>
      <label><input type="radio" name="exportScope" value="all"> <span><b>이전 제출물도 함께</b>${prevCount?` <span class="hint">(이전 제출물 ${prevCount}건 추가)</span>`:""}<br><span class="hint">다시 낸 과제는 1차 · 2차…를 모두 받습니다. 파일 이름에 _1차, _2차가 붙습니다.</span></span></label>
    </div>`;
}
/* 2026-12-24: PDF·이미지를 내려받기 전에 범위를 묻는다 — 기본은 최종 제출물(학생·종류마다 가장 최근 차수)만.
   prevCount = 이전 차수 건수(모르면 생략). 0이면 고를 것이 없으므로 묻지 않고 바로 onOk(false). */
function askExportScope(title, prevCount, onOk){
  if(prevCount===0){ onOk(false); return; }
  const overlay=document.createElement("div"); overlay.className="plot-modal-overlay";
  const box=document.createElement("div"); box.className="plot-modal";
  box.innerHTML=`<div class="plot-picker-top"><span class="plot-picker-title">${esc(title)}</span></div>
    ${exportScopeHtml(prevCount)}
    <div style="display:flex;gap:8px;justify-content:flex-end">
      <button type="button" class="btn ghost" data-act="cancel">취소</button>
      <button type="button" class="btn" data-act="ok">${ICONS.download} 내려받기</button>
    </div>`;
  overlay.appendChild(box); document.body.appendChild(overlay);
  const close=()=>{ if(overlay.isConnected) document.body.removeChild(overlay); };
  overlay.addEventListener("click", e=>{ if(e.target===overlay) close(); });
  box.querySelector('[data-act="cancel"]').onclick=close;
  box.querySelector('[data-act="ok"]').onclick=()=>{ const all=box.querySelector('input[value="all"]').checked; close(); onOk(all); };
}
/* 제출함 목록(학생·종류당 최신 한 줄 + rounds)을 차수마다 한 건으로 펼친다. 차수가 하나뿐이면 파일명에 차수를 붙이지 않는다 */
function bulkExpandRounds(list){
  return list.flatMap(s=>{
    const rounds=Array.isArray(s.rounds)?s.rounds:[];
    return rounds.length>1 ? rounds.map(r=>({id:r.id, type:s.type, suffix:`_${r.round}차`})) : [s];
  });
}
/* 제출물 목록을 하나씩 열어 makeFiles(sub, base)가 돌려준 [{name, blob}]을 zip(또는 zip 안 폴더)에 담는다 */
async function bulkFillZip(target, assignment, submissionList, makeFiles, onStep){
  const used=new Set();
  let ok=0, fail=0;
  for(let i=0;i<submissionList.length;i++){
    if(onStep) onStep(i);
    try{
      const res=await apiFetch("professor-submission?id="+submissionList[i].id);
      if(!res.ok || !res.body){ fail++; continue; }
      const sub=res.body.submission;
      const files=await makeFiles(sub, bulkBaseName(assignment, sub.studentName||"학생")+(submissionList[i].suffix||""));
      files.forEach(f=>{ const dot=f.name.lastIndexOf("."); target.file(bulkUniqueName(used, f.name.slice(0,dot), f.name.slice(dot)), f.blob); });
      if(files.length) ok++;
    }catch(e){ fail++; }
  }
  return {ok, fail};
}
async function bulkExportZip(assignment, submissionList, btn, label, makeFiles){
  if(!submissionList||!submissionList.length){ alert("제출된 과제가 없습니다."); return; }
  const origHtml=btn.innerHTML;
  btn.disabled=true; btn.dataset.busy="1";
  try{
    btn.textContent="준비 중…";
    await ensureBulkPdfLibs();
    const zip=new window.JSZip();
    const {ok, fail}=await bulkFillZip(zip, assignment, submissionList, makeFiles,
      i=>{ btn.textContent=`${label} 만드는 중… (${i+1}/${submissionList.length})`; });
    if(!ok){ alert(label+" 내보내기에 실패했습니다(내보낼 내용이 없거나 오류)."); return; }
    btn.textContent="압축 중…";
    bulkSaveBlob(await zip.generateAsync({type:"blob"}), bulkBaseName(assignment, "")+`_${label}.zip`);
    if(fail) alert(`${ok}건 내보내기 완료, ${fail}건은 실패해 제외했습니다.`);
  }catch(e){
    alert(label+" 내보내기 중 오류가 발생했습니다: "+((e&&e.message)||e));
  }finally{
    btn.disabled=false; btn.innerHTML=origHtml; delete btn.dataset.busy;
  }
}
/* 2026-10-05 (3): 수업(과목) 단위 일괄 내보내기 — 과제마다 zip 안에 폴더(과목명_분반_과제명)를 만들어 담는다.
   assignmentIds를 주면 그 과제만, 안 주면 제출물이 있는 과제 전부. includePrev면 이전 차수도 담는다. */
async function bulkExportClass(classId, kind, btn, assignmentIds, includePrev){
  const label = kind==="image" ? "이미지" : "PDF";
  const makeFiles = kind==="image" ? bulkImageFiles : async (sub, base)=>[{name:base+".pdf", blob:await submissionToPdfBlob(sub)}];
  const origHtml=btn.innerHTML;
  btn.disabled=true; btn.dataset.busy="1";
  try{
    btn.textContent="준비 중…";
    const lr=await apiFetch("professor-assignments?classId="+encodeURIComponent(classId));
    let list=((lr.ok&&lr.body&&lr.body.assignments)||[]).filter(a=>a.submission_count>0);
    if(assignmentIds) list=list.filter(a=>assignmentIds.includes(a.id));
    if(!list.length){ alert("내보낼 제출물이 없습니다."); return; }
    await ensureBulkPdfLibs();
    const zip=new window.JSZip();
    const folders=new Set();
    let okAll=0, failAll=0, info=null;
    for(let k=0;k<list.length;k++){
      const ar=await apiFetch("professor-assignment?id="+list[k].id);
      if(!ar.ok || !ar.body){ failAll++; continue; }
      const assignment=ar.body.assignment;
      let subs=ar.body.submissions||[];
      if(kind==="image") subs=subs.filter(s=>s.type==="storyboard"||s.type==="file");
      if(!subs.length) continue;
      if(includePrev) subs=bulkExpandRounds(subs);
      if(!info) info=assignment;
      const folderName=bulkUniqueName(folders, bulkBaseName(assignment, ""), "");
      const {ok, fail}=await bulkFillZip(zip.folder(folderName), assignment, subs, makeFiles,
        i=>{ btn.textContent=`${label} 만드는 중… 과제 ${k+1}/${list.length} · ${i+1}/${subs.length}건`; });
      okAll+=ok; failAll+=fail;
    }
    if(!okAll){ alert(label+" 내보내기에 실패했습니다(내보낼 내용이 없거나 오류)."); return; }
    btn.textContent="압축 중…";
    const zipBase=bulkBaseName({class_name:info.class_name, class_section:info.class_section, title:""}, "")||"과제";
    bulkSaveBlob(await zip.generateAsync({type:"blob"}), `${zipBase}_${label}.zip`);
    if(failAll) alert(`${okAll}건 내보내기 완료, ${failAll}건은 실패해 제외했습니다.`);
  }catch(e){
    alert(label+" 내보내기 중 오류가 발생했습니다: "+((e&&e.message)||e));
  }finally{
    btn.disabled=false; btn.innerHTML=origHtml; delete btn.dataset.busy;
  }
}
/* 2026-11-24: [과제 관리] 학생별 — 학생 한 명의 과제를 zip 하나로 (2026-12-24: 기본은 최종 차수만, 고르면 이전 차수도)
   zip 안에 과제 폴더마다 폴더(과목명_분반_과제명)를 만들고, 차수마다 PDF(원본 + 그 차수의 최신 첨삭·메모·평가)를 담는다.
   콘티·파일 과제는 올린 그림/파일 원본(+피드백 그림)도 같이 담는다(PDF에 못 넣는 clip 파일 포함).
   파일명: 과목명_분반_과제명_학생이름_N차 (차수가 하나뿐이면 _N차 없이). 첨삭 "이전 버전"(같은 차수의 옛 첨삭)은 담지 않는다. */
function studentZipPlan(st, folders, data){
  const aMap=new Map(data.assigns.map(a=>[a.id, a])), clMap=new Map(data.classes.map(cl=>[cl.id, cl]));
  const folderNames=new Set();
  return folders.map(rows=>{
    const a=aMap.get(rows[0].assignment_id)||{};
    const cl=a.class_id!=null?clMap.get(a.class_id):null;
    const info={title:(a.title||"과제")+(folders.some(o=>o!==rows&&o[0].assignment_id===rows[0].assignment_id)?" "+(TYPE_LABEL[rows[0].type]||rows[0].type):""),
      class_name:cl?cl.name:"", class_section:cl?cl.section:""};
    const folder=bulkUniqueName(folderNames, bulkBaseName(info, "")||"과제", "");
    const used=new Set();
    const items=rows.map((s,i)=>{
      const round=s.submit_round||(i+1);
      const base=bulkBaseName(info, st.name||"학생")+(rows.length>1?`_${round}차`:"");
      return {id:s.id, type:s.type, base:bulkUniqueName(used, base, "")};
    });
    return {folder, items};
  });
}
async function exportStudentSubmissionsZip(st, folders, data, btn){
  const plan=studentZipPlan(st, folders, data);
  const total=plan.reduce((n,f)=>n+f.items.length,0);
  if(!total){ alert("내려받을 제출물이 없습니다."); return; }
  const origHtml=btn.innerHTML;
  btn.disabled=true; btn.dataset.busy="1";
  try{
    btn.textContent="준비 중…";
    await ensureBulkPdfLibs();
    const zip=new window.JSZip();
    let done=0, ok=0, fail=0;
    for(const f of plan){
      const dir=zip.folder(f.folder);
      const used=new Set();
      for(const it of f.items){
        done++; btn.textContent=`만드는 중… (${done}/${total})`;
        try{
          const res=await apiFetch("professor-submission?id="+it.id);
          if(!res.ok || !res.body || !res.body.submission){ fail++; continue; }
          const sub=res.body.submission;
          const files=[{name:it.base+".pdf", blob:await submissionToPdfBlob(sub)}];
          if(sub.type==="storyboard"||sub.type==="file") files.push(...await bulkImageFiles(sub, it.base));
          files.forEach(x=>{ const dot=x.name.lastIndexOf("."); dir.file(bulkUniqueName(used, x.name.slice(0,dot), x.name.slice(dot)), x.blob); });
          ok++;
        }catch(e){ fail++; }
      }
    }
    if(!ok){ alert("과제 다운로드에 실패했습니다(내보낼 내용이 없거나 오류)."); return; }
    btn.textContent="압축 중…";
    const zipName=[bulkSafeName(st.name||"학생"), bulkSafeName(st.username||"")].filter(Boolean).join("_")+"_과제.zip";
    bulkSaveBlob(await zip.generateAsync({type:"blob"}), zipName);
    if(fail) alert(`${ok}건 내려받기 완료, ${fail}건은 실패해 제외했습니다.`);
  }catch(e){
    alert("과제 다운로드 중 오류가 발생했습니다: "+((e&&e.message)||e));
  }finally{
    btn.disabled=false; btn.innerHTML=origHtml; delete btn.dataset.busy;
  }
}
/* ===== 성적 엑셀 내보내기 (2026-12-12) =====
   [과제 관리]의 [성적 엑셀] → 과목(수업명이 같은 수업들) 고르기 → 분반 고르기 → .xlsx 하나.
   시트: 분반마다 하나(+ 분반을 2개 이상 고르면 맨 앞에 "전체" 시트). 행 = 학생(학번·이름), 열 = 과제, 맨 끝 = 합계.
   - 과제 열은 과제 관리 허브와 같은 기준(과제명+종류)으로 묶어, 분반마다 따로 만든 같은 과제는 한 열이 된다.
   - 칸 값: 그 학생의 그 과제 제출물 중 점수가 매겨진 가장 최근 차수의 점수. 냈는데 점수가 없으면 "미채점", 안 냈으면 0점,
     그 분반에 그 과제 폴더가 없으면 빈칸. 합계는 SUM 수식이라 엑셀에서 점수를 고치면 같이 바뀐다.
   - 학생: 그 분반 수강생 + 수강생 명단에는 없어도 그 분반 과제에 낸 학생. 수업 미지정 과제는 넣지 않는다.
   라이브러리 없이 JSZip(이미 쓰는 jsdelivr CDN — CSP 허용)으로 xlsx(Office Open XML)를 직접 만든다. */
async function openGradeExportModal(btn){
  if(btn.dataset.busy) return;
  const orig=btn.innerHTML; btn.disabled=true; btn.dataset.busy="1"; btn.textContent="불러오는 중…";
  let data;
  try{
    const [cres, ares, sres]=await Promise.all([apiFetch("professor-classes"), apiFetch("professor-assignments"), apiFetch("professor-student-submissions")]);
    if(!cres.ok || !ares.ok || !sres.ok || !sres.body){ alert("성적 자료를 불러오지 못했습니다."); return; }
    data={classes:(cres.body&&cres.body.classes)||[], assigns:(ares.body&&ares.body.assignments)||[],
      students:sres.body.students||[], memberships:sres.body.memberships||[], submissions:sres.body.submissions||[]};
  } finally { btn.disabled=false; btn.innerHTML=orig; delete btn.dataset.busy; }
  if(!data.classes.length){ alert("아직 수업이 없습니다."); return; }
  /* 과목 = 수업명(앞뒤·연속 공백 무시)이 같은 수업들 */
  const subjKey=cl=>String(cl.name||"").replace(/\s+/g," ").trim();
  const subjects=new Map();
  data.classes.forEach(cl=>{ const k=subjKey(cl); if(!subjects.has(k)) subjects.set(k, []); subjects.get(k).push(cl); });
  const subjList=[...subjects.entries()].sort((x,y)=>x[0].localeCompare(y[0], "ko"));
  subjList.forEach(([,cls])=>cls.sort((x,y)=>String(x.section||"").localeCompare(String(y.section||""), "ko", {numeric:true})||x.id-y.id));
  const nAssign=cl=>data.assigns.filter(a=>a.class_id===cl.id).length;
  const overlay=document.createElement("div"); overlay.className="plot-modal-overlay";
  const box=document.createElement("div"); box.className="plot-modal";
  box.innerHTML=`<div class="plot-picker-top"><span class="plot-picker-title">성적 엑셀 내려받기</span></div>
    <p class="hint">과목을 고르면 행 = 학생(학번·이름), 열 = 과제, 맨 끝 = 합계인 엑셀 파일을 만듭니다. 분반마다 시트가 하나씩 생기고,
      분반을 2개 이상 고르면 맨 앞에 <b>전체</b> 시트가 추가됩니다. 아래에서 내보낼 과제를 고를 수 있습니다. 재제출한 과제는 점수가 매겨진 가장 최근 차수의 점수를 쓰고, <b>제출하지 않은 과제는 0점</b>, 냈지만 점수가 없으면 <b>미채점</b>으로 적힙니다.</p>
    <label style="display:block;margin:10px 0 4px"><b>과목</b></label>
    <select id="gradeSubj" style="width:100%">${subjList.map(([k],i)=>`<option value="${i}">${esc(k||"(이름 없음)")}</option>`).join("")}</select>
    <label style="display:block;margin:12px 0 4px"><b>분반</b></label>
    <div id="gradeSecs" style="display:flex;flex-direction:column;gap:6px;max-height:20vh;overflow:auto"></div>
    <div style="display:flex;align-items:center;gap:8px;margin:12px 0 4px"><b>과제</b>
      <span class="hint" id="gradeAsgCount"></span>
      <button type="button" class="btn ghost sm" id="gradeAsgAll" style="margin-left:auto">전체 선택</button>
      <button type="button" class="btn ghost sm" id="gradeAsgNone">전체 해제</button></div>
    <div id="gradeAsgs" style="display:flex;flex-direction:column;gap:6px;max-height:32vh;overflow:auto"></div>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px">
      <button type="button" class="btn ghost" data-act="cancel">취소</button>
      <button type="button" class="btn" data-act="ok">${ICONS.download} 내려받기</button>
    </div>`;
  overlay.appendChild(box); document.body.appendChild(overlay);
  const close=()=>{ if(overlay.isConnected) document.body.removeChild(overlay); };
  overlay.addEventListener("click", e=>{ if(e.target===overlay) close(); });
  box.querySelector('[data-act="cancel"]').onclick=close;
  const sel=box.querySelector("#gradeSubj"), secs=box.querySelector("#gradeSecs"), asgs=box.querySelector("#gradeAsgs");
  /* 2026-12-12: 내보낼 과제 고르기 — 과제 열과 같은 기준(과제명+종류)으로 묶어 한 줄씩. 끈 과제는 분반·과목을 바꿔도 기억한다.
     「… (잘못 제출)」 과제함은 처음부터 꺼둔다. */
  const unchecked=new Set();
  data.assigns.forEach(a=>{ if(/\(잘못 제출\)\s*$/.test(String(a.title||""))) unchecked.add(assignHubKey(a)); });
  const pickedClasses=()=>{ const ids=new Set([...secs.querySelectorAll("input:checked")].map(i=>Number(i.value))); return subjList[Number(sel.value)][1].filter(cl=>ids.has(cl.id)); };
  const countAsg=()=>{ const all=asgs.querySelectorAll("input"), on=asgs.querySelectorAll("input:checked"); box.querySelector("#gradeAsgCount").textContent=all.length?`${on.length} / ${all.length}개 선택`:""; };
  const drawAsgs=()=>{
    const cls=pickedClasses(), ids=new Set(cls.map(cl=>cl.id));
    const groups=new Map();
    data.assigns.filter(a=>ids.has(a.class_id)).forEach(a=>{ const k=assignHubKey(a); if(!groups.has(k)) groups.set(k, []); groups.get(k).push(a); });
    const list=[...groups.entries()].sort((x,y)=>Math.min(...x[1].map(a=>a.created_at||0))-Math.min(...y[1].map(a=>a.created_at||0))||x[1][0].id-y[1][0].id);
    if(!list.length){ asgs.innerHTML=`<p class="hint">고른 분반에 과제가 없습니다.</p>`; countAsg(); return; }
    asgs.innerHTML=list.map(([k,g],i)=>{
      const a=g[0], ms=[...new Set(g.map(x=>x.max_score).filter(v=>v!=null))];
      const secNames=cls.length>1?cls.filter(cl=>g.some(x=>x.class_id===cl.id)).map(cl=>cl.section||classLabel(cl)).join("·"):"";
      return `<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-i="${i}"${unchecked.has(k)?"":" checked"}>
        ${esc(String(a.title||"").replace(/\s+/g," ").trim()||"(제목 없음)")}
        <span class="hint">(${a.type?esc(TYPE_LABEL[a.type]||a.type):"종류 미지정"}${ms.length===1?` · ${ms[0]}점`:""}${secNames?` · ${esc(secNames)}`:""})</span></label>`;
    }).join("");
    asgs._keys=list.map(([k])=>k);
    asgs.querySelectorAll("input").forEach(inp=>{ inp.onchange=()=>{ const k=asgs._keys[Number(inp.dataset.i)]; if(inp.checked) unchecked.delete(k); else unchecked.add(k); countAsg(); }; });
    countAsg();
  };
  const setAllAsg=on=>{ asgs.querySelectorAll("input").forEach(inp=>{ inp.checked=on; inp.onchange(); }); };
  box.querySelector("#gradeAsgAll").onclick=()=>setAllAsg(true);
  box.querySelector("#gradeAsgNone").onclick=()=>setAllAsg(false);
  const drawSecs=()=>{
    const cls=subjList[Number(sel.value)][1];
    secs.innerHTML=cls.map(cl=>`<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" value="${cl.id}" checked>
      ${esc(cl.section?cl.section:classLabel(cl))} <span class="hint">(과제 ${nAssign(cl)}개 · 수강생 ${data.memberships.filter(m=>m.class_id===cl.id).length}명)</span></label>`).join("");
    secs.querySelectorAll("input").forEach(inp=>{ inp.onchange=drawAsgs; });
    drawAsgs();
  };
  sel.onchange=drawSecs; drawSecs();
  box.querySelector('[data-act="ok"]').onclick=async ()=>{
    const [subjName, cls]=subjList[Number(sel.value)];
    const ids=new Set([...secs.querySelectorAll("input:checked")].map(i=>Number(i.value)));
    const picked=cls.filter(cl=>ids.has(cl.id));
    if(!picked.length){ alert("분반을 하나 이상 골라주세요."); return; }
    if(!picked.some(cl=>nAssign(cl))){ alert("고른 분반에 과제가 없습니다."); return; }
    const keys=new Set([...asgs.querySelectorAll("input:checked")].map(inp=>asgs._keys[Number(inp.dataset.i)]));
    if(!keys.size){ alert("내보낼 과제를 하나 이상 골라주세요."); return; }
    const okBtn=box.querySelector('[data-act="ok"]'); okBtn.disabled=true; okBtn.textContent="만드는 중…";
    try{
      if(!window.JSZip) await loadScriptOnce("https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js");
      const secName=cl=>cl.section?(/분반$/.test(String(cl.section).trim())?String(cl.section).trim():String(cl.section).trim()+"분반"):classLabel(cl);
      const sheets=[];
      if(picked.length>1) sheets.push({name:"전체", ...buildGradeSheet(picked, data, true, secName, keys)});
      picked.forEach(cl=>sheets.push({name:secName(cl), ...buildGradeSheet([cl], data, false, secName, keys)}));
      const d=new Date(), ymd=d.getFullYear()+String(d.getMonth()+1).padStart(2,"0")+String(d.getDate()).padStart(2,"0");
      bulkSaveBlob(await gradeXlsxBlob(sheets), `${bulkSafeName(subjName||"수업")}_성적_${ymd}.xlsx`);
      close();
    }catch(e){
      alert("엑셀을 만들지 못했습니다: "+((e&&e.message)||e));
      okBtn.disabled=false; okBtn.innerHTML=`${ICONS.download} 내려받기`;
    }
  };
}
/* 시트 하나의 표 — {header:[...], rows:[[...]], keyCols} (값: 숫자 / 문자열 / null=빈칸 / {sum:true}=합계 수식) */
function buildGradeSheet(classList, data, withSection, secName, keys){
  const classIds=new Set(classList.map(cl=>cl.id));
  /* keys(고른 과제의 과제명+종류)가 있으면 그 과제만 열로 */
  const assigns=data.assigns.filter(a=>classIds.has(a.class_id) && (!keys || keys.has(assignHubKey(a))));
  /* 과제 열 — 과제명+종류로 묶고, 가장 먼저 만든 폴더 순서로 */
  const groups=new Map();
  assigns.forEach(a=>{ const k=assignHubKey(a); if(!groups.has(k)) groups.set(k, []); groups.get(k).push(a); });
  const cols=[...groups.values()].sort((x,y)=>Math.min(...x.map(a=>a.created_at||0))-Math.min(...y.map(a=>a.created_at||0))||x[0].id-y[0].id);
  const colHead=g=>{
    const a=g[0], title=String(a.title||"").replace(/\s+/g," ").trim()||"(제목 없음)";
    const ms=[...new Set(g.map(x=>x.max_score).filter(v=>v!=null))];
    return title+(ms.length===1?` (${ms[0]}점)`:"");
  };
  const keyCols=withSection?3:2;
  const header=["학번","이름"].concat(withSection?["분반"]:[], cols.map(colHead), ["합계"]);
  /* 제출물: 학생|과제 → 목록 */
  const subs=new Map();
  data.submissions.forEach(s=>{ const k=s.student_id+"|"+s.assignment_id; if(!subs.has(k)) subs.set(k, []); subs.get(k).push(s); });
  const stuMap=new Map(data.students.map(st=>[st.id, st]));
  const rows=[];
  classList.forEach(cl=>{
    const mine=assigns.filter(a=>a.class_id===cl.id), mineIds=new Set(mine.map(a=>a.id));
    const people=new Set(data.memberships.filter(m=>m.class_id===cl.id).map(m=>m.student_id));
    data.submissions.forEach(s=>{ if(mineIds.has(s.assignment_id)) people.add(s.student_id); });
    const list=[...people].map(id=>stuMap.get(id)||{id, name:"(알 수 없음)", username:""})
      .sort((x,y)=>String(x.name||"").localeCompare(String(y.name||""), "ko")||String(x.username||"").localeCompare(String(y.username||"")));
    list.forEach(st=>{
      const row=[String(st.username||""), String(st.name||"")];
      if(withSection) row.push(secName(cl));
      cols.forEach(g=>{
        const a=g.find(x=>x.class_id===cl.id);
        if(!a){ row.push(null); return; }
        const ss=(subs.get(st.id+"|"+a.id)||[]).slice()
          .sort((x,y)=>(y.submit_round||0)-(x.submit_round||0)||(y.submitted_at||0)-(x.submitted_at||0)||y.id-x.id);
        if(!ss.length){ row.push(0); return; }   /* 미제출 = 0점 (2026-12-12 요청) */
        const scored=ss.find(s=>s.score!=null && s.score!=="" && Number.isFinite(Number(s.score)));
        row.push(scored?Number(scored.score):"미채점");
      });
      row.push({sum:true});
      rows.push(row);
    });
  });
  return {header, rows, keyCols};
}
/* 시트들 → .xlsx Blob (JSZip으로 Office Open XML을 직접 만든다) */
async function gradeXlsxBlob(sheets){
  const x=v=>String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  const colL=n=>{ let s=""; n++; while(n>0){ const m=(n-1)%26; s=String.fromCharCode(65+m)+s; n=Math.floor((n-1)/26); } return s; };
  /* 시트 이름: 31자, []:*?/\ 금지, 중복 금지 */
  const used=new Set();
  sheets.forEach(sh=>{
    let base=String(sh.name||"시트").replace(/[\[\]:*?\/\\]/g,"_").trim().slice(0,31)||"시트", n=base, i=2;
    while(used.has(n.toLowerCase())){ const suf=` (${i++})`; n=base.slice(0,31-suf.length)+suf; }
    used.add(n.toLowerCase()); sh.safeName=n;
  });
  /* 스타일: 0 기본 · 1 머리글 · 2 숫자 · 3 회색 글자(미채점) · 4 글자 · 5 합계 */
  const styles=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="4"><font><sz val="11"/><name val="맑은 고딕"/><family val="2"/></font><font><b/><sz val="11"/><name val="맑은 고딕"/><family val="2"/></font><font><sz val="11"/><color rgb="FF999999"/><name val="맑은 고딕"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FF1F4E79"/><name val="맑은 고딕"/><family val="2"/></font></fonts>
<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEDE4D6"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF5F8FC"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFCCCCCC"/></left><right style="thin"><color rgb="FFCCCCCC"/></right><top style="thin"><color rgb="FFCCCCCC"/></top><bottom style="thin"><color rgb="FFCCCCCC"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf><xf numFmtId="0" fontId="2" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/><xf numFmtId="0" fontId="3" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;
  const sheetXml=sh=>{
    const nCol=sh.header.length, last=nCol-1, lastL=colL(last), firstScore=colL(sh.keyCols), lastScore=colL(last-1);
    const cell=(r,c,v,st)=>{
      const ref=colL(c)+r;
      if(v==null) return `<c r="${ref}" s="${st==null?4:st}"/>`;
      if(typeof v==="number") return `<c r="${ref}" s="${st==null?2:st}"><v>${v}</v></c>`;
      return `<c r="${ref}" s="${st==null?4:st}" t="inlineStr"><is><t xml:space="preserve">${x(v)}</t></is></c>`;
    };
    let rowsXml=`<row r="1" ht="36" customHeight="1">`+sh.header.map((h,c)=>cell(1,c,h,1)).join("")+`</row>`;
    sh.rows.forEach((row,i)=>{
      const r=i+2;
      rowsXml+=`<row r="${r}">`+row.map((v,c)=>{
        if(v&&typeof v==="object"&&v.sum){
          const tot=row.slice(sh.keyCols,last).filter(n=>typeof n==="number").reduce((a,b)=>a+b,0);
          return last>sh.keyCols?`<c r="${colL(c)+r}" s="5"><f>SUM(${firstScore}${r}:${lastScore}${r})</f><v>${Math.round(tot*1000)/1000}</v></c>`:cell(r,c,0,5);
        }
        if(c<sh.keyCols) return cell(r,c,v,4);
        if(typeof v==="number") return cell(r,c,v,2);
        return cell(r,c,v,v==null?2:3);
      }).join("")+`</row>`;
    });
    const widths=sh.header.map((h,c)=>{
      if(c===0) return 14; if(c===1) return 10; if(c<sh.keyCols) return 10;
      if(c===last) return 9;
      return Math.max(9, Math.min(24, [...String(h)].reduce((n,ch)=>n+(ch.charCodeAt(0)>255?2:1),0)/2+3));
    });
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheetViews><sheetView workbookViewId="0"><pane xSplit="${sh.keyCols}" ySplit="1" topLeftCell="${colL(sh.keyCols)}2" activePane="bottomRight" state="frozen"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="16.5"/>
<cols>${widths.map((w,c)=>`<col min="${c+1}" max="${c+1}" width="${w}" customWidth="1"/>`).join("")}</cols>
<sheetData>${rowsXml}</sheetData>
${sh.rows.length?`<autoFilter ref="A1:${lastL}${sh.rows.length+1}"/>`:""}
</worksheet>`;
  };
  const zip=new window.JSZip();
  zip.file("[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`);
  zip.file("_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  zip.file("xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>${sheets.map((s,i)=>`<sheet name="${x(s.safeName)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join("")}</sheets></workbook>`);
  zip.file("xl/_rels/workbook.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
  zip.file("xl/styles.xml", styles);
  sheets.forEach((s,i)=>zip.file(`xl/worksheets/sheet${i+1}.xml`, sheetXml(s)));
  return zip.generateAsync({type:"blob", mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
}
/* 이미지 내보내기 — 콘티·파일 과제 중 고른 것만 */
async function openClassImageExportModal(classId, btn){
  const lr=await apiFetch("professor-assignments?classId="+encodeURIComponent(classId));
  const list=((lr.ok&&lr.body&&lr.body.assignments)||[]).filter(a=>a.type==="storyboard"||a.type==="file");
  if(!list.length){ alert("이 수업에는 콘티·파일 과제가 없습니다."); return; }
  const overlay=document.createElement("div"); overlay.className="plot-modal-overlay";
  const box=document.createElement("div"); box.className="plot-modal";
  box.innerHTML=`<div class="plot-picker-top"><span class="plot-picker-title">이미지 내보내기 — 과제 선택</span></div>
    <p class="hint">콘티·파일 과제만 표시됩니다. 고른 과제가 각각 폴더로 묶여 zip 하나로 내려받아집니다.</p>
    <div style="display:flex;flex-direction:column;gap:6px;margin:10px 0;max-height:50vh;overflow:auto">
      ${list.map(a=>`<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" value="${a.id}" ${a.submission_count>0?"checked":"disabled"}>
        ${esc(a.title)} <span class="hint">(${esc(TYPE_LABEL[a.type]||a.type)} · 제출 ${subCount(a)}건)</span></label>`).join("")}
    </div>
    ${exportScopeHtml()}
    <div style="display:flex;gap:8px;justify-content:flex-end">
      <button type="button" class="btn ghost" data-act="cancel">취소</button>
      <button type="button" class="btn" data-act="ok">${ICONS.download} 내려받기</button>
    </div>`;
  overlay.appendChild(box); document.body.appendChild(overlay);
  const close=()=>{ if(overlay.isConnected) document.body.removeChild(overlay); };
  overlay.addEventListener("click", e=>{ if(e.target===overlay) close(); });
  box.querySelector('[data-act="cancel"]').onclick=close;
  box.querySelector('[data-act="ok"]').onclick=()=>{
    const ids=[...box.querySelectorAll("input[type=checkbox]:checked")].map(i=>Number(i.value));
    const prev=box.querySelector('input[value="all"]').checked;
    if(!ids.length){ alert("내보낼 과제를 하나 이상 골라 주세요."); return; }
    close();
    bulkExportClass(classId, "image", btn, ids, prev);
  };
}

/* ===== 이미지 내보내기 (콘티·파일 과제) — 학생 원본 + (있으면) 최신 첨삭 피드백 그림. clip 파일도 그대로 담는다 ===== */
function bulkExtOf(type){ return /png/.test(type)?".png":/webp/.test(type)?".webp":/gif/.test(type)?".gif":".jpg"; }
async function bulkFetchBlob(url){
  const r=await fetch(url);
  if(!r.ok) throw new Error("이미지를 받지 못했습니다.");
  return r.blob();
}
function bulkDownloadAssignmentImages(assignment, submissionList, btn){
  const all=bulkExpandRounds(submissionList);
  askExportScope("이미지 내보내기", all.length-submissionList.length, prev=>bulkExportZip(assignment, prev?all:submissionList, btn, "이미지", bulkImageFiles));
}
async function bulkImageFiles(sub, base){
  {
    const blocks=(Array.isArray(sub.data)?sub.data:[]).filter(b=>b && b.key);
    const fbMap={};
    ((sub.feedback && sub.feedback.blocks)||[]).forEach(f=>{ fbMap[f.id]=f; });
    const many=blocks.length>1;
    const out=[];
    for(let i=0;i<blocks.length;i++){
      const b=blocks[i];
      const nm = many ? `${base}_${String(i+1).padStart(2,"0")}` : base;
      try{
        if(b.clip){
          out.push({name:nm+".clip", blob:await bulkFetchBlob(fileDownloadUrl(b.key, b.fileName||b.title))});
          continue;
        }
        const ob=await bulkFetchBlob(sbImgUrl(b.key));
        out.push({name:nm+bulkExtOf(ob.type), blob:ob});
        const fb=fbMap[b.id];
        if(fb && fb.afterKey && fb.afterKey!==b.key){
          const fbb=await bulkFetchBlob(sbImgUrl(fb.afterKey));
          out.push({name:nm+"_피드백"+bulkExtOf(fbb.type), blob:fbb});
        }
      }catch(e){}
    }
    return out;
  }
}

/* ===== PDF 내보내기 (모든 과제 종류) — 학생 원본 + 첨삭(피드백)·메모·평가 =====
   제출물 한 건을 화면 밖에 인쇄용 HTML로 그린 뒤, 덩어리(머리말/칸)마다 따로 html2canvas로 찍어
   A4에 차례로 쌓는다. 통째로 한 장을 찍으면 그림이 많은 콘티는 캔버스 크기 한도를 넘어 깨진다. */
function bulkPdfSectionsHtml(sub){
  const memos=Array.isArray(sub.memos)?sub.memos:[];
  const memoHtml=pid=>{
    const mine=memos.filter(m=>m.pairId===pid && (m.text||"").trim());
    return mine.length ? `<div style="margin-top:6px;padding:6px 10px;background:#fff8e1;border-left:3px solid #e0a800">${mine.map(m=>`<div style="white-space:pre-wrap">· 메모: ${esc(m.text)}</div>`).join("")}</div>` : "";
  };
  const secs=[];
  secs.push(`<h2 style="margin:0 0 4px;font-size:20px">${esc(sub.studentName)} (${esc(sub.studentUsername||"")})</h2>
    <p style="margin:0 0 10px;color:#666">${esc(sub.assignmentTitle)} · ${esc(TYPE_LABEL[sub.type]||sub.type)} · 제출 ${esc(fmtDate(sub.submittedAt))}</p>
    ${(sub.evaluation||"").trim() ? `<div style="margin:0 0 6px;padding:10px 12px;background:#fdf6e3;border-left:3px solid #c9a227;white-space:pre-wrap"><b>평가:</b> ${esc(sub.evaluation)}</div>` : ""}`);
  if(sub.type==="storyboard" || sub.type==="file"){
    const blocks=Array.isArray(sub.data)?sub.data:[];
    const fbMap={}; ((sub.feedback && sub.feedback.blocks)||[]).forEach(f=>{ fbMap[f.id]=f; });
    const imgBox=(key,label)=>!key ? `<div style="flex:1;color:#999">(그림 없음)</div>` : `<div style="flex:1;min-width:0"><div style="font-size:12px;color:#666;margin-bottom:4px">${label}</div>
      <img src="${sbImgUrl(key)}" style="max-width:100%;max-height:900px;border:1px solid #ccc;display:block"></div>`;
    if(!blocks.length) secs.push('<p style="color:#999">제출된 내용이 없습니다.</p>');
    blocks.forEach((b,i)=>{
      const title=`${b.no||i+1}. ${esc(b.fileName||b.title||"(제목 없음)")}`;
      if(b.clip){ secs.push(`<div style="font-weight:700">${title}</div><div style="color:#666">clip 파일 — PDF에는 담을 수 없습니다(이미지 내보내기에서 내려받기).</div>`); return; }
      const items=(Array.isArray(b.items)?b.items:[]).filter(it=>(it.text||"").trim());
      const script=items.length ? `<div style="margin:4px 0 8px;white-space:pre-wrap">${items.map(it=>it.type==="line"?`<b>${esc(it.char||"(미지정)")}:</b> ${esc(it.text.trim())}`:esc(it.text.trim())).join("<br>")}</div>` : "";
      const fb=fbMap[b.id];
      const hasFb=fb && fb.afterKey && fb.afterKey!==b.key;
      secs.push(`<div style="font-weight:700;margin-bottom:4px">${title}</div>${script}
        <div style="display:flex;gap:12px;align-items:flex-start">${imgBox(b.key,"학생 원본")}${hasFb?imgBox(fb.afterKey,fb.blank?"피드백(빈 캔버스)":"피드백"):""}</div>${memoHtml(b.id)}`);
    });
  }else{
    const pairs=buildReviewPairs(sub.type, sub.data, sub.feedback).filter(p=>!p.placeholder);
    if(!pairs.length) secs.push('<p style="color:#999">제출된 내용이 없습니다.</p>');
    pairs.forEach(p=>secs.push(`<div style="font-weight:700;margin-bottom:6px">${esc((p.group?p.group.name+" · ":"")+(p.subgroup?p.subgroup.name+" · ":"")+p.label)}</div>
      <div style="white-space:pre-wrap">${esc(p.before)||'<span style="color:#999">(내용 없음)</span>'}</div>
      ${p.deleted ? `<div style="margin-top:8px;padding:8px 10px;background:#fbeeee;border-left:3px solid #b3503a"><b>첨삭:</b> (교수님이 이 칸을 삭제)</div>`
        : (p.after && p.after!==p.before) ? `<div style="margin-top:8px;padding:8px 10px;background:#f3f7f4;border-left:3px solid #5a8f6b;white-space:pre-wrap"><b>첨삭:</b> ${esc(p.after)}</div>` : ""}${memoHtml(p.id)}`));
  }
  return secs;
}
async function submissionToPdfBlob(sub){
  const wrap=document.createElement("div");
  wrap.style.cssText="position:fixed;left:-99999px;top:0;width:760px;background:#fff;color:#222;"
    +"font-family:'Malgun Gothic','Apple SD Gothic Neo',sans-serif;font-size:14px;line-height:1.6;box-sizing:border-box";
  wrap.innerHTML=bulkPdfSectionsHtml(sub).map(h=>`<div style="padding:14px 32px;border-bottom:1px solid #ddd;background:#fff">${h}</div>`).join("");
  document.body.appendChild(wrap);
  const {jsPDF}=window.jspdf;
  const doc=new jsPDF({unit:"pt", format:"a4"});
  const pageW=doc.internal.pageSize.getWidth(), pageH=doc.internal.pageSize.getHeight();
  let y=0;
  try{
    await Promise.all([...wrap.querySelectorAll("img")].map(im=>im.complete?null:new Promise(r=>{ im.onload=im.onerror=r; })));
    await new Promise(r=>setTimeout(r,30));
    for(const sec of wrap.children){
      const canvas=await window.html2canvas(sec, {scale:2, useCORS:true, backgroundColor:"#ffffff"});
      const h=canvas.height*(pageW/canvas.width);
      if(h<=pageH){
        if(y>0 && y+h>pageH){ doc.addPage(); y=0; }
        doc.addImage(canvas.toDataURL("image/jpeg",0.9), "JPEG", 0, y, pageW, h); y+=h;
      }else{
        /* 한 칸이 한 쪽보다 길면 쪽 높이만큼 잘라 이어 붙인다 */
        if(y>0){ doc.addPage(); y=0; }
        const sliceH=Math.floor(canvas.width*pageH/pageW);
        for(let sy=0; sy<canvas.height; sy+=sliceH){
          const part=document.createElement("canvas");
          part.width=canvas.width; part.height=Math.min(sliceH, canvas.height-sy);
          part.getContext("2d").drawImage(canvas, 0, sy, canvas.width, part.height, 0, 0, canvas.width, part.height);
          if(sy>0) doc.addPage();
          const ph=part.height*(pageW/canvas.width);
          doc.addImage(part.toDataURL("image/jpeg",0.9), "JPEG", 0, 0, pageW, ph); y=ph;
        }
      }
    }
  } finally {
    document.body.removeChild(wrap);
  }
  return doc.output("blob");
}
function bulkDownloadAssignmentPdfs(assignment, submissionList, btn){
  const all=bulkExpandRounds(submissionList);
  askExportScope("PDF 내보내기", all.length-submissionList.length, prev=>bulkExportZip(assignment, prev?all:submissionList, btn, "PDF", async (sub, base)=>[{name:base+".pdf", blob:await submissionToPdfBlob(sub)}]));
}

/* 제출물 상세 — 첨삭 화면 (교수, 페이지). 기본은 원본 블록만 한 줄로 보여주고,
   블록을 우클릭해 [첨삭]을 선택해야 그 블록만 이전 버전(위)/첨삭 입력란(아래)으로 분리된다.
   이미 첨삭이 저장되어 원본과 달라진 블록은 처음부터 분리된 채로 보여준다.
   version을 주면(과제 관리 목록의 버전 드롭다운에서 옛 버전을 골랐을 때) 그 버전을 읽기 전용으로 보여준다 —
   편집·메모 추가·피드백 전달은 항상 최신 버전에서만 할 수 있고, "피드백 전달"을 다시 누르면 지금 화면
   내용(이전 버전에서 이어서 편집한 첨삭+메모)이 새 버전으로 저장된다. */
async function rProfSubmissionReview(id, version){
  const c=document.createElement("div"); c.className="card";
  c.innerHTML=`<button class="btn ghost sm" id="reviewBackBtn" style="margin-bottom:10px">${ICONS.close} ${activeTab==="profAssignHub"&&!profAssignFolderId?"목록으로":"제출함으로"}</button>
    <h2 id="reviewTitle">${ICONS.edit} 불러오는 중…</h2>
    <p class="hint" id="reviewHint">학생 원본 옆의 <b>[피드백 입력]</b>을 누르면 오른쪽에 피드백 입력칸이 열립니다. 거기서 바로 고치거나 블록을 넣고 지울 수 있고, 고친 곳은 양쪽에 같은 색으로 표시됩니다. 왼쪽 원본을 <b>우클릭</b>하면 <b>메모</b>(글자를 드래그해 선택한 채면 그 범위에 각주로, 아니면 블록 전체에)를 답니다. 다 마쳤으면 맨 아래 [피드백 전달]로 학생에게 돌려주세요.</p>
    <div id="reviewCheckBar"></div>
    <div id="reviewVersionBanner"></div>
    <div id="reviewPairs"><p class="hint">불러오는 중…</p></div>
    <div id="reviewEvalBox"></div>
    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:14px">
      <div id="reviewScoreCheckBar" style="display:contents"></div>
      <button class="btn sm" id="reviewSaveBtn" style="margin-left:auto">${ICONS.upload} 피드백 전달</button>
    </div>`;
  app.appendChild(c);
  c.querySelector("#reviewBackBtn").onclick=()=>{
    const d=sbReviewMemoDraft;
    if(d && d.reviewId===id && JSON.stringify(d.memos)!==d.savedJson
       && !confirm("아직 [피드백 전달]을 누르지 않은 메모가 있습니다. 나가면 사라집니다. 나갈까요?")) return;
    sbReviewMemoDraft=null;
    profReviewId=null; profReviewVersion=null; render(); window.scrollTo(0,0);
  };

  const res=await apiFetch("professor-submission?id="+id+(version?("&version="+version):""));
  if(!c.isConnected) return;
  const titleEl=document.getElementById("reviewTitle");
  const pairsEl=document.getElementById("reviewPairs");
  const bannerEl=document.getElementById("reviewVersionBanner");
  const saveBtn=document.getElementById("reviewSaveBtn");
  if(!res.ok || !res.body){ if(titleEl) titleEl.textContent="불러오지 못했습니다"; return; }
  const sub=res.body.submission;
  const isLatest = !sub.latestVersion || sub.viewingVersion===sub.latestVersion;
  /* 2026-09-15: 제출 차수(재제출) — 이 화면이 몇 차 제출물인지 밝히고, 이전 차수로도 바로 넘어간다.
     ("제출 차수"는 학생이 낸 횟수, 아래 "버전"은 교수가 저장한 첨삭 횟수로 서로 다른 개념이다) */
  const subRounds=Array.isArray(sub.rounds)?sub.rounds:[];
  const subRoundNo=sub.round||subRounds.length||1;
  if(titleEl) titleEl.innerHTML=`${ICONS.edit} ${esc(sub.studentName)} · ${TYPE_LABEL[sub.type]} — ${esc(sub.assignmentTitle)}${subRoundNo>1?` <span class="assign-type-badge round-badge">${subRoundNo}차 제출</span>`:""}`;
  const hintEl=document.getElementById("reviewHint");
  if(hintEl && sub.type==="storyboard") hintEl.textContent="그림을 클릭하면 크게 볼 수 있고, [피드백 그리기]로 그 이미지 위에 직접 그릴 수 있습니다. [메모 추가]로 칸마다 메모를 남길 수 있습니다(지문·대사를 드래그해 선택한 채 누르면 그 부분에 각주로 표시). 과제 전체에 대한 말은 맨 아래 [전체 평가]에 적고, [피드백 전달]로 학생에게 돌려주세요.";
  if(hintEl && sub.type==="file") hintEl.textContent="학생이 낸 파일입니다. jpg · png는 클릭하면 크게 볼 수 있고, [피드백 그리기]를 눌렀을 때만 그림 위에 첨삭할 수 있습니다. clip 파일은 내려받아 확인하세요. 글로 남길 말은 아래 [평가]에 적고, 맨 아래 [피드백 전달]로 학생에게 돌려주세요.";
  /* 2026-09-08: 첨삭을 하지 않고 읽어보기만 해도 "과제 확인" 표시를 남길 수 있다 */
  const checkBar=document.getElementById("reviewCheckBar");
  if(checkBar){
    const isChecked=!!sub.checkedAt;
    const roundBar=subRounds.length>1
      ? `<p class="hint" style="display:flex;align-items:center;gap:8px;margin:0 0 8px">제출 차수
          <select id="reviewRoundSelect" style="font-size:12px;padding:2px 4px;border:1px solid var(--line);border-radius:6px">
            ${subRounds.slice().reverse().map(rd=>`<option value="${rd.id}"${rd.id===sub.id?" selected":""}>${rd.round}차 제출${rd.round===subRounds.length?" (최신)":""} · ${fmtDateTime(rd.submittedAt)}${rd.hasFeedback?" · 첨삭 완료":""}</option>`).join("")}
          </select>
          <span>학생이 다시 제출한 내용은 이렇게 차수로 나뉘어 저장됩니다(이전 차수는 그대로 보존).</span></p>`
      : "";
    /* 2026-09-22: 점수 — 제출함 목록의 점수 칸과 같은 값을 고친다(어느 쪽에서 바꿔도 서로 반영된다) */
    /* 2026-09-27: 점수 · 과제 확인 · 피드백 전달을 한 줄에 — 설명 문구는 마우스를 올리면 보이게 */
    const scoreBar=isLatest?`<span title="${sub.maxScore!=null?`이 과제의 배점은 ${sub.maxScore}점입니다. `:""}점수는 입력칸을 벗어나면 바로 저장되고, 제출함 목록에도 같이 반영됩니다.">${scoreInputHtml(sub.id, sub.score, sub.maxScore!=null?sub.maxScore:null)}</span>`:"";
    checkBar.innerHTML=roundBar;
    /* 2026-09-27: 점수 입력 · 과제 확인은 페이지 맨 위가 아니라 맨 아래 [피드백 전달] 버튼 바로 위에 둔다 */
    const scoreCheckBar=document.getElementById("reviewScoreCheckBar")||checkBar;
    scoreCheckBar.innerHTML=scoreBar+`<button type="button" class="btn ghost sm submit-check-btn${isChecked?" checked":""}" data-id="${sub.id}" data-checked="${isChecked?1:0}" title="첨삭과 별개로, 이 제출물을 확인했다는 표시입니다${isChecked?` (확인 ${esc(fmtDate(sub.checkedAt))})`:""}">${isChecked?ICONS.check+" 확인함":"과제 확인"}</button>`;
    /* 나가는 길은 [제출함으로] 버튼과 같다 — 아직 전달하지 않은 메모가 있으면 먼저 물어본다 */
    bindSubmitCheckBtns(scoreCheckBar, ()=>{ const b=document.getElementById("reviewBackBtn"); if(b) b.click(); });
    bindScoreInputs(scoreCheckBar);
    const roundSel=document.getElementById("reviewRoundSelect");
    if(roundSel) roundSel.onchange=()=>{ profReviewId=Number(roundSel.value); profReviewVersion=null; render(); window.scrollTo(0,0); };
  }
  if(bannerEl){
    if(!isLatest){
      bannerEl.innerHTML=`<p class="hint" style="color:var(--accent)">첨삭 버전 ${sub.viewingVersion} / ${sub.latestVersion} 을 보고 있습니다 (과거 기록, 읽기 전용). <button type="button" class="btn ghost sm" id="reviewGoLatestBtn" style="margin-left:6px">최신 버전에서 계속 편집</button></p>`;
      const goBtn=document.getElementById("reviewGoLatestBtn");
      if(goBtn) goBtn.onclick=()=>{ profReviewVersion=null; render(); };
    }else if(sub.type==="storyboard" || sub.type==="file"){
      bannerEl.innerHTML = sub.latestVersion ? `<p class="hint">현재 버전 ${sub.latestVersion}입니다. 이미지의 [피드백 그리기]를 누르면 그 즉시 새 버전으로 저장됩니다. 새 버전을 또 만들지 않고 평가만 덧붙여 돌려주려면 맨 아래 [피드백 전달]을 누르세요.</p>` : "";
    }else if(sub.latestVersion){
      bannerEl.innerHTML=`<p class="hint">현재 버전 ${sub.latestVersion}을 이어서 편집하는 중입니다. "피드백 전달"을 누르면 버전 ${sub.latestVersion+1}로 새로 저장됩니다.</p>`;
    }else{
      bannerEl.innerHTML="";
    }
  }
  /* 2026-09-10: "평가" — 첨삭·메모와 별개로 교수가 남기는 총평(선택 입력). 콘티처럼 "피드백 전달"
     버튼이 없는 화면에서도 남길 수 있도록 자체 [평가 저장] 버튼을 둔다. 첨삭 버전과 무관하게
     "가장 최근에 저장한 총평" 하나만 보관되고, 학생 피드백 화면에 그대로 보인다. */
  const evalBox=document.getElementById("reviewEvalBox");
  let evalTa=null;
  if(evalBox && isLatest){
    evalBox.innerHTML=`<div class="review-eval">
      <div class="review-eval-label">${ICONS.check} ${(sub.type==="storyboard"||sub.type==="file")?"전체 평가":"평가"} <span class="hint">(선택 사항 · 학생에게 그대로 보입니다)</span></div>
      <textarea id="reviewEvalInput" class="review-eval-input" rows="3" placeholder="과제 전체에 대한 평가를 자유롭게 적어주세요. 비워두어도 됩니다."></textarea>
      <p class="hint" style="margin:4px 0 0">아래 [피드백 전달]을 누르면 이 평가도 함께 전달됩니다.</p>
    </div>`;
    evalTa=document.getElementById("reviewEvalInput");
    evalTa.value=sub.evaluation||"";
    /* 2026-09-16: 피드백 그리기 페이지에 다녀오기 전에 쓰던 평가 글을 되살린다 */
    if(profReviewReturn && profReviewReturn.reviewId===id && profReviewReturn.evalText!=null){
      evalTa.value=profReviewReturn.evalText; profReviewReturn.evalText=null;
    }
    /* 2026-09-17: [평가 저장] 버튼 제거 — 평가는 [피드백 전달] 때만 함께 저장·전달된다 */
  }else if(evalBox && (sub.evaluation||"").trim()){
    evalBox.innerHTML=`<div class="review-eval"><div class="review-eval-label">평가</div><div class="review-eval-view">${esc(sub.evaluation)}</div></div>`;
  }

  if(sub.type==="storyboard" || sub.type==="file"){
    const isFile = sub.type==="file";
    const sbData=Array.isArray(sub.data)?sub.data:[];
    /* 2026-09-17: 콘티 첨삭에도 메모 — 칸(블록 id)마다 메모를 단다. 그림을 그리러 다녀와도
       사라지지 않도록 sbReviewMemoDraft에 들고 있다가, 그림 저장·[피드백 전달] 때 함께 저장한다. */
    const savedMemos=Array.isArray(sub.memos)?sub.memos:[];
    let sbMemos;
    if(isLatest && sbReviewMemoDraft && sbReviewMemoDraft.reviewId===id) sbMemos=sbReviewMemoDraft.memos;
    else sbMemos=savedMemos.slice();
    if(isLatest) sbReviewMemoDraft={reviewId:id, memos:sbMemos, savedJson:JSON.stringify(savedMemos)};
    renderSbFeedbackBlocks(pairsEl, sbData, sub.feedback, {
      editable:isLatest,
      memos:sbMemos,
      memoEditable:isLatest,
      submittedLabel: isFile ? "학생이 낸 파일" : undefined,
      emptyText: isFile ? "제출된 파일이 없습니다." : undefined,
      /* 2026-09-15: 파일 과제는 그림을 눌러도 크게 보기만 — 그리기는 [피드백 그리기] 버튼으로만 */
      drawByButtonOnly: isFile,
      onFeedback: async (blockId, baseKey, newKey, blank)=>{
        const r=await submitStoryboardFeedback(id, sbData, sub.feedback, blockId, baseKey, newKey, blank, sbMemos);
        if(r.ok && sbReviewMemoDraft && sbReviewMemoDraft.reviewId===id) sbReviewMemoDraft.savedJson=JSON.stringify(sbMemos);
        /* 그림 한 장을 저장한 것일 뿐, 아직 "전달"은 아니다 — 전달은 아래 [피드백 전달] 버튼에서 (2026-09-11) */
        if(r.ok){ profReviewVersion=null; render(); }
        return r;
      },
    });
    /* 2026-09-11: 콘티도 다른 과제와 똑같이 [피드백 전달] 버튼을 둔다.
       콘티는 그림을 저장할 때마다 이미 새 버전으로 올라가 있으므로, 이 버튼은 새 버전을 만들지 않고
       "지금까지 그린 첨삭 + 평가"를 학생에게 보냄으로 표시한다(= 학생 화면에 알림이 뜬다). */
    if(saveBtn){
      saveBtn.style.display=isLatest?"":"none";
      saveBtn.innerHTML=ICONS.upload+" 피드백 전달";
      saveBtn.onclick=async ()=>{
        const memoChanged=JSON.stringify(sbMemos)!==JSON.stringify(savedMemos);
        /* 메모가 바뀌었으면 지금 그림 상태 그대로 새 버전을 하나 만들어 메모와 함께 저장한다
           (메모는 첨삭 버전마다 보관되기 때문). 메모가 그대로면 예전처럼 "전달" 표시만 한다. */
        const payload = memoChanged
          ? {id, feedback: sub.feedback || sbPassthroughFeedback(sbData), memos:sbMemos}
          : {id, deliver:true};
        if(evalTa) payload.evaluation=evalTa.value;
        saveBtn.disabled=true;
        const r=await apiFetch("professor-submission", {method:"POST", body:JSON.stringify(payload)});
        saveBtn.disabled=false;
        if(!r.ok){ alert((r.body&&r.body.error)||"전달에 실패했습니다."); return; }
        sbReviewMemoDraft=null;
        alert((memoChanged || (r.body && r.body.delivered))
          ? "피드백을 학생에게 전달했습니다."
          : "평가를 저장하고 확인 표시를 했습니다. (아직 그린 피드백이나 메모가 없습니다)");
        /* 2026-09-14: 전달을 마치면 첨삭 화면에 머무르지 않고 그 과제의 제출함으로 자동으로 나간다 */
        profReviewId=null; profReviewVersion=null; render(); window.scrollTo(0,0);
      };
    }
    return;
  }
  /* 2026-11-15: 왼쪽 학생 원본 / 오른쪽 피드백 입력 — 모든 블록이 처음부터 입력칸으로 열려 있고,
     고친 곳은 양쪽에 같은 색으로 표시된다(위/아래 분리 방식 폐기) */
  const pairs=buildReviewPairs(sub.type, sub.data, sub.feedback);
  rvCutMode=false;
  const reviewMemos=Array.isArray(sub.memos)?sub.memos.slice():[];
  const ctx=makeReviewCtx({type:sub.type, pairs, editable:isLatest, memos:reviewMemos,
    memoOpts:{canAdd:isLatest, canDelete:isLatest, canEdit:isLatest}});
  pairsEl.innerHTML="";
  const grid=document.createElement("div"); grid.className="rv-compare";
  const colL=document.createElement("div"), colR=document.createElement("div");
  /* 2026-11-15 (2): 최신 버전에서는 오른쪽 피드백 입력 열을 처음엔 숨기고, 원본 머리의 [피드백 입력]을 눌러야 연다.
     (닫아도 입력한 내용은 pairs에 남아 [피드백 전달] 때 함께 저장된다. 옛 버전 보기는 읽기 전용이라 늘 보여준다) */
  let fbOpen=!isLatest;
  grid.appendChild(colL); pairsEl.appendChild(grid);
  ctx.left=colL;
  const setFbOpen=(on)=>{
    fbOpen=on;
    grid.classList.toggle("rv-single", !on);
    if(on){ grid.appendChild(colR); ctx.right=colR; }
    else{ colR.remove(); ctx.right=null; }
    ctx.rerender();
  };
  ctx.headRender=(head, side)=>{
    head.innerHTML = side==="orig"
      ? `<div class="rv-col-head-row"><div class="rv-col-title">${ICONS.file} 학생 원본</div>
           ${isLatest && !fbOpen ? `<button type="button" class="btn sm icon-btn rv-fb-open">${ICONS.edit} 피드백 입력</button>` : ""}</div>
         <p class="hint rv-col-hint">${isLatest?"글자를 드래그해 선택한 채 <b>우클릭</b>하면 그 부분에, 그냥 우클릭하면 블록 전체에 메모를 답니다."+(fbOpen?"":" 원본을 고쳐 주려면 [피드백 입력]을 누르세요."):"제출 당시 원본입니다."}</p>`
      : `<div class="rv-col-head-row"><div class="rv-col-title">${ICONS.edit} ${isLatest?"피드백 입력":"피드백"}</div>
           ${isLatest ? `<button type="button" class="btn ghost sm icon-btn rv-fb-close" title="입력 열을 접습니다 (입력한 내용은 남아 있습니다)">${ICONS.close} 접기</button>` : ""}</div>
         <p class="hint rv-col-hint">${isLatest?"고친 곳은 왼쪽 원본과 같은 색으로 표시됩니다(색에 마우스를 올리면 짝이 진해집니다).":"이 버전에서 고친 곳이 왼쪽과 같은 색으로 표시됩니다."}</p>`;
    const ob=head.querySelector(".rv-fb-open"); if(ob) ob.onclick=()=>setFbOpen(true);
    const cb=head.querySelector(".rv-fb-close"); if(cb) cb.onclick=()=>setFbOpen(false);
  };
  setFbOpen(fbOpen);
  rvWatch(ctx, grid);
  if(saveBtn) saveBtn.style.display=isLatest?"":"none";

  if(saveBtn) saveBtn.onclick=async ()=>{
    /* 입력칸은 고칠 때마다 p.after를 바로 맞추므로 화면을 다시 훑지 않는다. 플롯의 빈 섹션 자리표시는 저장에서 뺀다 */
    const live=pairs.filter(p=>!p.placeholder);
    const afterList=live.map(p=>p.after);
    const feedback=buildFeedbackFromPairs(sub.type, sub.data, afterList, live);
    const payload={id, feedback, memos:reviewMemos};
    if(evalTa) payload.evaluation=evalTa.value;   /* 평가도 함께 저장 */
    const r=await apiFetch("professor-submission", {method:"POST", body:JSON.stringify(payload)});
    /* rProfSubmissionReview(id)를 직접 다시 부르면 app.innerHTML을 지우지 않고 카드를 또 appendChild해서
       화면에 이전 카드+새 카드가 이중으로 쌓인다(2026-08-20 발견). render()를 거쳐야 app이 먼저 비워진 뒤
       profReviewId 기준으로 이 함수가 다시 호출된다. */
    /* 2026-09-14: 전달 후에는 제출함 화면으로 자동 이동(profReviewId=null) */
    if(r.ok){ alert("피드백을 학생에게 전달했습니다."); profReviewId=null; profReviewVersion=null; render(); window.scrollTo(0,0); }
    else alert((r.body&&r.body.error)||"저장에 실패했습니다.");
  };
}

/* 플롯 제출물 → 첨삭 화면에 그릴 항목 목록 (섹션 설명 1개 + 그 섹션에 배치된 아이디어 카드 각각).
   2026-09-11: 예전에는 한 섹션을 블럭 하나로 합쳐 보여줘서 아이디어를 여러 개 만들어 제출해도
   교수 화면에서는 하나로 뭉쳐 보였다. 이제 학생 화면과 같이 카드별로 나눈다.
   항목 id: 섹션은 섹션 id, 아이디어는 "섹션id::아이디어id" (예전 제출물은 "섹션id::i0" 형태로 대체).
   ideas가 없는 예전 제출물(ideaTexts만 있음)도 같은 모양으로 변환한다. */
function plotReviewItems(data){
  const sections=(data&&data.sections)||[];
  const out=[];
  sections.forEach((s,i)=>{
    const secId=String(s.id||("s"+i));
    const group={id:secId, name:s.name||`섹션 ${i+1}`};
    /* 2026-10-05: 섹션 설명은 과제 블럭이 아니므로 첨삭·PDF 항목에서 뺀다(예전 제출물에 desc가 있어도 숨김) */
    const ideas=(Array.isArray(s.ideas)&&s.ideas.length)
      ? s.ideas.map((it,j)=>({pid:secId+"::"+((it&&it.id)||("i"+j)), text:(it&&it.text)||""}))
      : (s.ideaTexts||[]).map((t,j)=>({pid:secId+"::i"+j, text:t||""}));
    ideas.forEach((it,j)=>{ out.push({id:it.pid, label:`아이디어 ${j+1}`, group, kind:"plotIdea", before:it.text}); });
  });
  return out;
}
/* 제출 데이터(data) + 기존 첨삭(feedback) → 화면에 그릴 "블럭 쌍" 배열 (타입별로 모양이 다름) */
function buildReviewPairs(type, data, feedback){
  if(type==="plan"){
    const fb=feedback||{};
    return PLAN_FIELDS.map(f=>({
      id:f.k, label:f.label, before:(data&&data[f.k])||"",
      after: Object.prototype.hasOwnProperty.call(fb,f.k) ? fb[f.k] : ((data&&data[f.k])||""),
    }));
  }
  if(type==="plot"){
    /* 2026-11-15: 교수가 아이디어 카드를 새로 넣거나(added) 지울(deleted) 수 있다. 아이디어가 없는 섹션도
       자리표시(placeholder)로 보여줘서 거기에도 카드를 넣을 수 있게 한다(자리표시는 저장하지 않음). */
    const items=plotReviewItems(data);
    const fbArr=Array.isArray(feedback)?feedback:[];
    const byId={}; fbArr.forEach(f=>{ if(f&&f.id!=null) byId[String(f.id)]=f; });
    const secList=((data&&data.sections)||[]).map((s,i)=>({id:String(s.id||("s"+i)), name:s.name||`섹션 ${i+1}`}));
    const secIdx={}; secList.forEach((g,i)=>{ secIdx[g.id]=i; });
    let out=items.map(it=>{
      const f=byId[it.id];
      return { id:it.id, label:it.label, group:it.group, kind:it.kind, before:it.before, deleted:!!(f&&f.deleted),
               after: f&&f.deleted ? "" : (f&&typeof f.text==="string" ? f.text : it.before) };
    });
    let lastId=null;
    fbArr.forEach(f=>{
      if(!f) return;
      if(f.added){
        const sid=String(f.sectionId||"");
        const g=secList.find(x=>x.id===sid) || {id:sid||"added", name:f.sectionName||"섹션"};
        const np={ id:String(f.id), label:"교수님이 추가한 아이디어", group:g, kind:"plotIdea", added:true,
                   before:"", after: typeof f.text==="string" ? f.text : "" };
        let at=lastId!=null ? out.findIndex(x=>x.id===lastId) : -1;
        if(at<0 || !out[at].group || out[at].group.id!==g.id){ at=out.findIndex(x=>x.group && x.group.id===g.id)-1; }
        out.splice(at+1, 0, np);
      }
      if(f.id!=null) lastId=String(f.id);
    });
    const res=[];
    secList.forEach(g=>{
      const its=out.filter(x=>x.group && x.group.id===g.id);
      if(its.length) res.push(...its);
      else res.push({id:"ph::"+g.id, placeholder:true, group:g, kind:"plotIdea", label:"", before:"", after:""});
    });
    out.filter(x=>!x.group || secIdx[x.group.id]==null).forEach(x=>res.push(x));
    return res;
  }
  if(type==="write"){
    const blocks=Array.isArray(data)?data:[];
    const fbArr=Array.isArray(feedback)?feedback:[];
    /* 2026-11-12: 교수가 칸을 새로 넣거나(added) 지운(deleted) 첨삭 — 첨삭 배열이 "화면 순서대로의 칸 목록"이 된다.
       학생 칸은 id로 짝을 찾고, 첨삭에 없는 학생 칸은 원래 자리(앞 칸 뒤)에 그대로 끼운다.
       added/deleted가 하나도 없는 예전 첨삭은 아래 예전 방식(순서 = 제출 칸 순서) 그대로다. */
    if(fbArr.some(f=>f && (f.added || f.deleted || f.moved))){
      const seq=[], used=new Set();
      fbArr.forEach(f=>{
        if(!f) return;
        if(f.added){ seq.push({f}); return; }
        const bi=blocks.findIndex(b=>b && b.id===f.id);
        if(bi>=0 && !used.has(bi)){ used.add(bi); seq.push({bi, f}); }
      });
      blocks.forEach((b,bi)=>{
        if(used.has(bi)) return;
        let at=0; seq.forEach((s,k)=>{ if(s.bi!=null && s.bi<bi) at=k+1; });
        seq.splice(at, 0, {bi, f:null});
      });
      return seq.map(s=>{
        if(s.f && s.f.added){
          const f=s.f;
          return { id:f.id, label:"교수님이 추가한 칸", kind:"write", added:true,
            group: f.sectionId ? {id:f.sectionId, name:f.sectionName||"섹션"} : null,
            subgroup: f.groupId ? {id:f.groupId, name:f.groupName||"그룹"} : null,
            before:"", after: typeof f.text==="string" ? f.text : "", items:null,
            meta:{backgrounds:[], characters:[]} };
        }
        const b=blocks[s.bi], f=s.f;
        const mv=!!(f && f.moved);   /* 교수가 옮긴 칸은 첨삭에 적힌 자리(단계/섹션 블럭)를 따른다 */
        const secId=mv?f.sectionId:b.sectionId, secName=mv?f.sectionName:b.sectionName;
        const grpId=mv?f.groupId:b.groupId, grpName=mv?f.groupName:b.groupName;
        return {
          id:b.id||("i"+s.bi), label:`${s.bi+1}. ${b.title||"(제목 없음)"}`, kind:"write", moved:mv,
          group: secId ? {id:secId, name:secName||"섹션"} : null,
          subgroup: grpId ? {id:grpId, name:grpName||"그룹"} : null,
          title:b.title||"",
          before:b.text||"",
          after: f && f.deleted ? "" : (f && typeof f.text==="string" ? f.text : (b.text||"")),
          deleted: !!(f && f.deleted),
          items: Array.isArray(b.items) ? b.items : null,
          meta: {backgrounds:Array.isArray(b.backgrounds)?b.backgrounds:[], characters:Array.isArray(b.characters)?b.characters:[]},
        };
      });
    }
    return blocks.map((b,i)=>{
      const fbItem=fbArr[i];
      return {
        id:b.id||("i"+i),
        label:`${i+1}. ${b.title||"(제목 없음)"}`,
        kind:"write",
        group: b.sectionId ? {id:b.sectionId, name:b.sectionName||"섹션"} : null,
        subgroup: b.groupId ? {id:b.groupId, name:b.groupName||"그룹"} : null,
        title:b.title||"",
        before:b.text||"",
        after: fbItem&&typeof fbItem.text==="string" ? fbItem.text : (b.text||""),
        /* 2026-09-15: 지문/대사 칸 구조 — 있으면 이 경계대로 그린다(옛 제출물은 없어서 null) */
        items: Array.isArray(b.items) ? b.items : null,
        /* 2026-11-12: 학생 글쓰기 화면처럼 칸 번호 배지 + 배경/캐릭터 줄(예전 제출물엔 없어서 빈 줄) */
        num: i+1,
        meta: {backgrounds:Array.isArray(b.backgrounds)?b.backgrounds:[], characters:Array.isArray(b.characters)?b.characters:[]},
      };
    });
  }
  if(type==="background"){
    const fb=feedback||{};
    return BG_FIELDS.map(f=>({
      id:f.k, label:f.label, before:(data&&data[f.k])||"",
      after: Object.prototype.hasOwnProperty.call(fb,f.k) ? fb[f.k] : ((data&&data[f.k])||""),
    }));
  }
  if(type==="event"){
    const fb=feedback||{};
    /* 2026-11-15: 학생 사건 설정 화면처럼 "사건 개요" 같은 묶음 머리말 아래에 항목을 놓는다 */
    const n=eventPagesInData(data);
    const secOf={}, baseLabel={};
    EVENT_SECTIONS.forEach((s,si)=>s.fields.forEach(f=>{ secOf[f.k]=si; baseLabel[f.k]=f.label; }));
    return eventFieldsFor(n).map(f=>{
      const si=secOf[f.fk];
      return {
        id:f.k, label:baseLabel[f.fk]||f.label,
        group: si!=null ? {id:`ev${f.page}:${si}`, name:(n>1?`사건 ${f.page+1} · `:"")+EVENT_SECTIONS[si].title} : null,
        before:(data&&data[f.k])||"",
        after: Object.prototype.hasOwnProperty.call(fb,f.k) ? fb[f.k] : ((data&&data[f.k])||""),
      };
    });
  }
  if(type==="character"){
    const chars=Array.isArray(data)?data:[];
    const fbArr=Array.isArray(feedback)?feedback:[];
    /* 2026-11-15: 교수가 캐릭터를 새로 넣거나(added) 지운(deleted) 첨삭 — id로 짝을 찾고 첨삭 순서를 따른다 */
    if(fbArr.some(f=>f && (f.added || f.deleted))){
      const seq=[], used=new Set();
      fbArr.forEach(f=>{
        if(!f) return;
        if(f.added){ seq.push({f}); return; }
        const ci=chars.findIndex(c=>c && c.id===f.id);
        if(ci>=0 && !used.has(ci)){ used.add(ci); seq.push({ci, f}); }
      });
      chars.forEach((c,ci)=>{
        if(used.has(ci)) return;
        let at=0; seq.forEach((s,k)=>{ if(s.ci!=null && s.ci<ci) at=k+1; });
        seq.splice(at, 0, {ci, f:null});
      });
      return seq.map(s=>{
        if(s.f && s.f.added){
          const t=typeof s.f.text==="string" ? s.f.text : "";
          return { id:s.f.id, label:(parseCharFeedbackText(t).name||"").trim()||"새 캐릭터", kind:"character", added:true, before:"", after:t };
        }
        const ch=chars[s.ci], f=s.f;
        return { id:ch.id||("i"+s.ci), label:ch.name||`캐릭터 ${s.ci+1}`, kind:"character", before:ch.text||"",
                 deleted:!!(f&&f.deleted), after: f&&f.deleted ? "" : (f&&typeof f.text==="string" ? f.text : (ch.text||"")) };
      });
    }
    return chars.map((ch,i)=>{
      const fbItem=fbArr[i];
      return { id:ch.id||("i"+i), label:ch.name||`캐릭터 ${i+1}`, kind:"character", before:ch.text||"", after: fbItem&&typeof fbItem.text==="string" ? fbItem.text : (ch.text||"") };
    });
  }
  if(type==="practice"){
    /* 스토리텔링 실습 — data.items([{id,label,text}])를 그대로 블럭으로. 첨삭은 [{id,text}] */
    const items=(data&&Array.isArray(data.items))?data.items:[];
    const fbArr=Array.isArray(feedback)?feedback:[];
    const group=data&&data.title?{id:"practice", name:data.title}:null;
    return items.map((it,i)=>{
      const f=fbArr.find(x=>x&&x.id===it.id)||null;
      return { id:it.id||("i"+i), label:it.label||`항목 ${i+1}`, group, before:it.text||"",
               after: f&&typeof f.text==="string" ? f.text : (it.text||"") };
    });
  }
  return [];
}

/* ===== 🖼 콘티 피드백(이미지) =====
   텍스트 타입들과 달리 buildReviewPairs/renderReviewPairs(단어 diff 방식)를 쓰지 않고 별도로 처리한다.
   feedback JSON 모양: {blocks:[{id, beforeKey, afterKey}, ...]} — 라운드(버전)마다 그 라운드에서
   "시작한 이미지"(beforeKey)와 "그 라운드에 새로 그린 이미지"(afterKey)를 블록별로 그대로 저장해서,
   각 버전 스스로 자기 전후 비교 쌍을 담고 있다(과거 버전을 봐도 그 때의 전후를 그대로 보여줄 수 있음).
   한 라운드에서 손대지 않은 블록은 beforeKey===afterKey로 이어서 저장된다(요구사항: 다음 라운드에서
   "기존 수정버전"이 새 원본이 되도록). */
let sbReviewMemoDraft=null;
/* 그림을 하나도 안 그린 상태의 feedback(모든 칸 이전=이후=원본) — 메모만 먼저 전달할 때 쓴다 */
function sbPassthroughFeedback(dataBlocks){
  return {blocks:(dataBlocks||[]).filter(b=>!b.clip).map(b=>({id:b.id, beforeKey:b.key, afterKey:b.key}))};
}
function renderSbFeedbackBlocks(container, dataBlocks, feedback, opts){
  opts=opts||{};
  const memos=opts.memos||null;
  /* 메모를 더하거나 지운 뒤 다시 그릴 때 화면이 위로 튀지 않게 스크롤 위치를 지킨다 */
  const rerender=()=>{ const y=window.scrollY; renderSbFeedbackBlocks(container, dataBlocks, feedback, opts); window.scrollTo(0,y); };
  container.innerHTML="";
  if(!dataBlocks.length){ container.innerHTML=`<p class="hint">${opts.emptyText||"제출된 콘티가 없습니다."}</p>`; return; }
  const fbMap={};
  ((feedback && feedback.blocks)||[]).forEach(b=>{ fbMap[b.id]=b; });
  /* 칸 번호·대사 번호는 제출 데이터에 담겨 오지만(2026-09-14 이후 제출물), 없으면 여기서
     콘티 화면과 같은 방식으로 위에서부터 이어 센다. */
  const counter={row:0, dlg:0};
  dataBlocks.forEach(b=>{
    /* 2026-09-15: 파일 과제의 clip 파일 — 브라우저가 열 수 없으므로 내려받기 버튼만 놓는다 */
    if(b.clip){
      const rowNo=b.no || (++counter.row);
      counter.row=rowNo;
      const row=document.createElement("div"); row.className="sb-fb-row";
      const lbl=document.createElement("div"); lbl.className="sb-fb-label";
      lbl.textContent=rowNo+". "+(b.fileName||b.title||"파일");
      const a=document.createElement("a"); a.className="btn ghost sm icon-btn file-dl-link";
      a.href=fileDownloadUrl(b.key, b.fileName||b.title);
      a.setAttribute("download", b.fileName||b.title||"assignment.clip");
      a.innerHTML=ICONS.download+" 내려받기"+(b.bytes?` <span class="hint">(${fileSizeText(b.bytes)})</span>`:"");
      const note=document.createElement("span"); note.className="hint";
      note.textContent="clip 파일은 화면에서 바로 볼 수 없어 내려받아 클립스튜디오에서 열어야 합니다.";
      const body=document.createElement("div"); body.className="sb-fb-clip-row";
      body.append(a, note);
      row.append(lbl, body);
      container.appendChild(row);
      return;
    }
    const sz=sbSizeOf(b.size);
    const fb=fbMap[b.id];
    const rowNo=b.no || (++counter.row);
    counter.row=rowNo;
    const row=document.createElement("div"); row.className="sb-fb-row";
    const lbl=document.createElement("div"); lbl.className="sb-fb-label";
    lbl.textContent=rowNo+". "+(b.title||"(제목 없음)");
    row.appendChild(lbl);
    const imgsWrap=document.createElement("div"); imgsWrap.className="sb-fb-images";
    /* 지금 피드백을 그릴 기준이 되는 그림(첨삭 전이면 학생이 낸 원본, 뒤면 지금까지의 피드백본) */
    const baseKey = fb ? fb.afterKey : b.key;
    const startDraw = opts.editable ? ()=>{
      openStoryboardFeedbackDrawPage(b.title||"", sbNormalizeSize(b.size), baseKey, async (newKey, info)=>{
        const r=await opts.onFeedback(b.id, baseKey, newKey, !!(info&&info.blank));
        if(!r || !r.ok){ alert((r&&r.body&&r.body.error)||"저장에 실패했습니다."); return {ok:false}; }
        return r;
      });
    } : null;
    /* (2026-09-11) 이미지를 클릭하면 크게 볼 수 있다. 업로드한 이미지도 여기서 크게 띄운 뒤
       교수는 [이 그림에 피드백 그리기]로 바로 그 위에 그릴 수 있다. */
    const mk=(key,label,drawable)=>{
      const box=document.createElement("div"); box.className="sb-fb-imgbox";
      const cap=document.createElement("span"); cap.className="sb-fb-imglabel"; cap.textContent=label;
      const img=document.createElement("img");
      img.src="/api/storyboard-image?key="+encodeURIComponent(key);
      sbThumbStyle(img, sz); img.alt=label;
      img.classList.add("sb-fb-img-zoom");
      /* 2026-09-15: opts.drawByButtonOnly면 그림을 눌러도 크게 보기만 하고, 그리기는 아래
         [피드백 그리기] 버튼을 눌렀을 때만 시작한다(실수로 그리기 화면이 열리는 것을 막기 위함). */
      const canDrawHere = drawable && startDraw && !opts.drawByButtonOnly;
      img.title=canDrawHere ? "클릭하면 크게 보고 바로 피드백을 그릴 수 있습니다" : "클릭하면 크게 볼 수 있습니다";
      img.onclick=()=>openStoryboardImageViewer(
        (b.title||"콘티")+" — "+label, key,
        canDrawHere ? startDraw : null
      );
      box.append(cap,img);
      return box;
    };
    /* 2026-10-05: 첨삭을 여러 번 해도 왼쪽은 항상 학생 원본(b.key), 오른쪽은 이 첨삭 버전의 피드백.
       예전에는 직전 첨삭본이 "이전"으로 올라와 학생 원본이 화면에서 사라졌다.
       첨삭 버전마다 afterKey가 따로 저장되므로 옛 버전은 [이전 버전]에서 그대로 볼 수 있다. */
    if(fb && fb.afterKey && fb.afterKey!==b.key){ imgsWrap.append(mk(b.key,opts.submittedLabel||"학생 원본",false), mk(fb.afterKey,fb.blank?"피드백(빈 캔버스)":"피드백",true)); }
    else{ imgsWrap.appendChild(mk(b.key,opts.submittedLabel||"학생 원본",true)); }
    /* 2026-09-14: 학생 콘티 화면과 같은 배치 — 지문·대사가 왼쪽, 그림이 오른쪽 */
    const bodyWrap=document.createElement("div"); bodyWrap.className="sb-fb-body";
    const mm = memos ? computePairMemoNumbering(memos, b.id) : null;
    const scriptEl=sbScriptBlock(b, counter, mm);
    if(scriptEl) bodyWrap.appendChild(scriptEl);
    bodyWrap.appendChild(imgsWrap);
    row.appendChild(bodyWrap);
    let memoBtn=null;
    if(memos && opts.memoEditable){
      const targetEl=scriptEl ? scriptEl.querySelector(".review-before-text") : null;
      let pendingRange=null;
      const addMemo=(range)=>{
        const text=prompt(range?"선택한 부분에 대한 메모를 입력하세요:":"이 칸에 대한 메모를 입력하세요:", "");
        if(text===null || !text.trim()) return;
        memos.push({id:uidMemo(), pairId:b.id, start:range?range.start:null, end:range?range.end:null, text:text.trim()});
        rerender();
      };
      memoBtn=document.createElement("button"); memoBtn.type="button"; memoBtn.className="btn ghost sm icon-btn";
      memoBtn.innerHTML=ICONS.chat+" 메모 추가";
      memoBtn.title="지문·대사를 드래그해 선택한 채 누르면 그 부분에 각주로 달립니다";
      /* 버튼을 누르는 순간 선택이 풀리지 않도록 mousedown에서 선택 범위를 먼저 잡아 둔다 */
      memoBtn.addEventListener("mousedown", e=>{ e.preventDefault(); pendingRange = targetEl ? captureMemoSelection(targetEl) : null; });
      memoBtn.onclick=()=>{ const rg=pendingRange; pendingRange=null; addMemo(rg); };
      row.addEventListener("contextmenu", e=>{
        if(e.target.closest("img")) return;
        e.preventDefault();
        const rg = targetEl ? captureMemoSelection(targetEl) : null;
        const m=document.getElementById("ctxMenu"); if(!m){ addMemo(rg); return; }
        m.innerHTML="";
        const bt=document.createElement("button");
        bt.innerHTML=ICONS.chat+" "+(rg?"메모":"메모 추가");
        bt.onclick=()=>{ hideCtxMenu(); addMemo(rg); };
        m.appendChild(bt);
        m.hidden=false;
        m.style.left=Math.min(e.clientX, window.innerWidth-190)+"px";
        m.style.top=Math.min(e.clientY, window.innerHeight-60)+"px";
      });
    }
    if(opts.editable || memoBtn){
      const btns=document.createElement("div"); btns.className="sb-fb-btns";
      if(opts.editable){
        const fbBtn=document.createElement("button"); fbBtn.type="button"; fbBtn.className="btn ghost sm icon-btn";
        fbBtn.innerHTML=ICONS.edit+" 피드백 그리기";
        fbBtn.onclick=startDraw;
        btns.appendChild(fbBtn);
      }
      if(memoBtn) btns.appendChild(memoBtn);
      row.appendChild(btns);
    }
    if(mm && mm.mine.length){
      const canEd=!!opts.memoEditable;
      renderMemoCardsInto(row, mm.mine, mm.numMap, {
        canDelete:canEd, canEdit:canEd,
        onDelete:(m)=>{ const i=memos.indexOf(m); if(i>-1) memos.splice(i,1); rerender(); },
      }, mm.colorMap);
    }
    container.appendChild(row);
  });
}
/* (2026-09-14) 콘티 칸에 딸린 글쓰기 지문·대사 — 제출 데이터의 items를 학생 글쓰기 화면과 같은
   모양(대사는 "이름: 대사" 한 줄, 지문은 한 칸)으로 그린다. items가 없는 예전 제출물은 null을
   돌려주어 그림만 보이게 한다. */
function sbScriptBlock(b, counter, mm){
  const items=(Array.isArray(b.items)?b.items:[]).filter(it=>(it.text||"").trim());
  if(!items.length) return null;
  const box=document.createElement("div"); box.className="sb-fb-script";
  const cap=document.createElement("span"); cap.className="sb-fb-imglabel"; cap.textContent="글쓰기 지문·대사";
  const body=document.createElement("div"); body.className="review-before-text";
  if(mm){
    /* 2026-09-17: 메모 표시용 — 글쓰기 첨삭과 같은 방식("이름: 대사" 줄을 개행으로 이은 원문 기준 글자 위치)으로
       그린 뒤, 대사 번호는 글자 수에 잡히지 않는 표시(data-memo-synthetic)로 앞에 끼워 넣는다. */
    const segItems=items.map(it=>it.type==="line"
      ? {type:"line", char:(it.char||"(미지정)"), text:(it.text||"").trim()}
      : {type:"text", char:"", text:(it.text||"").trim()});
    const rawText=segItems.map(it=>it.type==="line"?`${it.char}: ${it.text}`:it.text).join("\n");
    renderStyledBeforeText(body, "write", rawText, mm.mine, mm.numMap, mm.colorMap, segItems);
    const lineRows=body.querySelectorAll(":scope > .rv-line");
    let li=0;
    items.forEach(it=>{
      if(it.type!=="line") return;
      const n=it.no || (counter ? ++counter.dlg : 0);
      if(counter && it.no) counter.dlg=it.no;
      const rowEl=lineRows[li++]; if(!rowEl) return;
      const no=document.createElement("span"); no.className="dlg-no"; no.dataset.memoSynthetic="1"; no.textContent=n?(n+"."):"";
      rowEl.insertBefore(no, rowEl.firstChild);
    });
    box.append(cap, body);
    return box;
  }
  items.forEach(it=>{
    const line=document.createElement("div");
    if(it.type==="line"){
      line.className="rv-sub rv-line";
      /* 대사 번호 — 콘티 화면과 같은 전체 연속 번호(제출 데이터에 없으면 이어서 센다) */
      const n=it.no || (counter ? ++counter.dlg : 0);
      if(counter && it.no) counter.dlg=it.no;
      const no=document.createElement("span"); no.className="dlg-no"; no.textContent=n?(n+"."):"";
      const who=document.createElement("span"); who.className="dlg-who"; who.textContent=(it.char||"(미지정)")+":";
      const txt=document.createElement("span"); txt.className="dlg-text"; txt.textContent=(it.text||"").trim();
      line.append(no, who, txt);
    }else{
      line.className="rv-sub rv-text";
      line.textContent=(it.text||"").trim();
    }
    body.appendChild(line);
  });
  box.append(cap, body);
  return box;
}
/* 첨삭 버전 저장(=새 라운드) — 지금 손댄 블록(blockId)만 {beforeKey,afterKey}를 새로 채우고,
   나머지 블록은 지금까지의 상태를 그대로 이어붙여서(처음 손대는 블록이면 beforeKey=afterKey=원본 key)
   professor-submission에 새 버전으로 저장한다. */
async function submitStoryboardFeedback(id, dataBlocks, currentFeedback, blockId, baseKey, newKey, blank, memos){
  const fbMap={};
  ((currentFeedback && currentFeedback.blocks)||[]).forEach(b=>{ fbMap[b.id]={beforeKey:b.beforeKey, afterKey:b.afterKey, blank:!!b.blank}; });
  fbMap[blockId]={beforeKey:baseKey, afterKey:newKey, blank:!!blank};
  const blocks=dataBlocks.filter(b=>!b.clip).map(b=>{
    const e=fbMap[b.id];
    return e ? {id:b.id, beforeKey:e.beforeKey, afterKey:e.afterKey, ...(e.blank && e.beforeKey!==e.afterKey ? {blank:true} : {})} : {id:b.id, beforeKey:b.key, afterKey:b.key};
  });
  return apiFetch("professor-submission", {method:"POST", body:JSON.stringify({id, feedback:{blocks}, memos:Array.isArray(memos)?memos:[]})});
}

/* ===== 첨삭 화면 — 메모(첨삭과는 별도로 학생 원본 텍스트에 다는 메모) =====
   드래그로 범위를 선택하고 우클릭 "메모"를 누르면 그 범위가 노란 배경(<mark>)으로 남고 끝에 작은
   각주번호(윗첨자)가 붙는다. 선택 없이 블록을 그냥 우클릭해서 단 메모는 범위가 없는(start:null)
   "일반 메모"로, 블록 끝에 *(윗첨자)만 붙는다. 메모는 review-pair마다(p.id 기준) 독립적으로 번호를
   매긴다. 저장 형태: {id, pairId, start, end, text} (start/end는 원본(before) 문자열 기준 글자
   오프셋 — end==null이면 일반 메모). 항상 학생의 "원본" 텍스트에만 달리고(첨삭 입력란 자체에는 안 달림),
   피드백과 함께 버전별로 저장되어 학생도 그대로 볼 수 있다. */
function uidMemo(){ return "m"+Date.now()+Math.floor(Math.random()*1000); }
/* el(순수 텍스트만 담긴 요소) 안의 (targetNode,targetOffset) 위치가 rawText 기준 몇 번째 글자인지 계산.
   메모 표시용으로 심어둔 <sup data-memo-synthetic="1">(각주번호·별표)은 원본 글자수에 안 잡히도록 건너뛴다
   (그래야 이미 메모가 달린 블록에서 새로 드래그 선택해도 오프셋이 밀리지 않는다). */
function rawOffsetInMemoText(el, targetNode, targetOffset){
  let acc=0, done=false;
  function measure(node){
    if(done) return;
    if(node===targetNode){ acc += node.nodeType===3 ? Math.min(targetOffset, node.nodeValue.length) : 0; done=true; return; }
    if(node.nodeType===3){ acc+=node.nodeValue.length; return; }
    if(node.dataset && node.dataset.memoSynthetic==="1") return;
    for(let i=0;i<node.childNodes.length;i++){ measure(node.childNodes[i]); if(done) return; }
  }
  if(targetNode===el){
    for(let i=0;i<targetOffset && i<el.childNodes.length;i++) measure(el.childNodes[i]);
    return acc;
  }
  measure(el);
  return acc;
}
/* 우클릭 순간(메뉴가 뜨기 직전) el 안에 걸린 드래그 선택 범위를 원본 문자열 오프셋으로 캡처.
   선택이 없거나 el 밖이면 null(=이 우클릭은 "선택 없이 단 일반 메모"로 처리됨). */
function captureMemoSelection(el){
  const sel=window.getSelection();
  if(!sel || sel.isCollapsed || !sel.rangeCount) return null;
  const r=sel.getRangeAt(0);
  if(!el.contains(r.startContainer) || !el.contains(r.endContainer)) return null;
  const start=rawOffsetInMemoText(el, r.startContainer, r.startOffset);
  const end=rawOffsetInMemoText(el, r.endContainer, r.endOffset);
  if(end<=start) return null;
  return {start:Math.min(start,end), end:Math.max(start,end)};
}
/* memos 중 이 pair(pairId)에 속한 것만 골라, 드래그 선택(각주) 메모에 시작 위치 순서로 1,2,3...을 매긴다.
   (본문 옆 각주번호와 아래 메모 카드의 번호가 항상 같은 순서로 매겨지도록 이 번호표를 함께 씀) */
/* 2026-09-11: 메모마다 다른 색을 쓴다(7색 로테이션) — 선택 범위 하이라이트와 메모 카드가 같은 색이라
   메모가 여러 개 달린 블록에서도 "이 메모가 어느 부분에 대한 것인지" 색으로 바로 알 수 있다.
   색 순서는 각주 번호 순서(선택 범위가 있는 메모는 시작 위치 순, 범위 없는 메모는 그 뒤)와 같다. */
const MEMO_COLOR_COUNT=7;
function memoColorClass(i){ return "memo-c"+(((i%MEMO_COLOR_COUNT)+MEMO_COLOR_COUNT)%MEMO_COLOR_COUNT); }
function computePairMemoNumbering(memos, pairId){
  const mine=(memos||[]).filter(m=>m.pairId===pairId);
  const ranged=mine.filter(m=>m.start!=null).sort((a,b)=>a.start-b.start);
  const numMap=new Map(); ranged.forEach((m,i)=>numMap.set(m.id, i+1));
  /* 색 순서: 범위 메모(번호순) → 범위 없는 메모(등록순) */
  const colorMap=new Map();
  let ci=0;
  ranged.forEach(m=>colorMap.set(m.id, memoColorClass(ci++)));
  mine.filter(m=>m.start==null).forEach(m=>colorMap.set(m.id, memoColorClass(ci++)));
  return {mine, numMap, colorMap};
}
/* rawText를 mine(이 블록의 메모들)의 범위에 따라 일반 텍스트/<mark>(드래그 메모, 각주번호 포함)로
   다시 그리고, 끝에 "일반 메모"(범위 없음) 개수만큼 *를 붙인다. */
/* rawText의 [from,to) 구간을 el 안에 그린다 — 그 구간과 겹치는 메모는 <mark>로 강조하고,
   메모가 그 구간에서 끝나면 각주 번호(sup)를 붙인다. (줄 단위로 나눠 그려도 쓸 수 있도록 구간 방식) */
/* 2026-11-15: 메모 범위와 첨삭 비교 범위(diff:true — hunkRanges)가 겹쳐도 함께 그린다.
   구간을 경계마다 잘라 [메모 <mark>] 안에 [바뀐 곳 <span class="dh">]을 넣는다. 글자가 없는 비교 범위(start===end)는
   그 자리에 세로 표시(dh-mark, 글자 위치 계산에서 빠짐)를 남긴다. */
function appendMemoRange(el, rawText, from, to, ranged, numMap, colorMap, cls){
  const memos=[], diffs=[];
  ranged.forEach(m=>{ if(m.diff) diffs.push(m); else memos.push(m); });
  const cuts=new Set([from,to]);
  const add=v=>{ if(v>from && v<to) cuts.add(v); };
  memos.forEach(m=>{ add(m.start); add(m.end); });
  diffs.forEach(d=>{ add(d.start); add(d.end); });
  const pts=[...cuts].sort((a,b)=>a-b);
  const atEnd = to>=(rawText||"").length;
  const markersAt=x=>diffs.forEach(d=>{ if(d.start===x && d.end===x) el.appendChild(diffMarkEl(d)); });
  for(let i=0;i<pts.length-1;i++){
    const x=pts[i], y=pts[i+1];
    markersAt(x);
    const m=memos.find(mm=>mm.start<=x && mm.end>=y);
    const d=diffs.find(dd=>dd.end>dd.start && dd.start<=x && dd.end>=y);
    let node=document.createTextNode(rawText.slice(x,y));
    if(d){ const sp=diffSpanEl(d); sp.appendChild(node); node=sp; }
    if(m){ const mark=document.createElement("mark"); mark.className="memo-hl "+cls(m.id); mark.dataset.memoId=m.id; mark.appendChild(node); node=mark; }
    el.appendChild(node);
    memos.forEach(mm=>{
      if(mm.end!==y) return;
      const sup=document.createElement("sup"); sup.className="memo-fn-num "+cls(mm.id); sup.dataset.memoSynthetic="1";
      sup.textContent=String(numMap.get(mm.id)||"");
      el.appendChild(sup);
    });
  }
  if(atEnd || rawText[to]==="\n") markersAt(to);   /* 줄바꿈 자리는 앞 줄 끝에 */
}
function renderMemoTargetText(el, rawText, mine, numMap, colorMap){
  const cls=(id)=>(colorMap&&colorMap.get(id))||"memo-c0";
  el.textContent="";
  const ranged=mine.filter(m=>m.start!=null && m.end!=null && (m.diff ? m.end>=m.start : m.end>m.start)).sort((a,b)=>a.start-b.start);
  const general=mine.filter(m=>m.start==null);
  if(rawText && rawText.trim()){
    appendMemoRange(el, rawText, 0, rawText.length, ranged, numMap, colorMap, cls);
  }else if(!general.length){
    el.innerHTML='<span class="muted">(내용 없음)</span>';
  }
  general.forEach(m=>{
    const sup=document.createElement("sup"); sup.className="memo-star "+cls(m.id); sup.dataset.memoSynthetic="1"; sup.textContent="*";
    el.appendChild(sup);
  });
}

/* ===== 2026-09-12: 첨삭 화면의 "원본"을 학생 편집 화면과 같은 블럭 모양으로 =====
   제출 데이터는 글쓰기="캐릭터: 대사" 줄, 캐릭터="항목: 값" 줄로 합쳐진 한 덩어리 텍스트다(첨삭 저장·
   [내 작업물에 반영]의 역변환이 이 형식에 의존하므로 데이터 구조는 그대로 둔다). 그래서 텍스트는
   건드리지 않고 "그리는 방식"만 줄 단위로 나눠 학생 화면과 같은 칸/항목 모양으로 보여준다.
   ★ 메모(하이라이트·각주)는 rawText 안의 글자 위치(offset)로 저장되므로, 나눠 그려도 DOM 안 텍스트의
     합이 rawText와 글자 하나까지 같아야 한다 — 줄 끝 개행문자는 안 보이는 <span class="nl-keep">로 넣는다. */
function memoTextLines(rawText){
  const out=[]; let pos=0; const arr=(rawText||"").split("\n");
  arr.forEach((t,i)=>{ out.push({text:t, start:pos, end:pos+t.length, nl:i<arr.length-1}); pos+=t.length+1; });
  return out;
}
/* 2026-09-15: 제출 데이터의 items(지문/대사 칸)를 rawText 안의 글자 구간으로 되돌린다.
   rawText는 각 칸을 "\n"으로 이어붙인 것이므로 순서대로 길이를 더해가며 구간을 잡는다.
   되돌린 전체 길이가 rawText와 한 글자라도 다르면(형식이 다른 옛 제출물 등) null을 돌려주고,
   부르는 쪽은 예전처럼 줄 단위로 나눠 그린다. */
function writeItemSegments(items, rawText){
  if(!Array.isArray(items) || !items.length) return null;
  const segs=[]; let pos=0;
  for(const it of items){
    const isLine = it && it.type==="line";
    const head = isLine ? `${(it&&it.char)||"(미지정)"}: ` : "";
    const seg = head + (((it&&it.text)||""));
    segs.push({isLine, headEnd:pos+head.length, start:pos, end:pos+seg.length});
    pos += seg.length + 1; // 칸 사이의 개행
  }
  if(pos-1 !== (rawText||"").length) return null;
  return segs;
}
function renderStyledBeforeText(el, kind, rawText, mine, numMap, colorMap, items){
  const cls=(id)=>(colorMap&&colorMap.get(id))||"memo-c0";
  el.textContent="";
  const ranged=mine.filter(m=>m.start!=null && m.end!=null && (m.diff ? m.end>=m.start : m.end>m.start)).sort((a,b)=>a.start-b.start);
  const general=mine.filter(m=>m.start==null);
  const addGeneral=()=>general.forEach(m=>{
    const sup=document.createElement("sup"); sup.className="memo-star "+cls(m.id); sup.dataset.memoSynthetic="1"; sup.textContent="*";
    el.appendChild(sup);
  });
  if(!(rawText && rawText.trim())){
    if(!general.length) el.innerHTML='<span class="muted">(내용 없음)</span>';
    addGeneral(); return;
  }
  const nlSpan=()=>{ const sp=document.createElement("span"); sp.className="nl-keep"; sp.textContent="\n"; return sp; };
  const lines=memoTextLines(rawText);
  const segs = kind==="write" ? writeItemSegments(items, rawText) : null;
  if(segs){
    /* 학생이 만든 칸 그대로 — 대사 칸 안에 줄바꿈이 있어도 한 칸으로 유지된다 */
    segs.forEach((sg,i)=>{
      const row=document.createElement("div");
      const last=i===segs.length-1;
      if(sg.isLine){
        row.className="rv-sub rv-line";
        const who=document.createElement("span"); who.className="dlg-who";
        appendMemoRange(who, rawText, sg.start, sg.headEnd, ranged, numMap, colorMap, cls);
        const txt=document.createElement("span"); txt.className="dlg-text";
        appendMemoRange(txt, rawText, sg.headEnd, sg.end, ranged, numMap, colorMap, cls);
        if(!last) txt.appendChild(nlSpan());
        row.append(who, txt);
      }else{
        row.className="rv-sub rv-text";
        appendMemoRange(row, rawText, sg.start, sg.end, ranged, numMap, colorMap, cls);
        if(!last) row.appendChild(nlSpan());
      }
      el.appendChild(row);
    });
    addGeneral(); return;
  }
  if(kind==="write"){
    lines.forEach(ln=>{
      if(!ln.text.trim()){ const g=document.createElement("span"); g.className="nl-keep"; g.textContent=ln.text+(ln.nl?"\n":""); el.appendChild(g); return; }
      const m=ln.text.match(/^([^:\n]{1,30}):\s/);
      const row=document.createElement("div");
      if(m){
        row.className="rv-sub rv-line";
        const who=document.createElement("span"); who.className="dlg-who";
        appendMemoRange(who, rawText, ln.start, ln.start+m[0].length, ranged, numMap, colorMap, cls);
        const txt=document.createElement("span"); txt.className="dlg-text";
        appendMemoRange(txt, rawText, ln.start+m[0].length, ln.end, ranged, numMap, colorMap, cls);
        if(ln.nl) txt.appendChild(nlSpan());
        row.append(who, txt);
      }else{
        row.className="rv-sub rv-text";
        appendMemoRange(row, rawText, ln.start, ln.end, ranged, numMap, colorMap, cls);
        if(ln.nl) row.appendChild(nlSpan());
      }
      el.appendChild(row);
    });
  }else{ /* character — "항목: 값" 줄마다 한 행, 다음 라벨이 나올 때까지는 같은 행에 이어 붙인다 */
    const labelSet={};
    (typeof CHAR_FIELDS!=="undefined"?CHAR_FIELDS:[]).forEach(f=>{ labelSet[f.label]=1; });
    let curVal=null;
    lines.forEach(ln=>{
      const m=ln.text.match(/^([^:：\n]+):\s/);
      if(m && labelSet[m[1].trim()]){
        const row=document.createElement("div"); row.className="rv-field";
        const lb=document.createElement("span"); lb.className="rv-field-label";
        appendMemoRange(lb, rawText, ln.start, ln.start+m[0].length, ranged, numMap, colorMap, cls);
        const vv=document.createElement("span"); vv.className="rv-field-val";
        appendMemoRange(vv, rawText, ln.start+m[0].length, ln.end, ranged, numMap, colorMap, cls);
        if(ln.nl) vv.appendChild(nlSpan());
        row.append(lb, vv); el.appendChild(row); curVal=vv;
      }else{
        const tgt=curVal||el;
        appendMemoRange(tgt, rawText, ln.start, ln.end, ranged, numMap, colorMap, cls);
        if(ln.nl) tgt.appendChild(nlSpan());
      }
    });
  }
  addGeneral();
}
/* 원본 블록 본문 그리기 — 글쓰기/캐릭터만 학생 화면 모양으로, 나머지는 지금까지와 같다 */
/* ===== 글쓰기 첨삭을 칸(지문/대사)별로 고치기 (2026-09-15) =====
   예전에는 블록 하나의 지문·대사를 "\n"으로 이어붙인 한 덩어리를 textarea 하나에 넣고 고치게 했다.
   저장 형식(한 덩어리 텍스트)은 그대로 두고 **입력 화면만** 칸별로 나눈다 —
   형식을 바꾸면 학생의 [내 작업물에 반영] 역변환(parseFeedbackTextToItems)과 옛 제출물 호환이 깨진다.
   - 아직 손대지 않은 첨삭(after===before)이고 제출물에 칸 구조(items)가 있으면 그 경계대로 나눈다.
   - 이미 고쳐진 첨삭(옛 제출물 포함)은 줄 단위로 나누고 "이름: 대사" 꼴이면 대사 칸으로 본다. */
function writeAfterRows(p){
  const text=p.after||"";
  if(Array.isArray(p.items) && p.items.length && text===(p.before||"")){
    return p.items.map(it=> (it&&it.type==="line")
      ? {type:"line", char:(it.char||"(미지정)"), text:(it.text||"")}
      : {type:"text", char:"", text:((it&&it.text)||"")});
  }
  return text.split("\n").map(line=>{
    const m=line.match(/^([^:：\n]{1,20}):\s(.*)$/);
    return m ? {type:"line", char:m[1].trim(), text:m[2]} : {type:"text", char:"", text:line};
  });
}
function writeRowsToText(rows){
  return rows.map(r=> r.type==="line" ? `${(r.char||"(미지정)")}: ${r.text}` : r.text).join("\n");
}
function renderBeforeBody(el, p, mine, numMap, colorMap){
  if(p.kind==="write" || p.kind==="character") renderStyledBeforeText(el, p.kind, p.before, mine, numMap, colorMap, p.items);
  else renderMemoTargetText(el, p.before, mine, numMap, colorMap);
}
/* container(블록 el의 부모, 예: box/prev) 맨 아래에 이 블록(mine)에 달린 메모들을 카드로 나열한다.
   본문 텍스트 바로 아래 여백 없이 붙고(margin-top:0), 옅은 노란색 배경/돋움체는 style.css의 .memo-block에서.
   opts.canDelete=true면 각 카드에 삭제(✕) 버튼을 붙이고 opts.onDelete(memo)를 호출한다. */
function renderMemoCardsInto(container, mine, numMap, opts, colorMap){
  const old=container.querySelector(":scope > .memo-block-list"); if(old) old.remove();
  if(!mine.length) return;
  const list=document.createElement("div"); list.className="memo-block-list";
  mine.forEach(m=>{
    const box=document.createElement("div");
    box.className="memo-block "+((colorMap&&colorMap.get(m.id))||"memo-c0");
    const marker=document.createElement("span"); marker.className="memo-block-marker";
    marker.textContent = m.start!=null ? String(numMap.get(m.id)||"") : "*";
    box.appendChild(marker);
    const txt=document.createElement("div"); txt.className="memo-block-text"; txt.textContent=m.text||"";
    if(opts && opts.canEdit){
      txt.classList.add("memo-block-editable");
      txt.title="클릭해서 메모 수정";
      txt.onclick=()=>{
        const ta=document.createElement("textarea"); ta.className="memo-block-edit-ta"; ta.value=m.text||"";
        txt.replaceWith(ta);
        ta.focus();
        ta.setSelectionRange(ta.value.length, ta.value.length);
        let done=false;
        const commit=(save)=>{
          if(done) return; done=true;
          if(save){
            const v=ta.value.trim();
            if(v){ m.text=v; if(opts.onEdit) opts.onEdit(m); }
          }
          txt.textContent=m.text||"";
          ta.replaceWith(txt);
        };
        ta.onblur=()=>commit(true);
        ta.onkeydown=e=>{
          if(e.key==="Enter" && !e.shiftKey){ e.preventDefault(); commit(true); }
          else if(e.key==="Escape"){ e.preventDefault(); commit(false); }
        };
      };
    }
    box.appendChild(txt);
    if(opts && opts.canDelete){
      const del=document.createElement("button"); del.type="button"; del.className="memo-block-del"; del.textContent="✕"; del.title="메모 삭제";
      del.onclick=()=>opts.onDelete(m);
      box.appendChild(del);
    }
    list.appendChild(box);
  });
  container.appendChild(list);
}

/* ===== 2026-11-12: 교수 첨삭 화면 — 글쓰기 칸 끌어 옮기기 =====
   옮긴 칸은 moved=true가 되고 놓인 자리의 단계/섹션 블럭(group/subgroup)을 따라간다.
   target이 없으면(섹션 블럭 빈 자리에 놓음) 그 묶음의 마지막 칸 뒤로 간다. */
let rvDragPid=null;
let rvRowDrag=null;   /* 끄는 중인 지문/대사 줄 {p, rows, idx, sync, draw} — renderWriteAfterItems가 채운다 */
let rvCutMode=false;  /* [칸 자르기] 켜짐 — 줄 사이를 누르면 칸이 둘로 나뉜다 (첨삭 화면을 새로 열면 꺼짐) */
function rvClearDropMarks(){
  document.querySelectorAll(".rv-drop-before,.rv-drop-after,.rv-row-target").forEach(el=>el.classList.remove("rv-drop-before","rv-drop-after","rv-row-target"));
}
function moveReviewPair(pairs, dragId, target, after, group, subgroup){
  const from=pairs.findIndex(x=>x.id===dragId); if(from<0) return;
  const [d]=pairs.splice(from,1);
  let at;
  if(target){ at=pairs.indexOf(target)+(after?1:0); }
  else{
    const gid=group?group.id:null, sid=subgroup?subgroup.id:null;
    at=-1; pairs.forEach((x,k)=>{ if((x.group?x.group.id:null)===gid && (x.subgroup?x.subgroup.id:null)===sid) at=k+1; });
    if(at<0) at=pairs.length;
  }
  pairs.splice(at,0,d);
  d.group=group||null; d.subgroup=subgroup||null; d.moved=true;
}
/* ===== 2026-11-15: 첨삭 화면 좌(학생 원본) / 우(피드백) 비교 — 교수·학생 공통 =====
   예전에는 첨삭한 블록만 "이전 버전(위) / 첨삭(아래)"으로 나눠 보여줬다. 이제는 두 화면 모두
   왼쪽 열에 학생 원본, 오른쪽 열에 피드백(교수 화면에서는 입력칸)을 학생 입력 화면과 같은 모양으로 나란히 둔다.
   - 바뀐 곳은 양쪽에 같은 색(dc0~dc5)으로 칠한다: 왼쪽은 빠지거나 바뀐 글자(취소선), 오른쪽은 새로 쓴 글자.
     한쪽에만 글자가 있는 변경(순수 추가·삭제)은 반대쪽 그 자리에 같은 색의 세로 표시(dh-mark)를 남긴다.
   - 색칠한 곳에 마우스를 올리면 반대쪽 짝도 진하게 보인다(rvHoverSet).
   - 교수 입력칸은 textarea 뒤에 같은 글자를 투명하게 깐 배경층(hlTextarea)으로 색을 보여준다 — 입력하면서도 색이 바로 바뀐다.
   - 두 열의 블록 높이는 rvAlign이 맞춘다(data-align 키가 같은 요소끼리). 맨 위 머리(head)는 아래 끝을 맞춘다.
   ctx = makeReviewCtx(...) 하나를 왼쪽·오른쪽 열이 함께 쓴다(pairs 배열을 공유). */
const DIFF_COLOR_COUNT=6;
const RV_HUNK_CACHE=new WeakMap();
/* 단어 단위 비교 → 바뀐 덩어리 [{bs,be,as,ae,c}] (b=원본 글자 위치, a=피드백 글자 위치, c=색 번호) */
function diffHunks(before, after){
  before=before||""; after=after||"";
  if(before===after) return [];
  const a=before.split(/(\s+)/).filter(t=>t!==""), b=after.split(/(\s+)/).filter(t=>t!=="");
  const n=a.length, m=b.length;
  const raw=[];
  if(n*m>3000000){ raw.push({bs:0,be:before.length,as:0,ae:after.length}); }
  else{
    const W=m+1, dp=new Uint32Array((n+1)*W);
    for(let i=n-1;i>=0;i--) for(let j=m-1;j>=0;j--) dp[i*W+j]= a[i]===b[j] ? dp[(i+1)*W+j+1]+1 : Math.max(dp[(i+1)*W+j], dp[i*W+j+1]);
    let i=0, j=0, pa=0, pb=0, cur=null;
    const open=()=>{ if(!cur) cur={bs:pa,be:pa,as:pb,ae:pb}; };
    const close=()=>{ if(cur){ raw.push(cur); cur=null; } };
    while(i<n || j<m){
      if(i<n && j<m && a[i]===b[j]){ close(); pa+=a[i].length; pb+=b[j].length; i++; j++; }
      else if(j>=m || (i<n && dp[(i+1)*W+j]>=dp[i*W+j+1])){ open(); pa+=a[i].length; cur.be=pa; i++; }
      else{ open(); pb+=b[j].length; cur.ae=pb; j++; }
    }
    close();
  }
  /* 앞뒤 공백은 칠하지 않고, 공백만 바뀐 덩어리는 버린다 */
  const trim=(s,st,en)=>{ while(st<en && /\s/.test(s[st])) st++; while(en>st && /\s/.test(s[en-1])) en--; return [st,en]; };
  const out=[];
  raw.forEach(h=>{
    let [bs,be]=trim(before,h.bs,h.be), [as,ae]=trim(after,h.as,h.ae);
    if(be<=bs && ae<=as) return;
    if(be<bs) be=bs; if(ae<as) ae=as;
    out.push({bs,be,as,ae,c:out.length%DIFF_COLOR_COUNT});
  });
  return out;
}
function pairHunks(p){
  if(!p || p.placeholder || p.added || p.deleted) return [];
  const c=RV_HUNK_CACHE.get(p);
  if(c && c.b===p.before && c.a===p.after) return c.h;
  const h=diffHunks(p.before, p.after);
  RV_HUNK_CACHE.set(p, {b:p.before, a:p.after, h});
  return h;
}
/* side "b" = 원본 쪽 범위(취소선), "a" = 피드백 쪽 범위 — appendMemoRange가 diff:true 범위로 받아 칠한다 */
function hunkRanges(hunks, side){
  return hunks.map((h,k)=> side==="b"
    ? {start:h.bs, end:h.be, diff:true, c:h.c, hk:k, del:true}
    : {start:h.as, end:h.ae, diff:true, c:h.c, hk:k});
}
function diffSpanEl(r){
  const sp=document.createElement("span");
  sp.className="dh dc"+((r.c||0)%DIFF_COLOR_COUNT)+(r.del?" dh-del":"");
  if(r.hk!=null) sp.dataset.hk=r.hk;
  return sp;
}
/* 글자가 없는 쪽에 남기는 세로 표시 — 메모 글자 위치 계산에서 빠지도록 data-memo-synthetic */
function diffMarkEl(r){
  const sp=document.createElement("span");
  sp.className="dh-mark dc"+((r.c||0)%DIFF_COLOR_COUNT);
  sp.dataset.memoSynthetic="1";
  if(r.hk!=null) sp.dataset.hk=r.hk;
  sp.title=r.del?"이 자리에 글이 새로 들어갔습니다":"이 자리의 글이 지워졌습니다";
  return sp;
}
/* textarea 뒤에 같은 글자를 투명하게 깐 배경층을 두어 바뀐 곳을 색으로 보여준다(입력 중에도 유지).
   getRanges()는 textarea 값 기준 [{start,end,c,hk}]. 돌려준 paint()를 값이 바뀔 때마다 부른다. */
function hlTextarea(ta, getRanges){
  const wrap=document.createElement("div"); wrap.className="hl-wrap";
  const bd=document.createElement("div"); bd.className="hl-backdrop"; bd.setAttribute("aria-hidden","true");
  wrap.append(bd, ta);
  let styled=false;
  const copy=()=>{
    if(styled || !ta.isConnected) return;
    const cs=getComputedStyle(ta);
    ["fontFamily","fontSize","fontWeight","fontStyle","lineHeight","letterSpacing","wordSpacing","textIndent","textTransform",
     "textAlign","tabSize","wordBreak","overflowWrap","paddingTop","paddingRight","paddingBottom","paddingLeft",
     "borderTopWidth","borderRightWidth","borderBottomWidth","borderLeftWidth","borderTopLeftRadius","borderTopRightRadius",
     "borderBottomLeftRadius","borderBottomRightRadius","boxSizing","backgroundColor"].forEach(k=>{ bd.style[k]=cs[k]; });
    ["marginTop","marginRight","marginBottom","marginLeft"].forEach(k=>{ wrap.style[k]=cs[k]; });
    ta.style.margin="0"; ta.style.background="transparent";
    styled=true;
  };
  const paint=()=>{
    copy();
    const v=ta.value;
    bd.textContent="";
    const rs=(getRanges()||[]).slice().sort((x,y)=>x.start-y.start);
    let cur=0;
    rs.forEach(r=>{
      const s=Math.max(cur, Math.min(r.start, v.length)), e=Math.min(r.end, v.length);
      if(s>cur) bd.appendChild(document.createTextNode(v.slice(cur,s)));
      if(e>s){ const sp=diffSpanEl(r); sp.textContent=v.slice(s,e); bd.appendChild(sp); cur=e; }
      else{ if(r.end===r.start) bd.appendChild(diffMarkEl(r)); cur=Math.max(cur,s); }
    });
    if(cur<v.length) bd.appendChild(document.createTextNode(v.slice(cur)));
    bd.appendChild(document.createTextNode("​"));   /* 끝 줄바꿈도 높이를 갖도록 */
    if(ta.isConnected) autoGrowTextarea(ta);
    bd.scrollTop=ta.scrollTop;
  };
  ta.addEventListener("scroll", ()=>{ bd.scrollTop=ta.scrollTop; });
  requestAnimationFrame(paint);
  return {wrap, paint};
}
/* 여러 줄(지문/대사, 캐릭터 항목)을 "머리말+내용"을 \n으로 이어붙인 텍스트의 바뀐 범위를 줄별 내용 기준으로 나눠준다.
   headHit: 머리말(캐릭터 이름 등)이 바뀐 덩어리 — 그 입력칸에 색을 입힌다 */
function rowLocalRanges(rows, headOf, hunks){
  let pos=0; const out=[];
  rows.forEach(r=>{
    const head=headOf(r), ts=pos+head.length, te=ts+(r.text||"").length;
    const rr=[]; let headHit=null;
    hunks.forEach((h,k)=>{
      const R={diff:true, c:h.c, hk:k};
      if(h.ae>h.as){
        const s=Math.max(h.as,ts), e=Math.min(h.ae,te);
        if(e>s) rr.push(Object.assign({start:s-ts, end:e-ts}, R));
        if(h.as<ts && h.ae>pos) headHit=headHit||R;
      }else if(h.as>=pos && h.as<=te){
        const at=Math.max(0, h.as-ts); rr.push(Object.assign({start:at, end:at}, R));
      }
    });
    out.push({ranges:rr, headHit});
    pos=te+1;
  });
  return out;
}
function writeRowHead(r){ return r.type==="line" ? `${(r.char||"(미지정)")}: ` : ""; }
function setDiffInputTint(el, hit){
  for(let i=0;i<DIFF_COLOR_COUNT;i++) el.classList.remove("dc"+i);
  el.classList.toggle("dh-input", !!hit);
  if(hit){ el.classList.add("dc"+hit.c); el.dataset.hk=hit.hk; } else delete el.dataset.hk;
}

/* 글쓰기 첨삭 입력 — 칸 안의 지문/대사를 줄마다 고친다(저장 형식은 "이름: 대사" 줄을 이어붙인 한 덩어리 그대로).
   고칠 때마다 p.after를 바로 맞추고 onChange()로 알린다(왼쪽 원본의 색 표시를 다시 그림).
   줄 손잡이로 같은 칸 안은 물론 다른 칸으로도 끌어 옮길 수 있다(rvRowDrag가 출발 칸을 기억). */
function renderWriteAfterItems(cur, p, onChange){
  const rows=writeAfterRows(p);
  const box=document.createElement("div"); box.className="rv-after-items";
  let painters=[], charEls=[], local=[];
  const repaint=()=>{
    local=rowLocalRanges(rows, writeRowHead, pairHunks(p));
    painters.forEach(f=>f());
    charEls.forEach((ci,i)=>{ if(ci) setDiffInputTint(ci, local[i] && local[i].headHit); });
  };
  const sync=()=>{ p.after=writeRowsToText(rows); repaint(); if(onChange) onChange(); };
  const draw=(focusIdx)=>{
    box.innerHTML=""; painters=[]; charEls=[];
    local=rowLocalRanges(rows, writeRowHead, pairHunks(p));
    rows.forEach((r,idx)=>{
      const row=document.createElement("div"); row.className="rv-after-item"+(r.type==="line"?" is-line":" is-text");
      const hd=document.createElement("span"); hd.className="sub-handle"; hd.innerHTML=ICONS.grip; hd.title="끌어서 줄 이동 (다른 칸으로도)";
      hd.addEventListener("mousedown", ()=>{ row.draggable=true; });
      hd.addEventListener("mouseup", ()=>{ row.draggable=false; });
      row.appendChild(hd);
      row.addEventListener("dragstart", e=>{
        e.stopPropagation(); rvRowDrag={p, rows, idx, sync, draw}; e.dataTransfer.effectAllowed="move";
        try{ e.dataTransfer.setData("text/plain", "rv-row"); }catch(_){}
        setTimeout(()=>row.classList.add("dragging"),0);
      });
      row.addEventListener("dragend", e=>{ e.stopPropagation(); row.draggable=false; row.classList.remove("dragging"); rvRowDrag=null; rvClearDropMarks(); });
      const isSelf=()=>rvRowDrag && rvRowDrag.p===p && rvRowDrag.idx===idx;
      row.addEventListener("dragover", e=>{
        if(!rvRowDrag || isSelf()) return;
        e.preventDefault(); e.stopPropagation();
        const rc=row.getBoundingClientRect(), after=e.clientY>rc.top+rc.height/2;
        row.classList.toggle("rv-drop-after", after); row.classList.toggle("rv-drop-before", !after);
      });
      row.addEventListener("dragleave", e=>{ if(!row.contains(e.relatedTarget)) row.classList.remove("rv-drop-before","rv-drop-after"); });
      row.addEventListener("drop", e=>{
        if(!rvRowDrag || isSelf()) return;
        e.preventDefault(); e.stopPropagation();
        const rc=row.getBoundingClientRect(), after=e.clientY>rc.top+rc.height/2;
        const src=rvRowDrag; rvRowDrag=null; rvClearDropMarks();
        const [m]=src.rows.splice(src.idx,1);
        let at=idx+(after?1:0);
        if(src.p===p && src.idx<idx) at--;     /* 같은 칸 안에서 아래로 옮길 때 */
        rows.splice(at,0,m);
        if(src.p!==p){ src.sync(); src.draw(); }
        sync(); draw();
      });
      let first=null, ci=null;
      if(r.type==="line"){
        ci=document.createElement("input"); ci.type="text"; ci.className="rv-after-char"; ci.value=r.char==="(미지정)"?"":r.char; ci.placeholder="캐릭터";
        ci.setAttribute("list","rvCharList");
        ci.oninput=()=>{ r.char=ci.value.trim()||"(미지정)"; sync(); };
        row.appendChild(ci); first=ci;
        setDiffInputTint(ci, local[idx] && local[idx].headHit);
      }
      charEls.push(ci);
      const ta=document.createElement("textarea"); ta.className="rv-after-text"; ta.value=r.text; ta.rows=1;
      ta.placeholder = r.type==="line" ? "대사" : "지문";
      const hl=hlTextarea(ta, ()=>(local[idx]&&local[idx].ranges)||[]);
      painters.push(hl.paint);
      ta.oninput=()=>{ r.text=ta.value; sync(); };
      row.appendChild(hl.wrap);
      const del=document.createElement("button"); del.type="button"; del.className="sub-del rv-after-del"; del.title=(r.type==="line"?"대사":"지문")+" 줄 삭제";
      del.innerHTML=ICONS.close;
      del.onclick=()=>{ rows.splice(idx,1); sync(); draw(); };
      row.appendChild(del);
      box.appendChild(row);
      if(focusIdx===idx) requestAnimationFrame(()=>(first||ta).focus());
    });
    if(!rows.length){ const em=document.createElement("p"); em.className="sub-empty"; em.textContent="지문/대사가 없습니다. 아래 버튼으로 추가하세요."; box.appendChild(em); }
  };
  draw();
  const addRow=document.createElement("div"); addRow.className="scene-dashed-row rv-after-add";
  const mkAdd=(label,type)=>{ const b=document.createElement("button"); b.type="button"; b.className="scene-dashed-add"; b.innerHTML=ICONS.plus+" "+label;
    b.onclick=()=>{ rows.push({type, char:type==="line"?"(미지정)":"", text:""}); sync(); draw(rows.length-1); }; addRow.appendChild(b); };
  mkAdd("지문추가","text"); mkAdd("대사추가","line");
  cur.append(box, addRow);
}
/* 캐릭터 첨삭 입력 — 학생 캐릭터 화면처럼 항목(라벨)마다 입력칸. 저장은 예전과 같은 "항목: 값" 줄 텍스트 */
function renderCharAfterFields(box, p, onChange){
  const labelOf={}; CHAR_FIELDS.forEach(f=>{ labelOf[f.k]=f.label; });
  const pa=parseCharFeedbackText(p.after), pb=parseCharFeedbackText(p.before);
  const keys=CHAR_FIELDS.map(f=>f.k).filter(k=>pa[k]!=null || pb[k]!=null);
  if(!keys.length) keys.push("name");
  const vals={}; keys.forEach(k=>{ vals[k]=pa[k]!=null?pa[k]:""; });
  const present=()=>CHAR_FIELDS.filter(f=>keys.includes(f.k) && (vals[f.k]||"").trim()).map(f=>f.k);
  let byKey={}, tints={};
  const recompute=()=>{
    byKey={}; tints={};
    if(p.after===p.before && !p.added) return;
    const pk=present();
    const lr=rowLocalRanges(pk.map(k=>({k, text:vals[k]})), r=>labelOf[r.k]+": ", pairHunks(p));
    pk.forEach((k,i)=>{ byKey[k]=lr[i].ranges; tints[k]=lr[i].headHit; });
  };
  const painters={};
  const draw=(focusKey)=>{
    box.innerHTML="";
    recompute();
    CHAR_FIELDS.filter(f=>keys.includes(f.k)).forEach(f=>{
      const row=document.createElement("div"); row.className="rv-field-edit";
      const lb=document.createElement("span"); lb.className="rv-field-label"; lb.textContent=f.label;
      setDiffInputTint(lb, tints[f.k]);
      const ta=document.createElement("textarea"); ta.className="rv-char-ta"; ta.rows=1; ta.value=vals[f.k]||""; ta.placeholder="(비어 있음)";
      const hl=hlTextarea(ta, ()=>byKey[f.k]||[]);
      painters[f.k]=hl.paint;
      ta.oninput=()=>{
        vals[f.k]=ta.value;
        p.after=present().map(k=>`${labelOf[k]}: ${vals[k]}`).join("\n");
        recompute();
        Object.values(painters).forEach(fn=>fn());
        if(onChange) onChange(vals);
      };
      row.append(lb, hl.wrap);
      box.appendChild(row);
      if(focusKey===f.k) requestAnimationFrame(()=>ta.focus());
    });
    const rest=CHAR_FIELDS.filter(f=>!keys.includes(f.k));
    if(rest.length){
      const sel=document.createElement("select"); sel.className="rv-char-add";
      sel.innerHTML=`<option value="">＋ 항목 추가…</option>`+rest.map(f=>`<option value="${esc(f.k)}">${esc(f.label)}</option>`).join("");
      sel.onchange=()=>{ if(!sel.value) return; keys.push(sel.value); draw(sel.value); };
      box.appendChild(sel);
    }
  };
  draw();
}

/* ---- 두 열 높이 맞추기 ---- */
function rvAlign(ctx){
  const L=ctx.left, R=ctx.right;
  const lAll=L&&L.isConnected ? [...L.querySelectorAll("[data-align]")] : [];
  const rAll=R&&R.isConnected ? [...R.querySelectorAll("[data-align]")] : [];
  lAll.concat(rAll).forEach(e=>{ e.style.minHeight=""; });
  if(!lAll.length || !rAll.length) return;
  const lr=L.getBoundingClientRect(), rr=R.getBoundingClientRect();
  if(rr.left < lr.right-4) return;            /* 좁은 화면에서 위아래로 쌓였을 때는 맞추지 않는다 */
  const rmap=new Map(); rAll.forEach(e=>rmap.set(e.dataset.align, e));
  const lh=L.querySelector('[data-align="head"]'), rh=rmap.get("head");
  if(lh && rh){
    const a=lh.getBoundingClientRect().bottom, b=rh.getBoundingClientRect().bottom;
    if(a<b-0.5) lh.style.minHeight=(lh.getBoundingClientRect().height+(b-a))+"px";
    else if(b<a-0.5) rh.style.minHeight=(rh.getBoundingClientRect().height+(a-b))+"px";
  }
  const jobs=[];
  lAll.forEach(e=>{
    const k=e.dataset.align; if(k==="head") return;
    const o=rmap.get(k); if(!o) return;
    jobs.push([e, o, e.getBoundingClientRect().height, o.getBoundingClientRect().height]);
  });
  jobs.forEach(([e,o,h1,h2])=>{ if(h1<h2-0.5) e.style.minHeight=h2+"px"; else if(h2<h1-0.5) o.style.minHeight=h1+"px"; });
}
function rvAlignSoon(ctx){
  if(ctx._raf) return;
  ctx._raf=requestAnimationFrame(()=>{ ctx._raf=0; rvAlign(ctx); });
}
function rvObserve(ctx){
  if(typeof ResizeObserver==="undefined") return;
  if(!ctx._ro) ctx._ro=new ResizeObserver(()=>rvAlignSoon(ctx));
  ctx._ro.disconnect();
  [ctx.left, ctx.right].forEach(el=>{ if(el && el.isConnected) ctx._ro.observe(el); });
}
function rvHoverSet(root, t){
  root.querySelectorAll(".hk-on").forEach(x=>x.classList.remove("hk-on"));
  if(!t) return;
  const cell=t.closest("[data-pid]"); if(!cell || t.dataset.hk==null) return;
  const sel=`[data-pid="${CSS.escape(cell.dataset.pid)}"] [data-hk="${t.dataset.hk}"]`;
  root.querySelectorAll(sel).forEach(x=>x.classList.add("hk-on"));
}
function rvWatch(ctx, root){
  rvObserve(ctx);
  root.addEventListener("input", ()=>rvAlignSoon(ctx));
  root.addEventListener("mouseover", e=>{ rvHoverSet(root, e.target.closest ? e.target.closest("[data-hk]") : null); });
  root.addEventListener("mouseleave", ()=>rvHoverSet(root, null));
  rvAlignSoon(ctx);
  setTimeout(()=>rvAlignSoon(ctx), 300);   /* 글꼴·그림이 늦게 잡히는 경우 */
}

/* o: {type, pairs, editable, memos, memoOpts} */
function makeReviewCtx(o){
  const ctx={type:o.type, pairs:o.pairs, editable:!!o.editable, memos:o.memos||[], memoOpts:o.memoOpts||{},
             left:null, right:null, headRender:null, nums:new Map()};
  ctx.rerender=()=>{
    if(ctx.left && ctx.left.isConnected) renderReviewSide(ctx.left, "orig", ctx);
    if(ctx.right && ctx.right.isConnected) renderReviewSide(ctx.right, "fb", ctx);
    rvObserve(ctx); rvAlignSoon(ctx);
    setTimeout(()=>rvAlignSoon(ctx), 150);   /* 입력칸 높이가 다음 프레임에 잡히는 경우 */
  };
  ctx.refreshOrig=(p)=>{
    if(!ctx.left || !ctx.left.isConnected) return;
    const old=ctx.left.querySelector(`[data-align="p:${CSS.escape(String(p.id))}"]`);
    if(old) old.replaceWith(buildOrigCell(p, ctx, ctx.nums.get(p.id)));
    rvAlignSoon(ctx);
  };
  ctx.onEdit=(p)=>ctx.refreshOrig(p);
  ctx.deleteMemo=(m)=>{
    const i=ctx.memos.indexOf(m); if(i>-1) ctx.memos.splice(i,1);
    if(ctx.memoOpts.onDelete) ctx.memoOpts.onDelete(m);
    const p=ctx.pairs.find(x=>x.id===m.pairId); if(p) ctx.refreshOrig(p);
  };
  /* 교수가 넣은 블록을 빼거나(added) 학생 블록을 지움 표시(deleted). 빈 플롯 섹션에는 자리표시를 되돌려 둔다 */
  ctx.removePair=(p)=>{
    const pairs=ctx.pairs;
    if(p.added){
      const at=pairs.indexOf(p); if(at<0) return;
      pairs.splice(at,1);
      for(let k=ctx.memos.length-1;k>=0;k--) if(ctx.memos[k].pairId===p.id) ctx.memos.splice(k,1);
      if(ctx.type==="plot" && p.group && !pairs.some(x=>x.group && x.group.id===p.group.id))
        pairs.splice(at,0,{id:"ph::"+p.group.id, placeholder:true, group:p.group, kind:"plotIdea", label:"", before:"", after:""});
    }else p.deleted=true;
    ctx.rerender();
  };
  return ctx;
}

function rvScrollFocus(ctx, pid){
  requestAnimationFrame(()=>{
    const el=ctx.right && ctx.right.querySelector(`[data-pid="${CSS.escape(String(pid))}"] textarea, [data-pid="${CSS.escape(String(pid))}"] input`);
    if(el) el.focus();
  });
}
/* 칸이 아닌 빈 자리(섹션 블럭 상자 · 단계 목록)에 칸을 놓으면 그 묶음 끝으로 */
function rvDropZone(el, ctx, group, subgroup){
  el.addEventListener("dragover", e=>{ if(!rvDragPid) return; e.preventDefault(); el.classList.add("rv-zone-over"); });
  el.addEventListener("dragleave", e=>{ if(!el.contains(e.relatedTarget)) el.classList.remove("rv-zone-over"); });
  el.addEventListener("drop", e=>{
    el.classList.remove("rv-zone-over");
    if(!rvDragPid) return;
    e.preventDefault(); e.stopPropagation();
    moveReviewPair(ctx.pairs, rvDragPid, null, true, group, subgroup);
    rvDragPid=null; ctx.rerender();
  });
}

/* 한 열(원본 "orig" / 피드백 "fb")을 그린다 — 묶음(단계·섹션 블럭·플롯 섹션) 구조는 두 열이 똑같다 */
function renderReviewSide(col, side, ctx){
  const isFb=side==="fb", can=isFb && ctx.editable, pairs=ctx.pairs;
  col.innerHTML="";
  col.className="rv-col "+(isFb?"rv-col-fb":"rv-col-orig");
  const head=document.createElement("div"); head.className="rv-col-head"; head.dataset.align="head";
  if(ctx.headRender) ctx.headRender(head, side);
  col.appendChild(head);
  const isWrite=ctx.type==="write";
  if(isWrite && can){
    /* [칸 자르기·합치기] 토글 — 켜면 모든 칸이 "줄 + 자르는 선" 보기로 바뀐다 */
    const bar=document.createElement("div"); bar.className="rv-tool-bar";
    const cutBtn=document.createElement("button"); cutBtn.type="button";
    cutBtn.className="btn ghost sm icon-btn rv-cut-toggle"+(rvCutMode?" wt-selecting":"");
    cutBtn.innerHTML=ICONS.cut+(rvCutMode?" 자르기·합치기 끝내기":" 칸 자르기·합치기");
    cutBtn.title="켜고 칸 안의 줄과 줄 사이를 누르면 칸이 둘로 나뉘고, 칸 머리의 [합치기]로 위 칸과 하나로 합칩니다";
    cutBtn.onclick=()=>{ rvCutMode=!rvCutMode; ctx.rerender(); };
    bar.appendChild(cutBtn);
    if(rvCutMode){ const h=document.createElement("span"); h.className="hint"; h.textContent="줄 사이 가위 선 → 그 아래 줄들을 새 칸으로 / 칸 머리 [합치기] → 위 칸에 붙이기"; bar.appendChild(h); }
    head.appendChild(bar);
    const names=new Set();
    pairs.forEach(p=>{ (p.items||[]).forEach(it=>{ if(it && it.type==="line" && it.char) names.add(it.char); });
      ((p.meta&&p.meta.characters)||[]).forEach(n=>n&&names.add(n)); });
    const dl=document.createElement("datalist"); dl.id="rvCharList";
    names.forEach(n=>{ const op=document.createElement("option"); op.value=n; dl.appendChild(op); });
    col.appendChild(dl);
  }
  if(!pairs.length){ const em=document.createElement("p"); em.className="hint"; em.dataset.align="empty"; em.textContent="내용이 없습니다."; col.appendChild(em); }
  const nums=new Map(); let no=0;
  pairs.forEach(p=>{ if(p.kind==="write" && !p.deleted) nums.set(p.id, ++no); });
  ctx.nums=nums;
  let started=false, curGroup=null, curSub=null, wList=null, wParent=null, gNo=0, sNo=0, secNo=0;
  pairs.forEach(p=>{
    if(isWrite){
      const gid=p.group?p.group.id:null, sid=p.subgroup?p.subgroup.id:null;
      if(!started || gid!==curGroup){
        started=true; curGroup=gid; curSub=null;
        const g=document.createElement("div"); g.className="write-group rv-write-group";
        if(gid){
          const dv=document.createElement("div"); dv.className="write-divider"; dv.dataset.align="g"+(++gNo);
          const num=document.createElement("span"); num.className="wd-num"; num.textContent=String(++secNo);
          const nm=document.createElement("span"); nm.className="wd-name"; nm.textContent=p.group.name||"";
          dv.append(num, nm); g.appendChild(dv);
        }
        wList=document.createElement("div"); wList.className="write-blocklist";
        g.appendChild(wList); col.appendChild(g);
        if(can) rvDropZone(g, ctx, p.group||null, null);
        wParent=wList;
      }
      if(sid!==curSub){
        curSub=sid;
        if(sid){
          const bg=document.createElement("div"); bg.className="write-blockgroup";
          const hd=document.createElement("div"); hd.className="wg-head"; hd.dataset.align="s"+(++sNo);
          const tt=document.createElement("span"); tt.className="wg-title"; tt.textContent=p.subgroup.name||"그룹";
          hd.appendChild(tt);
          const body=document.createElement("div"); body.className="wg-body";
          bg.append(hd, body); wList.appendChild(bg);
          if(can) rvDropZone(bg, ctx, p.group||null, p.subgroup);
          wParent=body;
        }else wParent=wList;
      }
    }else if(p.group && p.group.id!==curGroup){
      curGroup=p.group.id;
      const gh=document.createElement("div"); gh.className="review-group-head"; gh.dataset.align="g"+(++gNo);
      if(ctx.type==="plot"){
        gh.classList.add("rv-plot-head");
        gh.style.borderLeftColor=getSectionColor(p.group.id);
        const num=document.createElement("span"); num.className="plot-sec-num"; num.textContent=String(++secNo);
        const nm=document.createElement("span"); nm.textContent=p.group.name||"";
        gh.append(num, nm);
        if(can){
          const group=p.group;
          const add=document.createElement("button"); add.type="button"; add.className="btn ghost sm rv-add-btn"; add.innerHTML=ICONS.plus+" 아이디어";
          add.title="이 섹션 끝에 아이디어 카드를 새로 넣습니다";
          add.onclick=()=>{
            const np={id:group.id+"::fb-"+uid(), label:"교수님이 추가한 아이디어", group, kind:"plotIdea", added:true, before:"", after:""};
            let last=-1; pairs.forEach((x,k)=>{ if(x.group && x.group.id===group.id) last=k; });
            if(last>=0 && pairs[last].placeholder) pairs.splice(last,1,np); else pairs.splice(last+1,0,np);
            ctx.rerender(); rvScrollFocus(ctx, np.id);
          };
          gh.appendChild(add);
        }
      }else gh.textContent=p.group.name||"";
      col.appendChild(gh);
    }else if(!p.group) curGroup=null;
    const cell = isFb ? buildFbCell(p, ctx, nums.get(p.id)) : buildOrigCell(p, ctx, nums.get(p.id));
    (isWrite && wParent ? wParent : col).appendChild(cell);
  });
  if(can && ctx.type==="character"){
    const add=document.createElement("button"); add.type="button"; add.className="btn ghost sm rv-add-char"; add.innerHTML=ICONS.plus+" 캐릭터 추가";
    add.onclick=()=>{
      const np={id:"fbc-"+uid(), label:"새 캐릭터", kind:"character", added:true, before:"", after:"이름: "};
      pairs.push(np); ctx.rerender(); rvScrollFocus(ctx, np.id);
    };
    col.appendChild(add);
  }
}

function rvTag(head, text, cls){
  if(!text) return;
  const t=document.createElement("span"); t.className="rv-scene-tag"+(cls?" "+cls:""); t.textContent=text;
  head.appendChild(t);
}
function rvGhostNote(text){ const d=document.createElement("div"); d.className="rv-ghost-note"; d.textContent=text; return d; }
function rvPlaceholder(){ const d=document.createElement("div"); d.className="review-pair rv-ph"; d.textContent="아이디어 없음"; return d; }
/* 글쓰기 칸 겉모양(학생 글쓰기 화면의 .scene-block) — 번호 배지 + 배경/캐릭터 줄 */
function rvSceneShell(p, num){
  const wrap=document.createElement("div"); wrap.className="review-pair kind-write scene-block rv-scene";
  if(p.group && p.group.id) wrap.style.borderLeftColor=getSectionColor(p.group.id);
  const head=document.createElement("div"); head.className="scene-head";
  const n=document.createElement("span"); n.className="scene-num"; n.textContent=p.deleted?"–":String(num||"");
  const sp=document.createElement("div"); sp.className="scene-title-spacer";
  /* 2026-12-16: 학생이 칸의 "플롯 / 제목"에 적은 글 — 본문을 비우고 제목에만 쓴 칸도 있어서,
     안 보여 주면 첨삭 화면에서 그 칸이 통째로 빈 칸처럼 보였다. 읽기 전용으로 머리에 보여 준다. */
  if(p.title && p.title.trim()){
    const t=document.createElement("div"); t.className="scene-title rv-scene-title"; t.textContent=p.title;
    sp.appendChild(t);
  }
  const meta=p.meta||{};
  const mrow=document.createElement("div"); mrow.className="scene-meta-row";
  [["배경",meta.backgrounds],["캐릭터",meta.characters]].forEach(([lb,list])=>{
    if(!Array.isArray(list) || !list.length) return;
    const c=document.createElement("div"); c.className="scene-meta-col";
    const l=document.createElement("span"); l.className="scene-meta-label"; l.textContent=lb+": ";
    const v=document.createElement("span"); v.className="scene-meta-item"; v.textContent=list.join(", ");
    c.append(l, v); mrow.appendChild(c);
  });
  if(mrow.children.length) sp.appendChild(mrow);
  head.append(n, sp);
  wrap.appendChild(head);
  return {wrap, head};
}
function rvActs(head){
  const acts=document.createElement("div"); acts.className="rv-scene-acts";
  const mk=(html,title,fn,cls)=>{ const b=document.createElement("button"); b.type="button"; b.className="rv-act"+(cls?" "+cls:""); b.innerHTML=html; b.title=title; b.onclick=e=>{ e.stopPropagation(); fn(); }; acts.appendChild(b); return b; };
  head.appendChild(acts);
  return mk;
}

/* 왼쪽(학생 원본) 블록 하나 — 메모(하이라이트·각주)와 바뀐 곳 색 표시를 함께 그린다 */
function buildOrigCell(p, ctx, num){
  const mo=ctx.memoOpts||{};
  const {mine, numMap, colorMap}=computePairMemoNumbering(ctx.memos, p.id);
  const dr=hunkRanges(pairHunks(p), "b");
  const cardOpts={canDelete:mo.canDelete, canEdit:mo.canEdit, onDelete:m=>ctx.deleteMemo(m), onEdit:mo.onEdit};
  const marks=mine.concat(p.deleted?[]:dr);
  let cell, target=null;
  if(p.placeholder) cell=rvPlaceholder();
  else if(p.kind==="write"){
    const {wrap, head}=rvSceneShell(p, num); cell=wrap;
    if(p.added){
      cell.classList.add("rv-ghost"); rvTag(head, "원본에 없음", "is-add");
      cell.appendChild(rvGhostNote(ctx.editable?"교수님이 새로 넣는 칸입니다 (오른쪽).":"교수님이 새로 넣은 칸입니다 → 오른쪽"));
    }else{
      if(p.deleted){ cell.classList.add("rv-deleted"); rvTag(head, "삭제됨", "is-del"); }
      else if(p.moved) rvTag(head, "자리 옮김");
      const txt=document.createElement("div"); txt.className="review-before-text rv-scene-items";
      renderStyledBeforeText(txt, "write", p.before, marks, numMap, colorMap, p.items);
      cell.appendChild(txt);
      renderMemoCardsInto(cell, mine, numMap, cardOpts, colorMap);
      target=txt;
    }
  }else if(p.kind==="character"){
    cell=document.createElement("div"); cell.className="review-pair kind-character rv-char-card";
    const hd=document.createElement("div"); hd.className="rv-card-head";
    const tt=document.createElement("span"); tt.className="rv-card-title"; tt.textContent=p.added?"(원본에 없음)":(p.label||"캐릭터");
    hd.appendChild(tt); cell.appendChild(hd);
    if(p.added){ cell.classList.add("rv-ghost"); cell.appendChild(rvGhostNote("교수님이 새로 넣은 캐릭터입니다.")); }
    else{
      if(p.deleted){ cell.classList.add("rv-deleted"); rvTag(hd, "삭제됨", "is-del"); }
      const txt=document.createElement("div"); txt.className="review-before-text";
      renderStyledBeforeText(txt, "character", p.before, marks, numMap, colorMap);
      cell.appendChild(txt);
      renderMemoCardsInto(cell, mine, numMap, cardOpts, colorMap);
      target=txt;
    }
  }else if(p.kind==="plotIdea"){
    cell=document.createElement("div"); cell.className="review-pair kind-plotIdea rv-idea";
    if(p.group) cell.style.borderLeftColor=getSectionColor(p.group.id);
    if(p.added){ cell.classList.add("rv-ghost"); cell.appendChild(rvGhostNote("교수님이 새로 넣은 아이디어입니다.")); }
    else{
      if(p.deleted) cell.classList.add("rv-deleted");
      const txt=document.createElement("div"); txt.className="review-before-text rv-idea-text";
      renderMemoTargetText(txt, p.before, marks, numMap, colorMap);
      cell.appendChild(txt);
      renderMemoCardsInto(cell, mine, numMap, cardOpts, colorMap);
      target=txt;
    }
  }else{
    cell=document.createElement("div"); cell.className="review-pair";
    const box=document.createElement("div"); box.className="plan-block review-before";
    const lbl=document.createElement("label"); lbl.textContent=p.label;
    const txt=document.createElement("div"); txt.className="review-before-text rv-field-box";
    renderMemoTargetText(txt, p.before, marks, numMap, colorMap);
    box.append(lbl, txt);
    renderMemoCardsInto(box, mine, numMap, cardOpts, colorMap);
    cell.appendChild(box);
    target=txt;
  }
  if(ctx.editable && mo.canAdd && target){
    cell.addEventListener("contextmenu", e=>{
      e.preventDefault(); e.stopPropagation();
      openReviewMemoMenu(e.clientX, e.clientY, p, ctx, captureMemoSelection(target));
    });
  }
  if(!p.placeholder && (p.added || p.deleted || dr.length)) cell.classList.add("rv-changed");
  cell.dataset.align="p:"+p.id; cell.dataset.pid=p.id;
  return cell;
}

/* 오른쪽(피드백) 블록 하나 — 교수(editable)는 입력칸, 학생은 읽기 전용 */
function buildFbCell(p, ctx, num){
  const can=ctx.editable;
  const ar=()=>hunkRanges(pairHunks(p), "a");
  let cell;
  if(p.placeholder) cell=rvPlaceholder();
  else if(p.kind==="write") cell=buildFbScene(p, ctx, num);
  else if(p.deleted){
    cell=document.createElement("div"); cell.className="review-pair rv-ghost rv-del-ghost"+(p.kind?" kind-"+p.kind:"");
    const what=p.kind==="character"?"캐릭터":p.kind==="plotIdea"?"아이디어":"항목";
    const hd=document.createElement("div"); hd.className="rv-card-head";
    const tt=document.createElement("span"); tt.className="rv-card-title"; tt.textContent=(p.kind==="character"?(p.label||"캐릭터")+" — ":"")+(can?`이 ${what}는 삭제됩니다`:`교수님이 이 ${what}를 삭제했습니다`);
    hd.appendChild(tt);
    if(can){ const mk=rvActs(hd); mk(ICONS.refresh+" 되돌리기", "지운 것을 다시 살립니다", ()=>{ p.deleted=false; p.after=p.before; ctx.rerender(); }); }
    cell.appendChild(hd);
  }else if(p.kind==="character"){
    cell=document.createElement("div"); cell.className="review-pair kind-character rv-char-card"+(p.added?" rv-added":"");
    const hd=document.createElement("div"); hd.className="rv-card-head";
    const tt=document.createElement("span"); tt.className="rv-card-title";
    const nameOf=()=>{ const v=parseCharFeedbackText(p.after).name; return (v&&v.trim()) || (p.added?"새 캐릭터":(p.label||"캐릭터")); };
    tt.textContent=nameOf();
    hd.appendChild(tt);
    if(p.added) rvTag(hd, can?"새 캐릭터":"교수님이 추가", "is-add");
    cell.appendChild(hd);
    if(can){
      const mk=rvActs(hd);
      mk(ICONS.trash, p.added?"새로 넣은 캐릭터 빼기":"이 캐릭터 삭제", ()=>{
        if(p.added && p.after.replace(/^이름:\s*$/,"").trim() && !confirm("새로 넣은 이 캐릭터를 뺄까요? 쓴 내용도 함께 사라집니다.")) return;
        ctx.removePair(p);
      }, "rv-act-del");
      const box=document.createElement("div"); box.className="rv-char-fields";
      renderCharAfterFields(box, p, ()=>{ tt.textContent=nameOf(); ctx.onEdit(p); });
      cell.appendChild(box);
    }else{
      const txt=document.createElement("div"); txt.className="review-before-text";
      renderStyledBeforeText(txt, "character", p.after, ar(), new Map(), null);
      cell.appendChild(txt);
    }
  }else if(p.kind==="plotIdea"){
    cell=document.createElement("div"); cell.className="review-pair kind-plotIdea rv-idea"+(p.added?" rv-added":"");
    if(p.group) cell.style.borderLeftColor=getSectionColor(p.group.id);
    if(can){
      const row=document.createElement("div"); row.className="rv-idea-edit";
      const ta=document.createElement("textarea"); ta.className="rv-idea-ta"; ta.rows=1; ta.value=p.after; ta.placeholder="아이디어 내용";
      const hl=hlTextarea(ta, ar);
      ta.oninput=()=>{ p.after=ta.value; hl.paint(); ctx.onEdit(p); };
      const del=document.createElement("button"); del.type="button"; del.className="rv-after-del"; del.innerHTML=ICONS.close;
      del.title=p.added?"새로 넣은 아이디어 빼기":"이 아이디어 삭제";
      del.onclick=()=>{
        if(p.added && (p.after||"").trim() && !confirm("새로 넣은 이 아이디어를 뺄까요?")) return;
        ctx.removePair(p);
      };
      row.append(hl.wrap, del);
      cell.appendChild(row);
    }else{
      if(p.added){ const hd=document.createElement("div"); hd.className="rv-card-head"; rvTag(hd, "교수님이 추가", "is-add"); cell.appendChild(hd); }
      const txt=document.createElement("div"); txt.className="review-before-text rv-idea-text";
      renderMemoTargetText(txt, p.after, ar(), new Map(), null);
      cell.appendChild(txt);
    }
  }else{
    cell=document.createElement("div"); cell.className="review-pair";
    const box=document.createElement("div"); box.className="plan-block review-after";
    const lbl=document.createElement("label"); lbl.textContent=p.label;
    box.appendChild(lbl);
    if(can){
      const ta=document.createElement("textarea"); ta.className="rv-fb-ta"; ta.rows=1; ta.value=p.after;
      const hl=hlTextarea(ta, ar);
      ta.oninput=()=>{ p.after=ta.value; hl.paint(); ctx.onEdit(p); };
      box.appendChild(hl.wrap);
    }else{
      const txt=document.createElement("div"); txt.className="review-before-text rv-field-box";
      renderMemoTargetText(txt, p.after, ar(), new Map(), null);
      box.appendChild(txt);
    }
    cell.appendChild(box);
  }
  cell.dataset.align="p:"+p.id; cell.dataset.pid=p.id;
  return cell;
}

/* 오른쪽 글쓰기 칸 — 교수: 칸 끌어 옮기기 · [원본으로] · [합치기] · [+ 칸] · [삭제], 지문/대사 줄 입력 */
function buildFbScene(p, ctx, num){
  const can=ctx.editable, pairs=ctx.pairs;
  const {wrap, head}=rvSceneShell(p, num);
  if(p.deleted){
    wrap.classList.add("rv-ghost","rv-del-ghost");
    rvTag(head, can?"삭제됨":"교수님이 삭제", "is-del");
    if(can){ const mk=rvActs(head); mk(ICONS.refresh+" 되돌리기","지운 칸을 다시 살립니다",()=>{ p.deleted=false; p.after=p.before; ctx.rerender(); }); }
    wrap.appendChild(rvGhostNote(can?"이 칸은 삭제됩니다.":"교수님이 이 칸을 삭제했습니다."));
    return wrap;
  }
  if(p.added) wrap.classList.add("rv-added");
  const changed=pairHunks(p).length>0;
  rvTag(head, p.added?(can?"새 칸":"교수님이 추가"):(p.moved?"자리 옮김":(changed&&!can?"첨삭":"")), p.added?"is-add":"");
  if(can){
    /* 손잡이로 칸을 끌어 순서를 바꾸거나 다른 단계/섹션 블럭으로 옮긴다 */
    const handle=document.createElement("span"); handle.className="scene-handle"; handle.innerHTML=ICONS.grip; handle.title="끌어서 칸 이동";
    handle.addEventListener("mousedown", ()=>{ wrap.draggable=true; });
    handle.addEventListener("mouseup", ()=>{ wrap.draggable=false; });
    head.insertBefore(handle, head.firstChild);
    wrap.addEventListener("dragstart", e=>{
      if(e.target!==wrap) return;           /* 안쪽 줄 끌기와 섞이지 않게 */
      rvDragPid=p.id; e.dataTransfer.effectAllowed="move";
      try{ e.dataTransfer.setData("text/plain", "rv-scene"); }catch(_){}
      setTimeout(()=>wrap.classList.add("dragging"),0);
    });
    wrap.addEventListener("dragend", ()=>{ wrap.draggable=false; wrap.classList.remove("dragging"); rvDragPid=null; rvClearDropMarks(); });
    /* 다른 칸에서 끌어온 지문/대사 줄 — 줄 위가 아닌 칸의 아무 곳에 놓으면 이 칸 맨 끝으로 */
    wrap.addEventListener("dragover", e=>{
      if(!rvRowDrag) return;
      e.preventDefault(); e.stopPropagation();
      rvClearDropMarks(); wrap.classList.add("rv-row-target");
    });
    wrap.addEventListener("drop", e=>{
      if(!rvRowDrag) return;
      e.preventDefault(); e.stopPropagation();
      const src=rvRowDrag; rvRowDrag=null; rvClearDropMarks();
      const [m]=src.rows.splice(src.idx,1);
      if(src.p===p){ src.rows.push(m); src.sync(); src.draw(); return; }
      src.sync();
      const r=writeAfterRows(p).filter(x=>x.type==="line" || (x.text||"").trim());   /* 빈 지문 줄은 버림 */
      r.push(m); p.after=writeRowsToText(r);
      ctx.rerender();
    });
    wrap.addEventListener("dragover", e=>{
      if(!rvDragPid || rvDragPid===p.id) return;
      e.preventDefault(); e.stopPropagation();
      const r=wrap.getBoundingClientRect(), after=e.clientY>r.top+r.height/2;
      wrap.classList.toggle("rv-drop-after", after); wrap.classList.toggle("rv-drop-before", !after);
    });
    wrap.addEventListener("dragleave", e=>{ if(!wrap.contains(e.relatedTarget)) wrap.classList.remove("rv-drop-before","rv-drop-after"); });
    wrap.addEventListener("drop", e=>{
      if(!rvDragPid || rvDragPid===p.id) return;
      e.preventDefault(); e.stopPropagation();
      const r=wrap.getBoundingClientRect();
      moveReviewPair(pairs, rvDragPid, p, e.clientY>r.top+r.height/2, p.group, p.subgroup);
      rvDragPid=null; ctx.rerender();
    });
    const mk=rvActs(head);
    if(!p.added && changed) mk(ICONS.eraser+" 원본으로","이 칸의 첨삭을 지우고 학생 원본으로 되돌립니다",()=>{
      if(!confirm("이 칸에서 고친 내용을 지우고 학생 원본으로 되돌릴까요?")) return;
      p.after=p.before; ctx.rerender();
    });
    if(rvCutMode){
      let k=pairs.indexOf(p)-1; while(k>=0 && pairs[k].deleted) k--;
      const prevP=k>=0 ? pairs[k] : null;
      if(prevP && (prevP.group?prevP.group.id:null)===(p.group?p.group.id:null)){
        mk(ICONS.group+" 합치기","위 칸과 합치기 — 이 칸의 지문/대사를 바로 위 칸 끝에 붙이고 이 칸은 없앱니다",()=>{
          const keep=r=>r.type==="line" || (r.text||"").trim();
          prevP.after=writeRowsToText(writeAfterRows(prevP).filter(keep).concat(writeAfterRows(p).filter(keep)));
          ctx.removePair(p);
        }, "rv-merge-btn");
      }
    }
    mk(ICONS.plus+" 칸","이 칸 아래에 새 칸을 넣습니다",()=>{
      const np={ id:"fbw-"+uid(), label:"교수님이 추가한 칸", kind:"write", added:true,
        group:p.group||null, subgroup:p.subgroup||null, before:"", after:"", items:null, meta:{backgrounds:[], characters:[]} };
      pairs.splice(pairs.indexOf(p)+1, 0, np); ctx.rerender(); rvScrollFocus(ctx, np.id);
    });
    mk(ICONS.trash, p.added?"새로 넣은 칸 빼기":"이 칸 삭제", ()=>{
      if(p.added && (p.after||"").trim() && !confirm("새로 넣은 이 칸을 뺄까요? 쓴 내용도 함께 사라집니다.")) return;
      ctx.removePair(p);
    },"rv-act-del");
  }
  if(can && rvCutMode){
    /* [칸 자르기] 켜짐 — 지금 첨삭 내용의 줄 사이를 누르면 그 아래 줄들을 새 칸(교수가 추가한 칸)으로 떼어 바로 뒤에 넣는다 */
    wrap.classList.add("rv-cutting");
    const rowsC=writeAfterRows(p).filter(r=>r.type==="line" || (r.text||"").trim());
    const list=document.createElement("div"); list.className="review-before-text rv-scene-items rv-cut-list";
    rowsC.forEach((r,k)=>{
      if(k>0){
        const cut=document.createElement("button"); cut.type="button"; cut.className="rv-cut-line"; cut.title="여기서 칸을 둘로 자릅니다";
        cut.innerHTML=`<span>${ICONS.cut} 여기서 자르기</span>`;
        cut.onclick=()=>{
          p.after=writeRowsToText(rowsC.slice(0,k));
          const np={ id:"fbw-"+uid(), label:"교수님이 추가한 칸", kind:"write", added:true,
            group:p.group||null, subgroup:p.subgroup||null, before:"", after:writeRowsToText(rowsC.slice(k)),
            items:null, meta:{backgrounds:[], characters:[]} };
          pairs.splice(pairs.indexOf(p)+1, 0, np);
          ctx.rerender();
        };
        list.appendChild(cut);
      }
      const row=document.createElement("div");
      if(r.type==="line"){
        row.className="rv-sub rv-line";
        const who=document.createElement("span"); who.className="dlg-who"; who.textContent=(r.char||"(미지정)")+":";
        const tx=document.createElement("span"); tx.className="dlg-text"; tx.textContent=r.text||"";
        row.append(who, tx);
      }else{ row.className="rv-sub rv-text"; row.textContent=r.text||""; }
      list.appendChild(row);
    });
    if(rowsC.length<2){ const em=document.createElement("p"); em.className="sub-empty"; em.textContent="줄이 2개 이상이어야 자를 수 있습니다."; list.appendChild(em); }
    wrap.appendChild(list);
  }else if(can){
    renderWriteAfterItems(wrap, p, ()=>ctx.onEdit(p));
  }else{
    const txt=document.createElement("div"); txt.className="review-before-text rv-scene-items";
    renderStyledBeforeText(txt, "write", p.after, hunkRanges(pairHunks(p),"a"), new Map(), null, p.after===p.before?p.items:null);
    wrap.appendChild(txt);
  }
  return wrap;
}

/* 원본 블록 우클릭 → 메모. 우클릭 직전에 잡은 드래그 선택이 있으면 그 범위(각주 번호), 없으면 블록 전체(*) */
function openReviewMemoMenu(x, y, p, ctx, memoRange){
  const m=document.getElementById("ctxMenu"); if(!m) return;
  m.innerHTML="";
  const b=document.createElement("button");
  b.innerHTML=ICONS.chat+" "+(memoRange?"선택한 부분에 메모":"블록 전체에 메모");
  b.onclick=()=>{
    hideCtxMenu();
    const text=prompt("메모를 입력하세요:", "");
    if(text===null || !text.trim()) return;
    ctx.memos.push({ id:uidMemo(), pairId:p.id, start:memoRange?memoRange.start:null, end:memoRange?memoRange.end:null, text:text.trim() });
    ctx.refreshOrig(p);
  };
  m.appendChild(b);
  m.hidden=false;
  const vw=window.innerWidth, vh=window.innerHeight;
  m.style.left=Math.min(x, vw-200)+"px";
  m.style.top=Math.min(y, vh-60)+"px";
}
/* 화면에서 편집한 첨삭 텍스트 배열 → 저장용 feedback 구조로 재조립 (buildReviewPairs와 순서가 항상 같음) */
function buildFeedbackFromPairs(type, data, afterList, pairs){
  /* 2026-11-12: 글쓰기에서 교수가 칸을 추가/삭제했으면 화면 순서대로의 칸 목록으로 저장한다
     (buildReviewPairs가 다시 읽는 형식). 추가/삭제가 없으면 예전과 똑같은 모양으로 저장해 옛 화면과도 호환. */
  if(type==="write" && Array.isArray(pairs) && pairs.some(p=>p.added || p.deleted || p.moved)){
    const place=(p)=>({ sectionId:p.group?p.group.id:"", sectionName:p.group?p.group.name:"",
                        groupId:p.subgroup?p.subgroup.id:"", groupName:p.subgroup?p.subgroup.name:"" });
    return pairs.map((p,i)=>{
      const text=afterList[i]||"";
      if(p.added) return Object.assign({ id:p.id, text, added:true }, place(p));
      if(p.deleted) return { id:p.id, text:"", deleted:true };
      /* 2026-11-12: 끌어서 옮긴 학생 칸 — 놓인 단계/섹션 블럭을 함께 저장 */
      if(p.moved) return Object.assign({ id:p.id, text, moved:true }, place(p));
      return { id:p.id, text };
    });
  }
  if(type==="plan"){
    const fb={};
    PLAN_FIELDS.forEach((f,i)=>{ fb[f.k]=afterList[i]||""; });
    return fb;
  }
  if(type==="plot"){
    /* 2026-11-15: 교수가 아이디어를 넣거나 지웠으면 화면 순서대로 저장(넣은 카드는 섹션 정보와 함께) */
    if(Array.isArray(pairs) && pairs.some(p=>p.added || p.deleted)){
      return pairs.filter(p=>!p.placeholder).map((p,i)=>{
        if(p.added) return { id:p.id, text:afterList[i]||"", added:true, sectionId:p.group?p.group.id:"", sectionName:p.group?p.group.name:"" };
        if(p.deleted) return { id:p.id, text:"", deleted:true };
        return { id:p.id, text:afterList[i]||"" };
      });
    }
    return plotReviewItems(data).map((it,i)=>({ id:it.id, text:afterList[i]||"" }));
  }
  if(type==="write"){
    const blocks=Array.isArray(data)?data:[];
    return blocks.map((b,i)=>({ id:b.id, text:afterList[i]||"" }));
  }
  if(type==="background"){
    const fb={}; BG_FIELDS.forEach((f,i)=>{ fb[f.k]=afterList[i]||""; }); return fb;
  }
  if(type==="event"){
    const fb={}; eventFieldsFor(eventPagesInData(data)).forEach((f,i)=>{ fb[f.k]=afterList[i]||""; }); return fb;
  }
  if(type==="character"){
    /* 2026-11-15: 캐릭터를 넣거나 지웠으면 화면 순서대로, id로 저장 */
    if(Array.isArray(pairs) && pairs.some(p=>p.added || p.deleted)){
      return pairs.map((p,i)=> p.added ? { id:p.id, text:afterList[i]||"", added:true }
        : p.deleted ? { id:p.id, text:"", deleted:true } : { id:p.id, text:afterList[i]||"" });
    }
    const chars=Array.isArray(data)?data:[];
    return chars.map((ch,i)=>({ id:ch.id, text:afterList[i]||"" }));
  }
  if(type==="practice"){
    const items=(data&&Array.isArray(data.items))?data.items:[];
    return items.map((it,i)=>({ id:it.id||("i"+i), text:afterList[i]||"" }));
  }
  return null;
}

/* "캐릭터: 대사" 형식의 줄만 대사(line) 아이템으로 되돌리고, 나머지는 지문(text) 아이템으로 만든다.
   (buildSubmissionData의 write 변환 — 지문/대사를 "캐릭터: 대사" 한 줄로 합치는 것의 역변환.
   제출 시점에 이미 분기(branches)는 합쳐져 사라지므로 되돌릴 수 없다) */
function parseFeedbackTextToItems(text){
  return (text||"").split("\n")
    .map(line=>{
      const m=line.match(/^([^:：\n]{1,20}):\s(.*)$/);
      return m ? {id:uid(), type:"line", char:m[1].trim(), text:m[2]} : {id:uid(), type:"text", char:"", text:line};
    })
    .filter(it=>it.text.trim().length);
}
/* 첨삭 반영 시 함께 넘어온 메모는 텍스트에 합치지 않고 P.appliedMemos[type][key]에 별도 구조로
   저장한다(2026-08-20: 단문 <input> 필드에서 줄바꿈이 안 보여 메모가 본문과 뒤섞이는 문제 수정) —
   type/key별로 각 탭 렌더러가 renderAppliedMemoBlock()로 "메모 블럭" 카드를 그려주고, 학생이
   삭제 버튼으로 지울 수 있다. key는 plan/background/event는 필드 key(f.k), plot/write/character는
   항목 id(fb.id)다. */
function setAppliedMemos(type, key, memos){
  const mine=(memos||[]).filter(m=>m.pairId===key && (m.text||"").trim());
  if(!P.appliedMemos) P.appliedMemos={};
  if(!P.appliedMemos[type]) P.appliedMemos[type]={};
  if(mine.length) P.appliedMemos[type][key]=mine.map(m=>({id:m.id||uid(), text:m.text.trim()}));
  else delete P.appliedMemos[type][key];
}
function getAppliedMemos(type, key){
  return (P.appliedMemos && P.appliedMemos[type] && P.appliedMemos[type][key]) || [];
}
function deleteAppliedMemo(type, key, memoId){
  const arr=getAppliedMemos(type,key);
  const idx=arr.findIndex(m=>m.id===memoId);
  if(idx<0) return;
  arr.splice(idx,1);
  if(!arr.length) delete P.appliedMemos[type][key];
  save();
}
/* type/key에 반영된 메모를 .memo-block 카드 목록(.memo-block-list) DOM으로 만들어 돌려준다(없으면 null).
   .memo-block 스타일 재사용(첨삭 화면과 동일 룩), 각 카드에 삭제(✕) 버튼이 있어 학생이 지울 수 있다. */
function buildAppliedMemoList(type, key, onChanged){
  const mine=getAppliedMemos(type,key);
  if(!mine.length) return null;
  const list=document.createElement("div"); list.className="memo-block-list";
  mine.forEach((m,i)=>{
    const box=document.createElement("div"); box.className="memo-block "+memoColorClass(i);
    const marker=document.createElement("span"); marker.className="memo-block-marker"; marker.textContent="교수님 메모";
    const txt=document.createElement("div"); txt.className="memo-block-text"; txt.textContent=m.text;
    const del=document.createElement("button"); del.type="button"; del.className="memo-block-del"; del.textContent="✕"; del.title="메모 삭제";
    del.onclick=()=>{ deleteAppliedMemo(type,key,m.id); onChanged(); };
    box.append(marker, txt, del);
    list.appendChild(box);
  });
  return list;
}
/* container(필드를 감싸는 .plan-block 등) 맨 아래에 메모 블럭을 붙인다 — 필드마다 별도 래퍼가 있는
   경우(기획서 등)에 쓴다. */
function renderAppliedMemoBlock(container, type, key){
  const old=container.querySelector(":scope > .memo-block-list"); if(old) old.remove();
  const list=buildAppliedMemoList(type, key, ()=>renderAppliedMemoBlock(container,type,key));
  if(list) container.appendChild(list);
}
/* afterEl 바로 다음에 메모 블럭을 형제 요소로 끼워 넣는다 — 필드들이 개별 래퍼 없이 한 카드 안에
   나란히 있는 경우(배경/사건 설정 등)에 쓴다. */
function renderAppliedMemoBlockAfter(afterEl, type, key){
  const next=afterEl.nextElementSibling;
  if(next && next.classList.contains("memo-block-list")) next.remove();
  const list=buildAppliedMemoList(type, key, ()=>renderAppliedMemoBlockAfter(afterEl,type,key));
  if(list) afterEl.insertAdjacentElement("afterend", list);
}
/* 교수 첨삭(feedback)을 학생의 지금 작업 중인 작품(P)에 그대로 덮어쓴다 — 학생이 직접 버튼을 눌러야만 실행됨.
   plan(기획서): 항목별로 그대로 대입(손실 없음)
   plot(플롯): 섹션의 desc(설명)에 첨삭 텍스트 전체를 대입 — 아이디어 카드 배치(ideaIds)는 건드리지 않음
   write(글쓰기): 위 parseFeedbackTextToItems로 블록의 items를 다시 만듦(분기는 복원 안 됨)
   memos(각 항목에 달린 메모)는 있으면 setAppliedMemos로 별도 저장되어 각 탭에서 메모 블럭으로 표시된다. */
/* 2026-09-15: 글쓰기 첨삭 반영 — 플롯이 비어 있거나 블록이 사라진 뒤에도 내용이 반드시 넘어오게 한다.
   (1) 로컬에 그 블록이 없으면 제출물(data)의 블록을 되살린다 — 예전에는 id를 못 찾으면 조용히
       아무것도 안 해서 "반영을 눌러도 내용이 안 넘어온다"가 됐다.
   (2) 첨삭 텍스트가 비어 있으면 제출 당시 원문으로 채운다 — 빈 텍스트로 덮어써서 내용이 사라지던 문제.
   (3) 블록이 속한 플롯 섹션이 없으면 제출물의 섹션 이름으로 되살린다 — 플롯이 비어 있으면 글쓰기 탭이
       "플롯을 먼저 만드세요"만 보여줘 학생 눈에는 내용이 통째로 사라진 것처럼 보였다. */
function applyWriteFeedback(feedback, memos, data){
  if(!P.writeDoc || typeof P.writeDoc!=="object") P.writeDoc={blocks:[], groups:[]};
  if(!Array.isArray(P.writeDoc.blocks)) P.writeDoc.blocks=[];
  if(!Array.isArray(P.writeDoc.groups)) P.writeDoc.groups=[];
  let subBlocks=Array.isArray(data)?data:[];
  const fbArr=Array.isArray(feedback)?feedback:[];

  /* 2026-11-12: 교수가 넣은 칸(added)·지운 칸(deleted) — 새 형식에서는 첨삭 배열 순서가 화면 순서다 */
  const v2=fbArr.some(f=>f && (f.added || f.deleted || f.moved));
  let prevBlockId=null;
  fbArr.forEach((fb,i)=>{
    if(!fb) return;
    if(fb.deleted){
      P.writeDoc.blocks=P.writeDoc.blocks.filter(b=>b.id!==fb.id);
      return;
    }
    if(fb.added){
      let bl=P.writeDoc.blocks.find(b=>b.id===fb.id);   /* 두 번 반영해도 칸이 늘어나지 않게 */
      if(!bl){
        const gid=fb.groupId||"";
        if(gid && !P.writeDoc.groups.some(g=>g.id===gid))
          P.writeDoc.groups.push({id:gid, name:fb.groupName||"그룹", fromIdea:"", sectionId:fb.sectionId||""});
        bl={id:fb.id||uid(), sectionId:fb.sectionId||"", fromIdea:"", title:"",
            items:[], groupId:gid, backgrounds:[], characters:[], storyboard:null};
        const at=prevBlockId ? P.writeDoc.blocks.findIndex(b=>b.id===prevBlockId) : -1;
        if(at>=0) P.writeDoc.blocks.splice(at+1, 0, bl); else P.writeDoc.blocks.push(bl);
        if(fb.sectionName) subBlocks=subBlocks.concat([{sectionId:fb.sectionId, sectionName:fb.sectionName}]);
      }
      bl.items=(fb.text||"").trim() ? parseFeedbackTextToItems(fb.text) : [];
      setAppliedMemos("write", fb.id, memos);
      prevBlockId=bl.id;
      return;
    }
    const src=subBlocks.find(b=>b&&b.id===fb.id) || (v2 ? null : subBlocks[i]) || null;
    prevBlockId=fb.id;
    let bl=P.writeDoc.blocks.find(b=>b.id===fb.id);
    if(!bl && src){
      /* 제출 당시의 그룹(섹션 블럭)이 지금 없으면 그것도 함께 되살린다 */
      const gid=src.groupId||"";
      if(gid && !P.writeDoc.groups.some(g=>g.id===gid))
        P.writeDoc.groups.push({id:gid, name:src.groupName||"그룹", fromIdea:"", sectionId:src.sectionId||""});
      bl={id:fb.id||src.id||uid(), sectionId:src.sectionId||"", fromIdea:"", title:src.title||"",
          items:[], groupId:gid, backgrounds:[], characters:[], storyboard:null};
      P.writeDoc.blocks.push(bl);
    }
    if(!bl) return;
    const txt=(fb.text && fb.text.trim()) ? fb.text : ((src && src.text) || "");
    if(txt.trim()) bl.items=parseFeedbackTextToItems(txt);
    /* 2026-11-12: 교수가 끌어서 옮긴 칸 — 놓인 단계/섹션 블럭으로 */
    if(fb.moved){
      const gid=fb.groupId||"";
      if(gid && !P.writeDoc.groups.some(g=>g.id===gid))
        P.writeDoc.groups.push({id:gid, name:fb.groupName||"그룹", fromIdea:"", sectionId:fb.sectionId||""});
      bl.sectionId=fb.sectionId||bl.sectionId; bl.groupId=gid;
      if(fb.sectionName) subBlocks=subBlocks.concat([{sectionId:fb.sectionId, sectionName:fb.sectionName}]);
    }
    setAppliedMemos("write", fb.id, memos);
  });

  /* 새 형식이면 첨삭 순서대로 칸 순서도 맞춘다 — 첨삭에 나온 칸들끼리만 자리를 바꾸고(그 칸들이 있던 자리에
     첨삭 순서대로 다시 채움), 제출 뒤 학생이 새로 만든 칸은 제자리에 둔다 */
  if(v2){
    const order=fbArr.filter(f=>f && !f.deleted).map(f=>f.id);
    const rank={}; order.forEach((id,k)=>{ rank[id]=k; });
    const slots=[], picked=[];
    P.writeDoc.blocks.forEach((b,k)=>{ if(rank[b.id]!=null){ slots.push(k); picked.push(b); } });
    picked.sort((a,b)=>rank[a.id]-rank[b.id]);
    slots.forEach((k,j)=>{ P.writeDoc.blocks[k]=picked[j]; });
  }

  ensureWriteSections(subBlocks);
}

/* 글쓰기 블록이 기대는 플롯 섹션이 없으면 만들어 준다 — 플롯 구조를 아직 안 만든 학생도
   글쓰기 탭에서 자기 글과 첨삭 내용을 바로 볼 수 있게 하기 위함(rWrite의 early-return 회피). */
function ensureWriteSections(subBlocks){
  if(!P.plotDoc || typeof P.plotDoc!=="object") P.plotDoc=fillPlotDoc(null);
  if(!Array.isArray(P.plotDoc.sections)) P.plotDoc.sections=[];
  const blocks=P.writeDoc.blocks||[];
  if(!blocks.length) return;

  /* 제출물이 갖고 있던 섹션 이름(sectionId→sectionName) */
  const nameOf={};
  (Array.isArray(subBlocks)?subBlocks:[]).forEach(b=>{ if(b && b.sectionId && b.sectionName) nameOf[b.sectionId]=b.sectionName; });

  const have=new Set(P.plotDoc.sections.map(s=>s.id));
  const order=[];
  blocks.forEach(b=>{ if(b.sectionId && !have.has(b.sectionId) && order.indexOf(b.sectionId)<0) order.push(b.sectionId); });
  order.forEach(id=>{ P.plotDoc.sections.push({id, name:nameOf[id]||"글쓰기", desc:"", ideaIds:[]}); have.add(id); });

  /* 섹션 정보 자체가 없던 블록은 첫 섹션(없으면 새로 만든 "글쓰기")으로 모은다 */
  if(!P.plotDoc.sections.length) P.plotDoc.sections.push({id:uid(), name:"글쓰기", desc:"", ideaIds:[]});
  const first=P.plotDoc.sections[0].id;
  blocks.forEach(b=>{ if(!b.sectionId || !have.has(b.sectionId)) b.sectionId=first; });

  /* 구조를 아직 안 고른 상태면 "사용자 구조"로 두어 글쓰기 탭이 열리게 한다
     (PLOT_STRUCTURES에 없는 키라 플롯 탭은 "사용자 구조"로 표시되고 섹션은 그대로 보인다) */
  if(!P.plotDoc.structure) P.plotDoc.structure="custom";
}

function applyFeedbackToProject(type, feedback, memos, data){
  if(!feedback) return;
  if(type==="plan"){
    if(!P.planDoc) P.planDoc=blankPlanDoc();
    PLAN_FIELDS.forEach(f=>{ if(Object.prototype.hasOwnProperty.call(feedback,f.k)){ P.planDoc[f.k]=feedback[f.k]||""; setAppliedMemos("plan",f.k,memos); } });
  }else if(type==="plot"){
    if(!P.plotDoc || !Array.isArray(P.plotDoc.sections)) return;
    let prevKey=null;
    (Array.isArray(feedback)?feedback:[]).forEach(fb=>{
      const key=String(fb.id||"");
      const sep=key.indexOf("::");
      const lastKey=prevKey; prevKey=key;
      /* 2026-11-15: 교수가 지운 아이디어 → 그 섹션에서 배치만 뺀다(아이디어 수집의 원본은 그대로) /
         교수가 넣은 아이디어 → 아이디어를 새로 만들어 그 섹션(앞 카드 뒤)에 놓는다. 두 번 반영해도 늘지 않게 id를 그대로 쓴다 */
      if(sep>=0 && (fb.deleted || fb.added)){
        const sec=P.plotDoc.sections.find(s=>s.id===key.slice(0,sep));
        const ideaId=key.slice(sep+2);
        if(!sec) return;
        sec.ideaIds=Array.isArray(sec.ideaIds)?sec.ideaIds:[];
        if(fb.deleted){ sec.ideaIds=sec.ideaIds.filter(x=>x!==ideaId); setAppliedMemos("plot",key,memos); return; }
        const store=ideaStore();
        let idea=store.ideaBlocks.find(b=>b.id===ideaId);
        if(!idea){ idea={id:ideaId, text:"", tags:[]}; store.ideaBlocks.push(idea); }
        idea.text=fb.text||"";
        if(P.plotDoc.ideaOverrides) delete P.plotDoc.ideaOverrides[ideaId];
        if(!sec.ideaIds.includes(ideaId)){
          const prevIdea=lastKey && lastKey.indexOf(sec.id+"::")===0 ? lastKey.slice(sec.id.length+2) : null;
          const at=prevIdea ? sec.ideaIds.indexOf(prevIdea) : -1;
          if(at>=0) sec.ideaIds.splice(at+1,0,ideaId);   /* 앞 카드 바로 뒤 */
          else if(!prevIdea) sec.ideaIds.unshift(ideaId); /* 섹션의 첫 카드 */
          else sec.ideaIds.push(ideaId);
        }
        setAppliedMemos("plot",key,memos);
        return;
      }
      if(sep<0){                       /* 섹션 설명 */
        const sec=P.plotDoc.sections.find(s=>s.id===key);
        if(sec){ sec.desc=fb.text||""; setAppliedMemos("plot",key,memos); }
        return;
      }
      /* 아이디어 카드 첨삭 → 그 아이디어의 플롯 전용 문구(ideaOverrides)에 반영.
         예전 제출물("섹션id::i0")은 아이디어 id를 알 수 없어 되돌리지 않는다. */
      const ideaId=key.slice(sep+2);
      if(/^i\d+$/.test(ideaId)) return;
      if(!P.plotDoc.ideaOverrides) P.plotDoc.ideaOverrides={};
      P.plotDoc.ideaOverrides[ideaId]=fb.text||"";
      setAppliedMemos("plot",key,memos);
    });
  }else if(type==="write"){
    applyWriteFeedback(feedback, memos, data);
  }else if(type==="background"){
    if(!P.world) P.world={}; if(!P.background) P.background={};
    BG_FIELDS.forEach(f=>{
      if(!Object.prototype.hasOwnProperty.call(feedback,f.k)) return;
      const val=feedback[f.k]||"";
      if(f.src==="world") P.world[f.k]=val; else P.background[f.k]=val;
      setAppliedMemos("background",f.k,memos);
    });
  }else if(type==="event"){
    if(!P.event) P.event={};
    if(!Array.isArray(P.event.more)) P.event.more=[];
    eventFieldsFor(eventPagesInData(feedback)).forEach(f=>{
      if(!Object.prototype.hasOwnProperty.call(feedback,f.k)) return;
      while(eventPageCount()<=f.page) P.event.more.push({id:uid(), customFields:[]}); // 지운 사건이면 되살린다
      eventPageObj(f.page)[f.fk]=feedback[f.k]||"";
      setAppliedMemos("event",f.k,memos);
    });
  }else if(type==="character"){
    if(!Array.isArray(P.characters)) return;
    (Array.isArray(feedback)?feedback:[]).forEach(fb=>{
      if(!fb) return;
      /* 2026-11-15: 교수가 지운 캐릭터는 빼고, 새로 넣은 캐릭터는 만든다(같은 id라 두 번 반영해도 하나) */
      if(fb.deleted){ P.characters=P.characters.filter(c=>c.id!==fb.id); return; }
      let ch=P.characters.find(c=>c.id===fb.id);
      if(!ch && fb.added){ ch=blankChar(); ch.id=fb.id; ch.role=""; P.characters.push(ch); }
      if(!ch) return;
      const parsed=parseCharFeedbackText(fb.text||"");
      /* 배열/객체 항목(역할의 변화 등)은 첨삭 텍스트로 덮어쓰지 않는다 — 구조가 깨지므로 */
      Object.keys(parsed).forEach(k=>{ if(ch[k] && typeof ch[k]==="object") return; ch[k]=parsed[k]; });
      setAppliedMemos("character",fb.id,memos);
    });
  }
  save(); render();
}

/* 정보 */
document.getElementById("aboutLink").onclick=e=>{
  e.preventDefault();
  alert("스토리 가이드\n웹툰 전공 스토리 제작 도구\n\n- 로그인하면 서버와 브라우저에 함께 저장됩니다\n- 정기적으로 '내보내기 → 작품 파일(.story)'로 백업을 권장합니다");
};

/* 사용법 안내 모달 */
const GUIDE_SECTIONS=[
  {title:"시작하기 (회원가입 · 로그인)", open:true, html:`
    <ul>
      <li>첫 화면의 "회원가입" 탭에서 소속 학교 · 이름 · 아이디 · 비밀번호 · 이메일을 입력해 가입합니다.</li>
      <li>가입 후 아이디 · 비밀번호로 로그인하면, 우측 상단에 프로필 아이콘이 나타납니다.</li>
      <li>아이디나 비밀번호를 잊었다면 로그인 화면의 "아이디 / 비밀번호를 잊으셨나요?" 링크를 눌러 가입 시 등록한 이메일로 찾을 수 있습니다.</li>
    </ul>`},
  {title:"작품 관리 (상단 툴바)", html:`
    <ul>
      <li><b>새 작품</b>: 좌측 상단 문서 아이콘으로 새 작품을 만들고, 여러 작품을 탭으로 동시에 열어 작업할 수 있습니다.</li>
      <li><b>다른 작품 열기</b>: 상단 가운데 드롭다운에서 닫아둔 작품도 다시 열 수 있습니다. 옆의 아이콘으로 이름 변경 · 삭제도 가능합니다.</li>
      <li><b>저장</b>: 작업 중 자동 저장되며, 저장 아이콘(Ctrl+S)으로 즉시 저장할 수도 있습니다. 실행취소(Ctrl+Z) · 다시실행(Ctrl+Shift+Z)도 지원합니다.</li>
      <li><b>내보내기</b>: 기획서 · 대본 · 대사만 (.docx), <b>설정 (.pdf — 캐릭터 · 배경 · 사건을 한 파일로, 캐릭터 이미지 포함)</b>, 콘티 (.pdf / .jpg), 작품 전체 백업 파일(.story)을 받을 수 있습니다.</li>
      <li><b>불러오기</b>: 받아둔 .story 파일을 다시 열어 이어서 작업할 수 있습니다.</li>
      <li>휴대폰 등 좁은 화면에서는 새 작품 · 저장 · 불러오기 · 내보내기가 <b>더보기(⋮)</b> 버튼 안에 모여 있습니다.</li>
    </ul>`},
  {title:"창작 순서 (왼쪽 메뉴)", html:`
    <ul>
      <li><b>아이디어 수집</b>: 떠오르는 소재를 자유롭게 기록하고 태그로 분류합니다. 아이디어는 <b>작품별이 아니라 계정 전체에서 공유</b>되므로, 어느 작품에서든 모아둔 아이디어를 그대로 꺼내 쓸 수 있습니다(샘플 작품만 예외로 따로 관리됩니다).</li>
      <li><b>아이디어 탐색</b>: 주인공 유형 · 결핍 · 목표 · 세계관 · 갈등 · 결말 등 선택지를 골라가며 로그라인을 조립해 보고, 마음에 드는 결과를 아이디어로 저장합니다.</li>
      <li><b>기획서 작성</b>: 제목 · 장르 · 로그라인 · 시놉시스 등 작품의 전체 뼈대를 정리합니다.</li>
      <li><b>캐릭터 설정</b>: 인물을 MBTI · 에니어그램(스트레스 · 성장 방향 화살표 포함)으로 구체화하고, 역할과 <b>역할의 변화</b>, 인물의 변화 3단계(사건 전 / 중 / 이후), 외모 세부 항목, 인물 간 관계를 정리합니다. <b>프로필 사진</b>과 <b>캐릭터 이미지(시트)</b>를 등록할 수 있고, 시트는 이미지를 올리거나 앱 안에서 직접 그릴 수 있습니다.</li>
      <li><b>배경 설정</b>: 세계관(시대 · 장소 · 규칙 · 세력 · 금기 등)과 분위기를 정리하고, <b>용어사전</b>에 작품 고유 용어를 등록합니다.</li>
      <li><b>사건 설정</b>: 사건의 원인 · <b>갈등 엔진</b>(욕망 · 장애 · 대가 · 선택 · 변화) · 갈등의 3층위 · 기대와 결과의 간극 · 반전과 복선 · 연재 속 위치를 드롭다운(설명 포함)과 직접 입력으로 설계합니다. <b>새 사건</b>으로 사건을 여러 개 만들 수 있고, 오른쪽 위 숫자 탭으로 기획서와 다른 사건을 보면서 작성할 수 있습니다. 또한 <b>회차 일지</b>에 회차별 사건 · 파급효과 · 클리프행어를 기록합니다.</li>
      <li>캐릭터 · 배경 · 사건 화면에서는 <b>항목 추가</b>로 원하는 항목을 직접 만들어 쓸 수 있습니다.</li>
      <li>캐릭터 · 배경 · 사건 화면 오른쪽에서는 <b>기획서 미리보기</b>를 함께 볼 수 있고, 캐릭터 화면에서는 미리보기와 캐릭터 이미지를 탭으로 번갈아 볼 수 있습니다.</li>
      <li><b>플롯 생성</b>: 3막 구조 · 5막 구조 · 영웅의 여정 · 8단계 원형 구조 · 액자 구조 · 비선형 · 옴니버스 등 <b>여러 구조 중 하나를 골라</b> 단계별로 아이디어를 배치해 이야기 흐름을 짭니다.</li>
      <li><b>글쓰기</b>: 플롯에서 불러온 아이디어가 <b>섹션 블럭(상자)</b>이 되고, 그 안에 <b>칸 블럭</b>을 여러 개 만들어 지문과 대사를 씁니다. 블록은 끌어서 순서를 바꾸거나 상자 안팎으로 옮길 수 있습니다.</li>
      <li><b>콘티제작</b>: 글쓰기의 각 칸마다 이미지를 올리거나 직접 그려 콘티를 만듭니다. 그리기 도구는 <b>레이어 3장(스케치 · 채색 · 선)</b>, 펜 · 마커 · 연필, 지우개, 채우기, 확대/축소, 가이드선(3분할 · 격자 · 소실점 등), 필압을 지원하며 Ctrl+Z로 되돌릴 수 있습니다. [PNG 저장]으로 그림을 내 컴퓨터에 따로 받을 수도 있습니다.</li>
    </ul>`},
  {title:"스토리텔링 학습", html:`
    <ul>
      <li>창작이 막힐 때 참고할 수 있는 스토리텔링 이론 카드 모음입니다. 항목을 눌러 자세한 설명 · 표 · 예시를 볼 수 있습니다.</li>
    </ul>`},
  {title:"스토리텔링 실습", html:`
    <ul>
      <li>이론을 직접 써 보며 익히는 연습장입니다. 작성한 내용은 작품과 상관없이 내 계정에 자동 저장됩니다.</li>
      <li><b>빌드업 실습</b>(공포 · 코미디): <b>거꾸로 쌓기</b>(결말을 받고 앞의 비트만 쓰기, 긴장 곡선) · <b>3의 법칙</b>(확립 → 반복 → 깨기) · <b>순간 늘리기</b>(같은 순간을 1컷 · 3컷 · 7컷으로) · <b>장르 바꾸기</b>(같은 빌드업에 공포 · 코미디 결말) · <b>정보 통제 표</b>(독자와 인물이 아는 것 비교) 5가지 연습이 있습니다.</li>
      <li><b>클리셰 비틀기 실습</b>: <b>클리셰 지도</b>(장르의 인물 · 설정 · 전개 · 장면 · 대사, 단어/문법 구분) · <b>비틀기 감별</b>(실제 작품이 무엇을 · 누가 · 어떻게 · 그래서 중 어느 레버를 당겼는지 맞히기) · <b>네 레버 돌리기</b> · <b>비틀기 도구 6가지</b>(반전 · 역전 · 해체 · 재구성 · 대놓고 지적하기 · 장르 이식) · <b>비틀기 기획안</b>(쾌감 → 레버 하나 → 로그라인 → 3컷 콘티 → 스스로 점검) 5가지 연습이 있습니다.</li>
      <li><b>로맨스 글쓰기 실습</b>: 다섯 단계가 한 편으로 이어집니다. <b>장면 뽑기</b>(로맨스 클리셰 장면 30개 중 무작위) → <b>인물 · 사건 · 배경</b>(그 장면이 나올 수 있게 한 줄씩) → <b>장면 자리 정하기</b>(만남 · 끌림 · 흔들림 · 고백 · 맺음 5부 중) → <b>플롯 채우기</b>(장면과 붙은 칸부터 한 칸씩, 감정 온도 곡선) → <b>글쓰기</b>(A4 1~2장, 글자 수 표시). 스토리가이드의 설정 · 플롯 · 글쓰기를 실습용으로 줄인 것입니다.</li>
      <li><b>복선과 반전 실습</b>: <b>장치 감별</b>(복선 · 체호프의 총 · 레드헤링 · 맥거핀 구분) · <b>실패한 반전 진단</b>(실패 4유형 감별 + 고쳐 쓰기) · <b>반전 해부</b>(내가 본 작품의 반전을 심기 · 숨기기 · 거두기와 좋은 반전 체크리스트로) · <b>숨기기 다섯 가지</b>(같은 단서를 묻기 · 덮기 · 돌리기 · 겹치기 · 익히기로) · <b>반전 결말 이야기</b>(무작위로 뽑은 반전 결말에 맞춰 표면/진짜 두 겹 플롯을 짓고 복선 칸 표시, 설계표로 가져가기) · <b>반전 설계표</b>(반전 하나 + 복선 3개 P‑H‑P 표 + 실패 4유형 점검, 수업 과제 양식) 6가지 연습이 있습니다.</li>
      <li>연습마다 <b>자가 점검</b>이 자동으로 표시되고, [텍스트로 복사]로 작성 내용을 글로 옮길 수 있습니다. 넓은 화면에서는 <b>오른쪽에 그 연습의 예시</b>(공포 · 코미디 탭)가 함께 보입니다.</li>
      <li><b>과제 제출</b>: 교수님이 "스토리텔링 실습" 종류로 낸 과제에, 연습 화면 위쪽의 <b>[제출]</b>로 <b>지금 열려 있는 연습 하나</b>를 냅니다. 첨삭은 [피드백 보기]에서 확인합니다(작품과 무관한 연습이라 [내 작업물에 반영]은 없습니다).</li>
    </ul>`},
  {title:"샘플 데이터 (예시 작품)", html:`
    <ul>
      <li>아이디어부터 기획서 · 캐릭터 · 배경 · 사건 · 플롯 · 글쓰기까지 미리 채워둔 예시 작품입니다.</li>
      <li>"열기"를 누르면 새 작품 탭으로 추가되며, 원본은 그대로 남아 있어 여러 번 열 수 있습니다. 샘플의 아이디어는 내 계정 아이디어 목록과 섞이지 않습니다.</li>
    </ul>`},
  {title:"과제 제출과 피드백 (학생)", html:`
    <ul>
      <li>왼쪽 메뉴의 <b>[수업 코드 입력]</b>에서 교수님께 받은 6자리 수업 코드를 등록합니다(여러 수업 등록 가능). 잘못 등록한 수업은 같은 화면에서 [나가기]로 뺄 수 있습니다.</li>
      <li>수업을 여러 개 등록했다면, 상단 툴바의 드롭다운에서 <b>제출할 수업</b>을 먼저 고르세요.</li>
      <li>각 작성 화면(기획서 · 캐릭터 · 배경 · 사건 · 플롯 · 글쓰기 · 콘티) 상단의 <b>[제출]</b> 버튼으로 현재 내용을 제출합니다. 과제에 종류가 지정돼 있으면 <b>그 종류의 탭에서만</b> 목록에 보입니다.</li>
      <li>교수님이 아직 첨삭하지 않은 상태라면, 다시 제출할 때 <b>이전 제출물을 덮어씁니다</b>(같은 과제가 여러 개 쌓이지 않습니다).</li>
      <li>교수님이 피드백을 보내면 화면 오른쪽 위에 <b>알림</b>이 뜹니다. 알림을 누르면 바로 그 과제의 피드백 화면으로 이동하고, [─]로 접어 붉은 원 배지로 줄여둘 수 있습니다.</li>
      <li><b>[피드백 보기]</b>에서 항목별 첨삭 · 메모 · 교수님의 <b>평가(총평)</b>를 확인할 수 있습니다. 메모는 색깔별로 본문의 해당 부분과 짝지어 표시됩니다.</li>
      <li>"반영" 버튼을 누르면 첨삭 내용이 내 작업물에 채워지고, 교수님 메모는 별도 카드로 표시됩니다(필요 없으면 카드의 ✕로 삭제 가능).</li>
      <li>콘티 과제는 교수님이 그림 위에 직접 그려 피드백을 주며, 원본과 피드백 그림을 나란히 비교해 볼 수 있습니다.</li>
    </ul>`},
  {title:"교수 계정 기능", html:`
    <ul>
      <li><b>수업 관리</b>: [수업 만들기]로 과목별 수업을 만들면 6자리 <b>등록 코드</b>가 자동으로 발급됩니다. 학생이 그 코드를 입력하면 해당 수업 수강생이 됩니다. "코드 크게 보기"로 강의실에서 바로 띄워 보여줄 수 있습니다.</li>
      <li>수업 이름 외에 학교이름 · 분반 · 요일 · 시간도 함께 기록할 수 있고, 목록에서 <b>손잡이를 끌어 수업 순서</b>를 바꿀 수 있습니다.</li>
      <li>화면 위쪽의 <b>[전체 학생 명단]</b>에서 내 수업에 등록한 전체 학생을, <b>[수업 미지정 과제]</b>에서 특정 수업에 묶이지 않은 과제를 볼 수 있습니다.</li>
      <li><b>과제 관리(메뉴)</b>: 왼쪽 [교수] → <b>[과제 관리]</b>는 과제 폴더를 중심으로 봅니다. 과제명·종류가 같은 폴더를 한 묶음으로, 그 아래 분반 폴더가 한 줄씩 나옵니다. 줄을 누르면 그 분반의 제출함이 열리고, 과제 줄의 <b>＋ 분반</b>을 누르면 같은 과제명·종류·배점·제출기한의 폴더가 그 분반에 <b>따로</b> 생깁니다. 줄 오른쪽 <b>[기한]</b>은 그 분반 폴더의 마감일·시간만, 과제 줄의 <b>[수정]</b>은 과제명·종류·배점을 바꿉니다. 줄 앞 <b>체크박스</b>로 여러 폴더를 고르면 위쪽 막대에서 <b>기한 변경 · 제출 열기 · 제출 닫기</b>를 한 번에 할 수 있습니다. 위쪽 <b>[학생별]</b> 탭으로 바꾸면 학생마다 낸 과제를 과제 폴더·차수별로 모아 봅니다(제출 시각·기한 후 제출 여부·점수·확인/첨삭 상태). 분반 선택과 이름·학번 검색으로 거를 수 있고, 제출물을 누르면 첨삭 화면이 열립니다. 학생 이름 줄 오른쪽 <b>[과제 다운로드]</b>를 누르면 그 학생이 낸 과제(재제출 차수 전부)를 과제별 폴더로 나눠 zip 하나로 내려받습니다(차수마다 PDF, 콘티·파일 과제는 올린 파일 원본도 함께).</li>
      <li><b>과제 관리</b>: 각 수업 안에서 과제를 등록합니다. 등록 화면의 <b>[만들 수업]</b>에서 여러 분반을 체크하면 같은 과제가 분반마다 <b>따로</b> 하나씩 만들어집니다(제출함·마감·설정 변경은 분반별로 따로). 과제마다 <b>종류(기획서 · 캐릭터 · 배경 · 사건 · 플롯 · 글쓰기 · 콘티 · 파일 제출)</b>와 제출기한(날짜, [시간 지정]을 켜면 24시간 · 10분 단위 시각까지 · 켜지 않으면 그날 23:59)을 지정할 수 있고, 등록 후에도 [과제 설정 변경]으로 수정할 수 있습니다.</li>
      <li><b>과제 목록</b>과 <b>제출함</b>은 1분마다 저절로 다시 불러옵니다(오른쪽 위 <b>[자동]</b> 체크를 끄면 멈춥니다). 바로 확인하고 싶을 때는 <b>[새로고침]</b>을 누르세요.</li>
      <li><b>파일 제출</b> 과제: 작품 내용과 상관없이 학생이 <b>jpg · png · clip</b> 파일만 냅니다(파일당 용량 제한은 관리자 설정값 · 기본 1.5MB, 한 번에 10개까지). 학생은 왼쪽 <b>[파일 과제]</b> 탭에서 내고, 제출함에서 jpg · png는 바로 보이며 <b>[피드백 그리기]</b>를 눌렀을 때만 그림 위에 첨삭할 수 있습니다. clip 파일은 내려받아 확인합니다.</li>
      <li>학생이 제출하면 화면 오른쪽 위에 <b>알림</b>이 뜹니다. 제출함에서 <b>[과제 확인]</b>만 눌러 읽었다는 표시를 남기거나, 제출물을 열어 항목별로 첨삭 · 메모를 달 수 있습니다.</li>
      <li>첨삭 화면 맨 아래에 <b>평가(총평)</b> 입력칸이 있고, <b>[피드백 전달]</b>을 누르면 학생에게 알림이 가며 자동으로 제출함으로 돌아옵니다.</li>
      <li>콘티 과제는 제출된 그림을 크게 열어 <b>그 위에 직접 그려</b> 피드백을 줄 수 있습니다(학생 원본은 지워지지 않습니다).</li>
      <li>과제 폴더에서 제출물 전체를 <b>학생별 PDF로 묶어(zip) 내려받기</b>도 가능합니다. 다시 낸 과제가 있으면 받기 전에 <b>최종 제출물만</b>(기본) 받을지 <b>이전 제출물도 함께</b> 받을지 고릅니다.</li>
    </ul>`},
  {title:"관리자 계정 기능", html:`
    <ul>
      <li><b>회원 관리 · 서버 초기화</b>: 전체 회원(학생 · 교수) 목록 관리와 서버 데이터 초기화를 수행합니다.</li>
    </ul>`},
  {title:"계정 설정", html:`
    <ul>
      <li>우측 상단 프로필 아이콘을 누르면 <b>개인정보 수정 · 비밀번호 변경 · 로그아웃</b> 메뉴가 나옵니다.</li>
      <li><b>개인정보 수정</b>에서 소속 학교 · 이름 · 이메일을 수정할 수 있습니다.</li>
      <li><b>비밀번호 변경</b>에서 "비밀번호 변경 메일 보내기"를 누르면 가입 이메일로 변경 링크가 발송됩니다.</li>
      <li><b>수업 코드 입력</b>은 왼쪽 메뉴 맨 아래에 있습니다. 학생은 여기서 강의 코드를 등록하거나 등록된 수업에서 나갈 수 있고, 교수는 [수업 관리]에서 각 수업의 코드를 확인합니다.</li>
    </ul>`},
  {title:"데이터 보관 안내", html:`
    <ul>
      <li>로그인 상태에서는 작성 내용이 서버와 이 브라우저에 함께 저장됩니다.</li>
      <li>서버 용량 관리를 위해 매년 3월 1일과 9월 1일이 되면 계정 정보를 제외한 서버 저장 데이터(작품 데이터·과제·제출물 등)가 모두 초기화됩니다(브라우저에 저장된 내용은 그대로 유지).</li>
      <li>중요한 작품은 [내보내기 → 작품 파일(.story)]로 주기적으로 백업해두는 것을 권장합니다.</li>
    </ul>`},
];
function openUsageGuide(){
  const overlay=document.createElement("div"); overlay.className="plot-modal-overlay center-content";
  overlay.onclick=e=>{ if(e.target===overlay) document.body.removeChild(overlay); };
  const box=document.createElement("div"); box.className="plot-modal guide-modal";
  const top=document.createElement("div"); top.className="plot-picker-top";
  const ttl=document.createElement("span"); ttl.className="plot-picker-title"; ttl.textContent="사용법";
  top.append(ttl, iconBtn(ICONS.close,"닫기",()=>document.body.removeChild(overlay)));
  box.appendChild(top);
  const body=document.createElement("div"); body.className="guide-modal-body";
  body.innerHTML=GUIDE_SECTIONS.map(sec=>
    `<details class="guide-section"${sec.open?" open":""}>
       <summary>${esc(sec.title)}</summary>
       <div class="guide-section-body">${sec.html}</div>
     </details>`).join("");
  box.appendChild(body);
  overlay.appendChild(box); document.body.appendChild(overlay);
}
document.getElementById("usageGuideLink").onclick=e=>{ e.preventDefault(); openUsageGuide(); };

/* 왼쪽 메뉴 접기/펼치기 버튼 + 저장된 접힘 상태 적용
   모바일(폭 768px 이하)에서는 같은 버튼이 햄버거 메뉴로 동작 — 데스크톱의
   sb-collapsed 저장 상태와는 별개로 mobile-nav-open 클래스만 그때그때 토글한다 */
const MOBILE_NAV_MQ = window.matchMedia("(max-width:768px)");
document.getElementById("sbToggleBtn").onclick=()=>{
  if(MOBILE_NAV_MQ.matches){ document.body.classList.toggle("mobile-nav-open"); return; }
  UICOL.sb=!UICOL.sb; saveUiCollapse(); applyUiCollapse();
};
document.getElementById("mobileNavBackdrop").onclick=()=>{ document.body.classList.remove("mobile-nav-open"); };
applyUiCollapse();
/* 상단바 실제 높이를 재서 --topbar-h에 반영 — 사이드바·접기 버튼이 툴바에 딱 붙도록 */
(function syncTopbarHeight(){
  const tb=document.querySelector(".topbar");
  if(tb) document.documentElement.style.setProperty("--topbar-h", tb.offsetHeight+"px");
})();

/* 초기 렌더 */
refreshProjSelect();
refreshAdminTabVisibility();
render();
