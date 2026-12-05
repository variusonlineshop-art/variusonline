import { firebaseConfig } from './firebase-config.js';
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Mapear rutas por rol para redirección; ajusta rutas si usas distintas
const ROLE_ROUTES = {
    vendedor: '../../admin/vendedor.html',
    motorizado: '../../admin/motorizado.html',
    administrador: '' // administrador se queda en la página actual (no redirigir)
};
const LOGIN_URL = new URL('../../login.html', import.meta.url).href;

let resolved = false;

onAuthStateChanged(auth, async (user) => {
    if (!user) {
        // No autenticado => redirigir al login
        window.location.href = LOGIN_URL;
        return;
    }

    // Si autenticado, comprobar rol en la colección 'users'
    try {
        const userRef = doc(db, 'users', user.uid);
        const snap = await getDoc(userRef);
        const role = (snap.exists() && snap.data().role) ? snap.data().role : 'vendedor';
        if (role !== 'administrador') {
            const route = ROLE_ROUTES[role];
            // redirigir a la ruta correspondiente
            window.location.href = route ? new URL(route, import.meta.url).href : LOGIN_URL;
            return;
        }
        // si es administrador, dejamos continuar
        resolved = true;
    } catch (err) {
        console.error('auth-guard: error verificando rol', err);
        // En caso de error al verificar rol, redirigir al login por seguridad
        window.location.href = LOGIN_URL;
    }
});

// Export para que otras partes puedan comprobar (opcional)
export function isGuardResolved() {
    return resolved;
}