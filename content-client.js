const labService = 'https://cnu-crop-genomics-lab.youngjun-moo-0109.chatgpt.site/';
window.LAB_CONTENT_URL = location.origin === 'https://eyessunny0910.github.io' ? labService + 'api/content' : 'api/content';
window.LAB_MEDIA_BASE = location.origin === 'https://eyessunny0910.github.io' ? labService : '';
const labIsGithub=location.origin==='https://eyessunny0910.github.io';
const legacyContentUrl=window.LAB_CONTENT_URL;
const liveContentUrl='content/live.json';
const validLabValue=v=>v&&typeof v==='object'&&v.revision!==undefined&&v.revision!==null&&v.data&&v.data.site&&v.data.hero&&Array.isArray(v.data.research);
let liveSeen=false;
window.LAB_FETCH_CONTENT=async ()=>{
  if(labIsGithub){
    const live=await fetch(liveContentUrl,{cache:'no-store',signal:AbortSignal.timeout(8000),credentials:'omit'});
    if(live.ok){
      const v=await live.json();
      if(!validLabValue(v)||v.schema!==1)throw Error('새 공개 저장본 형식 오류');
      liveSeen=true;window.LAB_CONTENT_URL=liveContentUrl;window.LAB_MEDIA_BASE='';
      return {...v,revision:'github:'+v.revision};
    }
    if(live.status!==404||liveSeen)throw Error('새 공개 저장본 연결 실패');
  }
  const r=await fetch(legacyContentUrl,{cache:'no-store',signal:AbortSignal.timeout(8000),credentials:'omit'});
  if(!r.ok)throw Error('기존 저장본 연결 실패');
  const v=await r.json();if(!validLabValue(v))throw Error('기존 저장본 형식 오류');
  return {...v,revision:'legacy:'+v.revision};
};
window.LAB_READY = (async () => {
  window.LAB_REVISION = -1;
  const editorOrigin=new URL(labService).origin;
  const isEditorFrame=location.origin==='https://eyessunny0910.github.io' && parent!==window &&
    new URLSearchParams(location.search).get('preview')==='editor';
  if(isEditorFrame){
    const draft=await new Promise(resolve=>{
      const receive=event=>{
        if(event.origin!==editorOrigin||event.source!==parent||event.data?.type!=='lab-preview-draft')return;
        window.removeEventListener('message',receive);
        clearTimeout(timeout);
        resolve(event.data.data);
      };
      const timeout=setTimeout(()=>{window.removeEventListener('message',receive);resolve(null);},6500);
      window.addEventListener('message',receive);
      parent.postMessage({type:'lab-preview-ready',page:location.pathname.split('/').pop()||'index.html'},editorOrigin);
    });
    if(draft){
      window.LAB_DATA=draft;
      window.LAB_PREVIEW_ORIGIN=editorOrigin;
      window.addEventListener('message',event=>{
        if(event.origin===editorOrigin&&event.source===parent&&event.data?.type==='lab-preview-refresh')location.reload();
      });
      return;
    }
  }
  if (location.protocol === 'file:' || ['1','recovered'].includes(new URLSearchParams(location.search).get('preview')) && document.body?.dataset.page) return;
  try {
    const value = await window.LAB_FETCH_CONTENT();
    window.LAB_DATA = value.data;
    window.LAB_REVISION = value.revision;
    window.LAB_UPDATED_AT = value.updatedAt;
    window.LAB_SERVER_CONNECTED = true;
  } catch (_) { window.LAB_SERVER_CONNECTED = false; }
})();
