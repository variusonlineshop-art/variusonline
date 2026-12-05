import { firebaseConfig } from "./firebase-config.js";
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-app.js";
import { 
    getFirestore, collection, getDocs, query, where, addDoc, doc, getDoc, updateDoc, serverTimestamp 
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";
const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const db = getFirestore(app);
window.db = db;
function renderFeedbackPrestige(mensaje, tipo = "success") {
    const box = document.getElementById('msgFeedbackLead');
    if (!box) {
        alert(mensaje);
        return;
    }
    box.className = "min-h-[40px] mt-3 p-3 rounded-xl border text-[10px] font-black uppercase tracking-wider flex items-center gap-2 animate-in fade-in duration-300";
    box.classList.remove('hidden');

    if (tipo === "error" || tipo === "warning") {
        box.classList.add('border-amber-500/20', 'bg-amber-500/10', 'text-amber-400');
        box.innerHTML = `<i class="fa-solid fa-triangle-exclamation animate-pulse"></i> <span>${mensaje}</span>`;
    } else {
        box.classList.add('border-emerald-500/20', 'bg-emerald-500/10', 'text-emerald-400');
        box.innerHTML = `<i class="fa-solid fa-circle-check"></i> <span>${mensaje}</span>`;
    }
    setTimeout(() => { box.classList.add('hidden'); }, 5000);
}
window.registrarSuscripcionVarius = async function(nombre, email, telefono, tipoCliente = "retail", intereses = ["GENERAL"]) {
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanNombre = String(nombre).trim().toUpperCase();
    const cleanPhone = String(telefono).trim(); 
    
    if (!cleanEmail || !cleanPhone) {
        renderFeedbackPrestige("⚠️ Telemetría incompleta. Datos requeridos.", "warning");
        return { success: false, msg: "Campos vacíos" };
    }
    
    try {
        console.log(`🔍 [Newsletter Engine]: Iniciando escaneo cruzado en la colección 'suscripciones'...`);
        const subsRef = collection(db, "suscripciones"); 
        
        // 1. Validar Duplicado de Email
        const qEmail = query(subsRef, where("email", "==", cleanEmail));
        const snapEmail = await getDocs(qEmail);
        if (!snapEmail.empty) {
            renderFeedbackPrestige("✨ ¡Ya Formas Parte Varius! Este correo ya está Suscrito.", "warning");
            return { success: false, msg: "Email Duplicado" };
        }
        
        // 2. Validar Duplicado de Teléfono
        const qPhone = query(subsRef, where("telefono", "==", cleanPhone));
        const snapPhone = await getDocs(qPhone);
        if (!snapPhone.empty) {
            renderFeedbackPrestige("Este teléfono ya está asignado a otro lead.", "warning");
            return { success: false, msg: "Teléfono Duplicado" };
        }
        
        // 3. Estructura del documento con segmentación integrada
        const nuevoSuscriptor = {
            nombre: cleanNombre,
            email: cleanEmail,
            telefono: cleanPhone,          
            grupo: "GENERAL",
            origen: "CATALOGO_FOOTER",
            status: "ACTIVO",              
            fechaSuscripcion: serverTimestamp(),
            intereses: intereses, // Asignación de los badges seleccionados
            edad: null,
            region: "Distrito Capital"
        };
        
        // Guardar el documento de forma en Firestore
        await addDoc(subsRef, nuevoSuscriptor);
        console.log("🟩 [Newsletter Engine]: Suscriptor guardado con éxito con intereses:", intereses);
        
        try {
            console.log("📡 [Newsletter Engine]: Calculando KPIs analíticos en tiempo real...");
            const snapActivos = await getDocs(query(subsRef, where("status", "==", "ACTIVO")));
            const snapBajas = await getDocs(query(subsRef, where("status", "==", "BAJA")));
            
            const realesActivos = snapActivos.size;
            const realesBajas = snapBajas.size;
            const totalHistorico = realesActivos + realesBajas;
            const nuevaTasaRetencion = totalHistorico > 0 ? Math.round((realesActivos / totalHistorico) * 100) : 100;
            
            console.log(`📊 [Métricas Locales]: Activos calculados: ${realesActivos} | Bajas calculadas: ${realesBajas}`);
            
            const globalRef = doc(db, "analytics_counters", "global_stats");
            await updateDoc(globalRef, {
                "suscriptores.activos": realesActivos,
                "suscriptores.bajas_totales": realesBajas,
                "suscriptores.tasa_retencion": nuevaTasaRetencion
            });
            console.log(`🚀 [Newsletter Engine]: ¡Contador global_stats actualizado de forma directa!`);
        } catch (analyticsError) {
            // El catch interno absorbe el bloqueo de permisos, permitiendo que la interfaz del cliente no muera
            console.warn("⚠️ [Newsletter Engine - Modo Público]: Actualización analítica omitida por restricciones de rol comercial (Protección de Firestore).");
        }
        
        renderFeedbackPrestige("🏁 ¡Bienvenidos a Varius! Suscripción Exitosa.", "success");
        return { success: true, msg: "Guardado" };

    } catch (error) {
        console.error("❌ Fallo crítico en el motor público:", error);
        renderFeedbackPrestige("Error de conexión interna con el servidor.", "error");
        return { success: false, error };
    }
};