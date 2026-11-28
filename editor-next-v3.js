(() => {
'use strict';
const LEGACY='https://cnu-crop-genomics-lab.youngjun-moo-0109.chatgpt.site/';
const API='https://api.github.com/repos/eyessunny0910/cnu_lab';
const STAGE='content/staged.json', BACKUP='content/legacy-original.json';
const $=id=>document.getElementById(id);
const clone=x=>JSON.parse(JSON.stringify(x));
const utf8=new TextEncoder();
const decode=new TextDecoder();
const pages={home:'첫 화면',research:'연구분야',professor:'지도교수',members:'Members',publications:'Publications',gallery:'Gallery',contact:'Contact',common:'공통 문구'};
const pageFiles={home:'index.html',research:'research.html',professor:'professor.html',members:'members.html',publications:'publications.html',gallery:'gallery.html',contact:'contact.html',common:'index.html'};
const labels={site:'연구실 기본 정보',hero:'메인 배너',about:'연구실 소개',crops:'연구 작물',research:'연구분야',professor:'지도교수',members:'현재 구성원',alumni:'졸업자',publications:'논문',gallery:'활동 사진',contact:'연락처',highlights:'주요 연구',resources:'연구자료',methodSteps:'연구 과정',blocks:'자유 글·사진 영역',images:'사진 목록',papers:'관련 논문',name:'이름',nameEn:'영문 이름',shortName:'약칭',university:'대학',department:'학과',accent:'강조 색상',title:'제목',titleEn:'영문 제목',category:'분류',summary:'요약',description:'설명',intro:'소개',body:'본문',label:'표시 문구',eyebrow:'작은 제목',image:'사진',src:'사진 주소',imageAlt:'사진 대체 설명',alt:'사진 대체 설명',caption:'사진 설명',width:'사진 너비 (%)',date:'날짜',role:'학위·직위',period:'기간',affiliation:'소속',email:'이메일',phone:'전화번호',link:'링크',url:'URL',doi:'DOI',authors:'저자',journal:'학술지',year:'연도',citation:'인용 정보',note:'비고',career:'경력',education:'학력',activities:'주요활동',interests:'연구 관심분야',links:'연구자 링크',methods:'연구 방법',detail:'세부 내용',location:'소속',office:'교수 연구실',laboratory:'실험실',address:'주소',message:'문의 문구',latin:'학명',id:'연구 ID',linkLabel:'버튼 문구',linkUrl:'버튼 주소'};
const defaults={
crops:{name:'',latin:''},research:{id:'',category:'',title:'',titleEn:'',summary:'',description:'',methods:[],image:'',imageAlt:'',images:[],papers:[]},
highlights:{label:'',title:'',description:'',image:''},resources:{title:'',description:'',image:''},methodSteps:{title:'',description:''},
members:{name:'',nameEn:'',role:'',period:'',affiliation:'',intro:'',email:'',image:'',link:''},alumni:{name:'',nameEn:'',role:'',period:'',affiliation:'',link:''},
publications:{title:'',authors:'',journal:'',year:'',citation:'',doi:'',url:'',note:''},gallery:{title:'',date:'',caption:'',image:'',imageAlt:''},
career:{period:'',title:'',detail:''},education:{period:'',title:'',detail:''},links:{label:'',url:''},
images:{src:'',alt:'',caption:'',width:100},papers:{title:'',authors:'',year:'',doi:'',url:''},blocks:{eyebrow:'',title:'',body:'',image:'',imageAlt:'',linkLabel:'',linkUrl:''},
activities:'',methods:'',interests:''
};
const objectDefaults={hero:{eyebrow:'',title:'',description:'',image:'',imageAlt:'',caption:''},site:{name:'',nameEn:'',shortName:'',university:'',department:'',accent:'#e7a56a'},about:{title:'',description:''},professor:{name:'',nameEn:'',title:'',image:'',intro:'',interests:[],education:[],career:[],activities:[],links:[],note:''},contact:{email:'',phone:'',location:'',office:'',laboratory:'',address:'',message:''}};
let token='',source=null,draft=null,audit=null,stageReady=false,stageSha=null,busy=false,dirty=false,version=0,timer=null,previewTimer=null,page='home',media=new Map(),firstSave=false;
const status=(id,message,error=false)=>{$(id).textContent=message;$(id).classList.toggle('error',error);};
const enable=()=>{
 $('load-old').disabled=busy;$('load-stage').disabled=busy||!token;$('audit').disabled=busy||!source||stageReady;
 $('stage-save').disabled=busy||!token||!audit||stageReady;$('backup').disabled=!source;
 $('connect').disabled=busy;$('disconnect').disabled=busy;
};
const fail=e=>e instanceof Error?e.message:String(e);
function validData(d){return d&&typeof d==='object'&&!Array.isArray(d)&&d.site&&d.hero&&d.about&&d.professor&&d.contact&&Array.isArray(d.research)&&Array.isArray(d.crops)&&Array.isArray(d.highlights)&&Array.isArray(d.resources);}
async function oldSnapshot(phase='최신 데이터 읽기'){
 const errors=[];
 for(let i=0;i<3;i++){
  try{
   const r=await fetch(LEGACY+'api/content'+(i?'?migration='+Date.now():''),{cache:i===0?'no-store':'default',credentials:'omit',signal:AbortSignal.timeout(15000)});
   if(!r.ok)throw new Error('HTTP '+r.status);
   const v=await r.json();
   if(!validData(v.data)||v.revision===undefined||v.revision===null)throw new Error('최신 데이터 형식 확인 실패');
   return {data:v.data,revision:v.revision,updatedAt:v.updatedAt||''};
  }catch(e){errors.push(fail(e));if(i<2)await new Promise(resolve=>setTimeout(resolve,500*(i+1)));}
 }
 throw new Error(phase+' 실패 (3회 시도): '+errors.join(' / ')+' · 기존 데이터는 변경되지 않았습니다.');
}

function counts(d){return ['research','members','alumni','publications','gallery','highlights','resources'].map(k=>(labels[k]||k)+' '+(Array.isArray(d[k])?d[k].length:0)).join(' · ');}
function newEl(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
function button(text,fn,cls){const b=newEl('button',text,cls);b.type='button';b.addEventListener('click',fn);return b;}
function normalizeDraft(data){
 const d=window.LAB_MODEL.normalize(clone(data));
 // Preserve existing and unknown fields. Add only missing renderer/editor defaults.
 for(const [k,model] of Object.entries(objectDefaults)){d[k]??={};for(const [key,value] of Object.entries(model))if(d[k][key]===undefined)d[k][key]=clone(value);}
 for(const key of ['members','alumni','publications','gallery','research','highlights','resources','crops','methodSteps'])for(const r of d[key]||[]){if(!r||typeof r!=='object')continue;for(const [k,v] of Object.entries(defaults[key]||{}))if(r[k]===undefined)r[k]=clone(v);}
 return d;
}
const marker=r=>Number(String(r?.title||'').trim().match(/^메인 배너 사진\s*([23])$/)?.[1]||0);
function independentBanner(d){
 if(Array.isArray(d.hero.images))return;
 const slots=new Map();
 if(d.hero.image)slots.set(1,{src:d.hero.image,alt:d.hero.imageAlt||''});
 for(const r of [...(d.blocks?.home||[]),...(d.gallery||[])]){const n=marker(r);if(n&&r.image&&!slots.has(n))slots.set(n,{src:r.image,alt:r.imageAlt||r.caption||''});}
 d.hero.images=[...slots.entries()].sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
 // Old marker records remain intact for audit/rollback, not deleted.
}
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const sha256=async b=>hex(await crypto.subtle.digest('SHA-256',b));
async function gitHash(bytes){const h=utf8.encode('blob '+bytes.length+'\0'),out=new Uint8Array(h.length+bytes.length);out.set(h);out.set(bytes,h.length);return hex(await crypto.subtle.digest('SHA-1',out));}
const b64=bytes=>{let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);};
function unb64(str){const s=atob(str.replace(/\s+/g,''));return Uint8Array.from(s,c=>c.charCodeAt(0));}
const mimeExt={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','image/svg+xml':'svg','image/avif':'avif','image/bmp':'bmp','image/tiff':'tiff'};
function extFor(type,url){return mimeExt[String(type||'').split(';')[0].toLowerCase()]||String(url||'').match(/\.(jpe?g|png|webp|gif|avif|svg|bmp|tiff?)(?:[?#]|$)/i)?.[1].toLowerCase()||'';}
function isImageField(key){return /^(image|src|photo|thumbnail|cover|avatar|poster)$/i.test(key);}
function mediaURL(v,key){
 if(/^data:image\//i.test(v))return {kind:'data',url:v};
 if(/^(?:\/)?(?:media|api\/media)\//i.test(v))return {kind:'legacy',url:new URL(v.replace(/^\//,''),LEGACY).href};
 if(/^assets\//i.test(v)){if(v.split('/').includes('..'))throw new Error('잘못된 사진 경로');return{kind:'asset',url:new URL(v,location.href).href};}
 if(/^https?:\/\//i.test(v)){const u=new URL(v);if(u.origin===new URL(LEGACY).origin&&(/^\/(?:media|api\/media|assets)\//.test(u.pathname)||isImageField(key)))return{kind:'legacy',url:u.href};if(isImageField(key))return{kind:'external',url:v};}
 return null;
}
const manualMedia=new Map(),verifiedMedia=new Map();
function imageInfo(blob,url){
 const type=blob.type.split(';')[0],ext=extFor(type,url);
 if(!ext||blob.size===0||(!type.startsWith('image/')&&type!=='application/octet-stream'&&type!==''))throw new Error('사진 원본 형식 확인 실패');
 if(blob.size>50*1024*1024)throw new Error('50 MiB를 넘는 원본입니다.');
 return {type:type.startsWith('image/')?type:Object.keys(mimeExt).find(k=>mimeExt[k]===ext)||'application/octet-stream',ext};
}
async function readMedia(url,kind){
 if(manualMedia.has(url))return manualMedia.get(url);
 if(verifiedMedia.has(url))return verifiedMedia.get(url);
 let blob,lastError;
 // Inline images do not need a cross-origin network request.
 if(url.startsWith('data:image/')){
  const m=url.match(/^data:(image\/[^;,]+);base64,(.*)$/s);
  if(m)blob=new Blob([unb64(m[2])],{type:m[1]});
 }
 if(!blob){
  const attempts=[{cache:'no-store',credentials:'omit'},{cache:'default',credentials:'omit'}];
  for(const opt of attempts){try{
   const r=await fetch(url,{...opt,signal:AbortSignal.timeout(18000)});
   if(!r.ok)throw new Error('HTTP '+r.status);
   blob=await r.blob();break;
  }catch(e){lastError=e;}}
 }
 if(!blob)throw new Error('사진 파일 읽기 실패 ('+fail(lastError)+')');
 const info=imageInfo(blob,url);
 const item={bytes:new Uint8Array(await blob.arrayBuffer()),...info};verifiedMedia.set(url,item);return item;
}
function showFailures(failures){
 const root=$('media-failures');root.replaceChildren();root.hidden=!failures.length;
 if(!failures.length)return;
 root.append(newEl('h3','자동으로 복사하지 못한 사진 '+failures.length+'개'));
 root.append(newEl('p','브라우저의 외부 사진 읽기 제한(CORS), 주소 오류 또는 연결 문제일 수 있습니다. 원본 열기를 눌러 사진을 다른 이름으로 저장한 뒤 같은 원본 파일을 선택하세요. 사진 원본이 모두 준비되면 2번 버튼을 다시 누르세요. 원본을 확인할 수 없는 사진은 임의로 건너뛰지 않습니다.'));
 for(const item of failures){
  const row=newEl('div',undefined,'item'),title=newEl('strong',item.path||'사진');
  const link=newEl('a','원본 사진 열기 ↗');link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';
  const note=newEl('p',item.error,'small'),state=newEl('p','원본 파일 미선택','status');
  const picker=newEl('input');picker.type='file';picker.accept='image/*';
  picker.addEventListener('change',async()=>{try{
   const file=picker.files[0];if(!file)return;
   const info=imageInfo(file,item.url);
   if(!file.type.startsWith('image/'))throw new Error('원본 이미지 파일을 선택해 주세요.');
   manualMedia.set(item.url,{bytes:new Uint8Array(await file.arrayBuffer()),...info});
   state.textContent='원본 파일 선택됨 · '+file.name+' · '+(file.size/1024).toFixed(0)+' KB (사용자 제공 원본, 서버 원본과 바이트 동일성 미확인)';
   state.classList.remove('error');
  }catch(e){state.textContent=fail(e);state.classList.add('error');}});
  row.append(title,document.createElement('br'),link,note,picker,state);root.append(row);
 }
}
async function stash(bytes,type,ext){const hash=await sha256(bytes),path='assets/migrated/'+hash+'.'+ext;
 if(!media.has(path))media.set(path,{bytes,type,hash});
 return path;
}
async function runAudit(){
 if(!source||stageReady)return;
 busy=true;enable();status('source-status','기존 원본을 검사하고 사진을 복사하는 중입니다. 이 단계는 공개 홈페이지를 변경하지 않습니다.');
 try{
  // The successful first load already provides an identified snapshot. Recheck its revision after the photo audit.
  media=new Map();const rewritten=clone(source.data),seen=new Map(),external=new Set(),assetSet=new Set(),failures=new Map(),manualUsed=new Set();let count=0;showFailures([]);
  async function walk(node,base=''){
    for(const [k,v] of Object.entries(node)){
      const field=base?base+'.'+k:k;
      if(v&&typeof v==='object'){await walk(v,field);continue;}
      if(typeof v!=='string'||!v)continue;
      let m;try{m=mediaURL(v,k);}catch(e){throw new Error('사진 주소 검사 실패 · '+field+' · '+fail(e));}if(!m)continue;
      if(m.kind==='external'){external.add(v);continue;}
      if(failures.has(m.url))continue;
      if(seen.has(m.url)){node[k]=seen.get(m.url);continue;}
      if(m.kind==='asset'&&assetSet.has(v))continue;
      try{
       count++;
       status('source-status','원본 사진 검사 중 · '+count+'번째 사진 · '+field);
       const item=await readMedia(m.url,m.kind);
       if(manualMedia.has(m.url))manualUsed.add(m.url);
       if(m.kind==='asset'&&!manualMedia.has(m.url)){assetSet.add(v);continue;}
       const path=await stash(item.bytes,item.type,item.ext);seen.set(m.url,path);node[k]=path;
      }catch(e){failures.set(m.url,{url:m.url,path:field,error:fail(e)});}

    }
  }
  await walk(rewritten);
  if(failures.size){showFailures([...failures.values()]);throw new Error('자동 복사 실패 사진 '+failures.size+'개. 아래 목록의 원본을 확인해 주세요.');}
  status('source-status','사진 복사 완료 · 원본 저장 버전 재확인 중');
  if(String((await oldSnapshot('사진 검사 후 원본 버전 재확인')).revision)!==String(source.revision))throw new Error('사진 복사 중 원본 내용이 변경되었습니다. 최신 저장본으로 다시 시작하세요.');
  // Verify all records were retained before applying the independent banner representation.
  const originalCounts=counts(source.data);if(counts(rewritten)!==originalCounts)throw new Error('목록 개수가 달라져 이전을 중단했습니다.');
  independentBanner(rewritten);
  draft=normalizeDraft(rewritten);
  audit={sourceRevision:source.revision,sourceUpdatedAt:source.updatedAt,verifiedAt:new Date().toISOString(),counts:originalCounts,mediaCount:media.size,mediaBytes:[...media.values()].reduce((n,v)=>n+v.bytes.length,0),existingAssetCount:assetSet.size,externalImageCount:external.size,manuallySuppliedImageCount:manualUsed.size,mediaMap:[...seen.entries()].map(([from,to])=>({from:from.startsWith('data:')?'inline-image':from,to}))};
  status('source-status','검사 통과 · 원본 revision '+source.revision+'\n'+originalCounts+'\n원본 복사 '+media.size+'개 · 기존 GitHub 사진 '+assetSet.size+'개 확인 · 외부 이미지 링크 '+external.size+'개 유지(외부 사이트에 의존) · 직접 선택 원본 '+manualUsed.size+'개(원본 동일성 미확인)');
  render();refreshPreview();
 }catch(e){audit=null;media=new Map();draft=source?normalizeDraft(source.data):null;status('source-status','[이전 준비 v3] '+fail(e)+'\n이전 사본을 저장하지 않았습니다. 기존 사이트는 그대로입니다.',true);}
 finally{busy=false;enable();}
}
async function gh(path,opt={}){
 if(!token)throw new Error('GitHub 저장 연결이 필요합니다.');
 const r=await fetch(API+path,{method:opt.method||'GET',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(opt.body?{'Content-Type':'application/json'}:{})},body:opt.body?JSON.stringify(opt.body):undefined,cache:'no-store',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(60000)});
 if(r.status===404&&opt.allow404)return null;
 if(!r.ok){let msg='';try{msg=(await r.json()).message||'';}catch(_){}throw new Error('GitHub '+r.status+' · '+msg);}
 return r.status===204?null:r.json();
}
async function contents(path,ref='main'){return gh('/contents/'+path+'?ref='+encodeURIComponent(ref),{allow404:true});}
async function readJson(path,ref='main'){const x=await contents(path,ref);if(!x)return null;if(x.encoding!=='base64')throw new Error('이전 사본 크기가 너무 커 직접 읽을 수 없습니다.');return{sha:x.sha,value:JSON.parse(decode.decode(unb64(x.content)))};}
async function writeBlob(bytes){
 if(bytes.length>50*1024*1024)throw new Error('GitHub에 저장할 개별 파일이 50 MiB를 초과합니다.');
 const expected=await gitHash(bytes),r=await gh('/git/blobs',{method:'POST',body:{content:b64(bytes),encoding:'base64'}});
 if(r.sha!==expected)throw new Error('GitHub 파일 해시 검증 실패. 공개 데이터는 변경하지 않았습니다.');
 return r.sha;
}
async function storeStage(){
 if(!token||!draft||!audit||busy)return;
 clearTimeout(timer);busy=true;enable();
 const snapshot=clone(draft),v=version,isInitial=!stageReady;
 status('save-status',isInitial?'검증된 이전 사본 저장 중 (공개 홈페이지는 변경하지 않습니다)':'새 편집기에서 변경 내용을 저장하는 중입니다.');
 try{
  if(isInitial&&String((await oldSnapshot('이전 사본 저장 전 원본 버전 재확인')).revision)!==String(audit.sourceRevision))throw new Error('원본 저장본이 변경되었습니다. 다시 불러오고 검증하세요.');
  const ref=await gh('/git/ref/heads/main'),head=ref.object.sha;
  const existing=await contents(STAGE,head);
  if((existing?.sha||null)!==stageSha)throw new Error('다른 편집자가 이전 사본을 수정했거나 이미 사본이 있습니다. 저장된 이전 사본을 다시 열어 주세요.');
  const commit=await gh('/git/commits/'+head),tree=commit.tree.sha;
  const entries=[];
  // Immutable content-addressed photo assets are copied without recompression.
  let i=0;
  for(const [path,entry] of media){
   status('save-status','사진 원본 저장 '+(++i)+' / '+media.size);
   const existingPhoto=await contents(path,head);
   if(existingPhoto){if(existingPhoto.sha!==await gitHash(entry.bytes))throw new Error('기존 사진 파일의 해시가 일치하지 않습니다.');continue;}
   entries.push({path,mode:'100644',type:'blob',sha:await writeBlob(entry.bytes)});
  }
  if(isInitial){
   const raw=await contents(BACKUP,head);
   if(!raw)entries.push({path:BACKUP,mode:'100644',type:'blob',sha:await writeBlob(utf8.encode(JSON.stringify(source,null,2)))});
  }
  const payload={data:snapshot,revision:new Date().toISOString(),migration:audit,updatedAt:new Date().toISOString()};
  const newSha=await writeBlob(utf8.encode(JSON.stringify(payload,null,2)));
  entries.push({path:STAGE,mode:'100644',type:'blob',sha:newSha});
  const t=await gh('/git/trees',{method:'POST',body:{base_tree:tree,tree:entries}});
  const c=await gh('/git/commits',{method:'POST',body:{message:isInitial?'Prepare verified lab content migration (not live)':'Save staged lab content',tree:t.sha,parents:[head]}});
  // Fast-forward only; a concurrent GitHub change causes a conflict, not overwrite.
  await gh('/git/refs/heads/main',{method:'PATCH',body:{sha:c.sha,force:false}});
  stageSha=newSha;stageReady=true;firstSave=true;dirty=version!==v;
  status('save-status','이전 사본 저장 완료 · '+c.sha.slice(0,12)+'\n공개 홈페이지의 저장 연결은 아직 기존 서버입니다. 원본과 사본을 확인한 뒤 전환해야 합니다.');
  status('edit-status',dirty?'저장할 변경사항 있음':'이전 사본에 저장됨');
  if(isInitial)render();
 }catch(e){dirty=true;status('save-status',fail(e)+'\n기존 공개 홈페이지는 변경하지 않았습니다.',true);status('edit-status','저장 실패 · 다시 확인 필요',true);}
 finally{busy=false;enable();if(dirty&&version!==v&&stageReady&&token)queueSave();}
}
function queueSave(){if(!stageReady||!token||!dirty)return;clearTimeout(timer);timer=setTimeout(()=>{if(busy){queueSave();return;}storeStage();},1200);}
function changed(){version++;dirty=true;status('edit-status',token?'변경사항 자동 저장 예정':'저장 연결 필요');refreshPreview();queueSave();}
function previewData(){
 const d=clone(draft);
 function walk(o){for(const [k,v] of Object.entries(o)){if(v&&typeof v==='object')walk(v);else if(typeof v==='string'&&media.has(v)){const m=media.get(v);o[k]=/^image\/(?:jpeg|png|webp)$/.test(m.type)?'data:'+m.type+';base64,'+b64(m.bytes):'https://raw.githubusercontent.com/eyessunny0910/cnu_lab/main/'+v;}else if(typeof v==='string'&&v.startsWith('assets/migrated/'))o[k]='https://raw.githubusercontent.com/eyessunny0910/cnu_lab/main/'+v;}}
 walk(d);return d;
}
window.getLabDraft=()=>draft?previewData():null;
function refreshPreview(){clearTimeout(previewTimer);previewTimer=setTimeout(()=>{if(!draft)return;const f=$('preview'),target=pageFiles[page]+'?preview=1&v=next-editor-'+Date.now();f.src=target;},250);}
function photoSource(value){if(!value)return '';if(media.has(value)){const m=media.get(value);return URL.createObjectURL(new Blob([m.bytes],{type:m.type}));}if(value.startsWith('assets/migrated/'))return 'https://raw.githubusercontent.com/eyessunny0910/cnu_lab/main/'+value;if(/^(?:\/)?media\//.test(value))return new URL(value.replace(/^\//,''),LEGACY).href;if(/^https?:\/\//i.test(value)||/^data:image\//i.test(value)||value.startsWith('assets/'))return value;return '';}
let previewURLs=[];
function photo(value){const src=photoSource(value);if(!src)return newEl('div','사진 없음','empty-photo');if(src.startsWith('blob:'))previewURLs.push(src);const img=newEl('img',undefined,'image-preview');img.src=src;img.alt='현재 등록된 사진';return img;}
async function upload(file){if(!file)return null;const ext=extFor(file.type,file.name);if(!['jpg','jpeg','png','webp','gif','avif'].includes(ext)||!file.type.startsWith('image/'))throw new Error('JPG, PNG, WebP, GIF, AVIF 사진을 선택해 주세요.');if(file.size>50*1024*1024)throw new Error('GitHub 저장의 안전 제한은 사진당 50 MiB입니다.');return stash(new Uint8Array(await file.arrayBuffer()),file.type,ext);}
function imageInput(owner,key,path){const wrap=newEl('div',undefined,'field');wrap.dataset.path=path;const label=newEl('label',labels[key]||key);wrap.append(label,photo(owner[key]));const input=newEl('input');input.type='file';input.accept='image/jpeg,image/png,image/webp,image/gif,image/avif';input.addEventListener('change',async()=>{try{const value=await upload(input.files[0]);if(value){owner[key]=value;changed();render();}}catch(e){status('edit-status',fail(e),true);}});wrap.append(input,button('사진 삭제',()=>{if(confirm('사진을 삭제할까요?')){owner[key]='';changed();render();}},'danger'));return wrap;}
function textField(owner,key,path,label){const wrap=newEl('div',undefined,'field');wrap.dataset.path=path;const val=owner[key];const title=newEl('label',label||labels[key]||key);wrap.append(title);let input;
 if(typeof val==='boolean'){input=newEl('input');input.type='checkbox';input.checked=val;input.addEventListener('change',()=>{owner[key]=input.checked;changed();});}
 else if(typeof val==='number'){input=newEl('input');input.type='number';input.value=val;if(key==='width'){input.min=25;input.max=100;}input.addEventListener('input',()=>{if(input.value!==''&&Number.isFinite(Number(input.value))){owner[key]=key==='width'?Math.max(25,Math.min(100,Number(input.value))):Number(input.value);changed();}});}
 else{input=newEl(/description|intro|body|caption|note|message|summary|citation|activities|detail/i.test(key)||String(val||'').length>100?'textarea':'input');input.value=val??'';input.addEventListener('input',()=>{owner[key]=input.value;changed();});}
 const inputId='field-'+path.replace(/[^a-zA-Z0-9_-]/g,'-');input.id=inputId;title.htmlFor=inputId;wrap.append(input);return wrap;}
function group(title,open=true){const d=newEl('details',undefined,'group');d.open=open;d.append(newEl('summary',title));const b=newEl('div');d.append(b);return[d,b];}
function renderObject(obj,base,skip=[]){const wrap=newEl('div');for(const k of Object.keys(obj)){if(skip.includes(k))continue;const val=obj[k],path=base?base+'.'+k:k;
 if(Array.isArray(val)){wrap.append(renderArray(val,k,path));}
 else if(val&&typeof val==='object'){const [g,b]=group(labels[k]||k,false);b.append(renderObject(val,path));wrap.append(g);}
 else if(isImageField(k)&&typeof val==='string')wrap.append(imageInput(obj,k,path));
 else wrap.append(textField(obj,k,path));
 }return wrap;}
function renderArray(arr,key,path){
 const [g,b]=group((labels[key]||key)+' ('+arr.length+')',false);g.dataset.path=path;
 arr.forEach((item,i)=>{const box=newEl('div',undefined,'item'),head=newEl('div',undefined,'item-head');head.append(newEl('strong',(i+1)+'. '+(typeof item==='object'?(item.title||item.name||item.label||'항목'):String(item||'항목')).slice(0,45)));
 const move=dir=>{const n=i+dir;if(n<0||n>=arr.length)return;[arr[i],arr[n]]=[arr[n],arr[i]];changed();render();};
 const up=button('↑',()=>move(-1),'muted'),down=button('↓',()=>move(1),'muted');up.disabled=i===0;down.disabled=i===arr.length-1;
 head.append(up,down,button('삭제',()=>{if(confirm('이 항목을 삭제할까요?')){arr.splice(i,1);changed();render();}},'danger'));box.append(head);
 if(item&&typeof item==='object')box.append(renderObject(item,path+'.'+i,key==='research'?['image','imageAlt']:[]));else box.append(textField(arr,String(i),path+'.'+i,'내용'));
 b.append(box);
 });
 b.append(button((labels[key]||key)+' 추가',()=>{const model=defaults[key]??(arr.length&&typeof arr[0]==='object'?Object.fromEntries(Object.keys(arr[0]).map(k=>[k,Array.isArray(arr[0][k])?[]:''])):'');const item=clone(model);if(key==='research'&&item&&typeof item==='object')item.id='research-'+crypto.randomUUID().slice(0,8);arr.push(item);changed();render();},'muted'));
 if(key==='images'||key==='gallery'){const file=newEl('input');file.type='file';file.multiple=true;file.accept='image/jpeg,image/png,image/webp,image/gif,image/avif';file.addEventListener('change',async()=>{try{for(const f of file.files){const p=await upload(f);arr.push(key==='images'?{src:p,alt:'',caption:'',width:100}:{...clone(defaults.gallery),image:p});}changed();render();}catch(e){status('edit-status',fail(e),true);}});b.append(newEl('p','여러 사진 한 번에 추가','small'),file);}
 return g;
}
function bannerFields(d){const [g,b]=group('메인 사진 여러 장 넣기',true),grid=newEl('div',undefined,'banner-grid');if(!Array.isArray(d.hero.images))independentBanner(d);
 const images=d.hero.images;
 for(let i=0;i<3;i++){const cell=newEl('div',undefined,'banner-slot');cell.append(newEl('strong',(i+1)+'번 사진'),photo(images[i]?.src||images[i]?.image||''));const file=newEl('input');file.type='file';file.accept='image/jpeg,image/png,image/webp,image/gif,image/avif';file.addEventListener('change',async()=>{try{const p=await upload(file.files[0]);if(p){while(images.length<=i)images.push({src:'',alt:''});images[i]={...images[i],src:p};changed();render();}}catch(e){status('edit-status',fail(e),true);}});cell.append(file,button('삭제',()=>{if(images[i]&&confirm('이 배너 사진을 삭제할까요?')){images[i]={...images[i],src:'',image:''};changed();render();}},'danger'));grid.append(cell);}
 b.append(grid,newEl('p','권장 1920 × 300px · 사진당 최대 50 MiB · 이름 지정 없이 업로드 · 5초 자동 전환','small'));return g;}
function render(){
 for(const u of previewURLs)URL.revokeObjectURL(u);previewURLs=[];
 if(!draft)return;$('workspace').hidden=false;$('pane-title').textContent=pages[page];
 const tabs=$('tabs');tabs.replaceChildren();for(const [k,label] of Object.entries(pages)){const b=button(label,()=>{page=k;render();refreshPreview();});b.className=k===page?'active':'';tabs.append(b);}
 const fields=$('fields');fields.replaceChildren();if(!stageReady)fields.append(newEl('p','원본 보호를 위해 이전 사본 저장 전에는 읽기·미리보기만 가능합니다.','notice'));
 const fs=newEl('fieldset');fs.style.cssText='border:0;margin:0;padding:0;min-width:0';fs.disabled=!stageReady;fields.append(fs);
 const obj=(key,skip=[])=>{const [g,b]=group(labels[key]||key,true);b.append(renderObject(draft[key],key,skip));fs.append(g);};
 const arr=key=>fs.append(renderArray(draft[key],key,key));
 if(page==='home'){fs.append(bannerFields(draft));obj('hero',['image','imageAlt','images']);obj('about');arr('crops');arr('methodSteps');arr('highlights');}
 if(page==='research'){arr('research');arr('resources');}
 if(page==='professor')obj('professor');
 if(page==='members'){arr('members');arr('alumni');}
 if(page==='publications')arr('publications');
 if(page==='gallery')arr('gallery');
 if(page==='contact')obj('contact');
 if(page==='common')obj('site');
 const [copy,b]=group('페이지 제목 · 버튼 · 안내 문구',false);for(const [k,label] of window.LAB_MODEL.fields[page])b.append(textField(draft.copy[page],k,'copy.'+page+'.'+k,label));for(const k of Object.keys(draft.copy[page]).filter(k=>!window.LAB_MODEL.fields[page].some(row=>row[0]===k)))b.append(textField(draft.copy[page],k,'copy.'+page+'.'+k));fs.append(copy);
 const [sec,sb]=group('영역 표시 · 숨기기',false);for(const [k,label] of window.LAB_MODEL.sections[page])sb.append(textField(draft.sections[page],k,'sections.'+page+'.'+k,label));fs.append(sec);
 if(page!=='common')fs.append(renderArray(draft.blocks[page], 'blocks','blocks.'+page));
}
$('load-old').addEventListener('click',async()=>{if(dirty&&!confirm('저장되지 않은 새 편집기 변경을 버리고 원본을 불러올까요?'))return;busy=true;enable();try{source=await oldSnapshot('기존 최신 데이터 불러오기');manualMedia.clear();verifiedMedia.clear();showFailures([]);draft=normalizeDraft(source.data);independentBanner(draft);audit=null;stageReady=false;stageSha=null;dirty=false;media=new Map();status('source-status','기존 최신 저장본 읽기 성공 · revision '+source.revision+'\n'+counts(source.data));render();refreshPreview();}catch(e){status('source-status',fail(e)+'\n기존 홈페이지를 변경하지 않았습니다.',true);}finally{busy=false;enable();}});
$('audit').addEventListener('click',runAudit);
$('connect').addEventListener('click',async()=>{const t=$('token').value.trim();$('token').value='';if(!t){status('auth-status','GitHub 토큰을 입력해 주세요.',true);return;}token=t;busy=true;enable();try{const r=await gh('');if(r.full_name!=='eyessunny0910/cnu_lab')throw new Error('저장소가 일치하지 않습니다.');await gh('/git/ref/heads/main');status('auth-status','저장소 연결 확인 · 토큰은 현재 탭 메모리에만 유지됩니다. 쓰기 권한은 실제 저장 시 확인됩니다.');}catch(e){token='';status('auth-status',fail(e),true);}finally{busy=false;enable();}});
$('disconnect').addEventListener('click',()=>{token='';clearTimeout(timer);status('auth-status','연결 해제됨.');enable();});
$('load-stage').addEventListener('click',async()=>{if(dirty&&!confirm('저장되지 않은 변경을 버릴까요?'))return;busy=true;enable();try{const s=await readJson(STAGE);if(!s||!validData(s.value.data)||!s.value.migration)throw new Error('아직 검증된 이전 사본이 없습니다.');draft=normalizeDraft(s.value.data);independentBanner(draft);audit=s.value.migration;stageSha=s.sha;stageReady=true;dirty=false;source=null;media=new Map();status('source-status','GitHub 이전 사본 열기 완료 · 원본 revision '+audit.sourceRevision);status('save-status','이전 사본 편집이 가능합니다. 아직 공개 전환 전입니다.');render();refreshPreview();}catch(e){status('save-status',fail(e),true);}finally{busy=false;enable();}});
$('stage-save').addEventListener('click',storeStage);
$('backup').addEventListener('click',()=>{if(!source)return;const url=URL.createObjectURL(new Blob([JSON.stringify(source,null,2)],{type:'application/json'}));const a=newEl('a');a.href=url;a.download='cgbl-original-revision-'+String(source.revision).replace(/[^a-z0-9_-]/gi,'_')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
$('reload-preview').addEventListener('click',refreshPreview);
window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==$('preview').contentWindow||e.data?.type!=='lab-edit-field')return;const path=String(e.data.path||'');const fields=[...$('fields').querySelectorAll('[data-path]')];const node=fields.find(x=>x.dataset.path===path);if(node){for(let p=node.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;node.scrollIntoView({block:'center',behavior:'smooth'});node.querySelector('input,textarea')?.focus();}});
window.addEventListener('beforeunload',e=>{if(dirty||busy){e.preventDefault();e.returnValue='';}});
enable();
})();