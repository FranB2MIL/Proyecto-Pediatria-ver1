import { useState } from 'react';
import { normalize } from '../../utils/text';
import DoctorListItem from '../doctorListItem/DoctorListItem';
import CreateDoctorModal from '../../modal/CreateDoctorModal';
import styles from '../doctorList/DoctorList.module.css';

// Lista de todos los pacientes para el admin. Los médicos también aparecen,
// porque con la herencia todo médico es paciente.
export default function AdminPatientList({ patients, loading, error, onSelectPatient, onCreatePatient }) {
  const [query, setQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const term = normalize(query.trim());
  const filteredPatients = patients.filter((patient) => {
    if (!term) return true;
    const fullName = normalize(`${patient.firstName} ${patient.lastName}`);
    return (
      fullName.includes(term) ||
      patient.dni.includes(term) ||
      normalize(patient.email).includes(term)
    );
  });

  return (
    <div className={styles.doctorList}>
      <input
        type="text"
        placeholder="Buscar por nombre, DNI o mail..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className={styles.searchInput}
      />

      <button
        type="button"
        className={styles.addButton}
        onClick={() => setIsModalOpen(true)}
      >
        Agregar Paciente
      </button>

      {/* Mismo formulario que el alta de médico: los datos que pide el back son los mismos */}
      {isModalOpen && (
        <CreateDoctorModal
          title="Agregar Paciente"
          submitLabel="Crear Paciente"
          errorFallback="Error al crear el paciente"
          onClose={() => setIsModalOpen(false)}
          onSave={onCreatePatient}
        />
      )}

      {loading && <p>Cargando pacientes...</p>}
      {error && <p style={{ color: 'red' }}>Error: {error}</p>}

      {!loading && !error && (
        filteredPatients.length === 0 ? (
          <p>No se encontraron pacientes.</p>
        ) : (
          <ul className={styles.doctorListItems}>
            {filteredPatients.map((patient) => (
              <DoctorListItem
                key={patient.id}
                doctor={patient}
                onSelect={onSelectPatient}
              />
            ))}
          </ul>
        )
      )}
    </div>
  );
}