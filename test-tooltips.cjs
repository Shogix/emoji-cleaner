const fs=require("fs"),vm=require("vm"),assert=require("node:assert/strict");
const watch=vm.runInNewContext(fs.readFileSync(__dirname+"/src/view.js","utf8")+";watchTooltips",{ExtensionCommon:{ExtensionAPI:class{}}});
for(const kind of ["tr","li","card-container","thread-card-subject-container"]) for(const attr of ["title","tooltiptext"]) for(const clean of [true,false]){
 const selector="#threadTree .subject";
 let cb;
 const subject={textContent:""};
 function item(role) {
   return {isConnected:true,nodeType:1,localName:role,
     closest(s){return s==="#threadTree"||s===selector&&role==="subject"||s.startsWith("button")&&role==="attachment"},
     matches(s){if(s==="[title],[tooltiptext]")return !!this[attr];
       if(s.includes(":is("))return role===kind&&s.includes(role);
       return role==="subject";},
     getAttribute(k){return this[k]??null},setAttribute(k,v){this[k]=v},
     querySelectorAll(){return role===kind?[subject]:[]}};
 }
 const parent=item(kind),sender=item("sender"),file=item("attachment"),direct=item("subject");
 if(kind==="tr"||kind==="li") Object.defineProperty(parent,"parentElement",{get(){throw Error("Traversal past "+kind)}});
 for(const n of [parent,sender,file,direct])n[attr]="🚚 Test";
 const stop=watch({querySelectorAll:()=>[parent,sender,file,direct],defaultView:{MutationObserver:class{constructor(f){cb=f}observe(){}disconnect(){}}}},selector);
 assert.equal(parent[attr],"🚚 Test");assert.equal(sender[attr],"🚚 Test");assert.equal(file[attr],"🚚 Test");assert.equal(direct[attr],"Test");
 const text=v=>{subject.textContent=v;cb([{type:"characterData",target:{parentElement:parent}}])};
 const tip=v=>{parent[attr]=v;cb([{type:"attributes",target:parent}])};
 text(clean?"Test":"🚚 Test");assert.equal(parent[attr],"Test");
 tip("🚚 Test — Alice");assert.equal(parent[attr],"🚚 Test — Alice");
 text(clean?"Prix":"🎁 Prix");tip("🎁 Prix");assert.equal(parent[attr],"Prix");
 text("Autre");assert.equal(parent[attr],"🎁 Prix");
 tip("📌 Autre");assert.equal(parent[attr],"Autre");
 stop();assert.equal(parent[attr],"📌 Autre");assert.equal(direct[attr],"🚚 Test");
}
console.log("16 simulated tooltip scenarios passed");
