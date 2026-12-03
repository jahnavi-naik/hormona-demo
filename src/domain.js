export const symptoms = ['Breakouts', 'Cramps', 'Bloating', 'Headache', 'Breast tenderness', 'Low energy', 'Itchy rash'];
export const localDate = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const dayNumber = date => { const [y,m,d] = date.split('-').map(Number); return Date.UTC(y,m-1,d)/86400000; };
export function cycleInfo(date, profile) {
  if (!profile.lastPeriod) return {day:null, phase:'Set up your cycle'};
  const elapsed = dayNumber(date)-dayNumber(profile.lastPeriod);
  if (elapsed < 0) return {day:null, phase:'Before recorded period'};
  const length = Number(profile.cycleLength) || 28;
  const day = elapsed % length + 1;
  return {day, phase: day <= Number(profile.periodLength || 5) ? 'Menstrual' : day < length-15 ? 'Follicular' : day <= length-12 ? 'Estimated ovulatory' : 'Luteal'};
}
const knowledge = [
 {names:['parfum','fragrance','aroma'],name:'Fragrance',description:'An umbrella label for a mixture. Fragrance can irritate sensitive skin; the label alone cannot establish endocrine activity.',source:'https://www.fda.gov/cosmetics/cosmetic-ingredients/fragrances-cosmetics',tag:'Sensitivity note'},
 {names:['propylparaben','butylparaben'],name:'Paraben preservative',description:'Some parabens have been studied for hormone activity. Ingredient presence alone does not determine risk; formulation and exposure matter.',source:'https://www.fda.gov/cosmetics/cosmetic-ingredients/parabens-cosmetics',tag:'Evidence context'},
 {names:['retinol','retinal','retinyl palmitate','tretinoin'],name:'Retinoid',description:'Retinoids can cause irritation. Discuss use with a clinician if pregnant or planning pregnancy.',source:'https://www.aad.org/public/everyday-care/skin-care-secrets/routine/pregnancy',tag:'Use consideration'},
 {names:['niacinamide'],name:'Niacinamide',description:'A form of vitamin B3 used in skincare. No personalized safety conclusion can be drawn from the ingredient list alone.',source:'https://pubchem.ncbi.nlm.nih.gov/compound/Nicotinamide',tag:'Ingredient context'}
];
export function parseIngredients(raw) { return [...new Set(raw.replace(/^ingredients?\s*[:：]?\s*/i,'').split(/[,;\n]+/).map(s=>s.trim()).filter(Boolean))]; }
export function ingredientNotes(raw) { const items = parseIngredients(raw); return knowledge.filter(k=>items.some(i=>k.names.some(n=>i.toLowerCase()===n || i.toLowerCase().split(/[()]/).map(x=>x.trim()).includes(n)))); }
const symptomAliases = new Map([
  ...symptoms.map(symptom => [symptom.toLowerCase(), symptom]),
  ['itchy skin rash', 'Itchy rash'],
  ['itching rash', 'Itchy rash'],
  ['skin rash with itching', 'Itchy rash'],
  ['headaches', 'Headache'],
  ['acne', 'Breakouts'],
]);

export function symptomName(text) {
  const normalized = text.trim().replace(/\s+/g, ' ').toLowerCase();
  return symptomAliases.get(normalized) ?? normalized;
}

export function symptomSeverity(entry, symptom) {
  let severity = 0;
  for (const [name, value] of Object.entries(entry.symptoms)) {
    if (symptomName(name) === symptom) severity = Math.max(severity, Number(value) || 0);
  }
  return severity;
}

export function symptomNames(logs) {
  return [...new Set([
    ...symptoms,
    ...logs.flatMap(log => Object.keys(log.symptoms).map(symptomName)).filter(Boolean),
  ])];
}

const symptomResearch = [{
  symptom: 'Itchy rash',
  ingredient: 'Fragrance',
  finding: 'Some fragrance ingredients can cause an itchy rash in people with a contact allergy. A label that says “parfum” may group several ingredients under one name.',
  limitation: 'The label and your check-in do not establish whether you have a fragrance allergy or which exposure contributed to the rash.',
  followUp: 'Record when and where the rash appeared, where you applied the product, and any other products used in the same area. These details can help a clinician assess the pattern.',
  literatureQuery: 'TITLE_ABS:fragrance AND TITLE_ABS:"contact dermatitis" AND SRC:MED AND NOT PUB_TYPE:"retracted publication"',
  sourceLabel: 'FDA · Allergens in Cosmetics',
  source: 'https://www.fda.gov/cosmetics/cosmetic-ingredients/allergens-cosmetics',
}];

export function patternResearch(signal, data) {
  if (!signal.product) return [];
  return symptomResearch.filter(reference => reference.symptom === signal.symptom
    && ingredientNotes(signal.product.ingredients ?? '').some(note => note.name === reference.ingredient))
    .map(reference => {
      const products = data.products.filter(product => ingredientNotes(product.ingredients ?? '')
        .some(note => note.name === reference.ingredient));
      const productIds = new Set(products.map(product => product.id));
      const logs = Object.values(data.logs);
      const exposed = logs.filter(log => log.products.some(id => productIds.has(id)));
      const other = logs.filter(log => !log.products.some(id => productIds.has(id)));
      const countSymptom = entries => entries.filter(log => symptomSeverity(log, signal.symptom) > 0).length;
      let exposure = 'This is the only tracked product listing fragrance, so the product and ingredient comparisons use the same days.';
      if (products.length > 1) {
        exposure = `Across tracked products listing fragrance, you logged ${signal.symptom.toLowerCase()} on ${countSymptom(exposed)} of ${exposed.length} use days and ${countSymptom(other)} of ${other.length} other days, based on current saved labels.`;
        if (exposed.length < 5 || other.length < 5) {
          exposure += ' There are too few days in one group to evaluate a separate ingredient pattern.';
        }
      }
      return { ...reference, exposure };
    });
}

export function insights(data) {
 const logs = Object.values(data.logs).sort((a,b)=>a.date.localeCompare(b.date)); const out=[];
 for (const symptom of symptomNames(logs)) {
  for (const product of data.products) {
   const exposed=logs.filter(l=>l.products.includes(product.id)); const other=logs.filter(l=>!l.products.includes(product.id));
   if(exposed.length < 5 || other.length < 5) continue;
   const yes=exposed.filter(l=>symptomSeverity(l, symptom)>0).length; const no=other.filter(l=>symptomSeverity(l, symptom)>0).length;
   const difference=yes/exposed.length-no/other.length;
   if(difference >= .25) out.push({symptom,title:`${symptom} & ${product.name}`,body:`You logged ${symptom.toLowerCase()} on ${yes} of ${exposed.length} days using this product, compared with ${no} of ${other.length} other logged days.`,detail:'Product-level association. Ingredients are shown for context; these logs cannot identify an ingredient as the cause. Cycle, stress, sleep and other factors may explain this.',product,score:difference});
  }
  const luteal=logs.filter(l=>cycleInfo(l.date,data.profile).phase==='Luteal'); const other=logs.filter(l=>cycleInfo(l.date,data.profile).day && cycleInfo(l.date,data.profile).phase!=='Luteal');
  if(luteal.length>=5 && other.length>=5) {
   const yes=luteal.filter(l=>symptomSeverity(l, symptom)>0).length; const no=other.filter(l=>symptomSeverity(l, symptom)>0).length;
   if(yes/luteal.length-no/other.length>=.25)out.push({title:`${symptom} & your luteal phase`,body:`Reported on ${yes} of ${luteal.length} estimated luteal days versus ${no} of ${other.length} other logged days.`,detail:'Cycle phases are calendar estimates and may be inaccurate for irregular cycles. More cycles help put this in context.',score:yes/luteal.length-no/other.length});
  }
 }
 return out.sort((a,b)=>b.score-a.score).slice(0,6);
}
export function emptyData(){return {version:1,profile:{name:'',lastPeriod:'',cycleLength:28,periodLength:5,focus:'Skin & breakouts'},products:[],logs:{}};}
export function demoData(){const d=emptyData();d.demo=true;d.profile={name:'Sofia',lastPeriod:localDate(new Date(new Date().setDate(new Date().getDate()-22))),cycleLength:28,periodLength:5,focus:'Skin & breakouts'};d.products=[{id:'demo-cleanser',name:'Gentle gel cleanser',brand:'Daily essentials',category:'Skincare',ingredients:'Aqua, Glycerin, Coco-Glucoside, Panthenol',added:localDate(),color:'sage'},{id:'demo-cream',name:'Daily glow moisturizer',brand:'Daily essentials',category:'Skincare',ingredients:'Aqua, Glycerin, Niacinamide, Parfum',added:localDate(),color:'peach'},{id:'demo-spf',name:'Mineral sunscreen SPF 30',brand:'Daily essentials',category:'Skincare',ingredients:'Zinc Oxide, Aqua, Glycerin',added:localDate(),color:'sand'}];for(let i=27;i>=1;i--){const date=localDate(new Date(new Date().setDate(new Date().getDate()-i)));const use=i<=13;d.logs[date]={date,symptoms:{Breakouts:use&&i%3!==0?2:0,Cramps:i>23?2:0,'Itchy rash':use&&i<=8?1:0},energy:3,mood:'Okay',sleep:7,flow:'None',notes:'',products:['demo-cleanser','demo-spf',...(use?['demo-cream']:[])]};}return d;}
