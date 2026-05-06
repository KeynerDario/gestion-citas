import { useEffect } from "react";
import { useAppointments } from "../hooks/useAppoinments";
import { AppointmentCard } from "../components/AppointmentCard";
import { useAuth } from "../../../providers/AuthProvider";

export default function ProfessionalDashboard() {
  const {appointments, fetchAppointments, updateStatus, isLoading} = useAppointments();
  const {profile} = useAuth();
  const [filter, setfilter] = useState("pending"); // pending, attended, cancelled

  useEffect(() => {
    fetchAppointments({status: filter});
  }, [filter, fetchAppointments]);

  const handleconfirm = (id) => updateStatus(id, "confirmed");
  const handlecomplete = (id, notes) => updateStatus(id, "completed", notes);
  const handleNoshow = (id) => updateStatus(id, "no_show");

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <h1>Citas - {profile?.dependencies?.name}</h1>
        <div className="filter-tabs">
          {["pending", "confirmed", "completed", "cancelled"].map((status) => (
            <button
              key={status}
              className={filter === status ? "active" : ""}
              onClick={() => setfilter(status)}
            >
              {status === "pending" && "Pendientes"}
              {status === "confirmed" && "Confirmadas"}
              {status === "completed" && "Historial"}
            </button>
          ))}
        </div>
      </header>
      <div className="appointments grid">
        {isLoading ? (
          <p>Cargando citas...</p>
        ) : ( 
          appointments.map ((apt) => (
            <div key={apt.id} className="appointment-wrapper">
          <AppointmentCard
            appointment={apt}
            isAprendiz={false}
          />
          {filter === "pending" && (
          <div className="professional-actions">
            <button onClick={() => handleconfirm(apt.id)} className="btn-success">
              Confirmar
            </button>
            <button 
            onClick={() => handleNoshow(apt.id)} className="btn-secondary">
              No asistió
            </button>
          </div>
        )}
        {filter === "confirmed" && (
          <div className="professional-actions">
            <button onClick={() => handlecomplete(apt.id)} className="btn-primary">
              Completar Atención
            </button> 
          </div>
        )}
        </div>
          ))
        )}
      </div>
    </div>
  );
}
