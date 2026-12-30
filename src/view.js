function subjectSegments(text) {
  subjectSegments.segmenter ??= new Intl.Segmenter("fr",{granularity:"grapheme"});
  return subjectSegments.segmenter.segment(text);
}
function isSubjectEmoji(g) {
  return !/^[©®™]/u.test(g) && !g.includes("\ufe0e") &&
        (/[\p{Emoji_Presentation}\p{Emoji_Modifier}\u20e3]/u.test(g) ||
         (/\p{Extended_Pictographic}/u.test(g) && /[\ufe0f\u200d❤♥☀☺✈✉⚠✔✖❄☕]/u.test(g)));
}
function cleanSubject(s) {
  if (!s || !/[\p{Extended_Pictographic}\p{Emoji_Presentation}\u20e3\p{Emoji_Modifier}]/u.test(s)) return s;
  let result="", removed=false, gap=false;
  for (const {segment:g} of subjectSegments(s)) {
    if (isSubjectEmoji(g)) {
      removed=gap=true;
      continue;
    }
    if (gap) {
      if (/^\s+$/u.test(g)) {
        if (result && !/\s$/u.test(result)) result+=g;
        continue;
      }
      if (/[\p{L}\p{N}]$/u.test(result) && /^[\p{L}\p{N}]/u.test(g)) result+=" ";
      result=result.replace(/\s+$/u, /^[.,)\]]/u.test(g) ? "" : " ");
      gap=false;
    }
    result+=g;
  }
  if (!removed) return s;
  result=result.trim();
  return /^(?:(?:re|rép|tr|fw|fwd|aw|wg)\s*:\s*)*$/iu.test(result) ? s : result;
}
// Only initialize freshly opened composers. Never clear the editor's dirty flags.
function watchComposer(doc,enabled,finished){
  const win=doc.defaultView;
  const types=Components.interfaces.nsIMsgCompType;
  const replies=[types.Reply,types.ReplyAll,types.ReplyToSender,types.ReplyToGroup,
    types.ReplyToSenderAndGroup,types.ReplyToList];
  const forwards=[types.ForwardInline,types.ForwardAsAttachment];
  const events=["compose-window-init","compose-editor-ready","compose-fields-ready","load"];
  let frame,done=false;
  function stop(){
    if(done) return;
    done=true;
    win.cancelAnimationFrame(frame);
    win.clearTimeout(limit);
    for(const e of events) win.removeEventListener(e,check,true);
    win.removeEventListener("beforeinput",typing,true);
    win.removeEventListener("input",typing,true);
    win.removeEventListener("unload",stop);
    finished();
  }
  function typing(e){
    if(e.isTrusted && e.target?.id==="msgSubject") stop();
  }
  function check(){
    if(done) return;
    const compose=win.gMsgCompose;
    if(!compose || typeof compose.type!=="number") return;
    const kind=replies.includes(compose.type)?"reply":forwards.includes(compose.type)?"forward":null;
    if(!kind || !enabled(kind)) return stop();
    const box=doc.getElementById("msgSubject");
    const fields=compose.compFields;
    if(!fields || !box || !box.value) return;
    if(fields.draftId) return stop();
    const initial=box.value;
    const clean=cleanSubject(initial);
    stop();
    if(clean===initial) return;
    // Setting the input directly avoids an artificial user input event.
    fields.subject=clean;
    box.value=clean;
    if(typeof win.SetComposeWindowTitle==="function") win.SetComposeWindowTitle();
  }
  function tick(){
    check();
    if(!done) frame=win.requestAnimationFrame(tick);
  }
  const limit=win.setTimeout(stop,10000);
  for(const e of events) win.addEventListener(e,check,true);
  win.addEventListener("beforeinput",typing,true);
  win.addEventListener("input",typing,true);
  win.addEventListener("unload",stop);
  frame=win.requestAnimationFrame(tick);
  return stop;
}
function watchSubjects(doc,selector){
  const saved=new Map();
  function update(node){
    if(!node.isConnected || !node.parentElement?.closest(selector)) return;
    const original=node.data;
    if(saved.get(node)?.clean===original) return;
    saved.delete(node);
    const clean=cleanSubject(original);
    if(clean!==original){
      saved.set(node,{original,clean});
      node.data=clean;
    }
  }
  function scan(root){
    if(root.nodeType===3) return update(root);
    if(!root.querySelectorAll) return;
    function walk(el){
      const walker=doc.createTreeWalker(el,4);
      while(walker.nextNode()) update(walker.currentNode);
    }
    if(root.closest?.(selector)) walk(root);
    else root.querySelectorAll(selector).forEach(walk);
  }
  function restore(node,v){
    if(node.data===v.clean) node.data=v.original;
    saved.delete(node);
  }
  const observer=new doc.defaultView.MutationObserver(records=>{
    let prune=false;
    for(const r of records){
      if(r.type==="characterData") update(r.target);
      else {
        if(r.removedNodes.length) prune=true;
        r.addedNodes.forEach(scan);
      }
    }
    if(prune) for(const [node,v] of saved)
      if(!node.isConnected || !node.parentElement?.closest(selector)) restore(node,v);
  });
  observer.observe(doc,{subtree:true,childList:true,characterData:true});
  scan(doc);
  return ()=>{observer.disconnect();for(const [node,v] of saved) restore(node,v);};
}
// A tooltip may belong to the subject itself or a container around it.
// Compare entire strings, never just a substring of a sender or preview.
function watchTooltips(doc, selector) {
  const attrs = ["title", "tooltiptext"];
  const owners = "#threadTree :is(tr, li[is='thread-card'], [role='row'], .card-container, .thread-card-subject-container)";
  const saved = new Map();
  const normalize = text => text.replace(/[\u2066-\u2069]/gu, "").trim().replace(/\s+/gu, " ");
  function restore(el) {
    for (const [name, entry] of saved.get(el) || []) {
      if (el.getAttribute(name) === entry.clean) el.setAttribute(name, entry.original);
    }
    saved.delete(el);
  }
  function matches(el, original, clean) {
    if (el.closest("button, a, [role='button'], .attachment-icon, .thread-card-icon-info")) return false;
    if (el.matches("#threadTree .subject, #threadTree .subject-line, #threadTree .thread-card-subject, #threadTree .subject-line > span")) return true;
    if (!el.matches(owners) && !el.closest(selector)) return false;
    const full = normalize(original), plain = normalize(clean);
    if (!plain) return false;
    const same = node => {
      const text = normalize(node.textContent || "");
      return text === full || text === plain;
    };
    if (el.closest(selector) && same(el)) return true;
    return [...el.querySelectorAll(selector + ", #threadTree .subject-line > span")].some(same);
  }
  function update(el) {
    if (!el.isConnected || !el.closest("#threadTree")) {
      if (saved.has(el)) restore(el);
      return;
    }
    const entries = saved.get(el) || new Map();
    for (const name of attrs) {
      const current = el.getAttribute(name);
      const old = entries.get(name);
      const original = old && old.clean === current ? old.original : current;
      entries.delete(name);
      if (!original) continue;
      const clean = cleanSubject(original);
      if (clean !== original && matches(el, original, clean)) {
        entries.set(name, {original, clean});
        if (current !== clean) el.setAttribute(name, clean);
      } else if (current !== original) el.setAttribute(name, original);
    }
    if (entries.size) saved.set(el, entries);
    else saved.delete(el);
  }
  const hints = "[title],[tooltiptext]";
  function scan(root, pending) {
    if (root.nodeType === 1 && root.matches(hints)) pending.add(root);
    root.querySelectorAll?.(hints).forEach(el => pending.add(el));
  }
  function revisitParents(node, pending) {
    let el = node.nodeType === 1 ? node : node.parentElement;
    if (!el?.closest("#threadTree")) return;
    while (el && el.id !== "threadTree") {
      if (el.matches(hints)) pending.add(el);
      if (el.localName === "tr" || el.localName === "li") break;
      el = el.parentElement;
    }
  }
  const observer = new doc.defaultView.MutationObserver(records => {
    const pending = new Set();
    let prune = false;
    for (const record of records) {
      if (record.type === "attributes") pending.add(record.target);
      else {
        revisitParents(record.target, pending);
        if (record.type === "childList") {
          record.addedNodes.forEach(node => scan(node, pending));
          if (record.removedNodes.length) prune = true;
        }
      }
    }
    if (prune) for (const el of saved.keys())
      if (!el.isConnected || !el.closest("#threadTree")) restore(el);
    pending.forEach(update);
  });
  observer.observe(doc, {subtree:true, childList:true, characterData:true, attributeFilter:attrs, attributes:true});
  const initial = new Set();
  scan(doc, initial);
  initial.forEach(update);
  return () => {
    observer.disconnect();
    for (const el of saved.keys()) restore(el);
  };
}
// Search the decoded subject, even if the display fallback keeps an all-emoji subject.
function hasSubjectEmoji(text) {
  if (!text || !/[\p{Extended_Pictographic}\p{Emoji_Presentation}\u20e3\p{Emoji_Modifier}]/u.test(text)) return false;
  for (const {segment} of subjectSegments(text)) {
    if (isSubjectEmoji(segment)) return true;
  }
  return false;
}

function registerEmojiFilter() {
  const {MailServices} = ChromeUtils.importESModule("resource:///modules/MailServices.sys.mjs");
  const {nsMsgSearchScope:scope, nsMsgSearchOp:op} = Components.interfaces;
  const scopes = new Set([scope.offlineMailFilter, scope.onlineMailFilter,
                          scope.offlineMail, scope.onlineManual].filter(Number.isInteger));
  const id = "emoji-cleaner@constantineau.invalid#subjectEmoji";
  const filters = MailServices.filters;
  const old = filters.getCustomTerm(id);
  // The native registry has no removal method. Reuse one entry on reload and
  // release the detector on unload. Never edit a user's filter definitions.
  let term;
  if (old) {
    term = old.wrappedJSObject;
    if (!term || term.id !== id) throw new Error("Restart Thunderbird to refresh the Emoji Cleaner filter");
  } else {
    term = {
      QueryInterface: ChromeUtils.generateQI(["nsIMsgSearchCustomTerm"]),
      get wrappedJSObject() { return this; },
      id, needsBody:false, detect:null,
      getAvailable(s) { return !!this.detect && scopes.has(s); },
      getEnabled(s) { return this.getAvailable(s); },
      getAvailableOperators(s) {
        return this.getAvailable(s) ? [op.IsntEmpty, op.IsEmpty] : [];
      },
      match(header, _value, operator) {
        if (!this.detect || !header || (operator !== op.IsntEmpty && operator !== op.IsEmpty)) return false;
        try {
          const text = header.mime2DecodedSubject;
          if (typeof text !== "string") return false;
          const found = this.detect(text);
          return operator === op.IsntEmpty ? found : !found;
        } catch { return false; }
      }
    };
  }
  // Update the label also when the existing registry entry is reused.
  Object.defineProperty(term, "name", {configurable:true, get() {
    return Services.locale.appLocaleAsBCP47.startsWith("fr")
      ? "Objet (Emoji Cleaner)" : "Subject (Emoji Cleaner)";
  }});
  const detect = text => hasSubjectEmoji(text);
  term.detect = detect;
  if (!old) filters.addCustomTerm(term);
  return () => { if (term.detect === detect) term.detect = null; };
}

// Share subject shortcuts between filters and local message searches. Use registered
// operators, never a made-up numeric operator on Thunderbird's Subject field.
function watchEmojiEditor(doc, isSearch = false) {
  const win = doc.defaultView;
  const {nsMsgSearchOp:op, nsMsgSearchAttrib:attr} = Components.interfaces;
  const id = "emoji-cleaner@constantineau.invalid#subjectEmoji";
  const fr = Services.locale.appLocaleAsBCP47.startsWith("fr");
  const captions = new Map([
    [op.IsntEmpty, fr ? "contient des émojis" : "contains emojis"],
    [op.IsEmpty, fr ? "ne contient pas d’émojis" : "does not contain emojis"]
  ]);
  const shortcuts = new Map(), labels = new Map();
  function localField(field) {
    if (!isSearch) return true;
    const scope = Components.interfaces.nsMsgSearchScope;
    const value = field.searchScope;
    return value != null && [scope.offlineMail, scope.onlineManual].includes(Number(value));
  }
  // A dialog opened before term registration may have a stale attribute menu.
  // Only rebuild a populated menu if both the old selection and our term
  // are available. Preserve the selected condition and its input.
  function syncField(field) {
    if (!field || !localField(field)) return false;
    const hasTerm = () => !!field.querySelector('menuitem[value="' + id + '"]');
    if (hasTerm()) return true;
    if (!field.menulist || !field.menupopup || typeof field.refreshList !== "function") return false;
    try {
      const ids = Array.from(field.valueIds, String);
      if (!ids.includes(id) || !ids.includes(String(field.value))) return false;
      field.refreshList(false);
      return hasTerm();
    } catch (err) {
      console.warn("Emoji Cleaner: unable to refresh the subject menu", err);
      return false;
    }
  }
  function partner(field) {
    return field.targets?.find(node => node.localName === "search-operator")
      || field.closest("richlistitem, tr, .search-row")?.querySelector("search-operator");
  }
  function rename(item, text) {
    if (!item || !text || item.getAttribute("label") === text) return;
    if (!labels.has(item)) labels.set(item, item.getAttribute("label"));
    item.setAttribute("label", text);
  }
  function refresh() {
    for (const [item, previous] of labels) {
      const control = item.closest("search-operator");
      if (item.isConnected && control?.searchAttribute === id) continue;
      labels.delete(item);
      if (item.isConnected && [...captions.values()].includes(item.getAttribute("label"))) {
        if (previous === null) item.removeAttribute("label");
        else item.setAttribute("label", previous);
      }
    }
    for (const control of doc.querySelectorAll("search-operator")) {
      if (control.searchAttribute !== id || !control.menulist) continue;
      for (const item of control.querySelectorAll("menuitem"))
        rename(item, captions.get(Number(item.getAttribute("value"))));
      rename(control.menulist, captions.get(Number(control.value)));
    }
  }
  function clearShortcuts(popup) {
    for (const [item, info] of shortcuts) {
      if (popup && popup !== info.popup) continue;
      shortcuts.delete(item);
      item.remove();
    }
  }
  function show(event) {
    const popup = event.target;
    const control = popup.closest?.("search-operator");
    if (!control || control.menupopup !== popup) return;
    if (control.searchAttribute === id) { refresh(); return; }
    if (String(control.searchAttribute) !== String(attr.Subject)) return;
    const field = [...doc.querySelectorAll("search-attribute")].find(a => partner(a) === control);
    if (!syncField(field)) return;
    clearShortcuts(popup);
    for (const [operator, caption] of captions) {
      const item = doc.createXULElement("menuitem");
      item.setAttribute("label", caption);
      // Use the current valid value until the command selects the custom term.
      item.setAttribute("value", String(control.value));
      shortcuts.set(item, {field, control, operator, popup});
      popup.appendChild(item);
    }
  }
  function command(event) {
    const choice = shortcuts.get(event.target);
    if (!choice) return;
    event.stopPropagation();
    const {field, control, operator} = choice;
    if (!localField(field)) return;
    field.value = id;
    control.value = String(operator);
    clearShortcuts(choice.popup);
    refresh();
  }
  function hide(event) {
    const popup = event.target;
    if ([...shortcuts.values()].some(x => x.popup === popup))
      win.setTimeout(() => clearShortcuts(popup), 0);
  }
  function nameIfBlank() {
    const box = doc.getElementById("filterName") || doc.getElementById("filterNameInput");
    if (!box || typeof box.value !== "string" || box.value.trim()) return;
    const field = doc.querySelector("search-attribute");
    if (field?.value !== id) return;
    const caption = captions.get(Number(partner(field)?.value));
    if (!caption) return;
    const base = (fr ? "L’objet " : "Subject ") + caption;
    const filters = win.arguments?.[0]?.filterList;
    let name = base;
    try {
      if (typeof filters?.getFilterNamed === "function") {
        for (let i=2; i<1000 && filters.getFilterNamed(name); i++) name = base + " (" + i + ")";
      }
    } catch { /* Thunderbird can still validate the proposed name. */ }
    box.value = name;
  }
  for (const field of doc.querySelectorAll("search-attribute")) syncField(field);
  const observer = new win.MutationObserver(refresh);
  observer.observe(doc,{subtree:true,childList:true,attributes:true,attributeFilter:["value","label","selected"]});
  const listeners = [["popupshowing",show],["popuphidden",hide],["command",command]];
  if (!isSearch) listeners.push(["dialogaccept",nameIfBlank]);
  for (const [type,fn] of listeners) win.addEventListener(type,fn,true);
  refresh();
  return () => {
    observer.disconnect();
    for (const [type,fn] of listeners) win.removeEventListener(type,fn,true);
    clearShortcuts();
    for (const [item,old] of labels) {
      if (old === null) item.removeAttribute("label");
      else item.setAttribute("label",old);
    }
    labels.clear();
  };
}

var emojiView=class extends ExtensionCommon.ExtensionAPI {
  getAPI(context){
    try {
      const release = registerEmojiFilter();
      context.callOnClose({close:release});
    } catch (error) {
      console.error("Emoji Cleaner: filter registration failed", error);
    }
    const docs=new Map();
    const editors=new Set();
    let list=false, header=false, tooltips=false;
    const modes={reply:false,forward:false};
    const pending=new Map();
    function attach(doc){
      if(!doc || docs.has(doc) || !doc.nodePrincipal.isSystemPrincipal) return;
      const url=doc.documentURI.split(/[?#]/)[0];
      let selector;
      const isSearch = url === "chrome://messenger/content/SearchDialog.xhtml";
      const editor = isSearch || url === "chrome://messenger/content/FilterEditor.xhtml";
      if (editor) selector=null;
      else if((list || tooltips) && url==="about:3pane")
        selector="#threadTree .subject-line, #threadTree .subjectcol-column, #threadTree .subjectcol, #threadTree .thread-card-subject, #threadTree .subject";
      else if(header && url==="about:message")
        selector="#expandedsubjectBox, #expandedSubjectBox, #expandedsubjectRow .headerValue, #messageHeader .header-subject";
      else return;
      const stops=[];
      if(editor) {
        stops.push(watchEmojiEditor(doc, isSearch));
        editors.add(doc);
      }
      else if(url==="about:message" || list) stops.push(watchSubjects(doc,selector));
      if(url==="about:3pane" && tooltips) stops.push(watchTooltips(doc,selector));
      const stop=()=>stops.forEach(fn=>fn());
      function detach(){
        docs.delete(doc);
        editors.delete(doc);
        doc.defaultView?.removeEventListener("unload",detach);
        stop();
      }
      docs.set(doc,detach);
      doc.defaultView.addEventListener("unload",detach,{once:true});
    }
    const observer={observe(doc){
      if((modes.reply || modes.forward) && doc.nodePrincipal.isSystemPrincipal &&
         doc.documentURI.split(/[?#]/)[0]==="chrome://messenger/content/messengercompose/messengercompose.xhtml"){
        pending.set(doc,watchComposer(doc,k=>modes[k],()=>pending.delete(doc)));
      } else attach(doc);
    }};
    const topic="document-element-inserted";
    Services.obs.addObserver(observer,topic);
    function reset(includeEditors = false) {
      for (const [doc, detach] of [...docs]) {
        if (includeEditors || !editors.has(doc)) detach();
      }
    }
    context.callOnClose({close(){Services.obs.removeObserver(observer,topic);reset(true);for(const stop of [...pending.values()]) stop();}});
    function visit(win){
      try{
        if(!win?.document?.nodePrincipal.isSystemPrincipal) return;
        attach(win.document);
        for(const frame of win.document.querySelectorAll("browser,iframe")){
          try{visit(frame.contentWindow);}catch{}
        }
      }catch(e){console.error("Emoji Cleaner",e);}
    }
    // Editors work independently of all five display/compose switches.
    for (const win of Services.wm.getEnumerator(null)) visit(win);
    return {emojiView:{async configure(l,h,r,f,t=false){ modes.reply=r; modes.forward=f;
      if(l===list && h===header && t===tooltips) return;
      reset();list=l;header=h;tooltips=t;
      for(const win of Services.wm.getEnumerator(null)) visit(win);
    }}};
  }
};
