import { useState, useEffect } from 'react'
import {
  getPatientAppointments,
  cancelPatientAppointment,
  bookPatientAppointment,
} from '../services/adminService'
import { APPOINTMENT_STATUS } from '../constants/appointmentStatus'

const byDateTime = (a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)

export function usePatientAppointments(patientId) {
  const [result, setResult] = useState({ patientId: null, data: [], error: null })

  useEffect(() => {
    if (!patientId) return

    let ignore = false

    getPatientAppointments(patientId)
      .then((data) => { if (!ignore) setResult({ patientId, data, error: null }) })
      .catch((err) => { if (!ignore) setResult({ patientId, data: [], error: err.message }) })

    return () => { ignore = true }
  }, [patientId])

  const isCurrent = result.patientId === patientId
  const loading = Boolean(patientId) && !isCurrent
  const appointments = patientId && isCurrent ? result.data : []
  const error = isCurrent ? result.error : null

  const reload = async () => {
    const data = await getPatientAppointments(patientId)
    setResult({ patientId, data, error: null })
  }

  const bookAppointment = async ({ doctorId, date, startTime }) => {
    const created = await bookPatientAppointment(patientId, { doctorId, date, startTime })
    setResult((prev) => ({ ...prev, data: [...prev.data, created].sort(byDateTime) }))
  }

  const cancelAppointment = async (appointmentId) => {
    await cancelPatientAppointment(patientId, appointmentId)
    setResult((prev) => ({
      ...prev,
      data: prev.data.map((a) =>
        a.id === appointmentId ? { ...a, status: APPOINTMENT_STATUS.CANCELADO } : a
      ),
    }))
  }

  return { appointments, loading, error, reload, bookAppointment, cancelAppointment }
}