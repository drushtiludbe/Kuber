(() => {
  const $ = (id) => document.getElementById(id);
  if (!$("ai-assist")) return;
  const cases = {
    A: { id: "KBR-1042", type: "Retail credit", due: "42 days", missed: 2, amount: "₹18,400", risk: "High", note: "Two missed instalments and an extended overdue period indicate that this case needs timely human review.", action: "Prioritise a supportive follow-up and verify the customer's preferred repayment channel." },
    B: { id: "KBR-1088", type: "Personal loan", due: "16 days", missed: 1, amount: "₹7,250", risk: "Medium", note: "One missed instalment is recorded. The case may benefit from an early reminder before the overdue period increases.", action: "Send a polite reminder and offer the customer a chance to discuss repayment options." },
    C: { id: "KBR-1120", type: "SME finance", due: "5 days", missed: 0, amount: "₹32,000", risk: "Low", note: "The case is only slightly overdue and has no missed instalments recorded in this sample.", action: "Use a routine reminder and monitor for an update." }
  };

  let recommendedAgent = null;
  let pending = 4;

  function logAction(title, detail) {
    const item = document.createElement("li");
    item.innerHTML = `<span class="ka-log-dot"></span><div><strong></strong><small></small></div><time>Just now</time>`;
    item.querySelector("strong").textContent = title;
    item.querySelector("small").textContent = detail;
    $("ka-log").prepend(item);
    window.dispatchEvent(new CustomEvent("kuber:ai-action", { detail: { action: title, detail } }));
  }

  $("ka-analyse").addEventListener("click", () => {
    const item = cases[$("ka-case").value];
    const riskClass = item.risk.toLowerCase();
    $("ka-result").innerHTML = `
      <div class="ka-analysis">
        <div class="ka-analysis-top"><strong>${item.id} · ${item.type}</strong><span class="ka-risk ${riskClass}">${item.risk} attention</span></div>
        <p>${item.note}</p>
        <strong>Sample case indicators</strong>
        <p>Outstanding: ${item.amount} &nbsp;·&nbsp; Overdue: ${item.due} &nbsp;·&nbsp; Missed instalments: ${item.missed}</p>
        <strong>Suggested next step</strong>
        <p>${item.action}</p>
      </div>`;
    $("ka-analysed").textContent = Number($("ka-analysed").textContent) + 1;
    $("ka-recommendations").textContent = Number($("ka-recommendations").textContent) + 1;
    logAction("Case analysis generated", `${item.id} · ${item.risk} attention`);
  });

  $("ka-generate-message").addEventListener("click", () => {
    const name = $("ka-recipient").value.trim() || "Customer";
    const tone = $("ka-tone").value;
    const intro = tone === "formal"
      ? `Dear ${name},`
      : tone === "concise" ? `Hello ${name},` : `Hello ${name}, hope you are doing well.`;
    const body = tone === "formal"
      ? "This is a reminder that a payment is currently outstanding on your account. Please review the amount due and contact our team if you require assistance."
      : tone === "concise"
        ? "This is a reminder that a payment is pending on your account. Please contact our team if you need any assistance."
        : "We wanted to gently remind you that a payment is pending on your account. If you have already made the payment, please disregard this message. If you need assistance, our team will be happy to help.";
    $("ka-message").value = `${intro}\n\n${body}\n\nThank you,\nKuber Support Team`;
    $("ka-message-feedback").textContent = "Draft generated. Review and edit it before approval.";
    logAction("Communication draft generated", `Tone: ${tone}`);
  });

  $("ka-copy").addEventListener("click", async () => {
    const value = $("ka-message").value;
    if (!value) { $("ka-message-feedback").textContent = "Generate a draft first."; return; }
    try {
      await navigator.clipboard.writeText(value);
      $("ka-message-feedback").textContent = "Draft copied to clipboard.";
    } catch {
      $("ka-message").select();
      $("ka-message-feedback").textContent = "Select the text and copy it manually.";
    }
  });

  $("ka-approve-message").addEventListener("click", () => {
    if (!$("ka-message").value.trim()) {
      $("ka-message-feedback").textContent = "Generate or enter a draft before approving.";
      return;
    }
    $("ka-message-feedback").textContent = "Marked approved in this local demo. No message was sent.";
    logAction("Message marked approved", "Local demo only · Not sent");
    pending = Math.max(0, pending - 1);
    $("ka-pending").textContent = String(pending).padStart(2, "0");
  });

  $("ka-recommend-agent").addEventListener("click", () => {
    recommendedAgent = { name: "Sana Khan", workload: "6 active cases", reason: "Lowest current sample workload among the listed agents." };
    $("ka-agent-result").innerHTML = `<strong>${recommendedAgent.name}</strong> is the suggested assignment.<br>${recommendedAgent.workload}. ${recommendedAgent.reason}`;
    $("ka-approve-agent").disabled = false;
    logAction("Agent recommendation generated", "Sana Khan · Human approval required");
  });

  $("ka-approve-agent").addEventListener("click", () => {
    if (!recommendedAgent) return;
    $("ka-agent-result").innerHTML = `<strong>Assignment approved in demo.</strong><br>${recommendedAgent.name} selected. No real case was reassigned.`;
    $("ka-approve-agent").disabled = true;
    logAction("Agent recommendation approved", `${recommendedAgent.name} · Demo only`);
    pending = Math.max(0, pending - 1);
    $("ka-pending").textContent = String(pending).padStart(2, "0");
  });
})();