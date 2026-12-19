import {
    addDoc,
    collection,
    doc,
    getDocs,
    query,
    serverTimestamp,
    updateDoc,
    where,
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";
import { db } from "/assets/js/auth.js";
window.db = db;
function renderFeedbackPrestige(mensaje, tipo = "success") {
  const box = document.getElementById("msgFeedbackLead");
  if (!box) {
    alert(mensaje);
    return;
  }
  box.className =
    "min-h-[40px] mt-3 p-3 rounded-xl border text-[10px] font-black uppercase tracking-wider flex items-center gap-2 animate-in fade-in duration-300";
  box.classList.remove("hidden");

  if (tipo === "error" || tipo === "warning") {
    box.classList.add(
      "border-amber-500/20",
      "bg-amber-500/10",
      "text-amber-400",
    );
    box.innerHTML = `<i class="fa-solid fa-triangle-exclamation animate-pulse"></i> <span>${mensaje}</span>`;
  } else {
    box.classList.add(
      "border-emerald-500/20",
      "bg-emerald-500/10",
      "text-emerald-400",
    );
    box.innerHTML = `<i class="fa-solid fa-circle-check"></i> <span>${mensaje}</span>`;
  }
  setTimeout(() => {
    box.classList.add("hidden");
  }, 5000);
}
window.registrarSuscripcionVarius = async function (
  nombre,
  email,
  telefono,
  tipoCliente = "retail",
  intereses = ["GENERAL"],
) {
  const cleanEmail = String(email).trim().toLowerCase();
  const cleanNombre = String(nombre).trim().toUpperCase();
  const cleanPhone = String(telefono).trim();

  if (!cleanEmail || !cleanPhone) {
    renderFeedbackPrestige(
      "⚠️ Telemetría incompleta. Datos requeridos.",
      "warning",
    );
    return { success: false, msg: "Campos vacíos" };
  }

  try {
    console.log(
      `🔍 [Newsletter Engine]: Iniciando escaneo cruzado en la colección 'suscripciones'...`,
    );
    const subsRef = collection(db, "suscripciones");

    // 1. Validar Duplicado de Email
    const qEmail = query(subsRef, where("email", "==", cleanEmail));
    const snapEmail = await getDocs(qEmail);
    if (!snapEmail.empty) {
      renderFeedbackPrestige(
        "✨ ¡Ya Formas Parte Varius! Este correo ya está Suscrito.",
        "warning",
      );
      return { success: false, msg: "Email Duplicado" };
    }

    // 2. Validar Duplicado de Teléfono
    const qPhone = query(subsRef, where("telefono", "==", cleanPhone));
    const snapPhone = await getDocs(qPhone);
    if (!snapPhone.empty) {
      renderFeedbackPrestige(
        "Este teléfono ya está asignado a otro lead.",
        "warning",
      );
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
      region: "Distrito Capital",
    };

    // Guardar el documento de forma en Firestore
    await addDoc(subsRef, nuevoSuscriptor);
    console.log(
      "🟩 [Newsletter Engine]: Suscriptor guardado con éxito con intereses:",
      intereses,
    );

    try {
      console.log(
        "📡 [Newsletter Engine]: Calculando KPIs analíticos en tiempo real...",
      );
      const snapActivos = await getDocs(
        query(subsRef, where("status", "==", "ACTIVO")),
      );
      const snapBajas = await getDocs(
        query(subsRef, where("status", "==", "BAJA")),
      );

      const realesActivos = snapActivos.size;
      const realesBajas = snapBajas.size;
      const totalHistorico = realesActivos + realesBajas;
      const nuevaTasaRetencion =
        totalHistorico > 0
          ? Math.round((realesActivos / totalHistorico) * 100)
          : 100;

      console.log(
        `📊 [Métricas Locales]: Activos calculados: ${realesActivos} | Bajas calculadas: ${realesBajas}`,
      );

      const globalRef = doc(db, "analytics_counters", "global_stats");
      await updateDoc(globalRef, {
        "suscriptores.activos": realesActivos,
        "suscriptores.bajas_totales": realesBajas,
        "suscriptores.tasa_retencion": nuevaTasaRetencion,
      });
      console.log(
        `🚀 [Newsletter Engine]: ¡Contador global_stats actualizado de forma directa!`,
      );
    } catch (analyticsError) {
      // El catch interno absorbe el bloqueo de permisos, permitiendo que la interfaz del cliente no muera
      console.warn(
        "⚠️ [Newsletter Engine - Modo Público]: Actualización analítica omitida por restricciones de rol comercial (Protección de Firestore).",
      );
    }

    renderFeedbackPrestige(
      "🏁 ¡Bienvenidos a Varius! Suscripción Exitosa.",
      "success",
    );
    dispararBienvenidaWhatsAppSuscriptor(cleanEmail, cleanPhone, intereses);
    return { success: true, msg: "Guardado" };
  } catch (error) {
    console.error("❌ Fallo crítico en el motor público:", error);
    renderFeedbackPrestige(
      "Error de conexión interna con el servidor.",
      "error",
    );
    return { success: false, error };
  }
};
function normalizarTelefonoVenezuelaWA(telefono) {
  let digits = String(telefono || "").replace(/\D/g, "");
  if (digits.startsWith("0")) {
    digits = "58" + digits.slice(1);
  } else if (!digits.startsWith("58") && digits.length === 10) {
    digits = "58" + digits;
  }
  return digits;
}

function dispararBienvenidaWhatsAppSuscriptor(
  email,
  telefono,
  intereses = ["GENERAL"],
) {
  const categoriasTexto =
    Array.isArray(intereses) && intereses.length > 0
      ? intereses.join(", ")
      : "Todas las categorías";

  // Número oficial de atención Varius (toma el de catalogo.html o cámbialo si deseas usar el del suscriptor)
  const numeroDestinoWA = "584126880417";
  // Si prefieres abrir hacia el número del suscriptor:
  // const numeroDestinoWA = normalizarTelefonoVenezuelaWA(telefono);

  const mensaje = [
    "👑 *¡Hola Equipo Varius! Acabo de unirme a la Audiencia VIP.*",
    "",
    `📧 *Correo:* ${email}`,
    `📱 *Teléfono:* ${telefono}`,
    `🏷️ *Categorías de interés:* ${categoriasTexto}`,
    "",
    "Aquí tienen mis datos para completar mi perfil VIP:",
    "• *Nombre completo:* ",
    "• *Sexo:* ",
    "• *Región / Ciudad:* ",
  ].join("\n");

  const urlWA = `https://wa.me/${numeroDestinoWA}?text=${encodeURIComponent(mensaje)}`;
  window.open(urlWA, "_blank", "noopener,noreferrer");
}
