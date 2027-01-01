// 候選人頁：candidate.html?city=縣市&office=mayor|councilor&name=姓名
// 以「縣市＋職務＋姓名」對應合併後的候選人卡片（與 groupCandidateRecords 的去重規則相同）。
const params=new URLSearchParams(location.search);
const city=params.get('city')||'',office=params.get('office')==='councilor'?'councilor':'mayor',candidateName=params.get('name')||'';
const OFFICE_LABEL={mayor:'縣市長',councilor:'縣市議員'};
// 縣轄市長的 officeKey 和縣市長一樣是 mayor（同一個列表頁），但職務名稱不同，
// 標題與說明一律用資料本身的 office，不要用 officeKey 反推。
const officeName=record=>record&&record.office?record.office:OFFICE_LABEL[office];
// 選舉分頁列：依職務標示所屬的候選人列表。
document.querySelector(`#electionTabs a[href="${office==='councilor'?'councilors':'mayors'}.html"]`)?.setAttribute('aria-current','true');
const escapeHtml=value=>String(value??'').replace(/[&<>'"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[char]));
const listPage=key=>`${key==='councilor'?'councilors':'mayors'}.html?city=${encodeURIComponent(city)}`;

function renderContext(){
  context.innerHTML=city?`<a href="${regionUrl(city)}">← ${escapeHtml(city)}地方頁：文化預算、統計與全部候選人</a><a href="${listPage(office)}">${escapeHtml(city)}全部${OFFICE_LABEL[office]}候選人政見</a>`:'';
}

Promise.all([loadCandidateDataset({districts:office==='councilor',ballots:true,elected:true}),fetch('data/party_colors.json').then(response=>response.ok?response.json():{}).catch(()=>({}))]).then(([data,colors])=>{
  window.PARTY_COLOR_MAP=colors.parties||{};
  const inCity=groupCandidateRecords(data.records.filter(record=>record.city===city),(data.shared_policy_groups||[]).filter(policy=>policy.city===city));
  const sameOffice=inCity.filter(record=>officeKey(record.office)===office);
  const target=sameOffice.find(record=>record.candidate===candidateName);
  renderContext();
  if(!target){
    document.title='找不到候選人｜文化治理觀察站';
    kicker.textContent=city?`${city} / ${OFFICE_LABEL[office]}`:'';
    title.textContent='找不到這位候選人';
    card.innerHTML='<p class="empty">本站目前沒有這位候選人的 2026 競選文化政見，可能尚未收錄，或姓名已更正。可從上方連結查看該縣市的所有候選人。</p>';
  }else{
    document.title=`${target.candidate}｜${city}${officeName(target)}候選人文化政見｜文化治理觀察站`;
    kicker.textContent=`${city}${target.district?` ${districtLabel(target)}`:''} / ${officeName(target)}候選人`;
    title.textContent=target.candidate;
    party.innerHTML=`<i></i>${escapeHtml(target.party||'政黨待確認')}`;
    ballot.innerHTML=`${electedBadge(target)}${ballotBadge(target)}${electedSource(target)}${ballotSource(target)}`;
    const color=PARTY_COLOR_MAP[target.party]?.color;
    if(color)document.documentElement.style.setProperty('--party',color);
    card.innerHTML=renderCandidateDetail(target,{openShared:true});
  }
  const rest=sameOffice.filter(record=>record!==target).sort((a,b)=>a.candidate.localeCompare(b.candidate,'zh-Hant'));
  if(rest.length){
    // 縣市長與縣轄市長共用同一個列表頁，但不是同一場選舉，這裡要分開列。
    const chip=record=>`<a class="candidate-chip" href="${escapeHtml(candidateUrl(record))}">${escapeHtml(record.candidate)}${record.elected?'<span class="chip-elected">當選</span>':''}<small>${escapeHtml(record.party||'')}</small></a>`;
    const current=target?officeName(target):OFFICE_LABEL[office];
    const offices=[...new Set([current,...rest.map(officeName)])].map(name=>[name,rest.filter(record=>officeName(record)===name)]).filter(([,list])=>list.length);
    const heading=name=>`${city}${name===current&&target?'其他':''}${name}候選人`;
    othersTitle.textContent=heading(offices[0][0]);
    othersList.innerHTML=offices[0][1].map(chip).join('');
    othersList.insertAdjacentHTML('afterend',offices.slice(1).map(([name,list])=>`<h3 class="candidate-others-office">${escapeHtml(heading(name))}</h3><div class="candidate-chips">${list.map(chip).join('')}</div>`).join(''));
    others.hidden=false;
  }
}).catch(()=>{card.innerHTML='<p class="empty">資料載入失敗，請稍後再試。</p>'});
