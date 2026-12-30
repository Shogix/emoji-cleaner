const vm=require('node:vm'),assert=require('node:assert/strict'),fs=require('node:fs');
const code=fs.readFileSync(__dirname+'/src/view.js','utf8');
const db=new Map(),filters={getCustomTerm:id=>db.get(id)||null,addCustomTerm(t){assert(!db.has(t.id));db.set(t.id,t)}};
const Services={locale:{appLocaleAsBCP47:'fr-CA'},wm:{getEnumerator:()=>[]},obs:{addObserver(){},removeObserver(){}}};
const env={Services,Components:{interfaces:{nsMsgSearchScope:{offlineMail:0,offlineMailFilter:1,onlineMailFilter:3,onlineManual:13},nsMsgSearchOp:{IsntEmpty:18,IsEmpty:4}}},ChromeUtils:{importESModule:()=>({MailServices:{filters}}),generateQI:()=>()=>{}},ExtensionCommon:{ExtensionAPI:class{}},console};
function load(){
 const api=vm.runInNewContext(code+';emojiView',env),closing=[];
 new api().getAPI({callOnClose:o=>closing.push(o)});
 return ()=>closing.forEach(o=>o.close());
}
const close=load();
const t=[...db.values()][0];
assert.equal(t.needsBody,false);assert.match(t.name,/Objet/);
for(const s of [0,1,3,13])assert.deepEqual([...t.getAvailableOperators(s)],[18,4]);
assert(!t.getAvailable(2));
for(const [s,has] of [['',false],['Re: Test',false],['©️ ® ™ 1 2 3 ° →',false],['🇨🇦',true],['Re: 🎉',true],['🔥 Offre',true],['Tr: 1️⃣',true],['✈️ Montréal',true],['👨‍👩‍👧‍👦',true],['👍🏻',true]]){
 const msg=Object.freeze({mime2DecodedSubject:s});
 assert.equal(t.match(msg,'',18),has,s);assert.equal(t.match(msg,'',4),!has,s);
}
for(const op of [4,18])assert(!t.match({get mime2DecodedSubject(){throw Error()}},'',op));
Services.locale.appLocaleAsBCP47='en-US';assert.match(t.name,/Subject/);
close();assert(!t.getAvailable(1));assert(!t.match({mime2DecodedSubject:''},'',4));
const closeAgain=load();assert.equal(db.size,1);assert(t.getAvailable(1));closeAgain();
console.log("Filter simulation OK");
