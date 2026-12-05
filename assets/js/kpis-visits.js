import { initializeApp } from "https://www.gstatic.com/firebasejs/10.0.0/firebase-app.js";
import {
    getAuth,
    onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/10.0.0/firebase-auth.js";
import {
    collection,
    getDocs,
    getFirestore,
    onSnapshot,
    orderBy,
    query,
} from "https://www.gstatic.com/firebasejs/10.0.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const VISITS_PAGE_URL = new URL("../../admin/visits.html", import.meta.url).href;

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

let allVisits = [];
let paginaActual = 1;
const registrosPorPagina = 5;

const tiempoInicioCarga = performance.now();
let cronometroFinalizado = false;
let felicitacionDisparada = false;
let usuarioAutenticado = false;

const META_VISITAS = 25; // Ajusta esta meta según el objetivo que desees disparar

onAuthStateChanged(auth, (user) => {
  usuarioAutenticado = Boolean(user);
  if (usuarioAutenticado) {
    console.log(
      "🔐 [KPI Engine]: Sesión activa detectada (tráfico interno identificado).",
    );
  }
});

function window_dispararAnimacionMetaCumplida(meta) {
  console.log("🏆 [VARIUS OMNICHANNEL]: ¡META ALCANZADA!");
  const logroHTML = `
  <div id="varius-logro-meta" role="status" aria-live="polite"
       class="fixed bottom-5 right-5 z-[99999] max-w-sm w-full overflow-hidden rounded-2xl border border-emerald-400/60 bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950/80 p-5 shadow-2xl shadow-emerald-950/60 backdrop-blur-md font-sans transition-all duration-500">
    <div class="flex items-start gap-4">
      <div class="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-2xl shadow-inner">
        <span>🏆</span>
        <span class="absolute -top-1 -right-1 flex h-3 w-3">
          <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
          <span class="relative inline-flex h-3 w-3 rounded-full bg-emerald-400"></span>
        </span>
      </div>
      <div class="flex-1 min-w-0">
        <div class="flex items-center justify-between gap-2 mb-1">
          <span class="inline-flex items-center rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300 border border-emerald-500/30">
            Objetivo Logrado
          </span>
          <span class="text-[10px] font-bold uppercase tracking-widest text-emerald-400/90">
            100%
          </span>
        </div>
        <h4 class="text-sm font-black tracking-wide text-white uppercase">
          ¡Meta de Tráfico Alcanzada!
        </h4>
        <p class="mt-1 text-xs leading-relaxed text-slate-300">
          Felicitaciones al <strong class="font-bold text-white">Equipo de VariusOnline</strong> por alcanzar la meta de
          <span class="mx-0.5 rounded bg-emerald-500/20 px-1.5 py-0.5 font-extrabold text-emerald-300">${meta.toLocaleString()}</span>
          visitas. ¡A fondo!
        </p>
      </div>
    </div>
    <div class="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
      <div class="h-full w-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-300"></div>
    </div>
  </div>`;
  document.body.insertAdjacentHTML("beforeend", logroHTML);
  setTimeout(() => {
    const tarjetaLogro = document.getElementById("varius-logro-meta");
    if (tarjetaLogro) {
      tarjetaLogro.style.transition = "all 0.5s ease";
      tarjetaLogro.style.opacity = "0";
      tarjetaLogro.style.transform = "translateY(20px)";
      setTimeout(() => tarjetaLogro.remove(), 500);
    }
  }, 6000);
}

// --- Escucha de datos en tiempo real (Solo Hoy) ---
function listenGlobalVisits() {
  const q = query(collection(db, "visits"), orderBy("fecha_registro", "desc"));

  onSnapshot(q, (querySnapshot) => {
    if (usuarioAutenticado) {
      console.log(
        "🚫 [Bypass Activo]: Sesión administrativa activa. Omitiendo actualización visual del KPI.",
      );
      return;
    }

    const hoy = new Date().toISOString().split("T")[0];
    allVisits = [];

    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      if (
        data.tipo_usuario === "admin" ||
        data.tipo_usuario === "colaborador"
      ) {
        return;
      }

      const fechaVisita = data.fecha_registro
        ? String(data.fecha_registro).split("T")[0]
        : "";

      if (fechaVisita === hoy) {
        allVisits.push({ id: docSnap.id, ...data });
      }
    });

    const totalHoy = allVisits.length;

    const kpiElement = document.getElementById("kpi-visitas-carrito-value");
    if (kpiElement) kpiElement.textContent = totalHoy;

    if (!cronometroFinalizado) {
      const tiempoTotalSegundos = (
        (performance.now() - tiempoInicioCarga) /
        3000
      ).toFixed(2);
      console.log(
        `[TELEMETRÍA]: KPI de visitas cargado en ${tiempoTotalSegundos}s (${totalHoy} registros de hoy).`,
      );
      cronometroFinalizado = true;
    }

    const progressBar = document.getElementById("kpi-visitas-bar");
    if (progressBar) {
      const porcentaje = Math.min((totalHoy / META_VISITAS) * 100, 100);
      progressBar.style.width = `${porcentaje}%`;
    }

    if (totalHoy >= META_VISITAS && !felicitacionDisparada) {
      window_dispararAnimacionMetaCumplida(META_VISITAS);
      felicitacionDisparada = true;
    }

    const modal = document.getElementById("modal-visitas-carrito");
    if (modal && !modal.classList.contains("hidden")) {
      renderizarEstructuraModal();
    }
  });
}

async function abrirModalVisitasCarrito() {
  paginaActual = 1;
  const bodyModal = document.getElementById("modalVisitasCarritoBody");
  if (bodyModal) {
    bodyModal.innerHTML = `<div class="p-10 text-center text-xs text-slate-400 font-medium">📡 Extrayendo telemetría limpia de clientes...</div>`;
  }

  const modal = document.getElementById("modal-visitas-carrito");
  if (modal) modal.classList.remove("hidden");

  try {
    const qCompleto = query(
      collection(db, "visits"),
      orderBy("fecha_registro", "desc"),
    );
    const querySnapshot = await getDocs(qCompleto);
    const hoy = new Date().toISOString().split("T")[0];

    allVisits = [];
    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      const fechaVisita = data.fecha_registro
        ? String(data.fecha_registro).split("T")[0]
        : "";
      if (
        data.tipo_usuario !== "admin" &&
        data.tipo_usuario !== "colaborador" &&
        fechaVisita === hoy
      ) {
        allVisits.push({ id: docSnap.id, ...data });
      }
    });

    renderizarEstructuraModal();
  } catch (error) {
    console.error("Error al cargar visitas en el modal:", error);
  }
}

function renderizarEstructuraModal() {
  const totalRegistros = allVisits.length;
  const unicas = [...new Set(allVisits.map((v) => v.ip).filter(Boolean))]
    .length;
  const activas = allVisits.filter((v) => v.online).length;
  const totalPaginas = Math.ceil(totalRegistros / registrosPorPagina) || 1;

  const html = `
    <div class="p-5 bg-slate-50 font-sans">
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div class="bg-white p-4 rounded-xl border-l-4 border-emerald-500 shadow-sm">
                <p class="text-[10px] font-bold text-slate-400 uppercase">Total</p>
                <h3 class="text-2xl font-black text-slate-800">${totalRegistros}</h3>
            </div>
            <div class="bg-white p-4 rounded-xl border-l-4 border-blue-500 shadow-sm">
                <p class="text-[10px] font-bold text-slate-400 uppercase">Únicas</p>
                <h3 class="text-2xl font-black text-slate-800">${unicas}</h3>
            </div>
            <div class="bg-white p-4 rounded-xl border-l-4 border-amber-500 shadow-sm">
                <p class="text-[10px] font-bold text-slate-400 uppercase">Online</p>
                <h3 class="text-2xl font-black text-slate-800">${activas}</h3>
            </div>
            <div class="bg-white p-4 rounded-xl border-l-4 border-rose-500 shadow-sm">
                <p class="text-[10px] font-bold text-slate-400 uppercase">Páginas</p>
                <h3 class="text-2xl font-black text-slate-800">${totalPaginas}</h3>
            </div>
        </div>

        <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mb-6">
            <div id="tabla-dinamica-container">
                ${renderizarTablaPaginada()}
            </div>
        </div>

        <div class="flex flex-col sm:flex-row gap-3 border-t border-slate-200 pt-6">
            <button onclick="window.location.href='${VISITS_PAGE_URL}'"
                    class="flex-1 bg-emerald-600 text-white py-2.5 rounded-lg font-bold text-sm hover:bg-emerald-700 transition-all flex items-center justify-center gap-2">
                <i class="fa-solid fa-chart-line"></i> Ver más detalles
            </button>
            <button onclick="cerrarModalVisitas()"
                    class="flex-1 bg-slate-200 text-slate-700 py-2.5 rounded-lg font-bold text-sm hover:bg-slate-300 transition-all">
                Cerrar
            </button>
        </div>
    </div>
  `;

  const bodyEl = document.getElementById("modalVisitasCarritoBody");
  if (bodyEl) bodyEl.innerHTML = html;
}

function renderizarTablaPaginada() {
  const inicio = (paginaActual - 1) * registrosPorPagina;
  const fin = inicio + registrosPorPagina;
  const visitasPaginadas = allVisits.slice(inicio, fin);
  const totalPaginas = Math.ceil(allVisits.length / registrosPorPagina) || 1;

  return `
        <table class="w-full text-left text-xs">
            <thead class="bg-slate-50 border-b border-slate-100 text-slate-600">
                <tr>
                    <th class="p-4 font-bold uppercase tracking-tighter">Usuario / IP</th>
                    <th class="p-4 font-bold uppercase tracking-tighter text-center">Estado</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                ${visitasPaginadas
                  .map(
                    (v) => `
                    <tr class="hover:bg-slate-50">
                        <td class="p-4">
                            <div class="font-bold text-slate-700">${v.ip || "0.0.0.0"}</div>
                            <div class="text-[10px] text-slate-400 truncate max-w-[200px]">${v.url_pagina?.split("/").pop() || "index.html"}</div>
                        </td>
                        <td class="p-4 text-center">
                            <span class="px-2.5 py-1 rounded-full text-[9px] font-black ${v.online ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-400"}">
                                ${v.online ? "ONLINE" : "OFF"}
                            </span>
                        </td>
                    </tr>
                `,
                  )
                  .join("")}
            </tbody>
        </table>
        <div class="p-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
            <div class="flex gap-2">
                <button onclick="cambiarPaginaModal(-1)" ${paginaActual === 1 ? "disabled" : ""}
                        class="px-3 py-1.5 bg-white border border-slate-200 rounded text-[10px] font-bold hover:bg-slate-100 disabled:opacity-30">
                    Anterior
                </button>
                <button onclick="cambiarPaginaModal(1)" ${paginaActual === totalPaginas ? "disabled" : ""}
                        class="px-3 py-1.5 bg-white border border-slate-200 rounded text-[10px] font-bold hover:bg-slate-100 disabled:opacity-30">
                    Siguiente
                </button>
            </div>
            <span class="text-[10px] font-bold text-slate-400 uppercase">Pág. ${paginaActual} / ${totalPaginas}</span>
        </div>
    `;
}

window.cambiarPaginaModal = (direccion) => {
  paginaActual += direccion;
  const container = document.getElementById("tabla-dinamica-container");
  if (container) container.innerHTML = renderizarTablaPaginada();
};

window.cerrarModalVisitas = () => {
  const modal = document.getElementById("modal-visitas-carrito");
  if (modal) modal.classList.add("hidden");
};

window.abrirModalVisitasCarrito = abrirModalVisitasCarrito;

document.addEventListener("DOMContentLoaded", () => {
  listenGlobalVisits();

  const btnX = document.getElementById("closeModalVisitasCarrito");
  if (btnX) btnX.onclick = window.cerrarModalVisitas;
});
