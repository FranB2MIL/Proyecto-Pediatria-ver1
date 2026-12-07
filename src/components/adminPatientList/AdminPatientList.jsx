import { useState } from 'react';
import { normalize } from '../../utils/text';
import DoctorListItem from '../doctorListItem/DoctorListItem';
import styles from '../doctorList/DoctorList.module.css';

export default function AdminPatientList({ patients, loading, error, onSelectPatient }) {
  const [query, setQuery] = useState('');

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