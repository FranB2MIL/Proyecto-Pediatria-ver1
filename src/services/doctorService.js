import { apiFetch } from './apiClient';

export async function getAllDoctors() {
  return apiFetch('/Doctor');
}


// 201 = creado; 200 = se reactivó un médico dado de baja con ese mail
export const createDoctor = async (doctorData) => {
  const { status, data } = await apiFetch('/Doctor', {
    method: 'POST',
    body: JSON.stringify(doctorData),
    withStatus: true,
  })
  return { reactivated: status === 200, doctor: data }
}

export const updateDoctor = async (id, doctorData) => {
  return await apiFetch(`/Doctor/${id}`, {
    method: 'PUT',
    body: JSON.stringify(doctorData)
  })
}

// Baja del rol médico: cancela sus turnos futuros, sigue como paciente
export async function deactivateDoctor(id) {
  return apiFetch(`/Doctor/${id}`, { method: 'DELETE' });
}

export async function reactivateDoctor(id) {
  return apiFetch(`/Doctor/${id}/reactivate`, { method: 'POST' });
}
