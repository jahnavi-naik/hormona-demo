import {symptoms,symptomName,symptomSeverity,symptomNames,localDate,cycleInfo,parseIngredients,ingredientNotes,patternResearch,insights,emptyData,demoData} from './domain.js?v=4';
const key='hormona-v1';
const presentationDemo = new URLSearchParams(window.location.search).get('demo') === '1';
let data = presentationDemo ? demoData() : emptyData();
let storageError = false;
if (!presentationDemo) {
  try {
    const stored = JSON.parse(localStorage.getItem(key));
    if (stored?.version === 1 && stored.profile && Array.isArray(stored.products) && stored.logs) data = stored;
  } catch {
    storageError = true;
  }
}
let page = presentationDemo ? 'patterns' : 'home';
let selectedDate=localDate(), stream=null, scanTimer=null;
let activeDictation = null;
const $=s=>document.querySelector(s);const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={home:'⌂',products:'▤',log:'⊕',patterns:'✧',settings:'⚙'};
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('visible');setTimeout(()=>$('#toast').classList.remove('visible'),4000);}
function save(){if(presentationDemo)return true;try{localStorage.setItem(key,JSON.stringify(data));return true;}catch{toast('Could not save on this device. Export your data before closing.');storageError=true;return false;}}
const button=(text,action,cls='primary')=>`<button class="${cls}" data-action="${action}">${text}</button>`;
function render(){activeDictation?.abort();activeDictation=null;$('#app').innerHTML=`<aside class="sidebar"><a class="brand" href="#home">hormona<span>✳</span></a><div class="brand-caption">A LITTLE MORE IN TUNE</div><nav>${[['home','Overview'],['products','My products'],['log','Daily check-in'],['patterns','My patterns'],['settings','Personalization']].map(([p,label])=>`<button data-page="${p}" class="nav-item ${p===page?'active':''}"><span>${icons[p]}</span>${label}${p==='log'?'<i>+</i>':''}</button>`).join('')}</nav><div class="sidebar-bottom"><div class="privacy-mark">♧</div><strong>Your body. Your story.</strong><p>${presentationDemo ? 'Demo changes last until you refresh or exit.' : 'Stored in this browser.<br>Always yours to export or delete.'}</p><button class="text-button" data-page="settings">Your data & preferences ↗</button></div><div class="account"><span class="avatar">${esc(data.profile.name?.[0]?.toUpperCase()||'Y')}</span><div><strong>${esc(data.profile.name||'Your space')}</strong><small>${data.demo?'Exploring sample data':'Personal workspace'}</small></div></div></aside><div class="workspace"><header><span>YOUR WELLBEING, CONNECTED</span><div><span class="private-pill">◉ Browser-local</span><button class="avatar" data-page="settings" aria-label="Personalization">${esc(data.profile.name?.[0]?.toUpperCase()||'Y')}</button></div></header><main>${presentationDemo ? `<div class="demo-banner presentation-banner"><span><strong>Sofia’s demo workspace</strong> · Fictional check-ins</span><div>${button('Log today','checkin','text-button')} ${button('Reset demo','reset-demo','text-button')} <a class="text-button" href="?">Exit demo</a></div></div>` : data.demo?`<div class="demo-banner">You’re exploring sample data. These patterns are fictional. ${button('Exit demo','exit-demo','text-button')}</div>`:''}${storageError?'<p class="notice">Browser storage is unavailable. Export before closing to keep your work.</p>':''}${({home:home,products:products,log:log,patterns:patternsPage,settings:settings}[page])()}</main><footer>Made for your everyday, and the bigger picture. <span>Patterns, not a diagnosis.</span></footer></div><dialog id="modal"></dialog>`;bind();}
function home(){const c=cycleInfo(localDate(),data.profile),logs=Object.values(data.logs),today=data.logs[localDate()],patterns=insights(data);return `<div class="eyebrow">${new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})} <span>•</span> YOUR DAILY SPACE</div><div class="page-heading"><div><h1>A little more in tune${data.profile.name?`, ${esc(data.profile.name)}`:'.'}</h1><p>Small check-ins. A clearer picture of you.</p></div>${button('＋ Scan a product','scan')}</div><div class="dashboard"><section class="hero card"><div class="hero-content"><span class="eyebrow">GET TO KNOW YOUR RHYTHM</span><h2>Your body has a story.<br>Let’s connect the dots.</h2><p>What you use. How you feel. Where you are in your cycle.<br>A little awareness goes a long way.</p>${button(today?'View today’s check-in ↗':'Check in with yourself ↗','checkin','dark')}</div><div class="orbit-art" aria-hidden="true"><div class="orbit o1"></div><div class="orbit o2"></div><div class="orbit o3"></div><div class="art-center">✳</div><span class="art-label l1">your cycle</span><span class="art-label l2">your products</span><span class="art-label l3">your wellbeing</span></div></section><section class="card cycle-card"><div class="section-top"><span class="eyebrow">YOUR CYCLE</span><span>◒</span></div><div class="cycle-ring"><div><span>${c.day?'DAY':'YOUR'}</span><strong>${c.day||'—'}</strong><small>${esc(c.phase)}</small></div></div><p>${c.day?'A little context for how you feel.':'Add your last period to find your rhythm.'}</p><button class="text-button" data-page="settings">${c.day?'Edit cycle details':'Set up my cycle'} ↗</button><small class="muted">Calendar estimates · not for contraception</small></section><section class="card checkin-card"><div class="section-top"><div><span class="eyebrow">A MOMENT FOR YOU</span><h3>Today’s check-in</h3></div><span class="tag">${today?'Saved ✓':'~30 seconds'}</span></div><div class="quick-feelings">${[['☀','Energy',today?`${today.energy}/5`:'How’s your spark?'],['☺','Mood',today?.mood||'How do you feel?'],['✿','Skin',today?.symptoms.Breakouts?'Breakouts logged':'Any changes?'],['◡','Cramps',today?`${today.symptoms.Cramps||0}/3`:'Check in']].map(([i,l,v])=>`<button data-action="checkin"><span>${i}</span><strong>${l}</strong><small>${esc(v)}</small></button>`).join('')}</div></section><section class="card signal-card"><span class="eyebrow">✧ THE BIGGER PICTURE</span><h3>${patterns.length?'A connection worth exploring':'Your patterns start with you'}</h3><p>${patterns.length?esc(patterns[0].body):'Log how you feel and the products you use. Over time, your own patterns will start to come into focus.'}</p><button class="text-button" data-page="patterns">${patterns.length?'Explore my patterns':'How patterns work'} ↗</button></section><section class="card routine-card"><div class="section-top"><div><span class="eyebrow">YOUR EVERYDAY ESSENTIALS</span><h3>In your routine</h3></div><button class="text-button" data-page="products">View all ↗</button></div>${data.products.length?data.products.slice(0,3).map(p=>productRow(p)).join(''):`<div class="empty-inline">A home for the things you use.<br><button class="text-button" data-action="scan">Add your first product ＋</button></div>`}</section><section class="card progress-card"><span class="eyebrow">LITTLE STEPS ADD UP</span><h3>Make space for yourself.</h3><div class="week">${Array.from({length:7},(_,i)=>{const dt=new Date();dt.setDate(dt.getDate()-6+i);const date=localDate(dt);return `<div><span>${dt.toLocaleDateString(undefined,{weekday:'narrow'})}</span><b class="${data.logs[date]?'done':''}">${data.logs[date]?'✓':dt.getDate()}</b></div>`;}).join('')}</div><p><strong>${logs.length} check-in${logs.length===1?'':'s'}</strong> in your story. Every one helps.</p>${!logs.length?button('Explore with sample data','demo','text-button'):''}</section></div>`;}
function productRow(p){return `<button class="product-row" data-product="${esc(p.id)}"><span class="product-art ${esc(p.color||'sage')}"><i></i></span><span><strong>${esc(p.name)}</strong><small>${esc(p.brand||p.category)} · ${parseIngredients(p.ingredients).length} ingredients</small></span><span class="row-arrow">↗</span></button>`;}
function products(){return `<div class="eyebrow">WHAT YOU USE, ALL IN ONE PLACE</div><div class="page-heading"><div><h1>Your everyday, decoded.</h1><p>Get to know your ingredients. Keep track of what works for you.</p></div>${button('＋ Scan a product','scan')}</div><div class="toolbar"><input id="product-search" type="search" placeholder="Search your products or ingredients…" aria-label="Search products"><span class="tag">${data.products.length} products</span></div><div id="product-list" class="product-grid">${productCards(data.products)}</div>`;}
function productCards(items){return items.length?items.map(p=>`<article class="card product-card"><div class="product-visual ${esc(p.color||'sage')}"><div class="bottle"><span>${esc(p.brand||'hormona')}</span><b>${esc(p.category||'Daily care')}</b><small>YOUR DAILY RITUAL</small></div></div><div class="product-card-body"><span class="eyebrow">${esc(p.category)}</span><h3>${esc(p.name)}</h3><p>${parseIngredients(p.ingredients).length} ingredients · ${ingredientNotes(p.ingredients).length} context notes</p><button class="text-button" data-product="${esc(p.id)}">Explore ingredients ↗</button></div></article>`).join(''):`<section class="card empty-state"><span class="empty-icon">▤</span><h2>Your routine starts here.</h2><p>Scan a barcode, photograph a label, or enter ingredients yourself.</p>${button('Add a product','scan')}</section>`;}
function log(){const l=data.logs[selectedDate]||{symptoms:{},energy:3,mood:'Okay',sleep:7,flow:'None',notes:'',products:[]};return `<div class="eyebrow">A LITTLE LISTENING GOES A LONG WAY</div><div class="page-heading"><div><h1>How are you, really?</h1><p>No right answers. Just a moment to notice.</p></div><input type="date" id="log-date" value="${selectedDate}" max="${localDate()}" aria-label="Check-in date"></div><form id="log-form" class="log-layout"><section class="card form-card"><div class="section-top"><h3>Your body today</h3><span class="tag">${esc(cycleInfo(selectedDate,data.profile).phase)}</span></div><p class="muted">0 = none · 1 = mild · 2 = moderate · 3 = strong</p>${symptoms.map(s=>`<div class="symptom-row"><label for="sym-${s.replaceAll(' ','')}">${s}</label><select id="sym-${s.replaceAll(' ','')}" name="sym-${s}">${['None','Mild','Moderate','Strong'].map((v,i)=>`<option value="${i}" ${symptomSeverity(l,s)===i?'selected':''}>${i} · ${v}</option>`).join('')}</select></div>`).join('')}<div class="field"><label for="other-symptoms">Other symptoms</label><textarea id="other-symptoms" name="otherSymptoms" rows="2" maxlength="600" aria-describedby="other-symptoms-help">${esc(Object.entries(l.symptoms).filter(([name, severity]) => !symptoms.includes(symptomName(name)) && Number(severity) > 0).map(([name]) => name).join(', '))}</textarea><p id="other-symptoms-help" class="tiny">Type symptom names separated by commas or new lines. For example, dizziness, joint pain.</p>${voiceSymptomsButton()}</div><div class="field"><label for="energy">Energy <span>1 low → 5 high</span></label><input id="energy" name="energy" type="range" min="1" max="5" value="${l.energy}"><output id="energy-value">${l.energy}/5</output></div><div class="field"><label for="mood">Mood</label><select name="mood" id="mood">${['Low','Anxious','Okay','Good','Great'].map(m=>`<option ${m===l.mood?'selected':''}>${m}</option>`).join('')}</select></div><div class="two-col"><div class="field"><label for="sleep">Sleep (hours)</label><input type="number" name="sleep" id="sleep" min="0" max="24" step="0.5" value="${l.sleep}"></div><div class="field"><label for="flow">Period flow</label><select id="flow" name="flow">${['None','Spotting','Light','Medium','Heavy'].map(v=>`<option ${v===l.flow?'selected':''}>${v}</option>`).join('')}</select></div></div></section><div><section class="card form-card"><span class="eyebrow">THE OTHER HALF OF THE PICTURE</span><h3>What did you use?</h3><p class="muted">Select the products you actually used on this day.</p>${data.products.length?data.products.map(p=>`<label class="product-check"><input type="checkbox" name="products" value="${esc(p.id)}" ${l.products.includes(p.id)?'checked':''}><span><strong>${esc(p.name)}</strong><small>${esc(p.category)}</small></span></label>`).join(''):'<p>No products yet. Add one in My products, then return here.</p>'}<div class="field"><label for="notes">Anything else on your mind?</label><textarea id="notes" name="notes" rows="4" maxlength="4000" placeholder="Stress, changes to your routine, or a little note to yourself…">${esc(l.notes)}</textarea></div><button class="primary full" type="submit">Save my check-in ✓</button><p class="tiny">Saving again updates this date’s entry.</p></section>${data.logs[selectedDate]?`<button class="text-button danger" data-action="delete-log" type="button">Delete this check-in</button>`:''}</div></form><section class="card history"><h3>Your recent check-ins</h3>${Object.values(data.logs).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,7).map(l=>`<button class="history-row" data-date="${l.date}"><strong>${esc(l.date)}</strong><span>${Object.entries(l.symptoms).filter(([,n])=>n>0).map(([s])=>esc(s)).join(' · ')||'No symptoms reported'}</span><span>↗</span></button>`).join('')||'<p class="muted">Your first entry will appear here.</p>'}</section>`;}
const literatureCache = new Map();
let liveLiterature = presentationDemo;

function patternEvidence(signal) {
  const references = patternResearch(signal, data);
  if (!references.length) return '<p class="muted">No symptom-specific ingredient reference is available for this pattern.</p>';
  return references.map(reference => `<div class="pattern-evidence">
    <h4>Research context · ${esc(reference.ingredient)}</h4>
    <p>${esc(reference.exposure)}</p>
    <p>${esc(reference.finding)} <a href="${esc(reference.source)}" target="_blank" rel="noopener noreferrer">${esc(reference.sourceLabel)} ↗</a></p>
    <p>${esc(reference.limitation)}</p>
    <p><strong>For your doctor visit</strong> · ${esc(reference.followUp)}</p>
    <div class="literature-results" data-literature-query="${esc(reference.literatureQuery)}" aria-live="polite"></div>
  </div>`).join('');
}

function updatePatternLiterature() {
  const toggle = $('#live-literature');
  if (toggle) {
    toggle.onchange = () => {
      liveLiterature = toggle.checked;
      updatePatternLiterature();
    };
  }
  for (const region of document.querySelectorAll('[data-literature-query]')) {
    const query = region.dataset.literatureQuery;
    region.replaceChildren();
    if (!liveLiterature) continue;
    if (!literatureCache.has(query)) {
      const url = new URL('https://www.ebi.ac.uk/europepmc/webservices/rest/search');
      url.search = new URLSearchParams({ query, format: 'json', pageSize: '5' });
      const request = fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(8000) })
        .then(response => {
          if (!response.ok) throw new Error('Literature service unavailable');
          return response.json();
        })
        .then(response => response.resultList.result.filter(article => article.source === 'MED'
          && /^\d+$/.test(article.id) && article.title).slice(0, 3))
        .then(articles => {
          literatureCache.set(query, { articles, request });
          return articles;
        })
        .catch(() => {
          literatureCache.delete(query);
          return null;
        });
      literatureCache.set(query, { request });
    }
    region.textContent = 'Looking up related publications…';
    literatureCache.get(query).request.then(articles => {
      if (!region.isConnected || !liveLiterature) return;
      if (!articles?.length) {
        region.textContent = articles ? 'No publications returned for this topic.' : 'Live literature is temporarily unavailable.';
        return;
      }
      const heading = document.createElement('p');
      heading.textContent = 'Related PubMed records from Europe PMC. Search results may vary in relevance.';
      const list = document.createElement('ul');
      for (const article of articles) {
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.href = `https://pubmed.ncbi.nlm.nih.gov/${article.id}/`;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = article.title;
        item.append(link);
        list.append(item);
      }
      region.replaceChildren(heading, list);
    });
  }
}

function patternsPage(){const signals=insights(data),count=Object.keys(data.logs).length; const insightCards = `<div class="insight-grid">${signals.length?signals.map(s=>`<section class="card insight-card"><span class="eyebrow">✧ OBSERVED ASSOCIATION ${data.demo?'· SAMPLE DATA':''}</span><h3>${esc(s.title)}</h3><p>${esc(s.body)}</p><p class="muted">${esc(s.detail)}</p>${s.product?`<div class="ingredient-strip">Ingredient context: ${esc(s.product.ingredients)}<br><button class="text-button" data-product="${esc(s.product.id)}">Read ingredient notes ↗</button></div>${patternEvidence(s)}`:''}</section>`).join(''):`<section class="card empty-state"><span class="empty-icon">✧</span><h2>Good things take a little time.</h2><p>Product comparisons need at least 5 logged days with and 5 without a product. Cycle comparisons need 5 days in each phase group. Keep logging even on symptom-free days.</p>${button('Add a check-in','checkin')}</section>`}</div>`;return `<div class="eyebrow">PERSONAL TO YOU. GROUNDED IN YOUR LOGS.</div><div class="page-heading"><div><h1>The bigger picture.</h1><p>Connect what you use with how you feel, one day at a time.</p></div>${button('↓ Doctor summary','summary','secondary')}</div>${signals.some(signal => patternResearch(signal, data).length) && !presentationDemo
    ? `<p class="literature-setting"><label><input id="live-literature" type="checkbox" ${liveLiterature ? 'checked' : ''}> Include live publications from Europe PMC</label><br><small>Sends the research topic keywords. Your entries, products and notes stay here.</small></p>`
    : ''}<div class="stats"><section class="card"><strong>${count}</strong><span>days checked in</span></section><section class="card"><strong>${data.products.length}</strong><span>products in your routine</span></section><section class="card"><strong>${signals.length}</strong><span>associations to explore</span></section></div>${presentationDemo ? `<section class="demo-story"><h2>Sofia’s skin symptoms</h2><p>Sofia started tracking which days she used her daily glow moisturizer and when breakouts or an itchy rash showed up. After nearly four weeks of check-ins, she opens Patterns to compare those days.</p></section>${insightCards}` : ''}<section class="card chart-card"><div class="section-top"><div><span class="eyebrow">YOUR LAST 28 DAYS</span><h3>A little perspective</h3></div><span class="tag">Breakout severity</span></div><div class="chart" role="img" aria-label="Breakout severity for each of the last 28 days. Gray marks indicate unlogged days.">${Array.from({length:28},(_,i)=>{const dt=new Date();dt.setDate(dt.getDate()-27+i);const date=localDate(dt),l=data.logs[date];return `<div class="bar-slot" title="${date}: ${l?`breakout severity ${l.symptoms.Breakouts||0} of 3`:'not logged'}"><div class="bar ${!l?'missing':''}" style="height:${l?Math.max(6,Number(l.symptoms.Breakouts||0)*28):4}px"></div><small>${i%4===0?dt.getDate():''}</small></div>`;}).join('')}</div><p class="tiny">Date → · Taller bars = stronger symptoms · Gray = not logged</p></section>${presentationDemo ? '' : insightCards}<div class="notice">These are descriptive associations from your entries, not causal findings or medical advice. Unlogged days are excluded. Ingredient exposure, dose, and confounding factors aren’t measured.</div>`;}
function settings(){const p=data.profile;return `<div class="eyebrow">YOUR SPACE, YOUR WAY</div><div class="page-heading"><div><h1>Made personal.</h1><p>A little context helps your story come together.</p></div></div><div class="log-layout"><form id="profile-form" class="card form-card"><h3>About your rhythm</h3><div class="field"><label for="name">What should we call you?</label><input id="name" name="name" maxlength="60" value="${esc(p.name)}" placeholder="Your first name"></div><div class="field"><label for="lastPeriod">Last period start date</label><input type="date" name="lastPeriod" id="lastPeriod" max="${localDate()}" value="${esc(p.lastPeriod)}"></div><div class="two-col"><div class="field"><label for="cycleLength">Usual cycle (days)</label><input type="number" id="cycleLength" name="cycleLength" min="15" max="90" required value="${p.cycleLength}"></div><div class="field"><label for="periodLength">Period length (days)</label><input type="number" id="periodLength" name="periodLength" min="1" max="14" required value="${p.periodLength}"></div></div><div class="field"><label for="focus">What are you curious about?</label><select id="focus" name="focus">${['Skin & breakouts','Cycle & symptoms','Energy & wellbeing','My product ingredients'].map(f=>`<option ${p.focus===f?'selected':''}>${f}</option>`).join('')}</select></div><p class="muted">Cycle estimates are approximate, especially with PCOS or irregular cycles. They don’t confirm ovulation and should not guide contraception.</p><button class="primary">Save preferences</button></form><div><section class="card form-card"><span class="eyebrow">YOUR BODY. YOUR DATA.</span><h3>You’re in control.</h3><p>This first version saves your logs in this browser’s local storage. There’s no account or cloud sync. People using this browser profile may be able to access them.</p><p>Barcode lookup sends only the barcode to Open Beauty Facts. Label photos are processed on your device using a third-party OCR library downloaded on demand.</p><div class="stack">${button('↓ Export all my data (JSON)','export','secondary')}${button('↓ Create doctor summary','summary','secondary')}${!data.demo?button('Explore sample data','demo','secondary'):''}${button('Delete all local data','delete-all','text-button danger')}</div><p class="tiny">Exports contain personal health information. Store them somewhere private. Clearing browser data removes your records here.</p></section></div></div>`;}
function checkInSymptoms(form) {
  const reported = new Map(symptoms.map(symptom => [symptom, Number(form.get('sym-' + symptom))]));
  for (const text of String(form.get('otherSymptoms') ?? '').split(/[,;\n]+/)) {
    const name = symptomName(text);
    if (name && !reported.get(name)) reported.set(name, 1);
  }
  return Object.fromEntries(reported);
}

function voiceSymptomsButton() {
  if (!window.SpeechRecognition && !window.webkitSpeechRecognition) return '';
  return `<button type="button" id="dictate-symptoms" class="secondary">Dictate symptoms</button>
    <p class="tiny">Your browser may send audio to its speech service. Review the text before saving.</p>
    <p class="tiny" id="dictation-status" role="status"></p>`;
}

function bindSymptomDictation() {
  const button = $('#dictate-symptoms');
  if (!button) return;
  const input = $('#other-symptoms');
  const status = $('#dictation-status');
  let recognition;
  let requestingStop = false;

  button.onclick = () => {
    if (recognition) {
      if (!requestingStop) {
        recognition.stop();
        requestingStop = true;
        button.disabled = true;
      }
      return;
    }
    const SpeechRecognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    recognition.lang = document.documentElement.lang || 'en';
    recognition.onresult = event => {
      if (!input.isConnected) return;
      const transcript = event.results[0][0].transcript.trim().replace(/\.$/, '');
      input.value = [input.value.trim(), transcript].filter(Boolean).join(', ').slice(0, input.maxLength);
      status.textContent = 'Review the transcript and separate each symptom with a comma.';
    };
    recognition.onerror = () => {
      status.textContent = 'Could not transcribe audio. You can type your symptoms above.';
    };
    recognition.onend = () => {
      if (activeDictation === recognition) activeDictation = null;
      recognition = null;
      requestingStop = false;
      button.disabled = false;
      button.textContent = 'Dictate symptoms';
      if (status.textContent === 'Listening…') status.textContent = 'No transcript was captured.';
    };
    try {
      recognition.start();
      activeDictation = recognition;
      button.textContent = 'Stop dictation';
      status.textContent = 'Listening…';
    } catch {
      recognition = null;
      status.textContent = 'Could not start dictation. You can type your symptoms above.';
    }
  };
}

function bind(){updatePatternLiterature();bindSymptomDictation();document.querySelectorAll('[data-page]').forEach(el=>el.onclick=()=>{page=el.dataset.page;render();window.scrollTo(0,0);});document.querySelectorAll('[data-action]').forEach(el=>el.onclick=()=>action(el.dataset.action));bindProducts();$('#product-search')?.addEventListener('input',e=>{const q=e.target.value.toLowerCase();$('#product-list').innerHTML=productCards(data.products.filter(p=>`${p.name} ${p.brand} ${p.ingredients}`.toLowerCase().includes(q)));bindProducts();});$('#log-date')?.addEventListener('change',e=>{if(e.target.value&&e.target.value<=localDate()){selectedDate=e.target.value;render();}});document.querySelectorAll('[data-date]').forEach(el=>el.onclick=()=>{selectedDate=el.dataset.date;render();});$('#energy')?.addEventListener('input',e=>$('#energy-value').textContent=`${e.target.value}/5`);$('#log-form')?.addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target);data.logs[selectedDate]={date:selectedDate,symptoms:checkInSymptoms(f),energy:Number(f.get('energy')),mood:f.get('mood'),sleep:Number(f.get('sleep')),flow:f.get('flow'),notes:f.get('notes'),products:f.getAll('products')};if(save())toast('A little more of your story, saved.');render();});$('#profile-form')?.addEventListener('submit',e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));if(Number(f.periodLength)>=Number(f.cycleLength)){toast('Period length must be shorter than cycle length.');return;}data.profile={...f,cycleLength:Number(f.cycleLength),periodLength:Number(f.periodLength)};if(save())toast('Your preferences are saved.');render();});}
function bindProducts(){document.querySelectorAll('[data-product]').forEach(el=>el.onclick=()=>showProduct(el.dataset.product));}
function action(a){
  if (a === 'reset-demo' && presentationDemo) {
    data = demoData();
    page = 'patterns';
    selectedDate = localDate();
    render();
    window.scrollTo(0, 0);
    return;
  }
  if (a === 'delete-all' && presentationDemo) {
    action('reset-demo');
    return;
  }
if(a==='scan')scan();if(a==='checkin'){selectedDate=localDate();page='log';render();}if(a==='export')download(`hormona-${localDate()}.json`,JSON.stringify(data,null,2),'application/json');if(a==='summary')summary();if(a==='demo'){if(data.demo)return;if(Object.keys(data.logs).length||data.products.length){toast('Export and clear your records before loading sample data.');return;}try{sessionStorage.setItem('hormona-before-demo',JSON.stringify(data));}catch{}data=demoData();save();render();}if(a==='exit-demo'){try{data=JSON.parse(sessionStorage.getItem('hormona-before-demo'))||emptyData();sessionStorage.removeItem('hormona-before-demo');}catch{data=emptyData();}save();render();}if(a==='delete-all'&&confirm('Permanently delete all Hormona data saved in this browser? Export first if you want a copy.')){data=emptyData();try{sessionStorage.removeItem('hormona-before-demo');}catch{}save();render();toast('All local records deleted.');}if(a==='delete-log'&&confirm('Delete this day’s check-in?')){delete data.logs[selectedDate];save();render();}}
function modal(html){stopCamera();const d=$('#modal');d.innerHTML=`<button class="modal-close" aria-label="Close dialog">×</button>${html}`;d.showModal();$('.modal-close').onclick=()=>d.close();d.onclose=stopCamera;}
function showProduct(id){const p=data.products.find(p=>p.id===id);if(!p)return;const notes=ingredientNotes(p.ingredients);modal(`<span class="eyebrow">YOUR PRODUCT, A LITTLE CLEARER</span><h2>${esc(p.name)}</h2><p>${esc(p.brand)} · ${esc(p.category)}</p><h3>Ingredients on the label</h3><div class="ingredient-tags">${parseIngredients(p.ingredients).map(i=>`<span>${esc(i)}</span>`).join('')}</div><h3>What to know</h3>${notes.length?notes.map(n=>`<div class="ingredient-note"><span class="tag">${n.tag}</span><h4>${n.name}</h4><p>${n.description}</p><a href="${n.source}" target="_blank" rel="noopener noreferrer">Read source ↗</a></div>`).join(''):'<p>No entries from our small reference set match these ingredients. This is not a safety rating or a complete ingredient review.</p>'}<p class="tiny">Sources provide ingredient context, not a review of this formulation. Verify the list against your packaging.</p><div class="modal-actions"><button class="secondary" id="edit-product">Edit product</button><button class="text-button danger" id="remove-product">Remove from routine</button></div>`);$('#edit-product').onclick=()=>scan(p);$('#remove-product').onclick=()=>{if(confirm('Remove this product and its links from daily logs?')){data.products=data.products.filter(x=>x.id!==id);Object.values(data.logs).forEach(l=>l.products=l.products.filter(x=>x!==id));save();$('#modal').close();render();}};}
function scan(existing){modal(`<span class="eyebrow">MEET YOUR INGREDIENTS</span><h2>${existing?'Edit your product':'A little label literacy.'}</h2><p>Scan a barcode, read a label photo, or add the details yourself.</p>${!existing?`<div class="scan-box"><label for="barcode">Product barcode</label><div class="inline"><input id="barcode" inputmode="numeric" placeholder="Enter 8–14 digit barcode"><button id="lookup" class="secondary">Look up</button></div><div class="scan-options"><button id="camera" class="text-button" type="button">▣ Use barcode camera</button><label class="text-button upload" for="label-photo">↑ Read label photo<input type="file" id="label-photo" accept="image/*" capture="environment"></label></div><video id="camera-video" playsinline muted hidden></video><p id="scan-status" class="tiny" role="status">Lookups use Open Beauty Facts. Always verify the result.</p></div>`:''}<form id="product-form"><div class="two-col"><div class="field"><label for="product-name">Product name</label><input required id="product-name" name="name" maxlength="150" value="${esc(existing?.name||'')}"></div><div class="field"><label for="brand">Brand</label><input id="brand" name="brand" maxlength="150" value="${esc(existing?.brand||'')}"></div></div><div class="field"><label for="category">Category</label><select id="category" name="category">${['Skincare','Haircare','Period care','Supplement','Other'].map(c=>`<option ${existing?.category===c?'selected':''}>${c}</option>`).join('')}</select></div><div class="field"><label for="ingredients">Ingredients <span>Separate with commas</span></label><textarea required id="ingredients" name="ingredients" rows="5" maxlength="20000" placeholder="Aqua, Glycerin, Niacinamide…">${esc(existing?.ingredients||'')}</textarea></div><p class="tiny">Review extracted text before saving. This prototype has a small ingredient reference set and does not assign safety scores.</p><button class="primary full">${existing?'Save changes':'Add to my routine ＋'}</button></form>`);$('#product-form').onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));if(!f.name.trim()||!parseIngredients(f.ingredients).length){toast('Add a product name and ingredients.');return;}const p={...f,name:f.name.trim(),id:existing?.id||crypto.randomUUID(),added:existing?.added||localDate(),color:existing?.color||['sage','peach','sand'][data.products.length%3]};if(existing)data.products=data.products.map(x=>x.id===p.id?p:x);else data.products.push(p);save();$('#modal').close();page='products';render();toast('Your routine is updated.');};if(!existing){$('#lookup').onclick=lookup;$('#camera').onclick=startCamera;$('#label-photo').onchange=readLabel;}}
async function lookup(){const code=$('#barcode').value.replace(/\s/g,'');if(!/^\d{8,14}$/.test(code)){$('#scan-status').textContent='Enter a valid 8–14 digit barcode.';return;}const status=$('#scan-status'),btn=$('#lookup');btn.disabled=true;status.textContent='Looking up your product…';try{const res=await fetch(`https://world.openbeautyfacts.org/api/v2/product/${code}.json?fields=product_name,brands,ingredients_text`,{signal:AbortSignal.timeout(15000)});if(!res.ok)throw Error('Lookup service is unavailable.');const json=await res.json();if(json.status!==1)throw Error('Product not found. Try a label photo or enter the details below.');if(!status.isConnected)return;$('#product-name').value=json.product.product_name||'';$('#brand').value=json.product.brands||'';$('#ingredients').value=json.product.ingredients_text||'';status.textContent=json.product.ingredients_text?'Found it. Please verify every field against your packaging.':'Found a product, but no ingredient list. Add it below.';}catch(e){if(status.isConnected)status.textContent=e.name==='TimeoutError'?'Lookup timed out. Try again or enter the details below.':e.message;}finally{if(btn.isConnected)btn.disabled=false;}}
function stopCamera(){if(scanTimer)clearTimeout(scanTimer);scanTimer=null;stream?.getTracks().forEach(t=>t.stop());stream=null;}
async function startCamera(){const status=$('#scan-status');if(!('BarcodeDetector' in window)){status.textContent='Barcode camera detection is unavailable in this browser. Enter the barcode or use a label photo.';return;}try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});if(!status.isConnected){stopCamera();return;}const video=$('#camera-video');video.hidden=false;video.srcObject=stream;await video.play();const detector=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e']});status.textContent='Point your camera at the barcode.';const detect=async()=>{if(!stream)return;try{const codes=await detector.detect(video);if(codes.length){$('#barcode').value=codes[0].rawValue;stopCamera();video.hidden=true;lookup();return;}scanTimer=setTimeout(detect,300);}catch{stopCamera();status.textContent='Camera scan failed. Enter the barcode instead.';}};detect();}catch{stopCamera();if(status.isConnected)status.textContent='Camera unavailable or permission denied. Enter the barcode or use a photo.';}}
let ocrPromise;
async function readLabel(e){const file=e.target.files[0],status=$('#scan-status');if(!file)return;if(file.size>12*1024*1024){status.textContent='Choose an image smaller than 12 MB.';return;}status.textContent='Reading your label on this device. The first scan downloads the OCR engine…';let worker;try{if(!window.Tesseract){ocrPromise ||= new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';script.onload=resolve;script.onerror=()=>{ocrPromise=null;reject(Error('OCR engine could not load. Enter the label text manually.'));};document.head.append(script);});await ocrPromise;}worker=await window.Tesseract.createWorker('eng');const result=await worker.recognize(file);if(!status.isConnected)return;const text=result.data.text.trim();const marker=/ingredients?\s*[:：]?/i.exec(text);$('#ingredients').value=marker?text.slice(marker.index+marker[0].length).trim():text;status.textContent='Text extracted. Remove any non-ingredient text and correct mistakes before saving.';}catch(error){if(status.isConnected)status.textContent=error.message||'Could not read this photo. Type ingredients manually.';}finally{await worker?.terminate();}}
function download(name,content,type){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function summary(){const logs=Object.values(data.logs).sort((a,b)=>a.date.localeCompare(b.date));const totals=symptomNames(logs).map(s=>`${s}: ${logs.filter(l=>symptomSeverity(l,s)>0).length} days`);const content=`HORMONA · PERSONAL HEALTH SUMMARY${data.demo?' · FICTIONAL SAMPLE DATA':''}\nGenerated: ${localDate()}\nName: ${data.profile.name||'Not provided'}\nLogged dates: ${logs[0]?.date||'None'} to ${logs.at(-1)?.date||'None'} (${logs.length} check-ins)\nLast period: ${data.profile.lastPeriod||'Not provided'}\nReported cycle length: ${data.profile.cycleLength} days\n\nSYMPTOMS\n${totals.join('\n')}\n\nPRODUCTS\n${data.products.map(p=>`${p.name} (${p.brand})\nIngredients: ${p.ingredients}`).join('\n\n')}\n\nOBSERVED ASSOCIATIONS\n${insights(data).map(s=>`${s.title}\n${s.body}\n${s.detail}${patternResearch(s, data).map(ref => {
  const articles = liveLiterature ? literatureCache.get(ref.literatureQuery)?.articles ?? [] : [];
  const citations = articles.map(article => `\nRelated publication: ${article.title} · https://pubmed.ncbi.nlm.nih.gov/${article.id}/`).join('');
  return `\n${ref.exposure}\n${ref.finding} ${ref.limitation}\n${ref.sourceLabel}: ${ref.source}\nFor your doctor visit: ${ref.followUp}${citations}`;
}).join('')}`).join('\n\n')||'Not enough evidence for comparisons yet.'}\n\nDAILY NOTES\n${logs.filter(l=>l.notes).map(l=>`${l.date}: ${l.notes}`).join('\n')}\n\nQuestions to discuss: Could cycle phase or other factors explain these symptoms? Are any product changes worth tracking?\n\nSelf-reported observations, not a diagnosis or proof of ingredient effects. Calendar phase estimates may be inaccurate.\n`;modal(`<span class="eyebrow">FOR YOUR NEXT CONVERSATION</span><h2>Your doctor summary.</h2><p>Review before exporting. This contains personal health information.</p><pre class="summary-text">${esc(content)}</pre><div class="modal-actions"><button id="download-summary" class="primary">Download text summary</button><button id="print-summary" class="secondary">Print / save as PDF</button></div>`);$('#download-summary').onclick=()=>download(`hormona-summary-${localDate()}.txt`,content,'text/plain');$('#print-summary').onclick=()=>window.print();}
render();
