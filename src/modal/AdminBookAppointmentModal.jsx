import { useState, useEffect } from 'react'
import Modal from 'react-bootstrap/Modal'
import DoctorSelect from '../components/doctorSelect/DoctorSelect'
import PatientWeekGrid from '../components/patientWeekGrid/PatientWeekGrid'
import { getPatientAvailableSlots } from '../services/adminService'
import { getWeekDays, shiftWeeks, formatWeekRange, formatLongDate, toDateKey } from '../utils/dateUtils'
import { getErrorMessage } from '../utils/errorMessages'
import { isActiveDoctor } from '../utils/doctorStatus'
import styles from '../pages/PatientBookingView.module.css'
import confirmStyles from './PatientConfirmModal.module.css'

const NOT_LINKED_MESSAGE = 'El paciente ya no está vinculado a ese médico.'

const toSlotsErrorMessage = (err) =>
  err.status === 404 ? NOT_LINKED_MESSAGE
    : err.status === 400 ? err.message
      : getErrorMessage(err)

const AdminBookAppointmentModal = ({ patient, onClose, onBook }) => {
  // Solo se ofrecen médicos activos
  const doctors = patient.doctors.filter(isActiveDoctor)
  const [doctorId, setDoctorId] = useState(() => (doctors.length > 0 ? String(doctors[0].id) : ''))
  const [weekDate, setWeekDate] = useState(() => new Date())
  const [reloadKey, setReloadKey] = useState(0)

  const [selectedSlot, setSelectedSlot] = useState(null)
  const [booking, setBooking] = useState(false)
  const [bookingError, setBookingError] = useState(null)
  const [notice, setNotice] = useState(null)

  const weekDays = getWeekDays(weekDate)
  const from = toDateKey(weekDays[0])
  const to = toDateKey(weekDays[6])
  const isCurrentWeek = from <= toDateKey(getWeekDays(new Date())[0])
  const selectedDoctor = doctors.find((d) => String(d.id) === doctorId)

  const requestKey = `${doctorId}|${from}|${to}|${reloadKey}`
  const [slotsResult, setSlotsResult] = useState({ key: null, data: [], error: null })

  useEffect(() => {
    if (!doctorId) return
    let ignore = false

    getPatientAvailableSlots(patient.id, doctorId, from, to)
      .then((data) => { if (!ignore) setSlotsResult({ key: requestKey, data, error: null }) })
      .catch((err) => {
        if (!ignore) setSlotsResult({ key: requestKey, data: [], error: toSlotsErrorMessage(err) })
      })

    return () => { ignore = true }
  }, [patient.id, doctorId, from, to, requestKey])

  const slotsLoading = Boolean(doctorId) && slotsResult.key !== requestKey
  const slots = slotsLoading ? [] : slotsResult.data
  const slotsError = slotsLoading ? null : slotsResult.error

  const handleDoctorChange = (id) => {
    if (id === doctorId) return
    setDoctorId(id)
    setNotice(null)
  }

  const handleShiftWeek = (amount) => {
    setWeekDate((prev) => shiftWeeks(prev, amount))
    setNotice(null)
  }

  const handleRefresh = () => {
    setNotice(null)
    setReloadKey((key) => key + 1)
  }

  const handleBackToGrid = () => {
    setSelectedSlot(null)
    setBookingError(null)
  }

  const handleClose = () => {
    if (!booking) onClose()
  }

  const handleConfirm = async () => {
    setBooking(true)
    setBookingError(null)
    try {
      await onBook({
        doctorId: Number(doctorId),
        date: selectedSlot.date,
        startTime: selectedSlot.startTime,
      })
      onClose()
    } catch (err) {
      if (err.status === 409) {
        handleBackToGrid()
        setNotice(err.message)
        setReloadKey((key) => key + 1)
      } else {
        setBookingError(toSlotsErrorMessage(err))
      }
      setBooking(false)
    }
  }

  return (
    <Modal show={true} onHide={handleClose} centered size="xl">
      <Modal.Header closeButton={!booking}>
        <Modal.Title className={confirmStyles.modalTitle}>
          Nuevo turno para {patient.firstName} {patient.lastName}
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        {selectedSlot ? (
          <div className={confirmStyles.message}>
            <p>Médico: {selectedDoctor?.firstName} {selectedDoctor?.lastName}</p>
            <p>Fecha: {formatLongDate(selectedSlot.date)}</p>
            <p>Hora: {selectedSlot.startTime} a {selectedSlot.endTime} h</p>
            {bookingError && <p className={confirmStyles.error} role="alert">{bookingError}</p>}
          </div>
        ) : (
          <>
            <DoctorSelect doctors={doctors} selectedId={doctorId} onChange={handleDoctorChange} />

            {notice && <p className={styles.error} role="alert">{notice}</p>}

            <div className={styles.weekNav}>
              <button
                type="button"
                className={styles.navButton}
                onClick={() => handleShiftWeek(-1)}
                disabled={isCurrentWeek}
                aria-label="Semana anterior"
              >
                ‹
              </button>
              <span className={styles.weekRange}>{formatWeekRange(weekDate)}</span>
              <button
                type="button"
                className={styles.navButton}
                onClick={() => handleShiftWeek(1)}
                aria-label="Semana siguiente"
              >
                ›
              </button>
              <button
                type="button"
                className={styles.refreshBtn}
                onClick={handleRefresh}
                disabled={slotsLoading}
              >
                {slotsLoading ? 'Actualizando...' : 'Actualizar turnos'}
              </button>
            </div>

            {slotsLoading && <p className={styles.text}>Cargando horarios...</p>}
            {!slotsLoading && slotsError && <p className={styles.error} role="alert">{slotsError}</p>}
            {!slotsLoading && !slotsError && slots.length === 0 && (
              <p className={styles.text}>No hay horarios disponibles esta semana</p>
            )}
            {!slotsLoading && !slotsError && slots.length > 0 && (
              <PatientWeekGrid weekDays={weekDays} slots={slots} onSelectSlot={setSelectedSlot} />
            )}
          </>
        )}
      </Modal.Body>

      <Modal.Footer>
        {selectedSlot ? (
          <>
            <button type="button" className={confirmStyles.secondaryBtn} onClick={handleBackToGrid} disabled={booking}>
              Elegir otro horario
            </button>
            <button type="button" className={confirmStyles.primaryBtn} onClick={handleConfirm} disabled={booking}>
              {booking ? 'Reservando...' : 'Confirmar turno'}
            </button>
          </>
        ) : (
          <button type="button" className={confirmStyles.secondaryBtn} onClick={handleClose}>
            Cerrar
          </button>
        )}
      </Modal.Footer>
    </Modal>
  )
}

export default AdminBookAppointmentModal