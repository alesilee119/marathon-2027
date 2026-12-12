'use strict';
/* ---------- Garmin Coach (encrypted data, decrypted on this device only) ---------- */
const G_URL='data/garmin.enc.json',G_KEY='r42_gpass';let gData=null,gErr='';
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function gDecrypt(pass){const r=await fetch(G_URL+'?t='+Date.now(),{cache:'no-store'}).catch(()=>fetch(G_URL));if(!r.ok)throw Error('Could not load Garmin data ('+r.status+')');const e=await r.json();
 const km=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
 const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:b64(e.salt),iterations:e.iter,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['decrypt']);
 let pt;try{pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64(e.iv)},key,b64(e.ct))}catch(x){throw Error('WRONG_PASS')}
 const d=JSON.parse(new TextDecoder().decode(pt));d.updated=e.updated;return d}
async function gLoad(pass){gErr='';try{gData=await gDecrypt(pass);LS.setItem(G_KEY,pass)}catch(e){gData=null;if(e.message=='WRONG_PASS'){LS.removeItem(G_KEY);gErr='That passcode did not work. Check the spelling (words joined with dashes).'}else gErr=e.message}rCoach()}
const VC={push:['#2ecc71','PUSH','Go for it today'],steady:['#3fa9f5','STEADY','Keep it easy and steady'],recover:['#f1c40f','RECOVER','Recovery day']};
const lv={low:'ok',medium:'warn',high:'warn'};
function gAppPred(sum){try{const p=predict(runs());if(p)return{t:p.t,src:'from your Strava best efforts'}}catch(e){}
 let b=null;(sum.runs||[]).filter(r=>+new Date(r.date)>Date.now()-120*DAY).forEach(r=>[['f5k',5],['f10k',10],['fhm',21.0975]].forEach(([k,d])=>{if(r[k]){const t=riegel(r[k],d)*1.05;if(!b||t<b)b=t}}));
 return b?{t:b,src:'Riegel +5% from your fastest Garmin splits'}:null}
function rCoach(){const el=$('#v-coach');if(!el)return;const pass=LS.getItem(G_KEY);
 if(!gData){el.innerHTML='<div class="card"><h2>Garmin Coach 🔒</h2><p>Your Garmin health data and coaching advice are encrypted. Enter your passcode once; it stays saved on this device.</p>'+
  '<input id="gp" type="password" autocomplete="current-password" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="word-word-word-word" value="">'+
  '<button id="gu">Unlock</button>'+(gErr?'<p class="warn">'+esc(gErr)+'</p>':'')+(pass&&!gErr?'<p class="muted">Unlocking…</p>':'')+'</div>';
  $('#gu').onclick=()=>{const v=$('#gp').value.trim().toLowerCase();if(v){el.querySelector('#gu').textContent='Unlocking…';gLoad(v)}};
  $('#gp').onkeydown=e=>{if(e.key=='Enter')$('#gu').click()};return}
 const S=gData.summary,A=gData.advice,c=S.current||{},D=S.daily||[],last=k=>{for(let i=D.length-1;i>=0;i--)if(D[i][k]!=null)return D[i];return null};
 const v=VC[A.verdict]||VC.steady,rd=c.readiness||{},race=c.race||{},ap=gAppPred(S),ls=last('sleep'),lr=last('rhr'),lh=last('hrv'),lb=last('bbHi');
 const avg=(k,n)=>{const x=D.slice(-n).map(d=>d[k]).filter(x=>x!=null);return x.length?x.reduce((a,b)=>a+b,0)/x.length:null};
 const card=(k,val,s)=>'<div class="card stat"><div class="k">'+k+'</div><div class="v">'+val+'</div><div class="s">'+s+'</div></div>';
 const mp=A.marathon_prediction||{};
 el.innerHTML='<div class="card" style="border-color:'+v[0]+'"><h3>Today · '+esc((A.generated||'').slice(0,10))+'</h3><div class="ring"><div class="big" style="color:'+v[0]+';font-size:34px">'+v[1]+'</div><div style="flex:1"><b>'+esc(A.headline||v[2])+'</b></div></div>'+
  '<p>'+esc(A.verdict_reason)+'</p><p><b>Today:</b> '+esc(A.today_session||'')+'</p><div class="muted">Garmin readiness '+(rd.score??'–')+' ('+esc((rd.level||'').toLowerCase())+')'+(rd.recoveryHours?' · recovery '+rd.recoveryHours+' h':'')+' · data updated '+esc(new Date(gData.updated||S.generated).toLocaleString())+'</div></div>'+
 '<div class="grid">'+card('VO2 max',c.vo2max??'–','Garmin, '+esc(c.vo2Date||''))+card('Training status',esc(c.trainingStatus||'–'),'since '+esc(c.statusSince||'–'))+
  card('Training load',c.acuteLoad??'–','7-day acute · chronic '+(c.chronicLoad??'–')+' · ratio '+(c.acwr??'–')+' '+esc((c.acwrStatus||'').toLowerCase()))+
  card('HRV',lh?lh.hrv+' ms':'–',lh?esc((lh.hrvS||'').toLowerCase())+' · 7-day '+(lh.hrv7??'–'):'')+card('Resting HR',lr?Math.round(lr.rhr)+' bpm':'–','30-day avg '+(avg('rhr',30)?.toFixed(0)??'–'))+
  card('Sleep',ls?ls.sleep:'–',ls?(ls.sleepH??'–')+' h · 7-day avg score '+(avg('sleep',7)?.toFixed(0)??'–'):'')+card('Body Battery',lb?lb.bbHi:'–',lb?'high today · low '+lb.bbLo+' · +'+(lb.bbCh??0)+'/−'+(lb.bbDr??0):'')+
  (c.lactateThreshold?card('Lactate threshold',c.lactateThreshold.hr+' bpm',fmtP(c.lactateThreshold.pace)):'')+'</div>'+
 '<div class="card"><h3>Marathon prediction</h3><table><tr><th>Source</th><th>Marathon</th><th>Half</th><th>10K</th><th>5K</th></tr>'+
  '<tr><td>Garmin</td><td><b>'+(race.mar?fmtT(race.mar):'–')+'</b></td><td>'+(race.hm?fmtT(race.hm):'–')+'</td><td>'+(race.k10?fmtT(race.k10):'–')+'</td><td>'+(race.k5?fmtT(race.k5):'–')+'</td></tr>'+
  '<tr><td>This app</td><td><b>'+(ap?fmtT(ap.t):'–')+'</b></td><td colspan="3" class="muted">'+(ap?esc(ap.src):'needs runs')+'</td></tr>'+
  '<tr><td>Coach</td><td><b>'+esc(mp.time||'–')+'</b></td><td colspan="3" class="muted">trend: '+esc(mp.trend||'–')+'</td></tr></table><p>'+esc(mp.comment||'')+'</p></div>'+
 '<div class="card"><h2>This week\'s actions</h2><ol>'+(A.actions||[]).map(x=>'<li><b>'+esc(x.title)+'</b> — '+esc(x.detail)+'</li>').join('')+'</ol></div>'+
 '<div class="card"><h3>Suggested next 7 days</h3><table>'+(A.next_week_plan||[]).map(x=>'<tr><td><b>'+esc(x.day)+'</b></td><td>'+esc(x.session)+'</td></tr>').join('')+'</table></div>'+
 '<div class="card"><h3>Load trend</h3><p>'+esc(A.weekly_load_trend||'')+'</p><h3>Strengths</h3><ul>'+(A.strengths||[]).map(x=>'<li class="ok">'+esc(x)+'</li>').join('')+'</ul>'+
  '<h3>Watch-outs</h3><ul>'+(A.risks||[]).map(x=>'<li><span class="ph">'+esc(x.type)+' · '+esc(x.level)+'</span> <span class="'+(lv[x.level]||'')+'">'+esc(x.detail)+'</span></li>').join('')+'</ul></div>'+
 '<div class="charts"><div class="card"><h3>VO2 max</h3><canvas id="gc1"></canvas></div><div class="card"><h3>Garmin marathon prediction</h3><canvas id="gc2"></canvas></div>'+
  '<div class="card"><h3>Weekly km (Garmin)</h3><canvas id="gc3"></canvas></div><div class="card"><h3>Weekly training load</h3><canvas id="gc4"></canvas></div>'+
  '<div class="card"><h3>Resting HR (bpm)</h3><canvas id="gc5"></canvas></div><div class="card"><h3>HRV last night (ms)</h3><canvas id="gc6"></canvas></div>'+
  '<div class="card"><h3>Sleep score</h3><canvas id="gc7"></canvas></div><div class="card"><h3>Body Battery high</h3><canvas id="gc8"></canvas></div></div>'+
 '<div class="card"><p class="muted">Advice written by AI ('+esc(A.model||'Claude')+') from your Garmin data; general guidance, not medical advice. Data is encrypted; only this device can read it with your passcode.'+(S.missing&&S.missing.length?' Not available from Garmin: '+esc(S.missing.join(', '))+'.':'')+'</p><button id="glock" class="btn2">Forget passcode on this device</button> <button id="grel" class="btn2">Reload data</button></div>';
 const D60=D.slice(-60),dl=D60.map(d=>d.date.slice(5).replace('-','/')),W=(S.weeks||[]).slice(-16),wl=W.map(w=>w.week.slice(5).replace('-','/'));
 const D120=D,dl120=D.map(d=>d.date.slice(5).replace('-','/'));
 chart($('#gc1'),D120.map(d=>d.vo2??null),dl120,{type:'line',color:'#2ecc71',fmt:v=>v.toFixed(1)});
 chart($('#gc2'),D120.map(d=>d.mar??null),dl120,{type:'line',color:'#fc4c02',fmt:v=>fmtT(v),invert:true});
 chart($('#gc3'),W.map(w=>w.km),wl);chart($('#gc4'),W.map(w=>w.load),wl,{color:'#3fa9f5'});
 chart($('#gc5'),D60.map(d=>d.rhr??null),dl,{type:'line',color:'#e74c3c',invert:true});chart($('#gc6'),D60.map(d=>d.hrv??null),dl,{type:'line',color:'#9b59b6'});
 chart($('#gc7'),D60.map(d=>d.sleep??null),dl,{type:'line',color:'#3fa9f5'});chart($('#gc8'),D60.map(d=>d.bbHi??null),dl,{type:'line',color:'#f1c40f'});
 $('#glock').onclick=()=>{if(confirm('Forget the Garmin passcode on this device?')){LS.removeItem(G_KEY);gData=null;rCoach()}};$('#grel').onclick=()=>{gData=null;gLoad(LS.getItem(G_KEY))}}
document.querySelector('nav [data-v="coach"]')?.addEventListener('click',()=>rCoach());
addEventListener('resize',()=>{if(gData&&!$('#v-coach').classList.contains('hidden'))rCoach()});
(()=>{const p=LS.getItem(G_KEY);rCoach();if(p)gLoad(p)})();
