import { firebaseConfig } from "./firebase-config.js";
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, doc, updateDoc, getDoc, setDoc, deleteField } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const appAnalytics = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const dbAutonoma = getFirestore(appAnalytics);
const AnalyticsService = {
  registrarImpactoBaja: async (motivo, dbActiva) => {
    try {
      const database = dbActiva || window.db || dbAutonoma;
      if (!database) {
        console.warn("⏱️ [Analítica Varius Online]: No se detectó ninguna instancia de Firestore válida para la Baja.");
        return;
      }
      console.log("📡 [Analítica Varius]: Enviando ráfaga analítica real al emulador...");
      const globalRef = doc(database, "analytics_counters", "global_stats");
      const motivoKey = (motivo || "baja_sin_motivo").toLowerCase().trim().replace(/[^a-z0-9]/g, "_").replace(/__+/g, "_");
      const docSnap = await getDoc(globalRef);
      if (!docSnap.exists()) {
        const datosIniciales = {
          suscriptores: { activos: 9, bajas_totales: 1, tasa_retencion: 90 },
          whatsapp: { total_mensajes_enviados: 0, clicks_acumulados: 0 },
          top_motivos_baja: { [motivoKey]: 1 }
        };
        await setDoc(globalRef, datosIniciales);
        console.log("🟩 [Firestore Confirmado]: ¡Colección 'analytics_counters' creada!");
        return;
      }
      const dataGlobal = docSnap.data();
      const suscriptoresMap = dataGlobal.suscriptores || { activos: 10, bajas_totales: 0, tasa_retencion: 100 };
      const topMotivos = dataGlobal.top_motivos_baja || {};
      const nuevosActivos = Math.max(0, (suscriptoresMap.activos || 0) - 1);
      const nuevasBajasTotales = (suscriptoresMap.bajas_totales || 0) + 1;
      const totalHistorico = nuevosActivos + nuevasBajasTotales;
      const nuevaTasaRetencion = totalHistorico > 0 ? Math.round((nuevosActivos / totalHistorico) * 100) : 100;
      const conteoMotivoPrevio = topMotivos[motivoKey] || 0;
      await updateDoc(globalRef, {
        "suscriptores.activos": nuevosActivos,
        "suscriptores.bajas_totales": nuevasBajasTotales,
        "suscriptores.tasa_retencion": nuevaTasaRetencion,
        [`top_motivos_baja.${motivoKey}`]: conteoMotivoPrevio + 1
      });
      console.log("🟥 [Firestore Confirmado]: ¡El Radar ha registrado la fuga con éxito!");
    } catch (error) {
      console.error("❌ Error en el servidor de analíticas (Bajas):", error);
    }
  },
  registrarImpactoAlta: async (motivoPrevio, dbActiva) => {
    try {
      const database = dbActiva || window.db || dbAutonoma;
      if (!database) return;
      console.log("📡 [Analítica Varius]: Descontando fuga analítica por re-activación...");
      const globalRef = doc(database, "analytics_counters", "global_stats");
      const motivoKey = (motivoPrevio || "baja_sin_motivo").toLowerCase().trim().replace(/[^a-z0-9]/g, "_").replace(/__+/g, "_");
      const docSnap = await getDoc(globalRef);
      if (!docSnap.exists()) return; 
      const dataGlobal = docSnap.data();
      const suscriptoresMap = dataGlobal.suscriptores || { activos: 10, bajas_totales: 0, tasa_retencion: 100 };
      const topMotivos = dataGlobal.top_motivos_baja || {};
      const nuevosActivos = (suscriptoresMap.activos || 0) + 1;
      const nuevasBajasTotales = Math.max(0, (suscriptoresMap.bajas_totales || 0) - 1);
      const totalHistorico = nuevosActivos + nuevasBajasTotales;
      const nuevaTasaRetencion = totalHistorico > 0 ? Math.round((nuevosActivos / totalHistorico) * 100) : 100;
      const conteoMotivoPrevio = topMotivos[motivoKey] || 1;
      const nuevoConteoMotivo = Math.max(0, conteoMotivoPrevio - 1);
      const updateData = {
        "suscriptores.activos": nuevosActivos,
        "suscriptores.bajas_totales": nuevasBajasTotales,
        "suscriptores.tasa_retencion": nuevaTasaRetencion
      };
      if (nuevoConteoMotivo === 0) {
        updateData[`top_motivos_baja.${motivoKey}`] = deleteField();
      } else {
        updateData[`top_motivos_baja.${motivoKey}`] = nuevoConteoMotivo;
      }
      await updateDoc(globalRef, updateData);
      console.log("🟩 [Firestore Confirmado]: Fuga revertida con éxito en el Radar local.");
    } catch (error) {
      console.error("❌ Error al revertir impacto analítico en pits (Altas):", error);
    }
  },
  registrarImpactoNuevoSuscriptor: async (dbActiva) => {
    try {
      console.log("🔍 [Medicion 1]: Entrando a registrarImpactoNuevoSuscriptor...");
      console.log("🔍 [Medicion 2]: Parámetro dbActiva recibido:", dbActiva);
      console.log("🔍 [Medicion 3]: window.db global contiene:", window.db);
      let database = dbActiva || window.db || dbAutonoma;
      console.log("🔍 [Medicion 4]: Instancia preliminar seleccionada:", database);
      if (!database || (typeof database.type !== 'string' && !database.app)) {
        console.warn("⚠️ [Medicion ALERT]: Instancia de base de datos inválida o vacía. Forzando extracción nativa...");
        const { getFirestore } = await import("https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js");
        database = getFirestore();
        console.log("🔍 [Medicion 5]: Nueva instancia nativa generada en caliente:", database);
      }
      if (!database) {
        console.error("❌ [Medicion CRÍTICA]: Fue imposible recuperar o inicializar Firestore. Motores apagados.");
        return;
      }
      console.log("▶️ [Analítica Varius]: Incrementando contador por nuevo ingreso a pista...");
      const { doc, getDoc, updateDoc } = await import("https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js");
      console.log("🔍 [Medicion 6]: Creando referencia al documento global_stats...");
      const globalRef = doc(database, "analytics_counters", "global_stats");
      console.log("🔍 [Medicion 7]: Referencia generada con éxito:", globalRef);
      console.log("🔍 [Medicion 8]: Solicitando snapshot al emulador...");
      const docSnap = await getDoc(globalRef);
      console.log("🔍 [Medicion 9]: Snapshot recibido. ¿Existe el documento?:", docSnap.exists());
      if (!docSnap.exists()) {
        console.warn("⚠️ [Analítica]: El documento 'global_stats' no existe en el emulador.");
        return;
      }
      const dataGlobal = docSnap.data();
      const suscriptoresMap = dataGlobal.suscriptores || { activos: 10, bajas_totales: 0, tasa_retencion: 100 };
      const nuevosActivos = (suscriptoresMap.activos || 0) + 1;
      const bajasTotales = suscriptoresMap.bajas_totales || 0;
      const totalHistorico = nuevosActivos + bajasTotales;
      const nuevaTasaRetencion = totalHistorico > 0 ? Math.round((nuevosActivos / totalHistorico) * 100) : 100;
      console.log(`🔍 [Medicion 10]: Valores viejos (Activos: ${suscriptoresMap.activos}). Valores nuevos (Activos: ${nuevosActivos})`);
      await updateDoc(globalRef, {
        "suscriptores.activos": nuevosActivos,
        "suscriptores.tasa_retencion": nuevaTasaRetencion
      });
      console.log(`🚀 [Firestore Confirmado]: Contador sincronizado. Total activos: ${nuevosActivos}`);
    } catch (error) {
      console.error("❌ [Medicion ERROR CRÍTICO]: El flujo colapsó en la siguiente línea:", error);
    }
  }
};
window.AnalyticsService = AnalyticsService;