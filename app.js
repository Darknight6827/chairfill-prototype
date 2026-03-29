const samplePatients = [
  {
    id: 1,
    name: "Hannah Peterson",
    appointmentNeeded: "Crown prep",
    lastVisit: "2025-11-18",
    distanceMinutes: 8,
    preferredChannel: "Text",
    futureAppointment: "2026-04-11 10:00 AM",
    wantsSooner: true,
    established: true,
    sameDayFit: true,
    phone: "(615) 555-0144",
  },
  {
    id: 2,
    name: "Henry Peterson",
    appointmentNeeded: "Crown prep",
    lastVisit: "2025-10-20",
    distanceMinutes: 12,
    preferredChannel: "Phone",
    futureAppointment: "2026-04-18 2:00 PM",
    wantsSooner: false,
    established: true,
    sameDayFit: true,
    phone: "(615) 555-0138",
  },
  {
    id: 3,
    name: "Elaine Harper",
    appointmentNeeded: "Crown prep",
    lastVisit: "2026-01-09",
    distanceMinutes: 6,
    preferredChannel: "Text",
    futureAppointment: "2026-04-09 9:00 AM",
    wantsSooner: true,
    established: true,
    sameDayFit: true,
    phone: "(615) 555-0126",
  },
  {
    id: 4,
    name: "Daniel Ruiz",
    appointmentNeeded: "Filling",
    lastVisit: "2026-02-12",
    distanceMinutes: 9,
    preferredChannel: "Text",
    futureAppointment: "2026-04-05 11:30 AM",
    wantsSooner: false,
    established: true,
    sameDayFit: true,
    phone: "(615) 555-0102",
  },
  {
    id: 5,
    name: "Martha Collins",
    appointmentNeeded: "Crown prep",
    lastVisit: "2025-08-07",
    distanceMinutes: 28,
    preferredChannel: "Phone",
    futureAppointment: "2026-04-20 8:00 AM",
    wantsSooner: false,
    established: true,
    sameDayFit: false,
    phone: "(615) 555-0181",
  },
  {
    id: 6,
    name: "Paula Jenkins",
    appointmentNeeded: "Emergency exam",
    lastVisit: "2026-03-01",
    distanceMinutes: 7,
    preferredChannel: "Phone",
    futureAppointment: "Not scheduled",
    wantsSooner: false,
    established: true,
    sameDayFit: true,
    phone: "(615) 555-0197",
  },
];

const state = {
  slot: null,
  candidates: [],
  log: [],
  contactedCandidateId: null,
  acceptedCandidateId: null,
  pmsConfirmed: false,
};

const els = {
  form: document.getElementById("intake-form"),
  list: document.getElementById("candidate-list"),
  reset: document.getElementById("reset-demo"),
  sendApproved: document.getElementById("send-approved"),
  approvedSummary: document.getElementById("approved-summary"),
  messageEditor: document.getElementById("message-editor"),
  messageChannel: document.getElementById("message-channel"),
  messageTarget: document.getElementById("message-target"),
  timeline: document.getElementById("timeline"),
  handoff: document.getElementById("handoff-panel"),
  eventLog: document.getElementById("event-log"),
  slotStatusPill: document.getElementById("slot-status-pill"),
  slotSummary: document.getElementById("slot-summary"),
};

const slotStartInput = document.getElementById("slot-start");
slotStartInput.value = defaultDateTimeLocal();

els.form.addEventListener("submit", handleFindPatients);
els.reset.addEventListener("click", resetDemo);
els.sendApproved.addEventListener("click", sendNextApprovedPatient);
els.messageEditor.addEventListener("input", handleMessageEdit);

function defaultDateTimeLocal() {
  const date = new Date();
  date.setHours(date.getHours() + 2, 0, 0, 0);
  return toLocalInput(date);
}

function toLocalInput(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

function handleFindPatients(event) {
  event.preventDefault();

  const slot = {
    cancelledPatient: document.getElementById("cancelled-patient").value.trim(),
    appointmentType: document.getElementById("appointment-type").value,
    provider: document.getElementById("provider").value,
    slotStart: document.getElementById("slot-start").value,
    duration: document.getElementById("duration").value,
    urgency: document.getElementById("urgency").value,
    officeNote: document.getElementById("office-note").value.trim(),
  };

  state.slot = slot;
  state.contactedCandidateId = null;
  state.acceptedCandidateId = null;
  state.pmsConfirmed = false;

  state.candidates = samplePatients
    .map((patient) => buildCandidate(patient, slot))
    .sort((a, b) => b.priority - a.priority);

  state.log = [
    `${slot.urgency} opening logged for ${slot.appointmentType} with ${slot.provider}.`,
    `Cancelled patient: ${slot.cancelledPatient}.`,
    "Staff can review the cancellation list before any outreach is sent.",
  ];

  render();
}

function buildCandidate(patient, slot) {
  const appointmentMatch = patient.appointmentNeeded.toLowerCase() === slot.appointmentType.toLowerCase();
  const similarName = lastName(patient.name) === lastName(slot.cancelledPatient);
  const sameDayConstraint = slot.urgency === "Same-day";
  const goodTravelFit = sameDayConstraint ? patient.distanceMinutes <= 15 : patient.distanceMinutes <= 30;
  const fitReasons = [];
  const warnings = [];

  if (appointmentMatch) fitReasons.push("Appointment type matches the open slot.");
  else warnings.push("Appointment type does not match this opening.");

  if (goodTravelFit) fitReasons.push(`${patient.distanceMinutes} minutes away fits the current lead time.`);
  else warnings.push(`${patient.distanceMinutes} minutes away may be too far for this opening.`);

  if (patient.established) fitReasons.push("Established patient already known to the office.");
  if (patient.futureAppointment !== "Not scheduled")
    fitReasons.push(`Already scheduled on ${patient.futureAppointment}.`);
  if (patient.wantsSooner) fitReasons.push("Has asked for an earlier opening.");

  if (similarName) warnings.push("Similar last name to cancelled patient. Double-check before sending.");
  if (slot.officeNote) fitReasons.push(`Office note: ${slot.officeNote}`);

  let priority = 0;
  if (appointmentMatch) priority += 4;
  if (goodTravelFit) priority += 3;
  if (patient.wantsSooner) priority += 2;
  if (patient.established) priority += 1;
  if (similarName) priority -= 1;

  return {
    ...patient,
    fitReasons,
    warnings,
    priority,
    approved: appointmentMatch && goodTravelFit && patient.established,
    status: "review",
    message: buildMessage(patient, slot),
  };
}

function buildMessage(patient, slot) {
  return `Hi ${firstName(patient.name)}, we had an opening ${humanSlotLabel(
    slot.slotStart,
    slot.urgency
  )} for your ${slot.appointmentType.toLowerCase()} with ${slot.provider}. Would you like this spot? Reply YES and we'll hold it for you.`;
}

function humanSlotLabel(dateTimeValue, urgency) {
  const date = new Date(dateTimeValue);
  const time = date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);

  if (sameCalendarDate(date, today)) return `today at ${time}`;
  if (sameCalendarDate(date, tomorrow)) return `tomorrow at ${time}`;
  if (urgency === "Same-day") return `today at ${time}`;

  return `${date.toLocaleDateString([], { month: "short", day: "numeric" })} at ${time}`;
}

function sameCalendarDate(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function lastName(fullName) {
  return fullName.trim().split(" ").slice(-1)[0].toLowerCase();
}

function firstName(fullName) {
  return fullName.trim().split(" ")[0];
}

function formatLongDate(dateValue) {
  const date = new Date(dateValue);
  return date.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
}

function handleMessageEdit() {
  const activeCandidate = currentMessageCandidate();
  if (!activeCandidate) return;
  activeCandidate.message = els.messageEditor.value;
}

function currentMessageCandidate() {
  if (state.contactedCandidateId) {
    return state.candidates.find((candidate) => candidate.id === state.contactedCandidateId);
  }

  if (state.acceptedCandidateId) {
    return state.candidates.find((candidate) => candidate.id === state.acceptedCandidateId);
  }

  return nextApprovedCandidate();
}

function nextApprovedCandidate() {
  return state.candidates.find((candidate) => candidate.approved && candidate.status === "review");
}

function sendNextApprovedPatient() {
  if (state.acceptedCandidateId && !state.pmsConfirmed) {
    state.log.unshift("Staff still needs to confirm the accepted appointment inside the PMS.");
    render();
    return;
  }

  if (state.contactedCandidateId) {
    state.log.unshift("A patient has already been contacted. Wait for a response before sending the next message.");
    render();
    return;
  }

  const candidate = nextApprovedCandidate();
  if (!candidate) {
    state.log.unshift("No approved patient is ready to contact.");
    render();
    return;
  }

  candidate.status = "contacted";
  state.contactedCandidateId = candidate.id;
  state.log.unshift(`${candidate.name} contacted by ${candidate.preferredChannel.toLowerCase()}.`);
  state.log.unshift("Only one patient was offered the slot. ChairFill is waiting for a response.");
  render();
}

function toggleApproval(id) {
  const candidate = state.candidates.find((item) => item.id === id);
  if (!candidate || candidate.status === "contacted" || candidate.status === "accepted") return;

  candidate.approved = !candidate.approved;
  state.log.unshift(
    `${candidate.name} ${candidate.approved ? "approved for sequential outreach" : "removed from outreach"}.`
  );
  render();
}

function simulateResponse(id, response) {
  const candidate = state.candidates.find((item) => item.id === id);
  if (!candidate || candidate.status !== "contacted") return;

  state.contactedCandidateId = null;

  if (response === "yes") {
    candidate.status = "accepted";
    state.acceptedCandidateId = candidate.id;
    state.pmsConfirmed = false;
    state.log.unshift(`${candidate.name} accepted the opening.`);
    state.log.unshift("Ready for staff confirmation in Eaglesoft or Dentrix.");
  } else {
    candidate.status = "declined";
    state.log.unshift(`${candidate.name} declined the opening.`);
    state.log.unshift("Staff can move to the next approved patient.");
  }

  render();
}

function confirmInPms() {
  if (!state.acceptedCandidateId) return;
  const candidate = state.candidates.find((item) => item.id === state.acceptedCandidateId);
  if (!candidate) return;

  state.pmsConfirmed = true;
  candidate.status = "filled";
  state.log.unshift(`Appointment confirmed in PMS for ${candidate.name}.`);
  state.log.unshift("ChairFill did not finalize the appointment automatically.");
  render();
}

function resetDemo() {
  state.slot = null;
  state.candidates = [];
  state.log = [];
  state.contactedCandidateId = null;
  state.acceptedCandidateId = null;
  state.pmsConfirmed = false;
  slotStartInput.value = defaultDateTimeLocal();
  render();
}

function render() {
  renderCandidates();
  renderApproval();
  renderTimeline();
  renderHandoff();
  renderLog();
  renderTopStatus();
}

function renderCandidates() {
  if (!state.candidates.length) {
    els.list.innerHTML =
      '<div class="empty-state">Log an opening to show realistic cancellation-list candidates.</div>';
    return;
  }

  els.list.innerHTML = state.candidates
    .map((candidate) => {
      const statusLabel = readableCandidateStatus(candidate);
      const statusClass = candidate.approved ? "approved" : "muted";
      const warningChips = candidate.warnings
        .map((warning) => `<span class="mini-chip warning">${warning}</span>`)
        .join("");

      return `
        <article class="candidate-card">
          <div class="candidate-header">
            <div>
              <h3>${candidate.name}</h3>
              <p class="candidate-subtitle">${candidate.phone} • ${candidate.preferredChannel} preferred</p>
            </div>
            <div class="chip-row">
              <span class="mini-chip ${statusClass}">${statusLabel}</span>
              ${candidate.wantsSooner ? '<span class="mini-chip approved">Wants sooner appointment</span>' : ""}
            </div>
          </div>
          <div class="record-grid">
            <div>
              <p class="field-label">Patient record</p>
              <ul class="record-list">
                <li>Needs: ${candidate.appointmentNeeded}</li>
                <li>Last visit: ${formatLongDate(candidate.lastVisit)}</li>
                <li>Travel estimate: ${candidate.distanceMinutes} minutes</li>
                <li>Future appointment: ${candidate.futureAppointment}</li>
              </ul>
            </div>
            <div>
              <p class="field-label">Why this person may fit</p>
              <ul class="fit-list">
                ${candidate.fitReasons.map((reason) => `<li>${reason}</li>`).join("")}
              </ul>
            </div>
          </div>
          <div class="action-row">
            <button class="secondary" onclick="toggleApproval(${candidate.id})">
              ${candidate.approved ? "Remove from outreach" : "Approve for outreach"}
            </button>
            ${warningChips}
          </div>
        </article>
      `;
    })
    .join("");
}

function renderApproval() {
  if (!state.candidates.length) {
    els.approvedSummary.innerHTML =
      '<div class="empty-state">Approved patients will appear here after the opening is logged.</div>';
    els.messageChannel.textContent = "Text";
    els.messageTarget.textContent = "No patient selected";
    els.messageEditor.value = "";
    return;
  }

  const approved = state.candidates.filter(
    (candidate) => candidate.approved && ["review", "contacted", "accepted", "filled"].includes(candidate.status)
  );

  if (!approved.length) {
    els.approvedSummary.innerHTML =
      '<div class="empty-state">No one is approved yet. Staff can approve patients one by one after reviewing the fit reasons.</div>';
    els.messageChannel.textContent = "Text";
    els.messageTarget.textContent = "No patient selected";
    els.messageEditor.value = "";
    return;
  }

  els.approvedSummary.innerHTML = `
    <p><strong>Approved queue</strong></p>
    <div class="summary-row">
      ${approved
        .map(
          (candidate) =>
            `<span class="mini-chip approved">${candidate.name} - ${readableCandidateStatus(candidate)}</span>`
        )
        .join("")}
    </div>
  `;

  const candidate = currentMessageCandidate();
  if (!candidate) {
    els.messageChannel.textContent = "Text";
    els.messageTarget.textContent = "No patient selected";
    els.messageEditor.value = "";
    return;
  }

  els.messageChannel.textContent = candidate.preferredChannel;
  els.messageTarget.textContent = candidate.name;
  els.messageEditor.value = candidate.message;
}

function renderTimeline() {
  const steps = [
    {
      title: "Open slot created",
      copy: state.slot
        ? `${state.slot.appointmentType} with ${state.slot.provider} on ${humanSlotLabel(
            state.slot.slotStart,
            state.slot.urgency
          )}.`
        : "Staff logs the cancellation first.",
      state: state.slot ? "done" : "current",
    },
    {
      title: "Best-fit patients identified",
      copy: state.candidates.length
        ? `${state.candidates.filter((candidate) => candidate.approved).length} patient(s) reviewed as possible fits.`
        : "ChairFill highlights likely fits from the cancellation list.",
      state: state.candidates.length ? "done" : state.slot ? "current" : "pending",
    },
    {
      title: "First patient contacted",
      copy: state.contactedCandidateId
        ? `${findCandidate(state.contactedCandidateId).name} was offered the slot by ${
            findCandidate(state.contactedCandidateId).preferredChannel
          }.`
        : "Only one approved patient is contacted at a time.",
      state: state.contactedCandidateId ? "current" : state.candidates.length ? "pending" : "pending",
    },
    {
      title: "Waiting for response",
      copy: state.contactedCandidateId
        ? "Hold here until the patient replies yes or no."
        : state.acceptedCandidateId
        ? "Patient already responded."
        : "No outreach is in flight yet.",
      state: state.contactedCandidateId ? "current" : state.acceptedCandidateId ? "done" : "pending",
    },
    {
      title: "Staff confirms inside PMS",
      copy: state.acceptedCandidateId
        ? state.pmsConfirmed
          ? "Appointment confirmed in Eaglesoft or Dentrix."
          : "ChairFill does not finalize the appointment in Phase 1."
        : "If a patient accepts, staff still confirms the appointment inside the PMS.",
      state: state.pmsConfirmed ? "done" : state.acceptedCandidateId ? "current" : "pending",
    },
  ];

  const responseActions = state.contactedCandidateId
    ? `
      <div class="timeline-actions">
        <button class="secondary" onclick="simulateResponse(${state.contactedCandidateId}, 'yes')">Patient replied YES</button>
        <button class="ghost" onclick="simulateResponse(${state.contactedCandidateId}, 'no')">Patient replied NO</button>
      </div>
    `
    : "";

  els.timeline.innerHTML = steps
    .map((step, index) => {
      const className = step.state === "done" ? "is-done" : step.state === "current" ? "is-current" : "is-pending";
      const actions = index === 3 ? responseActions : "";
      return `
        <div class="timeline-item ${className}">
          <div class="timeline-dot"></div>
          <div>
            <strong>${step.title}</strong>
            <div class="timeline-copy">${step.copy}</div>
            ${actions}
          </div>
        </div>
      `;
    })
    .join("");
}

function renderHandoff() {
  if (!state.acceptedCandidateId) {
    els.handoff.innerHTML = `
      <div class="empty-state">
        When a patient accepts, this panel reminds staff to confirm the appointment inside
        Eaglesoft or Dentrix.
      </div>
    `;
    return;
  }

  const candidate = findCandidate(state.acceptedCandidateId);

  els.handoff.innerHTML = `
    <h3>Ready for staff confirmation in Eaglesoft or Dentrix</h3>
    <p>${candidate.name} accepted the opening for ${state.slot.appointmentType} with ${state.slot.provider}.</p>
    <p>ChairFill does not finalize the appointment in Phase 1. Staff must confirm the slot inside the PMS.</p>
    ${
      state.pmsConfirmed
        ? '<span class="mini-chip approved">Confirmed in PMS</span>'
        : '<button class="primary" onclick="confirmInPms()">Mark confirmed in PMS</button>'
    }
  `;
}

function renderLog() {
  if (!state.log.length) {
    els.eventLog.innerHTML =
      "<li>Office activity notes will collect here as staff moves through the workflow.</li>";
    return;
  }

  els.eventLog.innerHTML = state.log.map((item) => `<li>${item}</li>`).join("");
}

function renderTopStatus() {
  if (!state.slot) {
    els.slotStatusPill.className = "status-pill status-open";
    els.slotStatusPill.textContent = "Open slot not logged";
    els.slotSummary.textContent = "Staff logs the opening first. ChairFill helps with outreach after that.";
    return;
  }

  if (state.pmsConfirmed) {
    els.slotStatusPill.className = "status-pill status-filled";
    els.slotStatusPill.textContent = "Slot filled and confirmed";
    els.slotSummary.textContent = "Staff completed the final appointment confirmation inside the PMS.";
    return;
  }

  if (state.acceptedCandidateId) {
    els.slotStatusPill.className = "status-pill status-ready";
    els.slotStatusPill.textContent = "Ready for PMS confirmation";
    els.slotSummary.textContent = "A patient accepted. Staff still needs to finalize the appointment in Eaglesoft or Dentrix.";
    return;
  }

  if (state.contactedCandidateId) {
    els.slotStatusPill.className = "status-pill status-waiting";
    els.slotStatusPill.textContent = "Waiting for patient response";
    els.slotSummary.textContent = `${findCandidate(state.contactedCandidateId).name} has been contacted. No other patient is being messaged right now.`;
    return;
  }

  els.slotStatusPill.className = "status-pill status-open";
  els.slotStatusPill.textContent = "Open slot ready for outreach";
  els.slotSummary.textContent = "Staff can review fit reasons and approve the first patient to contact.";
}

function readableCandidateStatus(candidate) {
  if (candidate.status === "contacted") return "Contacted";
  if (candidate.status === "accepted") return "Accepted";
  if (candidate.status === "filled") return "Filled";
  if (candidate.status === "declined") return "Declined";
  return candidate.approved ? "Approved" : "Review only";
}

function findCandidate(id) {
  return state.candidates.find((candidate) => candidate.id === id);
}

window.toggleApproval = toggleApproval;
window.simulateResponse = simulateResponse;
window.confirmInPms = confirmInPms;

render();
