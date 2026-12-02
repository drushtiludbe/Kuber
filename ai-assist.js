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
    $("ka-message-feedback").textContent = "Marked approved for review.";
    logAction("Message marked approved", "Approval recorded in this workspace");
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
    logAction("Agent recommendation approved", `${recommendedAgent.name} · Workspace preview`);
    pending = Math.max(0, pending - 1);
    $("ka-pending").textContent = String(pending).padStart(2, "0");
  });

  // Conversational Copilot demo. Replace replyToPrompt() with your AI API call later.
  const chatForm = $("ka-chat-form");
  const chatInput = $("ka-chat-input");
  const chatMessages = $("ka-chat-messages");
  function addChatMessage(role, text) {
    if (!chatMessages) return;
    const bubble = document.createElement("div");
    bubble.className = `ka-chat-message ${role}`;
    const label = document.createElement("b");
    label.textContent = role === "user" ? "You" : "Kuber Copilot";
    const body = document.createElement("p");
    body.textContent = text;
    bubble.append(label, body);
    chatMessages.append(bubble);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }
  function replyToPrompt(prompt) {
    const q = prompt.toLowerCase();
    if (q.includes("high priority") || q.includes("priority cases")) {
      return "Priority review queue (sample data):\n• KBR-1042 — 42 days past due, 2 missed instalments, ₹18,400 outstanding.\n• KBR-1088 — 16 days past due, 1 missed instalment, ₹7,250 outstanding.\n\nSuggested workflow: review the account history, confirm contact preference, then choose a proportionate follow-up. Do not treat this sample ranking as a credit decision.";
    }
    if (q.includes("draft") || q.includes("reminder") || q.includes("message")) {
      return "Suggested customer message:\n\nHello Aarav, this is a gentle reminder that a payment is currently pending on your account. If you have already made the payment, please disregard this message. If you need help or would like to discuss repayment options, our team is available to assist.\n\nPlease review the details and customer communication preferences before sending.";
    }
    if (q.includes("kbr-1042") || q.includes("next action") || q.includes("next best")) {
      return "For KBR-1042 (sample): 42 days past due, 2 missed instalments and ₹18,400 outstanding. The sample rules mark this for priority human review. Recommended sequence: verify the latest payment status, check previous contact attempts, confirm a suitable channel, then assign a trained agent if digital contact is not appropriate.";
    }
    if (q.includes("agent") || q.includes("allocat")) {
      return "Sample allocation view:\n• Sana Khan — 6 active cases (lowest sample workload)\n• Meera Shah — 8 active cases\n• Rohan Iyer — 14 active cases\n\nSana is the initial workload-based suggestion. Before assignment, a real system should also consider location, skills, language, availability, case complexity and manager approval.";
    }
    if (q.includes("payment") || q.includes("promise")) {
      return "For payment and promise tracking, verify transactions against the payment provider or bank settlement record before closing a case. Record promise amount, promised date, channel and outcome. Escalate only after checking whether a payment is pending or already received.";
    }
    if (q.includes("help") || q.includes("what can")) {
      return "I can help with sample case summaries, risk-signal explanations, respectful reminder drafts, next-action suggestions, agent allocation considerations, and payment/promise workflows. Try one of the quick prompts above.";
    }
    return "I can help review sample recovery cases, explain the factors behind a priority suggestion, draft a respectful reminder, or discuss agent allocation. Try asking about KBR-1042 or use one of the suggested prompts. For your final integration, connect this chat handler to your AI endpoint.";
  }
  function submitChat(prompt) {
    const clean = String(prompt || "").trim();
    if (!clean) return;
    addChatMessage("user", clean);
    addChatMessage("assistant", replyToPrompt(clean));
  }
  chatForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    submitChat(chatInput?.value);
    if (chatInput) chatInput.value = "";
  });
  document.querySelectorAll("[data-ai-prompt]").forEach(button => {
    button.addEventListener("click", () => submitChat(button.getAttribute("data-ai-prompt")));
  });

})();