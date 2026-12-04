// Local-only PDF export. jsPDF and the OFL font are bundled for offline use.
let resources;
async function loadResources() {
  if (!resources) resources = Promise.all([
    import('./vendor/jspdf.umd.min.js'),
    fetch(new URL('./assets/NotoSans-Regular.ttf', import.meta.url)).then(r => {
      if (!r.ok) throw new Error('PDF font unavailable');
      return r.arrayBuffer();
    })
  ]).catch(error => { resources = null; throw error; });
  return resources;
}
export async function createNotesPdf(content, fictional = false) {
  const [, font] = await loadResources();
  const pdf = new globalThis.jspdf.jsPDF({unit:'mm',format:'a4',compress:true});
  const bytes = new Uint8Array(font);
  let binary='';
  for (let offset=0; offset<bytes.length; offset+=8192) binary+=String.fromCharCode(...bytes.subarray(offset,offset+8192));
  pdf.addFileToVFS('NotoSans.ttf', btoa(binary));
  pdf.addFont('NotoSans.ttf','NotoSans','normal');
  pdf.setFont('NotoSans');
  // Detect missing characters instead of silently dropping user-entered text.
  const cmap=pdf.getFont().metadata.cmap.unicode.codeMap;
  if ([...content].some(c => !/\s/.test(c) && !cmap[c.codePointAt(0)])) {
    throw new Error('A character is unsupported by the PDF font. Use browser print to preserve it.');
  }
  pdf.setProperties({title:'Hormona Doctor Notes',subject:fictional?'Fictional demonstration records':'Self-reported health records',creator:'Hormona'});
  const heading = () => {
    pdf.setFillColor(239,244,236);pdf.rect(0,0,210,29,'F');
    pdf.setTextColor(39,65,51);pdf.setFontSize(16);pdf.text('hormona / Doctor Notes',18,16);
    pdf.setFontSize(8);pdf.text(fictional?'FICTIONAL SAMPLE DATA - NOT A REAL PATIENT':'SELF-REPORTED RECORDS - REVIEW BEFORE SHARING',18,23);
  };
  heading();let y=40;
  for (const paragraph of content.split('\n')) {
    const isHeading=/^[A-Z][A-Z &]+$/.test(paragraph);
    pdf.setFontSize(isHeading?11:9);
    const lines=pdf.splitTextToSize(paragraph,174);
    const titleLine=isHeading || paragraph.includes(' & ');
    if(titleLine && y>257){pdf.addPage();heading();y=40;}
    if(isHeading && y>254){pdf.addPage();heading();y=40;}
    for(const line of lines){
      if(y>275){pdf.addPage();heading();y=40;}
      pdf.setFontSize(isHeading?11:9);
      pdf.setTextColor(isHeading?42:64,isHeading?70:72,isHeading?53:66);
      pdf.text(line,18,y);y+=isHeading?6:4.8;
    }
  }
  const count=pdf.getNumberOfPages();
  for(let n=1;n<=count;n++){
    pdf.setPage(n);pdf.setDrawColor(215,223,211);pdf.line(18,282,192,282);
    pdf.setFontSize(8);pdf.setTextColor(90,104,87);
    pdf.text('Observations, not a diagnosis. Generated on this device.',18,288);
    pdf.text(`${n} / ${count}`,192,288,{align:'right'});
  }
  return pdf;
}
