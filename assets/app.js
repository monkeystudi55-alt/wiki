{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
// 첫 화면: 분야 고르기와 주제 찾기
const br=$('#br');
if(br){
  const q=$('#q'),clean=s=>s.toLowerCase().replace(/\s/g,'');let cat=+(location.hash.match(/^#c(\d+)$/)||[0,br.dataset.open])[1];if(!$$('.grp')[cat])cat=0;
  const show=()=>{const k=clean(q.value);let hit=0;
    $$('.grp').forEach((g,i)=>{const name=clean($('h2',g).textContent);let n=0;
      $$('.tp',g).forEach(t=>{const ok=!k||(clean($('span',t).textContent)+name).includes(k);t.hidden=!ok;n+=ok});
      g.hidden=k?!n:i!==cat;hit+=g.hidden?0:n});
    $('#none').hidden=hit>0;$$('[data-c]').forEach((b,i)=>b.setAttribute('aria-pressed',!k&&i===cat))};
  q.oninput=show;q.onkeydown=e=>{if(e.key==='Enter')br.scrollIntoView()};
  $$('[data-c]').forEach((b,i)=>b.onclick=()=>{cat=i;q.value='';show()});show();if(/^#c\d/.test(location.hash))br.scrollIntoView();
}
// 준비 중인 주제 이름을 누르면 알려 준다(폰에는 title이 안 보인다)
let tip;$$('.soon').forEach(s=>s.onclick=()=>{tip?.remove();tip=document.createElement('div');tip.id='tip';tip.setAttribute('role','status');tip.textContent=s.title;document.body.append(tip);const t=tip;setTimeout(()=>t.remove(),2200)});
// 주제 화면: 출처 미리보기와 목차 위치 표시
const sheet=$('#sheet');
if(sheet){
  $$('a[data-ref]').forEach(a=>a.onclick=e=>{const li=$('#ref-'+a.dataset.ref);if(!li||!sheet.showModal)return;e.preventDefault();
    const c=li.cloneNode(true),b=$('.btn',c);sheet.replaceChildren();
    if(b){const k=document.createElement('p'),o=document.createElement('p'),s=document.createElement('b');k.className='kind';k.textContent=b.dataset.kind;s.textContent=b.dataset.one;o.append(s);sheet.append(k,o);b.remove();b.classList.add('on')}
    const p=document.createElement('p');p.append(...c.childNodes);sheet.append(p);if(b)sheet.append(b);
    const x=document.createElement('button');x.className='btn';x.textContent='닫기';x.onclick=()=>sheet.close();sheet.append(x);sheet.showModal()});
  sheet.onclick=e=>{if(e.target===sheet)sheet.close()};
  const hs=$$('.gw h2[id]'),tb=$$('.rail .toc a'),spy=()=>{let n=-1;hs.forEach((h,i)=>{if(h.getBoundingClientRect().top<140)n=i});tb.forEach((t,i)=>t.classList.toggle('on',i===n))};
  addEventListener('scroll',spy,{passive:true});spy();
}
}
