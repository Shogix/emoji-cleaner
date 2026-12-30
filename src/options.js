const copy={
 fr:{
 originalName:"Sans nettoyage",cleanName:"Avec nettoyage",
 filterHint:"Dans les filtres ou la recherche locale (Ctrl+Maj+F), choisissez « Objet » → « contient des émojis ».",
 read:"Lecture",readNote:"Masquer les émojis dans l’objet affiché. Le courriel reçu reste intact.",
 tooltipsName:"Infobulles de l’objet",listName:"Liste des messages",headerName:"En-tête du message ouvert",
 write:"Rédaction",writeNote:"Retirer les émojis de l’objet à l’ouverture. Vous pouvez ensuite modifier l’objet que verra le destinataire.",
 replyName:"Répondre et répondre à tous",forwardName:"Transférer",
 drafts:"Ces réglages ne changent rien aux messages créés avec « Écrire » ni aux brouillons rouverts.",
 reset:"Rétablir les réglages par défaut",example:"Livraison confirmée",saved:"Réglages enregistrés",auto:"Enregistrement automatique",error:"Erreur d’enregistrement",loadError:"Impossible de charger les réglages."
 },
 en:{
 originalName:"Cleaning off",cleanName:"Cleaning on",
 filterHint:"In message filters or local search (Ctrl+Shift+F), choose “Subject” → “contains emojis”.",
 read:"Reading",readNote:"Hide emojis in the displayed subject. The original email stays intact.",
 tooltipsName:"Subject tooltips",listName:"Message list",headerName:"Message header",
 write:"Composing",writeNote:"Remove emojis from the subject when the window opens. You can still edit the subject your recipient will see.",
 replyName:"Reply and reply all",forwardName:"Forward",
 drafts:"New emails and reopened drafts keep their original subject.",
 reset:"Restore defaults",example:"Delivery confirmed",saved:"Settings saved",auto:"Changes save automatically",error:"Could not save settings",loadError:"Could not load settings."
 }
};
const defaults={list:true,header:true,reply:true,forward:true,tooltips:false};
const keys=Object.keys(defaults);
const el=id=>document.getElementById(id);
const output=document.querySelector("output");
const storage=browser.storage.local;
let state, busy=false, notice="auto";
function render(){
 const lang=state.lang;
 const strings=copy[lang];
 const original="📦 "+strings.example+" ✅";
 el("originalSample").textContent=original;
 el("cleanSample").textContent=strings.example;
 document.documentElement.lang=lang;
 el("lang").value=lang;
 el("version").textContent="Version "+browser.runtime.getManifest().version;
 for(const [key,value] of Object.entries(strings)) if(el(key)) el(key).textContent=value;
 if(globalThis.navigator?.platform?.startsWith("Mac")) el("filterHint").textContent=strings.filterHint.replace("Ctrl+","⌘+");
 for(const key of keys){
   const field=el(key);
   field.checked=state[key];
   field.disabled=busy;
   const prefix=key==="reply"?"Re: ":key==="forward"?(lang==="fr"?"Tr: ":"Fwd: "):"";
   el(key+"Sample").textContent=prefix+(state[key]?strings.example:original);
 }
 el("lang").disabled=busy;
 el("reset").disabled=busy||keys.every(k=>state[k]===defaults[k]);
 output.className=notice==="error"?"error":"";
 output.textContent=strings[notice];
}
async function save(change){
 if(busy)return;
 busy=true;
 const before=state;
 state={...state,...change};
 notice="auto";render();
 try{
   await storage.set(change);
   notice="saved";
   for(const key of keys){
     if(before[key]===state[key]) continue;
     const sample=el(key+"Sample");
     sample.animate?.([{backgroundColor:"rgba(60,150,245,.30)"},{backgroundColor:"transparent"}],
       {duration:500,easing:"ease-out"});
   }
 }
 catch{state=before;notice="error";}
 finally{busy=false;render();}
}
async function start(){
 const lang="en";
 state={...defaults,lang};
 busy=true;render();
 try{
   state=await storage.get({...defaults,lang});
   if(!Object.hasOwn(copy,state.lang))state.lang=lang;
 }catch{output.textContent=copy[lang].loadError;return;}
 busy=false;render();
 for(const key of keys)el(key).onchange=()=>save({[key]:el(key).checked});
 el("lang").onchange=()=>save({lang:el("lang").value});
 el("reset").onclick=()=>save(defaults);
 browser.storage.onChanged.addListener((changes,area)=>{
   if(area!=="local"||busy)return;
   for(const key of [...keys,"lang"])if(changes[key])state[key]=changes[key].newValue??(key==="lang"?lang:defaults[key]);
   render();
 });
}
start();
