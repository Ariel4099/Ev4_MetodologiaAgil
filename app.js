const MAX_STUDENTS_PER_CLINIC = 4;
const WEEKDAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
let currentRole = "estudiante";

function getWeekdayFromDate(dateStr) {
  if (!dateStr) return "";
  const parsed = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return "";
  return WEEKDAYS[parsed.getDay()];
}

let clinics = [
  {
    id: "CLN-01",
    subject: "Clínica de Modelamiento de Base de Datos",
    teacher: "Prof. Carla Rojas",
    day: getWeekdayFromDate("2026-12-01"),
    date: "2026-12-01",
    startTime: "15:30",
    endTime: "16:15",
    time: "15:30 - 16:15",
    mode: "Online",
    location: "Microsoft Teams",
    maxCapacity: MAX_STUDENTS_PER_CLINIC
  },
  {
    id: "CLN-02",
    subject: "Clínica de Metodología Ágil",
    teacher: "Prof. Diego Morales",
    day: getWeekdayFromDate("2026-12-02"),
    date: "2026-12-02",
    startTime: "17:00",
    endTime: "17:45",
    time: "17:00 - 17:45",
    mode: "Presencial",
    location: "Sala B-204",
    maxCapacity: MAX_STUDENTS_PER_CLINIC
  },
  {
    id: "CLN-03",
    subject: "Clínica de Programación Web y APIs",
    teacher: "Prof. Fernanda Soto",
    day: getWeekdayFromDate("2026-12-03"),
    date: "2026-12-03",
    startTime: "14:00",
    endTime: "14:45",
    time: "14:00 - 14:45",
    mode: "Presencial",
    location: "Laboratorio de Informática 1",
    maxCapacity: MAX_STUDENTS_PER_CLINIC
  },
  {
    id: "CLN-04",
    subject: "Clínica de Álgebra y Funciones",
    teacher: "Prof. Marcelo Vega",
    day: getWeekdayFromDate("2026-12-04"),
    date: "2026-12-04",
    startTime: "11:00",
    endTime: "11:45",
    time: "11:00 - 11:45",
    mode: "Presencial",
    location: "Sala A-102",
    maxCapacity: MAX_STUDENTS_PER_CLINIC
  }
];

let bookings = [
  {
    bookingId: "INS-101",
    clinicId: "CLN-04",
    studentName: "Exequiel Amestica",
    studentEmail: "exequiel.amestica@inacapmail.cl",
    topic: "Revisión de matrices y funciones",
    attended: false
  },
  {
    bookingId: "INS-102",
    clinicId: "CLN-04",
    studentName: "Bayron Muñoz",
    studentEmail: "bayron.munoz@inacapmail.cl",
    topic: "Ejercicios de funciones lineales",
    attended: true
  }
];

let studentNotifications = [
  {
    id: "NOT-01",
    title: "Bienvenido al Portal de Clínicas INACAP",
    detail: "Puedes inscribirte en cualquier clínica con cupos disponibles (máximo 4 estudiantes por bloque).",
    time: "Hoy · 09:00"
  }
];

let teacherHistory = [
  {
    id: "HIS-01",
    action: "Publicación inicial de clínicas",
    detail: "Se habilitaron 4 bloques de clínicas con salas/laboratorios y enlaces asignados (máx. 4 estudiantes).",
    time: "Hoy · 08:30"
  }
];

let nextClinicNum = 5;
let nextBookingNum = 103;

const roleSelect = document.getElementById("roleSelect");
const studentNav = document.getElementById("studentNav");
const teacherNav = document.getElementById("teacherNav");

const slotsTableBody = document.getElementById("slotsTableBody");
const teacherSlotsBody = document.getElementById("teacherSlotsBody");
const reservationsContainer = document.getElementById("reservationsContainer");
const notificationsList = document.getElementById("notificationsList");
const teacherBookingsContainer = document.getElementById("teacherBookingsContainer");
const teacherHistoryContainer = document.getElementById("teacherHistoryContainer");

const filterInput = document.getElementById("filterInput");
const modeFilter = document.getElementById("modeFilter");
const dayFilter = document.getElementById("dayFilter");
const toastEl = document.getElementById("toast");

const slotModeSelect = document.getElementById("slotMode");
const roomFieldGroup = document.getElementById("roomFieldGroup");
const platformFieldGroup = document.getElementById("platformFieldGroup");

const modal = document.getElementById("bookingModal");
const bookingForm = document.getElementById("bookingForm");
const slotForm = document.getElementById("slotForm");

function nowLabel() {
  return new Date().toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" });
}

function formatTimeRange(startTime, endTime) {
  return `${startTime} - ${endTime}`;
}

function showToast(message) {
  toastEl.textContent = `Aviso del sistema: ${message}`;
  toastEl.classList.remove("hidden");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    toastEl.classList.add("hidden");
  }, 4800);
}

function addNotification(title, detail) {
  studentNotifications.unshift({
    id: `NOT-0${studentNotifications.length + 1}`,
    title,
    detail,
    time: `Hoy · ${nowLabel()}`
  });
}

function addTeacherLog(action, detail) {
  teacherHistory.unshift({
    id: `HIS-0${teacherHistory.length + 1}`,
    action,
    detail,
    time: `Hoy · ${nowLabel()}`
  });
}

function getEnrolledCount(clinicId) {
  return bookings.filter(b => b.clinicId === clinicId).length;
}

function hasFreeSeat(clinic) {
  return getEnrolledCount(clinic.id) < clinic.maxCapacity;
}

function syncModeFields() {
  const isPresencial = slotModeSelect.value === "Presencial";
  roomFieldGroup.classList.toggle("hidden", !isPresencial);
  platformFieldGroup.classList.toggle("hidden", isPresencial);
}

function rangesOverlap(startA, endA, startB, endB) {
  return startA < endB && endA > startB;
}

function hasRoomConflict(payload, ignoreClinicId = "") {
  if (payload.mode !== "Presencial") return false;
  return clinics.some(c =>
    c.id !== ignoreClinicId &&
    c.mode === "Presencial" &&
    c.location.toLowerCase() === payload.location.toLowerCase() &&
    c.date === payload.date &&
    rangesOverlap(payload.startTime, payload.endTime, c.startTime, c.endTime)
  );
}

function updateKpis() {
  const openClinics = clinics.filter(c => hasFreeSeat(c)).length;
  const freeSeatsTotal = clinics.reduce((acc, c) => {
    return acc + Math.max(0, c.maxCapacity - getEnrolledCount(c.id));
  }, 0);

  document.getElementById("kpiAvailable").textContent = openClinics;
  document.getElementById("kpiReserved").textContent = bookings.length;
  document.getElementById("kpiFreeSeats").textContent = freeSeatsTotal;
}

function renderModeCell(clinic) {
  const badgeCls = clinic.mode === "Presencial" ? "badge-info" : "badge-online";
  return `<span class="badge ${badgeCls}">${clinic.mode}</span> · ${clinic.location}`;
}

function renderAvailableClinics() {
  const q = filterInput.value.trim().toLowerCase();
  const mode = modeFilter.value;
  const day = dayFilter.value;

  const filtered = clinics.filter(c => {
    const matchesQuery =
      c.id.toLowerCase().includes(q) ||
      c.subject.toLowerCase().includes(q) ||
      c.teacher.toLowerCase().includes(q) ||
      c.location.toLowerCase().includes(q);
    const matchesMode = mode === "ALL" || c.mode === mode;
    const matchesDay = day === "ALL" || c.day === day;
    return matchesQuery && matchesMode && matchesDay;
  });

  slotsTableBody.innerHTML = filtered.map(c => {
    const enrolled = getEnrolledCount(c.id);
    const isOpen = enrolled < c.maxCapacity;
    const statusLabel = isOpen ? "Cupos disponibles" : "Completa (4/4)";
    const actionHtml = currentRole === "estudiante"
      ? (isOpen
          ? `<button class="btn btn-primary" onclick="openBookingModal('${c.id}')">Inscribirse</button>`
          : `<span class="muted">Sin cupos</span>`)
      : `<span class="muted">Solo lectura</span>`;

    return `
      <tr>
        <td>${c.id}</td>
        <td><strong>${c.subject}</strong></td>
        <td>${c.teacher}</td>
        <td>${c.day} · ${c.date}</td>
        <td>${c.time}</td>
        <td>${renderModeCell(c)}</td>
        <td><strong>${enrolled} / ${c.maxCapacity}</strong></td>
        <td><span class="badge ${isOpen ? "badge-ok" : "badge-busy"}">${statusLabel}</span></td>
        <td>${actionHtml}</td>
      </tr>
    `;
  }).join("");
}

function renderStudentBookings() {
  if (bookings.length === 0) {
    reservationsContainer.innerHTML = `<p class="muted">Aún no tienes clínicas inscritas.</p>`;
    return;
  }

  reservationsContainer.innerHTML = bookings.map(b => {
    const clinic = clinics.find(c => c.id === b.clinicId);
    const enrolled = clinic ? getEnrolledCount(clinic.id) : 0;
    return `
      <div class="booking-card">
        <div>
          <strong>${b.bookingId} · ${clinic ? clinic.subject : "Clínica"}</strong>
          <div class="booking-meta">
            Docente: ${clinic ? clinic.teacher : "-"} | Horario: ${clinic ? `${clinic.day} ${clinic.date} (${clinic.time})` : "-"}<br />
            Modalidad: ${clinic ? `${clinic.mode} (${clinic.location})` : "-"} | Cupos: ${enrolled}/${MAX_STUDENTS_PER_CLINIC}<br />
            Estudiante: ${b.studentName} (${b.studentEmail}) · Tema: <em>${b.topic}</em>
          </div>
        </div>
        <div class="form-actions">
          <button class="btn btn-secondary" onclick="openRescheduleModal('${b.bookingId}')">Cambiar clínica</button>
          <button class="btn btn-danger" onclick="cancelBooking('${b.bookingId}')">Cancelar</button>
        </div>
      </div>
    `;
  }).join("");
}

function renderNotifications() {
  notificationsList.innerHTML = studentNotifications.map(n => `
    <div class="booking-card">
      <div>
        <strong>${n.title}</strong>
        <div class="booking-meta">${n.detail}</div>
      </div>
      <span class="badge badge-info">${n.time}</span>
    </div>
  `).join("");
}

function renderTeacherClinics() {
  teacherSlotsBody.innerHTML = clinics.map(c => {
    const enrolled = getEnrolledCount(c.id);
    const isOpen = enrolled < c.maxCapacity;
    return `
      <tr>
        <td>${c.id}</td>
        <td>${c.subject}</td>
        <td>${c.teacher}</td>
        <td>${c.day} · ${c.date}</td>
        <td>${c.time}</td>
        <td>${renderModeCell(c)}</td>
        <td><strong>${enrolled} / ${c.maxCapacity}</strong></td>
        <td><span class="badge ${isOpen ? "badge-ok" : "badge-busy"}">${isOpen ? "Disponible" : "Completa"}</span></td>
        <td>
          <button class="btn btn-secondary" onclick="editClinic('${c.id}')">Editar</button>
          <button class="btn btn-danger" onclick="deleteClinic('${c.id}')">Eliminar</button>
        </td>
      </tr>
    `;
  }).join("");
}

function renderTeacherBookings() {
  if (bookings.length === 0) {
    teacherBookingsContainer.innerHTML = `<p class="muted">No hay estudiantes inscritos actualmente.</p>`;
    return;
  }

  teacherBookingsContainer.innerHTML = bookings.map(b => {
    const clinic = clinics.find(c => c.id === b.clinicId);
    return `
      <div class="booking-card">
        <div>
          <strong>${b.bookingId} · ${clinic ? clinic.subject : "Clínica"} (${clinic ? clinic.id : ""})</strong>
          <div class="booking-meta">
            Docente: ${clinic ? clinic.teacher : "-"} | Horario: ${clinic ? `${clinic.day} ${clinic.date} (${clinic.time})` : "-"}<br />
            Espacio: ${clinic ? `${clinic.mode} · ${clinic.location}` : "-"}<br />
            Estudiante: ${b.studentName} (${b.studentEmail}) · Consulta: <em>${b.topic}</em>
          </div>
        </div>
        <div class="form-actions">
          <span class="badge ${b.attended ? "badge-ok" : "badge-info"}">
            ${b.attended ? "Asistió" : "Pendiente"}
          </span>
          <button class="btn btn-secondary" onclick="toggleAttendance('${b.bookingId}')">
            ${b.attended ? "Desmarcar" : "Marcar asistencia"}
          </button>
        </div>
      </div>
    `;
  }).join("");
}

function renderTeacherHistory() {
  teacherHistoryContainer.innerHTML = teacherHistory.map(h => `
    <div class="booking-card">
      <div>
        <strong>${h.action}</strong>
        <div class="booking-meta">${h.detail}</div>
      </div>
      <span class="badge badge-info">${h.time}</span>
    </div>
  `).join("");
}

function refreshAll() {
  updateKpis();
  renderAvailableClinics();
  renderStudentBookings();
  renderNotifications();
  renderTeacherClinics();
  renderTeacherBookings();
  renderTeacherHistory();
}

// Acciones de Estudiante
function openBookingModal(clinicId, reschedulingId = "") {
  if (currentRole !== "estudiante") return;

  const clinic = clinics.find(c => c.id === clinicId);
  if (!clinic || !hasFreeSeat(clinic)) {
    showToast("Esa clínica ya alcanzó el máximo de 4 estudiantes.");
    return;
  }

  document.getElementById("targetSlotId").value = clinicId;
  document.getElementById("reschedulingBookingId").value = reschedulingId;
  document.getElementById("modalTitle").textContent = reschedulingId
    ? "Cambiar de clínica"
    : "Confirmar inscripción a clínica";
  document.getElementById("modalSubtitle").textContent =
    `${clinic.subject} · ${clinic.mode} (${clinic.location}) — ${clinic.day} ${clinic.date} (${clinic.time})`;

  modal.classList.remove("hidden");
}

function openRescheduleModal(bookingId) {
  if (currentRole !== "estudiante") return;
  const booking = bookings.find(b => b.bookingId === bookingId);
  if (!booking) return;

  const alternativeClinic = clinics.find(c => c.id !== booking.clinicId && hasFreeSeat(c));
  if (!alternativeClinic) {
    showToast("No hay otras clínicas con cupos disponibles en este momento.");
    return;
  }

  document.getElementById("studentName").value = booking.studentName;
  document.getElementById("studentEmail").value = booking.studentEmail;
  document.getElementById("topicNote").value = booking.topic;

  openBookingModal(alternativeClinic.id, booking.bookingId);
}

function cancelBooking(bookingId) {
  if (currentRole !== "estudiante") return;
  const idx = bookings.findIndex(b => b.bookingId === bookingId);
  if (idx === -1) return;

  const [removed] = bookings.splice(idx, 1);
  const clinic = clinics.find(c => c.id === removed.clinicId);
  addNotification(
    `Inscripción cancelada (${bookingId})`,
    `Cancelaste tu participación en ${clinic ? clinic.subject : removed.clinicId}. El cupo quedó liberado.`
  );
  addTeacherLog(
    `Cupo liberado en ${removed.clinicId}`,
    `${removed.studentName} canceló su inscripción (${bookingId}).`
  );
  refreshAll();
  showToast(`Inscripción ${bookingId} cancelada.`);
}

bookingForm.addEventListener("submit", e => {
  e.preventDefault();
  if (currentRole !== "estudiante") return;

  const clinicId = document.getElementById("targetSlotId").value;
  const reschedulingId = document.getElementById("reschedulingBookingId").value;
  const clinic = clinics.find(c => c.id === clinicId);

  if (!clinic || !hasFreeSeat(clinic)) {
    alert("La clínica alcanzó el límite de 4 estudiantes. Actualizando cupos...");
    modal.classList.add("hidden");
    refreshAll();
    return;
  }

  const studentName = document.getElementById("studentName").value.trim();
  const studentEmail = document.getElementById("studentEmail").value.trim();
  const topic = document.getElementById("topicNote").value.trim();

  const duplicateInClinic = bookings.some(
    b => b.clinicId === clinic.id &&
         b.studentEmail.toLowerCase() === studentEmail.toLowerCase() &&
         b.bookingId !== reschedulingId
  );
  if (duplicateInClinic) {
    showToast("Ya estás inscrito en esta clínica con ese correo.");
    return;
  }

  if (reschedulingId) {
    const oldBooking = bookings.find(b => b.bookingId === reschedulingId);
    if (oldBooking) {
      oldBooking.clinicId = clinic.id;
      oldBooking.studentName = studentName;
      oldBooking.studentEmail = studentEmail;
      oldBooking.topic = topic;
    }
    addNotification(
      `Cambio de clínica confirmado (${reschedulingId})`,
      `Nueva clínica: ${clinic.subject} · ${clinic.mode} (${clinic.location}) · ${clinic.day} ${clinic.date} (${clinic.time}).`
    );
    addTeacherLog(
      `Reprogramación de estudiante (${reschedulingId})`,
      `${studentName} se cambió a ${clinic.subject} (${clinic.id}).`
    );
    modal.classList.add("hidden");
    refreshAll();
    showToast(`Inscripción ${reschedulingId} cambiada a ${clinic.subject}.`);
    return;
  }

  const bookingCode = `INS-${nextBookingNum++}`;
  bookings.push({
    bookingId: bookingCode,
    clinicId: clinic.id,
    studentName,
    studentEmail,
    topic,
    attended: false
  });

  addNotification(
    `Inscripción confirmada (${bookingCode})`,
    `${clinic.subject} · ${clinic.mode} (${clinic.location}) · ${clinic.day} ${clinic.date} (${clinic.time}).`
  );
  addTeacherLog(
    `Nueva inscripción en ${clinic.id}`,
    `${studentName} reservó cupo (${getEnrolledCount(clinic.id)}/${clinic.maxCapacity}) en ${clinic.subject}.`
  );

  modal.classList.add("hidden");
  refreshAll();
  showToast(`Inscripción ${bookingCode} confirmada (${getEnrolledCount(clinic.id)}/${clinic.maxCapacity} cupos).`);
});

document.getElementById("closeModalBtn").addEventListener("click", () => {
  modal.classList.add("hidden");
});

// Acciones exclusivas de Docente
slotForm.addEventListener("submit", e => {
  e.preventDefault();
  if (currentRole !== "docente") return;

  const editId = document.getElementById("editingSlotId").value;
  const date = document.getElementById("slotDate").value;
  const day = getWeekdayFromDate(date);
  const startTime = document.getElementById("slotStartTime").value;
  const endTime = document.getElementById("slotEndTime").value;

  if (!date || !day) {
    showToast("Selecciona una fecha válida.");
    return;
  }

  if (!startTime || !endTime || endTime <= startTime) {
    showToast("La hora de término debe ser posterior a la hora de inicio.");
    return;
  }

  const mode = slotModeSelect.value;
  const location = mode === "Presencial"
    ? document.getElementById("slotRoom").value
    : document.getElementById("slotPlatform").value;

  const payload = {
    subject: document.getElementById("slotSubject").value.trim(),
    teacher: document.getElementById("slotTeacher").value.trim(),
    day,
    date,
    startTime,
    endTime,
    time: formatTimeRange(startTime, endTime),
    mode,
    location
  };

  if (hasRoomConflict(payload, editId)) {
    showToast(`Choque de espacio: "${payload.location}" ya tiene una clínica presencial el ${payload.day} ${payload.date} que cruza con ${payload.time}. Elige otra sala o cambia el horario.`);
    return;
  }

  if (editId) {
    const existing = clinics.find(c => c.id === editId);
    if (existing) Object.assign(existing, payload);
    addTeacherLog(
      `Clínica modificada (${editId})`,
      `${payload.subject} · ${payload.mode} (${payload.location}) · ${payload.day} ${payload.date} (${payload.time}).`
    );
    addNotification(
      `Actualización de clínica (${editId})`,
      `La clínica ${payload.subject} ahora es ${payload.mode} en ${payload.location} (${payload.day} ${payload.date} · ${payload.time}).`
    );
    showToast(`Clínica ${editId} modificada.`);
    resetSlotForm();
  } else {
    const newId = `CLN-0${nextClinicNum++}`;
    clinics.push({ id: newId, ...payload, maxCapacity: MAX_STUDENTS_PER_CLINIC });
    addTeacherLog(
      `Nueva clínica publicada (${newId})`,
      `${payload.subject} · ${payload.mode} (${payload.location}) · ${payload.day} ${payload.date} (${payload.time}).`
    );
    showToast(`Nueva clínica ${newId} creada para el ${payload.day} ${payload.date} en ${payload.location}.`);
    slotForm.reset();
    document.getElementById("slotTeacher").value = "Prof. Carla Rojas";
    document.getElementById("slotDate").value = "2026-12-02";
    document.getElementById("slotStartTime").value = "16:00";
    document.getElementById("slotEndTime").value = "16:45";
    syncModeFields();
  }

  refreshAll();
});

function editClinic(clinicId) {
  if (currentRole !== "docente") return;
  const clinic = clinics.find(c => c.id === clinicId);
  if (!clinic) return;

  document.getElementById("editingSlotId").value = clinic.id;
  document.getElementById("slotSubject").value = clinic.subject;
  document.getElementById("slotTeacher").value = clinic.teacher;
  document.getElementById("slotDate").value = clinic.date;
  document.getElementById("slotStartTime").value = clinic.startTime;
  document.getElementById("slotEndTime").value = clinic.endTime;
  slotModeSelect.value = clinic.mode;
  syncModeFields();

  if (clinic.mode === "Presencial") {
    document.getElementById("slotRoom").value = clinic.location;
  } else {
    document.getElementById("slotPlatform").value = clinic.location;
  }

  document.getElementById("slotFormTitle").textContent = `Editando clínica ${clinic.id}`;
  document.getElementById("cancelEditBtn").classList.remove("hidden");
}

function deleteClinic(clinicId) {
  if (currentRole !== "docente") return;
  const enrolled = getEnrolledCount(clinicId);
  if (enrolled > 0) {
    showToast(`No se puede eliminar ${clinicId} porque tiene ${enrolled} estudiante(s) inscrito(s).`);
    return;
  }

  const target = clinics.find(c => c.id === clinicId);
  clinics = clinics.filter(c => c.id !== clinicId);
  addTeacherLog(
    `Clínica eliminada (${clinicId})`,
    `Se retiró ${target ? target.subject : clinicId} de la oferta disponible.`
  );
  refreshAll();
  showToast(`Clínica ${clinicId} eliminada.`);
}

function toggleAttendance(bookingId) {
  if (currentRole !== "docente") return;
  const booking = bookings.find(b => b.bookingId === bookingId);
  if (!booking) return;

  booking.attended = !booking.attended;
  addTeacherLog(
    `Asistencia actualizada (${booking.bookingId})`,
    `${booking.studentName} marcado como "${booking.attended ? "Asistió" : "Pendiente"}".`
  );
  refreshAll();
}

function resetSlotForm() {
  document.getElementById("editingSlotId").value = "";
  document.getElementById("slotFormTitle").textContent = "Agregar nueva clínica";
  document.getElementById("cancelEditBtn").classList.add("hidden");
  slotForm.reset();
  document.getElementById("slotTeacher").value = "Prof. Carla Rojas";
  document.getElementById("slotDate").value = "2026-12-02";
  document.getElementById("slotStartTime").value = "16:00";
  document.getElementById("slotEndTime").value = "16:45";
  syncModeFields();
}

slotModeSelect.addEventListener("change", syncModeFields);
document.getElementById("cancelEditBtn").addEventListener("click", resetSlotForm);

// Navegación por menú activo
function activateView(viewName) {
  const activeNav = currentRole === "estudiante" ? studentNav : teacherNav;
  activeNav.querySelectorAll("button").forEach(b => {
    b.classList.toggle("active", b.dataset.view === viewName);
  });

  document.querySelectorAll(".view-section").forEach(sec => sec.classList.remove("active"));
  const targetSec = document.getElementById(`view-${viewName}`);
  if (targetSec) targetSec.classList.add("active");
}

studentNav.querySelectorAll("button").forEach(btn => {
  btn.addEventListener("click", () => activateView(btn.dataset.view));
});

teacherNav.querySelectorAll("button").forEach(btn => {
  btn.addEventListener("click", () => activateView(btn.dataset.view));
});

function applyRole(role) {
  currentRole = role;
  const isTeacher = role === "docente";

  studentNav.classList.toggle("hidden", isTeacher);
  teacherNav.classList.toggle("hidden", !isTeacher);

  document.getElementById("sessionInfo").innerHTML =
    `Perfil activo: <strong>${isTeacher ? "Docente" : "Estudiante"}</strong>`;
  document.getElementById("activeUserLabel").textContent =
    isTeacher ? "Prof. Carla Rojas" : "Ariel Carrasco";
  document.getElementById("avatarText").textContent = isTeacher ? "PR" : "ES";

  const roleTag = document.getElementById("roleTag");
  roleTag.textContent = isTeacher ? "DOCENTE" : "ESTUDIANTE";
  roleTag.className = `role-tag ${isTeacher ? "role-teacher" : "role-student"}`;

  modal.classList.add("hidden");
  resetSlotForm();
  refreshAll();
  activateView(isTeacher ? "horarios-docente" : "disponibles");
}

roleSelect.addEventListener("change", e => applyRole(e.target.value));
filterInput.addEventListener("input", renderAvailableClinics);
modeFilter.addEventListener("change", renderAvailableClinics);
dayFilter.addEventListener("change", renderAvailableClinics);

syncModeFields();
applyRole("estudiante");