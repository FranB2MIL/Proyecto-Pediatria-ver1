import { useState, useEffect } from 'react';
import styles from './AdminView.module.css';
import { useAuth } from '../hooks/useAuth';
import { usePatientAppointments } from '../hooks/usePatientAppointments';
import TopBar from '../components/topBar/TopBar';
import DoctorList from '../components/doctorList/DoctorList';
import DoctorCard from '../components/doctorCard/DoctorCard';
import AdminPatientList from '../components/adminPatientList/AdminPatientList';
import AdminPatientCard from '../components/adminPatientCard/AdminPatientCard';
import { updateDoctor, deactivateDoctor, reactivateDoctor } from '../services/doctorService';
import {
  getAdminPatients,
  assignPatientToDoctor,
  removePatientFromDoctor,
  updateAdminPatient,
  deleteAdminPatient,
  createAdminPatient
} from '../services/adminService';

function AdminView() {
  const [tab, setTab] = useState('doctors'); 
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [updatedDoctor, setUpdatedDoctor] = useState(null);
  const [patients, setPatients] = useState([]);
  const [patientsLoading, setPatientsLoading] = useState(true);
  const [patientsError, setPatientsError] = useState(null);
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const { user } = useAuth();

  const loadPatients = async () => {
    try {
      setPatientsError(null);
      const data = await getAdminPatients();
      setPatients(data || []);
      return data || [];
    } catch (err) {
      setPatientsError(err.message);
    } finally {
      setPatientsLoading(false);
    }
  };

  useEffect(() => {
    loadPatients();
  }, []);

  const selectedPatient = patients.find((p) => p.id === selectedPatientId) ?? null;

  const {
    appointments,
    loading: appointmentsLoading,
    error: appointmentsError,
    reload: reloadAppointments,
    bookAppointment,
    cancelAppointment,
  } = usePatientAppointments(selectedPatientId);

  // Crea el paciente y lo deja seleccionado. Si falla, el error sube al modal.
  const handleCreatePatient = async (formData) => {
    const created = await createAdminPatient(formData);
    const list = await loadPatients();
    const newPatient = list?.find((p) => p.email === created?.email);
    if (newPatient) setSelectedPatientId(newPatient.id);
  };

  const handleUpdatePatient = async (patientId, data) => {
    await updateAdminPatient(patientId, data);
    await loadPatients(); 
  };

  const handleUpdateDoctor = async (id, formData) => {
    const updated = await updateDoctor(id, formData);
    const fullUpdatedDoctor = {
      ...selectedDoctor,
      ...formData,
      ...(updated || {}),
    };
    setSelectedDoctor(fullUpdatedDoctor);
    setUpdatedDoctor(fullUpdatedDoctor);
  };

  const handleAssignPatient = async (doctorId, patientId) => {
    await assignPatientToDoctor(doctorId, patientId);
    await loadPatients();
  };

  const handleRemovePatient = async (doctorId, patientId) => {
    await removePatientFromDoctor(doctorId, patientId);
    await loadPatients();
  };

  // usePatientAppointments solo recarga al cambiar de paciente: la baja de un médico
  // cancela turnos en el back, así que se pide de nuevo a mano.
  // Si el refresco falla no es un error de la acción: la lista queda como estaba.
  const reloadSelectedAppointments = async () => {
    try {
      await reloadAppointments();
    } catch {
      // Sin manejo: se ve actualizado al volver a seleccionar al paciente
    }
  };

  const refreshAfterDoctorChange = async () => {
    await loadPatients();
    if (selectedPatientId) await reloadSelectedAppointments();
  };

  // Actualiza la card y la lista de médicos sin recargar
  const applyDoctorStatus = (isActive) => {
    const updated = { ...selectedDoctor, isActive };
    setSelectedDoctor(updated);
    setUpdatedDoctor(updated);
  };

  const handleDeactivateDoctor = async (id) => {
    await deactivateDoctor(id);
    applyDoctorStatus(false);
    await refreshAfterDoctorChange();
  };

  const handleReactivateDoctor = async (id) => {
    await reactivateDoctor(id);
    applyDoctorStatus(true);
    await refreshAfterDoctorChange();
  };

  // Reactivado desde "Agregar Doctor" (POST /Doctor devolvió 200)
  const handleDoctorReactivated = async (doctor) => {
    if (selectedDoctor && doctor?.id === selectedDoctor.id) {
      setSelectedDoctor({ ...selectedDoctor, isActive: true });
    }
    await refreshAfterDoctorChange();
  };

  const handleDeletePatient = async (patientId) => {
    await deleteAdminPatient(patientId);
    setSelectedPatientId(null);
    // Misma cuenta (un solo Id): si era el médico seleccionado, ya no existe
    if (selectedDoctor?.id === patientId) setSelectedDoctor(null);
    await loadPatients();
    if (selectedPatientId && selectedPatientId !== patientId) await reloadSelectedAppointments();
  };

  return (
    <div className={styles.page}>
      <TopBar name={user?.name} />

      <div className={styles.tabs}>
        <button
          type="button"
          className={`${styles.tab} ${tab === 'doctors' ? styles.tabActive : ''}`}
          onClick={() => setTab('doctors')}
        >
          Médicos
        </button>
        <button
          type="button"
          className={`${styles.tab} ${tab === 'patients' ? styles.tabActive : ''}`}
          onClick={() => setTab('patients')}
        >
          Pacientes
        </button>
      </div>

      <div className={styles.pageContainer}>
        {tab === 'doctors' ? (
          <>
            <DoctorList
              onSelectDoctor={setSelectedDoctor}
              updatedDoctor={updatedDoctor}
              onDoctorReactivated={handleDoctorReactivated}
            />

            <div className={styles.infoColumn}>
              {selectedDoctor ? (
                <div className={styles.cardSection}>
                  <DoctorCard
                    {...selectedDoctor}
                    onUpdateDoctor={handleUpdateDoctor}
                    allPatients={patients}
                    onAssignPatient={handleAssignPatient}
                    onRemovePatient={handleRemovePatient}
                    onDeactivateDoctor={handleDeactivateDoctor}
                    onReactivateDoctor={handleReactivateDoctor}
                  />
                </div>
              ) : (
                <p className={styles.emptyMessage}>
                  Seleccioná un médico de la lista para ver su información
                </p>
              )}
            </div>
          </>
        ) : (
          <>
            <AdminPatientList
              patients={patients}
              loading={patientsLoading}
              error={patientsError}
              onSelectPatient={(patient) => setSelectedPatientId(patient.id)}
              onCreatePatient={handleCreatePatient}
            />

            <div className={styles.infoColumn}>
              {selectedPatient ? (
                <div className={styles.cardSection}>
                  <AdminPatientCard
                    key={selectedPatient.id}
                    patient={selectedPatient}
                    appointments={appointments}
                    appointmentsLoading={appointmentsLoading}
                    appointmentsError={appointmentsError}
                    onUpdatePatient={handleUpdatePatient}
                    onCancelAppointment={cancelAppointment}
                    onReloadAppointments={reloadAppointments}
                    onBookAppointment={bookAppointment}
                    onDeletePatient={handleDeletePatient}
                  />
                </div>
              ) : (
                <p className={styles.emptyMessage}>
                  Seleccioná un paciente de la lista para ver sus datos y turnos
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default AdminView;