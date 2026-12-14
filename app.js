/* No Shutdown: the page. Terminals, command drills, guided tasks, a sandbox and a cheat sheet on top of the IOS
   simulator in ios.js and the content in content.js. All text that comes from typing is shown with textContent. */
(function(){
'use strict';
const $=(s,r)=>(r||document).querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};
function el(tag,attrs,...kids){const e=document.createElement(tag);if(attrs)for(const[k,v]of Object.entries(attrs)){if(v==null||v===false)continue;if(k==='class')e.className=v;else if(k==='text')e.textContent=v;else if(k==='html')e.innerHTML=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else e.setAttribute(k,v===true?'':v);}
  kids.flat().forEach(k=>{if(k==null||k===false)return;e.append(k.nodeType?k:document.createTextNode(String(k)));});return e;}

/* icons as inline SVG, so they look the same on every phone and computer (some symbol characters show as empty boxes) */
const ICONS={
  router:'<circle cx="12" cy="12" r="9"/><path d="M12 5.5v4M10.3 7.2 12 5.5l1.7 1.7M12 18.5v-4M10.3 16.8 12 18.5l1.7-1.7M5.5 12h4M7.2 10.3 5.5 12l1.7 1.7M18.5 12h-4M16.8 10.3l1.7 1.7-1.7 1.7"/>',
  switch:'<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M7 10h10M15 8l2 2-2 2M17 14H7M9 12l-2 2 2 2"/>',
  pc:'<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8 20h8"/>',
  print:'<path d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><rect x="7" y="14" width="10" height="7"/>',
  edit:'<path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/>'};
function ico(name){const s=el('span',{class:'ico','aria-hidden':'true',html:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`});return s;}
const devIco=d=>ico(d.type==='router'?'router':d.type==='switch'?'switch':'pc');

const escH=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const add=(p,...kids)=>kids.forEach(k=>{if(k!=null&&k!==false)p.append(k);});
const isDesktop=()=>window.matchMedia&&matchMedia('(hover:hover) and (pointer:fine)').matches;
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};

/* ---------------- stats ---------------- */
const S={drill:store.get('ns_drill',{right:0,tried:0,streak:0,best:0}),tasks:store.get('ns_tasks',{}),labs:store.get('ns_labs',0)};
// streak and accuracy live in the Drills view, tasks done in a badge on the Tasks tab
function renderStats(){const st=$('#sStreak'),ac=$('#sAcc');if(st)st.textContent=S.drill.streak;if(ac)ac.textContent=S.drill.tried?Math.round(100*S.drill.right/S.drill.tried)+'%':'–';
  $('#sTasks').textContent=`${Object.values(S.tasks).filter(t=>t.done).length}/${CS.TASKS.length}`;}

/* ---------------- a terminal attached to one device ---------------- */
function Terminal(dev,net,onRun){
  const outEl=el('div',{class:'tout',role:'log','aria-live':'polite','aria-label':`${dev.name||'device'} console output`});
  const pEl=el('span',{class:'tp'}),inp=el('input',{type:'text',autocomplete:'off',autocapitalize:'off',autocorrect:'off',spellcheck:'false','aria-label':'Command',enterkeyhint:'send'});
  const keys=el('div',{class:'tkeys'},...[['Tab','tab'],['?','help'],['↑','up'],['↓','down'],['Ctrl+Z','end']].map(([t,k])=>el('button',{type:'button','data-k':k,text:t})));
  const root=el('div',{class:'term'},outEl,el('div',{class:'tin'},pEl,inp),keys);
  const hist=[];let hi=0;
  const line=(t,c)=>{const d=el('div',{class:c||'out'});d.textContent=t;outEl.append(d);};
  function print(lines){lines.forEach(x=>line(x.t,x.c));while(outEl.childNodes.length>500)outEl.firstChild.remove();outEl.scrollTop=outEl.scrollHeight;}
  function pending(){return IOS.pendingPrompt(dev);}
  function refresh(){const p=pending();pEl.textContent=p?p.prompt:IOS.prompt(dev);inp.type=p&&p.mask?'password':'text';}
  function echo(text){const d=el('div',{class:'cmd'});d.append(el('span',{class:'p',text:pEl.textContent}),document.createTextNode(text));outEl.append(d);}
  function submit(text,isHelp){
    const p=pending();echo(p&&p.mask?'':text);
    if(!p&&text.trim()&&!isHelp){hist.push(text);}hi=hist.length;
    const res=IOS.run(dev,text,net);print(res);
    const holder=dev.type==='pc'&&!dev.session.length?dev:IOS.activeDev(dev);
    inp.value=isHelp&&holder.refill!=null?holder.refill:'';delete holder.refill;if(dev.refill!=null)delete dev.refill;
    refresh();outEl.scrollTop=outEl.scrollHeight;if(onRun)onRun(text,res);
  }
  const mode=()=>dev.type==='pc'?IOS.activeMode(dev):dev.mode;
  function key(k){
    if(k==='tab'){if(pending())return;const before=inp.value;const m=mode();inp.value=IOS.complete(m,before,IOS.activeDev(dev));}
    else if(k==='help'){if(pending())return;submit(inp.value+'?',true);}
    else if(k==='up'){if(hi>0){hi--;inp.value=hist[hi];}}
    else if(k==='down'){if(hi<hist.length-1){hi++;inp.value=hist[hi];}else{hi=hist.length;inp.value='';}}
    else if(k==='end'){submit('^Z');}
    inp.focus();
  }
  inp.addEventListener('keydown',e=>{
    if(e.key==='Enter'){e.preventDefault();submit(inp.value);}
    else if(e.key==='Tab'&&!e.shiftKey&&!pending()){
      const completed=IOS.complete(mode(),inp.value,IOS.activeDev(dev));
      if(completed!==inp.value){e.preventDefault();inp.value=completed;}
    }
    else if(e.key==='?'&&!pending()){e.preventDefault();key('help');}
    else if(e.key==='ArrowUp'){e.preventDefault();key('up');}
    else if(e.key==='ArrowDown'){e.preventDefault();key('down');}
    else if((e.key==='z'||e.key==='Z')&&e.ctrlKey){e.preventDefault();key('end');}
  });
  // some phone keyboards don't send a usable keydown for "?"
  inp.addEventListener('input',()=>{if(!pending()&&inp.value.endsWith('?')){const v=inp.value.slice(0,-1);inp.value=v;submit(v+'?',true);}});
  keys.addEventListener('click',e=>{const b=e.target.closest('button');if(b)key(b.dataset.k);});
  outEl.addEventListener('click',()=>{if(!window.getSelection().toString())inp.focus();});
  refresh();
  return {root,print,refresh,focus:()=>inp.focus({preventScroll:true}),input:inp,submit,line};
}
/* a PC: IP Configuration form plus a command prompt */
function PCPanel(pc,net,onChange){
  const pid=String(pc.name).replace(/[^A-Za-z0-9_-]/g,"-").replace(/^(?=\d)/,"pc"); // a valid HTML id, even for names like 124-1
  const term=Terminal(pc,net,onChange);
  const f=k=>el('input',{id:`${pid}-${k}`,inputmode:'decimal',autocomplete:'off',spellcheck:'false',value:pc[k]||'',placeholder:k==='mask'?'255.255.255.0':'0.0.0.0'});
  const ip=f('ip'),mask=f('mask'),gw=f('gw');
  const form=el('div',{class:'ipform'},el('label',{for:ip.id,text:'IPv4 Address'}),ip,el('label',{for:mask.id,text:'Subnet Mask'}),mask,el('label',{for:gw.id,text:'Default Gateway'}),gw,
    el('div',{class:'dim',style:'grid-column:1/-1;font-size:13px',text:'Changes apply as you type. Use dotted decimal for the IPv4 subnet mask.'}));
  // IPv6 fields for tasks that need them (address, prefix length, gateway), like Packet Tracer's IPv6 Configuration
  const v6=pc.v6form?{ip:el('input',{id:`${pid}-ip6`,autocomplete:'off',autocapitalize:'off',spellcheck:'false',value:pc.ip6||'',placeholder:'2001:db8:acad:1::10'}),
    p:el('input',{id:`${pid}-p6`,inputmode:'numeric',autocomplete:'off',value:pc.p6!=null?String(pc.p6):'64',placeholder:'64'}),
    gw:el('input',{id:`${pid}-gw6`,autocomplete:'off',autocapitalize:'off',spellcheck:'false',value:pc.gw6||'',placeholder:'fe80::1'})}:null;
  if(v6&&pc.llform)v6.ll=el('input',{id:`${pid}-ll6`,autocomplete:'off',autocapitalize:'off',spellcheck:'false',value:pc.ll6||'',placeholder:'fe80::2'});
  const dns=pc.dnsform?el('input',{id:`${pid}-dns`,inputmode:'decimal',autocomplete:'off',spellcheck:'false',value:pc.dns||'',placeholder:'0.0.0.0'}):null;
  if(dns){form.insertBefore(el('label',{for:dns.id,text:'DNS Server'}),form.lastChild);form.insertBefore(dns,form.lastChild);}
  if(v6){form.insertBefore(el('div',{class:'dim',style:'grid-column:1/-1;font-size:12px;margin-top:6px',text:'IPv6 Configuration'}),form.lastChild);
    [['IPv6 Address',v6.ip],['Prefix Length',v6.p],['IPv6 Gateway',v6.gw],...(v6.ll?[['Link Local Address',v6.ll]]:[])].forEach(([t,x])=>{form.insertBefore(el('label',{for:x.id,text:t}),form.lastChild);form.insertBefore(x,form.lastChild);});}
  const v6ok=t=>/^[0-9a-f:]+$/i.test(t)&&t.includes(':')?t.toLowerCase():null;
  const sync=()=>{const v=x=>{const t=x.value.trim();return IOS.ip2n(t)!=null?t:null;};pc.ip=v(ip);pc.mask=IOS.isMask(IOS.ip2n(mask.value.trim()))?mask.value.trim():null;pc.gw=v(gw);
    if(v6){let a=v6.ip.value.trim(),p=v6.p.value.trim();const m=a.match(/^(.*?)\s*\/\s*(\d{1,3})$/);if(m){a=m[1];p=m[2];}pc.ip6=v6ok(a);pc.p6=/^\d{1,3}$/.test(p)?Number(p):null;pc.gw6=v6ok(v6.gw.value.trim());if(v6.ll)pc.ll6=v6ok(v6.ll.value.trim());}
    if(dns)pc.dns=v(dns);
    if(onChange)onChange();};
  [ip,mask,gw,...(dns?[dns]:[]),...(v6?[v6.ip,v6.p,v6.gw,...(v6.ll?[v6.ll]:[])]:[])].forEach(x=>x.addEventListener('input',sync));if(v6){pc.p6=pc.p6!=null?pc.p6:64;}
  const bIP=el('button',{class:'on',type:'button',text:'IP Configuration'}),bCmd=el('button',{type:'button',text:'Command Prompt'});
  // a Web Browser, like the PC's Desktop app in Packet Tracer, for tasks whose network has web servers (net.web)
  let web=null,bWeb=null;
  if(net&&net.web){const url=el('input',{id:`${pid}-url`,class:'mono',autocomplete:'off',autocapitalize:'off',spellcheck:'false',placeholder:'www.example.srv','aria-label':'URL'});
    const page=el('div',{class:'webpage','aria-live':'polite'},el('div',{class:'dim',text:'Type a web address and choose Go.'}));
    const goWeb=()=>{const r=IOS.browse(net,pc,url.value);page.textContent='';
      if(r.ok)page.append(el('h4',{text:r.page.title}),...r.page.lines.map(t=>el('p',{text:t})));
      else page.append(el('p',{class:'bad',text:r.msg}),el('p',{class:'dim',text:r.msg==='Host Name Unresolved'?'The name couldn’t be looked up. Check that this PC has an IPv4 address, mask and gateway that work, and the right DNS server.':r.msg==='Request Timeout'?'The name was found, but the server didn’t answer. Check the settings on the path to it (for an IPv6 site: this PC’s IPv6 address, prefix and gateway, and the router interface on this LAN).':''}));
      if(onChange)onChange();};
    url.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();goWeb();}});
    web=el('div',{class:'webform'},el('div',{class:'row'},el('label',{for:url.id,class:'dim mono',text:'URL'}),url,el('button',{class:'btn small primary',type:'button',text:'Go',onclick:goWeb})),page);web.url=url;
    bWeb=el('button',{type:'button',text:'Web Browser'});}
  const show=(w,focus=false)=>{form.hidden=w!=='ip';term.root.hidden=w!=='cmd';bIP.classList.toggle('on',w==='ip');bCmd.classList.toggle('on',w==='cmd');
    if(web){web.hidden=w!=='web';bWeb.classList.toggle('on',w==='web');if(w==='web'&&focus)web.url.focus();}if(w==='cmd'&&focus)term.focus();};
  bIP.onclick=()=>show('ip');bCmd.onclick=()=>show('cmd',isDesktop());if(bWeb)bWeb.onclick=()=>show('web',isDesktop());
  const root=el('div',{class:'pcpanel'},el('div',{class:'dtabs pct'},bIP,bCmd,bWeb),form,term.root,web);
  show(pc.ip?'cmd':'ip');
  return {root,term,show,focus:()=>{if(!form.hidden)ip.focus();else term.focus();}};
}

/* ---------------- views ---------------- */
let view=null;
function go(v,arg){
  view=v;$$('#tabs .tab').forEach(b=>b.classList.toggle('on',b.dataset.v===v));$('#cheatBtn').classList.toggle('on',v==='cheat');
  ['path','drills','tasks','lab','sandbox','cheat'].forEach(k=>{$('#v-'+k).hidden=k!==v;});
  document.body.classList.toggle('pl-focus',false);
  if(v!=='cheat')cheatBack=null;
  if(v!=='drills'&&v!=='cheat'&&Drills.inSession)Drills.endSession();
  if(v==='path')Path.map();
  if(v==='drills')Drills.start();
  if(v==='tasks'){if(arg)Tasks.open(arg.id,arg.params);else Tasks.list();}
  if(v==='lab')Lab.start(arg&&arg.lab);
  if(v==='sandbox')Sandbox.start();
  if(v==='cheat')Cheat.render();
}
// the book button opens the cheat sheet; pressing it again puts back exactly what was on screen before
// (an unfinished drill, lesson, task or lab included), since the other sections are only hidden, not redrawn
let cheatBack=null;
$('#cheatBtn').onclick=()=>{
  const btn=$('#cheatBtn');
  if(view==='cheat'){
    const b=cheatBack;cheatBack=null;btn.setAttribute('aria-pressed','false');
    if(!b){try{history.replaceState(null,'',location.pathname);}catch(e){}store.set('ns_tab','path');go('path');return;}
    view=b.view;['path','drills','tasks','lab','sandbox','cheat'].forEach(k=>{$('#v-'+k).hidden=k!==b.shown;});
    $$('#tabs .tab').forEach(t=>t.classList.toggle('on',t.dataset.v===b.tab));btn.classList.remove('on');
    document.body.classList.toggle('pl-focus',b.focus);
    try{history.replaceState(null,'',b.url);}catch(e){}store.set('ns_tab',b.tab||'path');
    window.scrollTo(0,b.y);return;}
  const on=$('#tabs .tab.on');
  const back={view,shown:['path','drills','tasks','lab','sandbox'].find(k=>!$('#v-'+k).hidden)||'path',tab:on?on.dataset.v:null,url:location.href,y:window.scrollY,focus:document.body.classList.contains('pl-focus')};
  try{history.replaceState(null,'',location.pathname+'?tab=cheat');}catch(e){}store.set('ns_tab','cheat');go('cheat');cheatBack=back;btn.setAttribute('aria-pressed','true');window.scrollTo(0,0);};
$$('#tabs .tab').forEach(b=>b.onclick=()=>{try{history.replaceState(null,'',location.pathname+(b.dataset.v==='path'?'':'?tab='+b.dataset.v));}catch(e){}store.set('ns_tab',b.dataset.v);if(b.dataset.v==='drills'&&Drills.inSession)Drills.endSession();go(b.dataset.v);});

/* ---------------- drills ---------------- */
const Drills=(()=>{
  let group='All',queue=[],cur=null,missedNow=false,shown=false,sess=null;
  const reviewGroup='Missed commands';
  const saved=store.get('ns_command_review',[]);
  // Older review keys included the wording of the prompt.
  const missed=new Set(Array.isArray(saved)?saved.filter(k=>typeof k==='string').map(k=>k.split('|',4).join('|')):[]);
  const commandKey=d=>[d.g,d.dev,d.mode,d.ids.join(',')].join('|');
  function remember(d,needsReview){
    const key=commandKey(d);
    if(needsReview)missed.add(key);else missed.delete(key);
    store.set('ns_command_review',[...missed]);
    if(sess&&cur&&!cur.reported){cur.reported=true;if(!cur.retry)sess.onResult(!needsReview);}
  }
  // a missed drill comes back: a few questions later in free practice, at the end of a path session
  function requeue(){if(sess){if(sess.extra<3){sess.q.push({i:cur.i,retry:true});sess.extra++;}}else queue.splice(Math.min(3,queue.length),0,cur.i);}
  const groups=['All',reviewGroup,...new Set(CS.DRILLS.map(d=>d.g))];
  const root=$('#v-drills');
  function fill(){const pool=CS.DRILLS.map((d,i)=>i).filter(i=>group==='All'||(group===reviewGroup?missed.has(commandKey(CS.DRILLS[i])):CS.DRILLS[i].g===group));queue=queue.concat(shuffle(pool));}
  function nextItem(){
    if(sess){if(!sess.q.length){const s=sess;sess=null;cur=null;s.onDone();return;}
      const it=sess.q.shift(),dr=CS.DRILLS[it.i],v=dr.gen?dr.gen():{};
      const dev=IOS.newDevice(dr.dev,dr.dev==='router'?pickName('R'):dr.dev==='switch'?pickName('S'):'PC1');
      if(dr.dev!=='pc'){dev.mode=dr.mode;dev.ctx=dr.ctx||null;if(dr.mode==='line')dev.vtyRange=[0,dev.vtyMax];}
      cur={i:it.i,dr,v,dev,retry:!!it.retry};missedNow=false;shown=false;render();return;}
    if(group===reviewGroup)queue=queue.filter(i=>missed.has(commandKey(CS.DRILLS[i])));
    if(!queue.length)fill();
    if(!queue.length){
      root.replaceChildren(el('h2',{text:'Missed commands'}),el('p',{text:'Your review queue is clear. Commands you miss in Drills will appear here.'}),el('button',{type:'button',class:'btn primary',text:'Back to all commands',onclick:()=>{group='All';nextItem();}}));
      cur=null;return;
    }
    const i=queue.shift(),dr=CS.DRILLS[i],v=dr.gen?dr.gen():{};
    const dev=IOS.newDevice(dr.dev,dr.dev==='router'?pickName('R'):dr.dev==='switch'?pickName('S'):'PC1');
    if(dr.dev!=='pc'){dev.mode=dr.mode;dev.ctx=dr.ctx||null;if(dr.mode==='line')dev.vtyRange=[0,dev.vtyMax];}
    cur={i,dr,v,dev};missedNow=false;shown=false;render();
  }
  const pickName=p=>p==='R'?CS.pick(['R1','R2','Branch','HQ']):CS.pick(['S1','S2','Access1']);
  const txt=(x,v)=>typeof x==='function'?x(v):x;
  function render(){
    const {dr,v,dev}=cur;root.textContent='';
    const picker=el('select',{id:'drillTopic',onchange:e=>{group=e.target.value;queue=[];nextItem();}},...groups.map(g=>el('option',{value:g,text:g===reviewGroup?g+' ('+missed.size+')':g})));
    picker.value=group;
    const chips=el('div',{class:'drill-picker'},el('label',{for:'drillTopic',text:'Practice topic'}),picker);
    const updateReviewCount=()=>{picker.options[groups.indexOf(reviewGroup)].textContent=reviewGroup+' ('+missed.size+')';};
    const inp=el('input',{id:'din',autocomplete:'off',autocapitalize:'off',autocorrect:'off',spellcheck:'false','aria-label':'Your command','aria-describedby':'dq',enterkeyhint:'go',placeholder:'Enter one IOS command'});
    const fb=el('div',{class:'dfb',id:'dfb','aria-live':'polite'});
    const check=el('button',{class:'btn primary',type:'button',text:'Check'}),showB=el('button',{class:'btn',type:'button',text:'Hint'}),skip=el('button',{class:'btn ghost',type:'button',text:'Skip'});
    root.append(sess?sess.strip(cur):el('div',{class:'dmeta'},el('span',{text:`${dr.g} · ${dr.dev==='pc'?'PC':dr.dev==='router'?'router':'switch'}`}),el('span',{class:'dstat'},el('span',null,'Streak ',el('b',{id:'sStreak',text:String(S.drill.streak)}),` · best ${S.drill.best}`),el('span',null,'Right ',el('b',{id:'sAcc',text:S.drill.tried?Math.round(100*S.drill.right/S.drill.tried)+'%':'–'})))),sess?'':chips,
      el('div',{class:'dpurpose',id:'dq',text:txt(dr.purpose,v)}),
      el('div',{class:'dbox'},el('span',{class:'tp',text:IOS.prompt(dev)}),inp),fb,el('div',{class:'dacts'},check,showB,skip),
      el('p',{class:'dim',style:'font-size:13px;margin-top:14px',text:'Type one command at the prompt shown, then press Enter or choose Check. Valid IOS abbreviations count. Tab completes a partial command when possible.'}));
    const recordMiss=()=>{
      if(missedNow)return;
      remember(dr,true);updateReviewCount();missedNow=true;S.drill.tried++;S.drill.streak=0;
      store.set('ns_drill',S.drill);renderStats();requeue();
    };
    const answer=()=>{
      const t=inp.value;if(!t.trim()){fb.textContent='Type the command first.';return;}
      if(fb.dataset.done){nextItem();return;}
      const r=IOS.parse(dr.mode==='pc'?'pc':dr.mode,t,dev);fb.textContent='';
      const right=r.ok&&dr.ids.includes(r.id)&&(!dr.check||dr.check(r.args,v));
      if(right){
        if(!missedNow&&!shown){remember(dr,false);updateReviewCount();S.drill.right++;S.drill.streak++;S.drill.best=Math.max(S.drill.best,S.drill.streak);}
        S.drill.tried+=missedNow||shown?0:1;store.set('ns_drill',S.drill);renderStats();
        const full=txt(dr.answer,v),sh=txt(dr.short,v);
        add(fb,el('div',{class:'ok',text:'✓ Correct'}),el('div',{class:'ans',text:full}),sh&&sh!==t.trim()&&sh!==full?el('div',{class:'dim',text:`Shortcut: ${sh}`}):null,dr.note?el('div',{class:'dim',text:dr.note}):null);
        fb.dataset.done='1';showB.disabled=true;check.textContent='Next';inp.readOnly=true;check.focus();return;}
      recordMiss();
      if(r.ok){const what=CS.IDNAME[r.id];fb.append(el('div',{class:'out',text:dr.ids.includes(r.id)?'Correct command. Check the values and their order against the prompt.':`That command would ${what||'perform a different action'}. Try the command for the goal above.`}));}
      else{const scratch=IOS.newDevice(dr.dev==='pc'?'pc':dr.dev,dev.name);if(scratch.type!=='pc'){scratch.mode=dev.mode;scratch.ctx=dev.ctx;}
        const o=IOS.run(scratch,t);const pre=el('div',{class:'out'});
        if(/^\s+\^$/.test((o[0]||{}).t||''))pre.append(el('div',{style:'color:var(--text)',text:IOS.prompt(dev)+t}));
        o.forEach(x=>pre.append(el('div',{class:x.c==='coach'?'coach':'',text:(x.c==='coach'?'💡 ':'')+x.t})));
        if(!o.length)pre.append(el('div',{text:'% Invalid input detected.'}));
        fb.append(pre);}
      inp.select();
    };
    check.onclick=answer;inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();answer();}else if(e.key==='Tab'&&!e.shiftKey&&!inp.readOnly){const completed=IOS.complete(dr.mode==='pc'?'pc':dr.mode,inp.value,dev);if(completed!==inp.value){e.preventDefault();inp.value=completed;}}});
    check.addEventListener('keydown',e=>{if(e.key==='Enter'&&fb.dataset.done){e.preventDefault();nextItem();}});
    let hinted=false;
    showB.onclick=()=>{
      recordMiss();fb.textContent='';
      if(!hinted){
        hinted=true;showB.textContent='Show answer';
        const syntax=/<[^>]+>/.test(dr.hint);
        add(fb,el('div',{class:syntax?'ans':'out',text:dr.hint}),syntax?el('div',{class:'dim',text:'Replace each <placeholder> with the value from the prompt.'}):null);
      }else{
        shown=true;
        const sh=txt(dr.short,v);
        add(fb,el('div',{class:'ans',text:txt(dr.answer,v)}),sh?el('div',{class:'dim',text:`Shortcut: ${sh}`}):null,dr.note?el('div',{class:'dim',text:dr.note}):null,
          el('div',{class:'dim',text:'Enter the command to finish. This drill will return for review.'}));
      }
      if(isDesktop())inp.focus({preventScroll:true});
    };
    skip.onclick=nextItem;
    if(isDesktop())inp.focus({preventScroll:true});
  }
  return {start(){if(sess)return;if(!cur)nextItem();else render();},get cur(){return cur;},
    // the learning path runs a session: these drills, each missed one asked again at the end
    session(o){sess={q:o.idx.map(i=>({i})),extra:0,onResult:o.onResult,onDone:o.onDone,strip:o.strip};cur=null;nextItem();},
    endSession(){sess=null;cur=null;},get inSession(){return !!sess;}};
})();

/* ---------------- tasks ---------------- */
const Tasks=(()=>{
  const root=$('#v-tasks');let T=null,t=null,sess=null;
  const narrow=matchMedia('(max-width:900px)');
  const viewport=window.visualViewport;
  let frame=0;
  function keepCommandInView(){
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{
      const input=document.activeElement;
      if(!narrow.matches||!root.contains(input)||!input.matches('.tmain .tin input'))return;
      const goal=$('#nextgoal').getBoundingClientRect(),command=input.closest('.tin').getBoundingClientRect();
      const top=(viewport?.offsetTop||0)+8,bottom=(viewport?.offsetTop||0)+(viewport?.height||window.innerHeight)-8;
      if(goal.top>=top&&command.bottom<=bottom)return;
      // Align the goal and input together after the keyboard resizes the visible viewport.
      const first=command.bottom-goal.top<=bottom-top?goal:command;
      window.scrollBy({top:first.top-top,behavior:'instant'});
    });
  }
  root.addEventListener('focusin',keepCommandInView);
  (viewport||window).addEventListener('resize',keepCommandInView);
  let viewportOffset=viewport?.offsetTop;
  viewport?.addEventListener('scroll',()=>{
    // A phone can also pan the visual viewport when it focuses an input.
    if(viewportOffset===viewport.offsetTop)return;
    viewportOffset=viewport.offsetTop;
    keepCommandInView();
  });
  function list(){
    T=null;root.textContent='';
    const grid=el('div',{class:'tlist'},...CS.TASKS.map(x=>{const p=S.tasks[x.id];
      return el('button',{class:'tcard',type:'button','data-id':x.id,onclick:()=>{setURL(x.id);open(x.id);}},el('span',{class:'lvl',text:x.level}),el('b',{text:x.title}),el('small',{text:x.skills}),p&&p.done?el('span',{class:'done',text:`✓ Done ${'★'.repeat(p.stars||1)}${'☆'.repeat(3-(p.stars||1))}`}):null);}));
    root.append(el('div',{class:'card'},el('h2',{text:'Tasks'}),el('p',{class:'dim',text:'Configure simulated routers, switches and PCs. Follow the next goal or work through the checklist in any order. Each goal checks your work automatically.'}),grid));
  }
  function setURL(id,params){try{const u=new URL(location.href);u.search='';u.searchParams.set('task',id);if(params)Object.entries(params).forEach(([k,v])=>u.searchParams.set(k,v));history.replaceState(null,'',u.toString());}catch(e){}}
  function open(id,params){
    T=CS.TASKS.find(x=>x.id===id);if(!T){list();return;}
    t=T.build(params);sess={start:Date.now(),showme:0,help:{words:0,syntax:0,exact:0},lvl:{},done:false,terms:{},qst:{ok:new Set(),helped:new Set(),tries:{},hint:{}}};
    if(t.params)setURL(id,t.params);
    root.textContent='';
    const intro=el('header',{class:'card tintro'}),side=el('div',{class:'card tside'}),main=el('div',{class:'card tmain'});
    root.append(el('div',{class:'tview'},intro,main,side));
    add(intro,el('div',{class:'row',style:'justify-content:space-between'},el('span',{class:'dim mono',style:'font-size:12px',text:T.level.toUpperCase()}),el('button',{class:'btn small ghost',type:'button',text:'← All tasks',onclick:()=>{try{history.replaceState(null,'',location.pathname+'?tab=tasks');}catch(e){}list();}})),
      el('h2',{text:T.title}),el('p',{html:t.intro}),id==='scenario'?el('button',{class:'btn small',type:'button',text:'← Part 1: subnetting and the Addressing Table',onclick:()=>{const p=t.params||{};go('lab',{lab:{kind:'lab',base:p.lab,hosts:p.hosts,r1:p.r1,r2:p.r2}});}})
        :id==='subnet-ipv4'?el('button',{class:'btn small',type:'button',text:'← Part 1: the subnetting scheme and the Addressing Table',onclick:()=>{const p=t.params||{};const h=String(p.hosts||'').split(',').map(Number);go('lab',{lab:{kind:'sub',base:p.subnet,a:h[0],b:h[1],spare:p.spare}});}})
        :id==='skills-challenge'?el('button',{class:'btn small',type:'button',text:'← Part 1: the subnet table and the Addressing Table',onclick:()=>{const p=t.params||{};go('lab',{lab:{kind:'sic',base:p.sic,hosts:String(p.hosts||'').split(',').map(Number)}});}})
        :id==='final-practice'?el('button',{class:'btn small',type:'button',text:'← Part 1: subnetting and the Addressing Table',onclick:()=>{const p=t.params||{};const h=String(p.hosts||'').split(',').map(Number);go('lab',{lab:{kind:'final',base:p.final,a:h[0],b:h[1]}});}})
        :id==='vlsm-scenario'?el('button',{class:'btn small',type:'button',text:'← Parts 1–2: VLSM design and the Addressing Table',onclick:()=>{const p=t.params||{};go('lab',{lab:{kind:'vlsm',base:p.vlsm,hosts:String(p.hosts||'').split(',').map(Number)}});}}):null);
    if(t.given)intro.append(el('details',{class:'task-values',open:!narrow.matches},el('summary',{text:'Given values'}),el('table',{class:'given'},...t.given.map(([k,v])=>el('tr',null,el('th',{scope:'row',text:k}),el('td',{class:'v',text:v}))))));
    const tableEl=!t.table?null:(el('details',{open:!matchMedia('(max-width:900px)').matches},el('summary',{class:'dim mono',style:'cursor:pointer;font-size:12px',text:'ADDRESSING TABLE'}),el('div',{class:'tablewrap'},el('table',{class:'given'},el('tr',null,...(t.tableHead||['Device','Interface','IP address','Mask','Note']).map(h=>el('th',{text:h}))),...t.table.map(r=>el('tr',null,...r.map((c,i)=>el('td',{class:i>=2?'v':'',text:c}))))))));
    const ul=el('ul',{class:'goals',id:'goals'},...t.goals.map((g,i)=>el('li',{'data-i':i},el('i',{'aria-hidden':'true'}),el('span',null,g.text,t.tabs.length>1?el('span',{class:'dv',text:g.dev}):null))));
    const sm=el('div',{id:'showme'}),banner=el('div',{id:'banner'});
    // questions from the handout, checked against the devices as they are now
    const qs=!t.questions?null:el('ol',{class:'tquestions',id:'tquestions'},...t.questions.map((q,i)=>TeachQ(q,i,sess.qst,recheck)));
    side.append(el('h3',{text:'Goal checklist'}),ul,...(qs?[el('h3',{text:'Questions'}),qs]:[]),banner,
      el('div',{class:'row'},el('button',{class:'btn small ghost',type:'button',text:'Back to console',onclick:()=>main.scrollIntoView({block:'start'})}),
        el('button',{class:'btn small ghost',type:'button',text:'Restart task',onclick:()=>open(T.id,t.params)})));
    // main: device tabs and a terminal or PC panel for each
    const tabs=el('div',{class:'dtabs',role:'tablist','aria-label':'Devices'}),panes=el('div');
    t.tabs.forEach((name,i)=>{const d=t.net.devices[name];
      const pane=d.type==='pc'?PCPanel(d,t.net,recheck):Terminal(d,t.net,recheck);
      (pane.term||pane).input.setAttribute('aria-describedby','nextgoal');
      if(d.type!=='pc'){pane.print([{t:`${name} · ${d.type==='router'?'Cisco 1941 router':'Cisco 2960 switch'} console. Type ? to list commands for the current prompt.`,c:'sys'}]);}
      sess.terms[name]=pane;pane.root.hidden=i>0;panes.append(pane.root);
      tabs.append(el('button',{type:'button',role:'tab','aria-selected':String(i===0),class:i===0?'on':'','data-dev':name,onclick:()=>tabTo(name)},devIco(d),name));});
    main.append(tabs,el('div',{class:'nextgoal',id:'nextgoal','aria-live':'polite','aria-atomic':'true'}),panes,
      el('div',{class:'row task-actions'},el('button',{class:'btn small',type:'button',id:'showBtn',text:'Hint for next step',onclick:()=>showMe(1)}),
        el('button',{class:'btn small ghost',type:'button',text:'View checklist',onclick:()=>{side.scrollIntoView({block:'start'});}})),sm);
    if(tableEl){tableEl.classList.add('ttable');main.append(tableEl);}
    recheck(true);
    const first=sess.terms[t.tabs[0]];if(isDesktop())first.focus();
  }
  function tabTo(name){$$('.tmain .dtabs[role=tablist] button').forEach(b=>{b.classList.toggle('on',b.dataset.dev===name);b.setAttribute('aria-selected',String(b.dataset.dev===name));});Object.entries(sess.terms).forEach(([n,p])=>{p.root.hidden=n!==name;});if(isDesktop())sess.terms[name].focus();}
  function recheck(initial){
    if(!t)return;const lis=$$('#goals li');
    t.goals.forEach((g,i)=>{let ok=false;try{ok=!!g.check(t.net);}catch(e){}const li=lis[i];if(!li)return;
      if(ok&&!li.classList.contains('ok')&&initial!==true){li.classList.add('pop');setTimeout(()=>li.classList.remove('pop'),500);}
      li.classList.toggle('ok',ok);});
    const next=t.goals.findIndex((g,i)=>!lis[i].classList.contains('ok'));
    const question=t.questions?.findIndex((q,i)=>!sess.qst.ok.has(i))??-1;
    const all=next<0&&question<0;
    const current=next>=0?`goal-${next}`:question>=0?`question-${question}`:'done';
    if(sess.next!==current){
      sess.next=current;
      const g=t.goals[next],ng=$('#nextgoal');
      if(g)ng.replaceChildren(el('b',{text:'Next goal'}),...(t.tabs.length>1?[el('span',{class:'dv',text:g.dev})]:[]),el('span',{class:'goal-text',text:g.text}));
      else if(question>=0)ng.replaceChildren(el('b',{text:`Next · Question ${question+1} of ${t.questions.length}`}),
        el('button',{class:'goal-text task-question-link',type:'button',text:t.questions[question].text,onclick:()=>goToQuestion(question)}));
      else ng.replaceChildren(el('b',{text:'Task complete ✓'}));
      $('#showBtn').hidden=all;
      $('#showme').textContent='';
      keepCommandInView();
    }
    if(all&&!sess.done){sess.done=true;const stars=sess.showme===0?3:sess.showme<=4?2:1,mins=Math.max(1,Math.round((Date.now()-sess.start)/60000));
      const prev=S.tasks[T.id]||{};S.tasks[T.id]={done:true,stars:Math.max(stars,prev.stars||0)};store.set('ns_tasks',S.tasks);renderStats();
      const b=$('#banner');b.textContent='';b.append(el('div',{class:'done-banner'},el('b',{text:'Task complete! '}),el('span',{class:'stars',text:'★'.repeat(stars)+'☆'.repeat(3-stars)}),
        el('div',{class:'dim',text:`${sess.showme?'Help used: '+[[sess.help.words,'nudge'],[sess.help.syntax,'syntax'],[sess.help.exact,'exact command']].filter(([n])=>n).map(([n,w])=>`${n} ${w}${n>1&&w!=='syntax'?'s':''}`).join(', '):'No help used'} · about ${mins} min`}),
        el('div',{class:'row',style:'margin-top:8px'},el('button',{class:'btn small primary',type:'button',text:'Again with new values',onclick:()=>open(T.id,T.id==='scenario'?t.params:undefined)}),el('button',{class:'btn small',type:'button',text:'Next task →',onclick:()=>{const i=CS.TASKS.indexOf(T);const n=CS.TASKS[(i+1)%CS.TASKS.length];setURL(n.id);open(n.id);}}))));
      $('#showme').textContent='';}
    if(!all&&sess.done){/* undone after finishing: keep the banner; it was earned */}
  }
  function goToQuestion(i){
    const li=$(`#tquestions li[data-q="${i}"]`);
    li.scrollIntoView({block:'start'});
    if(isDesktop())$('input, button',li)?.focus({preventScroll:true});
    return li;
  }
  // Help comes in three levels per goal: what to do in words, then the command syntax with placeholders, then the exact
  // commands. Each level costs a little toward the stars. Questions get their hints instead of their answers.
  function showMe(want){
    const i=t.goals.findIndex(g=>{try{return !g.check(t.net);}catch(e){return true;}});const box=$('#showme');box.textContent='';
    if(i<0){if(!t.questions)return;const j=t.questions.findIndex((q,k)=>!sess.qst.ok.has(k));if(j<0)return;
      const li=goToQuestion(j);const hb=$('button[data-hint]:not([hidden])',li);
      if(hb){hb.click();sess.showme++;sess.help.words++;}
      return;}
    const g=t.goals[i],d=t.net.devices[g.dev];
    const cur=sess.lvl[i]||0,lv=Math.max(cur,want);
    if(lv>cur){sess.showme+=lv===3?2:1;sess.help[lv===1?'words':lv===2?'syntax':'exact']++;sess.lvl[i]=lv;}
    tabTo(g.dev);
    if(g.where==='pcip'){const parts=g.text.replace(/^[^:]+:\s*/,'');
      box.append(el('div',{class:'showme'},el('div',{text:`Select IP Configuration on ${g.dev}. Copy the settings from the goal into the matching fields.`}),sess.lvl[i]>=2?el('div',{class:'mono',text:parts}):null,
        sess.lvl[i]<2?el('div',{class:'dim',text:'The default gateway is the router interface on this PC’s LAN.'}):null,sess.lvl[i]<2?el('button',{class:'btn small ghost',type:'button',text:'Show the values',onclick:()=>showMe(2)}):null));
      if(sess.terms[g.dev].show)sess.terms[g.dev].show('ip');return;}
    if(g.where==='pcweb'){
      box.append(el('div',{class:'showme'},el('div',{text:`Select Web Browser on ${g.dev}, type the address in the URL box and choose Go. Do it for each site.`}),
        sess.lvl[i]>=2?el('ol',null,...g.cmds.map(u=>el('li',{class:'mono',text:u}))):el('div',{class:'dim',text:'If a page doesn’t load, fix the settings on the way to the server: the PC’s IP Configuration, then R1’s interface on this LAN.'}),
        sess.lvl[i]<2?el('button',{class:'btn small ghost',type:'button',text:'Show the addresses',onclick:()=>showMe(2)}):null));
      if(sess.terms[g.dev].show)sess.terms[g.dev].show('web');return;}
    const H=CS.helpSteps(g,d,t);
    const asksForSecret=H.exact.includes('enable')&&d.cfg&&(d.cfg.enableSecret||d.cfg.enablePassword);
    const L=sess.lvl[i];
    const body=L===1?el('ol',{class:'help-words'},...H.words.map(w=>el('li',{html:w})))
      :el('ol',null,...(L===2?H.syntax:H.exact).map(x=>el('li',{class:'mono',text:x===''?'(press Enter to confirm)':x})));
    box.append(el('div',{class:'showme'},
      el('div',{text:L===1?`Steps on ${g.dev} from ${IOS.prompt(d)}`:L===2?`Command format on ${g.dev} from ${IOS.prompt(d)}`:`Commands to enter on ${g.dev} from ${IOS.prompt(d)}`}),body,
      L===1?el('div',{class:'dim',text:'Type ? to list commands at the current prompt.'}):null,
      L===2?el('div',{class:'dim',text:'Replace each <placeholder> with a value from the goal, Given values, or the Addressing Table.'}):null,
      d.type!=='pc'&&IOS.pendingPrompt(d)?.mask?el('div',{class:'dim',text:'Use the console password if this is the initial login prompt.'}):null,
      asksForSecret?el('div',{class:'dim',text:'After entering enable, use the enable secret if IOS asks for a password.'}):null,
      g.where==='pc'?el('div',{class:'dim',text:'Use the PC’s Command Prompt.'}):null,
      L<3?el('div',{class:'row'},el('button',{class:'btn small ghost',type:'button',text:L===1?'Show the syntax':'Show the exact commands',onclick:()=>showMe(L+1)})):null));
    if(sess.terms[g.dev].show)sess.terms[g.dev].show('cmd');
  }
  return {list,open,get t(){return t;},get sess(){return sess;}};
})();

/* ---------------- sandbox ---------------- */
const Sandbox=(()=>{
  const root=$('#v-sandbox');let built=false;
  function build(){
    root.textContent='';built=true;
    const r=IOS.newDevice('router','Router'),s=IOS.newDevice('switch','Switch'),pc=IOS.newDevice('pc','PC1');
    const net={devices:{Router:r,Switch:s,PC1:pc}};const terms={Router:Terminal(r,net),Switch:Terminal(s,net),PC1:PCPanel(pc,net)};
    const tabs=el('div',{class:'dtabs',role:'tablist','aria-label':'Devices'});const panes=el('div');
    Object.entries(terms).forEach(([n,p],i)=>{p.root.hidden=i>0;panes.append(p.root);if(n!=='PC1')p.print([{t:`${n}: a factory-fresh ${n==='Router'?'Cisco 1941 router':'Cisco 2960 switch'}. Router G0/0 — Switch — PC1 are cabled together.`,c:'sys'}]);
      tabs.append(el('button',{type:'button',role:'tab','aria-selected':String(i===0),class:i===0?'on':'',onclick:e=>{const t=e.currentTarget;$$('button',tabs).forEach(b=>{b.classList.toggle('on',b===t);b.setAttribute('aria-selected',String(b===t));});Object.entries(terms).forEach(([m,q])=>{q.root.hidden=m!==n;});p.focus();}},devIco(net.devices[n]),n));});
    root.append(el('div',{class:'row',style:'justify-content:space-between'},el('h2',{text:'Sandbox'}),el('button',{class:'btn small ghost',type:'button',text:'↺ Reset everything',onclick:build})),
      el('p',{class:'dim',text:'No goals, no score: a router, a switch and a PC to try anything on. ? shows what you can type at any prompt.'}),tabs,panes);
    if(isDesktop())terms.Router.focus();
  }
  return {start(){if(!built)build();}};
})();

/* ---------------- cheat sheet ---------------- */
const Cheat={done:false,render(){
  if(this.done)return;this.done=true;const root=$('#v-cheat');
  root.append(el('h2',{text:'Cheat sheet'}),
    el('div',{class:'modes','aria-label':'IOS modes'},el('span',null,el('b',{text:'R1>'}),' user EXEC'),el('em',{text:'enable →'}),el('span',null,el('b',{text:'R1#'}),' privileged EXEC'),el('em',{text:'conf t →'}),el('span',null,el('b',{text:'R1(config)#'}),' global config'),el('em',{text:'interface / line →'}),el('span',null,el('b',{text:'R1(config-if)#'}),' / ',el('b',{text:'(config-line)#'}))),
    el('p',{class:'dim',text:'exit goes up one level; end (or Ctrl+Z) goes straight back to R1#. Any unique abbreviation works: conf t, int g0/0, no shut, copy run start.'}));
  CS.CHEAT.forEach(([title,rows])=>root.append(el('h3',{text:title}),el('table',null,...rows.map(r=>el('tr',null,el('td',{text:r[0]}),el('td',{text:r[1]}),el('td',{class:'dim',text:r[2]}))))));
}};

/* ---------------- install (PWA) ---------------- */
let deferred=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;$('#installBtn').hidden=false;});
$('#installBtn').onclick=async()=>{if(deferred){deferred.prompt();await deferred.userChoice.catch(()=>{});deferred=null;$('#installBtn').hidden=true;}};
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});




/* A question that teaches before it tells. Hint shows where to look, then the idea behind it. A wrong answer opens the
   next hint by itself. The answer only unlocks after two wrong tries or both hints, comes with the reasoning, and still
   has to be entered; it then counts as "with help", not "on your own". q: {text, options?, check(v), answer, look?, why?} */
function TeachQ(q,num,st,onRight){
  // st: {ok:Set, helped:Set, tries:{}, hint:{}} shared per question list; num is the question's index
  const fb=el('div',{class:'tq-fb',role:'status'}),hints=el('div',{class:'tq-hints'});let val='';
  const H=[q.look&&['Where to look',q.look],q.why&&['Think about it',q.why]].filter(Boolean);
  const inp=q.options?null:el('input',{type:'text','aria-label':q.text,autocomplete:'off',spellcheck:'false',autocapitalize:'off',enterkeyhint:'done',placeholder:'Enter your answer'});
  const picks=q.options?el('div',{class:'groups lab-picks',role:'group','aria-label':q.text},...q.options.map(o=>el('button',{class:'chip',type:'button',text:o,'aria-pressed':'false',onclick:e=>{
    val=o;$$('button',picks).forEach(b=>{const selected=b===e.currentTarget;b.classList.toggle('on',selected);b.setAttribute('aria-pressed',String(selected));});
  }}))):null;
  const hintBtn=el('button',{class:'btn small',type:'button',text:'Hint','data-hint':true,onclick:()=>{st.hint[num]=Math.min(H.length,(st.hint[num]||0)+1);fb.textContent='';paint();}});
  const showBtn=el('button',{class:'btn small ghost',type:'button',text:'Show the answer',onclick:()=>{st.helped.add(num);st.shown=st.shown||new Set();st.shown.add(num);fb.textContent='';fb.className='tq-fb';paint();}});
  const li=el('li',{value:String(num+1),'data-q':String(num)},el('span',{class:'tq-t',text:q.text}),el('div',{class:'row'},inp,picks,el('button',{class:'btn small',type:'button',text:'Check',onclick:ask}),hintBtn,showBtn),hints,fb);
  function unlocked(){const tries=st.tries[num]||0;return tries>=2||(tries>=1&&(st.hint[num]||0)>=H.length);}
  function paint(){
    const h=st.hint[num]||0;hints.textContent='';
    H.slice(0,h).forEach(([k,t])=>hints.append(el('div',{class:'tq-hint'},el('b',{text:k+': '}),el('span',{html:t}))));
    if(st.shown&&st.shown.has(num)&&!st.ok.has(num))hints.append(el('div',{class:'tq-hint ans'},el('b',{text:'Answer '}),
      el('span',{text:q.answer}),q.why&&h<H.length?el('div',{class:'dim',html:q.why}):null,
      el('div',{class:'dim',text:inp?'Enter the requested value, then choose Check.':'Select the matching option, then choose Check.'})));
    hintBtn.hidden=st.ok.has(num)||h>=H.length;showBtn.hidden=st.ok.has(num)||!unlocked()||(st.shown&&st.shown.has(num));
    li.className=st.ok.has(num)?(st.helped.has(num)?'ok helped':'ok'):'';
  }
  function ask(){if(st.ok.has(num))return;const v=inp?inp.value:val;if(!String(v).trim()){fb.textContent=inp?'Enter an answer first.':'Select an answer first.';fb.className='tq-fb coach';return;}
    let ok=false;try{ok=!!q.check(v);}catch(e){}
    if(ok){st.ok.add(num);fb.textContent=st.helped.has(num)?'✓ Correct after revealing the answer':'✓ Correct';fb.className='tq-fb good';paint();if(onRight)onRight();return;}
    st.tries[num]=(st.tries[num]||0)+1;
    const hasHint=(st.hint[num]||0)<H.length;
    if(hasHint)st.hint[num]=(st.hint[num]||0)+1;
    fb.textContent=st.shown?.has(num)?'Check your response against the answer shown.':unlocked()?'Try again, or choose Show the answer.':hasHint?'Read the new hint and try again.':'Review the hints and try again.';
    fb.className='tq-fb bad';paint();}
  if(inp)inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();ask();}});
  if(st.ok.has(num)){fb.textContent=st.helped.has(num)?'✓ Correct after revealing the answer':'✓ Correct';fb.className='tq-fb good';}
  paint();return li;
}

/* ---------------- 9.3.4 IPv6 Neighbor Discovery: simulation mode, event list, PDU details, questions ---------------- */
const NDLab=(()=>{
  let x=null,sim=true,sel=-1,qst=null,terms={},root=null,cur='PCA1',counted=false;const fresh=()=>({ok:new Set(),helped:new Set(),tries:{},hint:{}});qst=fresh();
  const macN=v=>String(v||'').toLowerCase().replace(/[^0-9a-f]/g,'');
  const ipQ=want=>v=>ND.same(String(v).trim(),want);
  const macQ=want=>v=>macN(v)===macN(want);
  const numQ=f=>v=>/^\s*\d+\s*$/.test(String(v))&&Number(v)===f();
  const pick=(opts,right)=>{const o=opts.slice();let h=0;for(const c of right)h=(h*31+c.charCodeAt(0))>>>0;for(let i=o.length-1;i>0;i--){h=(h*1103515245+12345)>>>0;const j=h%(i+1);[o[i],o[j]]=[o[j],o[i]];}return {options:o,check:v=>v===right,answer:right};};
  function questions(){
    const A=x.PCA1.v6,B=x.PCA2.v6,C=x.PCB1.v6,g0=x.RTA.macs['GigabitEthernet0/0/0'],g1=x.RTA.macs['GigabitEthernet0/0/1'],U=v=>String(v).toUpperCase();
    return [
      {part:`Part 1: a host on the same LAN. In Simulation mode, from PCA1: <code>ping -n 1 ${B.ip}</code>`},
      {text:'Why does PCA1 send a Neighbor Discovery (NDP) message before its first ping to PCA2 can leave?',...pick(['PCA1 doesn’t know PCA2’s MAC address yet','PCA1 doesn’t know PCA2’s IPv6 address','The switch needs a route to PCA2','IPv6 sends every ping twice'],'PCA1 doesn’t know PCA2’s MAC address yet'),
        look:'Open event 1. Which Layer 2 addresses does PCA1’s echo request have?',why:'To put a frame on Ethernet, PCA1 needs the destination’s <b>MAC</b> address. The ping command already supplies PCA2’s IPv6 address. NDP is IPv6’s way of asking “who has this address?” (it replaces IPv4’s ARP).'},
      {text:'What ICMPv6 type number appears on PCA1’s first Echo Request?',check:v=>/^\s*128\b/.test(v)||/echo request/i.test(v),answer:'128 (Echo Request)',
        look:'Open the first ICMPv6 event at PCA1. In Out Layers, find Type on the ICMPv6 line.',why:'A ping is an ICMPv6 <b>Echo Request</b>; the reply is an Echo Reply. Their type numbers are next to each other.'},
      {text:'In PCA1’s first NDP event, what is the destination IPv6 address?',check:ipQ(ND.solicited(B.ip)),answer:U(ND.solicited(B.ip))+' (PCA2’s solicited-node multicast group)',
        look:'The first NDP event at PCA1, Out Layers, Layer 3 Dest.',why:'PCA1 can’t send to PCA2 directly yet, so it sends to a multicast group that only hosts whose address ends the same way join: <code>FF02::1:FF</code> + the last 6 hex digits of the target address.'},
      {text:'What destination MAC address does PCA1’s first Neighbor Solicitation use?',check:macQ(ND.mcastMac(B.ip)),answer:ND.mcastMac(B.ip)+' (a multicast MAC: 3333 + the group’s last 32 bits)',
        look:'Open PCA1’s first NDP event. In Out Layers, read Dest at Layer 2.',why:'IPv6 multicast maps to a MAC that starts with <code>3333</code> followed by the last 32 bits of the multicast address. Compare it with the destination IPv6 address you just found.'},
      {text:'Does SwitchA change either MAC address when it forwards the Neighbor Solicitation?',...pick(['No, the switch forwards the frame unchanged','Yes, the switch puts in its own MAC','Yes, it changes the destination to broadcast'],'No, the switch forwards the frame unchanged'),
        look:'The NDP event at SwitchA: compare In Layers with Out Layers.',why:'A switch is a Layer 2 device: it chooses which ports to send a frame out of, but doesn’t rewrite the frame.'},
      {text:'What is the destination MAC address in PCA2’s Neighbor Advertisement?',check:macQ(A.mac),answer:A.mac+' (PCA1)',
        look:'The NDP event at PCA2: its Out Layers are the advertisement it sends back.',why:'The solicitation carried PCA1’s MAC, so PCA2 can answer PCA1 directly (unicast) instead of multicasting.'},
      {text:'What is the source MAC address in PCA2’s Neighbor Advertisement?',check:macQ(B.mac),answer:B.mac+' (PCA2)',look:'Open PCA2’s outbound Neighbor Advertisement. In Out Layers, read Src at Layer 2.',why:'This is the whole point of the exchange: the advertisement’s source MAC is the answer PCA1 was asking for.'},
      {text:'What is the source IPv6 address in PCA2’s Neighbor Advertisement?',check:ipQ(B.ip),answer:U(B.ip),look:'Open PCA2’s outbound Neighbor Advertisement. In Out Layers, read Src at Layer 3.',why:'PCA2 answers from the address PCA1 asked about.'},
      {text:'What is the destination IPv6 address in PCA2’s Neighbor Advertisement?',check:ipQ(A.ip),answer:U(A.ip),look:'Open PCA2’s outbound Neighbor Advertisement. In Out Layers, read Dest at Layer 3.',why:'It goes back to whoever sent the solicitation.'},
      {text:'Why does RTA receive PCA1’s Neighbor Solicitation without forwarding or replying to it?',...pick(['RTA isn’t the address being looked up, so it drops the solicitation','RTA is shut down','RTA forwards it to the other LAN','SwitchA blocks it'],'RTA isn’t the address being looked up, so it drops the solicitation'),
        look:'Find the NDP event where At Device is RTA and open it.',why:'Every device on the LAN receives the flooded frame, but only the owner of the target address answers. Routers also never forward link-local multicast to another network.'},
      {text:'After the Neighbor Advertisement, has PCA1 learned the address it needed to send the ping?',...pick(['Yes: PCA2’s MAC address','No: it still needs PCA2’s IPv6 address','No: it needs the router’s MAC'],'Yes: PCA2’s MAC address'),
        look:'The next ICMPv6 event at PCA1: are both Layer 2 addresses filled in now?',why:'It already had both IPv6 addresses; NDP supplied the missing destination MAC. PCA2 is on the same LAN, so the router isn’t involved.'},
      {text:'What ICMPv6 type number appears on PCA2’s Echo Reply?',check:v=>/^\s*129\b/.test(v)||/echo reply/i.test(v),answer:'129 (Echo Reply)',look:'Open PCA2’s outbound ICMPv6 event. Read Type in Out Layers.',why:'It’s one more than the Echo Request.'},
      {text:'Reset the simulation and ping PCA2 again. Why are there no NDP events this time?',...pick(['PCA1 already has PCA2’s MAC in its neighbor cache','Neighbor Discovery only runs once a day','The switch answered for PCA2','Simulation mode hides them'],'PCA1 already has PCA2’s MAC in its neighbor cache'),
        look:'Click Reset Simulation, ping again, and count the NDP events.',why:'Devices remember what NDP taught them (the neighbor cache), just like an ARP cache in IPv4.'},
      {part:`Part 2: a host on another LAN. On RTA: <code>clear ipv6 neighbors</code>. Reset the simulation, then from PCA1: <code>ping -n 1 ${C.ip}</code>`},
      {text:'When RTA’s Neighbor Advertisement reaches PCA1, what is its source IPv6 address?',check:ipQ('fe80::1'),answer:'FE80::1 (RTA’s link-local address, PCA1’s default gateway)',
        look:'The NDP event at PCA1 after RTA answers, In Layers, Layer 3 Src. Compare it with PCA1’s default gateway in the Addressing Table.',why:'PCB1 is on another network, so PCA1 isn’t looking for PCB1’s MAC. It looks for its <b>default gateway</b>, which is a link-local address.'},
      {text:'What destination MAC address does PCA1 use when it sends the Echo Request toward PCB1?',check:macQ(g0),answer:g0+' (RTA’s G0/0/0)',
        look:'The ICMPv6 event at PCA1 that has both Layer 2 addresses.',why:'The IPv6 destination stays PCB1 all the way, but each Ethernet frame only goes one hop. The first hop is the router’s interface on PCA1’s LAN.'},
      {text:'When PCB1 first builds its Echo Reply, which Layer 2 field is missing?',...pick(['The destination MAC address','The source MAC address','The destination IPv6 address','The source IPv6 address'],'The destination MAC address'),
        look:'The ICMPv6 event at PCB1, Out Layers.',why:'PCB1 learned RTA’s address from the solicitation’s IPv6 source, but its reply goes to its <b>gateway</b> (FE80::1), and it doesn’t have that MAC yet. So it runs NDP too.'},
      {text:'Select Reset Simulation, then ping PCB1 from PCA1 again. Are there any NDP events?',...pick(['No','Yes'],'No'),look:'Reset Simulation, ping again, look at the Type column.',why:'Every device on the path now has what it needs in its neighbor cache.'},
      {text:'On the second ping to PCB1, which device interface provides the destination MAC address for PCB1’s Echo Reply?',...pick(['RTA’s G0/0/1 interface','PCA1','SwitchB','PCA2'],'RTA’s G0/0/1 interface'),
        look:`Open PCB1’s Echo Reply and read Dest at Layer 2. On RTA, use show interfaces to identify the interface with that MAC address.`,why:'Same rule as before, in the other direction: off-network traffic goes to the gateway’s MAC.'},
      {text:'Why does PCB1 use the router’s MAC for its reply?',...pick(['PCA1 is on another network, so the frame goes to the default gateway','The router pretends to be PCA1','PCB1 doesn’t know PCA1’s IPv6 address','Every frame goes to the router'],'PCA1 is on another network, so the frame goes to the default gateway'),
        look:'Compare the first 64 bits (the prefix) of PCB1’s and PCA1’s addresses.',why:'Different prefix means different network. Hosts only send straight to MACs on their own link; everything else goes through the gateway.'},
      {text:'After the pings, run show ipv6 neighbors on RTA. How many entries are in its neighbor table?',check:numQ(()=>x.RTA.nd6.length),get answer(){return String(x.RTA.nd6.length);},
        look:'RTA’s tab: <code>enable</code>, then <code>show ipv6 neighbors</code>. Count the rows.',why:'A router learns a neighbor when it solicits it or gets solicited by it. Think about which hosts RTA actually exchanged NDP with.'},
      {text:'Ping PCA2 from RTA, then show RTA’s IPv6 neighbor table again. Does it have an entry for PCA2?',check:v=>v==='Yes'&&x.RTA.nd6.some(e=>ND.same(e.ip,B.ip)),options:['Yes','No'],answer:'Yes (after RTA pings it)',
        look:`On RTA: <code>ping ${B.ip}</code>, then <code>show ipv6 neighbors</code> again.`,why:'Before the ping, PCA2 had never talked to RTA. The ping made RTA run NDP for PCA2.'},
      {part:'Reflection'},
      {text:'When does a device need IPv6 Neighbor Discovery?',...pick(['When it needs the MAC address for an IPv6 address on its own link','Every time it sends any packet','Only when it talks to the internet','Only when it boots'],'When it needs the MAC address for an IPv6 address on its own link'),
        look:'Think back to the second pings, which had no NDP.',why:'NDP only runs when the cache doesn’t already have the next hop’s MAC, and only for addresses on the same link.'},
      {text:'Why does a Neighbor Solicitation sent on one LAN stay on that LAN?',...pick(['The router keeps link-local multicast on the local LAN','It answers for every host','It caches every MAC in the network','It turns ND off on its interfaces'],'The router keeps link-local multicast on the local LAN'),
        look:'Did PCA1’s solicitation ever show up on SwitchB’s LAN?',why:'FF02:: addresses are link-local scope: a router never forwards them.'},
      {text:'How does IPv6 keep ND from bothering every host?',...pick(['Solicited-node multicast: only hosts whose address ends the same way listen','It broadcasts to everyone, but quietly','It asks the switch first','It uses ARP instead'],'Solicited-node multicast: only hosts whose address ends the same way listen'),
        look:'Look again at the destination address of a Neighbor Solicitation.',why:'IPv6 has no broadcast. The solicited-node group is built from the last 24 bits of the target address, so almost no other host is listening.'},
      {text:'How is ND different when the destination is on another LAN?',...pick(['The host finds the gateway’s MAC, and the router does ND on the far LAN','The host finds the far host’s MAC directly','Nothing changes','The router skips ND'],'The host finds the gateway’s MAC, and the router does ND on the far LAN'),
        look:'Compare Part 1’s event list with Part 2’s.',why:'Each hop resolves only its own next hop: PCA1 finds RTA, RTA finds PCB1, and PCB1 finds RTA for the reply.'},
    ];
  }
  const topo=`<svg class="topo" viewBox="0 0 640 150" role="img" aria-label="Topology: PCA1 and PCA2 on SwitchA, to RTA G0/0/0; RTA G0/0/1 to SwitchB and PCB1">
    <line class="tl" x1="90" y1="40" x2="200" y2="75"/><line class="tl" x1="90" y1="110" x2="200" y2="75"/><line class="tl" x1="240" y1="75" x2="300" y2="75"/><line class="tl" x1="340" y1="75" x2="420" y2="75"/><line class="tl" x1="460" y1="75" x2="540" y2="75"/>
    <rect class="tpc" x="40" y="26" width="60" height="26" rx="3"/><text class="tn" x="70" y="43" text-anchor="middle">PCA1</text>
    <rect class="tpc" x="40" y="98" width="60" height="26" rx="3"/><text class="tn" x="70" y="115" text-anchor="middle">PCA2</text>
    <rect class="tsw" x="180" y="63" width="70" height="24" rx="4"/><text class="tn" x="215" y="79" text-anchor="middle">SwitchA</text>
    <circle class="trt" cx="320" cy="75" r="22"/><text class="tn" x="320" y="80" text-anchor="middle">RTA</text>
    <text class="tt" x="292" y="56" text-anchor="end">G0/0/0</text><text class="tt" x="348" y="56">G0/0/1</text>
    <rect class="tsw" x="405" y="63" width="70" height="24" rx="4"/><text class="tn" x="440" y="79" text-anchor="middle">SwitchB</text>
    <rect class="tpc" x="540" y="62" width="60" height="26" rx="3"/><text class="tn" x="570" y="79" text-anchor="middle">PCB1</text></svg>`;
  function pduBox(e){
    const lay=(p,head)=>{if(!p)return el('div',{class:'nd-lay'},el('b',{text:head}),el('div',{class:'dim',text:'(none)'}));
      const eth=p.eth;return el('div',{class:'nd-lay'},el('b',{text:head}),
        el('div',null,el('span',{class:'k',text:'Layer 3 · IPv6 '}),el('span',{class:'mono',text:`Src: ${p.ip.src}  Dest: ${p.ip.dst}`})),
        el('div',null,el('span',{class:'k',text:`ICMPv6 · `}),el('span',{class:'mono',text:`Type ${p.icmp.type} (${p.icmp.name})`})),
        el('div',null,el('span',{class:'k',text:'Layer 2 · Ethernet II '}),eth&&eth.dst?el('span',{class:'mono',text:`Src: ${eth.src}  Dest: ${eth.dst}`}):el('span',{class:'mono warn',text:eth?`Src: ${eth.src}  Dest: (not known yet)`:'(no Layer 2 addresses yet)'})));};
    return el('div',{class:'nd-pdu'},el('div',{class:'nd-pdu-h',text:`Event ${e.n} · at ${e.at} · ${e.type}`}),e.note?el('p',{class:'dim',text:e.note}):null,lay(e.in,'In Layers'),lay(e.out,'Out Layers'));
  }
  function renderSim(){
    const box=$('#ndSim');if(!box)return;box.textContent='';const E=x.M.events;
    box.append(el('div',{class:'row nd-ctl'},el('div',{class:'groups',role:'group','aria-label':'Mode'},...['Realtime','Simulation'].map(m=>el('button',{class:'chip'+((m==='Simulation')===sim?' on':''),type:'button',text:m,'aria-pressed':String((m==='Simulation')===sim),onclick:()=>{sim=m==='Simulation';x.M.sim=sim;renderSim();}}))),
      el('button',{class:'btn small',type:'button',text:'↺ Reset Simulation',onclick:()=>{x.M.reset();sel=-1;renderSim();}}),el('span',{class:'dim',text:'Filters: ICMPv6, NDP'})));
    if(!sim){box.append(el('p',{class:'dim',text:'Realtime mode: pings happen instantly and nothing is recorded. Switch to Simulation to capture events.'}));return;}
    if(!E.length){box.append(el('p',{class:'dim',text:'No events yet. From PCA1’s command prompt, ping an address from the Addressing Table with ping -n 1.'}));return;}
    const tb=el('table',{class:'given nd-ev'},el('tr',null,...['#','Last Device','At Device','Type'].map(h=>el('th',{text:h}))),...E.map((e,i)=>el('tr',{class:(i===sel?'on ':'')+(e.type==='NDP'?'ndp':'icmp'),tabindex:'0',onclick:()=>{sel=i;renderSim();},onkeydown:ev=>{if(ev.key==='Enter'){sel=i;renderSim();}}},
      el('td',{text:String(e.n)}),el('td',{text:e.last}),el('td',{text:e.at}),el('td',null,el('span',{class:'nd-type',text:e.type})))));
    box.append(el('div',{class:'tablewrap nd-list'},tb),sel>=0&&E[sel]?pduBox(E[sel]):el('p',{class:'dim',text:'Click an event to see its PDU.'}));
  }
  function render(r){
    root=r;if(!x){x=ND.build();x.M.sim=sim;}
    const QS=questions();let qi=0;
    const list=el('ol',{class:'tquestions nd-q'});
    QS.forEach(q=>{if(q.part){list.append(el('li',{class:'nd-part',html:q.part}));return;}list.append(TeachQ(q,qi++,qst,done));});
    const total=qi;
    function done(){const b=$('#ndBanner');if(!b)return;b.textContent='';const own=[...qst.ok].filter(i=>!qst.helped.has(i)).length;
      if(qst.ok.size===total){b.append(el('div',{class:'done-banner'},el('b',{text:'Lab complete ✓ '}),el('span',{text:`${own} of ${total} on your own.`}),own<total?el('div',{class:'dim',text:'Start over runs the lab on new addresses: try the ones you needed help with again.'}):null));if(!counted){counted=true;S.labs=(S.labs||0)+1;store.set('ns_labs',S.labs);}}
      else b.append(el('div',{class:'dim',text:`${qst.ok.size} of ${total} answered · ${own} on your own`}));}
    const tabs=el('div',{class:'dtabs',role:'tablist','aria-label':'Devices'}),panes=el('div');
    ['PCA1','RTA','PCB1'].forEach(n=>{const d=x.net.devices[n];const t=terms[n]||(terms[n]=Terminal(d,x.net,()=>renderSim()));
      if(!t.started){t.print([{t:n==='RTA'?'RTA — Cisco ISR 4321 router console. Try show ipv6 neighbors, clear ipv6 neighbors, ping. Press Enter to start.':`${n} — Desktop › Command Prompt. Try ipconfig, or ping -n 1 followed by an address from the Addressing Table.`,c:'sys'}]);t.started=true;}
      t.root.hidden=n!==cur;panes.append(t.root);
      tabs.append(el('button',{type:'button',role:'tab','aria-selected':String(n===cur),class:n===cur?'on':'','data-dev':n,onclick:()=>{cur=n;$$('button',tabs).forEach(b=>{b.classList.toggle('on',b.dataset.dev===n);b.setAttribute('aria-selected',String(b.dataset.dev===n));});Object.entries(terms).forEach(([k,p])=>{p.root.hidden=k!==n;});terms[n].focus();}},devIco(d),n));});
    const addr=el('table',{class:'given'},el('tr',null,...['Device','Interface','IPv6 Address / Prefix','Default Gateway'].map(h=>el('th',{text:h}))),
      ...[['RTA','G0/0/0',x.A+'1/64','N/A'],['RTA','G0/0/1',x.B+'1/64','N/A'],['PCA1','NIC',x.PCA1.v6.ip+'/64','fe80::1'],['PCA2','NIC',x.PCA2.v6.ip+'/64','fe80::1'],['PCB1','NIC',x.PCB1.v6.ip+'/64','fe80::1']].map(row=>el('tr',null,...row.map((c,i)=>el('td',{class:i>=2?'v':'',text:c})))));
    r.append(el('div',{class:'dmeta'},el('span',{text:'PACKET TRACER LAB · 9.3.4 IPV6 NEIGHBOR DISCOVERY'}),el('button',{class:'btn small ghost',type:'button',text:'↺ Start over',onclick:()=>{x=null;terms={};qst=fresh();sel=-1;cur='PCA1';counted=false;Lab.start({kind:'nd'});}})),
      el('div',{class:'lab-prompt',html:`Watch how IPv6 finds a MAC address. In <b>Simulation</b> mode, every frame a ping causes shows up in the event list: click one to see its addresses. Neighbor Discovery (NDP) replaces IPv4’s ARP.${topo}`}),
      el('details',{class:'ttable',open:!matchMedia('(max-width:900px)').matches},el('summary',{class:'dim mono',style:'cursor:pointer;font-size:12px',text:'ADDRESSING TABLE'}),el('div',{class:'tablewrap'},addr)),
      el('div',{class:'lab-grid nd-grid'},el('div',{class:'lab-q'},tabs,panes),el('div',{class:'lab-q',id:'ndSim'})),
      el('h3',{text:'Questions'}),list,el('div',{id:'ndBanner'}));
    renderSim();done();
  }
  return {render,get x(){return x;},get sim(){return sim;},reset(){x=null;terms={};qst=fresh();sel=-1;}};
})();

/* ---------------- Packet Tracer lab: Part 1 (subnetting + Addressing Table) here, Part 2 = the scenario task ---------------- */
const Lab=(()=>{
  // two labs: 11.7.5 Subnetting Scenario (kind 'lab') and 11.9.3 VLSM Design (kind 'vlsm'), each with its own parts
  const KINDS={lab:{name:'11.7.5 Subnetting Scenario',parts:LAB.LABPARTS,task:'scenario',cfg:'Part 2'},vlsm:{name:'11.9.3 VLSM Design',parts:LAB.VLSMPARTS,task:'vlsm-scenario',cfg:'Part 3'},sub:{name:'11.5.5 Subnet an IPv4 Network',parts:LAB.SUBPARTS,task:'subnet-ipv4',cfg:'Part 2'},nd:{name:'9.3.4 IPv6 Neighbor Discovery',parts:{all:'All'},special:true},sic:{name:'17.8.2 Skills Integration Challenge',parts:LAB.SICPARTS,task:'skills-challenge',cfg:'Part 2'},final:{name:'Final Skills Exam (practice)',parts:LAB.FINALPARTS,task:'final-practice',cfg:'Part 2'}};
  let q=null,pr=null,k=0,miss=[],first=0,justDone=-1,done=false,msg='',msgCls='',hintN=0,keep=null,tries=[],shown=[];
  let kind=store.get('ns_labkind','lab');if(!KINDS[kind])kind='lab';
  const parts=Object.assign({lab:store.get('ns_labpart','all'),vlsm:'all',sub:'all',sic:'all',final:'all'},store.get('ns_labparts',{}));let part;
  const setKind=kd=>{kind=kd;part=parts[kind];if(!KINDS[kind].parts[part])part='all';};setKind(kind);
  const root=()=>$('#v-lab'),ipStr=LAB.ipStr,oct=LAB.oct;
  const asParams=L=>kind==='sic'?{sic:ipStr(L.base),hosts:L.hosts.join(',')}:kind==='final'?{final:ipStr(L.base),hosts:`${L.a},${L.b}`}:kind==='vlsm'?{vlsm:ipStr(L.base),hosts:L.hosts.join(',')}:kind==='sub'?{subnet:ipStr(L.base),hosts:`${L.a},${L.b}`,spare:L.spare}:{lab:ipStr(L.base),hosts:L.hosts,r1:L.r1,r2:L.r2};
  const fixedOf=L=>kind==='sic'?{kind:'sic',base:ipStr(L.base),hosts:L.hosts.slice()}:kind==='final'?{kind:'final',base:ipStr(L.base),a:L.a,b:L.b}:kind==='vlsm'?{kind:'vlsm',base:ipStr(L.base),hosts:L.hosts.slice()}:kind==='sub'?{kind:'sub',base:ipStr(L.base),a:L.a,b:L.b,spare:L.spare}:{kind:'lab',base:ipStr(L.base),hosts:L.hosts,r1:L.r1,r2:L.r2};
  function setURL(){try{const u=new URL(location.href);u.search='';u.searchParams.set('tab','lab');if(pr)Object.entries(asParams(q.L)).forEach(([a,b])=>u.searchParams.set(a,b));history.replaceState(null,'',u.toString());}catch(e){}}
  function load(fixed){if(kind==='nd'&&!(fixed&&fixed.kind&&fixed.kind!=='nd')){render();return;}if(fixed&&fixed.kind&&KINDS[fixed.kind]&&fixed.kind!==kind){setKind(fixed.kind);store.set('ns_labkind',kind);}if(fixed&&!fixed.base)fixed=null;pr=fixed||null;q=kind==='sic'?LAB.genSicLab(fixed||null):kind==='final'?LAB.genFinalLab(fixed||null):kind==='vlsm'?LAB.genVlsmLab(fixed||null,part):kind==='sub'?LAB.genSubLab(fixed||null,part):LAB.genLab(fixed||null,part);k=0;miss=q.fields.map(()=>false);tries=q.fields.map(()=>0);shown=q.fields.map(()=>false);first=0;justDone=-1;done=false;msg='';hintN=0;keep=null;setURL();render();}
  function start(fixed){if(fixed&&fixed.kind==='nd'){setKind('nd');store.set('ns_labkind','nd');render();return;}if(kind==='nd'&&!(fixed&&fixed.kind)){render();return;}if(fixed||!q)load(fixed);else render();}
  const ipCell=v=>`<span class="ipf">${ipStr(v)}</span><span class="ips">.${oct(v,3)}</span>`;
  // the tables fill in as you answer (same layout as the lab handout)
  function sheet(){
    if(q.sheet)return q.sheet({end:done?q.fields.length:k,cur:done?-1:k,miss,justDone,ipCell});
    const n=q.fields.length,cur=done?-1:k,end=done?n:k,f=q.fields[cur<0?n-1:cur],L=q.L,key=f.key;
    const cls=j=>`${miss[j]?' miss':''}${j===justDone?' pop':''}`;
    const val=j=>{const g=q.fields[j];return g.type==='ip'?ipCell(g.answer):g.answer;};
    const S1=['need','bits','made','hper','enet','ebits','mbits','mdec'];
    const sec=S1.includes(key)?'s1':key[0]==='g'?'g':'t';
    const idx=pred=>q.fields.map((g,j)=>[g,j]).filter(([g])=>pred(g));
    const cell=j=>j<end?`<span class="fs-cv${cls(j)}">${val(j)}</span>`:j===cur?'<span class="fs-cur">?</span>':'';
    if(sec==='s1'){const rows=idx(g=>S1.includes(g.key)).filter(([,j])=>j<end);if(!rows.length)return '';
      return `<div class="fsheet"><div class="fs-sec">Step 1 so far</div>${rows.map(([g,j])=>`<div class="fs-row${cls(j)}"><span>${g.label}</span><b class="mono">${val(j)}</b></div>`).join('')}</div>`;}
    if(sec==='g'){const js=kk=>idx(g=>g.k===kk&&g.key[0]==='g').map(([,j])=>j);
      const rows=L.subs.map(s=>{const a=js(s.k);if(!a.length||a[0]>Math.max(end-1,cur))return '';return `<tr><td class="fs-rl">${s.k}</td>${a.map(j=>`<td>${cell(j)}</td>`).join('')}</tr>`;}).join('');
      return `<div class="fsheet"><div class="fs-sec">Subnet table</div><div class="tablewrap"><table class="fs-chart"><tr><th>#</th><th>Subnet address</th><th>First usable</th><th>Last usable</th><th>Broadcast</th></tr>${rows}</table></div></div>`;}
    const ref=part!=='subnet'?`<details class="fs-ref"${key==='asg'?' open':''}><summary>Subnet table${part==='table'?' (Step 1, done for you)':' (from Step 1)'}</summary><div class="tablewrap">${q.subTable}</div></details>`:'';
    const asg=idx(g=>g.key==='asg').filter(([,j])=>j<=Math.max(end-1,cur));
    const A=idx(g=>['aip','amask','agw'].includes(g.key)),mj=(A.find(([g])=>g.key==='amask')||[])[1];
    const rows=L.rows.map(r=>{const ip=A.find(([g])=>g.key==='aip'&&g.r===r),gw=A.find(([g])=>g.key==='agw'&&g.r===r);if(!ip||ip[1]>Math.max(end-1,cur))return '';
      return `<tr><td class="fs-rl">${r.dev}</td><td>${r.ifc}</td><td>${cell(ip[1])}</td><td>${mj!=null&&mj<end?`<span class="fs-cv">${ipCell(L.mask)}</span>`:mj===cur?'<span class="fs-cur">?</span>':''}</td><td>${gw?cell(gw[1]):'<span class="dim">N/A</span>'}</td></tr>`;}).join('');
    return `<div class="fsheet">${ref}${asg.length?`<div class="fs-sec">Step 2 · Subnet assignments</div><div class="tablewrap"><table class="fs-chart"><tr><th>#</th><th>Link</th><th>Subnet address</th></tr>${asg.map(([g,j])=>`<tr><td class="fs-rl">${g.l.j}</td><td>${g.l.desc.replace('the ','').replace('WAN link between R1 and R2','R1–R2 WAN link')}</td><td>${cell(j)}</td></tr>`).join('')}</table></div>`:''}
      ${rows?`<div class="fs-sec">Step 3 · Addressing Table</div><div class="tablewrap"><table class="fs-chart"><tr><th>Device</th><th>Interface</th><th>IP</th><th>Mask</th><th>Gateway</th></tr>${rows}</table></div>`:''}</div>`;
  }
  function toPart2(){const p=asParams(q.L),id=KINDS[kind].task;go('tasks',{id,params:p});try{const u=new URL(location.href);u.search='';u.searchParams.set('task',id);Object.entries(p).forEach(([a,b])=>u.searchParams.set(a,b));history.replaceState(null,'',u.toString());}catch(e){}}
  function check(){
    if(done)return;const f=q.fields[k],inp=$('#labIn'),raw=LAB.expand(f,inp.value);
    if(LAB.isBlank(raw)){msg=f.options?'Select an answer first.':'Enter an answer first.';msgCls='coach';renderQ();return;}
    if(LAB.isRight(f,raw)){if(!miss[k])first++;justDone=k;k++;msg='';hintN=0;if(k>=q.fields.length){done=true;const L=q.L;S.labs=(S.labs||0)+1;store.set('ns_labs',S.labs);}render();return;}
    miss[k]=true;tries[k]++;if(!hintN&&(LAB.hintsFor(q)[k]||[]).length)hintN=1;keep={k,v:inp.value};let d=null;try{d=q.diag(q.fields.map((g,j)=>j===k?raw:j<k?LAB.show(g):''))[k];}catch(e){}
    // a nudge, not the answer: the worked value stays hidden until “Show the answer”
    const canReveal=tries[k]>=2||hintN>=LAB.hintsFor(q)[k].length;
    msg=(d?String(d):'Check your answer and try again.').replace(/<b class="g mono">[^<]*<\/b>/g,'<b class="g mono">?</b>')+
      (shown[k]?'':` <span class="dim">${canReveal?'Try again, or choose Show the answer.':'Use the hint below and try again.'}</span>`);msgCls='bad';renderQ();
  }
  function own(){
    const box=$('#labOwn');if(!box.hidden){box.hidden=true;return;}box.hidden=false;box.textContent='';
    const fld=(lab,id,ph,mode)=>el('label',{},lab,el('input',{id,placeholder:ph,autocomplete:'off',spellcheck:'false',inputmode:mode}));
    const sel=(lab,id)=>el('label',{},lab,el('select',{id},...[1,2,3].map(v=>el('option',{value:v,text:v,selected:v===2}))));
    const m=el('div',{class:'own-msg',id:'labOwnMsg'});
    if(kind==='sic'){
      const go5=el('button',{class:'btn primary',type:'button',text:'Load lab',onclick:()=>{const r=LAB.sicFrom($('#labNet').value,[0,1,2,3].map(i=>$('#labH'+i).value));
        if(r.err){m.textContent=r.err;m.className='own-msg bad';return;}box.hidden=true;load(r);}});
      box.append(el('p',{class:'dim',text:'Set the /24 and how many hosts each subnet needs. They are laid out biggest first; Staff, Sales and IT go on R1 G0/0, G0/1 and G0/2, and Guest is reserved for later.'}),
        el('div',{class:'own-row'},fld('Network','labNet','192.168.0.0','decimal'),...['Staff','Sales','IT','Guest'].map((n,i)=>fld(n+' hosts','labH'+i,String([100,50,25,25][i]),'numeric')),go5,
          el('button',{class:'btn small ghost',type:'button',text:'Use the handout’s numbers',onclick:()=>{$('#labNet').value='192.168.0.0';[100,50,25,25].forEach((v,i)=>{$('#labH'+i).value=String(v);});go5.click();}})),m);
      $$('input',box).forEach(i=>i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go5.click();}}));$('#labNet').focus();return;}
    if(kind==='final'){
      const go4=el('button',{class:'btn primary',type:'button',text:'Load lab',onclick:()=>{const r=LAB.finalFrom($('#labNet').value,$('#labA').value,$('#labB').value);
        if(r.err){m.textContent=r.err;m.className='own-msg bad';return;}box.hidden=true;load(r);}});
      box.append(el('p',{class:'dim',text:'Set the /24 and how many hosts each LAN needs. Lab 124 gets the first subnet, Lab 214 the one right after it.'}),
        el('div',{class:'own-row'},fld('Network','labNet','192.168.1.0','decimal'),fld('Lab 124 hosts','labA','126','numeric'),fld('Lab 214 hosts','labB','62','numeric'),go4,
          el('button',{class:'btn small ghost',type:'button',text:'Use the handout’s numbers',onclick:()=>{$('#labNet').value='192.168.1.0';$('#labA').value='126';$('#labB').value='62';go4.click();}})),m);
      $$('input',box).forEach(i=>i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go4.click();}}));$('#labNet').focus();return;}
    if(kind==='sub'){
      const go3=el('button',{class:'btn primary',type:'button',text:'Load lab',onclick:()=>{const r=LAB.subFrom($('#labNet').value,$('#labA').value,$('#labB').value,$('#labS').value);
        if(r.err){m.textContent=r.err;m.className='own-msg bad';return;}box.hidden=true;load(r);}});
      box.append(el('p',{class:'dim',text:'Set the /24, the hosts LAN-A and LAN-B need, and how many spare subnets to leave for growth. Exactly one mask has to meet both, like the handout.'}),
        el('div',{class:'own-row'},fld('Network','labNet','192.168.0.0','decimal'),fld('LAN-A hosts','labA','50','numeric'),fld('LAN-B hosts','labB','40','numeric'),fld('Spare subnets','labS','2','numeric'),go3),m);
      $$('input',box).forEach(i=>i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go3.click();}}));$('#labNet').focus();return;}
    if(kind==='vlsm'){
      const go2=el('button',{class:'btn primary',type:'button',text:'Load lab',onclick:()=>{const r=LAB.vlsmFrom($('#labNet').value,[0,1,2,3].map(i=>$('#labH'+i).value));
        if(r.err){m.textContent=r.err;m.className='own-msg bad';return;}box.hidden=true;load(r);}});
      box.append(el('p',{class:'dim',text:'Set the /24 and how many host addresses each LAN needs. The subnets are laid out biggest first, then a /30 for the R1–R2 link.'}),
        el('div',{class:'own-row'},fld('Network','labNet','192.168.72.0','decimal'),...['R1 G0/0','R1 G0/1','R2 G0/0','R2 G0/1'].map((n,i)=>fld(n+' LAN','labH'+i,String([50,25,12,6][i]),'numeric')),go2),m);
      $$('input',box).forEach(i=>i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go2.click();}}));$('#labNet').focus();return;}
    const goBtn=el('button',{class:'btn primary',type:'button',text:'Load lab',onclick:()=>{const r=LAB.labFrom($('#labNet').value,$('#labHosts').value,$('#labR1').value,$('#labR2').value);
      if(r.err){m.textContent=r.err;m.className='own-msg bad';return;}box.hidden=true;load(r);}});
    box.append(el('p',{class:'dim',text:'Set the /24, how many addresses each LAN needs, and how many LANs each router has.'}),
      el('div',{class:'own-row'},fld('Network','labNet','192.168.100.0','decimal'),fld('Addresses per LAN','labHosts','25','numeric'),sel('LANs on R1','labR1'),sel('LANs on R2','labR2'),goBtn,
        el('button',{class:'btn small ghost',type:'button',text:'Use the 11.7.5 lab',onclick:()=>{$('#labNet').value='192.168.100.0';$('#labHosts').value='25';$('#labR1').value='2';$('#labR2').value='2';goBtn.click();}})),m);
    $$('#labNet,#labHosts',box).forEach(i=>i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();goBtn.click();}}));$('#labNet').focus();
  }
  function print(key){
    const PRINT=kind==='sic'?LAB.printSicHTML:kind==='final'?LAB.printFinalHTML:kind==='vlsm'?LAB.printVlsmHTML:kind==='sub'?LAB.printSubHTML:LAB.printLabHTML;
    const area=$('#printArea');area.innerHTML=`<div class="pp-title"><h2>${kind==='final'?'Final Skills Exam (practice)':'Packet Tracer: '+(kind==='sic'?'Skills Integration Challenge':kind==='vlsm'?'VLSM Design and Implementation':kind==='sub'?'Subnet an IPv4 Network':'Subnetting Scenario')}</h2><div>Name ______________________ &nbsp; Date ____________</div></div>${PRINT(q,1,false)}${key?`<div class="pp-key"><div class="pp-title"><h2>Answer key</h2></div>${PRINT(q,1,true)}</div>`:''}`;
    document.body.classList.add('printing');const off=()=>{document.body.classList.remove('printing');area.textContent='';removeEventListener('afterprint',off);};addEventListener('afterprint',off);
    try{window.print();}catch(e){}if(!('onafterprint' in window))setTimeout(off,500);
  }
  function renderQ(){
    const box=$('#labQ');if(!box)return;box.textContent='';
    if(done){const n=q.fields.length;
      box.append(el('div',{class:'done-banner'},el('b',{text:`${part==='all'?(kind==='vlsm'?'Parts 1–2':'Part 1'):KINDS[kind].parts[part]} done ✓`}),el('span',{text:` ${first} of ${n} right on the first try.`}),
        (()=>{const W=[...new Set(q.fields.filter((f,j)=>shown[j]).map(f=>f.label))];return W.length?el('div',{class:'dim',text:`You needed the answer for: ${W.slice(0,6).join(' · ')}${W.length>6?' …':''}. New lab gives you a different network to try those again.`}):null;})()),
        el('div',{class:'lab-sol',html:q.explain}),
        el('div',{class:'dacts'},el('button',{class:'btn primary',type:'button',text:`${KINDS[kind].cfg}: configure the devices →`,onclick:toPart2}),el('button',{class:'btn',type:'button',text:'New lab',onclick:()=>load(null)}),pr?el('button',{class:'btn ghost',type:'button',text:'Same network again',onclick:()=>load(pr)}):null));return;}
    const f=q.fields[k],n=q.fields.length;
    const inp=el('input',{id:'labIn','aria-label':f.label,'aria-describedby':'labFormat',autocomplete:'off',autocapitalize:'off',spellcheck:'false',inputmode:f.type==='cidr'?'text':f.type==='ip'?'decimal':'numeric',enterkeyhint:'done',
      placeholder:f.type==='cidr'?(f.pre?'4th octet/prefix':'Address/prefix'):f.type==='ip'?(f.pre?'4th octet':'IPv4 address'):null});
    if(keep?.k===k)inp.value=keep.v;
    inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();check();}});
    const hs=LAB.hintsFor(q)[k]||[];
    // pick-one and pick-all answers are chips that write into the (hidden) answer box
    let picks=null;
    if(f.type==='choice'||f.type==='multi'){inp.type='hidden';
      const sync=()=>{const S=f.type==='multi'?new Set(inp.value.split(/,\s*/).filter(Boolean)):new Set([inp.value]);$$('button',picks).forEach(b=>{const on=S.has(b.dataset.v);b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));});};
      picks=el('div',{class:'groups lab-picks',role:'group','aria-label':f.label,'aria-describedby':'labFormat'},...f.options.map(o=>el('button',{class:'chip',type:'button',text:o,'data-v':o,'aria-pressed':'false',onclick:()=>{
        if(f.type==='choice')inp.value=o;else{const S=new Set(inp.value.split(/,\s*/).filter(Boolean));S.has(o)?S.delete(o):S.add(o);inp.value=f.options.filter(x=>S.has(x)).join(', ');}sync();}})));
      sync();}
    const format={
      choice:'Select one answer.',multi:'Select all that apply.',
      bits:'Enter eight binary digits, including any leading zeros.',
      bin32:'Enter all 32 binary digits. Dots between octets are optional.',
      num:'Enter a whole number.',
      ip:f.pre?`${f.pre} is filled in. Enter the fourth octet, or the full dotted-decimal value.`:'Enter the full dotted-decimal value.',
      cidr:f.pre?`${f.pre} is filled in. Type the fourth octet of the subnet’s network address, a slash, and the prefix length (for example, 64/27 for ${f.pre}64/27). You can also enter the full address with its prefix.`:'Enter the network address followed by a slash and the prefix length.'
    }[f.type];
    box.append(el('div',{class:'dmeta'},el('span',{text:`Question ${k+1} of ${n} · ${f.where}`}),el('span',{text:`${first} first-try`})),
      el('div',{class:'lab-prog'},el('i',{style:`width:${Math.round(100*k/n)}%`})),
      el('div',{class:'dpurpose',text:f.label}),
      el('p',{class:'dim lab-format',id:'labFormat',text:format}),
      el('div',{class:'dbox'+(picks?' picks':'')},f.pre?el('span',{class:'tp',text:f.pre}):null,inp,picks),
      el('div',{class:'dfb lab-fb'},msg?el('div',{class:msgCls,html:msg}):null,
        hintN?el('ol',{class:'lab-hints'},...hs.slice(0,hintN).map(s=>el('li',{html:s.q+(s.tip?` <span class="dim">${s.tip}</span>`:'')}))):null),
      el('div',{class:'dacts'},el('button',{class:'btn primary',type:'button',text:'Check',onclick:check}),
        hintN<hs.length?el('button',{class:'btn',type:'button',text:hintN?'Next hint':'Hint',onclick:()=>{keep={k,v:inp.value};hintN++;miss[k]=true;renderQ();}}):null,
        !shown[k]&&(tries[k]>=2||(hintN>=hs.length&&tries[k]>=1))?el('button',{class:'btn ghost',type:'button',text:'Show the answer',onclick:()=>{
          keep=null;shown[k]=true;hintN=hs.length;msg=`Answer <b class="g mono">${escH(LAB.show(f))}</b> <span class="dim">${picks?'Select the answer shown':'Enter the value shown'}, then choose Check.</span>`;msgCls='coach';renderQ();
        }}):null));
    const sh=$('#labSheet');if(sh)sh.innerHTML=sheet();
    if(isDesktop()&&!picks)inp.focus();
  }
  function render(){
    const r=root();r.textContent='';
    const which=el('div',{class:'groups labkind',role:'group','aria-label':'Which lab'},...Object.entries(KINDS).map(([kd,K])=>el('button',{class:'chip'+(kd===kind?' on':''),type:'button',text:K.name,'aria-pressed':String(kd===kind),
      onclick:()=>{if(kd===kind)return;setKind(kd);store.set('ns_labkind',kind);if(kd==='nd'){render();return;}load(null);}})));
    const settings=el('details',{class:'lab-fold lab-settings'},el('summary',{text:'Change lab · '+KINDS[kind].name}),which);
    if(kind==='nd'){r.append(settings);try{const u=new URL(location.href);u.search='';u.searchParams.set('tab','lab');u.searchParams.set('lab','nd');history.replaceState(null,'',u.toString());}catch(e){}NDLab.render(r);return;}
    const seg=el('div',{class:'groups',role:'group','aria-label':'Lab part'},...Object.entries(KINDS[kind].parts).map(([key,name])=>el('button',{class:'chip'+(key===part?' on':''),type:'button',text:name,'aria-pressed':String(key===part),
      onclick:()=>{part=key;parts[kind]=part;store.set('ns_labparts',parts);load(pr||fixedOf(q.L));}})),
      el('button',{class:'chip',type:'button',text:`${KINDS[kind].cfg}: configure →`,onclick:toPart2}));
    const pk=el('label',{class:'dim lab-key'},el('input',{type:'checkbox',id:'labKey'}),' with answer key');
    settings.append(seg);
    r.append(settings,el('details',{class:'lab-fold lab-tools'},el('summary',{text:'Print, customize or start over'}),
        el('span',{class:'row'},el('button',{class:'btn small',type:'button',onclick:own},ico('edit'),'Your own lab'),el('button',{class:'btn small',type:'button',onclick:()=>print($('#labKey').checked)},ico('print'),'Print'),pk,el('button',{class:'btn small ghost',type:'button',text:'New lab',onclick:()=>load(null)})),
      el('div',{class:'own',id:'labOwn',hidden:true})),
      el('h2',{class:'lab-title',text:KINDS[kind].name}),
      el('details',{class:'lab-fold lab-brief',open:isDesktop()},el('summary',{text:'Scenario and topology'}),el('div',{class:'lab-prompt',html:q.prompt})),
      el('div',{class:'lab-grid'},el('div',{id:'labQ',class:'lab-q'}),el('details',{class:'lab-fold lab-tables',open:isDesktop()},el('summary',{text:'Addressing tables'}),el('div',{id:'labSheet'}))));
    renderQ();
  }
  return {start,load,get q(){return q;},get k(){return k;},get kind(){return kind;},check};
})();

/* ---------------- learning path ----------------
   The drill topics in teaching order (path-content.js). Each unit: a short lesson, a quick check, then a drill
   session. 80% right on the first try (no hint, no answer shown) adds a signal bar and unlocks the next unit, and
   each bar waits longer before the unit is due for review (1, 3, 7, 16, 35 days). After the drills, the unit's
   checkpoint task puts the commands to work on a simulated device. */
const Path=(()=>{
  const UNITS=(window.NSPath&&NSPath.UNITS)||[],DAY=864e5,WAIT=[0,1,3,7,16,35],MAXL=5;
  const VIEWS=['path','drills','tasks','lab','sandbox','cheat'];
  const root=$('#v-path');let view='map';
  function load(){const raw=store.get('ns_path',null),p={u:{},days:[]};
    if(raw&&typeof raw==='object'){const u=raw.u&&typeof raw.u==='object'?raw.u:{};
      UNITS.forEach(x=>{const r=u[x.id];if(r&&typeof r==='object'){const l=Math.floor(Number(r.l)),d=Number(r.d);p.u[x.id]={l:l>=0&&l<=MAXL?l:0,d:Number.isFinite(d)?d:0,s:r.s===true};}});
      if(Array.isArray(raw.days))p.days=raw.days.filter(d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)).slice(-60);}
    return p;}
  let P=load();
  const save=()=>store.set('ns_path',P);
  const U=id=>P.u[id]||(P.u[id]={l:0,d:0,s:false});
  const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  function dayStreak(){const set=new Set(P.days),d=new Date();if(!set.has(ymd(d)))d.setDate(d.getDate()-1);let n=0;while(set.has(ymd(d))){n++;d.setDate(d.getDate()-1);}return n;}
  const unlocked=i=>i===0||U(UNITS[i-1].id).l>=1;
  const isDue=x=>{const u=U(x.id);return u.l>=1&&u.d<=Date.now();};
  const taskDone=id=>!!(id&&S.tasks[id]&&S.tasks[id].done);
  const tasksOf=x=>[x.task,x.task2].filter(Boolean);
  const checkpoint=x=>tasksOf(x).find(t=>!taskDone(t));
  const taskTitle=id=>(CS.TASKS.find(t=>t.id===id)||{}).title||id;
  function recommend(){
    const due=UNITS.filter(isDue).sort((a,b)=>U(a.id).d-U(b.id).d);
    if(due.length>2)return {x:due[0],why:'review'};
    for(let i=0;i<UNITS.length;i++){const x=UNITS[i];if(!unlocked(i))break;
      if(U(x.id).l===0)return {x,why:'new'};
      const t=checkpoint(x);if(t)return {x,why:'task',task:t};}
    if(due.length)return {x:due[0],why:'review'};
    const weakest=UNITS.slice().sort((a,b)=>U(a.id).l-U(b.id).l||U(a.id).d-U(b.id).d)[0];
    return weakest?{x:weakest,why:'grow'}:null;
  }
  function bars(l){const s=el('span',{class:'pl-bars',role:'img','aria-label':`Signal ${l} of ${MAXL}`});for(let i=1;i<=MAXL;i++)s.append(el('i',{class:i<=l?'on':'',style:`height:${4+i*3}px`}));return s;}
  function dueText(x){const u=U(x.id);if(!u.l)return '';const d=Math.ceil((u.d-Date.now())/DAY);return d<=0?'Review due':d===1?'Review tomorrow':`Review in ${d} days`;}
  const num=i=>String(i+1).padStart(2,'0');
  const focus=on=>document.body.classList.toggle('pl-focus',on);
  const show=v=>VIEWS.forEach(k=>{$('#v-'+k).hidden=k!==v;});
  function back(){return el('button',{type:'button',class:'pl-back',id:'plBack',text:'← Path',onclick:()=>map()});}
  function map(){
    view='map';focus(false);if(Drills.inSession)Drills.endSession();show('path');root.textContent='';
    const r=recommend();if(!r)return;
    const verb=r.why==='new'?'Learn':r.why==='review'?'Review':r.why==='task'?'Checkpoint':'Practice';
    const label=r.why==='task'?taskTitle(r.task):r.x.name;
    const streak=dayStreak();
    root.append(el('div',{class:'pl-head'},el('div',null,el('div',{class:'pl-kicker',text:'Your path'}),el('h2',{text:`${UNITS.filter(x=>U(x.id).l>=1).length} of ${UNITS.length} units started`})),
      el('div',{class:'pl-streak',title:'Days in a row with a finished session'},el('b',{text:String(streak)}),el('small',{text:streak===1?'day in a row':'days in a row'}))));
    root.append(el('button',{type:'button',class:'btn primary pl-start',id:'plStart',onclick:()=>r.why==='task'?openTask(r.task):open(r.x)},el('small',{text:`${verb} · ${num(UNITS.indexOf(r.x))}`}),el('span',{text:label+' →'})));
    const ol=el('ol',{class:'pl-map'});
    UNITS.forEach((x,i)=>{const u=U(x.id),op=unlocked(i),due=isDue(x),cp=tasksOf(x);
      const sub=!op?'Finish the unit above to unlock':u.l?dueText(x):x===r.x?'Start here':'New';
      const li=el('li',{class:['pl-node',op?'':'locked',x===r.x?'next':'',due?'due':''].join(' ')});
      li.append(el('button',{type:'button','data-u':x.id,disabled:!op,'aria-label':x.name+(op?'':', locked'),onclick:()=>open(x,true)},
        el('span',{class:'pl-num',text:num(i)}),el('span',{class:'pl-txt'},el('b',{text:x.name}),el('small',{text:sub})),op?bars(u.l):el('span',{class:'pl-lock','aria-hidden':'true',text:'🔒'})));
      if(op&&u.l>=1&&cp.length)li.append(el('div',{class:'pl-cps'},...cp.map(t=>el('button',{type:'button',class:'pl-cp'+(taskDone(t)?' done':''),'data-task':t,onclick:()=>openTask(t)},el('span',{'aria-hidden':'true',text:taskDone(t)?'✓':'▸'}),document.createTextNode(' Checkpoint: '+taskTitle(t))))));
      ol.append(li);});
    root.append(ol,
      el('p',{class:'pl-note',text:'Each unit starts with a short lesson. A drill session with 80% right on the first try adds a bar and unlocks the next unit, and the unit comes back for review later so it sticks. A checkpoint task then puts the commands to work on a simulated device.'}),
      el('div',{class:'pl-free'},el('div',{class:'pl-kicker',text:'After the path'}),el('p',{class:'dim',text:'The Packet Tracer labs (subnetting, VLSM, connecting a router, IPv6 Neighbor Discovery, the Skills Integration Challenge) and the final exam practice use everything above.'}),
        el('button',{type:'button',class:'btn',id:'plLabs',text:'Open the Packet Tracer labs',onclick:()=>{setTab('lab');go('lab');}})));
  }
  function setTab(v){try{history.replaceState(null,'',location.pathname+(v==='path'?'':'?tab='+v));}catch(e){}}
  function openTask(id){go('tasks',{id});try{const u=new URL(location.href);u.search='';u.searchParams.set('task',id);history.replaceState(null,'',u.toString());}catch(e){}}
  function open(x,fromMap){const u=U(x.id);if(!u.s||(fromMap&&u.l===0))return lesson(x,0);if(fromMap)return unit(x);session(x);}
  function unit(x){view='unit';focus(true);root.textContent='';const u=U(x.id),i=UNITS.indexOf(x);
    root.append(back(),el('div',{class:'pl-kicker',text:`Unit ${num(i)} · ${x.group}`}),el('h2',{text:x.name}),el('div',{class:'pl-unitbars'},bars(u.l),el('span',{text:`${u.l} of ${MAXL}${dueText(x)?' · '+dueText(x):''}`})),
      el('div',{class:'pl-actions'},el('button',{type:'button',class:'btn primary',id:'plGo',text:`Drill · ${x.n} commands`,onclick:()=>session(x)}),el('button',{type:'button',class:'btn',id:'plLesson',text:'Read the lesson again',onclick:()=>lesson(x,0)}),
        ...tasksOf(x).map(t=>el('button',{type:'button',class:'btn',text:(taskDone(t)?'✓ ':'')+'Checkpoint: '+taskTitle(t),onclick:()=>openTask(t)}))));}
  function lesson(x,step){
    view='learn';focus(true);root.textContent='';const n=x.learn.length,i=UNITS.indexOf(x),onCheck=step>=n;
    const dots=el('div',{class:'pl-steps','aria-hidden':'true'});for(let k=0;k<=n;k++)dots.append(el('i',{class:k<step?'done':k===step?'on':''}));
    const body=el('div',{class:'pl-body'}),acts=el('div',{class:'pl-actions'});
    root.append(back(),el('div',{class:'pl-kicker',text:`Unit ${num(i)} · Lesson`}),el('h2',{text:x.name}),dots,body,acts);
    if(step>0)acts.append(el('button',{type:'button',class:'btn',id:'plPrev',text:'Back',onclick:()=>lesson(x,step-1)}));
    if(!onCheck){body.innerHTML=x.learn[step];const nb=el('button',{type:'button',class:'btn primary',id:'plNext',text:step===n-1?'Quick check →':'Next →',onclick:()=>lesson(x,step+1)});acts.append(nb);if(isDesktop())nb.focus({preventScroll:true});}
    else{const why=el('div',{class:'pl-why',id:'plWhy',role:'status'}),nb=el('button',{type:'button',class:'btn primary',id:'plNext',hidden:true,text:'Start the drills →',onclick:()=>session(x)});acts.append(nb);
      let tries=0;const opts=shuffle(x.check.o.map((t,k)=>[t,k])).map(([t,k])=>el('button',{type:'button',class:'btn pl-opt','data-k':String(k),text:t,onclick:e=>{const b=e.currentTarget;if(b.disabled)return;tries++;
        if(k===x.check.a){opts.forEach(o=>o.disabled=true);b.classList.add('ok');why.className='pl-why good';why.textContent='Correct. '+x.check.why;U(x.id).s=true;save();nb.hidden=false;nb.focus({preventScroll:true});}
        else{b.disabled=true;b.classList.add('no');why.className='pl-why bad';why.textContent=tries>=2?x.check.why+' Select the matching answer to continue.':x.check.tip;}}}));
      body.append(el('div',{class:'pl-kicker',text:'Quick check'}),el('p',{class:'pl-q',text:x.check.q}),el('div',{class:'pl-opts'},...opts),why);}
    root.scrollIntoView({block:'start'});
  }
  function session(x){
    const pool=CS.DRILLS.map((d,i)=>i).filter(i=>CS.DRILLS[i].g===x.group);let idx=[];while(idx.length<x.n)idx=idx.concat(shuffle(pool));idx=idx.slice(0,x.n);
    const st={right:0,scored:0,served:0};view='run';
    $$('#tabs .tab').forEach(b=>b.classList.toggle('on',b.dataset.v==='path'));show('drills');focus(true);
    Drills.session({idx,
      onResult(first){st.scored++;if(first)st.right++;},
      onDone(){done(x,st);},
      strip(c){if(!c.retry)st.served++;
        return el('div',{class:'pl-run'},el('button',{type:'button',class:'pl-back',id:'plQuit','aria-label':'End this session',text:'✕',onclick:()=>{Drills.endSession();map();}}),
          el('div',{class:'pl-runtxt'},el('b',{text:x.name}),el('small',{text:c.retry?'Fixing one you missed':`Command ${st.served} of ${x.n}`})),
          el('div',{class:'pl-prog','aria-hidden':'true'},el('i',{style:`width:${Math.round(100*st.scored/x.n)}%`})),bars(U(x.id).l));}});
    $('#v-drills').scrollIntoView({block:'start'});
  }
  function done(x,st){
    const u=U(x.id),before=u.l,pct=st.scored?st.right/st.scored:0;let msg;
    if(pct>=0.8){u.l=Math.min(MAXL,u.l+1);u.d=Date.now()+WAIT[u.l]*DAY;msg=u.l>before?'Signal up!':'Full signal. Keep it there.';}
    else if(pct>=0.5){u.d=Date.now()+DAY;msg='Getting there. One more session should do it.';}
    else{u.l=Math.max(0,u.l-1);u.d=Date.now();msg='This one needs another pass. Reread the lesson, then try again.';}
    u.s=true;const t=ymd(new Date());if(!P.days.includes(t))P.days.push(t);P.days=P.days.slice(-60);save();
    view='done';show('path');focus(true);root.textContent='';
    const i=UNITS.indexOf(x),nx=UNITS[i+1],cp=checkpoint(x),acts=el('div',{class:'pl-actions'});
    if(pct>=0.8&&cp)acts.append(el('button',{type:'button',class:'btn primary',id:'plCont',text:`Checkpoint: ${taskTitle(cp)} →`,onclick:()=>openTask(cp)}));
    else acts.append(el('button',{type:'button',class:'btn primary',id:'plCont',text:'Continue →',onclick:()=>{const r=recommend();if(r.why==='task')openTask(r.task);else open(r.x);}}));
    acts.append(pct<0.5?el('button',{type:'button',class:'btn',id:'plRe',text:'Reread the lesson',onclick:()=>lesson(x,0)}):el('button',{type:'button',class:'btn',id:'plAgain',text:'Drill again',onclick:()=>session(x)}),el('button',{type:'button',class:'btn ghost',id:'plMap',text:'Path',onclick:()=>map()}));
    root.append(el('div',{class:'pl-done'},el('div',{class:'pl-kicker',text:'Session complete'}),el('h2',{text:msg}),
      el('div',{class:'pl-score'},el('b',{text:`${st.right}/${st.scored}`}),el('span',{text:' right on the first try'})),
      el('div',{class:'pl-unitbars'},bars(before),el('span',{'aria-hidden':'true',text:'→'}),bars(u.l),el('span',{text:`${x.name} · ${dueText(x)}`})),
      before===0&&u.l>=1&&nx?el('p',{class:'pl-unlock',text:`Unlocked: ${nx.name}`}):null,
      pct>=0.8&&cp?el('p',{class:'dim',text:'Now put the commands together on a device. The checkpoint’s goals tick off as you configure it.'}):null,acts));
    $('#plCont').focus({preventScroll:true});root.scrollIntoView({block:'start'});
  }
  return {map,get view(){return view;},get progress(){return P;},UNITS,reset(){P={u:{},days:[]};save();}};
})();

/* ---------------- start: ?tab=… or ?task=…(&lab=…&hosts=…&r1=…&r2=…) ---------------- */
function subParams(sp){const h=String(sp.get('hosts')||'').slice(0,20).split(',');const r=LAB.subFrom(String(sp.get('subnet')||'').slice(0,40),h[0],h[1],String(sp.get('spare')||'').slice(0,4));return r.err?undefined:{subnet:r.base,hosts:`${r.a},${r.b}`,spare:r.spare};}
function sicUrl(sp){const r=LAB.sicFrom(String(sp.get('sic')||'').slice(0,40),String(sp.get('hosts')||'').slice(0,40));return r.err?undefined:{sic:r.base,hosts:r.hosts.join(',')};}
function finalUrl(sp){const h=String(sp.get('hosts')||'').slice(0,20).split(',');const r=LAB.finalFrom(String(sp.get('final')||'').slice(0,40),h[0],h[1]);return r.err?undefined:{final:r.base,hosts:`${r.a},${r.b}`};}
function vlsmParams(sp){const r=LAB.vlsmFrom(String(sp.get('vlsm')||'').slice(0,40),String(sp.get('hosts')||'').slice(0,40));return r.err?undefined:{vlsm:r.base,hosts:r.hosts.join(',')};}
function labParams(sp){
  const lab=sp.get('lab'),hosts=sp.get('hosts'),r1=sp.get('r1'),r2=sp.get('r2');if(!lab)return undefined;
  const b=IOS.ip2n(lab||'');if(b==null||(b&255)!==0||(b>>>24)===0||(b>>>24)===127||(b>>>24)>=224)return undefined;
  if(!/^\d{1,3}$/.test(hosts||'')||!/^[123]$/.test(r1||'')||!/^[123]$/.test(r2||''))return undefined;
  const need=Number(r1)+Number(r2)+1,n=Math.ceil(Math.log2(need));if(Number(hosts)<2||Number(hosts)>2**(8-n)-2)return undefined;
  return {lab,hosts:Number(hosts),r1:Number(r1),r2:Number(r2)};
}
renderStats();
(()=>{let sp;try{sp=new URLSearchParams(location.search);}catch(e){sp=new URLSearchParams('');}
  const task=sp.get('task'),tab=sp.get('tab');
  if(task&&CS.TASKS.some(x=>x.id===task))go('tasks',{id:task,params:task==='scenario'?labParams(sp):task==='vlsm-scenario'?vlsmParams(sp):task==='subnet-ipv4'?subParams(sp):task==='final-practice'?finalUrl(sp):task==='skills-challenge'?sicUrl(sp):task==='connect-router'&&sp.has('a')?{a:sp.get('a'),b:sp.get('b'),c:sp.get('c'),w:sp.get('w')}:undefined});
  else if(sp.has('subnet')&&!task){const p=subParams(sp);go('lab',{lab:p?{kind:'sub',base:p.subnet,a:Number(p.hosts.split(',')[0]),b:Number(p.hosts.split(',')[1]),spare:p.spare}:{kind:'sub'}});}
  else if(sp.has('sic')&&!task){const p=sicUrl(sp);go('lab',{lab:p?{kind:'sic',base:p.sic,hosts:p.hosts.split(',').map(Number)}:{kind:'sic'}});}
  else if(sp.has('final')&&!task){const p=finalUrl(sp);go('lab',{lab:p?{kind:'final',base:p.final,a:Number(p.hosts.split(',')[0]),b:Number(p.hosts.split(',')[1])}:{kind:'final'}});}
  else if(sp.has('vlsm')&&!task){const p=vlsmParams(sp);go('lab',{lab:p?{kind:'vlsm',base:p.vlsm,hosts:p.hosts.split(',').map(Number)}:{kind:'vlsm'}});}
  else if(sp.get('lab')==='nd'&&!task){go('lab',{lab:{kind:'nd'}});}
  else if(sp.has('lab')&&!task){const p=labParams(sp);go('lab',p?{lab:{kind:'lab',base:p.lab,hosts:p.hosts,r1:p.r1,r2:p.r2}}:undefined);}
  else{const TABS=['path','drills','tasks','lab','sandbox','cheat'],last=store.get('ns_tab',null),dflt=window.NS_DEFAULT_TAB;/* tests written before the path set NS_DEFAULT_TAB */
    go(TABS.includes(tab)?tab:TABS.includes(last)?last:TABS.includes(dflt)?dflt:'path');}})();

window.NS={go,Path,Tasks,Drills,Lab,NDLab,S,IOS,CS,LAB,ND};
})();
