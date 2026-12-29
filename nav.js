const menuToggle=document.querySelector('.menu-toggle'),siteMenu=document.getElementById('site-menu');
if(menuToggle&&siteMenu){
  const closeMenu=()=>{menuToggle.setAttribute('aria-expanded','false');siteMenu.classList.remove('open')};
  menuToggle.addEventListener('click',()=>{const open=menuToggle.getAttribute('aria-expanded')!=='true';menuToggle.setAttribute('aria-expanded',String(open));siteMenu.classList.toggle('open',open)});
  siteMenu.querySelectorAll('a').forEach(link=>link.addEventListener('click',closeMenu));
  document.addEventListener('keydown',event=>{if(event.key==='Escape')closeMenu()});
}
// 手機版選舉分頁列可橫向滑動，載入時把目前頁捲進可見範圍（候選人頁由 candidate.js 標示後才有目前頁）。
window.addEventListener('load',()=>{const tabs=document.querySelector('.h4-tabs'),current=tabs?.querySelector('[aria-current]');if(current)tabs.scrollLeft=current.offsetLeft-tabs.offsetLeft-(tabs.clientWidth-current.offsetWidth)/2});
const currentPage=location.pathname.split('/').pop()||'index.html';
siteMenu?.querySelectorAll('a').forEach(link=>{if(link.getAttribute('href')===currentPage)link.setAttribute('aria-current','page')});
// 「候選人文化政見」子選單：點按鈕展開，點外面或按 Esc 收起；目前頁在子選單內（含候選人頁）時標示整組。
document.querySelectorAll('.nav-group').forEach(group=>{
  const toggle=group.querySelector('.nav-group-toggle');
  const close=()=>toggle.setAttribute('aria-expanded','false');
  toggle.addEventListener('click',event=>{event.stopPropagation();toggle.setAttribute('aria-expanded',String(toggle.getAttribute('aria-expanded')!=='true'))});
  document.addEventListener('click',event=>{if(!group.contains(event.target))close()});
  document.addEventListener('keydown',event=>{if(event.key==='Escape')close()});
  if(group.querySelector('a[aria-current="page"]')||currentPage==='candidate.html')group.classList.add('is-current');
});
// 錯誤回報：Google 表單，從卡片帶入資料 ID、頁面網址與資料名稱。
const REPORT_FORM_URL='https://docs.google.com/forms/d/e/1FAIpQLSfK1HIeywCxHnlY_4U8m_SOT2or1siO69ZsiN9I-dOIdUsOHw/viewform';
window.reportUrl=(ids,name)=>{
  const params=new URLSearchParams({usp:'pp_url'});
  const idText=[].concat(ids||[]).filter(Boolean).join(', ');
  if(idText)params.set('entry.1936902863',idText);
  params.set('entry.747551258',location.href);
  if(name)params.set('entry.216136148',name);
  return `${REPORT_FORM_URL}?${params}`;
};
window.reportLink=(ids,name)=>`<a class="report-link" href="${reportUrl(ids,name).replace(/&/g,'&amp;')}" target="_blank" rel="noopener">回報錯誤</a>`;
document.querySelector('footer > p:last-child')?.insertAdjacentHTML('beforeend',` · <a href="${reportUrl().replace(/&/g,'&amp;')}" target="_blank" rel="noopener">意見回報</a>`);
// 「回到頁首」只捲到本頁最上方，不改網址；index.html 已有連結，其他頁在這裡補上。
document.querySelector('.h4 footer')?.insertAdjacentHTML('beforeend','<a href="#main" data-to-top>回到頁首 ↑</a>');
document.querySelector('[data-to-top]')?.addEventListener('click',event=>{event.preventDefault();scrollTo(0,0);document.getElementById('main')?.focus({preventScroll:true})});
// 中文依詞換行：瀏覽器會把「公開資料」從中間拆開，這裡在詞與詞之間插入 <wbr>，配合樣式 .by-phrase 只在這些位置換行。
// 不支援 Intl.Segmenter 的瀏覽器維持原樣；表格、圖表與表單不處理。
(()=>{
  const main=document.querySelector('main');
  if(!main||!window.Intl?.Segmenter)return;
  const BLOCK='p,li,dd,small,summary,figcaption,h1,h2,h3,h4,.major span,.sources,.cd-argument',SKIP='svg,table,script,style,select,button,textarea';
  const segmenter=new Intl.Segmenter('zh-Hant',{granularity:'word'}),HAN=/\p{Script=Han}/u;
  // 介詞、連接詞和數字跟著後面的詞；其他單字（的、圖、者…）跟著前面的詞，不單獨落在行首。
  const TO_NEXT=/^([與及和或並而在從由將以為把被對向於依按各每第該本此不未無很更最也都就可再又只若如因但]|\d[\d,.]*)$/u;
  const canBreak=(before,after)=>!(after==='為'&&/^\p{Script=Han}$/u.test(before))&&(HAN.test(before)||HAN.test(after))&&!TO_NEXT.test(before)&&(!/^\p{Script=Han}$/u.test(after)||TO_NEXT.test(after));
  const phrase=block=>{
    block.querySelectorAll('wbr.ph').forEach(mark=>{if(mark.parentElement.closest(BLOCK)===block)mark.remove()});
    block.normalize();
    const walker=document.createTreeWalker(block,NodeFilter.SHOW_TEXT),nodes=[];
    let text='';
    while(walker.nextNode()){
      const node=walker.currentNode,parent=node.parentElement;
      if(parent.closest(BLOCK)!==block||parent.closest(SKIP))continue;
      nodes.push([node,text.length]);text+=node.data;
    }
    if(text.length<8||!HAN.test(text))return;
    const words=[...segmenter.segment(text)],breaks=[];
    for(let i=1;i<words.length;i++)if(words[i-1].isWordLike&&words[i].isWordLike&&canBreak(words[i-1].segment,words[i].segment))breaks.push(words[i].index);
    for(const [node,start] of nodes){
      const end=start+node.length;
      for(const at of breaks.filter(at=>at>=start&&at<end).reverse()){
        const mark=document.createElement('wbr');mark.className='ph';
        (at===start?node:node.splitText(at-start)).before(mark);
      }
    }
    block.classList.add('by-phrase');
  };
  const run=blocks=>{
    observer.disconnect();
    for(const block of blocks)if(block.isConnected&&!block.closest(SKIP))phrase(block);
    observer.observe(main,{childList:true,subtree:true});
  };
  const observer=new MutationObserver(records=>{
    const blocks=new Set();
    for(const {target,addedNodes} of records){
      const own=target.closest?.(BLOCK);
      if(own)blocks.add(own);
      for(const node of addedNodes)if(node.nodeType===1){if(node.matches(BLOCK))blocks.add(node);node.querySelectorAll(BLOCK).forEach(block=>blocks.add(block))}
    }
    run(blocks);
  });
  run(main.querySelectorAll(BLOCK));
})();
// 匿名流量統計：只在正式站與公測站送出，沒有 Cookie 與訪客 ID，失敗不影響頁面。
// 在網址加 ?no_track=1 可讓這個瀏覽器不再計入（管理者自用），?no_track=0 恢復。
(()=>{
  try{
    const path=location.pathname,host=location.hostname;
    const enabled=host==='culturalpolicywatch.tw'||(host==='daniel9202.github.io'&&path.startsWith('/culture-governance-observer-beta/'));
    if(!enabled||!navigator.sendBeacon||navigator.globalPrivacyControl||navigator.doNotTrack==='1')return;
    const query=new URLSearchParams(location.search);
    const flag=query.get('no_track');
    try{
      if(flag==='1')localStorage.setItem('cpw_no_track','1');
      if(flag==='0')localStorage.removeItem('cpw_no_track');
      if(localStorage.getItem('cpw_no_track'))return;
    }catch{}
    const send=()=>{
      let seen=false;
      try{seen=sessionStorage.getItem('cpw_seen')==='1';sessionStorage.setItem('cpw_seen','1')}catch{}
      let sameSite=false;
      try{sameSite=!!document.referrer&&new URL(document.referrer).host===location.host}catch{}
      const pick=(...keys)=>Object.fromEntries(keys.filter(key=>query.has(key)).map(key=>[key,query.get(key)]));
      navigator.sendBeacon('https://collect.culturalpolicywatch.tw/collect',JSON.stringify({
        p:path,
        q:pick('city','office','name'),
        r:document.referrer,
        u:{s:query.get('utm_source')||'',m:query.get('utm_medium')||'',c:query.get('utm_campaign')||''},
        e:!seen&&!sameSite?1:0,
      }));
    };
    if(document.prerendering)document.addEventListener('prerenderingchange',send,{once:true});else send();
  }catch{}
})();
