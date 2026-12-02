/*
  KUBER / RECOVERIQ — LANDING PAGE INTERACTIONS
  DEMO ADAPTER: deterministic browser-side examples only.
  Replace the functions in this file with your API / AI service calls later.
  Suggested integration points: analyseCase(), draftNudge(), recommendRoute().
*/
(() => {
  const $ = (id) => document.getElementById(id);
  const landing = $('marketing-site');
  const workspace = $('appShell');
  if (!landing || !workspace) return;

  let workspaceOpen = false;
  const launch = () => {
    if (workspaceOpen) return;
    workspaceOpen = true;
    landing.hidden = true;
    workspace.style.display = 'block';
    document.body.classList.add('workspace-open');
    history.pushState({ kuberWorkspace: true }, '', '#workspace');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const returnToSite = (fromHistory = false) => {
    if (!workspaceOpen) return;
    workspaceOpen = false;
    workspace.style.display = 'none';
    landing.hidden = false;
    document.body.classList.remove('workspace-open');
    if (!fromHistory && history.state?.kuberWorkspace) history.back();
    else if (fromHistory) history.replaceState({}, '', location.pathname + location.search);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  window.addEventListener('popstate', () => {
    if (workspaceOpen) returnToSite(true);
  });
  document.querySelectorAll('[data-launch-app]').forEach((button) => button.addEventListener('click', launch));
  document.querySelectorAll('[data-return-site]').forEach((button) => button.addEventListener('click', returnToSite));

  const menu = $('siteMenuButton');
  const nav = $('siteNav');
  if (menu && nav) menu.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    menu.setAttribute('aria-expanded', String(open));
  });
  nav?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    nav.classList.remove('is-open'); menu?.setAttribute('aria-expanded', 'false');
  }));

  const form = $('aiPreviewForm');
  const output = $('aiPreviewOutput');
  const scoreRing = $('aiScoreRing');
  const scoreValue = $('aiScoreValue');
  const scoreLabel = $('aiScoreLabel');
  const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value || 0);

  // Replace this deterministic rule engine with your real AI / risk API.
  function analyseCase({ dpd, missed, amount, contact }) {
    const score = Math.min(96, Math.max(8, Math.round(12 + dpd * 1.05 + missed * 13 + Math.min(amount / 10000, 18))));
    const band = score >= 68 ? 'High attention' : score >= 40 ? 'Medium attention' : 'Low attention';
    const route = score >= 68 ? 'Priority field review' : score >= 40 ? 'Assisted digital follow-up' : 'Digital self-cure';
    const why = [];
    if (dpd >= 30) why.push(`${dpd} days past due`);
    if (missed > 0) why.push(`${missed} missed instalment${missed > 1 ? 's' : ''}`);
    if (amount >= 25000) why.push('higher outstanding balance');
    if (!why.length) why.push('early-stage overdue account');
    return { score, band, route, why, contact };
  }

  form?.addEventListener('submit', (event) => {
    event.preventDefault();
    const result = analyseCase({
      dpd: Number($('aiDpd').value),
      missed: Number($('aiMissed').value),
      amount: Number($('aiAmount').value),
      contact: $('aiContact').value
    });
    scoreValue.textContent = result.score;
    scoreRing.style.setProperty('--score', `${result.score * 3.6}deg`);
    scoreLabel.textContent = result.band;
    $('aiRoute').textContent = result.route;
    $('aiReason').textContent = `Signals considered: ${result.why.join(', ')}.`;
    $('aiBalance').textContent = money(Number($('aiAmount').value));
    $('aiContactResult').textContent = result.contact === 'reachable' ? 'Preferred channel available' : 'Contact preference needs review';
    output.hidden = false;
    output.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  $('aiReset')?.addEventListener('click', () => {
    form?.reset(); output.hidden = true; scoreValue.textContent = '—';
    scoreRing.style.setProperty('--score', '0deg'); scoreLabel.textContent = 'Awaiting inputs';
  });

  const nudgeForm = $('nudgePreviewForm');
  nudgeForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = $('nudgeName').value.trim() || 'Customer';
    const tone = $('nudgeTone').value;
    const amount = money(Number($('nudgeAmount').value));
    const message = tone === 'formal'
      ? `Dear ${name}, this is a courteous reminder that ${amount} is currently outstanding on your account. If you have already paid, please disregard this message. For assistance or repayment options, please contact our team.`
      : `Hello ${name}, a gentle reminder that ${amount} is currently due on your account. If you have already made the payment, please ignore this note. Need help? Our team is here to support you.`;
    $('nudgeOutput').textContent = message;
    $('nudgeResult').hidden = false;
  });
  $('copyNudge')?.addEventListener('click', async () => {
    const text = $('nudgeOutput').textContent;
    try { await navigator.clipboard.writeText(text); $('copyNudge').textContent = 'Copied'; }
    catch { $('nudgeOutput').focus?.(); $('copyNudge').textContent = 'Select and copy'; }
  });
})();
