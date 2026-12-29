const isCouncilor=record=>String(record.office).includes('議員');
const inScope=document.body.dataset.officeScope==='councilor'?isCouncilor:record=>!isCouncilor(record);
const uniq=a=>[...new Set(a.filter(Boolean))].sort((x,y)=>String(x).localeCompare(String(y),'zh-Hant'));
const options=(id,values,label=value=>value)=>{const el=document.getElementById(id);values.forEach(value=>{const option=document.createElement('option');option.value=value;option.textContent=label(value);el.append(option)})};
let platforms=[],incumbents=new Map;
// 同縣市（議員為同選區）內當選人排前面
const compareElected=(a,b)=>(typeof cityRank==='function'?cityRank(a.city)-cityRank(b.city):0)||(a.district&&b.district?districtNumber(a.district)-districtNumber(b.district):0)||Number(Boolean(b.elected))-Number(Boolean(a.elected));
const isCouncilorPage=document.body.dataset.officeScope==='councilor';
const districtFilter=document.getElementById('districtFilter');
// 選區選單只列已選縣市內、已收錄候選人所在的選區；未選縣市時停用。
function fillDistricts(selected=''){
  if(!districtFilter)return;
  const city=cityFilter.value;
  districtFilter.length=1;
  const districts=city?uniq(platforms.filter(x=>x.city===city).map(x=>x.district)).sort((a,b)=>districtNumber(a)-districtNumber(b)):[];
  options('districtFilter',districts,district=>districtFullLabel({city,district}));
  districtFilter.disabled=!districts.length;
  districtFilter.value=districts.includes(selected)?selected:'';
}
// 當選人收錄比例：分母是中選會名單上的當選人（依目前的縣市、選區篩選），分子是其中已收錄本屆競選文化政見的人。
// 雲林縣、花蓮縣驗票中，名單暫不收，另行說明。
const electedOffices=isCouncilorPage?['縣市議員']:['縣市長','縣轄市長'];
function renderCoverage(city,district){
  const box=document.getElementById('electedCoverage');
  if(!electionLoaded()){box.hidden=true;return}
  const pending=ELECTION_PENDING_CITIES.filter(name=>!city||name===city);
  if(city&&pending.length){box.hidden=false;box.textContent=`${city}驗票中，當選人待中選會公告後標示。`;return}
  const winners=electedList().filter(row=>electedOffices.includes(row.office)&&(!city||row.city===city)&&(!district||row.district===district));
  const recorded=platforms.filter(x=>x.elected&&(!city||x.city===city)&&(!district||x.district===district)).length;
  const share=winners.length?Math.round(recorded/winners.length*100):0;
  box.hidden=!winners.length;
  const parts=isCouncilorPage?'':`（${electedOffices.map(name=>`${name} ${winners.filter(row=>row.office===name).length}`).join('、')}）`;
  box.innerHTML=`<strong>當選人 ${winners.length} 位</strong>${parts}，已收錄文化政見 <strong>${recorded} 位（${share}%）</strong>${pending.length?`<span>雲林縣、花蓮縣驗票中，未列入。</span>`:''}<span>當選名單依中選會開票結果，尚待正式公告。</span>`;
}
// 手機一次列 20 位，其餘按「顯示更多」；已展開的數量記在瀏覽紀錄，從候選人頁返回時不會縮回去。
const PAGE=20,phoneList=matchMedia('(max-width:720px)');
let shown=history.state?.shown||PAGE;
const more=Object.assign(document.createElement('button'),{type:'button',className:'cards-more',hidden:true});
cards.after(more);
const saveShown=()=>history.replaceState({...history.state,shown},'');
more.addEventListener('click',()=>{const from=shown;shown+=PAGE;saveShown();render();cards.children[from]?.focus({preventScroll:true})});
phoneList.addEventListener('change',()=>render());
// 篩選條件改變時從頭列起
const refilter=()=>{shown=PAGE;saveShown();render()};
function render(){
  const city=cityFilter.value,party=partyFilter.value,topic=topicFilter.value,district=districtFilter?.value||'',onlyElected=electedFilter.checked,name=nameFilter.value.trim();
  const rows=platforms.filter(x=>(!city||x.city===city)&&(!district||x.district===district)&&(!party||x.party===party)&&(!topic||recordTopicCategories(x).includes(topic))&&(!onlyElected||x.elected)&&(!name||x.candidate.includes(name)));
  count.textContent=`共 ${rows.length} 位${onlyElected?'當選人':'候選人'}`;
  renderCoverage(city,district);
  if(isCouncilorPage){
    const note=document.getElementById('incumbentNote')||count.insertAdjacentElement('afterend',Object.assign(document.createElement('p'),{id:'incumbentNote',className:'incumbent-note'}));
    note.innerHTML=incumbentLink(city?(incumbents.get(city)||new Set).size:[...incumbents.values()].reduce((sum,names)=>sum+names.size,0),city);
  }
  // 縣市長、議員列表都用精簡卡（2026-10-30），完整內容在候選人頁。
  const visible=phoneList.matches?rows.slice(0,shown):rows,rest=rows.length-visible.length;
  cards.innerHTML=visible.map(x=>renderCandidateCompact(x)).join('');
  more.hidden=!rest;
  more.textContent=`再顯示 ${Math.min(PAGE,rest)} 位（還有 ${rest} 位）`;
  if(!rows.length)empty.querySelector('strong').textContent=platforms.length?'沒有符合條件的候選人':'資料持續蒐集中';
  empty.hidden=rows.length>0;
}
Promise.all([loadCandidateDataset({districts:isCouncilorPage,ballots:true,elected:true}),fetch('data/party_colors.json').then(response=>response.ok?response.json():{}).catch(()=>({}))]).then(([data,colors])=>{
  window.PARTY_COLOR_MAP=colors.parties||{};
  platforms=groupCandidateRecords(data.records.filter(inScope),data.shared_policy_groups||[]).filter(inScope).sort((a,b)=>compareElected(a,b)||compareCandidates(a,b));
  incumbents=incumbentNamesByCity(data.incumbent_records||[]);
  options('cityFilter',uniq(platforms.map(x=>x.city)).sort((a,b)=>cityRank(a)-cityRank(b)));
  options('partyFilter',uniq(platforms.map(x=>x.party)));
  options('topicFilter',uniq(platforms.flatMap(recordTopicCategories)).sort((a,b)=>topicCategoryRank(a)-topicCategoryRank(b)));
  const params=new URLSearchParams(location.search),requestedCity=params.get('city');
  if(requestedCity&&platforms.some(record=>record.city===requestedCity))cityFilter.value=requestedCity;
  fillDistricts(params.get('district')||'');
  if(electionLoaded()){electedToggle.hidden=false;electedFilter.checked=params.get('elected')==='1'}
  cityFilter.addEventListener('change',()=>{fillDistricts();refilter()});
  ['districtFilter','partyFilter','topicFilter','electedFilter'].forEach(id=>document.getElementById(id)?.addEventListener('change',refilter));
  nameFilter.addEventListener('input',refilter);
  render();
}).catch(()=>{count.textContent='資料載入失敗，請稍後再試。'});
