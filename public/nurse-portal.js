/* Nurse login page: sign in, fill the profile form from /api/nurse/me, save, photos and documents. */
(()=>{
const root=document.querySelector('[data-portal]');if(!root)return;
const $=(s,r=root)=>r.querySelector(s),$$=(s,r=root)=>[...r.querySelectorAll(s)];
const esc=(s)=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const api=async(path,opt={})=>{const r=await fetch('/api/nurse'+path,{method:opt.method||'GET',credentials:'same-origin',headers:{'x-hn':'1',...(opt.body&&!(opt.raw)?{'Content-Type':'application/json'}:{}),...(opt.headers||{})},body:opt.raw?opt.body:opt.body?JSON.stringify(opt.body):undefined});const j=await r.json().catch(()=>({}));if(!r.ok){const e=new Error(j.error||'Something went wrong. Please try again.');e.status=r.status;throw e}return j};
const show=(v)=>{$$('[data-view]').forEach(x=>x.hidden=x.dataset.view!==v);if(v!=='app')window.scrollTo({top:0})};
const msg=(form,t,ok)=>{const m=$('[data-pf-msg]',form);if(m){m.textContent=t||'';m.classList.toggle('ok',!!ok)}};
let V=null,dirty=false;
const form=$('[data-pf-form]');
const STAGE={review:'Your registration is with our team. We call you to book an interview. You can update everything below until then.',draft:'Your profile is created and is being checked. It is not on the website yet. Changes to what families see are checked by our team before they go live.',live:'Your profile is live on the website. Changes to what families see are checked by our team before they go live.',none:'We could not find your registration. Please contact our team.'};

/* ---------- login, forgot, set password ---------- */
$('[data-pf-login]').addEventListener('submit',async(e)=>{e.preventDefault();const f=e.target;msg(f,'');const b=f.querySelector('button[type=submit]');b.disabled=true;
 try{await api('/login',{method:'POST',body:{phone:f.elements.phone.value,password:f.elements.password.value}});f.reset();await load()}catch(x){msg(f,x.message)}finally{b.disabled=false}});
$('[data-pf-forgot]').addEventListener('submit',async(e)=>{e.preventDefault();const f=e.target;msg(f,'');
 try{const j=await api('/forgot',{method:'POST',body:{phone:f.elements.phone.value}});msg(f,j.message,true)}catch(x){msg(f,x.message)}});
$('[data-pf-set]').addEventListener('submit',async(e)=>{e.preventDefault();const f=e.target;msg(f,'');const p=f.elements.password.value;
 if(p.length<8)return msg(f,'Use a password of at least 8 characters.');if(p!==f.elements.password2.value)return msg(f,'The two passwords are not the same.');
 try{await api('/set',{method:'POST',body:{token:location.hash.slice(5),password:p}});history.replaceState(null,'',location.pathname);await load()}catch(x){msg(f,x.message)}});
$$('[data-go-view]').forEach(b=>b.onclick=()=>show(b.dataset.goView));
$('[data-pf-logout]').onclick=async()=>{if(dirty&&!confirm('You have unsaved changes. Log out anyway?'))return;try{await api('/logout',{method:'POST'})}catch{}dirty=false;V=null;show('login')};

/* ---------- fill and collect the form ---------- */
const el=(n)=>form.elements[n];
const setV=(n,v)=>{const x=el(n);if(!x)return;if(x instanceof RadioNodeList||x.length&&x[0]&&x[0].type==='checkbox'){[...x].forEach(c=>c.checked=(v||[]).includes(c.value));return}if(x.type==='checkbox'){x.checked=!!v;return}x.value=v==null?'':v};
const val=(n)=>(el(n)?.value||'').trim(),list=(n)=>val(n).split(/[,\n]/).map(x=>x.trim()).filter(Boolean),many=(n)=>$$(`[name="${n}"]:checked`,form).map(x=>x.value),on=(n)=>!!el(n)?.checked;
function fill(){const p=V.profile||{},q=V.private||{},a=p.avail||{};
 ['name','gender','city','title','intro','video','experience','pnmcNo','pnmcExpiry'].forEach(k=>setV('p.'+k,p[k]));
 setV('p.areas',(p.areas||[]).join(', '));setV('p.otherSkills',(p.otherSkills||[]).join(', '));
 ['languages','specs','skills'].forEach(k=>$$(`[name="p.${k}"]`,form).forEach(c=>c.checked=(p[k]||[]).includes(c.value)));
 [0,1].forEach(i=>{const d=(p.degrees||[])[i]||{};setV(`deg${i}.degree`,d.degree);setV(`deg${i}.institute`,d.institute);setV(`deg${i}.year`,d.year)});
 ['firstAid','bls','acls'].forEach(k=>{const l=(p.lifeSupport||{})[k]||{};setV(`ls.${k}`,l.has);setV(`ls.${k}.valid`,l.valid)});
 setV('p.certs',(p.certs||[]).map(c=>[c.name,c.issuer,c.year].filter(Boolean).join(', ')).join('\n'));setV('p.training',(p.training||[]).join('\n'));
 [0,1,2].forEach(i=>{const j=(p.jobs||[])[i]||{};['org','type','designation','department','city','from','to'].forEach(k=>setV(`job${i}.${k}`,j[k]))});
 setV('a.immediate',a.immediate);setV('a.from',a.from);setV('a.locations',(a.locations||[]).join(', '));
 ['employment','shifts','timings'].forEach(k=>$$(`[name="a.${k}"]`,form).forEach(c=>c.checked=(a[k]||[]).includes(c.value)));
 const wants=/^Wants: /.test(a.note||'')?a.note.slice(7).split(', '):[];$$('[name="a.settings"]',form).forEach(c=>c.checked=wants.includes(c.value));
 ['phone','whatsapp','email','cnic','dob','city','address','salary'].forEach(k=>setV('v.'+k,q[k]));
 ['name','relation','phone'].forEach(k=>setV('v.emergency.'+k,(q.emergency||{})[k]));['bank','title','account'].forEach(k=>setV('v.bank.'+k,(q.bank||{})[k]));
 ['facebook','instagram','linkedin','tiktok'].forEach(k=>setV('v.social.'+k,(q.social||{})[k]));
 [0,1].forEach(i=>{const r=(q.references||[])[i]||{};['name','designation','org','phone'].forEach(k=>setV(`ref${i}.${k}`,r[k]))});
 const lockName=V.stage==='draft'||V.stage==='live';el('p.name').readOnly=lockName;const nh=el('p.name').closest('label').querySelector('small')||document.createElement('small');nh.textContent=lockName?'To change your name, contact our team':'';el('p.name').closest('label').appendChild(nh);
 el('v.cnic').readOnly=!!q.cnic;dirty=false}
function collect(){const settings=many('a.settings'),old=(V.profile.avail||{}).note||'';
 return{profile:{name:val('p.name'),gender:val('p.gender'),city:val('p.city'),title:val('p.title'),areas:list('p.areas'),languages:many('p.languages'),intro:val('p.intro'),video:val('p.video'),experience:val('p.experience'),
  degrees:[0,1].map(i=>({degree:val(`deg${i}.degree`),institute:val(`deg${i}.institute`),year:val(`deg${i}.year`)})).filter(d=>d.degree),pnmcNo:val('p.pnmcNo'),pnmcExpiry:val('p.pnmcExpiry'),
  lifeSupport:Object.fromEntries(['firstAid','bls','acls'].map(k=>[k,{has:on(`ls.${k}`),valid:val(`ls.${k}.valid`)}])),
  certs:val('p.certs').split('\n').map(x=>x.trim()).filter(Boolean).map(l=>{const [name,issuer,year]=l.split(',').map(x=>x.trim());return{name,issuer,year}}),training:val('p.training').split('\n').map(x=>x.trim()).filter(Boolean),
  specs:many('p.specs'),skills:many('p.skills'),otherSkills:list('p.otherSkills'),
  jobs:[0,1,2].map(i=>({org:val(`job${i}.org`),type:val(`job${i}.type`),designation:val(`job${i}.designation`),department:val(`job${i}.department`),city:val(`job${i}.city`),from:val(`job${i}.from`),to:val(`job${i}.to`)})).filter(j=>j.org),
  avail:{immediate:on('a.immediate'),from:val('a.from'),employment:many('a.employment'),shifts:many('a.shifts'),timings:many('a.timings'),locations:list('a.locations'),note:settings.length?'Wants: '+settings.join(', '):(/^Wants: /.test(old)?'':old)}},
 private:{whatsapp:val('v.whatsapp'),email:val('v.email'),cnic:el('v.cnic').readOnly?'':val('v.cnic'),dob:val('v.dob'),city:val('v.city'),address:val('v.address'),salary:val('v.salary'),
  emergency:{name:val('v.emergency.name'),relation:val('v.emergency.relation'),phone:val('v.emergency.phone')},bank:{bank:val('v.bank.bank'),title:val('v.bank.title'),account:val('v.bank.account')},
  social:Object.fromEntries(['facebook','instagram','linkedin','tiktok'].map(k=>[k,val(`v.social.${k}`)])),
  references:[0,1].map(i=>({name:val(`ref${i}.name`),designation:val(`ref${i}.designation`),org:val(`ref${i}.org`),phone:val(`ref${i}.phone`)})).filter(r=>r.name)}}}

/* ---------- header, photos, documents ---------- */
function draw(){
 $('[data-pf-name]').textContent=(V.profile.name||'Your profile')+(V.id?' ('+V.id+')':'');
 $('[data-pf-stage]').textContent=STAGE[V.stage]||'';
 $('[data-pf-pct]').textContent=V.percent+'%';$('[data-pf-ring]').style.setProperty('--p',V.percent);
 const todo=$('[data-pf-todo]');todo.innerHTML=V.missing.length?`<p class="nr-sub">Still to add (${V.missing.length})</p><ul>${V.missing.map(m=>`<li><button type="button" data-open="${esc(m.section)}">${esc(m.text)}</button></li>`).join('')}</ul>`:'<p class="pf-alldone">Your profile is complete. Thank you.</p>';
 $$('[data-open]',todo).forEach(b=>b.onclick=()=>{const d=$('#pf-'+b.dataset.open);if(d){d.open=true;d.scrollIntoView({behavior:'smooth',block:'start'})}});
 const pub=$('[data-pf-public]');pub.hidden=!V.url;if(V.url)pub.href=V.url;
 const pend=$('[data-pf-pending]');pend.hidden=!V.pending;if(V.pending)pend.textContent='Your latest changes to your public profile are waiting for our team to check. You can keep editing.';
 const counts={};V.missing.forEach(m=>counts[m.section]=(counts[m.section]||0)+1);$$('[data-sec-state]').forEach(s=>{const n=counts[s.dataset.secState]||0;s.textContent=n?n+' to add':'';s.className=n?'todo':''});
 $('[data-pf-photo-help]').textContent=`Add at least ${V.minPhotos} clear, recent photos: one of your face and two more, ideally in uniform. The first photo is your main photo.`+(V.stage==='review'?'':' New photos are checked by our team before they show on the website.');
 $('[data-pf-photo-count]').textContent=`${V.photos.length} photo${V.photos.length===1?'':'s'}${V.photos.length<V.minPhotos?' (add '+(V.minPhotos-V.photos.length)+' more)':''}`;
 $('[data-pf-photos]').innerHTML=V.photos.map((p,i)=>`<figure><img src="${esc(p.url)}" alt="Photo ${i+1}" loading="lazy"><figcaption>${i?`<button type="button" data-main="${i}">Make main</button>`:'<b>Main photo</b>'}<button type="button" data-rm="${i}" aria-label="Remove photo ${i+1}">Remove</button></figcaption></figure>`).join('');
 const sel=$('[data-pf-doctype]');if(!sel.options.length)sel.innerHTML='<option value="">Choose the type</option>'+V.docTypes.map(t=>`<option>${esc(t)}</option>`).join('');
 $('[data-pf-docs]').innerHTML=V.docs.length?V.docs.map(d=>`<li><b>${esc(d.type)}</b> <span>${esc(d.name||'')}</span> <em>Uploaded</em></li>`).join(''):'<li class="empty">No documents yet.</li>';
}
const savePhotos=async(keys)=>{try{V=await api('/photos',{method:'PUT',body:{photos:keys}});draw()}catch(x){alert(x.message)}};
$('[data-pf-photos]').addEventListener('click',(e)=>{const m=e.target.closest('[data-main]'),r=e.target.closest('[data-rm]');const keys=V.photos.map(p=>p.key);
 if(m){const [k]=keys.splice(+m.dataset.main,1);keys.unshift(k);savePhotos(keys)}
 if(r){if(!confirm('Remove this photo?'))return;keys.splice(+r.dataset.rm,1);savePhotos(keys)}});
const shrink=(file,max)=>new Promise(res=>{if(!/^image\//.test(file.type)||file.size<900*1024)return res(file);const img=new Image(),u=URL.createObjectURL(file);img.onload=()=>{const k=Math.min(1,max/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>res(b||file),'image/jpeg',.86)};img.onerror=()=>res(file);img.src=u});
const up=async(file,kind,type)=>{const body=await shrink(file,kind==='photo'?1600:2200);if(body.size>6*1048576)throw new Error(file.name+' is larger than 6 MB.');
 V=await api('/upload',{method:'POST',raw:true,body,headers:{'Content-Type':'application/octet-stream','X-Kind':kind,'X-Doctype':encodeURIComponent(type||''),'X-Filename':encodeURIComponent(file.name.slice(0,80))}});draw()};
$('#pf-photo-input').onchange=async(e)=>{const files=[...e.target.files];e.target.value='';const c=$('[data-pf-photo-count]');c.textContent='Uploading...';
 try{for(const f of files)await up(f,'photo')}catch(x){alert(x.message);draw()}};
$('[data-pf-docfile]').onchange=async(e)=>{const m=$('[data-pf-docmsg]'),t=$('[data-pf-doctype]').value,f=e.target.files[0];m.textContent='';m.classList.remove('ok');if(!f)return;
 if(!t){m.textContent='Choose the document type first.';e.target.value='';return}
 m.textContent='Uploading...';try{await up(f,'doc',t);m.textContent='Uploaded.';m.classList.add('ok');$('[data-pf-doctype]').value=''}catch(x){m.textContent=x.message}finally{e.target.value=''}};

/* ---------- save ---------- */
form.addEventListener('input',()=>{dirty=true;$('[data-pf-saved]').textContent='Unsaved changes'});
form.addEventListener('change',()=>{dirty=true;$('[data-pf-saved]').textContent='Unsaved changes'});
form.addEventListener('submit',async(e)=>{e.preventDefault();msg(form,'');
 const bad=$$('input,select,textarea',form).find(x=>!x.readOnly&&!x.checkValidity());
 if(bad){const d=bad.closest('details');if(d)d.open=true;const t=bad.closest('label')?.querySelector('.nr-l');msg(form,(t?t.textContent.replace('*','').trim():'This field')+': '+(bad.validity.valueMissing?'please fill this in.':'please check the format.'));bad.focus();return}
 const b=form.querySelector('button[type=submit]');b.disabled=true;$('[data-pf-saved]').textContent='Saving...';
 try{V=await api('/me',{method:'PUT',body:collect()});dirty=false;draw();$('[data-pf-saved]').textContent=V.pending?'Saved. Public changes are waiting for approval.':'Saved.'}catch(x){msg(form,x.message);$('[data-pf-saved]').textContent=''}finally{b.disabled=false}});
window.addEventListener('beforeunload',(e)=>{if(dirty){e.preventDefault();e.returnValue=''}});
$('[data-pf-pw]').addEventListener('submit',async(e)=>{e.preventDefault();const f=e.target;msg(f,'');
 try{await api('/password',{method:'POST',body:{old:f.elements.old.value,password:f.elements.password.value}});f.reset();msg(f,'Password changed.',true)}catch(x){msg(f,x.message)}});

/* ---------- start ---------- */
async function load(){try{V=await api('/me');fill();draw();show('app')}catch(x){if(x.status===401)show('login');else{show('login');msg($('[data-pf-login]'),x.message)}}}
const route=()=>{if(/^#set=[a-f0-9]{48}$/.test(location.hash)){msg($('[data-pf-set]'),'');show('set')}else if(!V)load()};
window.addEventListener('hashchange',route);route();
})();
