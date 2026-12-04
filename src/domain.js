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
export function demoData(){
 const d=emptyData();
 const ago=days=>{const date=new Date();date.setDate(date.getDate()-days);return localDate(date);};
 d.demo=true;
 d.profile={name:'Sofia',lastPeriod:ago(22),cycleLength:28,periodLength:5,focus:'Skin & breakouts'};
 // Real product identities supplied by the user; all patient records are synthetic.
 // Ingredient and material lists were supplied by the user; verify against the package in use.
 d.products=[
  {id:'demo-cream',name:'CeraVe Moisturizing Cream',brand:'CeraVe',category:'Skincare',ingredients:'Aqua (Water), Glycerin, Cetearyl Alcohol, Caprylic/Capric Triglyceride, Cetyl Alcohol, Ceteareth-20, Petrolatum, Potassium Phosphate, Ceramide NP, Ceramide AP, Ceramide EOP, Carbomer, Dimethicone, Behentrimonium Methosulfate, Sodium Lauroyl Lactylate, Sodium Hyaluronate, Cholesterol, Phenoxyethanol, Disodium EDTA, Dipotassium Phosphate, Tocopherol, Phytosphingosine, Xanthan Gum, Ethylhexylglycerin',added:ago(13),color:'peach'},
  {id:'demo-serum',name:'The Ordinary Niacinamide 10% + Zinc 1%',brand:'The Ordinary',category:'Skincare',ingredients:'Aqua (Water), Niacinamide, Pentylene Glycol, Zinc PCA, Dimethyl Isosorbide, Tamarindus Indica Seed Gum, Xanthan Gum, Isoceteth-20, Ethoxydiglycol, Phenoxyethanol, Chlorphenesin',added:ago(27),color:'sage'},
  {id:'demo-pads',name:'Rael Organic Cotton Pads',brand:'Rael',category:'Period care',ingredients:'Certified Organic Cotton (Non-GMO), Chlorine-Free Natural Wood Pulp, Super Absorbent Polymers (SAP), Polyethylene (PE), Polypropylene (PP), Coated Paper, Adhesive',added:ago(22),color:'sage'},
  {id:'demo-d3',name:'Nature Made Vitamin D3 1000 IU (Softgels)',brand:'Nature Made',category:'Supplement',ingredients:'Vitamin D3 (Cholecalciferol) — 25 mcg (1000 IU), Soybean Oil, Gelatin, Glycerin',added:ago(27),color:'sand'},
  {id:'demo-fragrance',name:'Meadow Hand Lotion (fictional)',brand:'Fictional demo product',category:'Skincare',ingredients:'Aqua, Glycerin, Parfum',added:ago(18),color:'sage'}
 ];
 for(let i=27;i>=1;i--){
  const date=ago(i),use=i<=13,period=i<=22&&i>=18;
  d.logs[date]={date,
   symptoms:{Breakouts:use&&i%3!==0?2:0,Cramps:i<=22&&i>=19?(i===20?2:1):0,Bloating:i<=23&&i>=19?1:0,Headache:i%9===0?1:0,'Low energy':i%7===2?1:0,'Itchy rash':use&&i<=8?1:0},
   energy:[3,4,2,3,4,3,2][i%7],mood:['Okay','Good','Anxious','Good','Okay'][i%5],sleep:[7,7.5,6,8,6.5,7,8][i%7],
   flow:period?['Light','Medium','Heavy','Medium','Light'][22-i]:'None',
   notes:({22:'Period started this morning. Mild cramps after breakfast.',20:'Heavier flow today. Slept poorly after a late work night.',13:'First day recording moisturizer use on cheeks and forehead.',8:'Mild itchy patches on hands in the evening; no new laundry products noted.',5:'Busy workday, shorter sleep. Logged skin changes before bed.',2:'Took a walk after work. Rash still mild; recorded the area for my appointment.'})[i]||'',
   products:['demo-serum',...(i%6!==0?['demo-d3']:[]),...(period?['demo-pads']:[]),...(use?['demo-cream']:[]),...(i<=8||[14,16,18].includes(i)?['demo-fragrance']:[])]
  };
 }
 return d;
}
