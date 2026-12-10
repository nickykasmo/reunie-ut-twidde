// Gedeeld door index.html en weet-je-nog.html
// Tabblad Verhalen (kolommen: Datum, Verhaal, Foto). Laatst toegevoegde rij staat bovenaan.
const VERHALEN_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vSWnBH8ORzCUC9CcGEAyfsBdplOg3jfHs2tqH2lZ1f1teDah_p646gorGjAFPBKEJyFBwGnfjZLH9T_/pub?gid=1399232772&single=true&output=csv";

function parseCSV(text){
  const rows=[];let row=[],cell="",q=false;
  for(let i=0;i<text.length;i++){
    const ch=text[i];
    if(q){ if(ch=='"'){ if(text[i+1]=='"'){cell+='"';i++} else q=false } else cell+=ch }
    else if(ch=='"') q=true;
    else if(ch==','){row.push(cell);cell=""}
    else if(ch=='\n'||ch=='\r'){ if(ch=='\r'&&text[i+1]=='\n')i++; row.push(cell);rows.push(row);row=[];cell="" }
    else cell+=ch;
  }
  if(cell||row.length){row.push(cell);rows.push(row)}
  return rows;
}
const esc=s=>s.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

// Google Drive-deellink → directe afbeelding; andere https-links ongewijzigd, al het andere genegeerd.
function fotoUrl(u){
  u=(u||"").trim(); const id=(u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/)||[])[1];
  if(id) return `https://lh3.googleusercontent.com/d/${id}=w1200`;
  return /^https:\/\//.test(u)?u:"";
}
function verhaalHTML(v){
  const foto=fotoUrl(v.foto), tekst=v.tekst.split(/\n+/).map(t=>t.trim()).filter(Boolean).map(t=>`<p>${esc(t)}</p>`).join("");
  return `<article class="herinnering verhaal${foto?"":" zonder-foto"}">
    ${foto?`<figure class="foto"><img src="${esc(foto)}" alt="Foto bij het verhaal van ${esc(v.datum)}" loading="lazy" referrerpolicy="no-referrer"><figcaption class="klein">Gedeeld op ${esc(v.datum)}</figcaption></figure>`:""}
    <div><span class="etiket herinnering__kop">Weet je nog? · ${esc(v.datum)}</span><div class="verhaal-tekst">${tekst}</div></div></article>`;
}
// Een rij met een datum begint een nieuw verhaal; rijen zonder datum horen bij het verhaal erboven.
function groepeerVerhalen(rijen){
  const lijst=[];
  for(const r of rijen){
    const datum=(r[0]||"").trim(), tekst=(r[1]||"").trim(), foto=(r[2]||"").trim();
    if(datum) lijst.push({datum,tekst,foto});
    else if(lijst.length&&(tekst||foto)){ const v=lijst[lijst.length-1]; if(tekst) v.tekst+=(v.tekst?"\n":"")+tekst; if(foto&&!v.foto) v.foto=foto; }
  }
  return lijst.filter(v=>v.tekst);
}
async function loadVerhalen(leeg){
  try{
    const lijst=groepeerVerhalen(parseCSV(await (await fetch(VERHALEN_URL,{cache:"no-store"})).text()).slice(1)).reverse();
    if(!lijst.length){ if(leeg) document.getElementById("verhalen").innerHTML=leeg; return; }
    const [nieuw,...ouder]=lijst;
    document.getElementById("verhalen").innerHTML=verhaalHTML(nieuw)+ouder.map(v=>
      `<details class="ouder"><summary><span class="etiket">${esc(v.datum)}</span><i>${esc(v.tekst.replace(/\s+/g," ").slice(0,200))}</i></summary>${verhaalHTML(v)}</details>`).join("");
  }catch(e){ if(leeg) document.getElementById("verhalen").innerHTML='<p class="klein">De verhalen konden niet worden geladen. Probeer het later opnieuw.</p>'; }
}
