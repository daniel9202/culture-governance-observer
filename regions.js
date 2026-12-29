const escapeHtml=value=>String(value??'').replace(/[&<>'"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[char]));
Promise.all([loadCandidateDataset(),...['governments','local_cultural_issues','civic_policy_calls','region_metrics'].map(x=>fetch('data/'+x+'.json').then(r=>r.json()))]).then(([p,g,i,c,m])=>{
  const available=new Set([p,g,i,c,m].flatMap(x=>x.records.map(r=>r.city)));
  const cities=CITY_ORDER.filter(city=>available.has(city));
  cities.forEach(city=>regionCity.append(new Option(city,city)));
  regionCity.addEventListener('change',()=>{if(regionCity.value)location.href=regionUrl(regionCity.value)});
  regions.innerHTML=cities.map(city=>{
    const mine=x=>x.city===city,rows=p.records.filter(mine),issues=i.records.filter(mine).length,calls=c.records.filter(mine).length,stats=m.records.find(mine);
    const cell=(label,value,unit)=>`<div><dt>${label}</dt><dd>${escapeHtml(value?.toLocaleString('zh-TW')??'—')}<small>${unit}</small></dd></div>`;
    const more=[issues&&`地區文化議題 ${issues} 筆`,calls&&`民間訴求 ${calls} 筆`].filter(Boolean).join('、');
    return `<article class="card region-card"><h3>${escapeHtml(city)}</h3><dl class="cd-stats">${cell('藝文活動',stats?.arts_events_total,'個')}${cell('展演場地',stats?.cultural_venues_total,'處')}${cell('有政見的候選人',new Set(rows.map(x=>x.candidate)).size,'位')}${cell('收錄政見',rows.length,'筆')}</dl>${more?`<p class="region-more">另有${more}</p>`:''}<div class="source-row"><a href="${regionUrl(city)}" aria-label="查看${escapeHtml(city)}儀表板">查看儀表板 →</a></div></article>`;
  }).join('');
}).catch(()=>{regions.innerHTML='<p class="empty">資料載入失敗，請稍後再試。</p>'});
