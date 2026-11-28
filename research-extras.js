(function(){
"use strict";
const has=s=>typeof s==="string"&&!!s.trim();
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const http=s=>/^https?:\/\//i.test(String(s??"").trim())?esc(String(s).trim()):"";
function imagesOf(r){const a=Array.isArray(r.images)?r.images:has(r.image)?[{src:r.image,alt:r.imageAlt||"",width:100}]:[];return a.map((x,i)=>({x:x||{},i})).filter(({x})=>has(x.src||x.image));}
function previewImage(r){const it=imagesOf(r)[0]?.x;return {src:it?.src||it?.image||"",alt:it?.alt||r.imageAlt||""};}
function renderPreview(r,index,{safeURL,image}){
  const pics=imagesOf(r).filter(({x})=>!!safeURL(x.src||x.image)).slice(0,4);
  if(!pics.length)return '';
  return '<div class="home-card-image'+(pics.length>1?' home-card-image-multi home-card-image-'+pics.length:'')+'">'+pics.map(({x,i})=>{
    const key=Array.isArray(r.images)?'research.'+index+'.images.'+i+(x.src!==undefined?'.src':'.image'):'research.'+index+'.image';
    return image(x.src||x.image,x.alt||x.imageAlt||r.imageAlt||r.title||'','', 'lazy',key);
  }).join('')+'</div>';
}
function renderMedia(r,index,{safeURL,image,attr}){
const pics=imagesOf(r).filter(({x})=>!!safeURL(x.src||x.image));if(!pics.length)return "";
return '<div class="research-media-panel" aria-label="'+esc((r.title||"연구")+" 이미지")+'">'+pics.map(({x,i})=>{
const src=x.src||x.image,alt=x.alt||x.imageAlt||r.imageAlt||r.title||"연구 사진",caption=x.caption||"";
const num=Number(String(x.width??x.size??100).trim().replace(/%$/,'')),width=Number.isFinite(num)&&num>0?Math.max(25,Math.min(100,num)):100;
const key=Array.isArray(r.images)?'research.'+index+'.images.'+i+(x.src!==undefined?'.src':'.image'):'research.'+index+'.image';
return '<button type="button" class="research-media-tile image-open" style="--tile-width:'+width+'%" data-image="'+safeURL(src)+'" data-caption="'+esc(caption||alt)+'" aria-label="'+esc(alt)+' 확대"'+attr(key)+'><span class="research-media-image">'+image(src,alt,"","lazy",key)+'</span>'+(has(caption)?'<span class="research-media-caption">'+esc(caption)+'</span>':"")+'</button>';
}).join("")+"</div>";
}
function paperLink(value){
  const raw=String(value||'').trim();
  if(/^10\.\d{4,9}\/\S+$/i.test(raw))return 'https://doi.org/'+esc(raw);
  return http(raw);
}
function renderPapers(r,index,{attr}){
  const rows=(r.papers||[]).map((paper,i)=>{
    const doi=paperLink(paper.doi),url=paperLink(paper.url),primary=doi||url;
    if(!has(paper.title)&&!primary)return '';
    const key='research.'+index+'.papers.'+i+'.';
    const title=esc(paper.title||paper.doi||paper.url);
    const anchor=(href,label,field)=>'<a href="'+href+'" target="_blank" rel="noopener noreferrer"'+attr(key+field)+'>'+label+'</a>';
    const label=primary?anchor(primary,title,'title'):'<span'+attr(key+'title')+'>'+title+'</span>';
    const links=doi&&url&&doi!==url?' · '+anchor(url,'논문 URL','url'):'';
    const byline=[paper.authors,paper.year].filter(has).join(' · ');
    return '<li class="research-paper"><span class="research-paper-icon" aria-hidden="true">↗</span><div>'+label+links+(byline?'<small>'+esc(byline)+'</small>':'')+'</div></li>';
  }).join('');
  return rows?'<section class="research-papers"><h3>관련 논문 <span>Related publications</span></h3><ul>'+rows+'</ul></section>':'';
}
window.LAB_RESEARCH={imagesOf,previewImage,renderPreview,renderMedia,renderPapers};
})();
