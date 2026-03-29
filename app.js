const samplePatients = [
  {
    id: 1,
    name: "Hannah Peterson",
    appointmentType: "Crown Prep",
    lastVisitDays: 184,
    distanceMinutes: 8,
    phone: "(615) 555-0144",
    preferredChannel: "Text",
    status: "queued",
  },
  {
    id: 2,
    name: "Henry Peterson",
    appointmentType: "Crown Prep",
    lastVisitDays: 220,
    distanceMinutes: 11,
    phone: "(615) 555-0138",
    preferredChannel: "Text",
    status: "queued",
  },
  {
    id: 3,
    name: "Maria Chen",
    appointmentType: "Filling",
    lastVisitDays: 47,
    distanceMinutes: 9,
    phone: "(615) 555-0111",
    preferredChannel: "Text",
    status: "queued",
  },
  {
    id: 4,
    name: "David Lopez",
    appointmentType: "Crown Prep",
    lastVisitDays: 62,
    distanceMinutes: 26,
    phone: "(615) 555-0175",
    preferredChannel: "Email",
    status: "queued",
  },
  {
    id: 5,
    name: "Nina Patel",
    appointmentType: "Crown Prep",
    lastVisitDays: 390,
    distanceMinutes: 5,
    phone: "(615) 555-0194",
    preferredChannel: "Text",
    status: "queued",
  },
  {
    id: 6,
    name: "Omar Williams",
    appointmentType: "Emergency Exam",
    lastVisitDays: 19,
    distanceMinutes: 7,
    phone: "(615) 555-0182",
    preferredChannel: "Text",
    status: "queued",
  },
];

const state = {
  slot: null,
  candidates: [],
  eventLog: [],
  slotFilledBy: null,
};

const els = {
  form: document.getElementById("intake-form"),
  list: document.getElementById("candidate-list"),
  preview: document.getElementById("outreach-preview"),
  board: document.getElementById("status-board"),
  log: document.getElementById("event-log"),
  reset: document.getElementById("reset-demo"),
  sendApproved: document.getElementById("send-approved"),
  slotStatusPill: document.getElementById("slot-status-pill"),
  candidateCount: document.getElementById("candidate-count"),
  contactedCount: document.getElementById("contacted-count"),
  acceptedCount: document.getElementById("accepted-count"),
};

const slotStartInput = document.getElementById("slot-start");
slotStartInput.value = defaultDateTimeLocal();

els.form.addEventListener("submit", handleRankCandidates);
els.reset.addEventListener("click", resetDemo);
els.sendApproved.addEventListener("click", sendApprovedBatch);

function defaultDateTimeLocal() {
  const date = new Date();
  date.setHours(date.getHours() + 2, 0, 0, 0);
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

function handleRankCandidates(event) {
  event.preventDefault();

  const slot = {
    cancelledPatient: document.getElementById("cancelled-patient").value.trim(),
    appointmentType: document.getElementById("appointment-type").value,
    provider: document.getElementById("provider").value,
    slotStart: document.getElementById("slot-start").value,
    duration: document.getElementById("duration").value,
    channel: document.getElementById("channel").value,
  };

  state.slot = slot;
  state.slotFilledBy = null;

  const ranked = samplePatients
    .map((patient) => {
      const matchScore = patient.appointmentType === slot.appointmentType ? 50 : 10;
      const recencyScore = Math.max(0, 25 - Math.floor(patient.lastVisitDays / 20));
      const distancePenalty = patient.distanceMinutes > 20 ? -12 : patient.distanceMinutes > 12 ? -5 : 8;
      const score = matchScore + recencyScore + distancePenalty;
      const similarName = lastName(patient.name) === lastName(slot.cancelledPatient);
      const warnings = [];

      if (similarName) warnings.push("Similar last name to cancelled patient - review carefully.");
      if (patient.distanceMinutes > 20) warnings.push("Farther away for a short-notice opening.");
      if (patient.appointmentType !== slot.appointmentType) warnings.push("Appointment type mismatch.");

      return {
        ...patient,
        score,
        approved: patient.appointmentType === slot.appointmentType && patient.distanceMinutes <= 20,
        warnings,
        message: buildMessage(patient, slot),
        status: "queued",
      };
    })
    .sort((a, b) => b.score - a.score);

  state.candidates = ranked;
  state.eventLog = [
    `Cancellation logged for ${slot.cancelledPatient} - ${slot.appointmentType} with ${slot.provider}.`,
    "Ranked established patients using appointment type, recency, and proximity.",
    "Staff review required before any outreach is sent.",
  ];

  render();
}

function lastName(fullName) {
  return fullName.split(" ").slice(-1)[0].toLowerCase();
}

function buildMessage(patient, slot) {
  const dayLabel = humanTime(slot.slotStart);
  return `Hi ${patient.name.split(" ")[0]}, we had a ${slot.appointmentType.toLowerCase()} opening with ${slot.provider} ${dayLabel}. If you'd like it, reply YES and we'll hold it for you.`;
}

function humanTime(dateTimeValue) {
  if (!dateTimeValue) return "today";
  const date = new Date(dateTimeValue);
  return `at ${date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;
}

function render() {
  renderCandidates();
  renderPreview();
  renderBoard();
  renderLog();
  renderStats();
}

function renderCandidates() {
  if (!state.candidates.length) {
    els.list.innerHTML =
      '<div class="empty-state">Rank a cancellation to generate the candidate queue.</div>';
    return;
  }

  els.list.innerHTML = state.candidates
    .map((candidate) => {
      const levelClass = candidate.score >= 60 ? "score-high" : "score-watch";
      const reasons = [
        `${candidate.appointmentType} match`,
        `${candidate.lastVisitDays} days since last visit`,
        `${candidate.distanceMinutes} min away`,
      ];

      return `
        <article class="candidate-card">
          <div class="candidate-top">
            <div>
              <h3>${candidate.name}</h3>
              <p class="candidate-meta">${candidate.preferredChannel} preferred • ${candidate.phone}</p>
            </div>
            <div class="score-badge ${levelClass}">${candidate.score}</div>
          </div>
          <ul class="candidate-reasons">
            ${reasons.map((reason) => `<li>${reason}</li>`).join("")}
          </ul>
          <div class="card-actions">
            <button class="secondary" onclick="toggleApproval(${candidate.id})">
              ${candidate.approved ? "Approved" : "Approve"}
            </button>
            <span class="chip ${candidate.approved ? "approved" : ""}">
              ${candidate.status}
            </span>
            ${candidate.warnings
              .map((warning) => `<span class="chip warning">${warning}</span>`)
              .join("")}
          </div>
        </article>
      `;
    })
    .join("");
}

function renderPreview() {
  if (!state.candidates.length) {
    els.preview.innerHTML =
      "<h3>No outreach drafted yet</h3><p>Once candidates are ranked, the highest approved patient appears here first.</p>";
    return;
  }

  const candidate = nextApprovedCandidates()[0];
  if (!candidate) {
    els.preview.innerHTML =
      "<h3>No approved candidates</h3><p>Approve one or more strong-fit patients to unlock sequential outreach.</p>";
    return;
  }

  els.preview.innerHTML = `
    <h3>Next message draft</h3>
    <p>${candidate.message}</p>
    <p class="candidate-meta">Sequence rule: send at most 2 approved patients before waiting for a reply.</p>
  `;
}

function renderBoard() {
  if (!state.candidates.length) {
    els.board.innerHTML =
      '<div class="empty-state">Status tracking appears here after a cancellation is logged.</div>';
    return;
  }

  els.board.innerHTML = state.candidates
    .filter((candidate) => ["sent", "responded-yes", "responded-no", "queued"].includes(candidate.status))
    .slice(0, 4)
    .map(
      (candidate) => `
        <article class="status-card">
          <h3>${candidate.name}</h3>
          <p>Status: <strong>${readableStatus(candidate.status)}</strong></p>
          <p>${candidate.message}</p>
          <div class="status-actions">
            <button class="secondary" onclick="simulateResponse(${candidate.id}, 'yes')">Simulate YES</button>
            <button class="secondary" onclick="simulateResponse(${candidate.id}, 'no')">Simulate NO</button>
          </div>
        </article>
      `
    )
    .join("");
}

function renderLog() {
  els.log.innerHTML = state.eventLog.map((item) => `<li>${item}</li>`).join("");
}

function renderStats() {
  const contacted = state.candidates.filter((candidate) => candidate.status === "sent").length;
  const accepted = state.candidates.filter((candidate) => candidate.status === "responded-yes").length;
  els.candidateCount.textContent = state.candidates.length;
  els.contactedCount.textContent = contacted;
  els.acceptedCount.textContent = accepted;

  if (state.slotFilledBy) {
    els.slotStatusPill.className = "pill pill-filled";
    els.slotStatusPill.textContent = `Filled by ${state.slotFilledBy}`;
  } else if (contacted > 0) {
    els.slotStatusPill.className = "pill pill-hold";
    els.slotStatusPill.textContent = "Waiting on response";
  } else {
    els.slotStatusPill.className = "pill pill-open";
    els.slotStatusPill.textContent = "Open";
  }
}

function nextApprovedCandidates() {
  return state.candidates.filter((candidate) => candidate.approved && candidate.status === "queued").slice(0, 2);
}

function sendApprovedBatch() {
  const batch = nextApprovedCandidates();

  if (!batch.length) {
    state.eventLog.unshift("No approved candidates ready to send.");
    render();
    return;
  }

  batch.forEach((candidate) => {
    candidate.status = "sent";
    state.eventLog.unshift(`Outreach sent to ${candidate.name} via ${candidate.preferredChannel.toLowerCase()}.`);
  });
  state.eventLog.unshift(`Sequential batch sent: ${batch.length} patient${batch.length > 1 ? "s" : ""} max.`);
  render();
}

function readableStatus(status) {
  switch (status) {
    case "queued":
      return "Queued for review";
    case "sent":
      return "Sent - waiting";
    case "responded-yes":
      return "Accepted";
    case "responded-no":
      return "Declined";
    default:
      return status;
  }
}

function toggleApproval(id) {
  const candidate = state.candidates.find((item) => item.id === id);
  candidate.approved = !candidate.approved;
  state.eventLog.unshift(
    `${candidate.name} ${candidate.approved ? "approved for outreach" : "removed from approved queue"}.`
  );
  render();
}

function simulateResponse(id, response) {
  const candidate = state.candidates.find((item) => item.id === id);
  if (!candidate || candidate.status !== "sent") return;

  if (response === "yes") {
    candidate.status = "responded-yes";
    state.slotFilledBy = candidate.name;
    state.eventLog.unshift(`${candidate.name} accepted the opening. Staff can confirm inside the PMS.`);
    state.eventLog.unshift("Slot marked filled. No further outreach should be sent.");
    state.candidates.forEach((item) => {
      if (item.id !== id && item.status === "sent") item.status = "queued";
    });
  } else {
    candidate.status = "responded-no";
    state.eventLog.unshift(`${candidate.name} declined. Next approved patient can now be sent.`);
  }

  render();
}

function resetDemo() {
  state.slot = null;
  state.candidates = [];
  state.eventLog = [];
  state.slotFilledBy = null;
  slotStartInput.value = defaultDateTimeLocal();
  render();
}

window.toggleApproval = toggleApproval;
window.simulateResponse = simulateResponse;

render();
