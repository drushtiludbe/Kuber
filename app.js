(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const views = [...document.querySelectorAll(".view")];
  const navItems = [...document.querySelectorAll(".nav-item")];
  const sidebar = $("sidebar"), backdrop = $("sidebarBackdrop"), menuButton = $("menuButton");
  const labels = {home:"Home",overview:"Overview",cases:"Case Management",risk:"Risk Intelligence", "ai-assist":"AI Assist",agents:"Agent Operations",engagement:"Digital Engagement",payments:"Payments",promises:"Promise-to-Pay",analytics:"Analytics",audit:"Audit Trail",contact:"Contact",account:"Account"};
  const storeKey = "kuber_sage_matcha_demo_v1";
  const seedCases = [
    {id:"KU-1024",name:"Asha Nair",city:"Mumbai",amount:48500,dpd:46,missed:2,status:"In progress",risk:"High"},
    {id:"KU-1028",name:"Jay Shah",city:"Thane",amount:32700,dpd:28,missed:1,status:"Open",risk:"Medium"},
    {id:"KU-1031",name:"Nisha Rao",city:"Navi Mumbai",amount:19200,dpd:12,missed:1,status:"Promise received",risk:"Low"},
    {id:"KU-1035",name:"Ishaan Mehta",city:"Pune",amount:67400,dpd:71,missed:3,status:"Open",risk:"High"},
    {id:"KU-1038",name:"Sara Fernandes",city:"Mumbai",amount:25800,dpd:34,missed:2,status:"In progress",risk:"Medium"},
    {id:"KU-1042",name:"Devika Joshi",city:"Nashik",amount:14300,dpd:8,missed:0,status:"Closed",risk:"Low"}
  ];
  let db = load();
  let toastTimer;
  function load(){try{return {...{cases:seedCases,payments:[],promises:[],nudges:[],audit:[],profile:{name:"Drushti",email:"demo@kuber.local",workspace:"Kuber Recovery Operations"},grid:true},...JSON.parse(localStorage.getItem(storeKey)||"{}")}}catch{return {cases:seedCases,payments:[],promises:[],nudges:[],audit:[],profile:{name:"Drushti",email:"demo@kuber.local",workspace:"Kuber Recovery Operations"},grid:true}}}
  function save(){localStorage.setItem(storeKey,JSON.stringify(db))}
  function money(n){return "₹"+Number(n||0).toLocaleString("en-IN")}
  function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
  function log(action,detail){db.audit.unshift({action,detail,time:new Date().toLocaleString("en-IN")});db.audit=db.audit.slice(0,100);save();renderAudit()}
  function notify(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2600)}
  function closeMenu(){sidebar.classList.remove("open");backdrop.classList.remove("show");menuButton.setAttribute("aria-expanded","false");menuButton.setAttribute("aria-label","Open navigation menu")}
  function openMenu(){sidebar.classList.add("open");backdrop.classList.add("show");menuButton.setAttribute("aria-expanded","true");menuButton.setAttribute("aria-label","Close navigation menu")}
  function navigate(id){if(!labels[id])return;views.forEach(v=>v.classList.toggle("active",v.id===id));navItems.forEach(n=>n.classList.toggle("active",n.dataset.view===id));$("currentPage").textContent=labels[id];closeMenu();window.scrollTo({top:0,behavior:"smooth"});if(id==="cases")renderCases();if(id==="risk")renderRisk();if(id==="overview"||id==="home")renderDashboard();if(id==="audit")renderAudit();if(id==="account")renderAccount()}
  window.addEventListener("kuber:ai-action", event => {
    const detail = event.detail || {};
    log(detail.action || "AI Assist activity", detail.detail || "Workspace action");
  });
  menuButton.addEventListener("click",()=>sidebar.classList.contains("open")?closeMenu():openMenu());
  backdrop.addEventListener("click",closeMenu);
  document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeMenu();$("caseModal").hidden=true}});
  window.addEventListener("resize",()=>{if(window.innerWidth>760)closeMenu()});
  document.addEventListener("click",e=>{const target=e.target.closest("[data-view], [data-view-link]");if(!target)return;const id=target.dataset.view||target.dataset.viewLink;if(id){e.preventDefault();navigate(id)}});
  function riskTag(r){return `<span class="tag ${r==="High"?"tag-red":r==="Medium"?"tag-amber":"tag-green"}">${r}</span>`}
  function statusTag(s){return `<span class="tag ${s==="Closed"?"tag-green":s==="Promise received"?"tag-amber":"tag-neutral"}">${esc(s)}</span>`}
  function priorityMarkup(){return db.cases.filter(c=>c.status!=="Closed").sort((a,b)=>b.dpd-a.dpd).slice(0,4).map(c=>`<div class="priority-item"><span class="priority-dot"></span><div class="priority-copy"><b>${esc(c.name)} · ${esc(c.id)}</b><small>${esc(c.city)} · ${c.dpd} days past due</small></div><span class="priority-amount">${money(c.amount)}</span></div>`).join("")||'<p class="chart-note">No active cases in this demo.</p>'}
  function renderDashboard(){const total=db.cases.length;const outstanding=db.cases.reduce((s,c)=>s+(c.status==="Closed"?0:Number(c.amount)),0);const totalText=total.toLocaleString("en-IN");["homeTotal","statTotal"].forEach(id=>{if($(id))$(id).textContent=totalText});["homeOutstanding","statOutstanding"].forEach(id=>{if($(id))$(id).textContent=money(outstanding)});$("homeRecovered").textContent="₹18.6L";$("homeRate").textContent="43.5%";$("statRecovered").textContent="₹18.6L";$("statRate").textContent="43.5%";$("priorityList").innerHTML=priorityMarkup();$("overviewPriority").innerHTML=priorityMarkup();$("recentActivity").innerHTML=(db.audit.slice(0,5).map(a=>`<tr><td class="table-name">${esc(a.action)}</td><td>${esc(a.detail)}</td><td>${esc(a.time)}</td><td><span class="tag tag-green">Recorded</span></td></tr>`).join(""))||'<tr><td colspan="4">No activity recorded yet.</td></tr>'}
  function renderCases(){const q=($("caseSearch").value||"").toLowerCase(),st=$("statusFilter").value,rf=$("riskFilter").value;const rows=db.cases.filter(c=>(!q||c.name.toLowerCase().includes(q)||c.id.toLowerCase().includes(q))&&(!st||c.status===st)&&(!rf||c.risk===rf));$("caseTable").innerHTML=rows.map(c=>`<tr><td class="table-name">${esc(c.id)}</td><td class="table-name">${esc(c.name)}</td><td>${esc(c.city)}</td><td>${money(c.amount)}</td><td>${c.dpd}</td><td>${riskTag(c.risk)}</td><td>${statusTag(c.status)}</td><td><button class="table-action" data-case-status="${esc(c.id)}">Update</button></td></tr>`).join("")||'<tr><td colspan="8">No matching cases found.</td></tr>'}
  function renderRisk(){$("riskTable").innerHTML=db.cases.map(c=>`<tr><td class="table-name">${esc(c.id)}</td><td>${esc(c.name)}</td><td>${c.dpd}</td><td>${riskTag(c.risk)}</td><td>${statusTag(c.status)}</td></tr>`).join("")}
  function renderAudit(){$("auditHistory").innerHTML=db.audit.map(a=>`<tr><td class="table-name">${esc(a.action)}</td><td>${esc(a.detail)}</td><td>${esc(a.time)}</td></tr>`).join("")||'<tr><td colspan="3">No actions recorded yet.</td></tr>'}
  function renderAccount(){const p=db.profile;$("accountName").value=p.name;$("accountEmail").value=p.email;$("workspaceName").value=p.workspace;$("accountDisplayName").textContent=p.name;$("accountAvatar").textContent=(p.name||"K").charAt(0).toUpperCase();$("userAvatar").textContent=(p.name||"K").charAt(0).toUpperCase();$("greetingName").textContent=p.name;$("gridToggle").checked=db.grid!==false}
  $("caseSearch").addEventListener("input",renderCases);$("statusFilter").addEventListener("change",renderCases);$("riskFilter").addEventListener("change",renderCases);
  $("addCaseButton").addEventListener("click",()=>{$("caseModal").hidden=false;$("newAccount").focus()});
  function closeCase(){ $("caseModal").hidden=true;$("caseForm").reset()}
  $("closeCaseModal").addEventListener("click",closeCase);$("cancelCase").addEventListener("click",closeCase);
  $("caseModal").addEventListener("click",e=>{if(e.target===$("caseModal"))closeCase()});
  $("caseForm").addEventListener("submit",e=>{e.preventDefault();const dpd=Number($("newDpd").value),missed=Number($("newMissed").value),amount=Number($("newAmount").value);const risk=dpd>=60||missed>=3?"High":dpd>=25||missed>=1?"Medium":"Low";const id=$("newAccount").value.trim().toUpperCase();if(db.cases.some(c=>c.id===id)){notify("That account number already exists.");return}db.cases.unshift({id,name:$("newCustomer").value.trim(),city:$("newCity").value.trim(),amount,dpd,missed,risk,status:"Open"});log("Case added",id+" · "+$("newCustomer").value.trim());closeCase();renderCases();renderDashboard();notify("Sample case added.")});
  document.addEventListener("click",e=>{const b=e.target.closest("[data-case-status]");if(!b)return;const c=db.cases.find(x=>x.id===b.dataset.caseStatus);if(!c)return;const states=["Open","In progress","Promise received","Closed"];c.status=states[(states.indexOf(c.status)+1)%states.length];save();log("Case status updated",c.id+" → "+c.status);renderCases();renderDashboard();notify("Case status updated.")});
  document.addEventListener("click",e=>{const b=e.target.closest("[data-confirm-payment]");if(!b)return;const item=db.payments[Number(b.dataset.confirmPayment)];if(!item)return;item.status="Confirmed in gateway simulation (demo)";save();log("Payment confirmation simulated",item.account+" · "+money(item.amount)+" · no real transaction");renderPayments();notify("Demo payment marked confirmed.")});
  $("nudgeForm").addEventListener("submit",e=>{e.preventDefault();db.nudges.unshift({account:$("nudgeCase").value,channel:$("nudgeChannel").value,message:$("nudgeMessage").value,time:new Date().toLocaleString("en-IN")});save();log("Message preview saved",$("nudgeCase").value+" · "+$("nudgeChannel").value);renderNudges();notify("Preview saved locally. No message sent.")});
  function renderNudges(){$("nudgeHistory").innerHTML=db.nudges.map(n=>`<div class="history-row"><span><b>${esc(n.account)}</b> · ${esc(n.channel)}<br><small>${esc(n.message)}</small></span><small>${esc(n.time)}</small></div>`).join("")}
  $("paymentForm").addEventListener("submit",e=>{e.preventDefault();const p={account:$("paymentCase").value,amount:Number($("paymentAmount").value),time:new Date().toLocaleString("en-IN"),status:"Pending gateway confirmation (demo)"};db.payments.unshift(p);save();log("Sample payment entry",p.account+" · "+money(p.amount));renderPayments();e.target.reset();notify("Sample entry saved. No payment processed.")});
  function renderPayments(){$("paymentHistory").innerHTML=db.payments.map((p,i)=>`<div class="history-row"><span><b>${esc(p.account)}</b><br><small>${esc(p.status||"Sample record")}</small></span><span><b>${money(p.amount)}</b><br><small>${esc(p.time)}</small>${p.status&&p.status.startsWith("Pending")?`<br><button class="table-action" data-confirm-payment="${i}">Simulate gateway confirmation</button>`:""}</span></div>`).join("")||'<p class="chart-note">No sample payment entries yet.</p>'}
  $("promiseForm").addEventListener("submit",e=>{e.preventDefault();const p={account:$("promiseCase").value,amount:Number($("promiseAmount").value),date:$("promiseDate").value,time:new Date().toLocaleString("en-IN")};db.promises.unshift(p);save();log("Promise recorded",p.account+" · "+money(p.amount)+" · "+p.date);renderPromises();e.target.reset();notify("Commitment saved locally.")});
  function renderPromises(){$("promiseHistory").innerHTML=db.promises.map(p=>{const broken=!!p.date&&new Date(p.date+"T23:59:59")<new Date();return `<div class="history-row"><span><b>${esc(p.account)}</b><br><small>Expected ${esc(p.date)} · ${broken?'<span class="tag tag-red">Overdue promise · review</span>':'<span class="tag tag-amber">Awaiting date</span>'}</small></span><b>${money(p.amount)}</b></div>`}).join("")||'<p class="chart-note">No commitments recorded yet.</p>'}
  $("contactForm").addEventListener("submit",e=>{e.preventDefault();const detail=$("contactSubject").value.trim();log("Contact form saved locally",detail+" · "+$("contactName").value.trim());$("contactFeedback").textContent="Your message has been saved in this browser demo. It has not been sent.";e.target.reset();notify("Message saved locally.")});
  $("accountForm").addEventListener("submit",e=>{e.preventDefault();db.profile={name:$("accountName").value.trim(),email:$("accountEmail").value.trim(),workspace:$("workspaceName").value.trim()};save();renderAccount();log("Profile updated",db.profile.name);notify("Profile saved.")});
  $("gridToggle").addEventListener("change",e=>{db.grid=e.target.checked;document.body.classList.toggle("grid-off",!db.grid);save()});
  $("exportButton").addEventListener("click",()=>download("kuber-sample-cases.csv","Account,Customer,City,Outstanding,DPD,Risk,Status\n"+db.cases.map(c=>[c.id,c.name,c.city,c.amount,c.dpd,c.risk,c.status].map(v=>'"'+String(v).replaceAll('"','""')+'"').join(",")).join("\n")));
  $("exportAudit").addEventListener("click",()=>download("kuber-audit-log.csv","Action,Details,Timestamp\n"+db.audit.map(a=>[a.action,a.detail,a.time].map(v=>'"'+String(v).replaceAll('"','""')+'"').join(",")).join("\n")));
  function download(name,content){const a=document.createElement("a"),url=URL.createObjectURL(new Blob([content],{type:"text/csv"}));a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);notify("Export prepared.")}
  $("roleSwitcher").addEventListener("change",e=>{log("Demo role changed",e.target.options[e.target.selectedIndex].text);notify("Demo role switched.")});

  // Additional RecoverIQ demo workflows. All data remains local to this browser.
  const visitRows = db.visits || (db.visits = []);
  const allocationMap = db.allocations || (db.allocations = {});
  function renderVisits(){const host=$("visitHistory");if(!host)return;host.innerHTML=visitRows.map(v=>`<div class="history-row"><span><b>${esc(v.account)} · ${esc(v.outcome)}</b><br><small>${esc(v.zone)} · ${esc(v.note||"No note added")}</small></span><small>${esc(v.time)}</small></div>`).join("")||'<p class="chart-note">No visit check-ins recorded yet.</p>'}
  const visitForm=$("visitForm");
  if(visitForm)visitForm.addEventListener("submit",e=>{e.preventDefault();const row={account:$("visitCase").value,outcome:$("visitOutcome").value,note:$("visitNote").value.trim(),zone:"Mumbai demo zone",time:new Date().toLocaleString("en-IN")};visitRows.unshift(row);save();log("Field visit check-in",row.account+" · "+row.outcome+" · sample location");renderVisits();visitForm.reset();notify("Demo visit recorded locally.")});
  const allocateButton=$("allocateButton");
  if(allocateButton)allocateButton.addEventListener("click",()=>{const id=$("allocationCase").value;const c=db.cases.find(x=>x.id===id);if(!c)return;const agents=[{name:"Arjun Shah",city:"Mumbai",load:16},{name:"Meera Patel",city:"Thane",load:21},{name:"Rohan Kulkarni",city:"Navi Mumbai",load:13}];const match=agents.filter(a=>a.city===c.city);const chosen=(match.length?match:agents).sort((a,b)=>a.load-b.load)[0];allocationMap[id]=chosen.name;save();$("allocationResult").innerHTML=`<strong>${esc(chosen.name)}</strong> suggested for <strong>${esc(id)}</strong>.<br>Reason: ${chosen.load} active sample cases${match.length?" and a matching service area":"; lowest listed workload"}.<br><small>Recommendation preview. Manager approval is required before assignment.</small>`;log("Allocation recommendation",id+" → "+chosen.name+" · approval required");notify("Sample allocation suggested.")});
  const saveRule=$("saveDefaultRule");
  if(saveRule)saveRule.addEventListener("click",()=>{db.defaultRule={missed:Number($("defaultMissed").value),dpd:Number($("defaultDpd").value)};save();$("defaultRuleStatus").textContent=`Saved demo rule: ${db.defaultRule.missed}+ missed instalments or ${db.defaultRule.dpd}+ DPD.`;log("Default classification rule updated",$("defaultRuleStatus").textContent);notify("Demo classification rule saved.")});
  if($("defaultMissed")&&db.defaultRule){$("defaultMissed").value=String(db.defaultRule.missed);$("defaultDpd").value=db.defaultRule.dpd;$("defaultRuleStatus").textContent=`Saved demo rule: ${db.defaultRule.missed}+ missed instalments or ${db.defaultRule.dpd}+ DPD.`}
  renderVisits();
  // Offline-mode preview: it changes the visible status only; localStorage remains the demo store.
  window.addEventListener("online",()=>{if($("connectionState"))$("connectionState").textContent="Workspace active";notify("Browser is online.")});
  window.addEventListener("offline",()=>{if($("connectionState"))$("connectionState").textContent="Workspace offline";notify("Offline mode: changes remain in this browser until connectivity returns.")});
  if($("connectionState")&&!navigator.onLine)$("connectionState").textContent="Workspace offline";

  document.body.classList.toggle("grid-off",db.grid===false);
  renderDashboard();renderCases();renderRisk();renderAudit();renderNudges();renderPayments();renderPromises();renderAccount();
})();