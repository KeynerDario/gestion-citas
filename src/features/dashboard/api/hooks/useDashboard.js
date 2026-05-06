import { useState, useCallback } from "react";
import { DashboardRepository } from "../dashboard.repository";
import { toast } from "sonner";
import { startOfMonth, endOfMonth, format, set } from "date-fns";
import { id } from "zod/locales";

export const useDashboard = () => {
    const [kpis, setKpis] = useState(null);
    const [byDependency, setByDependency] = useState([]);
    const [monthlyTrend, setMonthlyTrend] = useState([]);
    const [professionals, setProfessionals] = useState([]);
    const [loading, setLoading] = useState(false);

    const dateRange = {
        from: format(startOfMonth(new Date()), "yyyy-MM-dd"),
        to: format(endOfMonth(new Date()), "yyyy-MM-dd"),
    };

    const fechaAllMEtrics = useCallback(async (customRange) => {
        setLoading(true);
        const range = customRange || dateRange;
        try {
            const [kpisData, byDependencyData, monthlyTrendData, professionalsData] = await Promise.all([
                DashboardRepository.getKpis(range),
                DashboardRepository.getAppointmentsByDependency(range),
                DashboardRepository.getMonthlyTrend(new Date().getFullYear()),
                DashboardRepository.getProfessionalPerformance(range),
            ]);

            setKpis(kpisData[0]);
            setByDependency(depData);
            setMonthlyTrend(trendData);
            setProfessionals(profData);
        } catch (err) {
            toast.error("Error al cargando métricas");
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, []);
    const exportToCSV = async (range = null) => {
        try {
            const data = await DashboardRepository.getRawDataForExport (range || dateRange,);

            const flatData = data.map((row) => ({
                ID: row.id,
                Fecha_cita: row.scheduled_date,
                Hora: row.scheduled_time,
                Dependencia: row.dependencies.name,
                Aprendiz: row.profiles.full_name,
                Profesional: row.professionals.full_name || "Sin asignar",
                Estado: row.status,
                Motivo: row.reason,
                Notas: row.notes,
                Fecha_Creacion: row.created_at,
            }));
            const headers = Object.keys(flatData[0]);
            const csv = [headers.join(","), ...flatData.map((row) => headers.map((h) => `"${row[h] || ""}"`).join(","), 
        )
    ].join("\n");
            const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
            const link = document.createElement("a");
            link.href = URL.createObjectURL(blob);
            link.download = `reporte_bienestar_${format(new Date(), "yy-MM-dd")}.csv`;
            link.click();
            toast.success("Reporte descargado");
            } catch (err) {
            toast.error("Error exportando datos");
     }   
    };
    return {
        kpis,
        byDependency,
        monthlyTrend,
        professionals,
        loading,
        fechaAllMEtrics,
        exportToCSV,  
    };
}