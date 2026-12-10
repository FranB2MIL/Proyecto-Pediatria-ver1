import { useState } from 'react';
import { getAvatarVariant } from '../../utils/patientFormat';
import { formatDate, formatLongDate, isSlotPast } from '../../utils/dateUtils';
import { getErrorMessage } from '../../utils/errorMessages';
import { APPOINTMENT_STATUS } from '../../constants/appointmentStatus';
import { isActiveDoctor } from '../../utils/doctorStatus';
import EditProfileModal from '../../modal/EditProfileModal';
import PatientConfirmModal from '../../modal/PatientConfirmModal';
import AdminBookAppointmentModal from '../../modal/AdminBookAppointmentModal';
import cardStyles from '../doctorCard/DoctorCard.module.css';
import styles from './AdminPatientCard.module.css';

const AVATAR_CLASSES = {
  green: cardStyles.avatarGreen,
  red: cardStyles.avatarRed,
  amber: cardStyles.avatarAmber,
};

const AdminPatientCard = ({
  patient,
  appointments,
  appointmentsLoading,
  appointmentsError,
  onUpdatePatient,
  onBookAppointment,
  onCancelAppointment,
  onReloadAppointments,
  onDeletePatient,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [isBooking, setIsBooking] = useState(false);
  const [appointmentToCancel, setAppointmentToCancel] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  const fullName = `${patient.firstName} ${patient.lastName}`;
  const avatarClass = AVATAR_CLASSES[getAvatarVariant(fullName)];
  // Solo los médicos activos pueden recibir turnos nuevos
  const hasAnyDoctor = patient.doctors.length > 0;
  const hasDoctors = patient.doctors.some(isActiveDoctor);

  const facts = [
    { label: 'DNI', value: patient.dni },
    { label: 'Nacimiento', value: formatDate(patient.dateOfBirth) },
    { label: 'Correo', value: patient.email },
    { label: 'Teléfono', value: patient.phoneNumber || '—' },
    {
      label: 'Obra social',
      value: patient.healthInsurance
        ? `${patient.healthInsurance}${patient.insuranceNumber ? ` · ${patient.insuranceNumber}` : ''}`
        : 'Particular',
    },
  ];

  const isUpcoming = (a) =>
    a.status === APPOINTMENT_STATUS.RESERVADO && !isSlotPast(a.date, a.startTime);
  const upcoming = appointments.filter(isUpcoming);
  const history = appointments.filter((a) => !isUpcoming(a)).reverse(); 

  const handleSaveProfile = async (payload) => {
    await onUpdatePatient(patient.id, payload);
    setIsEditing(false);
  };

  const handleCloseCancel = () => {
    setAppointmentToCancel(null);
    setCancelError(null);
  };

  const handleConfirmCancel = async () => {
    setCancelling(true);
    setCancelError(null);
    try {
      await onCancelAppointment(appointmentToCancel.id);
      handleCloseCancel();
    } catch (err) {
        if (err.status === 409) {
        setNotice(err.message);
        handleCloseCancel();
        try {
          await onReloadAppointments();
        } catch (reloadErr) {
          setNotice(`${err.message} No se pudo actualizar la lista: ${getErrorMessage(reloadErr)}`);
        }
      } else {
        setCancelError(getErrorMessage(err));
      }
    } finally {
      setCancelling(false);
    }
  };

  const handleCloseDelete = () => {
    setIsConfirmingDelete(false);
    setDeleteError(null);
  };

  // En éxito AdminView deselecciona al paciente y esta card se desmonta
  const handleConfirmDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await onDeletePatient(patient.id);
    } catch (err) {
      setDeleteError(getErrorMessage(err));
      setDeleting(false);
    }
  };

  const renderAppointment = (a, canCancel) => {
    const past = isSlotPast(a.date, a.startTime);
    const badge =
      a.status === APPOINTMENT_STATUS.CANCELADO
        ? { label: 'Cancelado', className: styles.badgeCancelado }
        : past
          ? { label: 'Pasado', className: styles.badgePasado }
          : { label: 'Reservado', className: styles.badgeReservado };

    return (
      <li key={a.id} className={cardStyles.patientItem}>
        <div className={cardStyles.patientInfo}>
          <span className={cardStyles.patientName}>
            {formatLongDate(a.date)} · {a.startTime} a {a.endTime} h
          </span>
          <span className={cardStyles.patientDetails}>Dr/a. {a.doctorName}</span>
        </div>
        <div className={styles.itemRight}>
          <span className={`${styles.badge} ${badge.className}`}>{badge.label}</span>
          {canCancel && (
            <button
              type="button"
              className={cardStyles.removeBtn}
              onClick={() => {
                setNotice(null);
                setAppointmentToCancel(a);
              }}
            >
              Cancelar
            </button>
          )}
        </div>
      </li>
    );
  };

  return (
    <div className={cardStyles.doctorCard}>
      <section className={cardStyles.header}>
        <div className={cardStyles.identity}>
          <div className={`${cardStyles.avatar} ${avatarClass}`} aria-hidden="true">
            {patient.firstName?.charAt(0).toUpperCase()}
          </div>
          <div className={cardStyles.identityText}>
            <h1 className={cardStyles.name}>{fullName}</h1>
            <dl className={`${cardStyles.facts} ${styles.factsWrap}`}>
              {facts.map((fact) => (
                <div key={fact.label} className={cardStyles.fact}>
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        <div className={cardStyles.actions}>
          <button
            type="button"
            className={`${cardStyles.secondaryBtn} ${styles.noWrap}`}
            onClick={() => setIsEditing(true)}
          >
            Editar datos
          </button>
          <button
            type="button"
            className={cardStyles.dangerBtn}
            onClick={() => setIsConfirmingDelete(true)}
          >
            Eliminar cuenta
          </button>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Médicos ({patient.doctors.length})</h2>
        {!hasAnyDoctor ? (
          <p className={cardStyles.emptyText}>
            No tiene médicos asignados. Asignalo desde la pestaña Médicos para poder darle turnos.
          </p>
        ) : (
          <>
            <ul className={styles.chips}>
              {patient.doctors.map((d) => (
                <li
                  key={d.id}
                  className={`${styles.chip} ${isActiveDoctor(d) ? '' : styles.chipInactive}`}
                >
                  {d.firstName} {d.lastName}{isActiveDoctor(d) ? '' : ' (dado de baja)'}
                </li>
              ))}
            </ul>
            {!hasDoctors && (
              <p className={cardStyles.emptyText}>
                Ninguno de sus médicos está activo. Asignale uno desde la pestaña Médicos para poder darle turnos.
              </p>
            )}
          </>
        )}
      </section>

      <section className={styles.section}>
        <div className={cardStyles.assignmentsHeader}>
          <h2 className={styles.sectionTitle}>Turnos</h2>
          <button
            type="button"
            className={`${cardStyles.assignBtn} ${styles.noWrap}`}
            onClick={() => {
              setNotice(null);
              setIsBooking(true);
            }}
            disabled={!hasDoctors}
            title={
              hasDoctors ? undefined
                : hasAnyDoctor ? 'Sus médicos están dados de baja: asignale uno activo'
                  : 'Primero asignale un médico'
            }
          >
            + Nuevo turno
          </button>
        </div>

        {notice && <p className={cardStyles.actionError} role="alert">{notice}</p>}
        {appointmentsLoading && <p className={cardStyles.emptyText}>Cargando turnos...</p>}
        {appointmentsError && (
          <p className={cardStyles.actionError} role="alert">
            No se pudieron cargar los turnos: {appointmentsError}
          </p>
        )}

        {!appointmentsLoading && !appointmentsError && (
          <>
            <h3 className={styles.subTitle}>Próximos ({upcoming.length})</h3>
            {upcoming.length === 0 ? (
              <p className={cardStyles.emptyText}>No tiene turnos próximos.</p>
            ) : (
              <ul className={cardStyles.patientList}>
                {upcoming.map((a) => renderAppointment(a, true))}
              </ul>
            )}

            <h3 className={styles.subTitle}>Historial ({history.length})</h3>
            {history.length === 0 ? (
              <p className={cardStyles.emptyText}>Sin turnos pasados ni cancelados.</p>
            ) : (
              <ul className={cardStyles.patientList}>
                {history.map((a) => renderAppointment(a, false))}
              </ul>
            )}
          </>
        )}
      </section>

      {isEditing && (
        <EditProfileModal
          profile={patient}
          title={`Editar datos de ${fullName}`}
          note="El DNI no se puede modificar."
          emailEditable
          onClose={() => setIsEditing(false)}
          onSave={handleSaveProfile}
        />
      )}

      {isBooking && (
        <AdminBookAppointmentModal
          patient={patient}
          onClose={() => setIsBooking(false)}
          onBook={onBookAppointment}
        />
      )}

      {appointmentToCancel && (
        <PatientConfirmModal
          title="Cancelar turno"
          confirmLabel="Cancelar turno"
          cancelLabel="Volver"
          danger
          submitting={cancelling}
          error={cancelError}
          onConfirm={handleConfirmCancel}
          onClose={handleCloseCancel}
        >
          <p>¿Cancelar el turno de {fullName}?</p>
          <p>Dr/a. {appointmentToCancel.doctorName}</p>
          <p>{formatLongDate(appointmentToCancel.date)} · {appointmentToCancel.startTime} h</p>
        </PatientConfirmModal>
      )}

      {isConfirmingDelete && (
        <PatientConfirmModal
          title="Eliminar cuenta"
          confirmLabel="Eliminar cuenta"
          danger
          submitting={deleting}
          error={deleteError}
          onConfirm={handleConfirmDelete}
          onClose={handleCloseDelete}
        >
          <p>¿Eliminar la cuenta de {fullName}?</p>
          <p>
            Se cancelan sus turnos futuros y, si además es médico, deja de atender.
            Su historia clínica se conserva.
          </p>
          <p>Puede recuperar la cuenta registrándose otra vez con el mismo mail y DNI.</p>
        </PatientConfirmModal>
      )}
    </div>
  );
};

export default AdminPatientCard;