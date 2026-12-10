import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  login as loginApi,
  yo as yoApi,
  guardarPerfilServidor,
  subirAvatar,
  quitarAvatar,
  cuentasDemo as cuentasDemoApi,
  loginDemo as loginDemoApi,
  cambiarPasswordPropia,
  getToken,
  setToken as guardarToken,
  ApiError,
} from '../api/client';

export const ROLE_LABELS = {
  estudiante: 'Estudiante',
  profesor: 'Docente',
  admin: 'Superadministrador',
  asistente: 'Asistente de sistemas',
  rectoria: 'Rectoría',
  talento_humano: 'Talento Humano',
  contabilidad: 'Contabilidad',
  admisiones: 'Coordinación de Admisiones',
  director: 'Dirección de Programa',
  planeacion: 'Director de Planeación',
  mercadeo: 'Coordinador de Mercadeo',
  bienestar: 'Bienestar Universitario',
  registro: 'Registro y Control'
};

const AuthContext = createContext(null);

const initialsOf = (name) =>
  (name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

/* Sesión a partir del usuario que devuelve la API (`publico`). */
const sesionDeServidor = (u) => {
  const session = {
    username: u.usuario,
    name: u.nombre,
    role: u.role,
    code: u.codigo,
    email: u.email,
    phone: u.telefono,
    address: u.direccion,
    program: u.programa,
    programaId: u.programaId ?? null,
    semester: u.semestre,
    department: u.departamento,
    avatar: u.avatar || null,
    avatarClass: u.avatarClass,
    debeCambiarPassword: !!u.debeCambiarPassword,
    /* Ficha del estudiante (o null). El menú la usa para saber si está en
       proceso de ingreso, y Matricula.jsx para saber si ya le validaron los
       documentos. Sin este campo, `user.estudiante` siempre era undefined y la
       matrícula quedaba bloqueada para todos. */
    estudiante: u.estudiante || null,
    inicio: new Date().toISOString(),
  };
  if (session.name) session.avatar = initialsOf(session.name);
  return session;
};

const leerSesion = () => {
  try {
    const saved = localStorage.getItem('uni_session');
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
};

const guardarSesion = (session) => {
  try {
    if (session) localStorage.setItem('uni_session', JSON.stringify(session));
    else localStorage.removeItem('uni_session');
  } catch {
    /* almacenamiento no disponible: se ignora */
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(leerSesion);
  const [token, setToken] = useState(getToken);
  const [offline, setOffline] = useState(false);
  const [demoUsers, setDemoUsers] = useState([]);

  /* Cuentas del acceso rápido de demostración: las entrega el backend desde la
     base de datos. Si el endpoint está apagado (producción) no se muestran. */
  useEffect(() => {
    let vivo = true;
    cuentasDemoApi()
      .then((res) => {
        if (vivo) setDemoUsers(res?.usuarios || []);
      })
      .catch(() => {
        /* acceso rápido no disponible: la lista queda vacía */
      });
    return () => {
      vivo = false;
    };
  }, []);

  /* Si hay token guardado, se comprueba contra la API. Un 401 limpia la sesión
     (el token venció); un fallo de red deja la sesión en modo offline. */
  useEffect(() => {
    if (!token) return;
    let vivo = true;
    yoApi()
      .then((u) => {
        if (!vivo) return;
        const session = sesionDeServidor(u);
        guardarSesion(session);
        setUser(session);
        setOffline(false);
      })
      .catch((err) => {
        if (!vivo) return;
        if (err instanceof ApiError && err.status === 401) {
          guardarToken(null);
          setToken(null);
          guardarSesion(null);
          setUser(null);
        } else {
          setOffline(true);
        }
      });
    return () => {
      vivo = false;
    };
  }, [token]);

  const aplicarSesion = (res) => {
    guardarToken(res.token);
    setToken(res.token);
    const session = sesionDeServidor(res.usuario);
    guardarSesion(session);
    setUser(session);
    setOffline(false);
    return session;
  };

  const login = async (username, password) => {
    const key = (username || '').trim().toUpperCase();

    try {
      const res = await loginApi(key, password);
      return { success: true, user: aplicarSesion(res) };
    } catch (err) {
      /* La sesión SOLO se valida contra la base de datos, vía la API: sin
         servidor no hay ingreso (no hay credenciales de respaldo en el código). */
      const error =
        err instanceof ApiError
          ? err.status === 401
            ? 'Credenciales incorrectas'
            : err.message
          : 'No se pudo conectar con el servidor. Intenta de nuevo.';
      return { success: false, error };
    }
  };

  /* Acceso rápido: entra como una cuenta de demostración que valida el backend
     contra la base de datos, sin que la contraseña toque el navegador. */
  const loginDemo = async (username) => {
    const key = (username || '').trim().toUpperCase();
    try {
      const res = await loginDemoApi(key);
      return { success: true, user: aplicarSesion(res) };
    } catch (err) {
      const error =
        err instanceof ApiError ? err.message : 'No se pudo conectar con el servidor.';
      return { success: false, error };
    }
  };

  /* Cambio de contraseña del propio usuario. Al terminar se limpia la marca de
     "contraseña temporal" para no volver a exigir el cambio. */
  const cambiarPassword = async (actual, nueva) => {
    try {
      await cambiarPasswordPropia(actual, nueva);
      setUser((prev) => {
        if (!prev) return prev;
        const next = { ...prev, debeCambiarPassword: false };
        guardarSesion(next);
        return next;
      });
      return { success: true };
    } catch (err) {
      const error =
        err instanceof ApiError ? err.message : 'No se pudo conectar con el servidor.';
      return { success: false, error };
    }
  };

  const logout = () => {
    guardarToken(null);
    setToken(null);
    guardarSesion(null);
    setUser(null);
    setOffline(false);
  };

  /* El token vive en localStorage, o sea que es compartido por TODAS las
     pestañas. Si en otra se inicia sesión como estudiante, esta pestaña sigue
     mostrando la interfaz de docente pero ya manda el token del estudiante:
     las notas y la asistencia se rechazan con 403 y parece un fallo del
     servidor. Aquí se revisa la sesión y, si el rol ya no es el que esta
     pantalla espera, se corta la sesión para volver a entrar con la cuenta
     correcta. */
  useEffect(() => {
    let revisando = false;
    const revisar = async () => {
      if (revisando) return;
      const t = getToken();
      if (!t) {
        setToken(null);
        setUser(null);
        return;
      }
      revisando = true;
      try {
        const u = await yoApi();
        const session = sesionDeServidor(u);
        setUser((prev) => {
          /* Mismo usuario y mismo rol: no se toca nada (un 403 legitimo, como
             no ser el docente titular de un curso, no debe cerrar la sesión). */
          if (prev && prev.role === session.role && prev.codigo === session.codigo) return prev;
          guardarSesion(session);
          return session;
        });
      } catch (err) {
        /* Solo un 401 significa token muerto. Un fallo de red o un 403 no
           pueden borrar la sesión: se perdería el acceso a pantalla sin
           motivo y la persona tendría que entrar de nuevo. */
        if (!(err instanceof ApiError) || err.status !== 401) return;
        guardarToken(null);
        setToken(null);
        guardarSesion(null);
        setUser(null);
      } finally {
        revisando = false;
      }
    };
    /* Cambio de token en otra pestaña. */
    const alCambiarToken = (e) => {
      if (e.key === 'uni_token' || e.key === 'uni_session') revisar();
    };
    /* El servidor rechazó la petición: se comprueba quién es ahora. */
    const alRechazar = () => revisar();
    window.addEventListener('storage', alCambiarToken);
    window.addEventListener('uni:sesion-rechazada', alRechazar);
    return () => {
      window.removeEventListener('storage', alCambiarToken);
      window.removeEventListener('uni:sesion-rechazada', alRechazar);
    };
  }, []);

  const updateProfile = (patch) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      if (patch.avatar !== undefined) {
        next.avatar = patch.avatar;
      } else if (patch.name && (!prev.avatar || prev.avatar.length <= 4)) {
        next.avatar = initialsOf(patch.name);
      }
      guardarSesion(next);
      return next;
    });
  };

  /* Vuelve a leer el usuario de la API. Se usa cuando cambia algo que afecta la
     sesión (p. ej. Admisiones valida los documentos del estudiante) para que el
     menú y la matrícula se desbloqueen sin tener que cerrar sesión. */
  const refrescarSesion = async () => {
    if (!getToken()) return;
    try {
      const u = await yoApi();
      const session = sesionDeServidor(u);
      guardarSesion(session);
      setUser(session);
      setOffline(false);
    } catch {
      /* Sin red o token vencido: se deja la sesión como está. */
    }
  };

  /* Guarda el perfil y la foto en el servidor. Como el servidor es la fuente
     de verdad, la sesión se toma de su respuesta: así la foto nueva aparece en
     la topbar y en todas las tablas sin recargar. */
  const aplicarUsuarioServidor = (u) => {
    const session = sesionDeServidor(u);
    guardarSesion(session);
    setUser(session);
    return session;
  };
  const guardarPerfil = async (datos) => aplicarUsuarioServidor(await guardarPerfilServidor(datos));
  const cambiarFoto = async (imagen) => aplicarUsuarioServidor(await subirAvatar(imagen));
  const quitarFoto = async () => aplicarUsuarioServidor(await quitarAvatar());

  return (
    <AuthContext.Provider
      value={{
        user, token, offline, login, loginDemo, demoUsers, logout, updateProfile,
        cambiarPassword, refrescarSesion, roleLabels: ROLE_LABELS,
        guardarPerfil, cambiarFoto, quitarFoto,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
