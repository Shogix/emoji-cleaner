const vm=require("node:vm"),fs=require("node:fs"),assert=require("node:assert/strict");
const code=fs.readFileSync(__dirname+"/src/view.js","utf8");
const id="emoji-cleaner@constantineau.invalid#subjectEmoji";
function dialog(type,scope){
 const events=new Map(),items=[];
 const win={addEventListener(k,f){assert(!events.has(k));events.set(k,f)},removeEventListener(k,f){assert.equal(events.get(k),f);events.delete(k)},
 MutationObserver:class {observe(){}disconnect(){}}};
 const popup={closest:()=>op,appendChild:i=>items.push(i)};
 const item=()=>({isConnected:true,getAttribute(k){return this[k]},setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},closest:()=>op,remove(){this.isConnected=false}});
 const op={localName:"search-operator",searchAttribute:0,value:"0",menupopup:popup,menulist:item(),querySelectorAll:()=>[]};
 let registered=false;
 const field={searchScope:scope,targets:[op],menulist:{},menupopup:{},valueIds:[0,id],get value(){return op.searchAttribute},set value(v){op.searchAttribute=v},querySelector:()=>registered,refreshList(reset){assert.equal(reset,false);registered=true}};
 const doc={nodePrincipal:{isSystemPrincipal:true},documentURI:"chrome://messenger/content/"+type+".xhtml",defaultView:win,
 querySelectorAll:s=>s==="search-attribute"?[field]:s==="search-operator"?[op]:[],createXULElement:item};
 win.document=doc;
 return {events,items,field,win,doc,show:()=>events.get("popupshowing")({target:popup})};
}
(async()=>{
const filter=dialog("FilterEditor",1),local=dialog("SearchDialog",0),server=dialog("SearchDialog",2),later=dialog("SearchDialog",13);
const closing=[];let observer;
const env={ExtensionCommon:{ExtensionAPI:class{}},Components:{interfaces:{nsMsgSearchOp:{IsEmpty:4,IsntEmpty:18},nsMsgSearchAttrib:{Subject:0},nsMsgSearchScope:{offlineMail:0,onlineManual:13,onlineMail:2,offlineMailFilter:1,onlineMailFilter:3}}},
 ChromeUtils:{generateQI:()=>()=>{},importESModule:()=>({MailServices:{filters:{getCustomTerm:()=>null,addCustomTerm(){}}}})},
 Services:{locale:{appLocaleAsBCP47:"fr-CA"},obs:{addObserver:o=>observer=o,removeObserver(){}},wm:{getEnumerator:()=>[filter.win,local.win,server.win]}},console:{error(...args){throw Error(args.join(" "))}}};
const API=vm.runInNewContext(code+";emojiView",env);
const api=new API().getAPI({callOnClose:c=>closing.push(c)}).emojiView;
assert(local.field.querySelector());assert(filter.field.querySelector());assert.equal(local.field.value,0);
assert(filter.events.has("dialogaccept"));assert(!local.events.has("dialogaccept"));
await api.configure(false,false,false,false,false);
observer.observe(later.doc);
const listener=local.events.get("command");
await api.configure(true,true,true,true,true);
await api.configure(false,false,true,true,false);
assert.equal(local.events.get("command"),listener);
server.show();assert.equal(server.items.length,0);assert(!server.field.querySelector());
for(const ui of [local,later,filter]){
 ui.show();assert.equal(ui.items.length,2);
 assert.equal(ui.items[0].label,"contient des émojis");
 assert.equal(ui.items[1].label,"ne contient pas d’émojis");
 ui.events.get("command")({target:ui.items[1],stopPropagation(){}});
 assert.equal(ui.field.value,id);assert.equal(ui.field.targets[0].value,"4");
}
closing.forEach(x=>x.close());
for(const ui of [local,later,filter,server])assert.equal(ui.events.size,0);
console.log("Pre-opened and new dialogs, local and remote scopes, toggles, cleanup OK");
})();
