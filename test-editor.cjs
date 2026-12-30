const vm=require("node:vm"),assert=require("node:assert/strict"),fs=require("node:fs");
const code=fs.readFileSync(__dirname+"/src/view.js","utf8");
const id="emoji-cleaner@constantineau.invalid#subjectEmoji";
for(const fr of [true,false])for(const neg of [false,true]){
 const watch=vm.runInNewContext(code+";watchEmojiEditor",{
  ExtensionCommon:{ExtensionAPI:class{}},Services:{locale:{appLocaleAsBCP47:fr?"fr-CA":"en-US"}},
  Components:{interfaces:{nsMsgSearchOp:{IsntEmpty:18,IsEmpty:4},nsMsgSearchAttrib:{Subject:0}}}
 });
 let events={},refresh;
 const win={addEventListener(t,f){events[t]=f},removeEventListener(t){delete events[t]},
   MutationObserver:class{constructor(f){refresh=f}observe(){}disconnect(){}},arguments:[{}]};
 const item=(value,label)=>({value,label,isConnected:true,closest:()=>op,getAttribute(k){return this[k]},setAttribute(k,v){this[k]=v},remove(){this.isConnected=false}});
 const choices=[],popup={closest:()=>op,appendChild:i=>choices.push(i)};
 const items=[item("18","not empty"),item("4","empty")];
 const op={localName:"search-operator",menulist:item("0","contains"),menupopup:popup,value:"0",searchAttribute:0,querySelectorAll:()=>items};
 const field={targets:[op],set value(v){op.searchAttribute=v},get value(){return op.searchAttribute},querySelector:s=>s.includes(id)};
 const input={value:""};
 const doc={defaultView:win,querySelectorAll:s=>s==="search-operator"?[op]:[field],querySelector:()=>field,getElementById:()=>input,createXULElement:()=>item()};
 const stop=watch(doc);
 events.dialogaccept();assert.equal(input.value,"");assert.equal(op.menulist.label,"contains");
 events.popupshowing({target:popup});assert.equal(choices.length,2);
 const choice=choices[Number(neg)];
 events.command({target:choice,stopPropagation(){}});refresh();
 assert.equal(field.value,id);assert.equal(op.value,neg?"4":"18");assert.equal(op.menulist.label,choice.label);
 assert(choices.every(c=>!c.isConnected));
 events.dialogaccept();assert.equal(input.value,(fr?"L’objet ":"Subject ")+choice.label);assert(!input.value.includes("$value"));
 input.value="Marketing douteux";events.dialogaccept();assert.equal(input.value,"Marketing douteux");
 field.value=0;refresh();assert.equal(op.menulist.label,"contains");stop();assert.equal(Object.keys(events).length,0);
}
console.log("Editor FR/EN + positive/negative OK");
