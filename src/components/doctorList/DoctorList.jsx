import { useState, useEffect } from 'react';
import { getAllDoctors, createDoctor } from '../../services/doctorService';
import { normalize } from '../../utils/text';
import { isActiveDoctor } from '../../utils/doctorStatus';
import styles from './DoctorList.module.css';
import DoctorListItem from '../doctorListItem/DoctorListItem';
import CreateDoctorModal from '../../modal/CreateDoctorModal';

const REACTIVATED_NOTICE =
  'Ya existía un médico dado de baja con ese mail: se reactivó con su contraseña anterior.';

export default function DoctorList({ onSelectDoctor, updatedDoctor, onDoctorReactivated }) {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [notice, setNotice] = useState(null);

  
  const loadDoctors = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAllDoctors();
      setDoctors(data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDoctors();
  }, []);



  useEffect(() => {
    if (!updatedDoctor) return;

    setDoctors((prevDoctors) =>
      prevDoctors.map((doc) =>
        doc.id === updatedDoctor.id ? { ...doc, ...updatedDoctor } : doc
      )
    );
  }, [updatedDoctor]);

  

  const handleCreateDoctor = async (formData) => {
    const { reactivated, doctor } = await createDoctor(formData)
    await loadDoctors()
    // Si reactivó, avisamos y dejamos que AdminView refresque lo que depende de ese médico
    if (reactivated) {
      setNotice(REACTIVATED_NOTICE)
      onDoctorReactivated?.(doctor)
    }
  }

  const handleOpenModal = () => {
    setNotice(null)
    setIsModalOpen(true)
  }

  const term = normalize(query.trim());
  const matchingDoctors = (doctors || []).filter((doc) => {
    if (!term) return true;
    const fullName = normalize(`${doc.firstName} ${doc.lastName}`);
    const email = normalize(doc.email || '');
    return fullName.includes(term) || email.includes(term);
  });
  // Activos primero, dados de baja al final; dentro de cada grupo se respeta el orden original
  const filteredDoctors = [
    ...matchingDoctors.filter(isActiveDoctor),
    ...matchingDoctors.filter((doc) => !isActiveDoctor(doc)),
  ];

  return (
    <div className={styles.doctorList}>
      <input
        type="text"
        placeholder="Buscar doctor..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className={styles.searchInput}
      />


      <button
        type="button"
        className={styles.addButton}
        onClick={handleOpenModal}
      >
        Agregar Doctor
      </button>

      {notice && <p className={styles.notice} role="status">{notice}</p>}

  
      {isModalOpen && (
        <CreateDoctorModal
          onClose={() => setIsModalOpen(false)}
          onSave={handleCreateDoctor}
        />
      )}

      {loading && <p>Cargando doctores...</p>}
      {error && <p style={{ color: 'red' }}>Error: {error}</p>}

      {!loading && !error && (
        filteredDoctors.length === 0 ? (
          <p>No se encontraron doctores.</p>
        ) : (
          <ul className={styles.doctorListItems}>
            {filteredDoctors.map((doctor) => (
              <DoctorListItem
                key={doctor.id}
                doctor={doctor}
                onSelect={onSelectDoctor}
              />
            ))}
          </ul>
        )
      )}
    </div>
  );
}