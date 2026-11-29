const labService = 'https://cnu-crop-genomics-lab.youngjun-moo-0109.chatgpt.site/';
window.LAB_CONTENT_URL = ['https://eyessunny0910.github.io','https://cnu-crop-genomics-lab.github.io'].includes(location.origin) ? labService + 'api/content' : 'api/content';
window.LAB_MEDIA_BASE = ['https://eyessunny0910.github.io','https://cnu-crop-genomics-lab.github.io'].includes(location.origin) ? labService : '';
const validLabValue=v=>v&&typeof v==='object'&&v.revision!==undefined&&v.revision!==null&&v.data&&v.data.site&&v.data.hero&&Array.isArray(v.data.research);
// Use the existing authenticated editor's public read API only. No migration or GitHub token is needed.
window.LAB_FETCH_CONTENT=async ()=>{
  const r=await fetch(window.LAB_CONTENT_URL,{cache:'no-store',signal:AbortSignal.timeout(8000),credentials:'omit'});
  if(!r.ok)throw Error('공유 저장본 연결 실패');
  const v=await r.json();if(!validLabValue(v))throw Error('공유 저장본 형식 오류');
  return {...v,revision:'legacy:'+v.revision};
};
window.LAB_READY = (async () => {
  window.LAB_REVISION = -1;
  const editorOrigin=new URL(labService).origin;
  const isEditorFrame=['https://eyessunny0910.github.io','https://cnu-crop-genomics-lab.github.io'].includes(location.origin) && parent!==window &&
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
