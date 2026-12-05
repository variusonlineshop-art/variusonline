import {
    getApps,
    initializeApp,
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-app.js";
import {
    addDoc,
    collection,
    doc,
    getFirestore,
    onSnapshot,
    query,
    serverTimestamp,
    updateDoc,
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const db = getFirestore(app);
let unsubscribeConceptos = null;

window.abrirModalConceptos = function () {
  const modal = document.getElementById("modalConceptosGlobal");
  if (modal) {
    modal.classList.remove("hidden");
    modal.style.display = "flex";
    window.limpiarFormularioConceptosTotal();
    escucharConceptosEnTiempoReal();
  }
};

window.cerrarModalConceptos = function () {
  const modal = document.getElementById("modalConceptosGlobal");
  if (modal) {
    modal.classList.add("hidden");
    modal.style.display = "none";
    if (unsubscribeConceptos) {
      unsubscribeConceptos();
      unsubscribeConceptos = null;
    }
  }
};

window.seleccionarOpcionCustomProceso = function (
  valor,
  textoMostrar,
  clasesIcono,
) {
  document.getElementById("conceptTipoProceso").value = valor;
  document.getElementById("btnDropdownProcesoSelected").innerHTML = `
        <span class="flex items-center gap-2.5 font-sans font-bold text-slate-800 text-[11px]">
            <i class="fa-solid ${clasesIcono} text-sm"></i> <span>${textoMostrar}</span>
        </span>
        <i class="fa-solid fa-chevron-down text-slate-400 text-[10px]"></i>
    `;
  document.getElementById("dropdownProcesoCustom").classList.add("hidden");
};

window.seleccionarOpcionCustomInventario = function (
  valor,
  textoMostrar,
  clasesIcono,
) {
  document.getElementById("conceptAccionInventario").value = valor;
  document.getElementById("btnDropdownInventarioSelected").innerHTML = `
        <span class="flex items-center gap-2.5 font-sans font-bold text-slate-800 text-[11px]">
            <i class="fa-solid ${clasesIcono} text-sm"></i> <span>${textoMostrar}</span>
        </span>
        <i class="fa-solid fa-chevron-down text-slate-400 text-[10px]"></i>
    `;
  document.getElementById("dropdownInventarioCustom").classList.add("hidden");
};

function escucharConceptosEnTiempoReal() {
  const container = document.getElementById("listaConceptosExistentes");
  if (!container) return;
  const q = query(collection(db, "conceptos"));
  unsubscribeConceptos = onSnapshot(q, (snapshot) => {
    container.innerHTML = "";
    if (snapshot.empty) {
      container.innerHTML = `<p class="text-center text-[10px] font-bold uppercase text-slate-400 py-6 tracking-wider font-sans italic">No hay conceptos registrados</p>`;
      return;
    }
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      const idDoc = docSnap.id;
      const statusReal = String(data.status || "ACTIVO")
        .toUpperCase()
        .trim();
      const item = document.createElement("div");

      // 🌟 Tarjeta optimizada con mejor espaciado y estructura clara
      item.className = `flex items-center justify-between p-3.5 rounded-2xl bg-white border font-sans shadow-sm gap-3 transition-all duration-200 animate-in fade-in ${statusReal === "INACTIVO" ? "bg-slate-50/70 border-slate-200 opacity-60" : "border-slate-200/80 hover:border-indigo-200"}`;

      let colorBadgeProceso = "bg-slate-100 text-slate-600 border-slate-200/60";
      let iconoProcesoHTML = `<i class="fa-solid fa-tags text-xs"></i>`;
      if (data.tipoProceso === "COMPRAS") {
        colorBadgeProceso =
          "bg-emerald-50 text-emerald-700 border-emerald-200/60";
        iconoProcesoHTML = `<i class="fa-solid fa-cart-plus text-xs"></i>`;
      } else if (data.tipoProceso === "DESPACHOS") {
        colorBadgeProceso = "bg-indigo-50 text-indigo-700 border-indigo-200/60";
        iconoProcesoHTML = `<i class="fa-solid fa-truck-fast text-xs"></i>`;
      } else if (data.tipoProceso === "DEVOLUCION") {
        colorBadgeProceso = "bg-rose-50 text-rose-700 border-rose-200/60";
        iconoProcesoHTML = `<i class="fa-solid fa-rotate-left text-xs"></i>`;
      } else if (data.tipoProceso === "COBRANZA") {
        colorBadgeProceso = "bg-blue-50 text-blue-700 border-blue-200/60";
        iconoProcesoHTML = `<i class="fa-solid fa-wallet text-xs"></i>`;
      }

      let accionLimpia = data.accionInventario || "NADA";
      let colorBadgeInventario =
        "bg-slate-50 text-slate-600 border-slate-200/60";
      let estructuraIconoHTML = `<i class="fa-solid fa-ban text-xs"></i>`;
      if (accionLimpia === "SUMAR") {
        colorBadgeInventario =
          "bg-emerald-50 text-emerald-700 border-emerald-200/60";
        estructuraIconoHTML = `<i class="fa-solid fa-plus text-xs"></i>`;
      } else if (accionLimpia === "RESTAR") {
        colorBadgeInventario = "bg-rose-50 text-rose-700 border-rose-200/60";
        estructuraIconoHTML = `<i class="fa-solid fa-minus text-xs"></i>`;
      }

      item.innerHTML = `
                <div class="min-w-0 flex-1 space-y-1.5 font-sans antialiased" style="text-rendering: optimizeLegibility;">
                    <div class="flex items-center gap-2">
                        <h5 class="text-[11px] font-black text-slate-800 uppercase tracking-wide truncate leading-none">${data.nombreConcepto}</h5>
                        ${statusReal === "INACTIVO" ? '<span class="px-1.5 py-0.5 rounded bg-rose-100 text-rose-600 font-black text-[7px] tracking-widest uppercase leading-none">INACTIVO</span>' : ""}
                    </div>
                    <div class="flex items-center gap-2 flex-wrap">
                        <span class="px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider border flex items-center gap-1.5 ${colorBadgeProceso} leading-none">
                            ${iconoProcesoHTML} <span>${data.tipoProceso}</span>
                        </span>
                        <span class="px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider border flex items-center gap-1.5 ${colorBadgeInventario} leading-none">
                            ${estructuraIconoHTML} <span>Stock: ${accionLimpia}</span>
                        </span>
                    </div>
                </div>
                <div class="flex items-center gap-2 flex-shrink-0">
                    <button type="button" onclick="window.cargarConceptoParaEditar('${idDoc}', '${data.nombreConcepto.replace(/'/g, "\\'")}', '${data.tipoProceso}', '${data.accionInventario}')"
                        class="w-8 h-8 rounded-xl bg-slate-50 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 border border-slate-200/80 hover:border-indigo-200 transition-all flex items-center justify-center shadow-sm active:scale-95 cursor-pointer" title="Editar Concepto">
                        <i class="fa-solid fa-pen-to-square text-xs"></i>
                    </button>
                    <button type="button" onclick="window.toggleEstatusLogicoConcepto('${idDoc}', '${statusReal}')"
                        class="w-8 h-8 rounded-xl bg-slate-50 border border-slate-200/80 transition-all flex items-center justify-center shadow-sm active:scale-95 cursor-pointer ${statusReal === "INACTIVO" ? "text-emerald-600 hover:bg-emerald-50 hover:border-emerald-200" : "text-slate-500 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200"}" title="${statusReal === "INACTIVO" ? "Reactivar" : "Desactivar"}">
                        <i class="fa-solid ${statusReal === "INACTIVO" ? "fa-user-check" : "fa-user-slash"} text-xs"></i>
                    </button>
                </div>
            `;
      container.appendChild(item);
    });
  });
}

window.cargarConceptoParaEditar = function (idDoc, nombre, proceso, accion) {
  document.getElementById("conceptEditId").value = idDoc;
  document.getElementById("conceptNombre").value = nombre;
  let iconoProc =
    proceso === "COMPRAS"
      ? "fa-cart-plus"
      : proceso === "DESPACHOS"
        ? "fa-truck-fast"
        : proceso === "DEVOLUCION"
          ? "fa-rotate-left"
          : "fa-wallet";
  window.seleccionarOpcionCustomProceso(
    proceso,
    `Proceso: ${proceso.charAt(0) + proceso.slice(1).toLowerCase()}`,
    `${iconoProc} text-emerald-500`,
  );
  let iconoInv =
    accion === "SUMAR"
      ? "fa-plus"
      : accion === "RESTAR"
        ? "fa-minus"
        : "fa-ban";
  let textoInv =
    accion === "SUMAR"
      ? "Reingresar / Sumar al Stock"
      : accion === "RESTAR"
        ? "Descontar / Restar del Stock"
        : "Ninguna Operación (Nada)";
  window.seleccionarOpcionCustomInventario(
    accion,
    textoInv,
    `${iconoInv} text-emerald-500`,
  );
  const submitBtn = document.getElementById("btnSubmitConceptoForm");
  if (submitBtn)
    submitBtn.innerHTML =
      '<i class="fa-solid fa-floppy-disk mr-1.5"></i> Actualizar Concepto';
  document.getElementById("conceptNombre").focus();
};

window.limpiarFormularioConceptosTotal = function () {
  document.getElementById("conceptEditId").value = "";
  document.getElementById("conceptNombre").value = "";
  window.seleccionarOpcionCustomProceso(
    "COMPRAS",
    "Proceso: Compras",
    "fa-cart-plus text-emerald-500",
  );
  window.seleccionarOpcionCustomInventario(
    "NADA",
    "Ninguna Operación (Nada)",
    "fa-ban text-emerald-500",
  );
  const submitBtn = document.getElementById("btnSubmitConceptoForm");
  if (submitBtn) submitBtn.innerHTML = "Guardar Conceptos";
};

document
  .getElementById("formConceptosAdmin")
  ?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const inputEditId = document.getElementById("conceptEditId").value.trim();
    const inputProceso = document.getElementById("conceptTipoProceso");
    const inputAccion = document.getElementById("conceptAccionInventario");
    const inputNombre = document.getElementById("conceptNombre");
    const submitBtn = document.getElementById("btnSubmitConceptoForm");
    if (!inputProceso || !inputAccion || !inputNombre) return;

    const nombreLimpio = inputNombre.value.trim().toUpperCase();
    const procesoSeleccionado = inputProceso.value;
    const accionSeleccionada = inputAccion.value;

    const lanzarNotificacionSincronizada = (titulo, mensaje, tipo) => {
      if (typeof window.showVariusNotification === "function") {
        window.showVariusNotification(titulo, mensaje, tipo);
      } else {
        let container = document.getElementById("toast-container");
        if (!container) {
          container = document.createElement("div");
          container.id = "toast-container";
          container.className =
            "fixed top-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3 px-4 w-full max-w-sm";
          document.body.appendChild(container);
        }
        container.style.setProperty("z-index", "999999", "important");
        const toast = document.createElement("div");
        const conf = {
          success: {
            icon: "fa-check-circle",
            color: "bg-emerald-500",
            light: "bg-emerald-50",
            text: "text-emerald-700",
          },
          warning: {
            icon: "fa-triangle-exclamation",
            color: "bg-amber-500",
            light: "bg-amber-50",
            text: "text-amber-800",
          },
        }[tipo] || {
          icon: "fa-circle-info",
          color: "bg-indigo-500",
          light: "bg-indigo-50",
          text: "text-indigo-700",
        };
        toast.className = `flex items-center w-full p-4 rounded-[1.8rem] shadow-[0_25px_60px_rgba(0,0,0,0.2)] border border-white/90 ${conf.light} animate-slide-down`;
        toast.innerHTML = `
                <div class="flex-shrink-0 w-11 h-11 ${conf.color} text-white rounded-2xl flex items-center justify-center shadow-lg"><i class="fa-solid ${conf.icon} text-lg"></i></div>
                <div class="ml-4 flex-1">
                    <h4 class="text-[11px] font-sans font-black uppercase tracking-[0.15em] ${conf.text} leading-none">${titulo}</h4>
                    <p class="text-[10px] text-slate-500 font-sans font-bold leading-tight mt-1">${mensaje}</p>
                </div>`;
        container.appendChild(toast);
        setTimeout(() => {
          toast.style.opacity = "0";
          setTimeout(() => toast.remove(), 500);
        }, 4000);
      }
    };

    try {
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML =
          '<i class="fa-solid fa-circle-notch fa-spin mr-2"></i> Transaccionando...';
      }
      if (inputEditId) {
        await updateDoc(doc(db, "conceptos", inputEditId), {
          nombreConcepto: nombreLimpio,
          tipoProceso: procesoSeleccionado,
          accionInventario: accionSeleccionada,
          updatedAt: serverTimestamp(),
        });
        lanzarNotificacionSincronizada(
          "Concepto Actualizado",
          "Los cambios se guardaron con éxito.",
          "success",
        );
      } else {
        await addDoc(collection(db, "conceptos"), {
          nombreConcepto: nombreLimpio,
          tipoProceso: procesoSeleccionado,
          accionInventario: accionSeleccionada,
          status: "ACTIVO",
          createdAt: serverTimestamp(),
        });
        lanzarNotificacionSincronizada(
          "Concepto Guardado",
          "Nuevo concepto guardado con éxito.",
          "success",
        );
      }
      window.limpiarFormularioConceptosTotal();
    } catch (error) {
      console.error("❌ Error en persistencia de conceptos:", error);
      lanzarNotificacionSincronizada(
        "Error de Servidor",
        "No se guardaron los cambios.",
        "error",
      );
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
      }
    }
  });

window.toggleEstatusLogicoConcepto = async function (idDoc, statusActual) {
  const nuevoEstado = statusActual === "INACTIVO" ? "ACTIVO" : "INACTIVO";
  let confirmModal = document.getElementById("varius-confirm-dialog");
  if (!confirmModal) {
    confirmModal = document.createElement("div");
    confirmModal.id = "varius-confirm-dialog";
    confirmModal.className =
      "fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[9999] animate-in fade-in duration-200 font-sans select-none px-4";
    document.body.appendChild(confirmModal);
  }
  const configAlerta =
    nuevoEstado === "INACTIVO"
      ? {
          icon: "fa-user-slash",
          color: "bg-rose-50 text-rose-600 shadow-rose-100",
          btn: "bg-rose-600 hover:bg-rose-700 shadow-rose-200",
          titulo: "Suspension de Concepto",
          msg: "Este Concepto dejará de estar Disponible.",
        }
      : {
          icon: "fa-user-check",
          color: "bg-emerald-50 text-emerald-600 shadow-emerald-100",
          btn: "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200",
          titulo: "Reactivar Concepto",
          msg: "El Concepto Volverá a estar Disponible",
        };

  confirmModal.innerHTML = `
        <div class="bg-white p-6 rounded-[2.2rem] shadow-[0_25px_60px_rgba(0,0,0,0.15)] border border-slate-100 w-full max-w-sm flex flex-col scale-in duration-200">
            <div class="flex items-center gap-3.5 mb-2 text-left">
                <div class="w-11 h-11 rounded-2xl ${configAlerta.color} flex items-center justify-center shadow-lg flex-shrink-0">
                    <i class="fa-solid ${configAlerta.icon} text-sm"></i>
                </div>
                <div>
                    <h4 class="text-slate-800 font-black text-[12px] uppercase tracking-wider">${configAlerta.titulo}</h4>
                    <p class="text-slate-400 text-[9px] font-bold uppercase tracking-tight mt-0.5">Acciones de Conceptos</p>
                </div>
            </div>
            <hr class="border-slate-100 my-3.5" />
            <p class="text-[10px] text-slate-500 font-medium text-left leading-relaxed mb-6 px-1 uppercase tracking-wide">
                ${configAlerta.msg}
            </p>
            <div class="flex items-center gap-2.5">
                <button type="button" onclick="document.getElementById('varius-confirm-dialog').remove()"
                        class="flex-1 py-3 bg-slate-50 hover:bg-slate-100 text-slate-500 border border-slate-200/60 font-black uppercase tracking-widest text-[9px] rounded-xl transition-all active:scale-95 cursor-pointer">
                    Cancelar
                </button>
                <button type="button" id="btnProcesarMutacionLogica"
                        class="flex-1 py-3 ${configAlerta.btn} text-white font-black uppercase tracking-widest text-[9px] rounded-xl transition-all shadow-lg active:scale-95 cursor-pointer">
                    Confirmar
                </button>
            </div>
        </div>
    `;

  document.getElementById("btnProcesarMutacionLogica").onclick = async () => {
    try {
      confirmModal.remove();
      await updateDoc(doc(db, "conceptos", idDoc), {
        status: nuevoEstado,
      });
      if (typeof window.showVariusNotification === "function") {
        window.showVariusNotification(
          nuevoEstado === "ACTIVO"
            ? "Concepto Reactivado"
            : "Concepto Inactivo",
          `La regla mutó a estado ${nuevoEstado.toLowerCase()} de forma segura.`,
          nuevoEstado === "ACTIVO" ? "success" : "warning",
        );
      }
    } catch (error) {
      console.error("❌ Error en mutación lógica de status:", error);
      if (typeof window.showVariusNotification === "function") {
        window.showVariusNotification(
          "Error de Conexión",
          "No se pudo alterar el estatus en Firebase.",
          "error",
        );
      }
    }
  };
};

document.addEventListener("click", (e) => {
  const dropProceso = document.getElementById("dropdownProcesoCustom");
  const dropInventario = document.getElementById("dropdownInventarioCustom");
  const btnProceso = document.getElementById("btnDropdownProcesoSelected");
  const btnInventario = document.getElementById(
    "btnDropdownInventarioSelected",
  );
  if (
    dropProceso &&
    btnProceso &&
    !btnProceso.contains(e.target) &&
    !dropProceso.contains(e.target)
  ) {
    dropProceso.classList.add("hidden");
  }
  if (
    dropInventario &&
    btnInventario &&
    !btnInventario.contains(e.target) &&
    !dropInventario.contains(e.target)
  ) {
    dropInventario.classList.add("hidden");
  }
});
