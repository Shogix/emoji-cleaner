process.chdir(__dirname);
const fs=require("fs"),vm=require("vm"),assert=require("assert/strict");
const html=fs.readFileSync("./src/options.html","utf8");
const fields=Object.fromEntries([...html.matchAll(/ id="([^"]+)"/g)].map(m=>[m[1],{}]));
const flashes=[];for(const [id,f] of Object.entries(fields))f.animate=(frames,opts)=>flashes.push([id,opts.duration]);
const document={documentElement:{},getElementById:id=>fields[id],querySelector:()=>output};
const output={},db={list:false,reply:false};let fail=false;
const browser={storage:{onChanged:{addListener(){}},local:{get:async d=>({...d,...db}),set:async d=>{if(fail)throw Error();Object.assign(db,d)}}},runtime:{getManifest:()=>JSON.parse(fs.readFileSync('./src/manifest.json'))},i18n:{getUILanguage:()=>"fr-CA"}};
(async()=>{
await vm.runInNewContext(fs.readFileSync("./src/options.js","utf8"),{document,browser});
assert.equal(fields.list.checked,false);assert.equal(fields.reply.checked,false);
assert.equal(fields.header.checked,true);assert.match(fields.listSample.textContent,/📦/);
assert.equal(fields.originalSample.textContent,"📦 Delivery confirmed ✅");assert.equal(fields.forwardSample.textContent,"Fwd: Delivery confirmed");
assert.equal(fields.cleanSample.textContent,"Delivery confirmed");assert.equal(fields.cleanName.textContent,"Cleaning on");
assert.equal(fields.lang.value,"en");assert.match(fields.filterHint.textContent,/Ctrl[+]Shift[+]F/);
fields.lang.value="fr";await fields.lang.onchange();
await vm.runInNewContext(fs.readFileSync("./src/options.js","utf8"),{document,browser});assert.equal(fields.lang.value,"fr");
assert.match(fields.filterHint.textContent,/Ctrl[+]Maj[+]F/);
assert.match(fields.listSample.textContent,/Livraison/);
assert.equal(fields.forwardSample.textContent,"Tr: Livraison confirmée");assert.equal(fields.originalSample.textContent,"📦 Livraison confirmée ✅");assert.deepEqual(flashes,[]);
assert.equal(fields.tooltips.checked,false);fields.tooltips.checked=true;await fields.tooltips.onchange();assert.equal(db.tooltips,true);assert.equal(fields.tooltipsSample.textContent,"Livraison confirmée");
assert.deepEqual(flashes,[["tooltipsSample",500]]);
await fields.reset.onclick();assert.equal(db.lang,"fr");
assert.equal(db.tooltips,false);assert.equal(fields.reset.disabled,true);
for(const k of ['list','header','forward','reply']){
 assert.equal(fields[k].checked,true);fields[k].checked=false;await fields[k].onchange();assert.equal(db[k],false);assert.match(fields[k+'Sample'].textContent,/📦/);
}
fail=true;await fields.reset.onclick();assert.equal(fields.list.checked,false);assert.equal(output.className,"error");
assert.equal(fields.cleanSample.textContent,"Livraison confirmée");assert.equal(fields.originalSample.textContent,"📦 Livraison confirmée ✅");assert.equal(fields.cleanName.textContent,"Avec nettoyage");console.log("prefs OK");
})();
