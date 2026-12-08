import { apiFetch } from './apiClient'; 


export async function getAdminPatients() {
  return await apiFetch('/admin/patients');
}


export async function assignPatientToDoctor(doctorId, patientId) {
  return await apiFetch(`/admin/doctors/${doctorId}/patients/${patientId}`, {
    method: 'POST',
  });
}


export async function removePatientFromDoctor(doctorId, patientId) {
  return await apiFetch(`/admin/doctors/${doctorId}/patients/${patientId}`, {
    method: 'DELETE',
  });
}

const withDoctorName = (item) => ({
  ...item,
  doctorName: [item.doctorFirstName, item.doctorLastName].filter(Boolean).join(' '),
});

export async function getAdminPatient(patientId) {
  return await apiFetch(`/admin/patients/${patientId}`);
}

export async function updateAdminPatient(patientId, data) {
  return await apiFetch(`/admin/patients/${patientId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

// Baja de la cuenta entera (si es médico, también deja de serlo)
export async function deleteAdminPatient(patientId) {
  return await apiFetch(`/admin/patients/${patientId}`, {
    method: 'DELETE',
  });
}

export async function getPatientAppointments(patientId) {
  const appointments = await apiFetch(`/admin/patients/${patientId}/appointments`);
  return appointments.map(withDoctorName);
}

export async function getPatientAvailableSlots(patientId, doctorId, from, to) {
  return await apiFetch(
    `/admin/patients/${patientId}/doctors/${doctorId}/available-slots?from=${from}&to=${to}`
  );
}

export async function bookPatientAppointment(patientId, { doctorId, date, startTime }) {
  const created = await apiFetch(`/admin/patients/${patientId}/appointments`, {
    method: 'POST',
    body: JSON.stringify({ doctorId, date, startTime }),
  });
  return withDoctorName(created);
}

export async function cancelPatientAppointment(patientId, appointmentId) {
  return await apiFetch(`/admin/patients/${patientId}/appointments/${appointmentId}/cancel`, {
    method: 'PUT',
  });
}