async function configureView(){
  const prefs=await browser.storage.local.get({list:true,header:true,reply:true,forward:true,tooltips:false});
  await browser.emojiView.configure(prefs.list,prefs.header,prefs.reply,prefs.forward,prefs.tooltips);
}
browser.storage.onChanged.addListener(()=>configureView().catch(console.error));
configureView().catch(console.error);
