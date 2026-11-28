(async () => {
  'use strict';
  await window.LAB_READY;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const nl=s=>esc(s).replace(/\n/g,'<br>');
  const has=s=>typeof s==='string'&&!!s.trim();
  const safeURL=s=>/^(https?:\/\/|mailto:|tel:|data:image\/(png|jpeg|webp);base64,|assets\/|media\/)/i.test(String(s))?esc(String(s).startsWith('media/')&&window.LAB_MEDIA_BASE?window.LAB_MEDIA_BASE+s:s):'';
  let d=window.LAB_DATA,isDraft=!!window.LAB_PREVIEW_ORIGIN;
  const previewMode=new URLSearchParams(location.search).get('preview');
  if(previewMode==='1'||previewMode==='recovered'){
    try{
      const draft=previewMode==='1'&&parent!==window&&parent.getLabDraft
        ? parent.getLabDraft()
        : JSON.parse(localStorage.getItem(previewMode==='1'?'cgbl-draft-v1':'cgbl-recovered-draft'));
      if(draft){d=draft;isDraft=true;}
    }catch(_){}
  }
  d=window.LAB_MODEL.normalize(d);
  const page=document.body.dataset.page,c=d.copy.common,p=d.copy[page],visible=(group,key)=>d.sections[group]?.[key]!==false;
  const path=key=>'copy.'+page+'.'+key,common=key=>'copy.common.'+key;
  const attr=key=>key?` data-edit-path="${esc(key)}"`:'';
  const txt=(tag,value,cl='',key='')=>has(value)?`<${tag}${cl?` class="${cl}"`:''}${attr(key)}>${nl(value)}</${tag}>`:'';
  const cp=(tag,key,cl='')=>txt(tag,p[key],cl,path(key));
  const cc=(tag,key,cl='')=>txt(tag,c[key],cl,common(key));
  const link=(url,hash='')=>{const query=new URLSearchParams();if(isDraft)query.set('preview',previewMode);if(location.origin==='https://eyessunny0910.github.io')query.set('v',document.documentElement.dataset.build||'flexible');return url+(query.size?'?'+query:'')+hash;};
  const arrow='<span aria-hidden="true">↗</span>';
  const plant='<svg viewBox="0 0 44 44" fill="none" aria-hidden="true"><path d="M22 39V17m0 12C9 30 7 17 7 17s16-1 15 12Zm0-11C22 5 37 6 37 6s1 14-15 12Z" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const image=(src,alt='',cl='',loading='lazy',key='')=>safeURL(src)?`<img class="${cl}" src="${safeURL(src)}" alt="${esc(alt)}" loading="${loading}" decoding="async"${attr(key)}>`:'';
  const button=(label,url,cl='',key='',extra=arrow)=>has(label)?`<a class="${cl}" href="${url}"${attr(key)}>${nl(label)} ${extra}</a>`:'';
  const personHeading=()=>has(d.professor.name)||has(d.professor.title)?`<h2>${txt('span',d.professor.name,'person-name','professor.name')} ${txt('span',d.professor.title,'person-title','professor.title')}</h2>`:'';
  const tags=(arr,key)=>arr.filter(has).map(t=>txt('span',t,'tag',key)).join('');
  const top=(eyebrow,title,extra='',eyebrowPath='',titlePath='',cl='section-top')=>has(eyebrow)||has(title)||extra?`<div class="${cl}"><div>${txt('p',eyebrow,'eyebrow',eyebrowPath)}${txt('h2',title,'',titlePath)}</div>${extra}</div>`:'';
  const pageTop=()=>visible(page,'heading')&&(has(p.eyebrow)||has(p.title)||has(p.description)||(page==='contact'&&has(d.contact.message)))?`<section class="page-heading ${page==='professor'?'professor-heading':''}"><div class="container">${cp('p','eyebrow','eyebrow')}${cp('h1','title')}${page==='contact'?txt('p',d.contact.message,'','contact.message'):cp('p','description')}</div></section>`:'';
  const email=cl=>has(d.contact.email)?`<a class="${cl||''}" href="mailto:${esc(d.contact.email)}"${attr('contact.email')}>${esc(d.contact.email)} ${cl?arrow:''}</a>`:'';
  const phone=cl=>has(d.contact.phone)?`<a class="${cl||''}" href="tel:${esc(d.contact.phone)}"${attr('contact.phone')}>${esc(d.contact.phone)}</a>`:'';
  const cropStrip=()=>d.crops.some(r=>has(r.name)||has(r.latin))?`<div class="crop-strip">${d.crops.map((r,i)=>has(r.name)||has(r.latin)?`<div><span class="index">${String(i+1).padStart(2,'0')}</span>${txt('strong',r.name,'',`crops.${i}.name`)}${txt('em',r.latin,'',`crops.${i}.latin`)}</div>`:'').join('')}${cc('span','cropLabel','crop-caption')}</div>`:'';
  const contactBand=()=>visible(page,'contact')&&(has(c.contactTitle)||has(c.contactEyebrow)||has(d.contact.message)||has(d.contact.email))?`<section class="contact-band ${!has(c.contactTitle)&&!has(c.contactEyebrow)?'contact-band-compact':''}"><div class="container">${has(c.contactTitle)||has(c.contactEyebrow)?`<div>${cc('p','contactEyebrow','eyebrow')}${cc('h2','contactTitle')}</div>`:''}<div>${txt('p',d.contact.message,'','contact.message')}${email('email-link')}</div></div></section>`:'';
  // Banner images are stored in existing home custom blocks so the live editor can save them without a server migration.
  const bannerSlot=b=>{const m=String(b?.title||'').trim().match(/^메인 배너 사진\s*([23])$/);return m?Number(m[1]):0;};
  const bannerImages=()=>{
    // New editors can save hero.images directly. The independent list is authoritative,
    // including an intentionally empty list; legacy gallery/block slots are not read.
    if(Array.isArray(d.hero.images))return d.hero.images.slice(0,3).map((item,i)=>{
      const src=typeof item==='string'?item:item?.src||item?.image||'';
      const alt=typeof item==='string'?'':item?.alt||item?.imageAlt||'';
      return {src,alt,slot:i+1,key:'hero.images.'+i+(typeof item==='string'?'':item?.src!==undefined?'.src':'.image')};
    }).filter(item=>safeURL(item.src));
    const slots=new Map();
    if(safeURL(d.hero.image))slots.set(1,{src:d.hero.image,alt:d.hero.imageAlt||'',key:'hero.image'});
    (d.blocks.home||[]).forEach((b,i)=>{const n=bannerSlot(b);if(n&&safeURL(b.image)&&!slots.has(n))slots.set(n,{src:b.image,alt:b.imageAlt||b.body||'',key:'blocks.home.'+i+'.image'});});
    (d.gallery||[]).forEach((r,i)=>{const n=bannerSlot(r);if(n&&safeURL(r.image)&&!slots.has(n))slots.set(n,{src:r.image,alt:r.imageAlt||r.caption||'',key:'gallery.'+i+'.image'});});
    return [...slots.entries()].sort((a,b)=>a[0]-b[0]).map(([slot,item])=>({...item,slot}));
  };
  const extras=()=>d.blocks[page].map((b,i)=>{
    if(page==='home'&&bannerSlot(b))return '';
    const key=`blocks.${page}.${i}.`;
    if(![b.eyebrow,b.title,b.body,b.image,b.linkLabel].some(has))return '';
    return `<section class="section custom-section"><div class="container custom-content ${has(b.image)?'custom-with-image':''}"><div>${txt('p',b.eyebrow,'eyebrow',key+'eyebrow')}${txt('h2',b.title,'',key+'title')}${txt('p',b.body,'custom-body',key+'body')}${safeURL(b.linkUrl)?button(b.linkLabel,safeURL(b.linkUrl),'inline-link',key+'linkLabel'):''}</div>${image(b.image,b.imageAlt,'custom-image','lazy',key+'image')}</div></section>`;
  }).join('');
  const brand=()=>`<a class="brand" href="${link('index.html')}" aria-label="${esc(d.site.name||'연구실')} 홈">${plant}<span>${txt('strong',d.site.name,'','site.name')}${txt('small',d.site.nameEn,'','site.nameEn')}</span></a>`;
  if(/^#[0-9a-f]{6}$/i.test(d.site.accent))document.documentElement.style.setProperty('--accent',d.site.accent);
  document.title=[page==='home'?'':page==='professor'?[d.professor.name,d.professor.title].filter(has).join(' '):c[({research:'navResearch',members:'navMembers',publications:'navPublications',gallery:'navGallery',contact:'navContact'})[page]],d.site.name].filter(has).join(' · ')||'연구실';
  if(isDraft&&parent===window)document.getElementById('draft-banner').innerHTML=`<div class="draft-banner">미리보기의 글·사진을 누르면 해당 수정 칸으로 이동합니다. <a href="${location.pathname}">실제 홈페이지 보기</a><a href="editor.html">편집 화면으로</a></div>`;
  document.getElementById('header').innerHTML=`${visible('common','utility')?`<div class="utility"><div class="container"><span>${txt('span',d.site.university,'','site.university')} ${txt('span',d.site.department,'utility-dept','site.department')}</span>${cc('span','utilityTagline')}</div></div>`:''}<div class="container nav-wrap">${brand()}<button class="menu-toggle" aria-expanded="false" aria-controls="main-nav"><span></span><span></span><span class="sr-only">메뉴 열기</span></button><nav id="main-nav" aria-label="주 메뉴">${[['home','index.html','navHome'],['research','research.html','navResearch'],['professor','professor.html','navProfessor'],['members','members.html','navMembers'],['publications','publications.html','navPublications'],['gallery','gallery.html','navGallery'],['contact','contact.html','navContact']].filter(r=>has(c[r[2]])).map(([id,url,key])=>`<a href="${link(url)}" ${page===id?'aria-current="page"':''}${attr(common(key))}>${esc(c[key])}${id==='contact'?arrow:''}</a>`).join('')}</nav></div>`;
  document.getElementById('footer').innerHTML=visible('common','footer')?`<div class="container footer-main">${brand()}<div>${txt('p',[d.site.university,d.site.department].filter(has).join(' '),'','site.department')}${email()}${has(d.contact.email)&&has(d.contact.phone)?'<span class="footer-dot">·</span>':''}${phone()}</div></div><div class="container footer-bottom"><span>© ${new Date().getFullYear()} ${esc(d.site.shortName)}. ${txt('span',c.copyright,'',common('copyright'))}</span><div>${button(c.guideLink,'guide.html','',common('guideLink'))}${has(c.editorLink)?`<a href="editor.html" target="_blank" rel="noopener noreferrer" title="새 탭에서 편집 · 저장한 후 기존 홈페이지 탭으로 돌아오세요"${attr(common('editorLink'))}>${nl(c.editorLink)} ${arrow}</a>`:''}</div></div>`:'';
  let html='';
  if(page==='home') {
    const icon=(name)=>{
      const paths={
        research:'<path d="M3 19V5m0 14h18M7 15l4-5 4 3 5-8"/><circle cx="20" cy="5" r="1"/>',
        members:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5v1"/>',
        publications:'<path d="M4 3h11l5 5v13H4zM15 3v5h5M8 12h8m-8 4h8"/>',
        gallery:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="2"/><path d="m3 18 6-5 4 3 4-5 4 4"/>',
        professor:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
        contact:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
        lab:'<path d="M12 21V10m0 5C5 15 4 11 4 7c5-1 8 2 8 7m0-3c0-5 3-8 8-8 0 5-2 8-8 8"/>',
      };
      return '<svg class="home-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||paths.lab)+'</svg>';
    };
    const shortDate=value=>String(value||'').trim();
    const compactHead=(symbol,label,url='',more='',key='')=>`<div class="home-panel-heading"><div class="home-panel-label">${icon(symbol)}${url?`<a href="${link(url)}"${attr(key)}>${esc(label)}</a>`:`<span${attr(key)}>${esc(label)}</span>`}</div>${url?`<a class="home-panel-more" href="${link(url)}" aria-label="${esc(label)} 더 보기">→</a>`:''}</div>`;
    const heroSlides=bannerImages(),heroImage=heroSlides.length>0;
    if(visible(page,'hero')&&(heroImage||[d.hero.title,d.hero.description,d.hero.eyebrow,p.researchButton,p.professorButton].some(has))){
      html+=`<section class="hero home-wide-hero ${heroImage?'':'home-hero-no-image'}"${isDraft?attr('hero.image'):''}>${heroImage?`<div class="home-hero-background">${heroSlides.map((s,i)=>`<div class="home-hero-slide${i===0?' is-active':''}" data-hero-slide="${i}" aria-hidden="${i===0?'false':'true'}"><div class="home-hero-fill" aria-hidden="true">${image(s.src,'','home-hero-fill-photo','eager')}</div>${image(s.src,s.alt,'home-hero-photo','eager',s.key)}</div>`).join('')}</div>`:''}<div class="home-hero-shade"></div><div class="container home-hero-inner"><div class="home-hero-copy">${txt('p',d.hero.eyebrow,'eyebrow','hero.eyebrow')}${txt('h1',d.hero.title,'','hero.title')}${txt('p',d.hero.description,'hero-description','hero.description')}<div class="home-hero-actions">${button(p.researchButton,link('research.html'),'home-hero-button',path('researchButton'),'→')}${button(p.professorButton,link('professor.html'),'home-hero-secondary',path('professorButton'),'→')}</div></div>${heroImage?`<div class="home-hero-note">${cp('span','imageEyebrow')}${cp('span','imageIndex')}${cp('p','imageQuote','home-hero-quote')}${txt('p',d.hero.caption,'home-hero-caption','hero.caption')}</div>`:''}</div>${heroSlides.length>1?`<div class="home-hero-controls" role="group" aria-label="메인 배너 사진 선택">${heroSlides.map((s,i)=>`<button type="button" class="home-hero-dot${i===0?' is-active':''}" data-hero-dot="${i}" aria-label="${s.slot}번 메인 사진 보기" aria-pressed="${i===0?'true':'false'}"></button>`).join('')}<button type="button" class="home-hero-pause" aria-label="자동 전환 일시정지" title="자동 전환 일시정지">Ⅱ</button></div>`:''}</section>`;
    }
    const showcase=d.research.map((r,i)=>({r,i})).filter(({r})=>[r.title,r.titleEn,r.category,r.summary,window.LAB_RESEARCH.previewImage(r).src].some(has));
    if(visible(page,'research')&&(showcase.length||has(p.researchTitle)||has(p.researchEyebrow))){
      html+=`<section class="home-research"><div class="container">${top(p.researchEyebrow,p.researchTitle,button(p.allResearch,link('research.html'),'home-all-link',path('allResearch'),'→'),path('researchEyebrow'),path('researchTitle'),'home-section-heading')}<div class="home-research-grid" style="--research-cols:${Math.min(6,Math.max(1,showcase.length))}">${showcase.map(({r,i})=>{const k=`research.${i}.`,cover=window.LAB_RESEARCH.previewImage(r),first=window.LAB_RESEARCH.imagesOf(r)[0],imagePath=Array.isArray(r.images)&&first?k+'images.'+first.i+'.src':k+'image';return `<a class="home-research-card"${isDraft?attr(k+(has(r.titleEn)&&!has(r.title)?'titleEn':'title')):''} href="${link('research.html','#'+encodeURIComponent(r.id))}" aria-label="${esc(r.title||r.titleEn||r.category||'연구분야')}">${safeURL(cover.src)?`<div class="home-card-image">${image(cover.src,cover.alt,'','lazy',imagePath)}</div>`:`<div class="home-card-image home-card-placeholder">${icon('research')}</div>`}<div class="home-card-body"><div class="home-card-icon">${icon('research')}</div><div class="home-card-text">${txt('h3',r.title||r.titleEn,'',has(r.title)?k+'title':k+'titleEn')}${has(r.title)?txt('p',r.titleEn,'home-card-subtitle',k+'titleEn'):''}${txt('p',r.category,'home-card-category',k+'category')}<span class="home-card-arrow" aria-hidden="true">→</span></div></div>${txt('p',r.summary,'sr-only',k+'summary')}</a>`;}).join('')}</div></div></section>`;
    }
    const panels=[];
    if(visible(page,'highlights')&&(d.highlights.length||has(p.focusTitle)||has(p.focusEyebrow))){
      const records=d.highlights.map((r,i)=>({r,i})).filter(({r})=>[r.title,r.description,r.image,r.label].some(has));
      const heading=has(p.focusTitle)?p.focusTitle:has(p.focusEyebrow)?p.focusEyebrow:'주요 연구';
      panels.push(`<section class="home-panel home-highlights">${compactHead('publications',heading,'research.html','',has(p.focusTitle)?path('focusTitle'):has(p.focusEyebrow)?path('focusEyebrow'):'')}${has(p.focusTitle)&&has(p.focusEyebrow)?cp('p','focusEyebrow','home-panel-kicker'):''}<div class="home-highlight-list">${records.map(({r,i})=>{const k='highlights.'+i+'.';return `<article class="home-highlight">${safeURL(r.image)?`<button type="button" class="home-highlight-photo image-open" data-image="${safeURL(r.image)}" data-caption="${esc(r.title||r.label)}"${attr(k+'image')} aria-label="${esc(r.title||'연구자료')} 확대">${image(r.image,r.title)}</button>`:''}<a href="${link('research.html')}" class="home-highlight-copy">${txt('span',r.label,'home-item-label',k+'label')}${txt('strong',r.title,'',k+'title')}${txt('p',r.description,'home-highlight-description',k+'description')}</a></article>`;}).join('')}</div></section>`);
    }
    if(visible(page,'professor')){
      panels.push(`<section class="home-panel home-professor-panel">${compactHead('professor',c.navProfessor||'지도교수','professor.html','',common('navProfessor'))}<a class="home-person" href="${link('professor.html')}">${safeURL(d.professor.image)?`<div class="home-person-photo">${image(d.professor.image,d.professor.name,'','lazy','professor.image')}</div>`:''}<div class="home-person-text">${cp('p','professorEyebrow','home-item-label')}${personHeading()}${txt('p',d.professor.nameEn,'home-person-name-en','professor.nameEn')}${txt('p',d.professor.intro,'home-person-intro','professor.intro')}${cp('span','professorLink','home-person-link')}</div></a>${cp('span','professorQuote','sr-only')}${has(c.navMembers)?`<a class="home-panel-bottom-link" href="${link('members.html')}">${icon('members')}<span${attr(common('navMembers'))}>${esc(c.navMembers)}</span> <span>→</span></a>`:''}</section>`);
    }
    if(has(c.navGallery)||has(c.navPublications)){
      const gallery=(d.gallery||[]).map((r,i)=>({r,i})).filter(({r})=>safeURL(r.image)&&!bannerSlot(r)).sort((a,b)=>String(b.r.date||'').localeCompare(String(a.r.date||'')));
      const papers=(d.publications||[]).map((r,i)=>({r,i})).filter(({r})=>[r.title,r.citation,r.journal].some(has)).sort((a,b)=>String(b.r.year||'').localeCompare(String(a.r.year||'')));
      const recent=gallery.slice(0,4),paper=papers[0];
      panels.push(`<section class="home-panel home-updates">${has(c.navGallery)?`<div class="home-update-block">${compactHead('gallery',c.navGallery,'gallery.html','',common('navGallery'))}${recent.length?`<div class="home-gallery-grid" style="display:flex;flex-flow:row nowrap;gap:8px;overflow-x:auto;align-items:flex-start">${recent.map(({r,i})=>`<a class="home-gallery-item" style="flex:0 0 max(82px,calc((100% - 24px)/4));min-width:0" href="${link('gallery.html')}" aria-label="${esc(r.title||'갤러리 사진 보기')}"><div class="home-gallery-photo">${image(r.image,r.imageAlt||r.title,'','lazy','gallery.'+i+'.image')}</div><div class="home-gallery-meta">${txt('strong',r.title,'home-gallery-title','gallery.'+i+'.title')}${txt('span',shortDate(r.date),'home-gallery-date','gallery.'+i+'.date')}</div></a>`).join('')}</div>`:`<a class="home-gallery-preview" href="${link('gallery.html')}"><span class="home-panel-bottom-link"${attr(path('galleryLink'))}>${esc(p.galleryLink)} <span>→</span></span></a>`}</div>`:''}${has(c.navPublications)?`<div class="home-update-block home-publications-preview">${compactHead('publications',c.navPublications,'publications.html','',common('navPublications'))}<a class="home-paper-preview" href="${link('publications.html')}">${paper?`<div>${txt('strong',paper.r.title||paper.r.citation,'',has(paper.r.title)?'publications.'+paper.i+'.title':'publications.'+paper.i+'.citation')}${txt('span',[paper.r.journal,paper.r.year].filter(has).join(' · '),'home-item-label')}</div>`:`<span${attr(path('papersLink'))}>${esc(p.papersLink)}</span>`}<span aria-hidden="true">→</span></a></div>`:''}</section>`);
    }
    if(panels.length)html+=`<section class="home-overview"><div class="container home-overview-grid" style="--home-panel-count:${panels.length}">${panels.join('')}</div></section>`;
    const quick=[['research','research.html','navResearch'],['members','members.html','navMembers'],['publications','publications.html','navPublications'],['gallery','gallery.html','navGallery'],['contact','contact.html','navContact']].filter(([,,key])=>has(c[key]));
    const crops=cropStrip();
    if(crops||quick.length)html+=`<section class="home-shortcuts"><div class="container home-shortcut-inner">${crops?`<div class="home-crops">${icon('lab')}${crops}</div>`:''}<div class="home-quick-links">${quick.map(([symbol,url,key])=>`<a href="${link(url)}"${attr(common(key))}>${icon(symbol)}<span>${esc(c[key])}</span><span class="home-quick-arrow" aria-hidden="true">↗</span></a>`).join('')}</div></div></section>`;
    const details=[];
    if(visible(page,'about')&&[d.about.title,d.about.description,p.aboutEyebrow].some(has))details.push(`<details class="home-detail"><summary>${icon('lab')}<span${attr(path('aboutEyebrow'))}>${esc(p.aboutEyebrow||'연구실 소개')}</span><span class="home-detail-toggle" aria-hidden="true"></span></summary><div class="home-detail-body">${txt('h2',d.about.title,'','about.title')}${txt('p',d.about.description,'lead','about.description')}</div></details>`);
    if(visible(page,'approach')&&(d.methodSteps.length||[p.approachEyebrow,p.approachTitle,p.approachDescription].some(has)))details.push(`<details class="home-detail"><summary>${icon('research')}<span${attr(path('approachEyebrow'))}>${esc(p.approachEyebrow||'연구 과정')}</span><span class="home-detail-toggle" aria-hidden="true"></span></summary><div class="home-detail-body">${cp('h2','approachTitle')}${cp('p','approachDescription')}<ol class="home-method-steps">${d.methodSteps.map((s,i)=>has(s.title)||has(s.description)?`<li><span>${String(i+1).padStart(2,'0')}</span>${txt('h3',s.title,'',`methodSteps.${i}.title`)}${txt('p',s.description,'',`methodSteps.${i}.description`)}</li>`:'').join('')}</ol></div></details>`);
    if(details.length)html+=`<section class="home-detail-strip"><div class="container home-detail-grid">${details.join('')}</div></section>`;
  }
  if(page==='research') {
    html+=pageTop();
    if(visible(page,'research')&&d.research.length)html+=`<section class="section research-detail-section"><div class="container"><div class="research-filter" role="group" aria-label="연구분야 선택">${has(p.allFilter)?`<button class="filter active" data-filter="all" aria-pressed="true"${attr(path('allFilter'))}>${esc(p.allFilter)}</button>`:''}${d.research.map((r,i)=>has(r.category)||has(r.title)?`<button class="filter" data-filter="${esc(r.id)}" aria-pressed="false">${esc(r.category.split(' · ')[0]||r.title)}</button>`:'').join('')}</div><p id="filter-count" class="sr-only" aria-live="polite"></p>${d.research.some(r=>has(r.title))?`<div class="research-jump"><span class="research-jump-label">RESEARCH AREAS</span><div class="research-jump-links">${d.research.map((r,i)=>has(r.title)?`<a href="#${esc(r.id)}" data-research-jump="${esc(r.id)}"><span>${String(i+1).padStart(2,'0')}</span>${esc(r.title)}</a>`:'').join('')}</div></div>`:''}<div class="research-details research-focus-list">${d.research.map((r,i)=>{const k=`research.${i}.`,media=window.LAB_RESEARCH.renderMedia(r,i,{safeURL,image,attr}),papers=window.LAB_RESEARCH.renderPapers(r,i,{attr});return `<article id="${esc(r.id)}" class="research-detail research-focus-card ${!media?'without-image':''}" data-research="${esc(r.id)}"><div class="research-focus-heading"><span class="research-focus-number" aria-hidden="true">${String(i+1).padStart(2,'0')}</span><div class="detail-copy">${txt('p',r.category,'eyebrow',k+'category')}${txt('h2',r.title,'',k+'title')}${txt('p',r.titleEn,'detail-en',k+'titleEn')}${txt('p',r.description,'',k+'description')}<div class="tags">${tags(r.methods,k+'methods')}</div></div></div>${media}${papers}</article>`;}).join('')}</div></div></section>`;
    if(visible(page,'resources')&&(d.resources.length||has(p.resourcesTitle)||has(p.resourcesEyebrow)))html+=`<section class="section resource-section"><div class="container">${top(p.resourcesEyebrow,p.resourcesTitle,'',path('resourcesEyebrow'),path('resourcesTitle'))}<div class="resource-grid">${d.resources.map((r,i)=>`<article class="resource-card">${has(r.image)?`<button class="resource-image image-open" data-image="${safeURL(r.image)}" data-caption="${esc(r.title)}"${attr(`resources.${i}.image`)} aria-label="${esc(r.title||'연구자료')} 크게 보기">${image(r.image,r.description)}</button>`:''}${cp('p','resourceCategory','eyebrow')}${txt('h3',r.title,'',`resources.${i}.title`)}${txt('p',r.description,'',`resources.${i}.description`)}</article>`).join('')}</div>${cp('p','sourceNote','source-note')}</div></section>`;
  }
  if(page==='professor') {
    const f=d.professor, facultyLinks=window.LAB_COMMUNITY.profileLinks(d,attr);
    const timeline=(arr,key)=>arr.map((r,i)=>[r.period,r.title,r.detail].some(has)?`<li>${txt('span',r.period,'',`${key}.${i}.period`)}<div>${txt('h3',r.title,'',`${key}.${i}.title`)}${txt('p',r.detail,'',`${key}.${i}.detail`)}</div></li>`:'').join('');
    const cv=(key,rows)=>visible(page,key)&&(rows||has(p[key+'Title'])||has(p[key+'Eyebrow']))?`<section class="cv-section">${top(p[key+'Eyebrow'],p[key+'Title'],'',path(key+'Eyebrow'),path(key+'Title'),'cv-title')}${rows}</section>`:'';
    html+=pageTop();
    html+=`<section class="section professor-profile"><div class="container profile-grid ${!visible(page,'profile')?'without-profile':''}">${visible(page,'profile')?`<aside class="profile-aside">${has(f.image)?`<div class="portrait">${image(f.image,f.name,'','eager','professor.image')}</div>`:''}${cp('p','profileLabel','eyebrow')}${personHeading()}${txt('p',f.nameEn,'latin-name','professor.nameEn')}<div class="profile-contact">${email()}${phone()}${txt('p',d.contact.office,'','contact.office')}</div>${facultyLinks?`<div class="professor-links-wrap">${txt('p',d.copy.publications.profilesTitle,'profile-links-label','copy.publications.profilesTitle')}<div class="academic-links profile-academic-links">${facultyLinks}</div></div>`:''}${has(p.printButton)?`<a class="button button-outline print-button" href="#" id="print-profile"${attr(path('printButton'))}>${esc(p.printButton)} ${arrow}</a>`:''}</aside>`:''}<div class="profile-body">${visible(page,'interests')?`${cp('p','interestsEyebrow','eyebrow')}${cp('h2','interestsTitle')}${txt('p',f.intro,'lead','professor.intro')}<div class="tags">${tags(f.interests,'professor.interests')}</div>`:''}${cv('education',f.education.length?`<ol class="timeline">${timeline(f.education,'professor.education')}</ol>`:'')}${cv('career',f.career.length?`<ol class="timeline">${timeline(f.career,'professor.career')}</ol>`:'')}${cv('activities',f.activities.filter(has).length?`<ul class="activity-list">${f.activities.filter(has).map(a=>txt('li',a,'','professor.activities')).join('')}</ul>`:'')}${txt('p',f.note,'source-note','professor.note')}</div></div></section>`;
  }
  if(page==='contact') {
    html+=pageTop();
    const row=(label,value,key)=>has(value)?`<dt${attr(path(label))}>${has(p[label])?nl(p[label]):''}</dt>${txt('dd',value,'',key)}`:'';
    if(visible(page,'email')||visible(page,'location'))html+=`<section class="section contact-page"><div class="container contact-grid ${!visible(page,'email')||!visible(page,'location')?'single-column':''}">${visible(page,'email')?`<div class="contact-big">${cp('p','emailEyebrow','eyebrow')}${email('large-mail')}${phone('phone')}${has(p.quote)?`<div class="contact-quote">${cp('span','quote')}${plant}</div>`:''}</div>`:''}${visible(page,'location')?`<div class="location-panel">${cp('p','locationEyebrow','eyebrow')}${txt('h2',[d.site.university,d.site.name].filter(has).join('\n'),'','site.name')}<dl>${row('affiliationLabel',d.contact.location,'contact.location')}${row('officeLabel',d.contact.office,'contact.office')}${row('labLabel',d.contact.laboratory,'contact.laboratory')}${row('addressLabel',d.contact.address,'contact.address')}</dl>${has(d.contact.address||d.contact.location)?button(p.mapLink,'https://map.naver.com/p/search/'+encodeURIComponent(d.contact.address||d.contact.location),'inline-link',path('mapLink')):''}</div>`:''}</div></section>`;
  }
  if(['members','publications','gallery'].includes(page))html=window.LAB_COMMUNITY.render({d,page,p,visible,attr,txt,cp,top,pageTop,image});
  document.getElementById('main').innerHTML=html+extras()+(page!=='contact'?contactBand():'');
  document.querySelectorAll('main section,main article').forEach(el=>{if(!el.textContent.trim()&&!el.querySelector('img[src],a[href]'))el.remove();});
  const toggle=document.querySelector('.menu-toggle'),nav=document.getElementById('main-nav');
  toggle?.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')!=='true';toggle.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){toggle?.setAttribute('aria-expanded','false');nav?.classList.remove('open');}});
  document.querySelectorAll('.filter').forEach(btn=>btn.addEventListener('click',()=>{document.querySelectorAll('.filter').forEach(b=>{b.classList.toggle('active',b===btn);b.setAttribute('aria-pressed',String(b===btn));});document.querySelectorAll('[data-research]').forEach(el=>{el.hidden=btn.dataset.filter!=='all'&&el.dataset.research!==btn.dataset.filter;});const count=document.getElementById('filter-count');if(count)count.textContent=`${document.querySelectorAll('[data-research]:not([hidden])').length}개의 연구분야`;}));
  document.querySelectorAll('[data-research-jump]').forEach(a=>a.addEventListener('click',e=>{const target=document.getElementById(a.dataset.researchJump);if(!target)return;e.preventDefault();if(target.hidden){const all=document.querySelector('.filter[data-filter="all"]');if(all)all.click();else{document.querySelectorAll('[data-research]').forEach(el=>el.hidden=false);document.querySelectorAll('.filter').forEach(b=>{b.classList.remove('active');b.setAttribute('aria-pressed','false');});}}history.replaceState(null,'','#'+encodeURIComponent(target.id));target.scrollIntoView({block:'start',behavior:'auto'});}));
  document.getElementById('print-profile')?.addEventListener('click',e=>{e.preventDefault();window.print();});
  const dialog=document.getElementById('image-dialog');
  if(dialog){document.querySelectorAll('.image-open').forEach(btn=>btn.addEventListener('click',()=>{dialog.querySelector('img').src=btn.dataset.image;dialog.querySelector('img').alt=btn.dataset.caption;dialog.querySelector('p').textContent=btn.dataset.caption;dialog.showModal();}));dialog.querySelector('button')?.addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});}
  window.LAB_COMMUNITY.bind({d,page,dialog});
  // Keep carousel controls usable even in the editor's click-to-edit preview.
  const banner=document.querySelector('.home-wide-hero');
  if(banner){
    const slides=[...banner.querySelectorAll('[data-hero-slide]')],dots=[...banner.querySelectorAll('[data-hero-dot]')],pause=banner.querySelector('.home-hero-pause');
    if(slides.length>1){
      let current=0,timer=null,paused=false;
      const reduced=typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const show=i=>{current=(i+slides.length)%slides.length;slides.forEach((s,j)=>{s.classList.toggle('is-active',j===current);s.setAttribute('aria-hidden',String(j!==current));});dots.forEach((dot,j)=>{dot.classList.toggle('is-active',j===current);dot.setAttribute('aria-pressed',String(j===current));});};
      const stop=()=>{if(timer!==null){clearInterval(timer);timer=null;}};
      const play=()=>{stop();if(!paused&&!document.hidden)timer=setInterval(()=>show(current+1),5000);};
      const syncPause=()=>{if(pause){pause.textContent=paused?'▶':'Ⅱ';pause.setAttribute('aria-label',paused?'자동 전환 재생':'자동 전환 일시정지');pause.title=paused?'자동 전환 재생':'자동 전환 일시정지';}};
      paused=reduced;
      dots.forEach((dot,i)=>dot.addEventListener('click',()=>{show(i);play();}));
      pause?.addEventListener('click',()=>{paused=!paused;syncPause();play();});
      document.addEventListener('visibilitychange',play);
      window.addEventListener('pagehide',stop);
      window.addEventListener('pageshow',play);
      syncPause();play();
    }
  }

  if(isDraft&&parent!==window)document.addEventListener('click',e=>{if(e.target.closest('.home-hero-controls'))return;const target=e.target.closest('[data-edit-path]');if(target){e.preventDefault();e.stopImmediatePropagation();parent.postMessage({type:'lab-edit-field',path:target.dataset.editPath},window.LAB_PREVIEW_ORIGIN||location.origin);}},true);
  if(!isDraft&&location.protocol!=='file:') {
    let checking=false;
    const refresh=async()=>{if(checking||document.hidden)return;checking=true;try{const r=await fetch(window.LAB_CONTENT_URL||'api/content',{cache:'no-store',signal:AbortSignal.timeout(6000),credentials:'omit'});if(r.ok){const v=await r.json();if(v.revision!==window.LAB_REVISION){try{sessionStorage.setItem('cgbl-scroll',String(scrollY));}catch(_){}const url=new URL(location.href);url.searchParams.set('v',document.documentElement.dataset.build||'latest');url.searchParams.set('revision',String(v.revision));if(url.href!==location.href)location.replace(url.href);else location.reload();}}}catch(_){}finally{checking=false;}};
    setInterval(refresh,5000);window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});window.addEventListener('pageshow',event=>{if(event.persisted)refresh();});
    try{const y=sessionStorage.getItem('cgbl-scroll');if(y!==null){sessionStorage.removeItem('cgbl-scroll');requestAnimationFrame(()=>scrollTo(0,Number(y)));}}catch(_){}
  }
  if(location.hash)requestAnimationFrame(()=>document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView());
})();
