import { useState } from 'react';
import { getAvatarVariant } from '../../utils/patientFormat';
import EditDoctorModal from '../../modal/EditDoctorModal';
import AssignPatientModal from '../../modal/AssignPatientModal';
import PatientConfirmModal from '../../modal/PatientConfirmModal';
import styles from './DoctorCard.module.css';

const AVATAR_CLASSES = {
  green: styles.avatarGreen,
  red: styles.avatarRed,
  amber: styles.avatarAmber,
};


const DoctorCard = ({
  id,
  firstName,
  lastName,
  email,
  isActive,
  onUpdateDoctor,
  allPatients = [],
  onAssignPatient,
  onRemovePatient,
  onDeactivateDoctor,
  onReactivateDoctor,
}) => {

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [isConfirmingDeactivate, setIsConfirmingDeactivate] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState(null);

  const fullName = `${firstName} ${lastName}`;
  const initial = firstName?.charAt(0).toUpperCase();
  const avatarClass = AVATAR_CLASSES[getAvatarVariant(fullName)];
  const inactive = isActive === false;

  const facts = [
    { label: 'Correo', value: email },
    { label: 'Rol', value: inactive ? 'Médico (dado de baja)' : 'Médico' },
  ];

  
  const assignedPatients = allPatients.filter((p) =>
    p.doctors?.some((doc) => doc.id === id)
  );


const availablePatients = allPatients.filter(
  (p) => p.id !== id && !p.doctors?.some((doc) => doc.id === id)
);

  const handleEdit = async (formData) => {
    try {
      setActionError(null);
      await onUpdateDoctor(id, formData);
      setIsEditModalOpen(false);
    } catch (err) {
      setActionError(`No se pudo actualizar: ${err.message}`);
    }
  };

  const handleRemove = async (patientId) => {
    try {
      setActionError(null);
      await onRemovePatient(id, patientId);
    } catch (err) {
      setActionError(`No se pudo quitar la asignación: ${err.message}`);
    }
  };

  const handleAssign = async (patientId) => {
    await onAssignPatient(id, patientId);
  };

  // Si falla, se cierra la confirmación y el error se muestra en la card
  const handleConfirmDeactivate = async () => {
    setSubmitting(true);
    setActionError(null);
    try {
      await onDeactivateDoctor(id);
    } catch (err) {
      setActionError(`No se pudo dar de baja: ${err.message}`);
    } finally {
      setSubmitting(false);
      setIsConfirmingDeactivate(false);
    }
  };

  const handleReactivate = async () => {
    setSubmitting(true);
    setActionError(null);
    try {
      await onReactivateDoctor(id);
    } catch (err) {
      setActionError(`No se pudo reactivar: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.doctorCard}>
      <section className={styles.header}>
        <div className={styles.identity}>
          <div className={`${styles.avatar} ${avatarClass}`} aria-hidden="true">
            {initial}
          </div>
          <div className={styles.identityText}>
            <div className={styles.nameRow}>
              <h1 className={styles.name}>{fullName}</h1>
              {inactive && <span className={styles.badgeInactive}>Dado de baja</span>}
            </div>
            <dl className={styles.facts}>
              {facts.map((fact) => (
                <div key={fact.label} className={styles.fact}>
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <div className={styles.actions}>
          <button
            type="button"
            onClick={() => setIsEditModalOpen(true)}
            className={styles.secondaryBtn}
          >
            Editar datos
          </button>
          {inactive ? (
            <button
              type="button"
              onClick={handleReactivate}
              className={styles.secondaryBtn}
              disabled={submitting}
            >
              {submitting ? 'Reactivando...' : 'Reactivar'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setActionError(null);
                setIsConfirmingDeactivate(true);
              }}
              className={styles.dangerBtn}
            >
              Dar de baja como médico
            </button>
          )}
        </div>
      </section>

      {actionError && (
        <p className={styles.actionError} role="alert">
          {actionError}
        </p>
      )}

      
      <section className={styles.assignmentsSection}>
        <div className={styles.assignmentsHeader}>
          <h2 className={styles.assignmentsTitle}>
            Pacientes Asignados ({assignedPatients.length})
          </h2>
          <button
            type="button"
            className={styles.assignBtn}
            onClick={() => setIsAssignModalOpen(true)}
            disabled={inactive}
            title={inactive ? 'No se pueden asignar pacientes a un médico dado de baja. Reactivalo primero.' : undefined}
          >
            + Asignar Paciente
          </button>
        </div>

        {assignedPatients.length === 0 ? (
          <p className={styles.emptyText}>
            Este doctor no tiene pacientes asignados actualmente.
          </p>
        ) : (
          <ul className={styles.patientList}>
            {assignedPatients.map((patient) => (
              <li key={patient.id} className={styles.patientItem}>
                <div className={styles.patientInfo}>
                  <span className={styles.patientName}>
                    {patient.firstName} {patient.lastName}
                  </span>
                  <span className={styles.patientDetails}>
                    DNI: {patient.dni || 'S/D'} • Tel: {patient.phoneNumber || 'S/T'}
                  </span>
                </div>
                <button
                  type="button"
                  className={styles.removeBtn}
                  onClick={() => handleRemove(patient.id)} 
                  title="Quitar asignación"
                >
                  Quitar
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

    
      {isEditModalOpen && (
        <EditDoctorModal
          doctor={{ id, firstName, lastName, email }}
          onClose={() => setIsEditModalOpen(false)}
          onSave={handleEdit}
        />
      )}

      {isAssignModalOpen && (
        <AssignPatientModal
          availablePatients={availablePatients}
          onClose={() => setIsAssignModalOpen(false)}
          onAssign={handleAssign}
        />
      )}

      {isConfirmingDeactivate && (
        <PatientConfirmModal
          title="Dar de baja como médico"
          confirmLabel="Dar de baja"
          danger
          submitting={submitting}
          onConfirm={handleConfirmDeactivate}
          onClose={() => setIsConfirmingDeactivate(false)}
        >
          <p>¿Dar de baja a {fullName} como médico?</p>
          <p>Se cancelan sus turnos futuros. Sigue pudiendo entrar como paciente y se lo puede reactivar más adelante.</p>
        </PatientConfirmModal>
      )}
    </div>
  );
};

export default DoctorCard;