import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

// 1 Creamos el contenedor (context)

const AuthContext = createContext(null);

// 2 Hook personalizado para usar el contexto facilmente, esto evita importar useContext y AuthContext en cada archivo

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth debe usarse dentro de un AuthProvider");
    }
    return context;
}

//El proveedor que envuelve la aplicacion

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null); //Usuario de Supabase Auth
    const [profile, setProfile] = useState(null); //Perfil o profile del usuario con datos adicionales
    const [loading, setLoading] = useState(true); //Estado de carga inicial
    const [error, setError] = useState(null); // Manejo de errores

    //Efecto Escuchar cambios de sesion (login,logout,refresh)
    useEffect(() => {
        //Verificar sesion al cargar la aplicacion
        const checkSession = async () => {
            try {
            const { data: {session} } = await supabase.auth.getSession();
            if (session?.user) {
                setUser(session.user);
                await fetchProfile(session.user.id);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };
        checkSession();

        //Suscribirse a cambios de sesion
        const { data: listener } = supabase.auth.onAuthStateChange(async(event, session) => {
            if (event === "SIGNED_IN" && session?.user) {
                setUser(session.user);
                await fetchProfile(session.user.id);
            } else if (event === "SIGNED_OUT") {
                setUser(null);
                setProfile(null);
                
            }
        },
    );
    //Limpieza de suscripcion al desmontar (es buena practica)
    return () => {
        listener.subscription.unsubscribe();
    };
}, []);
    //funcion auxiliar para obtener el perfil del usuario + el rol desde nuetra base de datos
    const fetchProfile = async (userId) => {
        try {
            const { data, error } = await supabase
            .from("profiles")
            .select(
            `
            *,
            roles (name, permissions),
            dependencies (name)
            `,
            )
            .eq("id", userId)
            .single();

            if (error) throw error;
            setProfile(data);
        } catch (err) {
            console.error("Error cargando el perfil", err);
            setError("No se puodo cargar el perfil");
        }
    };
    //Metodo de autenticacion (clean code: funciones puras y descriptivas)
    const signIn = async (email, password) => {
        try {
            setError(null);
            const { data, error } = await supabase.auth.signInWithPassword({ email, password });

        if (error) throw error;
            return { success:true, data };

        }catch (err) {
            setError(err.message);
            return { success:false, error: err.message };
        }
    };
    const signUp = async (email, password, userData) => {
        try {
            setError(null);
            const { data, error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        full_name: userData.full_name,
                        document_number: userData.document_number,
                    },
                },
            });

            if (error) {
                if (error.status === 429) {
                    throw new Error("Demasiadas solicitudes. Intenta de nuevo en unos minutos.");
                }
                throw error;
            }

            return { success: true, data };
        } catch (err) {
            setError(err.message);
            return { success: false, error: err.message };
        }
    };

    const signOut = async () => {
        try {
            await supabase.auth.signOut();
            //El estado se limpia automaticamente por onaAuthstateChange
        } catch (err) {
            setError(err.message);
        }}
        //Sistema RBAC: helper funcion para verificar permisos
        const hasRole = (requiredRoles) => {
            if (!profile?.roles?.name) return false;
            if (Array.isArray(requiredRoles)) {
                return requiredRoles.includes(profile.roles.name)
            }
            return profile.roles.name === requiredRoles;
        }  
        const isAdmin = () => hasRole("SUPERADMIN");
        const isCoordination = () => hasRole(["COORDINACION", "SUPERADMIN"]);
        const isProfessional = () => hasRole(["PSICOLOGIA", "ENFERMERIA", "TRABAJO_SOCIAL"]);
        const isAprendiz = () => hasRole("APRENDIZ");

        const value = {
            user,
            profile,
            loading,
            error,
            signIn,
            signUp,
            signOut,
            //helper RBAC
            hasRole,
            isAdmin,
            isCoordination,
            isProfessional,
            isAprendiz
        };
        return (
            <AuthContext.Provider value={value}>
            {!loading && children}
            </AuthContext.Provider> 
        )
    }