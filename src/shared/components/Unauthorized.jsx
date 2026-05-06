import { Link } from "react-router-dom";

export default function Unauthorized() {
    return (
        <div style={{ textAlign: "center", marginTop: "2rem"}}>
            <h1>403 - Acceso No Autorizado</h1>
            <p>No tienes permisos para acceder a esta página.</p>
            <Link to="/">Volver al inicio</Link>
        </div>
    );
}