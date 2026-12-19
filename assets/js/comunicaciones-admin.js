import {
  getApps,
  initializeApp,
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  increment,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { firebaseConfig } from "/assets/js/firebase-config.js";
const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const db = getFirestore(app);
window.db = db;
console.warn(
  "🧪 [PRUEBA IDENTIDAD ARCHIVO]: comunicaciones-admin.js cargado a las",
  new Date().toISOString(),
);
// ☁️ BLINDAJE ABSOLUTO: Cero emulador local bajo ninguna circunstancia
console.log(
  "☁️ [VARIUS DESPACHO]: Conectado estrictamente a la NUBE de Producción de Firestore.",
);

if (typeof escucharRadarFugasTiempoReal === "function") {
  setTimeout(() => {
    console.log("🚀 [VariUs Online]: Activando el pipeline del Radar.");
    try {
      escucharRadarFugasTiempoReal();
    } catch (radarError) {
      console.log(
        "⏱️ [Radar]: Reintentando acople en la siguiente vuelta...",
        radarError,
      );
    }
  }, 100);
}

const suscripcionesRef = collection(db, "suscripciones");
const catalogosMedidaRef = collection(db, "catalogos_medida");
// 📦 Referencia directa a la colección "product" en la NUBE
const productosCloudRef = collection(db, "product");

console.log("📡 [VariUs Online]: Datos listos con acceso exclusivo a la Nube.");

// Inicialización automática al cargar la pantalla dedicada
document.addEventListener("DOMContentLoaded", () => {
  if (typeof escucharSuscriptoresTiempoReal === "function")
    escucharSuscriptoresTiempoReal();
  if (typeof escucharCatalogosVIPTiempoReal === "function")
    escucharCatalogosVIPTiempoReal();
  if (typeof escucharRadarFugasTiempoReal === "function")
    escucharRadarFugasTiempoReal();
  if (typeof escucharHistorialBoletines === "function")
    escucharHistorialBoletines();
});

let unsubscribeSuscriptores = null;
let unsubscribeCatalogosVIP = null;
let unsubscribeRadarFugas = null;

(function ejecutarInicializacionResguardo() {
  const checkYApagar = () => {
    const seccionOrdenes = document.getElementById("seccion-ordenes");
    const seccionComunicaciones = document.getElementById(
      "seccion-comunicaciones",
    );
    const btnPanel = document.getElementById("link-nav-panel");
    const btnComunicaciones = document.getElementById(
      "link-nav-comunicaciones",
    );

    if (seccionOrdenes && seccionComunicaciones) {
      seccionComunicaciones.classList.add("hidden");
      seccionOrdenes.classList.remove("hidden");

      const clasesActivas = [
        "bg-emerald-500",
        "text-white",
        "shadow-lg",
        "shadow-emerald-200/50",
        "active",
      ];
      const clasesInactivas = ["text-slate-500", "hover:bg-slate-50"];

      if (btnPanel && btnComunicaciones) {
        btnComunicaciones.classList.remove(...clasesActivas);
        btnComunicaciones.classList.add(...clasesInactivas);
        btnPanel.classList.remove(...clasesInactivas);
        btnPanel.classList.add(...clasesActivas);
      }
      console.log("🛡️ [VariUs Online]: Módulo de comunicaciones en reposo.");
    }
  };

  checkYApagar();
  document.addEventListener("DOMContentLoaded", checkYApagar);
})();

function escucharSuscriptoresTiempoReal() {
  if (typeof unsubscribeSuscriptores !== "undefined" && unsubscribeSuscriptores)
    return;

  const contenedorTarjetas =
    document.getElementById("tablaSuscriptoresDinamicos") ||
    document.getElementById("seccion-comunicaciones");
  if (!contenedorTarjetas) return;

  if (typeof db === "undefined" || typeof collection === "undefined") {
    console.error(
      "❌ [VariUs Error]: Las variables de Firebase no están cargadas.",
    );
    return;
  }

  // 1. Suscriptores VIP (Contadores blindados y formato de teléfono optimizado con prefijo)
  if (typeof suscripcionesRef !== "undefined") {
    try {
      const qSuscriptores = query(
        suscripcionesRef,
        orderBy("fechaSuscripcion", "desc"),
      );

      onSnapshot(
        qSuscriptores,
        (snapshot) => {
          const elContador = document.getElementById(
            "contadorSuscriptoresDinamico",
          );
          if (elContador) elContador.innerText = snapshot.size;

          // 🧠 Caché en memoria de todos los documentos para permitir el filtrado en vivo instantáneo
          window._cacheSuscriptoresVIP = [];
          snapshot.forEach((docSnap) => {
            window._cacheSuscriptoresVIP.push({
              id: docSnap.id,
              ...docSnap.data(),
            });
          });

          // Función interna para renderizar con base en el buscador VIP
          const renderizarAudienciaVIP = (filtroTexto = "") => {
            const termino = filtroTexto.toLowerCase().trim();

            let acumuladoActivos = 0;
            let acumuladoBajas = 0;
            let coincidenciasFiltradas = 0;

            // 🎯 Usar el ID exacto del contenedor que está dentro del acordeón en tu HTML
            let gridContenedor = document.getElementById(
              "tablaSuscriptoresDinamicos",
            );
            if (!gridContenedor) {
              return;
            }
            gridContenedor.innerHTML = "";

            // 🔍 Filtrar por nombre, sexo, edad, email, región y categoría (intereses)
            const suscriptoresFiltrados = window._cacheSuscriptoresVIP.filter(
              (data) => {
                const nombre = String(data.nombre || "").toLowerCase();
                const email = String(data.email || "").toLowerCase();
                const sexo = String(data.sexo || "").toLowerCase();
                const edad = String(data.edad || "").toLowerCase();
                const region = String(data.region || "").toLowerCase();
                const intereses = Array.isArray(data.intereses)
                  ? data.intereses.join(" ").toLowerCase()
                  : "";

                if (!termino) return true;

                return (
                  nombre.includes(termino) ||
                  email.includes(termino) ||
                  sexo.includes(termino) ||
                  edad.includes(termino) ||
                  region.includes(termino) ||
                  intereses.includes(termino)
                );
              },
            );

            coincidenciasFiltradas = suscriptoresFiltrados.length;

            // Actualizar el contador de coincidencias en la interfaz
            const elCoincidenciasVIP = document.getElementById(
              "coincidenciasVIPCount",
            );
            if (elCoincidenciasVIP) {
              elCoincidenciasVIP.innerText = coincidenciasFiltradas;
            }

            // Crear un wrapper de grid para las tarjetas dentro del contenedor del acordeón
            const innerGrid = document.createElement("div");

            if (suscriptoresFiltrados.length === 0) {
              innerGrid.className =
                "block text-center p-8 text-slate-400 font-bold uppercase tracking-wider text-[10px]";
              innerGrid.innerHTML = `
                      <i class="fa-solid fa-box-open text-gray-300 text-lg mb-2 block"></i>
                      No se encontraron suscriptores VIP con los criterios de búsqueda.
                  `;
              gridContenedor.appendChild(innerGrid);

              // Actualizar contadores a 0 si no hay resultados
              const badgeActivosZero =
                document.getElementById("badgeCountActivos");
              const badgeBajasZero = document.getElementById("badgeCountBajas");
              if (badgeActivosZero) badgeActivosZero.innerText = "0";
              if (badgeBajasZero) badgeBajasZero.innerText = "0";
              return;
            } else {
              innerGrid.className =
                "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4 pb-10 justify-center";
            }

            suscriptoresFiltrados.forEach((data) => {
              try {
                const idDoc = data.id;
                const email = data.email || "Sin email";
                const nombre = data.nombre || email.split("@")[0].toUpperCase();
                const status = String(data.status || "ACTIVO").toUpperCase();

                const isActivo = status === "ACTIVO" || status === "Activo";
                const motivoBaja = data.motivoBaja || "";

                const telefonoCrudo = data.telefono || "";

                let telefonoLimpio = telefonoCrudo
                  .replace(/\s+/g, "")
                  .replace(/[^0-9]/g, "");
                if (
                  telefonoLimpio.length === 10 &&
                  telefonoLimpio.startsWith("4")
                ) {
                  telefonoLimpio = "58" + telefonoLimpio;
                } else if (
                  telefonoLimpio.length === 11 &&
                  telefonoLimpio.startsWith("0")
                ) {
                  telefonoLimpio = "58" + telefonoLimpio.substring(1);
                }

                let telefonoDisplay = telefonoCrudo;
                if (telefonoLimpio.length >= 11) {
                  telefonoDisplay = `+${telefonoLimpio.substring(0, 2)} ${telefonoLimpio.substring(2, 5)}-${telefonoLimpio.substring(5)}`;
                }

                if (isActivo) acumuladoActivos++;
                else acumuladoBajas++;

                let fechaFormateadaSub = "SIN FECHA";
                let dateObj = null;
                if (data.fechaSuscripcion) {
                  if (typeof data.fechaSuscripcion.toDate === "function") {
                    dateObj = data.fechaSuscripcion.toDate();
                  } else {
                    dateObj = new Date(data.fechaSuscripcion);
                  }
                }
                if (dateObj && !isNaN(dateObj.getTime())) {
                  const dia = String(dateObj.getDate()).padStart(2, "0");
                  const mes = String(dateObj.getMonth() + 1).padStart(2, "0");
                  const anio = dateObj.getFullYear();
                  let horas = dateObj.getHours();
                  const minutos = String(dateObj.getMinutes()).padStart(2, "0");
                  const ampm = horas >= 12 ? "PM" : "AM";
                  horas = horas % 12 || 12;
                  fechaFormateadaSub = `${dia}/${mes}/${anio} — ${String(horas).padStart(2, "0")}:${minutos} ${ampm}`;
                }

                const intereses = data.intereses || ["General"];
                let htmlIntereses = "";

                intereses.forEach((interes) => {
                  let badgeClass =
                    "bg-slate-500/10 text-slate-600 border-slate-500/10";
                  let icono = "fa-tag";
                  const n = interes.toLowerCase();

                  if (n.includes("capilar") || n.includes("cabello")) {
                    badgeClass =
                      "bg-amber-500/10 text-amber-600 border-amber-500/10";
                    icono = "fa-bolt";
                  } else if (n.includes("skin") || n.includes("piel")) {
                    badgeClass = "bg-sky-500/10 text-sky-600 border-sky-500/10";
                    icono = "fa-droplet";
                  } else if (
                    n.includes("maquillaje") ||
                    n.includes("cosmetico")
                  ) {
                    badgeClass =
                      "bg-purple-500/10 text-purple-600 border-purple-500/10";
                    icono = "fa-sparkles";
                  } else if (
                    n.includes("tecnologia") ||
                    n.includes("electron")
                  ) {
                    badgeClass =
                      "bg-indigo-500/10 text-indigo-600 border-indigo-500/10";
                    icono = "fa-laptop";
                  } else {
                    badgeClass =
                      "bg-fuchsia-500/10 text-fuchsia-600 border-fuchsia-500/10";
                  }

                  const nombreVisible = interes.includes("_")
                    ? interes
                        .toLowerCase()
                        .split("_")
                        .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
                        .join(" ")
                    : interes;

                  htmlIntereses += `
                      <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border ${badgeClass} text-[7.5px] font-black tracking-wider whitespace-nowrap">
                          <i class="fa-solid ${icono} text-[6.5px]"></i> ${nombreVisible}
                      </span>
                  `;
                });

                const sexo = data.sexo ? String(data.sexo).trim() : "M";
                const edad = data.edad ? String(data.edad).trim() : "30";
                const region = data.region
                  ? String(data.region).trim()
                  : "Venezuela";

                const interesesLista = Array.isArray(intereses)
                  ? intereses
                  : typeof intereses === "string" && intereses.trim()
                    ? intereses
                        .split(",")
                        .map((item) => item.trim())
                        .filter(Boolean)
                    : [];

                const categoriasVipLimpias = interesesLista
                  .map((item) =>
                    String(item || "")
                      .replace(/^🏷️\s*/, "")
                      .replace(/\s+/g, " ")
                      .trim(),
                  )
                  .filter((c) => {
                    const lower = c.toLowerCase();
                    return (
                      c &&
                      lower !== "general" &&
                      lower !== "activo" &&
                      lower !== "baja" &&
                      !lower.includes("tipo") &&
                      !lower.includes("nuevo")
                    );
                  });

                const categoriaPrincipalVip =
                  categoriasVipLimpias[0] || interesesLista[0] || "";
                const productoSugeridoVip =
                  typeof obtenerProductoSugeridoPorContexto === "function"
                    ? obtenerProductoSugeridoPorContexto(
                        categoriasVipLimpias.length
                          ? categoriasVipLimpias
                          : interesesLista,
                      )
                    : "";

                const payloadVip = encodeURIComponent(
                  JSON.stringify({
                    id: idDoc,
                    name: nombre || "Suscriptor VIP",
                    email: email || "",
                    phone: telefonoLimpio || "",
                    region: region || "",
                    gender: sexo || "",
                    age: edad || "",
                    status: status || "",
                    category: categoriaPrincipalVip,
                    categories: categoriasVipLimpias,
                    interests: interesesLista,
                    suggestedProduct: productoSugeridoVip,
                    originType: "subscriber",
                  }),
                );

                // Dentro de tu ciclo .forEach((data) => { ... }) en las tarjetas VIP:

                const card = document.createElement("div");
                const cardBgClass = isActivo
                  ? "!bg-emerald-50/70 !border-emerald-200 hover:!shadow-emerald-100/50"
                  : "!bg-rose-100/60 !border-rose-200 hover:!shadow-rose-100/50";

                card.className = `w-full max-w-[265px] mx-auto min-h-[285px] rounded-[2rem] border shadow-sm p-5 hover:shadow-md transition-all relative flex flex-col justify-between overflow-hidden animate-in fade-in zoom-in-95 subpixel-antialiased ${cardBgClass}`;

                card.innerHTML = `
  <div class="flex-1 flex flex-col justify-start">
      <!-- 🏁 Cabecera de la tarjeta con Checkbox de selección y Estado VIP -->
      <div class="flex justify-between items-start mb-2">
          <div class="flex items-center gap-2">
              <!-- ✅ Checkbox de selección para boletines y catálogos masivos -->
              <input type="checkbox"
                     data-id-suscriptor="${idDoc}"
                     data-email="${email}"
                     class="checkbox-suscriptor-vip w-4 h-4 rounded-lg border-slate-300 text-purple-600 focus:ring-purple-500 cursor-pointer accent-purple-600 transition-all shadow-sm"
                     title="Seleccionar para campaña masiva">
              <div>
                  <div class="flex items-center gap-1.5">
                      <span class="text-[9px] font-black uppercase tracking-widest text-blue-600">Tipo</span>
                      <span class="bg-purple-600 text-white font-black text-[8px] tracking-widest px-2 py-0.5 rounded-md uppercase"><i class="fa-solid fa-crown text-[7px]"></i> VIP</span>
                  </div>
                  <h4 class="text-xs font-black text-slate-800 uppercase mt-1 truncate tracking-tight max-w-[100px]">${nombre}</h4>
              </div>
          </div>
          <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${isActivo ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20" : "bg-rose-500/10 text-rose-600 border border-rose-500/20"}">${isActivo ? "ACTIVO" : "BAJA"}</span>
      </div>

      <div class="space-y-1.5 my-1">
          <div class="flex items-center gap-2">
              <div class="w-6 h-6 bg-white text-slate-600 rounded-lg flex items-center justify-center border border-slate-200 flex-shrink-0 shadow-sm">
                  <i class="fa-regular fa-envelope text-[11px]"></i>
              </div>
              <p class="text-xs font-mono font-bold text-slate-700 truncate flex-1">${email}</p>
          </div>

          <div class="min-h-[22px] flex items-center">
              ${
                telefonoCrudo
                  ? `
              <div class="flex items-center gap-2 truncate">
                  <div class="w-6 h-6 bg-white text-emerald-600 rounded-lg flex items-center justify-center border border-emerald-200 flex-shrink-0 shadow-sm">
                      <i class="fa-solid fa-phone text-[11px]"></i>
                  </div>
                  <p class="text-xs font-mono font-black text-slate-800 truncate">${telefonoDisplay}</p>
              </div>
              `
                  : `<div class="text-[9px] font-bold text-amber-500 pl-7">Sin teléfono</div>`
              }
          </div>

          <div class="flex items-center gap-2 text-gray-500 text-[10px] font-medium tracking-tight pt-0.5">
              <i class="fa-regular fa-calendar text-gray-400 text-[10px] w-4 text-center"></i>
              <span>${fechaFormateadaSub}</span>
          </div>

          <div class="mt-2 py-1.5 border-t border-b border-emerald-200/60 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] font-bold font-sans tracking-tight text-emerald-800/80">
              <div class="flex items-center gap-1">
                  <i class="fa-solid fa-venus-mars text-[9px] text-emerald-600"></i>
                  <span>M/F: <strong class="text-slate-800 capitalize">${String(sexo).toLowerCase() === "femenino" ? "F" : "M"}</strong></span>
              </div>
              <div class="flex items-center gap-1">
                  <i class="fa-solid fa-cake-candles text-[9px] text-emerald-600"></i>
                  <span>Edad: <strong class="text-slate-800">${edad}</strong></span>
              </div>
              <div class="flex items-center gap-1">
                  <i class="fa-solid fa-location-dot text-[9px] text-emerald-600"></i>
                  <span>Reg: <strong class="text-slate-800 capitalize truncate max-w-[60px]">${region}</strong></span>
              </div>
          </div>
          <div class="max-h-[36px] overflow-y-auto pr-0.5 flex flex-wrap gap-1 pt-1 style-scrollbar">
              ${htmlIntereses}
          </div>
      </div>
  </div>

  <div class="border-t border-emerald-200/70 pt-2.5 mt-2 flex flex-col gap-2 w-full">
      ${
        !isActivo && motivoBaja
          ? `
          <div class="bg-white/90 border border-rose-200 text-rose-700 px-2.5 py-1.5 rounded-xl text-[9px] font-medium leading-tight flex items-start gap-1.5 shadow-sm">
              <i class="fa-solid fa-circle-info mt-0.5 text-rose-500 text-[9px] flex-shrink-0"></i>
              <span class="normal-case whitespace-normal break-words w-full"><strong>Motivo:</strong> ${motivoBaja}</span>
          </div>
      `
          : ""
      }

      <div class="flex justify-between items-center w-full">
          <div class="flex items-center gap-1.5">
              <button type="button"
                  data-id="${idDoc}"
                  data-nombre="${nombre}"
                  data-email="${email}"
                  data-telefono="${telefonoLimpio}"
                  data-sexo="${sexo}"
                  data-edad="${edad}"
                  data-region="${region}"
                  data-status="${status}"
                  onclick="window.abrirModalEditarSuscriptorVIP ? window.abrirModalEditarSuscriptorVIP(this) : (window.editarSuscriptorVIP ? window.editarSuscriptorVIP('${idDoc}') : console.log('Editar VIP', '${idDoc}'))"
                  class="h-7 w-7 bg-slate-50 border border-slate-200 text-slate-600 hover:bg-purple-600 hover:border-purple-600 hover:text-white rounded-xl cursor-pointer transition-all flex items-center justify-center shadow-sm active:scale-95"
                  title="Editar Perfil">
                  <i class="fa-solid fa-pen-to-square text-[10px]"></i>
              </button>

              <button type="button"
                  onclick="window.conmutarPanelInteligenciaIA('${idDoc}')"
                  class="w-6 h-6 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 border border-emerald-500/20 hover:border-emerald-500/40 transition-all active:scale-90 cursor-pointer flex items-center justify-center shadow-sm group"
                  title="Escanear Perfil con VariUs IA">
                  <i class="fa-solid fa-wand-magic-sparkles text-[9px] group-hover:rotate-12 transition-transform"></i>
              </button>

              ${
                telefonoLimpio
                  ? `
                  <button type="button"
                      onclick="window.abrirDialogoWhatsAppTarjeta(JSON.parse(decodeURIComponent('${payloadVip}')))"
                      title="Enviar WhatsApp"
                      class="w-7 h-7 bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white rounded-xl flex items-center justify-center border border-emerald-200 shadow-sm transition-all active:scale-95 cursor-pointer">
                      <i class="fa-brands fa-whatsapp text-xs"></i>
                  </button>
                  `
                  : ""
              }
          </div>

          <div class="flex justify-end">
              ${
                isActivo
                  ? `
              <button type="button"
                  onclick="window.alternarBajaSuscriptor('${idDoc}', '${status}')"
                  class="h-6 px-2.5 bg-white border border-slate-200 text-red-500 hover:bg-red-500 hover:text-white text-[9px] font-black uppercase tracking-wider rounded-lg cursor-pointer transition-all flex items-center gap-1 shadow-sm active:scale-95">
                  <i class="fa-solid fa-user-slash text-[8px]"></i>
                  <span>Baja</span>
              </button>
              `
                  : `
              <button type="button"
                  onclick="window.alternarBajaSuscriptor('${idDoc}', '${status}')"
                  class="h-6 px-3 bg-white border border-slate-200 text-emerald-600 hover:bg-emerald-600 hover:text-white text-[9px] font-black uppercase tracking-wider rounded-lg cursor-pointer transition-all flex items-center gap-1 shadow-sm active:scale-95">
                  <i class="fa-solid fa-user-plus text-[8px]"></i>
                  <span>Alta</span>
              </button>
              `
              }
          </div>
      </div>
  </div>

  <div id="panel-ia-suscriptor-${idDoc}"
       class="hidden border-t border-slate-200/80 pt-2 mt-2 flex flex-col gap-1.5 transition-all duration-300 subpixel-antialiased">
      <div id="loader-ia-suscriptor-${idDoc}" class="w-full bg-slate-200 h-[2px] rounded-full overflow-hidden hidden">
          <div class="bg-gradient-to-r from-emerald-500 to-teal-400 h-full w-full animate-pulse"></div>
      </div>
      <div class="grid grid-cols-2 gap-2">
          <div class="p-1.5 bg-white/70 rounded-xl border border-slate-200/80 flex flex-col gap-0.5">
              <span class="text-[6.5px] font-black uppercase tracking-widest text-slate-400 font-sans">Salud Cliente:</span>
              <div id="ia-salud-${idDoc}" class="flex items-center gap-1 mt-0.5">
                  <span class="inline-block w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                  <span class="text-[8.5px] font-extrabold text-slate-500 uppercase tracking-wide">Standby</span>
              </div>
          </div>
          <div class="p-1.5 bg-white/70 rounded-xl border border-slate-200/80 flex flex-col gap-0.5">
              <span class="text-[6.5px] font-black uppercase tracking-widest text-slate-400 font-sans">Oferta Óptima:</span>
              <div id="ia-estrategia-${idDoc}" class="text-[8.5px] font-extrabold text-slate-500 mt-0.5 truncate uppercase tracking-tight">
                  Esperando...
              </div>
          </div>
      </div>
  </div>
`;
                innerGrid.appendChild(card);
              } catch (errCard) {
                console.error("Error en tarjeta suscriptor:", errCard);
              }
            });

            // Adjuntar el grid con todas las tarjetas al contenedor del acordeón
            gridContenedor.appendChild(innerGrid);

            // 🎯 Actualizar los IDs exactos que definimos en tu HTML (`badgeCountActivos` y `badgeCountBajas`)
            const badgeActivos = document.getElementById("badgeCountActivos");
            const badgeBajas = document.getElementById("badgeCountBajas");
            if (badgeActivos) badgeActivos.textContent = acumuladoActivos;
            if (badgeBajas) badgeBajas.textContent = acumuladoBajas;
          };

          // Renderizado inicial sin filtros
          renderizarAudienciaVIP();

          // 🔍 Vincular el input buscador de la audiencia VIP en tiempo real
          const inputBuscadorVIP = document.getElementById("inputBuscadorVIP");
          if (inputBuscadorVIP && !inputBuscadorVIP.dataset.listenerAttached) {
            inputBuscadorVIP.dataset.listenerAttached = "true";
            inputBuscadorVIP.oninput = (e) => {
              renderizarAudienciaVIP(e.target.value);
            };
          }
        },
        (error) => console.error("Error en suscriptores:", error),
      );
    } catch (errGenSubs) {
      console.error("Error general suscriptores:", errGenSubs);
    }
  }

  // 2. Leads y Orders unificados en un único mapa basado en nombre y teléfono del cliente
  const contenedorLeads = document.getElementById("contenedorTarjetasClientes");
  if (!contenedorLeads) return;

  try {
    const qLeads = query(collection(db, "leads"), orderBy("fecha", "desc"));
    const qOrders = collection(db, "orders");

    // Mapa único global de clientes para unificar leads y compras sin duplicar tarjetas
    const mapaClientesUnicos = new Map();
    if (!window.mapaPedidosGlobal) window.mapaPedidosGlobal = new Map();

    // 🔍 Vincular el evento de filtrado en tiempo real al buscador central estático
    const inputBuscadorClientes = document.getElementById(
      "inputBuscadorClientesUnicos",
    );
    if (
      inputBuscadorClientes &&
      !inputBuscadorClientes.dataset.listenerAsigned
    ) {
      inputBuscadorClientes.dataset.listenerAsigned = "true";
      inputBuscadorClientes.addEventListener("input", () => {
        renderizarTodoUnificado();
      });
    }

    const renderizarTodoUnificado = () => {
      try {
        let gridLeads = document.getElementById("varius-grid-leads-cards");
        if (!gridLeads) {
          gridLeads = document.createElement("div");
          gridLeads.id = "varius-grid-leads-cards";
          gridLeads.className =
            "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4 pb-10 justify-center w-full";
          contenedorLeads.innerHTML = "";
          contenedorLeads.appendChild(gridLeads);
        } else {
          gridLeads.innerHTML = "";
        }

        const filtroTexto = inputBuscadorClientes
          ? inputBuscadorClientes.value.trim().toLowerCase()
          : "";

        const clientesFiltradosArray = Array.from(
          mapaClientesUnicos.values(),
        ).filter((cliente) => {
          if (!filtroTexto) return true;
          return (
            (cliente.nombre &&
              cliente.nombre.toLowerCase().includes(filtroTexto)) ||
            (cliente.region &&
              cliente.region.toLowerCase().includes(filtroTexto)) ||
            (cliente.email &&
              cliente.email.toLowerCase().includes(filtroTexto)) ||
            (cliente.sexo &&
              cliente.sexo.toLowerCase().includes(filtroTexto)) ||
            (cliente.telefono &&
              cliente.telefono.toLowerCase().includes(filtroTexto)) ||
            (cliente.vendedor &&
              cliente.vendedor.toLowerCase().includes(filtroTexto)) ||
            (cliente.categoriaProducto &&
              cliente.categoriaProducto.toLowerCase().includes(filtroTexto))
          );
        });

        // Actualizar contadores totales
        const badgeLeads = document.getElementById("badgeCountLeads");
        if (badgeLeads) badgeLeads.textContent = mapaClientesUnicos.size;

        const contadorCoincidencias = document.getElementById(
          "contadorCoincidenciasClientes",
        );
        if (contadorCoincidencias)
          contadorCoincidencias.textContent = clientesFiltradosArray.length;

        // 🧠 Exponer todos los clientes unificados (leads + orders) para sugerencias y despacho VIP
        window.cacheClientesCRM = Array.from(mapaClientesUnicos.values());
        if (typeof window.poblarSugerenciasClientesVIP === "function") {
          window.poblarSugerenciasClientesVIP();
        }

        if (clientesFiltradosArray.length === 0) {
          gridLeads.className =
            "block text-center p-8 text-slate-400 font-bold uppercase tracking-wider text-[10px]";
          gridLeads.innerHTML = `
                <i class="fa-solid fa-triangle-exclamation text-amber-400 text-lg mb-2 block"></i>
                No se encontraron clientes o compras que coincidan con la búsqueda.
            `;
          return;
        }

        gridLeads.className =
          "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4 pb-10 justify-center w-full";

        clientesFiltradosArray.forEach((cliente) => {
          try {
            let fechaFormateadaLead = "SIN FECHA";
            let dateObj = null;

            if (cliente.fecha) {
              if (typeof cliente.fecha.toDate === "function") {
                dateObj = cliente.fecha.toDate();
              } else if (
                typeof cliente.fecha === "string" ||
                cliente.fecha instanceof String
              ) {
                dateObj = new Date(cliente.fecha);
              }
            }

            if (dateObj && !isNaN(dateObj.getTime())) {
              const dia = String(dateObj.getDate()).padStart(2, "0");
              const mes = String(dateObj.getMonth() + 1).padStart(2, "0");
              const anio = dateObj.getFullYear();
              let horas = dateObj.getHours();
              const minutos = String(dateObj.getMinutes()).padStart(2, "0");
              const ampm = horas >= 12 ? "PM" : "AM";
              horas = horas % 12 || 12;
              fechaFormateadaLead = `${dia}/${mes}/${anio} — ${String(horas).padStart(2, "0")}:${minutos} ${ampm}`;
            } else if (cliente.fecha) {
              fechaFormateadaLead = String(cliente.fecha).substring(0, 16);
            }

            // 📞 Estandarización milimétrica del teléfono
            const telefonoCrudoLead = cliente.telefono || "";
            let telefonoLimpioLead = telefonoCrudoLead
              .replace(/\s+/g, "")
              .replace(/[^0-9]/g, "");

            if (
              telefonoLimpioLead.length === 10 &&
              telefonoLimpioLead.startsWith("4")
            ) {
              telefonoLimpioLead = "58" + telefonoLimpioLead;
            } else if (
              telefonoLimpioLead.length === 11 &&
              telefonoLimpioLead.startsWith("0")
            ) {
              telefonoLimpioLead = "58" + telefonoLimpioLead.substring(1);
            }

            let telefonoDisplayLead = telefonoCrudoLead;
            if (telefonoLimpioLead.length >= 11) {
              telefonoDisplayLead = `+${telefonoLimpioLead.substring(0, 2)} ${telefonoLimpioLead.substring(2, 5)}-${telefonoLimpioLead.substring(5)}`;
            }

            const esCompra = cliente.origenColeccion === "compras";

            const cardBgClasses = esCompra
              ? "border-emerald-300 bg-emerald-50/70 hover:shadow-emerald-100/60"
              : "border-purple-200 bg-purple-50/40 hover:shadow-purple-100/50";

            const badgeOrigenClass = esCompra
              ? "bg-emerald-600 text-white"
              : "bg-purple-600 text-white";

            const iconoOrigenClass = esCompra
              ? "fa-bag-shopping"
              : "fa-address-card";

            const badgeCanalClass = esCompra
              ? "bg-emerald-500/10 text-emerald-700 border-emerald-500/20"
              : "bg-purple-500/10 text-purple-600 border-purple-500/20";

            const metaTextClass = esCompra
              ? "text-emerald-800/80 border-emerald-200/60"
              : "text-purple-700/80 border-purple-200/60";

            const cardLead = document.createElement("div");
            cardLead.className = `w-full max-w-[265px] mx-auto min-h-[265px] rounded-[2rem] border ${cardBgClasses} shadow-sm p-5 hover:shadow-md transition-all relative flex flex-col justify-between overflow-hidden animate-in fade-in zoom-in-95 subpixel-antialiased`;

            const botonVerProductosHtml = esCompra
              ? `
            <button type="button"
                onclick="window.abrirModalDetallePedidoPorId('${cliente.idDoc}')"
                class="h-7 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[8px] uppercase tracking-wider rounded-xl shadow-sm transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
                title="Ver Productos Solicitados">
                <i class="fa-solid fa-box-open text-[9px]"></i>
                <span>Ver Pedido</span>
            </button>
        `
              : "";

            const categoriaBadgeText =
              cliente.categoriaProducto || (esCompra ? "GENERAL" : "GENERAL");
            const totalProdBadge = cliente.cantidadTotalProductos
              ? `${cliente.cantidadTotalProductos} 🛒`
              : "0 🛒";
            const etiquetaFecha = esCompra ? "Última Compra:" : "Registro:";

            const productoSugeridoLead =
              typeof obtenerProductoSugeridoPorContexto === "function"
                ? obtenerProductoSugeridoPorContexto(cliente.categoriaProducto)
                : "";

            const categoriasClienteLimpias = String(categoriaBadgeText || "")
              .split(",")
              .map((c) =>
                c
                  .replace(/^🏷️\s*/, "")
                  .replace(/\s+/g, " ")
                  .trim(),
              )
              .filter((c) => {
                const lower = c.toLowerCase();
                return (
                  c &&
                  lower !== "general" &&
                  lower !== "activo" &&
                  lower !== "baja" &&
                  !lower.includes("tipo") &&
                  !lower.includes("nuevo")
                );
              });

            const payloadCliente = encodeURIComponent(
              JSON.stringify({
                id: cliente.idDoc || "",
                name: cliente.nombre || "Cliente",
                email: cliente.email || "",
                phone: telefonoLimpioLead || "",
                region: cliente.region || "",
                gender: cliente.sexo || "",
                age: cliente.edad || "",
                category: categoriaBadgeText || "",
                categories: categoriasClienteLimpias,
                suggestedProduct: productoSugeridoLead || "",
                vendor: cliente.vendedor || "",
                channel: cliente.canal || "",
                originType: esCompra ? "order" : "lead",
              }),
            );

            cardLead.innerHTML = `
                    <div class="flex-1 flex flex-col justify-start">
                        <div class="flex justify-between items-start mb-2">
                            <div class="flex items-center gap-2">
                                <input type="checkbox"
                                       data-id-lead="${cliente.idDoc}"
                                       data-email="${cliente.email}"
                                       data-telefono="${telefonoLimpioLead}"
                                       data-categoria="${categoriaBadgeText}"
                                       class="checkbox-cliente-lead w-4 h-4 rounded-lg border-slate-300 text-purple-600 focus:ring-purple-500 cursor-pointer accent-purple-600 transition-all shadow-sm"
                                       title="Seleccionar lead para campaña">
                                <div>
                                    <div class="flex items-center gap-1.5">
                                        <span class="text-[9px] font-black uppercase tracking-widest ${esCompra ? "text-emerald-700" : "text-purple-600"}">Origen</span>
                                        <span class="${badgeOrigenClass} font-black text-[8px] tracking-widest px-2 py-0.5 rounded-md uppercase">
                                            <i class="fa-solid ${iconoOrigenClass} text-[7px]"></i> ${cliente.etiquetaOrigen}
                                        </span>
                                    </div>
                                    <h4 class="text-xs font-black text-slate-800 uppercase mt-1 truncate tracking-tight max-w-[115px]" title="${cliente.nombre}">${cliente.nombre}</h4>
                                </div>
                            </div>
                            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${badgeCanalClass} truncate max-w-[90px]">${cliente.canal}</span>
                        </div>

                        <div class="space-y-1.5 my-1">
                            <div class="flex items-center gap-2">
                                <div class="w-6 h-6 bg-white text-slate-600 rounded-lg flex items-center justify-center border ${esCompra ? "border-emerald-200" : "border-purple-100"} flex-shrink-0 shadow-sm">
                                    <i class="fa-regular fa-envelope text-[11px]"></i>
                                </div>
                                <p class="text-xs font-mono font-bold text-slate-700 truncate flex-1">${cliente.email}</p>
                            </div>

                            <div class="min-h-[22px] flex items-center">
                                ${
                                  telefonoCrudoLead
                                    ? `
                                <div class="flex items-center justify-between w-full gap-2">
                                    <div class="flex items-center gap-2 truncate">
                                        <div class="w-6 h-6 bg-white text-emerald-600 rounded-lg flex items-center justify-center border ${esCompra ? "border-emerald-200" : "border-purple-200"} flex-shrink-0 shadow-sm">
                                            <i class="fa-solid fa-phone text-[11px]"></i>
                                        </div>
                                        <p class="text-xs font-mono font-black text-slate-800 truncate">${telefonoDisplayLead}</p>
                                    </div>
                                </div>
                                `
                                    : `
                                <div class="text-[9px] font-bold text-amber-500 pl-7"><i class="fa-solid fa-triangle-exclamation mr-1"></i>Sin teléfono</div>
                                `
                                }
                            </div>

                            <div class="flex items-center gap-2 text-slate-600 text-[10px] font-bold uppercase tracking-tight pt-0.5">
                                <i class="fa-solid fa-user-tie ${esCompra ? "text-emerald-700" : "text-purple-500"} text-[11px] w-4 text-center"></i>
                                <span>Asesor: <span class="text-slate-800 font-black">${cliente.vendedor}</span></span>
                            </div>

                            <div class="flex items-center gap-2 text-gray-500 text-[10px] font-medium tracking-tight pt-0.5">
                                <i class="fa-regular fa-calendar text-gray-400 text-[10px] w-4 text-center"></i>
                                <span>${etiquetaFecha} <strong class="text-slate-700">${fechaFormateadaLead}</strong></span>
                            </div>

                            <div class="flex items-center gap-1.5 pt-0.5">
                                <span class="${esCompra ? "bg-emerald-500/10 text-emerald-800 border-emerald-500/20" : "bg-purple-500/10 text-purple-700 border-purple-500/20"} text-[8px] font-black px-2 py-0.5 rounded-md uppercase tracking-wide truncate max-w-[165px]" title="Categorías: ${categoriaBadgeText}">
                                    🏷️ ${categoriaBadgeText}
                                </span>
                                ${
                                  esCompra
                                    ? `<span class="bg-white text-emerald-700 border border-emerald-300 text-xs font-black px-2 py-0.5 rounded-lg uppercase shadow-2xs" title="Total productos comprados">${totalProdBadge}</span>`
                                    : ""
                                }
                            </div>

                            <div class="mt-2 py-1.5 border-t border-b ${metaTextClass} flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] font-bold font-sans tracking-tight">
                                <div class="flex items-center gap-1">
                                    <i class="fa-solid fa-venus-mars text-[9px] ${esCompra ? "text-emerald-700" : "text-purple-500"}"></i>
                                    <span>M/F: <strong class="text-slate-800 capitalize">${String(cliente.sexo).toLowerCase() === "femenino" ? "F" : "M"}</strong></span>
                                </div>
                                <div class="flex items-center gap-1">
                                    <i class="fa-solid fa-cake-candles text-[9px] ${esCompra ? "text-emerald-700" : "text-purple-500"}"></i>
                                    <span>Edad: <strong class="text-slate-800">${cliente.edad}</strong></span>
                                </div>
                                <div class="flex items-center gap-1" title="Dirección: ${cliente.direccionCompleta || cliente.region}">
                                    <i class="fa-solid fa-location-dot text-[9px] ${esCompra ? "text-emerald-700" : "text-purple-500"}"></i>
                                    <span>Reg: <strong class="text-slate-800 capitalize">${cliente.region}</strong></span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="border-t ${esCompra ? "border-emerald-200/70" : "border-purple-100/70"} pt-2.5 mt-2 flex justify-between items-center w-full min-h-[28px]">
                        <div class="flex items-center gap-2">
                            <button type="button"
                                data-id="${cliente.idDoc}"
                                data-nombre="${cliente.nombre}"
                                data-telefono="${telefonoLimpioLead}"
                                data-canal="${cliente.canal}"
                                data-vendedor="${cliente.vendedor}"
                                data-edad="${cliente.edad}"
                                data-region="${cliente.region}"
                                data-sexo="${cliente.sexo}"
                                data-origen="${cliente.origenColeccion}"
                                onclick="window.abrirModalEditarLead ? window.abrirModalEditarLead(this) : console.log('Editar Lead', this.dataset.id)"
                                class="h-7 w-7 bg-slate-50 border border-slate-200 text-slate-600 ${esCompra ? "hover:bg-emerald-600 hover:border-emerald-600" : "hover:bg-purple-600 hover:border-purple-600"} hover:text-white rounded-xl cursor-pointer transition-all flex items-center justify-center shadow-sm active:scale-95"
                                title="Editar Perfil">
                                <i class="fa-solid fa-pen-to-square text-[10px]"></i>
                            </button>

                            ${
                              telefonoLimpioLead
                                ? `
                                <button type="button"
                                    onclick="window.abrirDialogoWhatsAppTarjeta(JSON.parse(decodeURIComponent('${payloadCliente}')))"
                                    title="Enviar WhatsApp"
                                    class="w-7 h-7 bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white rounded-xl flex items-center justify-center border border-emerald-200 shadow-sm transition-all active:scale-95 cursor-pointer">
                                    <i class="fa-brands fa-whatsapp text-xs"></i>
                                </button>
                                `
                                : ""
                            }

                            ${botonVerProductosHtml}
                        </div>
                        <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest font-sans">VariUs CRM</span>
                    </div>
                `;
            gridLeads.appendChild(cardLead);
          } catch (errCardLead) {
            console.error(
              "Error renderizando tarjeta individual:",
              errCardLead,
            );
          }
        });
      } catch (errRender) {
        console.error("Error en renderizado unificado:", errRender);
      }
    };

    // Función auxiliar para generar clave única robusta basada en Nombre y Teléfono (o email)
    const obtenerClaveClienteUnico = (nombre, telefono, email) => {
      const nLimpio = (nombre || "").trim().toLowerCase();
      const tLimpio = (telefono || "").replace(/\D/g, "").slice(-10); // últimos 10 dígitos
      const eLimpio = (email || "").trim().toLowerCase();

      if (tLimpio.length >= 7) return `${nLimpio}_${tLimpio}`;
      if (eLimpio && eLimpio !== "s/e") return `${nLimpio}_${eLimpio}`;
      return nLimpio;
    };

    // 1. Listener Leads (Carga inicial al mapa unificado basado en nombre/teléfono)
    onSnapshot(
      qLeads,
      (snapshotLeads) => {
        snapshotLeads.forEach((docSnap) => {
          try {
            const data = docSnap.data() || {};
            const nombreCrudo = data.nombre || data.email || "";
            if (!nombreCrudo) return;

            const telefonoCrudo = data.telefono || "";
            const emailCrudo = data.email || "";
            const claveUnica = obtenerClaveClienteUnico(
              nombreCrudo,
              telefonoCrudo,
              emailCrudo,
            );

            // Solo agregar como lead si el cliente NO tiene ya una tarjeta de compras previa
            if (
              !mapaClientesUnicos.has(claveUnica) ||
              mapaClientesUnicos.get(claveUnica).origenColeccion !== "compras"
            ) {
              const direccionLeadRaw =
                data.region || data.address || data.direccion || "Venezuela";
              const regionLeadLimpia =
                extraerRegionDesdeDireccion(direccionLeadRaw);

              mapaClientesUnicos.set(claveUnica, {
                idDoc: docSnap.id,
                origenColeccion: "lead",
                etiquetaOrigen: "LEAD",
                nombre: nombreCrudo.toUpperCase(),
                email: emailCrudo || "S/E",
                telefono: telefonoCrudo,
                canal: data.canal || "DIRECTO",
                vendedor: data.vendedor || "SISTEMA",
                sexo: data.sexo ? String(data.sexo).trim() : "M",
                edad: data.edad ? String(data.edad).trim() : "30",
                region: regionLeadLimpia,
                direccionCompleta:
                  String(direccionLeadRaw).trim() || "Venezuela",
                fecha: data.fecha || null,
                categoriaProducto: "GENERAL",
                cantidadTotalProductos: 0,
              });
            }
          } catch (e) {
            console.error("Error procesando lead:", e);
          }
        });
        renderizarTodoUnificado();
      },
      (err) => console.error("Error leads:", err),
    );

    // 2. Listener Orders + Mapa directo de categorías desde la colección "product"
    const mapaCategoriasProductos = new Map();

    // Escuchar en tiempo real la colección "product" para tener siempre el diccionario id -> category
    onSnapshot(
      collection(db, "product"),
      (snapshotProds) => {
        mapaCategoriasProductos.clear();
        snapshotProds.forEach((pDoc) => {
          const pData = pDoc.data() || {};
          const cat =
            pData.category || pData.categoria || pData.categoryName || null;
          if (cat) {
            mapaCategoriasProductos.set(
              pDoc.id,
              String(cat).trim().toUpperCase(),
            );
          }
        });
        // Si ya cargaron las órdenes, re-renderizar con las categorías actualizadas
        if (snapshotOrdersCache) {
          procesarSnapshotOrders(snapshotOrdersCache);
        }
      },
      (errProds) =>
        console.error("Error escuchando colección product:", errProds),
    );

    let snapshotOrdersCache = null;

    const procesarSnapshotOrders = (snapshotOrders) => {
      snapshotOrders.forEach((docSnap) => {
        try {
          const data = docSnap.data() || {};
          const customerData = data.customerData || {};
          const itemsPedido = Array.isArray(data.items) ? data.items : [];

          let calculoTotalGeneral = 0;
          let cantidadTotalProductos = 0;
          const categoriasSet = new Set();

          itemsPedido.forEach((item) => {
            const sub = Number(
              item.subtotal ??
                item.suntotal ??
                Number(item.price || 0) * Number(item.quantity || 1),
            );
            calculoTotalGeneral += sub;
            cantidadTotalProductos += Number(item.quantity || 1);

            let categoriaDetectada = null;

            // 1. Revisar si la categoría viene en el propio ítem
            const catDirecta =
              item.category || item.categoria || item.categoryName;
            if (catDirecta) {
              categoriaDetectada = String(catDirecta).trim().toUpperCase();
            }

            // 2. Buscar por productId en nuestro mapa de la colección "product"
            const idProductoRef = item.productId || item.productid || item.id;
            if (
              !categoriaDetectada &&
              idProductoRef &&
              mapaCategoriasProductos.has(idProductoRef)
            ) {
              categoriaDetectada = mapaCategoriasProductos.get(idProductoRef);
            }

            // 3. Respaldo adicional en cacheProductosInventario si existiera
            if (
              !categoriaDetectada &&
              idProductoRef &&
              Array.isArray(window.cacheProductosInventario)
            ) {
              const prodCache = window.cacheProductosInventario.find(
                (p) => p.id === idProductoRef,
              );
              const catCache = prodCache?.category || prodCache?.categoria;
              if (catCache) {
                categoriaDetectada = String(catCache).trim().toUpperCase();
              }
            }

            if (categoriaDetectada && categoriaDetectada !== "S/E") {
              categoriasSet.add(categoriaDetectada);
            }
          });

          const categoriaFinalPedido =
            categoriasSet.size > 0
              ? Array.from(categoriasSet).join(", ")
              : "GENERAL";

          const nombreCrudo =
            customerData.Customname ||
            customerData.customname ||
            customerData.customName ||
            customerData.nombre ||
            data.customerName ||
            "";

          if (!nombreCrudo) return;

          const telefonoCrudo = customerData.phone || data.phone || "";
          const emailCrudo =
            customerData.email !== undefined && customerData.email !== null
              ? String(customerData.email).trim()
              : data.email !== undefined && data.email !== null
                ? String(data.email).trim()
                : "";
          const claveUnica = obtenerClaveClienteUnico(
            nombreCrudo,
            telefonoCrudo,
            emailCrudo,
          );

          const fechaCompra =
            data.timestamp ||
            data.assignedAt ||
            data.createdAt ||
            data.fecha ||
            null;

          window.mapaPedidosGlobal.set(docSnap.id, {
            items: itemsPedido,
            nombre: nombreCrudo.toUpperCase(),
            totalGeneral: calculoTotalGeneral,
          });

          const direccionOrdenRaw =
            customerData.address ||
            customerData.readable_address ||
            data.address ||
            "Venezuela";

          // Usar valores reales guardados en customerData / data sin forzar "M" ni "30"
          const sexoGuardado =
            typeof customerData.sexo === "string" &&
            customerData.sexo.trim() !== ""
              ? customerData.sexo.trim()
              : typeof data.sexo === "string" && data.sexo.trim() !== ""
                ? data.sexo.trim()
                : "";

          const edadGuardada =
            customerData.edad !== undefined &&
            customerData.edad !== null &&
            String(customerData.edad).trim() !== ""
              ? String(customerData.edad).trim()
              : data.edad !== undefined &&
                  data.edad !== null &&
                  String(data.edad).trim() !== ""
                ? String(data.edad).trim()
                : "";

          // Priorizar region guardada en customerData / data; solo extraer de dirección si no existe
          const regionGuardada =
            typeof customerData.region === "string" &&
            customerData.region.trim() !== ""
              ? customerData.region.trim()
              : typeof data.region === "string" && data.region.trim() !== ""
                ? data.region.trim()
                : "";

          const regionOrdenLimpia = regionGuardada
            ? regionGuardada
            : extraerRegionDesdeDireccion(direccionOrdenRaw);

          mapaClientesUnicos.set(claveUnica, {
            idDoc: docSnap.id,
            origenColeccion: "compras",
            etiquetaOrigen: "COMPRAS",
            nombre: nombreCrudo.toUpperCase(),
            email: emailCrudo || "S/E",
            telefono: telefonoCrudo,
            canal: "Pedidos",
            vendedor: data.assignedSellerName || data.vendedor || "SISTEMA",
            sexo: sexoGuardado,
            edad: edadGuardada,
            region: regionOrdenLimpia,
            direccionCompleta: String(direccionOrdenRaw).trim() || "Venezuela",
            fecha: fechaCompra,
            categoriaProducto: categoriaFinalPedido,
            cantidadTotalProductos: cantidadTotalProductos,
          });
        } catch (e) {
          console.error("Error procesando order:", e);
        }
      });

      renderizarTodoUnificado();
    };

    onSnapshot(
      qOrders,
      (snapshotOrders) => {
        snapshotOrdersCache = snapshotOrders;
        procesarSnapshotOrders(snapshotOrders);
      },
      (err) => console.error("Error en orders:", err),
    );
  } catch (errGenLeadsOrders) {
    console.error("Error general leads/orders:", errGenLeadsOrders);
  }
}

window.calcularEstadisticasPorRegion = function (leads = []) {
  const mapaRegiones = new Map();

  const parsearFecha = (valor) => {
    if (!valor) return null;
    if (typeof valor?.toDate === "function") return valor.toDate();
    const d = new Date(valor);
    return Number.isNaN(d.getTime()) ? null : d;
  };

  leads.forEach((lead) => {
    const regionRaw = (
      lead.region ||
      lead.estado ||
      lead.ubicacion ||
      "SIN REGIÓN"
    )
      .toString()
      .trim();
    const region = regionRaw ? regionRaw.toUpperCase() : "SIN REGIÓN";

    const productosLead =
      Number(
        lead.productosComprados ??
          lead.cantidadProductos ??
          lead.totalProductos ??
          0,
      ) || 0;

    const fechaLead = parsearFecha(
      lead.fechaUltimoProducto ||
        lead.ultimaCompra ||
        lead.fechaUltimaCompra ||
        lead.updatedAt,
    );

    if (!mapaRegiones.has(region)) {
      mapaRegiones.set(region, {
        region,
        clientes: 0,
        productos: 0,
        ultimaFecha: null,
      });
    }

    const actual = mapaRegiones.get(region);
    actual.clientes += 1;
    actual.productos += productosLead;

    if (fechaLead && (!actual.ultimaFecha || fechaLead > actual.ultimaFecha)) {
      actual.ultimaFecha = fechaLead;
    }
  });

  const lista = Array.from(mapaRegiones.values());

  // Identificar Top 5 regiones por cantidad de productos comprados (> 0)
  const top5Regiones = new Set(
    [...lista]
      .filter((item) => item.productos > 0)
      .sort((a, b) => b.productos - a.productos)
      .slice(0, 5)
      .map((item) => item.region),
  );

  // Ordenar alfabéticamente por región
  return lista
    .sort((a, b) =>
      a.region.localeCompare(b.region, "es", { sensitivity: "base" }),
    )
    .map((item) => ({
      ...item,
      esTop5: top5Regiones.has(item.region),
      ultimaFechaTexto: item.ultimaFecha
        ? item.ultimaFecha.toLocaleDateString("es-VE", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })
        : "Sin compras",
    }));
};

window.autocompletarFabricaCatalogoConIA = async function () {
  const inputCliente = document.getElementById("catClienteNombre");
  const inputTitulo = document.getElementById("catTituloCampana");
  const inputSlug = document.getElementById("catEnlaceCorto");
  const txtDescripcion = document.getElementById("catDescripcionCampana");
  const contenedorProds = document.getElementById("contenedorProductosVIP");
  const btnIA = document.getElementById("btnAutocompletarCatalogoIA");
  const estadoBox = document.getElementById("estadoAutocompletarCatalogoIA");

  const nombreCliente = String(inputCliente?.value || "")
    .trim()
    .toUpperCase();
  if (!nombreCliente) {
    alert(
      "⚠️ Primero selecciona o escribe el nombre del Cliente Destino (VIP), colega.",
    );
    inputCliente?.focus();
    return;
  }

  const normalizar = (txt) =>
    String(txt || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();

  const generarSlugLimpio = (txt) =>
    String(txt || "propuesta-vip")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 36) || "propuesta-vip";

  const mostrarEstado = (msg, esError = false) => {
    if (!estadoBox) return;
    estadoBox.classList.remove("hidden");
    estadoBox.className = esError
      ? "mt-1.5 ml-1 text-[10px] font-bold text-rose-600 flex items-center gap-1.5"
      : "mt-1.5 ml-1 text-[10px] font-bold text-emerald-700 flex items-center gap-1.5";
    estadoBox.innerHTML = `<i class="fa-solid ${esError ? "fa-circle-exclamation" : "fa-sparkles"} text-[10px]"></i><span>${msg}</span>`;
  };

  const textoOriginalBtn = btnIA ? btnIA.innerHTML : "";
  if (btnIA) {
    btnIA.disabled = true;
    btnIA.innerHTML = `<i class="fa-solid fa-circle-notch animate-spin text-[10px]"></i><span>Analizando...</span>`;
  }

  try {
    // 1. Localizar perfil del cliente en CRM (leads/orders) o Suscriptores VIP
    const objetivoNorm = normalizar(nombreCliente);
    let perfilCliente = null;

    if (Array.isArray(window.cacheClientesCRM)) {
      perfilCliente = window.cacheClientesCRM.find(
        (c) => normalizar(c?.nombre) === objetivoNorm,
      );
    }

    if (!perfilCliente) {
      const fuentesVIP = [
        ...(Array.isArray(window._cacheSuscriptoresVIP)
          ? window._cacheSuscriptoresVIP
          : []),
        ...(window.newslettersCache &&
        typeof window.newslettersCache === "object"
          ? Object.values(window.newslettersCache)
          : []),
      ];
      const subMatch = fuentesVIP.find(
        (s) => normalizar(s?.nombre) === objetivoNorm,
      );
      if (subMatch) {
        perfilCliente = {
          nombre: String(subMatch.nombre || nombreCliente).toUpperCase(),
          origenColeccion: "vip",
          etiquetaOrigen: "VIP",
          region: subMatch.region || "Venezuela",
          categoriaProducto: Array.isArray(subMatch.intereses)
            ? subMatch.intereses.join(", ")
            : "GENERAL",
        };
      }
    }

    // 2. Obtener inventario disponible y categorías reales conocidas
    if (typeof cargarCacheProductosDesdeFirestore === "function") {
      await cargarCacheProductosDesdeFirestore();
    }

    const inventario =
      Array.isArray(window.listaProductosCloud) &&
      window.listaProductosCloud.length > 0
        ? window.listaProductosCloud
        : Array.isArray(cacheProductosInventario)
          ? cacheProductosInventario
          : [];

    const categoriasCatalogo = [
      ...new Set(
        inventario
          .map((p) =>
            String(p?.category || p?.categoria || "")
              .trim()
              .toUpperCase(),
          )
          .filter((c) => c && c !== "GENERAL"),
      ),
    ];

    const categoriaBase = String(
      perfilCliente?.categoriaProducto || "GENERAL",
    ).trim();
    const regionCliente = String(perfilCliente?.region || "Venezuela").trim();
    const origenCliente = String(perfilCliente?.etiquetaOrigen || "VIP").trim();

    const construirPropuestaRespaldo = () => {
      const baseClean =
        categoriaBase && categoriaBase.toUpperCase() !== "GENERAL"
          ? categoriaBase
          : categoriasCatalogo[0] || "Selección VIP";
      const afines = categoriasCatalogo
        .filter((c) => !normalizar(baseClean).includes(normalizar(c)))
        .slice(0, 2);

      const catsCombinadas = [baseClean, ...afines].filter(Boolean);
      const tituloGenerado = `PROPUESTA VIP — ${catsCombinadas[0].toUpperCase()}`;
      const slugGenerado = generarSlugLimpio(
        `${nombreCliente}-${catsCombinadas[0]}`,
      );
      const descGenerada = `Selección exclusiva preparada para ${nombreCliente} con enfoque en ${catsCombinadas.join(" y ")}, disponibilidad inmediata y atención preferencial en ${regionCliente}.`;

      return {
        categoria_principal: catsCombinadas[0],
        categorias_cercanas: afines,
        titulo: tituloGenerado,
        slug: slugGenerado,
        descripcion: descGenerada,
      };
    };

    let propuesta = construirPropuestaRespaldo();

    try {
      const apiKey = window.VARIUS_IA_CONFIG?.API_KEY;
      const modelo = window.VARIUS_IA_CONFIG?.MODELO || "gemini-2.5-flash";
      if (apiKey) {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${apiKey}`;
        const prompt = `Eres el asistente comercial de VariUs (variusonline.com).
Analiza este cliente y genera una propuesta para su catálogo VIP:
- Cliente: ${nombreCliente}
- Origen: ${origenCliente}
- Región: ${regionCliente}
- Categoría / Interés detectado: ${categoriaBase}
- Categorías disponibles en inventario: ${categoriasCatalogo.length ? categoriasCatalogo.join(", ") : "Tecnología, Cosmética, Capilar, Hogar, Suministros"}

Devuelve ÚNICAMENTE un JSON válido con estas llaves exactas:
{
  "categoria_principal": "Categoría principal detectada o inferida",
  "categorias_cercanas": ["Categoría afín 1", "Categoría afín 2"],
  "titulo": "Título corto y atractivo en mayúsculas (máx 65 caracteres)",
  "slug": "slug-corto-en-minusculas-sin-espacios",
  "descripcion": "Mensaje persuasivo breve y directo para el cliente (1 o 2 oraciones)"
}`;

        const resp = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.45,
              maxOutputTokens: 500,
              responseMimeType: "application/json",
            },
          }),
        });

        if (resp.ok) {
          const jsonResp = await resp.json();
          const rawText =
            jsonResp?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
          const limpioJson = rawText
            .replace(/^```json\s*/i, "")
            .replace(/^```\s*/i, "")
            .replace(/\s*```$/, "")
            .trim();
          const parsed = JSON.parse(limpioJson);

          propuesta = {
            categoria_principal: String(
              parsed.categoria_principal || propuesta.categoria_principal,
            ).trim(),
            categorias_cercanas: Array.isArray(parsed.categorias_cercanas)
              ? parsed.categorias_cercanas
                  .map((x) => String(x).trim())
                  .filter(Boolean)
              : propuesta.categorias_cercanas,
            titulo: String(parsed.titulo || propuesta.titulo)
              .toUpperCase()
              .slice(0, 75),
            slug: generarSlugLimpio(parsed.slug || propuesta.slug),
            descripcion: String(
              parsed.descripcion || propuesta.descripcion,
            ).trim(),
          };
        }
      }
    } catch (err) {
      console.warn(
        "⚠️ [VariUs IA Catálogo]: Usando respaldo local inteligente.",
        err,
      );
    }

    // 3. Rellenar campos del formulario del catálogo VIP
    if (inputTitulo) {
      inputTitulo.value = propuesta.titulo;
      inputTitulo.dispatchEvent(new Event("input", { bubbles: true }));
    }
    if (inputSlug) {
      inputSlug.value = propuesta.slug;
      inputSlug.dispatchEvent(new Event("input", { bubbles: true }));
    }
    if (txtDescripcion) {
      txtDescripcion.value = propuesta.descripcion;
      txtDescripcion.dispatchEvent(new Event("input", { bubbles: true }));
    }

    // 4. Rellenar filas de artículos asignados con productos afines del inventario
    if (
      contenedorProds &&
      typeof window.agregarFilaProductoVIP === "function" &&
      inventario.length > 0
    ) {
      const catsBuscadas = [
        propuesta.categoria_principal,
        ...(propuesta.categorias_cercanas || []),
      ].map(normalizar);

      const calcularScore = (prod) => {
        const textoProd = normalizar(
          `${prod?.category || ""} ${prod?.categoria || ""} ${prod?.nombre || ""}`,
        );
        let score = catsBuscadas.some((c) => c && textoProd.includes(c))
          ? 10
          : 0;
        if (prod?.isCombo === true) score += 4;
        if (prod?.isOffer === true) score += 3;
        return score;
      };

      const ordenadosPorAfinidad = [...inventario].sort(
        (a, b) => calcularScore(b) - calcularScore(a),
      );

      const seleccion = ordenadosPorAfinidad.slice(
        0,
        Math.min(3, ordenadosPorAfinidad.length),
      );
      contenedorProds.innerHTML = "";
      seleccion.forEach((prod) => {
        window.agregarFilaProductoVIP({
          id: prod.id,
          imagen: prod.imagen,
          cantidad: 1,
          descuento: 0,
        });
      });

      if (typeof window.actualizarResumenArticulosVIP === "function") {
        window.actualizarResumenArticulosVIP();
      }
    }

    const afinesTexto =
      propuesta.categorias_cercanas && propuesta.categorias_cercanas.length > 0
        ? ` + afines: ${propuesta.categorias_cercanas.join(", ")}`
        : "";
    mostrarEstado(`Categoría: ${propuesta.categoria_principal}${afinesTexto}`);
  } finally {
    if (btnIA) {
      btnIA.disabled = false;
      btnIA.innerHTML = textoOriginalBtn;
    }
  }
};

window._obtenerListaClientesSugeridosVIP = function () {
  const vistos = new Set();
  const lista = [];

  const normalizarClave = (txt) =>
    String(txt || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();

  if (Array.isArray(window.cacheClientesCRM)) {
    window.cacheClientesCRM.forEach((cli) => {
      const nombre = String(cli?.nombre || "")
        .trim()
        .toUpperCase();
      const clave = normalizarClave(nombre);
      if (!nombre || vistos.has(clave)) return;
      vistos.add(clave);

      lista.push({
        nombre,
        telefono: String(cli?.telefono || "").trim(),
        origen: String(cli?.etiquetaOrigen || "CRM").toUpperCase(),
      });
    });
  }

  const fuentesVIP = [
    ...(Array.isArray(window._cacheSuscriptoresVIP)
      ? window._cacheSuscriptoresVIP
      : []),
    ...(window.newslettersCache && typeof window.newslettersCache === "object"
      ? Object.values(window.newslettersCache)
      : []),
  ];

  fuentesVIP.forEach((sub) => {
    const nombre = String(sub?.nombre || "")
      .trim()
      .toUpperCase();
    const clave = normalizarClave(nombre);
    if (!nombre || vistos.has(clave)) return;
    vistos.add(clave);

    lista.push({
      nombre,
      telefono: String(sub?.telefono || "").trim(),
      origen: "VIP",
    });
  });

  return lista;
};

window.renderizarOpcionesDropdownVIP = function (filtro = "") {
  const dropdown = document.getElementById("dropdownClientesVIP");
  const input = document.getElementById("catClienteNombre");
  if (!dropdown || !input) return;

  const termino = String(filtro || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

  const valorActual = String(input.value || "")
    .trim()
    .toUpperCase();
  const clientes = window._obtenerListaClientesSugeridosVIP().filter((item) => {
    if (!termino) return true;
    const textoItem = `${item.nombre} ${item.telefono} ${item.origen}`
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
    return textoItem.includes(termino);
  });

  dropdown.innerHTML = "";

  if (clientes.length === 0) {
    dropdown.innerHTML = `
      <div class="px-3 py-2 text-[10px] font-semibold text-slate-500 flex items-center gap-2">
        <i class="fa-solid fa-circle-info text-rose-400 text-[11px]"></i>
        <span>Sin coincidencias; puedes escribir el nombre manualmente.</span>
      </div>
    `;
    return;
  }

  clientes.forEach((item, idx) => {
    const esSeleccionado = valorActual === item.nombre;
    const esUltimo = idx === clientes.length - 1;
    const lineaSeparadora = esUltimo ? "" : "border-b border-pink-200/80";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = esSeleccionado
      ? `w-full text-left px-3 py-2 bg-gradient-to-r from-emerald-100/90 via-pink-100/80 to-rose-100/80 ${lineaSeparadora} flex items-center justify-between gap-2 transition-all cursor-pointer`
      : `w-full text-left px-3 py-2 bg-white hover:bg-gradient-to-r hover:from-pink-50 hover:to-emerald-50/70 ${lineaSeparadora} flex items-center justify-between gap-2 transition-all cursor-pointer`;

    const badgeColor =
      item.origen === "COMPRAS"
        ? "bg-emerald-100 text-emerald-800 border-emerald-200"
        : item.origen === "VIP"
          ? "bg-pink-100 text-rose-700 border-pink-200"
          : "bg-rose-50 text-rose-700 border-rose-200";

    btn.innerHTML = `
      <div class="flex items-center gap-2 min-w-0">
        <i class="fa-solid ${esSeleccionado ? "fa-circle-check text-emerald-600" : "fa-user-check text-rose-500"} text-[11px] flex-shrink-0"></i>
        <div class="min-w-0">
          <div class="text-[11px] font-black text-slate-900 uppercase truncate leading-tight">${item.nombre}</div>
          ${
            item.telefono
              ? `<div class="text-[10px] font-mono font-semibold text-slate-600 truncate leading-tight mt-0.5">${item.telefono}</div>`
              : ""
          }
        </div>
      </div>
      <span class="px-1.5 py-0.5 rounded-md border ${badgeColor} text-[9px] font-black uppercase tracking-wider flex-shrink-0">
        ${item.origen}
      </span>
    `;

    btn.onclick = () => {
      input.value = item.nombre;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      window.cerrarDropdownClientesVIP();
    };

    dropdown.appendChild(btn);
  });
};

window.abrirDropdownClientesVIP = function () {
  const dropdown = document.getElementById("dropdownClientesVIP");
  const input = document.getElementById("catClienteNombre");
  if (!dropdown || !input) return;
  window.renderizarOpcionesDropdownVIP(input.value);
  dropdown.classList.remove("hidden");
};

window.filtrarDropdownClientesVIP = function (valor) {
  window.renderizarOpcionesDropdownVIP(valor);
  const dropdown = document.getElementById("dropdownClientesVIP");
  if (dropdown && dropdown.classList.contains("hidden")) {
    dropdown.classList.remove("hidden");
  }
};

window.cerrarDropdownClientesVIP = function () {
  const dropdown = document.getElementById("dropdownClientesVIP");
  if (dropdown) dropdown.classList.add("hidden");
};

document.addEventListener("click", (e) => {
  const input = document.getElementById("catClienteNombre");
  const dropdown = document.getElementById("dropdownClientesVIP");
  if (!input || !dropdown) return;
  if (!input.contains(e.target) && !dropdown.contains(e.target)) {
    dropdown.classList.add("hidden");
  }
});

// Función global para abrir el modal con el detalle de productos del pedido
window.abrirModalDetallePedidoPorId = function (idDoc) {
  const pedidoData = window.mapaPedidosGlobal
    ? window.mapaPedidosGlobal.get(idDoc)
    : null;

  const items = pedidoData ? pedidoData.items : [];
  const nombreCliente = pedidoData ? pedidoData.nombre : "DETALLE DE PEDIDO";
  const totalGeneral = pedidoData ? pedidoData.totalGeneral : 0;

  const modalAnterior = document.getElementById("modalDetallePedidoUnico");
  if (modalAnterior) modalAnterior.remove();

  const inventarioReferencia =
    Array.isArray(window.listaProductosCloud) &&
    window.listaProductosCloud.length > 0
      ? window.listaProductosCloud
      : typeof cacheProductosInventario !== "undefined"
        ? cacheProductosInventario
        : [];

  let cantidadTotalProductos = 0;
  let itemsHtml = "";
  if (!items || items.length === 0) {
    itemsHtml = `<tr><td colspan="4" class="text-center p-6 text-slate-500 font-bold uppercase text-xs">No hay productos registrados en este pedido.</td></tr>`;
  } else {
    items.forEach((item) => {
      const nombreProd = item.name || "Producto sin nombre";
      const cantidad = Number(item.quantity || 1);
      cantidadTotalProductos += cantidad;
      const precioUnit = Number(item.price || 0);
      const subtotal = Number(item.suntotal || precioUnit * cantidad || 0);

      let imagenProd = item.image || item.img || "";
      const idProdRef = item.productId || item.productid || item.id;
      if (!imagenProd && idProdRef && Array.isArray(inventarioReferencia)) {
        const prodMatch = inventarioReferencia.find((p) => p.id === idProdRef);
        if (prodMatch && prodMatch.imagen) {
          imagenProd = prodMatch.imagen;
        }
      }
      if (!imagenProd) {
        imagenProd = "https://placehold.co/100x100?text=Varius";
      }

      itemsHtml += `
                <tr class="border-b border-pink-100/80 hover:bg-gradient-to-r hover:from-pink-50/50 hover:to-emerald-50/40 transition-colors">
                    <td class="p-3 flex items-center gap-3">
                        <img src="${imagenProd}" alt="${nombreProd}" class="w-11 h-11 object-cover rounded-xl border border-pink-200 shadow-sm flex-shrink-0 bg-white" onerror="this.onerror=null;this.src='https://placehold.co/100x100?text=Varius'">
                        <span class="text-xs font-black text-slate-950 uppercase tracking-tight">${nombreProd}</span>
                    </td>
                    <td class="p-3 text-center">
                        <span class="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-pink-500/10 text-pink-700 border border-pink-500/20 text-xs font-mono font-black">${cantidad}</span>
                    </td>
                    <td class="p-3 text-right text-xs font-mono font-bold text-slate-800">$ ${precioUnit.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td class="p-3 text-right text-xs font-mono font-black text-emerald-700">$ ${subtotal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                </tr>
            `;
    });
  }

  const modalDiv = document.createElement("div");
  modalDiv.id = "modalDetallePedidoUnico";
  modalDiv.className =
    "fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4 animate-in fade-in duration-200";

  modalDiv.innerHTML = `
        <div class="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl border border-pink-200/80 overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95">
            <div class="p-6 bg-gradient-to-r from-emerald-50 via-pink-50/70 to-rose-50/70 border-b border-pink-100 flex items-center justify-between">
                <div class="flex items-center gap-3">
                    <div class="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
                        <i class="fa-solid fa-bag-shopping text-sm"></i>
                    </div>
                    <div>
                        <h3 class="text-[10px] font-black text-rose-600 uppercase tracking-widest">Detalle de Pedido / Compras</h3>
                        <h4 class="text-sm font-black text-slate-950 uppercase tracking-tight mt-0.5">${nombreCliente}</h4>
                    </div>
                </div>
                <button type="button" onclick="document.getElementById('modalDetallePedidoUnico').remove()" class="group w-9 h-9 rounded-xl bg-white hover:bg-rose-500 hover:text-white text-slate-500 border border-rose-200/80 flex items-center justify-center transition-all cursor-pointer shadow-sm active:scale-95" title="Cerrar detalle">
    <i class="fa-solid fa-xmark text-sm group-hover:rotate-90 transition-transform duration-200"></i>
</button>
            </div>

            <div class="p-6 overflow-y-auto flex-1">
                <div class="overflow-x-auto border border-pink-100 rounded-2xl">
                    <table class="w-full text-left border-collapse">
                        <thead>
                            <tr class="bg-gradient-to-r from-pink-50/80 to-emerald-50/60 border-b border-pink-100 text-slate-600 font-black text-[9px] uppercase tracking-widest">
                                <th class="p-3">Producto</th>
                                <th class="p-3 text-center">Cant.</th>
                                <th class="p-3 text-right">Precio Unit.</th>
                                <th class="p-3 text-right">Subtotal</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${itemsHtml}
                        </tbody>
                    </table>
                </div>
            </div>

            <div class="p-6 bg-gradient-to-r from-emerald-50/80 via-pink-50/50 to-rose-50/60 border-t border-pink-100 flex flex-wrap items-center justify-between gap-3">
                <div class="flex items-center gap-2">
                    <span class="text-[11px] font-black text-slate-700 uppercase tracking-wider">Cantidad Total de Productos:</span>
                    <span class="px-3 py-1 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white font-mono text-xs font-black shadow-sm">${cantidadTotalProductos}</span>
                </div>
                <div class="flex items-center gap-3">
                    <span class="text-xs font-black text-slate-700 uppercase tracking-widest">Monto Total General:</span>
                    <span class="text-lg font-mono font-black text-emerald-700">$ ${Number(totalGeneral || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
            </div>
        </div>
    `;

  document.body.appendChild(modalDiv);
};

function formatearCapitalizacionRegion(textoRegion) {
  if (!textoRegion) return "Venezuela";
  return String(textoRegion)
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((palabra) =>
      palabra.length > 0
        ? palabra.charAt(0).toUpperCase() + palabra.slice(1)
        : "",
    )
    .join(" ");
}

function extraerRegionDesdeDireccion(direccionRaw) {
  if (!direccionRaw) return "Venezuela";
  const texto = String(direccionRaw).trim();
  if (!texto) return "Venezuela";

  // Evitar códigos Plus (ej. 4P4C+7MG)
  if (/[a-z0-9]+\+[a-z0-9]+/i.test(texto)) {
    return "Venezuela";
  }

  const normalizar = (s) =>
    String(s)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  const textoNorm = ` ${normalizar(texto)} `;
  const textoSinPais = ` ${normalizar(texto)
    .replace(/\bvenezuela\b/g, " ")
    .replace(/\s+/g, " ")
    .trim()} `;

  const mapaZonasARegion = {
    // Carabobo
    valencia: "Carabobo",
    mariara: "Carabobo",
    yagua: "Carabobo",
    guacara: "Carabobo",
    trigal: "Carabobo",
    trigalena: "Carabobo",
    prebo: "Carabobo",
    parral: "Carabobo",
    nispero: "Carabobo",
    "puerto cabello": "Carabobo",
    bejuma: "Carabobo",
    tocuyito: "Carabobo",
    "ciudad alianza": "Carabobo",
    "flor amarillo": "Carabobo",
    "valle dorado": "Carabobo",
    "valle dirado": "Carabobo",
    trapichito: "Carabobo",
    "ruiz pineda": "Carabobo",
    manongo: "Carabobo",
    naguanagua: "Carabobo",
    "san diego": "Carabobo",
    bosqueserino: "Carabobo",
    parqueserino: "Carabobo",
    carabobo: "Carabobo",
    "avenida bolivar": "Carabobo",
    "los guayos": "Carabobo",
    paraparal: "Carabobo",
    guigue: "Carabobo",
    vina: "Carabobo",
    vinedo: "Carabobo",
    michelena: "Carabobo",
    "las aguitas": "Carabobo",
    "lomas del este": "Carabobo",
    "ciudad alinza": "Carabobo",
    "santa rosa": "Carabobo",
    "big low": "Carabobo",
    "big low center": "Carabobo",
    "estado carabobo": "Carabobo",

    // Zulia
    maracaibo: "Zulia",
    zulia: "Zulia",
    machiques: "Zulia",

    // Miranda
    "los teques": "Miranda",
    "ocumare del tuy": "Miranda",

    // Caracas
    propatria: "Caracas",
    catia: "Caracas",
    chacao: "Caracas",
    concresa: "Caracas",
    boleita: "Caracas",
    casanova: "Caracas",
    carlota: "Caracas",
    antimano: "Caracas",
    "23 enero": "Caracas",
    "23 de enero": "Caracas",
    petare: "Caracas",
    urbina: "Caracas",
    "la vega": "Caracas",
    "el paraiso": "Caracas",
    guarenas: "Caracas",
    guatire: "Caracas",
    guatires: "Caracas",
    chacaito: "Caracas",
    hatillo: "Caracas",
    libertador: "Caracas",
    altamira: "Caracas",
    caracas: "Caracas",
    caraca: "Caracas",
    cementerio: "Caracas",
    baruta: "Caracas",
    hoyada: "Caracas",
    mercedes: "Caracas",
    tiuna: "Caracas",
    "sabana grande": "Caracas",
    macaracuay: "Caracas",
    cortijo: "Caracas",
    adjunta: "Caracas",
    "santa monica": "Caracas",
    "plaza venezuela": "Caracas",
    chuao: "Caracas",
    valle: "Caracas",

    // Nueva Esparta
    pampatar: "Nueva Esparta",
    margarita: "Nueva Esparta",
    porlamar: "Nueva Esparta",
    "nueva esparta": "Nueva Esparta",

    // Lara
    carora: "Lara",
    carara: "Lara",
    barquisimeto: "Lara",
    lara: "Lara",
    cabudare: "Lara",

    // Bolívar
    "san feliz": "Bolívar",
    "san felix": "Bolívar",
    bolivar: "Bolívar",
    "puerto ordaz": "Bolívar",
    upata: "Bolívar",

    // Falcón
    coro: "Falcón",
    falcon: "Falcón",
    "punto fijo": "Falcón",
    "pto fijo": "Falcón",

    // Aragua
    turmero: "Aragua",
    maracay: "Aragua",
    "la victoria": "Aragua",
    magdaleno: "Aragua",
    aragua: "Aragua",
    "santa teresa": "Aragua",
    "santa tersa": "Aragua",

    // Guárico
    zaraza: "Guárico",
    "san juan": "Guárico",
    morros: "Guárico",
    guarico: "Guárico",
    calabozo: "Guárico",

    // Sucre
    cumana: "Sucre",
    sucre: "Sucre",

    // Táchira
    vigia: "Táchira",
    "el vigia": "Táchira",
    tachira: "Táchira",
    "san cristobal": "Táchira",
    "san crístobal": "Táchira",
    "san antonio": "Táchira",

    // Portuguesa / Variantes frecuentes
    acarigua: "Portuguesa",
    valera: "Trujillo",
    "san fernando": "Apure",
    anzoategui: "Anzoátegui",
    anzdategui: "Anzoátegui",
    vargas: "Vargas",
    anzuatequi: "Anzoátegui",
    "san carlo": "Cojedes",
    tigre: "Anzoátegui",
  };

  const entradasOrdenadas = Object.entries(mapaZonasARegion).sort(
    (a, b) => normalizar(b[0]).length - normalizar(a[0]).length,
  );

  for (const [clave, regionDestino] of entradasOrdenadas) {
    const claveNorm = normalizar(clave);
    if (
      claveNorm &&
      (textoNorm.includes(` ${claveNorm} `) ||
        textoSinPais.includes(` ${claveNorm} `))
    ) {
      return formatearCapitalizacionRegion(regionDestino);
    }
  }

  const otrosEstados = [
    "Amazonas",
    "Anzoátegui",
    "Apure",
    "Barinas",
    "Cojedes",
    "Delta Amacuro",
    "Mérida",
    "Miranda",
    "Monagas",
    "Portuguesa",
    "Trujillo",
    "La Guaira",
    "Vargas",
    "Yaracuy",
  ];

  const estadoExtra = otrosEstados.find(
    (est) =>
      textoNorm.includes(` ${normalizar(est)} `) ||
      textoSinPais.includes(` ${normalizar(est)} `),
  );
  if (estadoExtra) {
    return formatearCapitalizacionRegion(estadoExtra);
  }

  const primerSegmento = texto.split(",")[0].trim();
  if (/^\d+\s+[a-z]{1,3}$/i.test(primerSegmento)) {
    return "Venezuela";
  }
  const palabras = primerSegmento.split(/\s+/).slice(0, 2).join(" ");
  return formatearCapitalizacionRegion(palabras || "Venezuela");
}

window.solicitarBajaSuscriptor = function (btn) {
  console.log(
    "🔍 [TELEMETRÍA CLIC]: ¡Se ha disparado el clic en el botón de Baja!",
    btn,
  );

  const idDocumento = btn.getAttribute("data-id");
  console.log(
    `🔍 [TELEMETRÍA ID]: ID extraído de la tarjeta -> "${idDocumento}"`,
  );

  if (!idDocumento) {
    console.error(
      "🚨 [ERROR CRÍTICO]: No se pudo extraer el 'data-id' de la tarjeta.",
    );
    return;
  }

  if (typeof window.mostrarAlertaVarius !== "function") {
    console.error(
      "🚨 [ERROR CRÍTICO]: La función global 'window.mostrarAlertaVarius' NO está definida o accesible en este ámbito.",
    );
    return;
  }

  console.log(
    "📡 [TELEMETRÍA MODAL]: Invocando 'window.mostrarAlertaVarius'...",
  );
  let vueltaProcesada = false;

  window.mostrarAlertaVarius(
    "Dar de Baja Suscriptor",
    "¿Estás seguro de cambiar el estado del suscriptor a [DESUSCRITO], colega?",
    "baja",
    async (conceptoDeBaja) => {
      console.log(
        "🟢 [MODAL CONFIRMADO]: El operador aceptó la baja. Concepto recibido:",
        conceptoDeBaja,
      );
      if (vueltaProcesada) {
        console.log(
          "⏱️ [Bloqueo de Seguridad]: Intento de doble disparo interceptado con éxito.",
        );
        return;
      }
      try {
        vueltaProcesada = true;
        const database = window.db || db;
        if (!database) {
          throw new Error(
            "La instancia 'db' de Firestore no está accesible en los boxes de este archivo.",
          );
        }
        const suscriptorRef = doc(database, "suscripciones", idDocumento);
        console.log(
          `📡 [VariUs Online]: Modificando Estado del suscriptor ${idDocumento} en Firestore...`,
        );
        await updateDoc(suscriptorRef, {
          status: "BAJA",
          motivoBaja: conceptoDeBaja || "baja_sin_motivo",
          fechaBaja: serverTimestamp(),
        });
        console.log(
          `[VariUs Online]: Sincronización de BAJA exitosa para: ${idDocumento}`,
        );
        let servicioAnalitica = window.AnalyticsService;
        if (!servicioAnalitica) {
          console.log("⏱️ [VariUs]: Objeto global no detectado...");
          const moduloAnalitica =
            await import("/assets/js/AnalyticsService.js");
          servicioAnalitica = window.AnalyticsService;
        }
        if (
          servicioAnalitica &&
          typeof servicioAnalitica.registrarImpactoBaja === "function"
        ) {
          console.log(
            "🚀 [VariUs Online]: Transmitiendo telemetría al AnalyticsService de forma exitosa...",
          );
          await servicioAnalitica.registrarImpactoBaja(
            conceptoDeBaja,
            database,
          );
        } else {
          console.warn(
            "⚠️ [Analítica]: No se pudo enlazar el pipeline analítico de forma asíncrona.",
          );
        }
      } catch (error) {
        console.error("❌ Error al procesar la baja en el emulador:", error);
        vueltaProcesada = false;
      }
    },
  );
};

window.mostrarAlertaVarius = function (titulo, mensaje, tipo, onConfirm) {
  let alertContainer = document.getElementById("varius-custom-alert");
  if (!alertContainer) {
    alertContainer = document.createElement("div");
    alertContainer.id = "varius-custom-alert";
    alertContainer.className =
      "fixed inset-0 bg-slate-950/70 backdrop-blur-md z-[100] hidden items-center justify-center p-4 animate-in fade-in duration-200";
    document.body.appendChild(alertContainer);
  }
  const esSuspension = tipo === "suspender";
  const esBaja = tipo === "baja";
  const esPeligro = esSuspension || esBaja;

  const catalogoMotivos =
    typeof MOTIVOS_BAJA_PREDEFINIDOS !== "undefined" &&
    Array.isArray(MOTIVOS_BAJA_PREDEFINIDOS)
      ? MOTIVOS_BAJA_PREDEFINIDOS
      : [
          {
            key: "saturacion",
            label: "Saturación / Exceso de mensajes",
          },
          {
            key: "el_cliente_solicito_que_le_dieran_de_baja",
            label: "El cliente solicitó que le dieran de baja",
          },
          {
            key: "se_fue_del_pais",
            label: "Se fue del país",
          },
          {
            key: "no_le_interesa_el_contenido",
            label: "No le interesa el contenido o catálogos",
          },
          {
            key: "cambio_de_numero_o_contacto",
            label: "Cambio de número o medio de contacto",
          },
          {
            key: "otro",
            label: "Otro motivo",
          },
        ];

  const opcionesMotivoHtml = catalogoMotivos
    .map((item) => `<option value="${item.key}">${item.label}</option>`)
    .join("");

  alertContainer.innerHTML = `
        <div class="bg-white rounded-[2.5rem] border border-slate-100 shadow-2xl p-7 w-full max-w-md overflow-hidden transform transition-all animate-in zoom-in-95 duration-200 subpixel-antialiased">
            <div class="flex items-center gap-4 mb-4">
                <div class="w-11 h-11 rounded-2xl flex items-center justify-center border text-base ${esPeligro ? "bg-red-50 border-red-100 text-red-600" : "bg-purple-50 border-purple-100 text-purple-600"} shadow-sm">
                    <i class="${esPeligro ? "fa-solid fa-triangle-exclamation" : "fa-solid fa-user-slash"}"></i>
                </div>
                <div>
                    <span class="text-[10px] font-black uppercase tracking-widest text-slate-400 block leading-tight">Confirmación de Pista</span>
                    <h4 class="text-base font-black text-slate-900 tracking-tight mt-0.5">${titulo}</h4>
                </div>
            </div>

            <p class="text-sm text-slate-600 font-semibold leading-relaxed mb-5">${mensaje}</p>

            ${
              esSuspension
                ? `
                <div class="mb-5">
                    <label class="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-2">Motivo de Suspensión (Obligatorio)</label>
                    <textarea id="alert-motivo-texto" placeholder="Escribe el por qué se detiene el flujo comercial, colega..." class="w-full text-xs p-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-red-500 font-semibold text-slate-800 h-20 resize-none style-scrollbar shadow-inner"></textarea>
                </div>
            `
                : ""
            }

            ${
              esBaja
                ? `
                <div class="mb-5 space-y-3">
                    <div>
                        <label for="alert-baja-select" class="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-2">Concepto / Razón de la Baja (Obligatorio)</label>
                        <select id="alert-baja-select" class="w-full text-xs px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-red-500 font-bold text-slate-800 shadow-inner">
                            <option value="">-- Selecciona un motivo predefinido --</option>
                            ${opcionesMotivoHtml}
                        </select>
                    </div>
                    <div id="alert-baja-otro-wrapper" class="hidden">
                        <label for="alert-baja-texto" class="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1.5">Detalle adicional (Opcional)</label>
                        <input id="alert-baja-texto" type="text" placeholder="Ej: Detalle específico del caso..." class="w-full text-xs px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-red-500 font-semibold text-slate-800 shadow-inner" />
                    </div>
                </div>
            `
                : ""
            }

            <div class="grid grid-cols-2 gap-3 mt-3">
                <button id="alert-btn-cancelar" class="h-11 rounded-2xl bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-black uppercase tracking-wider cursor-pointer transition-all active:scale-95 shadow-sm">
                    Cancelar
                </button>
                <button id="alert-btn-confirmar" class="h-11 rounded-2xl text-xs font-black uppercase tracking-wider text-white cursor-pointer transition-all active:scale-95 ${esPeligro ? "bg-red-600 hover:bg-red-700 shadow-md shadow-red-500/20" : "bg-purple-600 hover:bg-purple-700 shadow-md"}">
                    Confirmar
                </button>
            </div>
        </div>
    `;

  alertContainer.classList.remove("hidden");
  alertContainer.classList.add("flex");

  if (esBaja) {
    const selectMotivo = document.getElementById("alert-baja-select");
    const wrapperOtro = document.getElementById("alert-baja-otro-wrapper");
    if (selectMotivo && wrapperOtro) {
      selectMotivo.onchange = () => {
        if (selectMotivo.value === "otro") {
          wrapperOtro.classList.remove("hidden");
        } else {
          wrapperOtro.classList.add("hidden");
        }
      };
    }
  }

  document.getElementById("alert-btn-cancelar").onclick = () => {
    alertContainer.classList.add("hidden");
    alertContainer.classList.remove("flex");
  };

  document.getElementById("alert-btn-confirmar").onclick = () => {
    let nota = "";
    if (esSuspension) {
      const txt = document.getElementById("alert-motivo-texto")?.value.trim();
      if (!txt) {
        alert("⚠️ Ingresar un motivo para suspender la Suscripción.");
        return;
      }
      nota = txt;
    }
    if (esBaja) {
      const selectMotivo = document.getElementById("alert-baja-select");
      const claveSeleccionada = selectMotivo ? selectMotivo.value.trim() : "";
      if (!claveSeleccionada) {
        alert("⚠️ Debe seleccionar un concepto o razón de la baja, colega.");
        return;
      }

      const motivoObj = catalogoMotivos.find(
        (m) => m.key === claveSeleccionada,
      );
      const detalleOtro =
        document.getElementById("alert-baja-texto")?.value.trim() || "";

      if (claveSeleccionada === "otro" && detalleOtro) {
        nota = `${motivoObj?.label || "Otro motivo"}: ${detalleOtro}`;
      } else {
        nota = motivoObj?.label || claveSeleccionada;
      }
    }
    alertContainer.classList.add("hidden");
    alertContainer.classList.remove("flex");

    if (
      esBaja &&
      typeof window.AnalyticsService?.registrarImpactoBaja === "function"
    ) {
      window.AnalyticsService.registrarImpactoBaja(nota);
    }
    if (typeof onConfirm === "function") {
      onConfirm(nota);
    }
  };
};
window.reactivarSuscriptorPista = async function (btn) {
  const idDoc = btn.getAttribute("data-id");
  if (!idDoc) return;
  try {
    const database = window.db || (typeof db !== "undefined" ? db : null);
    if (!database) throw new Error("Firestore no accesible en boxes.");
    const { doc, getDoc, updateDoc, deleteField } =
      await import("https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js");
    const suscriptorRef = doc(database, "suscripciones", idDoc);
    const docSnap = await getDoc(suscriptorRef);
    let motivoPrevio = "baja_sin_motivo";
    if (docSnap.exists()) {
      motivoPrevio = docSnap.data().motivoBaja || "baja_sin_motivo";
    }
    console.log(
      `🚀 [VariUs Online]: Procesando Alta para el ID: ${idDoc} (Motivo a descontar: ${motivoPrevio})`,
    );
    if (
      window.AnalyticsService &&
      typeof window.AnalyticsService.registrarImpactoAlta === "function"
    ) {
      await window.AnalyticsService.registrarImpactoAlta(
        motivoPrevio,
        database,
      );
    } else {
      console.warn(
        "⚠️ [Analítica VariUs]: AnalyticsService no detectado en el entorno global.",
      );
    }
    await updateDoc(suscriptorRef, {
      status: "ACTIVO",
      motivoBaja: deleteField(),
    });
    console.log(
      "🟩 [VariUs Online]: Sincronización de ALTA exitosa en base de datos y Radar.",
    );
  } catch (error) {
    console.error(
      "❌ Error en VariUs Onlineal procesar la re-activación:",
      error,
    );
  }
};

window.marcarEnviadoVIP = async function (orderId) {
  if (
    !confirm(
      "🏎️ ¿Despachar hardware y marcar este pedido corporativo como ENVIADO, colega?",
    )
  )
    return;
  try {
    const orderRef = doc(db, "vip_orders", orderId);
    await updateDoc(orderRef, { status: "Enviado VIP" });
    console.log("✅ [VariUs Online]: Orden VIP firmada como Enviada.");
    if (window.ordersCache[orderId])
      window.ordersCache[orderId].status = "Enviado VIP";
    window.verDetallePedidoVIP(orderId);
    window.applyAllFilters();
  } catch (err) {
    console.error("Fallo al despachar en el emulador:", err);
  }
};
window.suspenderOrdenVIP = async function (orderId) {
  if (!confirm("🛑 ¿Seguro que deseas Suspender esta Negociación Corporativa?"))
    return;
  try {
    const orderRef = doc(db, "vip_orders", orderId);
    await updateDoc(orderRef, { status: "Suspendido VIP" });
    console.log("❌ [VariUs Online]: Orden VIP suspendida.");

    if (window.ordersCache[orderId])
      window.ordersCache[orderId].status = "Suspendido VIP";
    window.verDetallePedidoVIP(orderId);
    window.applyAllFilters();
  } catch (err) {
    console.error("Fallo al suspender en el emulador:", err);
  }
};

const MOTIVOS_BAJA_PREDEFINIDOS = [
  {
    key: "saturacion",
    label: "Saturación / Exceso de mensajes",
  },
  {
    key: "el_cliente_solicito_que_le_dieran_de_baja",
    label: "El cliente solicitó que le dieran de baja",
  },
  {
    key: "se_fue_del_pais",
    label: "Se fue del país",
  },
  {
    key: "no_le_interesa_el_contenido",
    label: "No le interesa el contenido o catálogos",
  },
  {
    key: "cambio_de_numero_o_contacto",
    label: "Cambio de número o medio de contacto",
  },
  {
    key: "otro",
    label: "Otro motivo",
  },
];

function normalizarMotivoPredefinido(entradaMotivo) {
  const normalizar = (txt) =>
    String(txt || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");

  const normEntrada = normalizar(entradaMotivo);
  if (!normEntrada) return "otro";

  // Alias conocidos para mantener compatibilidad con registros anteriores
  if (
    normEntrada === "fuera_del_pais" ||
    normEntrada === "se_fue_del_pais" ||
    normEntrada === "el_cliente_se_fue_del_pais"
  ) {
    return "el_cliente_se_fue_del_pais";
  }

  const coincidencia = MOTIVOS_BAJA_PREDEFINIDOS.find((m) => {
    const normKey = normalizar(m.key);
    const normLabel = normalizar(m.label);
    return (
      normEntrada === normKey ||
      normEntrada === normLabel ||
      normLabel.startsWith(normEntrada)
    );
  });

  return coincidencia ? coincidencia.key : "otro";
}

window.alternarBajaSuscriptor = async function (subId, statusActual) {
  const esActivo =
    String(statusActual || "")
      .trim()
      .toUpperCase() === "ACTIVO";
  const nuevoEstado = esActivo ? "BAJA" : "ACTIVO";

  const tituloModal = esActivo
    ? "Dar de Baja Suscriptor"
    : "Reactivar Suscriptor";
  const mensajeModal = esActivo
    ? `¿Estás seguro de cambiar el estado del suscriptor?`
    : `¿Deseas reactivar a este Suscriptor?`;
  const tipoModal = esActivo ? "baja" : "reactivar";

  window.mostrarAlertaVarius(
    tituloModal,
    mensajeModal,
    tipoModal,
    async (conceptoTexto) => {
      try {
        console.log(
          `📡 [Boxes]: Actualizando documento ID: ${subId} a estado: ${nuevoEstado}`,
        );

        const database = window.db || db;
        if (!database) {
          throw new Error("Instancia 'db' no disponible.");
        }

        const subRef = doc(database, "suscripciones", subId);

        // Si estamos reactivando (!esActivo), rescatamos el motivo previo antes de limpiarlo
        let motivoPrevioRaw = "";
        if (!esActivo) {
          if (Array.isArray(window._cacheSuscriptoresVIP)) {
            const subPrevioCache = window._cacheSuscriptoresVIP.find(
              (item) => item.id === subId || item.idDoc === subId,
            );
            if (subPrevioCache) {
              motivoPrevioRaw =
                subPrevioCache.motivoBajaKey ||
                subPrevioCache.motivoBaja ||
                subPrevioCache.motivo_baja ||
                "";
            }
          }

          if (!motivoPrevioRaw && typeof getDoc === "function") {
            const snapPrevio = await getDoc(subRef);
            if (snapPrevio.exists()) {
              const dataPrev = snapPrevio.data() || {};
              motivoPrevioRaw =
                dataPrev.motivoBajaKey ||
                dataPrev.motivoBaja ||
                dataPrev.motivo_baja ||
                "";
            }
          }
        }

        const motivoLimpio = String(conceptoTexto || "").trim();
        const claveMotivoOficial = normalizarMotivoPredefinido(motivoLimpio);
        const motivoCatalogo = MOTIVOS_BAJA_PREDEFINIDOS.find(
          (m) => m.key === claveMotivoOficial,
        );
        const etiquetaMotivoFinal =
          claveMotivoOficial === "otro" && motivoLimpio
            ? motivoLimpio
            : motivoCatalogo
              ? motivoCatalogo.label
              : motivoLimpio || "Otro motivo";

        const fechaBajaIso = new Date().toISOString();

        const datosActualizados = {
          status: nuevoEstado,
        };

        if (esActivo) {
          datosActualizados.motivoBaja = etiquetaMotivoFinal;
          datosActualizados.motivoBajaKey = claveMotivoOficial;
          datosActualizados.fechaBaja = fechaBajaIso;
        } else {
          datosActualizados.motivoBaja = "";
          datosActualizados.motivoBajaKey = "";
        }

        await updateDoc(subRef, datosActualizados);
        console.log("✅ [Boxes]: ¡Sincronización en Firestore exitosa!");

        // Sincronizar estadísticas globales en analytics_counters/global_stats
        try {
          const statsRef = doc(database, "analytics_counters", "global_stats");

          let activosConteo = null;
          let bajasConteo = null;

          if (Array.isArray(window._cacheSuscriptoresVIP)) {
            const listaSimulada = window._cacheSuscriptoresVIP.map((item) =>
              item.id === subId || item.idDoc === subId
                ? {
                    ...item,
                    status: nuevoEstado,
                    ...(esActivo
                      ? {
                          motivoBaja: etiquetaMotivoFinal,
                          motivoBajaKey: claveMotivoOficial,
                          fechaBaja: fechaBajaIso,
                        }
                      : { motivoBaja: "", motivoBajaKey: "" }),
                  }
                : item,
            );

            activosConteo = listaSimulada.filter(
              (s) =>
                String(s.status || "")
                  .trim()
                  .toUpperCase() === "ACTIVO",
            ).length;
            bajasConteo = listaSimulada.filter(
              (s) =>
                String(s.status || "")
                  .trim()
                  .toUpperCase() === "BAJA",
            ).length;
          }

          const payloadStats = {};

          if (
            typeof activosConteo === "number" &&
            typeof bajasConteo === "number"
          ) {
            const totalBase = activosConteo + bajasConteo;
            const tasaRetencion =
              totalBase > 0
                ? Math.round((activosConteo / totalBase) * 100)
                : 100;

            payloadStats.suscriptores = {
              activos: activosConteo,
              bajas_totales: bajasConteo,
              tasa_retencion: tasaRetencion,
            };
          } else if (typeof increment === "function") {
            payloadStats.suscriptores = {
              activos: increment(esActivo ? -1 : 1),
              bajas_totales: increment(esActivo ? 1 : -1),
            };
          }

          if (esActivo) {
            payloadStats.ultima_baja = fechaBajaIso;

            if (typeof increment === "function") {
              payloadStats.top_motivos_baja = {
                [claveMotivoOficial]: increment(1),
              };
            }
          } else if (motivoPrevioRaw) {
            const claveMotivoPrevio =
              normalizarMotivoPredefinido(motivoPrevioRaw);

            let valorActualMotivo = 0;
            if (typeof getDoc === "function") {
              const snapStats = await getDoc(statsRef);
              if (snapStats.exists()) {
                const statsActuales = snapStats.data() || {};
                valorActualMotivo = Number(
                  statsActuales?.top_motivos_baja?.[claveMotivoPrevio] || 0,
                );
              }
            }

            payloadStats.top_motivos_baja = {
              [claveMotivoPrevio]: Math.max(valorActualMotivo - 1, 0),
            };
          }

          if (Object.keys(payloadStats).length > 0) {
            await setDoc(statsRef, payloadStats, { merge: true });
            console.log(
              "📊 [Radar]: Estadísticas de analytics_counters/global_stats actualizadas.",
            );
          }
        } catch (statsErr) {
          console.warn(
            "⚠️ [Radar]: No se pudo sincronizar analytics_counters/global_stats:",
            statsErr,
          );
        }
      } catch (err) {
        console.error(
          "🛑 Fallo crítico al escribir en la colección suscripciones:",
          err,
        );
        alert(
          "⚠️ Error de escritura en boxes. Revisa la consola (F12) para más detalles.",
        );
      }
    },
  );
};

let radarFugasAbierto = false;
let radarFugasUltimoData = null;

window.toggleAcordeonRadarFugas = function () {
  radarFugasAbierto = !radarFugasAbierto;
  renderizarRadarFugasAcordeon(radarFugasUltimoData);
};

function formatearFechaUltimaBaja(docData) {
  if (!docData || typeof docData !== "object") return "Sin registro";

  const candidata =
    docData.ultima_baja ||
    docData.ultimaBaja ||
    docData.fecha_ultima_baja ||
    docData.fechaUltimaBaja ||
    docData.lastUnsubscribeAt ||
    docData.updatedAt ||
    docData.timestamp ||
    null;

  if (!candidata) return "Sin fecha";

  const fechaObj =
    typeof candidata?.toDate === "function"
      ? candidata.toDate()
      : new Date(candidata);

  if (!fechaObj || Number.isNaN(fechaObj.getTime())) {
    return typeof candidata === "string" && candidata.trim()
      ? candidata.trim()
      : "Sin fecha";
  }

  return fechaObj.toLocaleDateString("es-VE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function renderizarRadarFugasAcordeon(statsData) {
  const container = document.getElementById("radar-fugas-container");
  if (!container) return;

  radarFugasUltimoData = statsData || null;

  container.className =
    "bg-white rounded-[2.5rem] border border-slate-200/90 p-5 sm:p-6 shadow-sm transition-all";

  const motivosRaw =
    statsData && typeof statsData.top_motivos_baja === "object"
      ? statsData.top_motivos_baja
      : null;

  const entradas = motivosRaw
    ? Object.entries(motivosRaw).filter(([, cant]) => Number(cant) > 0)
    : [];

  const totalBajas = entradas.reduce(
    (acc, [, cant]) => acc + (Number(cant) || 0),
    0,
  );

  const fechaUltimaBajaTexto =
    typeof formatearFechaDatoBaja === "function"
      ? formatearFechaDatoBaja(
          statsData?.ultima_baja ||
            statsData?.ultimaBaja ||
            statsData?.fecha_ultima_baja ||
            statsData?.updatedAt ||
            null,
        )
      : "Sin fecha";

  entradas.sort((a, b) => (Number(b[1]) || 0) - (Number(a[1]) || 0));

  const maxCantidad = entradas.reduce(
    (max, [, cant]) => Math.max(max, Number(cant) || 0),
    1,
  );

  const escaparAttr = (str) =>
    String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

  const cuerpoHtml =
    entradas.length === 0
      ? `
        <div class="py-6 px-4 rounded-2xl bg-emerald-50/50 border border-emerald-100 text-center">
          <i class="fa-solid fa-shield-heart text-emerald-500 text-lg mb-1.5 block"></i>
          <p class="text-slate-600 font-extrabold uppercase tracking-wider text-[11px]">
            Sin registros de fugas en esta sesión local.
          </p>
        </div>
      `
      : `
        <div class="space-y-4">
          ${entradas
            .map(([motivo, cantidadRaw]) => {
              const cantidad = Number(cantidadRaw) || 0;
              const claveLower = String(motivo).toLowerCase();
              const nombreFormateado = String(motivo)
                .replace(/_/g, " ")
                .toUpperCase();

              const esAlertaAmarilla =
                claveLower.includes("spam") ||
                claveLower.includes("pesado") ||
                claveLower.includes("saturacion") ||
                claveLower.includes("saturación") ||
                claveLower.includes("frecuencia");

              const estilosCriticos = esAlertaAmarilla
                ? {
                    punto: "bg-amber-500 ring-4 ring-amber-100",
                    barra: "bg-gradient-to-r from-amber-400 to-amber-500",
                    badge: "bg-amber-50 text-amber-800 border-amber-200",
                    textoCantidad: "text-amber-900",
                    etiquetaNivel: "ALERTA MEDIA",
                  }
                : {
                    punto: "bg-rose-600 ring-4 ring-rose-100",
                    barra: "bg-gradient-to-r from-rose-500 to-rose-600",
                    badge: "bg-rose-50 text-rose-700 border-rose-200",
                    textoCantidad: "text-rose-800",
                    etiquetaNivel: "CRÍTICO",
                  };

              const porcentajeAncho = Math.min(
                Math.max(Math.round((cantidad / maxCantidad) * 100), 12),
                100,
              );

              return `
                <div
                  role="button"
                  tabindex="0"
                  data-radar-motivo-item="1"
                  data-motivo="${escaparAttr(motivo)}"
                  data-label="${escaparAttr(nombreFormateado)}"
                  data-cantidad="${cantidad}"
                  title="Ver suscriptores dados de baja por este motivo"
                  class="p-3.5 rounded-2xl bg-slate-50/70 hover:bg-rose-50/40 border border-slate-200/80 hover:border-rose-300 flex flex-col gap-2 subpixel-antialiased transition-all cursor-pointer group"
                >
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex items-center gap-2.5 min-w-0">
                      <span class="w-2.5 h-2.5 rounded-full flex-shrink-0 ${estilosCriticos.punto}"></span>
                      <span class="text-xs font-extrabold text-slate-800 group-hover:text-rose-700 tracking-wide uppercase truncate transition-colors">
                        ${nombreFormateado}
                      </span>
                      <span class="hidden sm:inline-block px-2 py-0.5 rounded-md border text-[10px] font-black tracking-wider uppercase ${estilosCriticos.badge}">
                        ${estilosCriticos.etiquetaNivel}
                      </span>
                    </div>

                    <div class="flex items-center gap-2">
                      <span class="px-2.5 py-1 rounded-xl border text-[11px] font-black tracking-wider uppercase ${estilosCriticos.badge} ${estilosCriticos.textoCantidad}">
                        ${cantidad} ${cantidad === 1 ? "BAJA" : "BAJAS"}
                      </span>
                      <i class="fa-solid fa-up-right-from-square text-[11px] text-slate-400 group-hover:text-rose-600 transition-colors"></i>
                    </div>
                  </div>

                  <div class="w-full bg-slate-200/70 h-2.5 rounded-full overflow-hidden">
                    <div
                      class="${estilosCriticos.barra} h-full rounded-full transition-all duration-500"
                      style="width: ${porcentajeAncho}%"
                    ></div>
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      `;

  container.innerHTML = `
    <div class="flex items-center justify-between gap-3 select-none">
      <div
        onclick="window.toggleAcordeonRadarFugas()"
        class="flex items-center gap-3 min-w-0 cursor-pointer group flex-1 py-0.5"
      >
        <div class="w-9 h-9 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200/80 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
          <i class="fa-solid fa-triangle-exclamation text-sm"></i>
        </div>
        <div class="min-w-0">
          <h3 class="text-slate-900 font-black text-xs sm:text-[13px] uppercase tracking-wider leading-tight truncate">
            Radar de Fugas Críticas
          </h3>
          <p class="text-slate-500 font-semibold text-[11px] leading-tight mt-0.5 truncate">
            Métricas de deserción y motivos de baja
          </p>
        </div>
      </div>

      <div class="flex items-center gap-2.5 flex-shrink-0">
        <div class="flex flex-col items-end">
          <span
            class="px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-black tracking-wider uppercase shadow-2xs"
            title="Total de bajas registradas"
          >
            <i class="fa-solid fa-user-minus mr-1 text-[10px]"></i>
            ${totalBajas} ${totalBajas === 1 ? "BAJA" : "BAJAS"}
          </span>
          <span class="text-[10px] font-bold text-slate-400 mt-1 pr-1">
            Últ. baja: <strong class="text-slate-600">${fechaUltimaBajaTexto}</strong>
          </span>
        </div>

        <button
          type="button"
          onclick="window.toggleAcordeonRadarFugas()"
          aria-expanded="${radarFugasAbierto}"
          aria-label="Abrir o cerrar Radar de Fugas Críticas"
          class="w-9 h-9 rounded-full bg-slate-100 hover:bg-rose-500 text-slate-600 hover:text-white border border-slate-200/90 hover:border-rose-500 flex items-center justify-center transition-all duration-200 cursor-pointer active:scale-95"
        >
          <i class="fa-solid fa-chevron-down text-xs transition-transform duration-300 ${radarFugasAbierto ? "rotate-180" : ""}"></i>
        </button>
      </div>
    </div>

    <div
      class="transition-all duration-300 overflow-hidden ${
        radarFugasAbierto
          ? "max-h-[1200px] opacity-100 mt-5 pt-4 border-t border-slate-100"
          : "max-h-0 opacity-0 mt-0 pt-0 border-t-0 pointer-events-none"
      }"
    >
      ${cuerpoHtml}
    </div>
  `;

  if (!container.dataset.radarClickBound) {
    container.dataset.radarClickBound = "1";
    container.addEventListener("click", (event) => {
      const itemEl = event.target.closest("[data-radar-motivo-item]");
      if (!itemEl) return;

      const motivo = itemEl.getAttribute("data-motivo") || "";
      const label = itemEl.getAttribute("data-label") || motivo.toUpperCase();
      const cantidad = Number(itemEl.getAttribute("data-cantidad") || 0);

      if (typeof window.abrirModalClientesPorMotivoBaja === "function") {
        window.abrirModalClientesPorMotivoBaja(motivo, label, cantidad);
      } else {
        console.warn(
          "⚠️ abrirModalClientesPorMotivoBaja no está definida en window.",
        );
      }
    });
  }
}

function escucharRadarFugasTiempoReal() {
  if (unsubscribeRadarFugas) return;
  const container = document.getElementById("radar-fugas-container");
  if (!container) return;

  renderizarRadarFugasAcordeon(null);

  const database = window.db || (typeof db !== "undefined" ? db : null);
  if (
    !database ||
    typeof doc !== "function" ||
    typeof onSnapshot !== "function"
  ) {
    console.log("⏱️ [Radar VariUs]: Esperando apertura de módulo...");
    return;
  }

  try {
    console.log(
      "📡 [Radar]: Activando detector de fugas críticas en el emulador...",
    );
    unsubscribeRadarFugas = onSnapshot(
      doc(database, "analytics_counters", "global_stats"),
      (docSnap) => {
        const statsData = docSnap.exists() ? docSnap.data() : null;
        renderizarRadarFugasAcordeon(statsData);
      },
      (error) => {
        console.log("📡 [Radar]: Escucha pausada de forma pasiva.");
      },
    );
  } catch (criticalError) {
    console.log("⚠️ [Radar]: Bloqueo preventivo de arranque evitado.");
  }
}
async function escucharCatalogosVIPTiempoReal() {
  if (unsubscribeCatalogosVIP) return;
  console.log(
    "[VariUs Online]: Activando sensor en tiempo real para Catálogos VIP...",
  );
  await cargarCacheProductosDesdeFirestore();
  unsubscribeCatalogosVIP = onSnapshot(
    catalogosMedidaRef,
    (snapshot) => {
      const tablaVIP = document.getElementById("tablaCatalogosVIPDinamicos");
      if (!tablaVIP) {
        console.warn(
          "⚠️ [VariUs Online]: Tabla VIP no detectada en el DOM actual. Esperando cambio de pestaña.",
        );
        return;
      }
      tablaVIP.innerHTML = "";
      if (snapshot.empty) {
        tablaVIP.innerHTML = `
                <tr>
                    <td colspan="6" class="p-8 text-center text-slate-400 font-bold uppercase tracking-wider text-[9px]">
                        <div class="w-10 h-10 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-3 text-sm">
                            <i class="fa-solid fa-folder-open"></i>
                        </div>
                        No se han emitido catálogos personalizados a medida todavía.
                    </td>
                </tr>
            `;
        return;
      }
      snapshot.forEach((docSnap) => {
        const idDoc = docSnap.id;
        const data = docSnap.data();
        const cliente =
          data.clienteDestino || data.cliente || "Cliente Anónimo";
        const titulo =
          data.tituloCatalogo || data.titulo || "Propuesta de Stock";
        const status = String(data.status || "ACTIVO").toUpperCase();
        let totalCotizacion = 0;
        if (data.productos && Array.isArray(data.productos)) {
          data.productos.forEach((pVIP) => {
            const idProd = pVIP.id_producto || pVIP.id;
            const itemBase = cacheProductosInventario.find(
              (x) => x.id === idProd,
            );
            if (itemBase) {
              const precioBase = Number(itemBase.precio) || 0;
              const descPorcentaje = Number(
                pVIP.descuento_aplicado || pVIP.descuento || 0,
              );
              const precioConDescuento =
                precioBase * (1 - descPorcentaje / 100);
              const cantidad = Number(pVIP.cantidad) || 1;
              totalCotizacion += precioConDescuento * cantidad;
            }
          });
        }
        const isActivo = status === "ACTIVO";
        const statusLabelClass = isActivo
          ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
          : "bg-rose-500/10 text-rose-600 border-rose-500/20";
        let badgeHistorial = `<span class="px-2 py-1 text-[9px] font-bold bg-slate-100 text-slate-400 rounded-md">💤 Sin Enviar</span>`;
        if (data.fechaEnvio) {
          const fecha = data.fechaEnvio.toDate
            ? data.fechaEnvio.toDate()
            : new Date(data.fechaEnvio);
          const fechaFormateada = fecha.toLocaleDateString("es-VE", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          });
          badgeHistorial = `<span class="px-2 py-1 text-[9px] font-black bg-purple-50 text-purple-600 border border-purple-100 rounded-md">📢 Env: ${fechaFormateada}</span>`;
        }
        const tr = document.createElement("tr");

        const enviosCount = Number(data.enviosCount) || 0;
        const aceptacionesCount = Number(data.aceptacionesCount) || 0;
        const tasaAceptacion =
          enviosCount > 0
            ? Math.min(100, Math.round((aceptacionesCount / enviosCount) * 100))
            : null;

        const badgeTasa =
          tasaAceptacion === null
            ? `<span class="px-2.5 py-1 rounded-xl bg-slate-100 text-slate-500 border border-slate-200 text-[10px] font-black">—</span>`
            : tasaAceptacion >= 50
              ? `<span class="px-2.5 py-1 rounded-xl bg-emerald-500/10 text-emerald-700 border border-emerald-500/20 text-[10px] font-black">${tasaAceptacion}%</span>`
              : tasaAceptacion >= 20
                ? `<span class="px-2.5 py-1 rounded-xl bg-amber-500/10 text-amber-700 border border-amber-500/20 text-[10px] font-black">${tasaAceptacion}%</span>`
                : `<span class="px-2.5 py-1 rounded-xl bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-black">${tasaAceptacion}%</span>`;
        tr.className =
          "border-b border-slate-100 hover:bg-slate-50/80 transition-colors text-slate-800 text-xs font-semibold tracking-normal subpixel-antialiased animate-in fade-in";
        tr.innerHTML = `
                <td class="p-4 font-sans text-slate-900 font-bold tracking-tight normal-case flex items-center gap-3">
                    <div class="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center text-xs border border-purple-200/60 flex-shrink-0 shadow-sm">
                        <i class="fa-solid fa-building-user text-xs"></i>
                    </div>
                    <span class="text-slate-950 font-black text-xs tracking-normal uppercase">${cliente}</span>
                </td>
                <td class="p-4 text-slate-700 tracking-normal normal-case font-medium">
                    <div class="font-black text-slate-900 text-xs uppercase tracking-tight">${titulo}</div>
                    <div class="text-[9px] font-black text-purple-600 tracking-wider uppercase mt-0.5">ID LINK: ${idDoc}</div>
                </td>
                <!-- 🔍 2. Fuente del valor de cotización más grande y prominente -->
                <td class="p-4 font-mono font-black text-slate-950 text-sm tracking-tight">
                    $ ${totalCotizacion.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <!-- 🔍 1. Switch de activación adaptado con dimensiones óptimas -->
                <td class="p-4">
                    <div class="flex items-center gap-2.5">
                        <label class="relative inline-flex items-center cursor-pointer select-none">
                            <input type="checkbox" ${isActivo ? "checked" : ""}
                                   onchange="window.toggleEstadoCatalogoVIP('${idDoc}', this.checked)"
                                   class="sr-only peer">
                            <div class="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500 shadow-inner"></div>
                        </label>
                        <span id="status-label-${idDoc}" class="px-3 py-1 rounded-xl border text-[9px] font-black tracking-widest uppercase ${statusLabelClass} shadow-sm">
                            ${status}
                        </span>
                    </div>
                </td>
                <!-- 🔍 3. Historial de envío con badge y fuente forzada a tamaño legible -->
                <td class="p-4 text-center">
                    <div class="inline-flex items-center justify-center [&_*]:!text-[10px] [&_*]:!font-black [&_*]:uppercase [&_*]:tracking-wider px-3 py-1.5 bg-slate-100 border border-slate-200 rounded-xl shadow-sm text-slate-700">
                        ${badgeHistorial}
                    </div>
                </td>
                <td class="p-4 text-center font-mono font-black text-slate-900 text-xs">
                    ${enviosCount}
                </td>
                <td class="p-4 text-center font-mono font-black text-emerald-700 text-xs">
                    ${aceptacionesCount}
                </td>
                <td class="p-4 text-center">
                    ${badgeTasa}
                </td>
                <td class="p-4 text-right">
                    <div class="flex items-center justify-end gap-2">
                        <button type="button" onclick="window.copiarEnlaceVIPDinamico('${idDoc}')"
                                class="h-8 px-3 bg-slate-900 hover:bg-purple-600 text-white font-black text-[9px] uppercase tracking-wider rounded-xl shadow-sm transition-all active:scale-[0.95] flex items-center gap-1.5 cursor-pointer">
                            <i class="fa-solid fa-copy text-[9px]"></i>
                            <span>Copiar Link</span>
                        </button>
                        <button type="button" onclick="window.despacharCatalogoWhatsApp('${idDoc}', '${cliente.replace(/'/g, "\\'")}')"
                                class="h-8 px-3 bg-emerald-500 hover:bg-emerald-600 text-white font-black text-[9px] uppercase tracking-wider rounded-xl shadow-sm transition-all active:scale-[0.95] flex items-center gap-1.5 cursor-pointer">
                            <i class="fa-brands fa-whatsapp text-xs"></i>
                            <span>Enviar VIP</span>
                        </button>
                    </div>
                </td>
            `;
        tablaVIP.appendChild(tr);
      });
    },
    (error) => {
      console.error("❌ Error en telemetría de monitoreo VIP:", error);
    },
  );
}

function formatearFechaDatoBaja(valorFecha) {
  if (!valorFecha) return "Sin fecha";

  const fechaObj =
    typeof valorFecha?.toDate === "function"
      ? valorFecha.toDate()
      : new Date(valorFecha);

  if (!fechaObj || Number.isNaN(fechaObj.getTime())) {
    return typeof valorFecha === "string" && valorFecha.trim()
      ? valorFecha.trim()
      : "Sin fecha";
  }

  return fechaObj.toLocaleDateString("es-VE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

window.obtenerClientesPorMotivoBaja = async function (motivoClave) {
  const normalizarClaveMotivo = (val) =>
    String(val || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");

  const claveBuscada = normalizarClaveMotivo(motivoClave);
  if (!claveBuscada) return [];

  const candidatos = [];

  // 1. Buscar en caché en memoria de suscriptores VIP si existe
  if (Array.isArray(window._cacheSuscriptoresVIP)) {
    window._cacheSuscriptoresVIP.forEach((s) => {
      candidatos.push({
        nombre:
          s.nombre || s.nombreCompleto || s.name || s.cliente || "Sin nombre",
        telefono: s.telefono || s.phone || s.celular || s.whatsapp || "",
        motivo:
          s.motivoBajaKey ||
          s.motivoBaja ||
          s.motivo_baja ||
          s.razonBaja ||
          s.razon_baja ||
          s.motivo ||
          "",
        fechaBaja:
          s.fechaBaja ||
          s.fecha_baja ||
          s.fechaBajaSuscripcion ||
          s.updatedAt ||
          "",
        status: s.status || s.estado || "",
      });
    });
  }

  // 2. Consultar colección "suscripciones" en Firestore
  try {
    const database = window.db || (typeof db !== "undefined" ? db : null);
    if (
      database &&
      typeof getDocs === "function" &&
      typeof collection === "function"
    ) {
      const snapSuscriptores = await getDocs(
        collection(database, "suscripciones"),
      );
      snapSuscriptores.forEach((docSnap) => {
        const data = docSnap.data() || {};
        candidatos.push({
          nombre:
            data.nombre ||
            data.nombreCompleto ||
            data.name ||
            data.cliente ||
            "Sin nombre",
          telefono:
            data.telefono || data.phone || data.celular || data.whatsapp || "",
          motivo:
            data.motivoBajaKey ||
            data.motivoBaja ||
            data.motivo_baja ||
            data.razonBaja ||
            data.razon_baja ||
            data.motivo ||
            "",
          fechaBaja:
            data.fechaBaja ||
            data.fecha_baja ||
            data.fechaBajaSuscripcion ||
            data.updatedAt ||
            "",
          status: data.status || data.estado || "",
        });
      });
    }
  } catch (err) {
    console.warn(
      "⚠️ No se pudo consultar 'suscripciones' para detalle de baja:",
      err,
    );
  }

  const filtrados = candidatos.filter((item) => {
    const motivoItem = normalizarClaveMotivo(item.motivo);
    if (!motivoItem) return false;
    return (
      motivoItem === claveBuscada ||
      motivoItem.includes(claveBuscada) ||
      claveBuscada.includes(motivoItem)
    );
  });

  // Deduplicar por teléfono o nombre + motivo + fecha
  const vistos = new Set();
  const unicos = filtrados.filter((item) => {
    const telLimpio = String(item.telefono || "").replace(/\D/g, "");
    const claveDedup = `${telLimpio || String(item.nombre).trim().toLowerCase()}_${claveBuscada}_${String(item.fechaBaja || "")}`;
    if (vistos.has(claveDedup)) return false;
    vistos.add(claveDedup);
    return true;
  });

  // Ordenar por fecha de baja más reciente primero
  unicos.sort((a, b) => {
    const ta = a.fechaBaja?.toDate
      ? a.fechaBaja.toDate().getTime()
      : new Date(a.fechaBaja || 0).getTime() || 0;
    const tb = b.fechaBaja?.toDate
      ? b.fechaBaja.toDate().getTime()
      : new Date(b.fechaBaja || 0).getTime() || 0;
    return tb - ta;
  });

  return unicos;
};

window.abrirModalClientesPorMotivoBaja = async function (
  motivoClave,
  nombreFormateado,
  cantidadEnContador = 0,
) {
  const modalPrevio = document.getElementById("varius-modal-clientes-baja");
  if (modalPrevio) modalPrevio.remove();

  const modalEl = document.createElement("div");
  modalEl.id = "varius-modal-clientes-baja";
  modalEl.className =
    "fixed inset-0 z-[10000] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200";

  modalEl.innerHTML = `
    <div class="bg-white border border-slate-100 rounded-[2.5rem] w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-200">
      <div class="p-6 bg-rose-50/70 border-b border-rose-100 flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-10 h-10 rounded-2xl bg-rose-100 text-rose-700 border border-rose-200 flex items-center justify-center flex-shrink-0">
            <i class="fa-solid fa-user-xmark text-sm"></i>
          </div>
          <div class="min-w-0">
            <span class="text-[10px] font-black uppercase tracking-widest text-rose-600 block">
              Suscriptores Dados de Baja por Motivo
            </span>
            <h4 class="text-sm font-black text-slate-900 uppercase tracking-tight mt-0.5 truncate">
              ${nombreFormateado}
            </h4>
          </div>
        </div>

        <button
          type="button"
          onclick="document.getElementById('varius-modal-clientes-baja')?.remove()"
          class="group w-9 h-9 rounded-full bg-white hover:bg-rose-500 text-slate-500 hover:text-white border border-slate-200 flex items-center justify-center transition-all duration-200 cursor-pointer shadow-2xs active:scale-95 flex-shrink-0"
          title="Cerrar"
        >
          <i class="fa-solid fa-xmark text-sm transition-transform duration-300 group-hover:rotate-90"></i>
        </button>
      </div>

      <div id="varius-contenido-clientes-baja" class="p-6 overflow-y-auto space-y-3">
        <div class="py-8 text-center text-slate-400 text-xs font-bold uppercase tracking-wider">
          <i class="fa-solid fa-spinner fa-spin mr-2"></i>Consultando suscriptores en suscripciones...
        </div>
      </div>
    </div>
  `;

  modalEl.addEventListener("click", (e) => {
    if (e.target === modalEl) modalEl.remove();
  });

  document.body.appendChild(modalEl);

  const clientes = await window.obtenerClientesPorMotivoBaja(motivoClave);
  const cuerpoModal = document.getElementById("varius-contenido-clientes-baja");
  if (!cuerpoModal) return;

  if (!clientes.length) {
    cuerpoModal.innerHTML = `
      <div class="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 text-center space-y-2">
        <i class="fa-solid fa-circle-info text-slate-400 text-xl block"></i>
        <p class="text-xs font-extrabold text-slate-700 uppercase">
          ${cantidadEnContador} ${Number(cantidadEnContador) === 1 ? "baja registrada" : "bajas registradas"} en contador global
        </p>
        <p class="text-[11px] text-slate-500 leading-relaxed">
          No se encontraron documentos en <strong>suscriptores</strong> con ese motivo registrado.
        </p>
      </div>
    `;
    return;
  }

  cuerpoModal.innerHTML = clientes
    .map((cli) => {
      const telDigitos = String(cli.telefono || "").replace(/\D/g, "");
      const waLink = telDigitos
        ? `https://wa.me/${telDigitos.startsWith("58") ? telDigitos : "58" + telDigitos.replace(/^0/, "")}`
        : null;
      const fechaFormateada = formatearFechaDatoBaja(cli.fechaBaja);

      return `
        <div class="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 flex items-center justify-between gap-3">
          <div class="min-w-0 space-y-1">
            <p class="text-xs font-black text-slate-900 uppercase truncate">
              ${String(cli.nombre || "Sin nombre").toUpperCase()}
            </p>
            <p class="text-xs font-mono font-bold text-slate-600">
              <i class="fa-solid fa-phone text-[10px] text-slate-400 mr-1.5"></i>${cli.telefono || "Sin teléfono"}
            </p>
            <p class="text-[11px] font-semibold text-slate-500">
              <i class="fa-regular fa-calendar text-[10px] text-rose-500 mr-1.5"></i>Fecha de baja: <strong class="text-slate-700">${fechaFormateada}</strong>
            </p>
          </div>

          ${
            waLink
              ? `<a
                  href="${waLink}"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 flex-shrink-0 transition-colors"
                >
                  <i class="fa-brands fa-whatsapp text-xs"></i>Contactar
                </a>`
              : `<span class="px-2.5 py-1 rounded-lg bg-slate-200/70 text-slate-500 text-[10px] font-bold uppercase">Sin WhatsApp</span>`
          }
        </div>
      `;
    })
    .join("");
};

window.despacharCatalogoWhatsApp = async function (idLink, clienteNombre) {
  const idCatalogo = String(idLink || "")
    .trim()
    .toLowerCase();
  if (!idCatalogo) {
    console.warn("⚠️ [VariUs Online]: idLink inválido para despacho VIP.");
    return;
  }

  console.log(
    `📡 [VariUs Online]: Iniciando despacho del catálogo: ${idCatalogo} para ${clienteNombre}`,
  );

  const normalizarTexto = (txt) =>
    String(txt || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();

  const formatearTelefonoWA = (rawTel) => {
    let limpio = String(rawTel || "").replace(/[^0-9]/g, "");
    if (limpio.length === 10 && limpio.startsWith("4")) {
      limpio = "58" + limpio;
    } else if (limpio.length === 11 && limpio.startsWith("0")) {
      limpio = "58" + limpio.substring(1);
    }
    return limpio;
  };

  let telefonoCliente = "";
  const nombreObjetivo = normalizarTexto(clienteNombre);

  // 1. Buscar en clientes unificados de Leads / Orders
  if (Array.isArray(window.cacheClientesCRM) && nombreObjetivo) {
    const clienteMatch = window.cacheClientesCRM.find(
      (c) => normalizarTexto(c?.nombre) === nombreObjetivo && c?.telefono,
    );
    if (clienteMatch) {
      telefonoCliente = formatearTelefonoWA(clienteMatch.telefono);
    }
  }

  // 2. Respaldo en newslettersCache / _cacheSuscriptoresVIP
  if (!telefonoCliente && window.newslettersCache && nombreObjetivo) {
    const suscriptorEncontrado = Object.values(window.newslettersCache).find(
      (sub) => normalizarTexto(sub?.nombre) === nombreObjetivo,
    );
    if (suscriptorEncontrado && suscriptorEncontrado.telefono) {
      telefonoCliente = formatearTelefonoWA(suscriptorEncontrado.telefono);
    }
  }

  if (
    !telefonoCliente &&
    Array.isArray(window._cacheSuscriptoresVIP) &&
    nombreObjetivo
  ) {
    const vipEncontrado = window._cacheSuscriptoresVIP.find(
      (sub) => normalizarTexto(sub?.nombre) === nombreObjetivo,
    );
    if (vipEncontrado && vipEncontrado.telefono) {
      telefonoCliente = formatearTelefonoWA(vipEncontrado.telefono);
    }
  }

  if (!telefonoCliente) {
    try {
      console.log(
        "⏱️ [VariUs Online]: Teléfono ausente. Abriendo modal asíncrono...",
      );
      const inputTlf = await solicitarTelefonoModal(clienteNombre);
      if (!inputTlf) {
        console.log(
          "❌ [VariUs Online]: Despacho cancelado por el operador en el modal.",
        );
        return;
      }
      telefonoCliente = formatearTelefonoWA(inputTlf);
    } catch (err) {
      console.error("❌ [VariUs Online]: Error en el flujo del modal:", err);
      return;
    }
  }

  try {
    const docRef = doc(db, "catalogos_medida", idCatalogo);
    await updateDoc(docRef, {
      fechaEnvio: serverTimestamp(),
      statusEnvio: "ENVIADO",
      enviosCount: increment(1),
    });
    console.log(
      "✅ [VariUs Online]: Auditoría y contador de envíos asentados en Firestore.",
    );
    const urlCatalogoPublico = `https://variusonline.com/catalogo.html?id=${idCatalogo}`;
    const textoMensaje = `📢 *PROPUESTA EXCLUSIVA VIP — VARIUS ONLINE*\n\nEstimado equipo de *${String(clienteNombre || "CLIENTE VIP").toUpperCase()}*,\nSu propuesta a medida ya ha sido configurada en Varius Online con tarifas preferenciales.\n\nPuede revisar cantidades y precios netos haciendo clic en su enlace exclusivo de acceso:\n🔗 ${urlCatalogoPublico}\n\n_Precios válidos por tiempo limitado._ 🏎️💨`;
    const urlWhatsAppAPI = `https://wa.me/${telefonoCliente}?text=${encodeURIComponent(textoMensaje)}`;
    window.open(urlWhatsAppAPI, "_blank");
  } catch (error) {
    console.error("❌ Error crítico despachando catálogo:", error);
    alert(
      "No se pudo registrar la fecha de envío en la base de datos, revisa la consola.",
    );
  }
};

window.poblarSugerenciasClientesVIP = function () {
  const datalist = document.getElementById("listaClientesDestinoVIP");
  if (!datalist) return;

  const vistos = new Set();
  const opciones = [];

  const normalizarClave = (txt) =>
    String(txt || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();

  // 1. Prioridad: clientes unificados de "leads" y "orders" (Clientes Registrados)
  if (Array.isArray(window.cacheClientesCRM)) {
    window.cacheClientesCRM.forEach((cli) => {
      const nombreLimpio = String(cli?.nombre || "")
        .trim()
        .toUpperCase();
      const clave = normalizarClave(nombreLimpio);
      if (!nombreLimpio || vistos.has(clave)) return;
      vistos.add(clave);

      const telTexto = cli?.telefono ? ` • ${cli.telefono}` : "";
      const origenTexto = cli?.etiquetaOrigen ? ` [${cli.etiquetaOrigen}]` : "";
      opciones.push({
        value: nombreLimpio,
        label: `${nombreLimpio}${origenTexto}${telTexto}`,
      });
    });
  }

  // 2. Respaldo: suscriptores VIP o caché de boletines si no estaban ya
  const fuentesSecundarias = [
    ...(Array.isArray(window._cacheSuscriptoresVIP)
      ? window._cacheSuscriptoresVIP
      : []),
    ...(window.newslettersCache && typeof window.newslettersCache === "object"
      ? Object.values(window.newslettersCache)
      : []),
  ];

  fuentesSecundarias.forEach((sub) => {
    const nombreLimpio = String(sub?.nombre || "")
      .trim()
      .toUpperCase();
    const clave = normalizarClave(nombreLimpio);
    if (!nombreLimpio || vistos.has(clave)) return;
    vistos.add(clave);

    const telTexto = sub?.telefono ? ` • ${sub.telefono}` : "";
    opciones.push({
      value: nombreLimpio,
      label: `${nombreLimpio} [VIP]${telTexto}`,
    });
  });

  datalist.innerHTML = "";
  opciones.forEach((op) => {
    const optionEl = document.createElement("option");
    optionEl.value = op.value;
    optionEl.label = op.label;
    datalist.appendChild(optionEl);
  });
};
function solicitarTelefonoModal(clienteNombre) {
  return new Promise((resolve) => {
    const modal = document.getElementById("customPhoneModal");
    const mensaje = document.getElementById("customPhoneModalMessage");
    const input = document.getElementById("customPhoneModalInput");
    const btnConfirmar = document.getElementById("btnConfirmPhoneModal");
    const btnCancelar = document.getElementById("btnCancelPhoneModal");
    if (!modal || !input || !btnConfirmar || !btnCancelar) {
      resolve(null);
      return;
    }
    if (mensaje) {
      mensaje.innerHTML = `📱 No detectamos un teléfono automático para <span class="text-slate-950 font-black">"${clienteNombre}"</span>.<br><span class="text-slate-600 font-medium">Por favor, introduce el número de WhatsApp con código de país.</span>`;
    }
    input.value = "";
    input.classList.remove("border-rose-500");
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    function cerrarModal() {
      btnConfirmar.onclick = null;
      btnCancelar.onclick = null;
      modal.classList.add("hidden");
      modal.classList.remove("flex");
    }
    btnConfirmar.onclick = function () {
      const valor = input.value.trim();
      if (valor === "") {
        input.focus();
        input.classList.add("border-rose-500");
        return;
      }
      cerrarModal();
      resolve(valor);
    };
    btnCancelar.onclick = function () {
      cerrarModal();
      resolve(null);
    };
    input.oninput = function () {
      input.classList.remove("border-rose-500");
    };
  });
}

window.copiarEnlaceVIPDinamico = function (idLink) {
  const urlCompleta = `${window.location.protocol}//${window.location.host}/catalogo.html?id=${idLink}`;
  navigator.clipboard
    .writeText(urlCompleta)
    .then(() => {
      const toastViejo = document.getElementById("varius-toast-vip-express");
      if (toastViejo) toastViejo.remove();
      const toastContainer = document.createElement("div");
      toastContainer.id = "varius-toast-vip-express";
      toastContainer.className =
        "fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-sm md:left-auto md:right-5 md:translate-x-0 md:w-auto z-[99999] bg-slate-950 border border-slate-800 text-white px-5 py-3.5 rounded-2xl flex items-center gap-3 shadow-[0_25px_60px_rgba(0,0,0,0.5)] animate-in slide-in-from-bottom-5 duration-300 subpixel-antialiased";
      toastContainer.innerHTML = `
            <div class="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center text-xs border border-emerald-500/20 shadow-inner flex-shrink-0">
                <i class="fa-solid fa-circle-check"></i>
            </div>
            <div class="flex flex-col min-w-[180px]">
                <span class="text-[9px] font-black uppercase tracking-widest text-indigo-400 leading-none">Copia Exitosa</span>
                <span class="text-[10px] font-bold text-slate-200 mt-1 normal-case tracking-tight">Enlace VIP guardado en portapapeles.</span>
            </div>
        `;
      document.body.appendChild(toastContainer);
      setTimeout(() => {
        if (toastContainer) {
          toastContainer.classList.add(
            "animate-out",
            "fade-out",
            "duration-300",
          );
          setTimeout(() => toastContainer.remove(), 300);
        }
      }, 3500);
    })
    .catch((err) => {
      console.error("❌ Fallo en el portapapeles de hardware:", err);
    });
};
window.toggleEstadoCatalogoVIP = async function (idLink, checado) {
  const nuevoEstado = checado ? "ACTIVO" : "SUSPENDIDO";
  const labelStatus = document.getElementById(`status-label-${idLink}`);
  if (labelStatus) {
    labelStatus.textContent = nuevoEstado;
    if (checado) {
      labelStatus.className =
        "px-2.5 py-0.5 rounded-xl border text-[8px] font-black tracking-widest uppercase bg-emerald-500/10 text-emerald-600 border-emerald-500/20 shadow-sm transition-all";
    } else {
      labelStatus.className =
        "px-2.5 py-0.5 rounded-xl border text-[8px] font-black tracking-widest uppercase bg-rose-500/10 text-rose-600 border-rose-500/20 shadow-sm transition-all";
    }
  }
  try {
    await updateDoc(doc(db, "catalogos_medida", idLink), {
      status: nuevoEstado,
    });
    console.log(
      `🔄 [VariUs Online]: Sincronizado en la nube como ${nuevoEstado} para: ${idLink}`,
    );
  } catch (error) {
    console.error("❌ Fallo en el switch de suspensión en Firestore:", error);
  }
};
window.registrarSuscripcionAtomica = async (
  emailUsuario,
  origenFormulario = "LANDING_FOOTER",
) => {
  const emailLimpio = String(emailUsuario || "")
    .trim()
    .toLowerCase();
  if (!emailLimpio) return { exito: false, msg: "Email vacío" };
  try {
    const nuevoDoc = await addDoc(suscripcionesRef, {
      email: emailLimpio,
      fechaSuscripcion: serverTimestamp(),
      grupo: "GENERAL",
      origen: origenFormulario,
      status: "ACTIVO",
    });
    return { exito: true, id: nuevoDoc.id };
  } catch (error) {
    console.error("❌ Error en VariUs Online (Suscripción):", error);
    return { exito: false, error };
  }
};
window.guardarCatalogoAMedida = async (idEnlaceCorto, datosCatalogo) => {
  const idLimpio = String(idEnlaceCorto || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-");
  if (!idLimpio) return { exito: false, msg: "ID de enlace inválido" };

  const TELEFONO_RESPALDO_EMPRESA = "584125035325";

  const _normalizarTelefonoRegistrado = (raw = "") => {
    let d = String(raw || "").replace(/\D+/g, "");
    if (!d) return "";
    if (d.startsWith("0") && d.length === 11) d = `58${d.slice(1)}`;
    else if (d.length === 10) d = `58${d}`;
    return d;
  };

  let telefonoEmisor = "";
  let emisorUid = "";

  try {
    const authMod =
      await import("https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js");
    const authInst =
      typeof auth !== "undefined" && auth ? auth : authMod.getAuth();
    const usuarioActual = authInst?.currentUser || null;

    if (usuarioActual?.uid) {
      emisorUid = usuarioActual.uid;
      const userSnap = await getDoc(doc(db, "users", usuarioActual.uid));
      if (userSnap.exists()) {
        telefonoEmisor = _normalizarTelefonoRegistrado(userSnap.data()?.phone);
      }
    }
  } catch (errUser) {
    console.warn(
      "⚠️ [VariUs VIP]: No se pudo obtener el teléfono registrado del usuario en users/<uid>:",
      errUser,
    );
  }

  telefonoEmisor = telefonoEmisor || TELEFONO_RESPALDO_EMPRESA;

  try {
    const docRef = doc(db, "catalogos_medida", idLimpio);
    const payload = {
      clienteDestino: String(datosCatalogo.cliente || "")
        .toUpperCase()
        .trim(),
      tituloCatalogo: String(datosCatalogo.titulo || "")
        .toUpperCase()
        .trim(),
      descripcion: String(datosCatalogo.descripcion || "").trim(),
      fechaCreacion: serverTimestamp(),
      status: "ACTIVO",
      productos: datosCatalogo.productos,
      telefonoEmisor,
    };
    if (emisorUid) payload.emisorUid = emisorUid;

    await setDoc(docRef, payload, { merge: true });

    const urlCorrecta = `${window.location.protocol}//${window.location.host}/catalogo.html?id=${idLimpio}`;
    return { exito: true, urlGenerada: urlCorrecta, telefonoEmisor };
  } catch (error) {
    console.error("❌ Error en VariUs Online (Catálogo VIP):", error);
    return { exito: false, error };
  }
};
let cacheProductosInventario = [];
window.listaProductosCloud = []; // Sincronizada globalmente para el selector visual

async function cargarCacheProductosDesdeFirestore() {
  if (
    typeof cacheProductosInventario !== "undefined" &&
    cacheProductosInventario.length > 0
  )
    return;
  try {
    console.log(
      "📡 [VariUs Online]: Sincronizando Inventario Físico ACTIVE...",
    );
    let funcionGetDocs =
      typeof getDocs !== "undefined" ? getDocs : window.getDocs;
    if (!funcionGetDocs) {
      const firestoreModulo =
        await import("https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js");
      funcionGetDocs = firestoreModulo.getDocs;
    }

    const querySnapshot = await funcionGetDocs(collection(db, "product"));
    cacheProductosInventario = [];
    window.listaProductosCloud = [];

    if (querySnapshot && typeof querySnapshot.forEach === "function") {
      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data() || {};

        // 🥇 REGLA DE ORO: Solo productos estrictamente con status === "ACTIVE"
        const estadoProducto = String(data.status || "")
          .trim()
          .toUpperCase();
        if (estadoProducto !== "ACTIVE") return;

        let imagenSeleccionada = "../assets/img/placeholder.png";
        if (
          data.imageUrls &&
          Array.isArray(data.imageUrls) &&
          data.imageUrls.length > 0
        ) {
          imagenSeleccionada = data.imageUrls[0];
        } else if (
          data.images &&
          Array.isArray(data.images) &&
          data.images.length > 0
        ) {
          imagenSeleccionada = data.images[0];
        } else if (
          typeof data.imagen === "string" &&
          data.imagen.trim() !== ""
        ) {
          imagenSeleccionada = data.imagen;
        } else if (typeof data.img === "string" && data.img.trim() !== "") {
          imagenSeleccionada = data.img;
        }

        const esCombo = data.isCombo === true;
        const esOferta =
          String(data.isOffer || "")
            .trim()
            .toLowerCase() === "on" ||
          data.onOffer === true ||
          Number(data.offer || 0) > 0;

        const productoItem = {
          id: docSnap.id,
          nombre:
            data.nombre || data.name || data.title || "PRODUCTO SIN NOMBRE",
          precio: Number(data.precio || data.price || 0),
          imagen: imagenSeleccionada,
          category: String(
            data.category || data.categoria || data.categoryName || "",
          )
            .trim()
            .toUpperCase(),
          status: estadoProducto,
          isCombo: esCombo,
          isOffer: esOferta,
          offerDiscount: Number(data.offer || 0),
          stock: Number(data.stock || 0),
          salesCount: Number(data.salesCount || 0),
        };

        cacheProductosInventario.push(productoItem);
        window.listaProductosCloud.push(productoItem);
      });

      console.log(
        `📦 [VariUs Online]: Sintonizados ${cacheProductosInventario.length} productos ACTIVE (Combos y Ofertas mapeados).`,
      );
    }
  } catch (err) {
    console.error("❌ Error cargando inventario base para el selector:", err);
  }
}
window.abrirModalRedactarBoletin = async function () {
  const modal = document.getElementById("modalCrearCatalogoVIP");
  if (modal) {
    document.getElementById("formCrearCatalogoVIP").reset();
    document.getElementById("wrapperUrlGeneradaVIP").classList.add("hidden");
    document.getElementById("contenedorProductosVIP").innerHTML = "";
    const btnSubmit = document.getElementById("btnSubmitCatalogoVIP");
    btnSubmit.disabled = false;
    btnSubmit.innerHTML = `<i class="fa-solid fa-cloud-arrow-up text-xs"></i> <span>Registrar & Lanzar Catálogo</span>`;
    await cargarCacheProductosDesdeFirestore();
    window.agregarFilaProductoVIP();
    modal.classList.remove("hidden");
  }
};

window.cerrarModalCatalogoVIP = function () {
  const modal = document.getElementById("modalCrearCatalogoVIP");
  if (modal) modal.classList.add("hidden");
};

window.procesarGuardadoCatalogoVIP = async function (event) {
  event?.preventDefault?.();

  const btnSubmit = document.getElementById("btnSubmitCatalogoVIP");
  const wrapperUrl = document.getElementById("wrapperUrlGeneradaVIP");
  const inputUrl = document.getElementById("inputUrlLinkGenerado");
  const filas = document.querySelectorAll(".fila-producto-vip");
  const arrayProductosMapeados = [];

  filas.forEach((fila) => {
    const idProd = fila.querySelector(".cat-prod-id")?.value || "";
    const cantProd =
      parseInt(fila.querySelector(".cat-prod-cant")?.value || "1", 10) || 1;
    const descProd =
      parseFloat(fila.querySelector(".cat-prod-desc")?.value || "0") || 0;
    if (idProd) {
      arrayProductosMapeados.push({
        id_producto: idProd,
        cantidad: cantProd,
        descuento_aplicado: descProd,
      });
    }
  });

  if (arrayProductosMapeados.length === 0) {
    alert("⚠️ Colega, debes asignar al menos un producto válido al catálogo.");
    return;
  }

  const idEnlaceCorto = String(
    document.getElementById("catEnlaceCorto")?.value || "",
  ).trim();
  const datosCatalogo = {
    cliente: String(
      document.getElementById("catClienteNombre")?.value || "",
    ).trim(),
    titulo: String(
      document.getElementById("catTituloCampana")?.value || "",
    ).trim(),
    descripcion: String(
      document.getElementById("catDescripcionCampana")?.value || "",
    ).trim(),
    productos: arrayProductosMapeados,
  };

  if (typeof window.guardarCatalogoAMedida !== "function") {
    console.error(
      "❌ [VariUs Online]: 'window.guardarCatalogoAMedida' no está disponible.",
    );
    alert("⚠️ No se encontró el servicio para guardar el catálogo VIP.");
    return;
  }

  const textoOriginalBtn = btnSubmit ? btnSubmit.innerHTML : "";
  if (btnSubmit) {
    btnSubmit.disabled = true;
    btnSubmit.innerHTML = `<i class="fa-solid fa-circle-notch animate-spin text-xs"></i> <span>Guardando en VariUs Online...</span>`;
  }

  try {
    const resultado = await window.guardarCatalogoAMedida(
      idEnlaceCorto,
      datosCatalogo,
    );

    if (resultado && resultado.exito) {
      if (inputUrl) inputUrl.value = resultado.urlGenerada || "";
      wrapperUrl?.classList.remove("hidden");

      if (btnSubmit) {
        btnSubmit.disabled = false;
        btnSubmit.innerHTML = `<i class="fa-solid fa-circle-check text-xs"></i> <span>¡Catálogo Lanzado!</span>`;
      }

      if (inputUrl?.parentElement) {
        let contenedorBotonesModal = document.getElementById(
          "bloque-acciones-url-vip",
        );
        if (!contenedorBotonesModal) {
          contenedorBotonesModal = document.createElement("div");
          contenedorBotonesModal.id = "bloque-acciones-url-vip";
          contenedorBotonesModal.className = "flex gap-2 mt-3 w-full";
          inputUrl.parentElement.insertAdjacentElement(
            "afterend",
            contenedorBotonesModal,
          );
        }
        const idLimpioUrl = encodeURIComponent(
          idEnlaceCorto.toLowerCase().replace(/\s+/g, "-"),
        );
        contenedorBotonesModal.innerHTML = `
          <button type="button" onclick="typeof window.copiarUrlVIPAlPortapapeles === 'function' && window.copiarUrlVIPAlPortapapeles()"
              class="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-black text-[9px] uppercase tracking-widest py-2.5 px-4 rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2 shadow-sm">
              <i class="fa-solid fa-copy"></i>
              <span>Copiar Enlace</span>
          </button>
          <a href="${window.location.protocol}//${window.location.host}/catalogo.html?id=${idLimpioUrl}" target="_blank"
              class="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-[9px] uppercase tracking-widest py-2.5 px-4 rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2 shadow-sm no-underline text-center">
              <i class="fa-solid fa-eye"></i>
              <span>Ver Catálogo VIP</span>
          </a>
        `;
      }

      if (typeof window.actualizarResumenArticulosVIP === "function") {
        window.actualizarResumenArticulosVIP();
      }

      const toastInterno = document.getElementById("toastInternoModalVIP");
      const textoToast = document.getElementById("textoToastInterno");
      if (toastInterno && textoToast) {
        textoToast.textContent = `🏆 ¡Catálogo VIP para ${datosCatalogo.cliente} creado con éxito!`;
        toastInterno.classList.remove("hidden");
        setTimeout(() => {
          toastInterno.classList.add("hidden");
        }, 4000);
      }
    } else {
      if (btnSubmit) {
        btnSubmit.disabled = false;
        btnSubmit.innerHTML = textoOriginalBtn;
      }
      alert("⚠️ No se pudo guardar el catálogo VIP. Revisa los datos.");
    }
  } catch (err) {
    console.error(
      "❌ [VariUs Online]: Error en procesarGuardadoCatalogoVIP:",
      err,
    );
    if (btnSubmit) {
      btnSubmit.disabled = false;
      btnSubmit.innerHTML = textoOriginalBtn;
    }
    alert("⚠️ Error al guardar el catálogo VIP.");
  }
};

window.copiarUrlVIPAlPortapapeles = function () {
  const inputUrl = document.getElementById("inputUrlLinkGenerado");
  if (inputUrl && inputUrl.value) {
    navigator.clipboard.writeText(inputUrl.value);
    const urlCortada = inputUrl.value.split("?id=")[1] || "";
    window.copiarEnlaceVIPDinamico(urlCortada);
  }
};

let unsubscribeHistorialBoletines = null;
window._mapaHistorialBoletines = window._mapaHistorialBoletines || new Map();

function escucharHistorialBoletines() {
  if (unsubscribeHistorialBoletines) return;
  const tablaHistorial = document.getElementById(
    "tablaHistorialBoletinesDinamicos",
  );
  if (!tablaHistorial) return;

  if (!(window._mapaHistorialBoletines instanceof Map)) {
    window._mapaHistorialBoletines = new Map();
  }

  if (!tablaHistorial.dataset.auditoriaDelegada) {
    tablaHistorial.dataset.auditoriaDelegada = "true";
    tablaHistorial.addEventListener("click", (e) => {
      const btnAuditar = e.target.closest("[data-id-boletin]");
      if (!btnAuditar) return;
      const idBoletin = btnAuditar.getAttribute("data-id-boletin");
      const registro = window._mapaHistorialBoletines.get(idBoletin);
      if (!registro) return;
      window.abrirAuditoriaCampana(
        idBoletin,
        registro.destinatarios || [],
        encodeURIComponent(registro.cuerpo || ""),
        registro.urlAdjunta || "",
      );
    });
  }

  const q = query(
    collection(db, "newsletter_history"),
    orderBy("fechaDespacho", "desc"),
  );
  unsubscribeHistorialBoletines = onSnapshot(q, (snapshot) => {
    tablaHistorial.innerHTML = "";
    window._mapaHistorialBoletines.clear();

    if (snapshot.empty) {
      tablaHistorial.innerHTML = `
          <tr class="text-center text-slate-600 font-bold text-xs">
            <td colspan="6" class="p-6">No se registran campañas masivas despachadas en el historial.</td>
          </tr>
        `;
      return;
    }

    snapshot.forEach((docSnap) => {
      const data = docSnap.data() || {};
      const idDoc = docSnap.id;
      const asunto = data.asunto || "Sin Asunto";
      const canal = data.canalUtilizado || "WHATSAPP";
      const esCorreo =
        String(canal).toUpperCase().includes("CORREO") ||
        String(canal).toUpperCase().includes("EMAIL") ||
        String(canal).toUpperCase().includes("MAIL");
      const totalEnviados = data.totalEnviados || 0;
      const urlAdjunta = data.urlAdjunta || "";
      const cuerpo = data.cuerpo || "";
      const destinatarios = Array.isArray(data.destinatarios)
        ? data.destinatarios
        : [];

      _waTrace("4. Snapshot newsletter_history", {
        docId: idDoc,
        asunto,
        totalEnviadosCampo: data.totalEnviados,
        destinatariosLen: destinatarios.length,
        truesWhatsapp: destinatarios.filter((x) => x?.envioWhatsapp === true)
          .length,
        truesWhtsappTypo: destinatarios.filter((x) => x?.envioWhtsapp === true)
          .length,
      });

      window._mapaHistorialBoletines.set(idDoc, {
        asunto,
        destinatarios,
        cuerpo,
        urlAdjunta,
      });

      const asuntoSafeAttr = encodeURIComponent(String(asunto || ""));
      const cuerpoSafeAttr = encodeURIComponent(String(cuerpo || ""));

      const totalEntregadosWA = destinatarios.filter(
        (suscriptor) => suscriptor?.envioWhatsapp === true,
      ).length;

      const estiloCanalBadge = esCorreo
        ? "bg-gradient-to-r from-sky-100 to-blue-100 text-blue-800 border-blue-200"
        : "bg-gradient-to-r from-emerald-100 to-teal-100 text-emerald-800 border-emerald-200";

      const iconoCanal = esCorreo
        ? `<i class="fa-solid fa-envelope mr-1.5 text-xs text-blue-600"></i>`
        : `<i class="fa-brands fa-whatsapp mr-1.5 text-xs text-emerald-600"></i>`;

      const estiloTotalLeadsBadge = esCorreo
        ? "bg-gradient-to-r from-sky-50 to-blue-100/80 text-blue-800 border-blue-200"
        : "bg-gradient-to-r from-emerald-50 to-teal-100/80 text-emerald-800 border-emerald-200";

      const estiloBadgeEnvios = esCorreo
        ? "bg-gradient-to-r from-sky-50 to-blue-100/80 text-blue-800 border-blue-200"
        : "bg-gradient-to-r from-emerald-50 to-teal-100/80 text-emerald-800 border-emerald-200";

      const iconoEnvios = esCorreo
        ? `<i class="fa-solid fa-paper-plane text-[11px] text-blue-600 opacity-90"></i>`
        : `<i class="fa-brands fa-whatsapp text-xs text-emerald-600 opacity-90"></i>`;

      let fechaTexto = "Buscando satélite...";
      if (
        data.fechaDespacho &&
        typeof data.fechaDespacho.toDate === "function"
      ) {
        const dateObj = data.fechaDespacho.toDate();
        fechaTexto =
          dateObj.toLocaleDateString("es-ES", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          }) +
          ` — ${String(dateObj.getHours()).padStart(2, "0")}:${String(dateObj.getMinutes()).padStart(2, "0")}`;
      }

      const tr = document.createElement("tr");
      tr.setAttribute("data-id-boletin", idDoc);
      tr.className =
        "border-b border-pink-100/70 hover:bg-gradient-to-r hover:from-pink-50/40 hover:via-rose-50/25 hover:to-emerald-50/40 transition-colors";
      tr.innerHTML = `
          <td
            class="p-4 font-bold text-slate-900 max-w-sm cursor-pointer"
            onmouseenter="window.mostrarTooltipBoletin(this, '${asuntoSafeAttr}', '${cuerpoSafeAttr}')"
            onmouseleave="window.ocultarTooltipBoletin()"
          >
            <span class="block text-xs font-black text-slate-950 truncate">${asunto}</span>
            <span class="text-[11px] text-slate-600 font-medium tracking-normal leading-snug block mt-1 truncate">${cuerpo}</span>
          </td>
          <td class="p-4 whitespace-nowrap">
            <span class="inline-flex items-center border ${estiloCanalBadge} text-[11px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wider shadow-2xs">
              ${iconoCanal}${canal}
            </span>
          </td>
          <td class="p-4 whitespace-nowrap">
            <span class="inline-flex items-center border ${estiloTotalLeadsBadge} text-[11px] font-black px-2.5 py-1 rounded-full shadow-2xs">
              ${totalEnviados} leads
            </span>
          </td>
          <td class="p-4 whitespace-nowrap">
            <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border ${estiloBadgeEnvios} font-mono text-[11px] font-black shadow-2xs">
              ${iconoEnvios}
              <span class="contador-envios-wa">${totalEntregadosWA} / ${destinatarios.length}</span>
            </div>
          </td>
          <td class="p-4 text-slate-700 font-semibold text-xs whitespace-nowrap">${fechaTexto}</td>
          <td class="p-4 text-right whitespace-nowrap">
            <button type="button" data-id-boletin="${idDoc}"
              class="inline-flex items-center h-7 px-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white text-[10px] font-black uppercase tracking-wider rounded-xl shadow-sm shadow-emerald-500/20 cursor-pointer transition-all active:scale-95">
              <i class="fa-solid fa-users-viewfinder mr-1.5 text-[11px]"></i> Auditar Cliente
            </button>
          </td>
        `;
      tablaHistorial.appendChild(tr);
    });
  });
}

window.calcularEstadisticasLeadsPorRegion = function (clientesCRM = []) {
  const fuente =
    Array.isArray(clientesCRM) && clientesCRM.length > 0
      ? clientesCRM
      : Array.isArray(window.cacheClientesCRM)
        ? window.cacheClientesCRM
        : [];

  const mapaRegiones = new Map();

  const parsearFechaSegura = (valor) => {
    if (!valor) return null;
    if (typeof valor?.toDate === "function") {
      const d = valor.toDate();
      return Number.isNaN(d.getTime()) ? null : d;
    }
    const d = new Date(valor);
    return Number.isNaN(d.getTime()) ? null : d;
  };

  fuente.forEach((cliente) => {
    const regionLimpia =
      String(cliente?.region || "Sin Región").trim() || "Sin Región";
    const claveRegion = regionLimpia.toLowerCase();

    const productosComprados =
      Number(
        cliente?.cantidadTotalProductos ?? cliente?.productosComprados ?? 0,
      ) || 0;

    const esCompra =
      cliente?.origenColeccion === "compras" || productosComprados > 0;

    const fechaRegistro = parsearFechaSegura(
      cliente?.fecha ?? cliente?.fechaUltimoProducto ?? cliente?.ultimaCompra,
    );

    if (!mapaRegiones.has(claveRegion)) {
      mapaRegiones.set(claveRegion, {
        region: regionLimpia,
        clientes: 0,
        productosComprados: 0,
        ultimaFechaCompra: null,
      });
    }

    const actual = mapaRegiones.get(claveRegion);
    actual.clientes += 1;
    actual.productosComprados += productosComprados;

    if (
      esCompra &&
      fechaRegistro &&
      (!actual.ultimaFechaCompra || fechaRegistro > actual.ultimaFechaCompra)
    ) {
      actual.ultimaFechaCompra = fechaRegistro;
    }
  });

  const arregloRegiones = Array.from(mapaRegiones.values());

  // Identificar Top 5 de regiones que más productos han comprado
  const top5Claves = new Set(
    [...arregloRegiones]
      .filter((r) => r.productosComprados > 0)
      .sort((a, b) => b.productosComprados - a.productosComprados)
      .slice(0, 5)
      .map((r) => r.region.toLowerCase()),
  );

  // Ordenar alfabéticamente por región
  return arregloRegiones
    .sort((a, b) =>
      a.region.localeCompare(b.region, "es", { sensitivity: "base" }),
    )
    .map((item) => ({
      ...item,
      esTop5: top5Claves.has(item.region.toLowerCase()),
      ultimaFechaTexto: item.ultimaFechaCompra
        ? item.ultimaFechaCompra.toLocaleDateString("es-VE", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          })
        : "Sin compras",
    }));
};

window._estadoFiltroEstadisticasLeads = {
  modo: "ALFABETICO", // "ALFABETICO" | "TOP5_PRODUCTOS" | "MAS_CLIENTES" | "RECIENTES"
};

window._aplicarFiltroEstadisticasLeads = function (estadisticasBase, modo) {
  const lista = Array.isArray(estadisticasBase) ? [...estadisticasBase] : [];

  if (modo === "TOP5_PRODUCTOS") {
    return [...lista]
      .filter((item) => item.productosComprados > 0)
      .sort((a, b) => b.productosComprados - a.productosComprados)
      .slice(0, 5);
  }

  if (modo === "MAS_CLIENTES") {
    return [...lista].sort((a, b) => {
      if (b.clientes !== a.clientes) return b.clientes - a.clientes;
      return a.region.localeCompare(b.region, "es", { sensitivity: "base" });
    });
  }

  if (modo === "RECIENTES") {
    return [...lista].sort((a, b) => {
      if (b.timestampUltimaCompra !== a.timestampUltimaCompra) {
        return b.timestampUltimaCompra - a.timestampUltimaCompra;
      }
      return a.region.localeCompare(b.region, "es", { sensitivity: "base" });
    });
  }

  // Por defecto: orden alfabético por región
  return [...lista].sort((a, b) =>
    a.region.localeCompare(b.region, "es", { sensitivity: "base" }),
  );
};

window.renderizarListaEstadisticasLeads = function (modo = "ALFABETICO") {
  window._estadoFiltroEstadisticasLeads.modo = modo;

  const contenedorLista = document.getElementById(
    "varius-lista-estadisticas-leads",
  );
  if (!contenedorLista) return;

  const base = window.calcularEstadisticasLeadsPorRegion(
    window.cacheClientesCRM || [],
  );
  const filas = window._aplicarFiltroEstadisticasLeads(base, modo);

  const botones = document.querySelectorAll("[data-filtro-estadistica]");
  botones.forEach((btn) => {
    const activo = btn.getAttribute("data-filtro-estadistica") === modo;
    btn.className = activo
      ? "px-3 py-1.5 rounded-xl bg-purple-600 text-white text-[10px] font-black uppercase tracking-wider cursor-pointer transition-all shadow-xs"
      : "px-3 py-1.5 rounded-xl bg-white hover:bg-purple-50 text-slate-700 border border-slate-200 text-[10px] font-black uppercase tracking-wider cursor-pointer transition-all";
  });

  if (!filas.length) {
    contenedorLista.innerHTML = `
      <div class="p-8 text-center text-slate-400 font-bold uppercase tracking-wider text-xs">
        No hay regiones que coincidan con este filtro.
      </div>
    `;
    return;
  }

  contenedorLista.innerHTML = filas
    .map((item) => {
      const claseFila = item.esTop5
        ? "bg-amber-50/90 border-amber-300 shadow-xs"
        : "bg-white border-slate-200/80 hover:bg-slate-50/80";

      const badgeTop5 = item.esTop5
        ? `<span class="px-2 py-0.5 rounded-md bg-amber-500 text-white text-[9px] font-black uppercase tracking-wider">TOP 5</span>`
        : "";

      return `
        <div class="p-4 rounded-2xl border ${claseFila} flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="w-2.5 h-2.5 rounded-full ${item.esTop5 ? "bg-amber-500" : "bg-purple-500"} flex-shrink-0"></span>
            <span class="text-xs font-black text-slate-900 uppercase tracking-tight truncate">${item.region}</span>
            ${badgeTop5}
          </div>

          <div class="grid grid-cols-3 gap-3 sm:gap-5 text-left sm:text-right text-xs flex-shrink-0">
            <div>
              <span class="block text-[9px] font-black uppercase tracking-wider text-slate-400">Clientes</span>
              <span class="font-mono font-black text-slate-800">${item.clientes}</span>
            </div>
            <div>
              <span class="block text-[9px] font-black uppercase tracking-wider text-slate-400">Productos</span>
              <span class="font-mono font-black ${item.esTop5 ? "text-amber-700" : "text-emerald-700"}">${item.productosComprados}</span>
            </div>
            <div>
              <span class="block text-[9px] font-black uppercase tracking-wider text-slate-400">Última Compra</span>
              <span class="font-mono font-bold text-slate-700">${item.ultimaFechaTexto}</span>
            </div>
          </div>
        </div>
      `;
    })
    .join("");
};

window.abrirModalEstadisticasLeads = function () {
  const modalPrevio = document.getElementById(
    "varius-modal-estadisticas-leads",
  );
  if (modalPrevio) modalPrevio.remove();

  const modalEl = document.createElement("div");
  modalEl.id = "varius-modal-estadisticas-leads";
  modalEl.className =
    "fixed inset-0 z-[10000] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200";

  modalEl.innerHTML = `
    <div class="bg-white border border-slate-100 rounded-[2.5rem] w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh] animate-in zoom-in-95 duration-200">
      <div class="p-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-2xl bg-purple-600/10 text-purple-700 border border-purple-200 flex items-center justify-center">
            <i class="fa-solid fa-chart-column text-sm"></i>
          </div>
          <div>
            <span class="text-[10px] font-black uppercase tracking-widest text-purple-600 block">Clientes Registrados (Leads)</span>
            <h4 class="text-sm font-black text-slate-900 uppercase tracking-tight mt-0.5">Estadísticas por Región</h4>
          </div>
        </div>

        <button
          type="button"
          onclick="document.getElementById('varius-modal-estadisticas-leads')?.remove()"
          class="group w-9 h-9 rounded-full bg-slate-100 hover:bg-rose-500 text-slate-500 hover:text-white flex items-center justify-center transition-all duration-200 cursor-pointer shadow-sm active:scale-95"
          title="Cerrar estadísticas"
        >
          <i class="fa-solid fa-xmark text-sm transition-transform duration-300 group-hover:rotate-90"></i>
        </button>
      </div>

      <div class="px-6 py-3 bg-slate-50/80 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" data-filtro-estadistica="ALFABETICO" onclick="window.renderizarListaEstadisticasLeads('ALFABETICO')">
            A–Z Región
          </button>
          <button type="button" data-filtro-estadistica="TOP5_PRODUCTOS" onclick="window.renderizarListaEstadisticasLeads('TOP5_PRODUCTOS')">
            Top 5 Productos
          </button>
          <button type="button" data-filtro-estadistica="MAS_CLIENTES" onclick="window.renderizarListaEstadisticasLeads('MAS_CLIENTES')">
            Más Clientes
          </button>
          <button type="button" data-filtro-estadistica="RECIENTES" onclick="window.renderizarListaEstadisticasLeads('RECIENTES')">
            Compras Recientes
          </button>
        </div>

        <span class="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-800">
          <span class="w-3 h-3 rounded bg-amber-200 border border-amber-400 inline-block"></span>
          Top 5 Productos
        </span>
      </div>

      <div id="varius-lista-estadisticas-leads" class="p-6 overflow-y-auto flex flex-col gap-2.5 style-scrollbar"></div>
    </div>
  `;

  modalEl.addEventListener("click", (e) => {
    if (e.target === modalEl) modalEl.remove();
  });

  document.body.appendChild(modalEl);
  window.renderizarListaEstadisticasLeads("ALFABETICO");
};

let timerOcultarTooltipBoletin = null;

window.cancelarCierreTooltipBoletin = function () {
  if (timerOcultarTooltipBoletin) {
    clearTimeout(timerOcultarTooltipBoletin);
    timerOcultarTooltipBoletin = null;
  }
};

window.mostrarTooltipBoletin = function (el, asuntoEncoded, cuerpoEncoded) {
  window.cancelarCierreTooltipBoletin();

  let asuntoTexto = "";
  let cuerpoTexto = "";
  try {
    asuntoTexto = decodeURIComponent(asuntoEncoded || "");
    cuerpoTexto = decodeURIComponent(cuerpoEncoded || "");
  } catch (e) {
    asuntoTexto = asuntoEncoded || "";
    cuerpoTexto = cuerpoEncoded || "";
  }

  const existente = document.getElementById("popoverBoletinEstilizado");
  if (
    existente &&
    existente.dataset.targetId === encodeURIComponent(asuntoTexto + cuerpoTexto)
  ) {
    return;
  }
  if (existente) existente.remove();

  const rect = el.getBoundingClientRect();
  const pop = document.createElement("div");
  pop.id = "popoverBoletinEstilizado";
  pop.dataset.targetId = encodeURIComponent(asuntoTexto + cuerpoTexto);
  pop.className =
    "fixed z-[9999] w-[380px] max-w-[92vw] rounded-2xl bg-white border border-pink-200/90 shadow-2xl overflow-hidden transition-all duration-150";

  pop.setAttribute("onmouseenter", "window.cancelarCierreTooltipBoletin()");
  pop.setAttribute("onmouseleave", "window.ocultarTooltipBoletin()");

  pop.innerHTML = `
    <div class="px-4 py-2.5 bg-gradient-to-r from-rose-50 via-pink-50 to-emerald-50 border-b border-pink-100 flex items-center justify-between gap-2">
      <div class="flex items-center gap-2 min-w-0">
        <span class="w-2 h-2 rounded-full bg-gradient-to-r from-rose-500 to-pink-500 flex-shrink-0"></span>
        <span class="text-[11px] font-black text-slate-950 uppercase tracking-tight truncate">${asuntoTexto || "Campaña"}</span>
      </div>
      <button
        type="button"
        onclick="window.ocultarTooltipBoletin(true)"
        class="w-6 h-6 rounded-lg bg-white/80 hover:bg-rose-500 hover:text-white text-slate-500 border border-pink-200/70 flex items-center justify-center transition-colors cursor-pointer flex-shrink-0"
        title="Cerrar vista previa"
      >
        <i class="fa-solid fa-xmark text-[10px]"></i>
      </button>
    </div>
    <div class="p-4 max-h-60 overflow-y-auto text-xs font-medium text-slate-700 leading-relaxed whitespace-pre-line bg-gradient-to-b from-white to-pink-50/20 select-text">
      ${cuerpoTexto || "Sin contenido"}
    </div>
  `;

  document.body.appendChild(pop);

  const popRect = pop.getBoundingClientRect();
  const margen = 12;

  let left = rect.left;
  if (left + popRect.width > window.innerWidth - margen) {
    left = window.innerWidth - popRect.width - margen;
  }
  if (left < margen) left = margen;

  let top = rect.bottom + 8;
  if (top + popRect.height > window.innerHeight - margen) {
    top = rect.top - popRect.height - 8;
  }
  if (top < margen) top = margen;

  pop.style.left = `${Math.round(left)}px`;
  pop.style.top = `${Math.round(top)}px`;
};

window.ocultarTooltipBoletin = function (inmediato = false) {
  window.cancelarCierreTooltipBoletin();
  if (inmediato) {
    const existente = document.getElementById("popoverBoletinEstilizado");
    if (existente) existente.remove();
    return;
  }
  timerOcultarTooltipBoletin = setTimeout(() => {
    const existente = document.getElementById("popoverBoletinEstilizado");
    if (existente) existente.remove();
  }, 180);
};

window.cerrarModalAuditoria = function () {
  const modal = document.getElementById("modal-auditoria-boletin");
  if (modal) {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
  }
};
window.canalInyeccionSeleccionado = "WHATSAPP";

window.window_crearEstructuraModalNueva = function () {
  if (document.getElementById("varius-modal-comunicaciones")) return;

  console.log(
    "🛠️ [VariUs Online]: Inyectando modal omnicanal optimizado, visible y totalmente legible...",
  );

  // Asegurar que WHATSAPP sea el canal por defecto al construir el modal
  window.canalInyeccionSeleccionado = "WHATSAPP";
  const esWhatsappInicial = window.canalInyeccionSeleccionado === "WHATSAPP";

  const claseBtnWhatsapp = esWhatsappInicial
    ? "h-11 rounded-2xl border-2 border-emerald-500 bg-emerald-50 text-emerald-800 text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-all"
    : "h-11 rounded-2xl border border-slate-200 bg-slate-50 text-slate-700 text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-all hover:bg-slate-100";

  const claseBtnEmail = !esWhatsappInicial
    ? "h-11 rounded-2xl border-2 border-emerald-500 bg-emerald-50 text-emerald-800 text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-all"
    : "h-11 rounded-2xl border border-slate-200 bg-slate-50 text-slate-700 text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-all hover:bg-slate-100";

  const modalHTML = `
    <div id="varius-modal-comunicaciones" class="fixed inset-0 bg-slate-950/70 backdrop-blur-md z-[9999] hidden flex items-center justify-center p-4 antialiased font-sans animate-in fade-in duration-200">
        <div class="bg-white border border-slate-100 rounded-[2.5rem] w-full max-w-xl shadow-2xl overflow-hidden text-slate-800 flex flex-col transform transition-all duration-200 animate-in zoom-in-95 max-h-[94vh]">

            <!-- Cabecera unificada -->
            <div class="p-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center flex-shrink-0">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center border border-emerald-200 shadow-sm">
                        <i class="fa-solid fa-paper-plane text-sm"></i>
                    </div>
                    <div>
                        <h3 class="text-[10px] font-black uppercase tracking-widest text-slate-400">Inyector Omnicanal / Campaña</h3>
                        <h4 class="text-sm font-black text-slate-900 uppercase tracking-tight mt-0.5">Lanzamiento Masivo</h4>
                    </div>
                </div>
                <button
                    type="button"
                    onclick="window.cerrarModalRedactorNews()"
                    class="group w-9 h-9 rounded-full bg-slate-100 hover:bg-rose-500 text-slate-500 hover:text-white flex items-center justify-center transition-all duration-200 cursor-pointer shadow-sm active:scale-95"
                    title="Cerrar y limpiar todo"
                    >
                    <i class="fa-solid fa-xmark text-sm transition-transform duration-300 group-hover:rotate-90"></i>
                </button>
            </div>

            <!-- Cuerpo del Modal con scroll fluido y espacio holgado para cada sección -->
            <div class="p-6 flex flex-col gap-5 overflow-y-auto max-h-[74vh] style-scrollbar text-xs">

                <!-- 1. Bloque Auxiliar IA (Holgado, sin cortes y con el degradado solicitado) -->
                <div class="bg-gradient-to-r from-purple-500/15 via-pink-500/15 to-rose-500/15 border border-purple-200/80 rounded-3xl p-5 space-y-4 relative overflow-hidden shadow-sm flex-shrink-0">
                    <div id="ia-progress-bar-container" class="absolute top-0 left-0 w-full h-[3px] bg-slate-200 hidden">
                        <div id="ia-progress-bar" class="h-full bg-purple-600 w-0 transition-all duration-300"></div>
                    </div>

                    <div class="flex items-center justify-between gap-2">
                        <span class="text-[11px] font-black uppercase tracking-wider text-purple-900 flex items-center gap-2">
                            <i class="fa-solid fa-robot text-sm animate-pulse text-purple-600"></i> Auxiliar de Campaña VariUs IA
                        </span>
                        <div class="flex items-center gap-2">
                            <span id="status-ia-modal" class="text-[10px] font-bold text-slate-600 uppercase tracking-wide">
                                Esperando telemetría...
                            </span>
                            <!-- 🧹 Botón de limpieza exclusiva de IA (conserva Categorias Detectadas y Vista Previa Clientes) -->
                            <button
                                type="button"
                                onclick="window.limpiarSoloValoresIA()"
                                class="h-7 px-2.5 rounded-xl bg-white/90 hover:bg-purple-100 text-purple-800 border border-purple-200 text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-sm"
                                title="Limpiar solo los valores/instrucciones de la IA (mantiene Categorias Detectadas y Vista Previa Clientes)"
                            >
                                <i class="fa-solid fa-eraser text-[10px]"></i>
                                <span>Limpiar IA</span>
                            </button>
                        </div>
                    </div>

                    <div class="flex flex-col gap-1.5">
                        <span class="text-[10px] font-black uppercase tracking-wider text-slate-700">Categorias Detectadas:</span>
                        <div id="ia-categorias-seleccionadas" class="flex flex-wrap gap-2 p-3 bg-white/90 backdrop-blur-sm rounded-2xl border border-purple-100 min-h-[46px] items-center shadow-inner">
                            <span class="text-xs text-amber-600 font-bold px-2">🏷️ Esperando Boletin...</span>
                        </div>
                    </div>

                    <div class="flex flex-col gap-3 w-full">
                        <div id="contenedor-enfoque-campana" class="relative w-full">
  <textarea
    id="promptManualIA"
    rows="2"
    class="w-full p-3.5 pr-12 rounded-2xl bg-white border border-purple-200/90 text-xs text-slate-900 focus:outline-none focus:border-purple-500 placeholder-slate-400 resize-none h-20 style-scrollbar shadow-sm font-medium"
    placeholder="Escribe el enfoque de la campaña o déjalo vacío para libre albedrío..."
  ></textarea>

  <button
    type="button"
    id="btn-abrir-prompts-campana"
    title="Ver Auto-Prompts sugeridos"
    aria-label="Ver Auto-Prompts sugeridos"
    class="w-8 h-8 rounded-xl bg-purple-50 hover:bg-purple-600 text-purple-700 hover:text-white border border-purple-200/80 flex items-center justify-center transition-all cursor-pointer shadow-sm active:scale-95 absolute top-2.5 right-2.5"
  >
    <i class="fa-solid fa-wand-magic-sparkles text-xs"></i>
  </button>
</div>

<!-- Menú flotante fijo para no recortarse con el scroll del modal -->
<div
  id="popover-prompts-campana"
  class="hidden fixed z-[9999] w-[min(92vw,440px)] bg-white border border-purple-200/90 shadow-2xl rounded-2xl p-3 max-h-72 overflow-y-auto style-scrollbar"
>
  <div class="flex items-center justify-between px-2 pb-2 mb-2 border-b border-slate-100">
    <span class="text-[9px] font-black uppercase tracking-widest text-purple-700">
      ⚡ Sugerencias inteligentes (10 presets)
    </span>
    <span class="text-[9px] font-bold text-slate-400">Básico → Completo</span>
  </div>
  <div id="lista-prompts-campana" class="space-y-1.5"></div>
</div>
                        <!-- Botón de generar 100% visible y destacado -->
                        <button type="button" onclick="window.ejecutarPromptGenerativoIA()" class="w-full h-12 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white text-xs font-black uppercase tracking-wider rounded-2xl shadow-md transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-2 flex-shrink-0">
                            <i class="fa-solid fa-bolt text-sm"></i>
                            <span>Generar Estrategia con IA</span>
                        </button>
                    </div>
                </div>



                <!-- 3. Canal de Inyección Comercial (Priorizando WHATSAPP) -->
                <div class="flex flex-col gap-2 flex-shrink-0">
                    <label class="text-slate-700 font-black uppercase tracking-wider text-[11px]">Canal de Inyección Comercial</label>
                    <div class="grid grid-cols-2 gap-3">
                        <button type="button" id="btn-canal-whatsapp" onclick="window.cambiarCanalCampana('WHATSAPP')" class="${claseBtnWhatsapp}">
                            <i class="fa-brands fa-whatsapp text-sm"></i> WHATSAPP MASIVO
                        </button>
                        <button type="button" id="btn-canal-email" onclick="window.cambiarCanalCampana('CORREO')" class="${claseBtnEmail}">
                            <i class="fa-regular fa-envelope text-sm"></i> CORREO (EMAIL)
                        </button>
                    </div>
                </div>

                <!-- 4. Campos de Asunto, Catálogo y Vista Previa (Tipografía legible) -->
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-shrink-0">
                    <div class="sm:col-span-2 flex flex-col gap-3">
                        <div class="flex flex-col gap-1.5">
                            <label class="text-slate-700 font-black uppercase tracking-wider text-[11px]">Asunto del Boletín / Título*</label>
                            <input type="text" id="nuevo-campana-asunto" placeholder="Esperando inyección..." class="w-full bg-slate-50 border border-slate-200 rounded-2xl h-11 px-4 text-slate-900 font-bold text-xs focus:outline-none focus:border-emerald-500 focus:bg-white shadow-sm transition-all" />
                        </div>
                        <div class="flex flex-col gap-1.5">
                            <label class="text-slate-700 font-black uppercase tracking-wider text-[11px]">Enlace del Catálogo VIP (Opcional)</label>
                            <input type="url" id="nuevo-campana-catalogo" placeholder="https://..." class="w-full bg-slate-50 border border-slate-200 rounded-2xl h-11 px-4 text-slate-900 font-mono text-xs focus:outline-none focus:border-emerald-500 focus:bg-white shadow-sm transition-all" />
                        </div>
                    </div>
                    <div class="flex flex-col gap-1.5 w-full">
                        <label class="text-slate-700 font-black uppercase tracking-wider text-[11px]">Vista Previa</label>
                        <!-- Contenedor con excelente altura y fondo blanco -->
                        <div id="nuevo-modal-lista-previa" class="border border-slate-200 rounded-2xl bg-white p-3.5 overflow-y-auto h-[112px] sm:h-[120px] flex flex-col gap-2 style-scrollbar shadow-inner"></div>
                    </div>
                </div>

                <!-- 5. Cuerpo del Mensaje Comercial -->
                <div class="flex flex-col gap-1.5 flex-shrink-0 pb-2">
                    <label class="text-slate-700 font-black uppercase tracking-wider text-[11px]">Cuerpo del Mensaje Comercial*</label>
                    <textarea id="nuevo-campana-cuerpo" rows="4" placeholder="Escribe el mensaje comercial..." class="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-slate-900 font-medium text-xs focus:outline-none focus:border-emerald-500 focus:bg-white shadow-sm transition-all resize-none h-[130px] style-scrollbar"></textarea>
                </div>
            </div>

            <!-- Pie del Modal -->
            <div class="p-5 bg-slate-50 border-t border-slate-100 flex justify-end gap-3 flex-shrink-0">
                <button type="button" onclick="window.cerrarModalRedactorNews()" class="px-5 h-11 rounded-2xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-black uppercase tracking-wider cursor-pointer transition-all active:scale-95 shadow-sm">Cancelar</button>
                <button type="button" onclick="window.ejecutarDisparoMasivoBoletin()" class="px-6 h-11 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-md shadow-emerald-600/20 cursor-pointer active:scale-95 transition-all">
                    <i class="fa-solid fa-paper-plane text-xs"></i> Despachar Boletin
                </button>
            </div>
        </div>

        <!-- 🔔 Confirmación visual estilizada al despachar Boletin -->
        <div id="varius-confirm-despacho" class="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[10000] hidden flex items-center justify-center p-4 animate-in fade-in duration-150">
            <div class="bg-white border border-slate-200 rounded-[2rem] w-full max-w-md shadow-2xl overflow-hidden text-slate-800 transform transition-all animate-in zoom-in-95">
                <div class="p-5 bg-slate-50 border-b border-slate-100 flex items-center gap-3">
                    <div class="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 border border-emerald-200 flex items-center justify-center flex-shrink-0">
                        <i class="fa-solid fa-shield-check text-sm"></i>
                    </div>
                    <div>
                        <span class="text-[9px] font-black uppercase tracking-widest text-emerald-600 block">Confirmación de Despacho</span>
                        <h5 class="text-xs font-black text-slate-900 uppercase tracking-tight mt-0.5">Inyector Omnicanal VariUs</h5>
                    </div>
                </div>

                <div class="p-5 space-y-3 text-xs">
                    <p id="varius-confirm-mensaje" class="text-slate-700 font-semibold leading-relaxed">
                        ¿Confirmas el despacho masivo?
                    </p>
                    <div class="flex flex-wrap items-center gap-2 pt-1">
                        <span id="varius-confirm-canal-badge" class="px-2.5 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-black uppercase tracking-wider">
                            CANAL: WHATSAPP
                        </span>
                        <span id="varius-confirm-total-badge" class="px-2.5 py-1 rounded-xl bg-purple-50 border border-purple-200 text-purple-700 text-[10px] font-black uppercase tracking-wider font-mono">
                            0 DESTINATARIOS
                        </span>
                    </div>
                </div>

                <div class="px-5 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2.5">
                    <button type="button" id="btn-cancelar-confirm-despacho" class="px-4 h-10 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-black uppercase tracking-wider cursor-pointer transition-all active:scale-95 shadow-sm">
                        Cancelar
                    </button>
                    <button type="button" id="btn-aceptar-confirm-despacho" class="px-5 h-10 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-all active:scale-95 shadow-md shadow-emerald-600/20">
                        <i class="fa-solid fa-paper-plane text-[11px]"></i>
                        <span>Confirmar Envío</span>
                    </button>
                </div>
            </div>
        </div>
    </div>
  `;

  document.body.insertAdjacentHTML("beforeend", modalHTML);

  // Sincronizar badge ACTIVO y estilos si la función existe
  if (typeof window.cambiarCanalCampana === "function") {
    window.cambiarCanalCampana("WHATSAPP");
  }

  console.log(
    "✅ [VariUs Online]: Distribución perfecta, sin cortes y 100% legible.",
  );
};

window.confirmarDespachoVisual = function ({
  canal = "WHATSAPP",
  total = 0,
  asunto = "",
} = {}) {
  if (typeof window.asegurarModalConfirmacionDespacho === "function") {
    window.asegurarModalConfirmacionDespacho();
  }

  return new Promise((resolve) => {
    const overlay = document.getElementById("varius-confirm-despacho");
    const msgEl = document.getElementById("varius-confirm-mensaje");
    const canalBadge = document.getElementById("varius-confirm-canal-badge");
    const totalBadge = document.getElementById("varius-confirm-total-badge");
    const btnAceptar = document.getElementById("btn-aceptar-confirm-despacho");
    const btnCancelar = document.getElementById(
      "btn-cancelar-confirm-despacho",
    );

    if (!overlay || !btnAceptar || !btnCancelar) {
      resolve(
        window.confirm(
          `¿Confirmas Despacho Masivo Vía [${canal}] a ${total} destinatarios, colega?`,
        ),
      );
      return;
    }

    if (msgEl) {
      msgEl.innerHTML = `¿Confirmas el despacho masivo vía <strong class="text-slate-900">[${canal}]</strong> a <strong class="text-purple-700">${total}</strong> destinatario(s)${asunto ? ` con asunto <span class="text-slate-900 font-bold">"${asunto}"</span>` : ""}?`;
    }
    if (canalBadge) canalBadge.textContent = `CANAL: ${canal}`;
    if (totalBadge) totalBadge.textContent = `${total} DESTINATARIO(S)`;

    overlay.classList.remove("hidden");
    overlay.classList.add("flex");

    const limpiarYResolver = (resultado) => {
      overlay.classList.add("hidden");
      overlay.classList.remove("flex");
      btnAceptar.removeEventListener("click", onAceptar);
      btnCancelar.removeEventListener("click", onCancelar);
      resolve(resultado);
    };

    const onAceptar = () => limpiarYResolver(true);
    const onCancelar = () => limpiarYResolver(false);

    btnAceptar.addEventListener("click", onAceptar);
    btnCancelar.addEventListener("click", onCancelar);
  });
};

window.cancelarDespachoConfirmado = function () {
  const overlayConfirm =
    document.getElementById("varius-confirm-despacho") ||
    document.getElementById("varius-confirm-overlay");
  if (overlayConfirm) {
    overlayConfirm.classList.add("hidden");
    overlayConfirm.classList.remove("flex");
    console.log(
      "❌ [VariUs UI]: Despacho cancelado por el operador. Abortando ráfaga.",
    );
  }
};

window.ejecutarDisparoMasivoBoletin = async function () {
  console.log("📡 [VariUs Online]: Inicializando despacho seguro...");

  const asuntoVal = document
    .getElementById("nuevo-campana-asunto")
    ?.value.trim();
  const cuerpoVal = document
    .getElementById("nuevo-campana-cuerpo")
    ?.value.trim();
  const suscriptoresActivos = window.loteSuscriptoresSeleccionados || [];
  const totalDestinatarios = suscriptoresActivos.length;

  if (!asuntoVal || !cuerpoVal) {
    if (typeof window._notificarVariusBoletin === "function") {
      window._notificarVariusBoletin(
        "Se requiere asunto y cuerpo del mensaje para despachar la campaña.",
        "warning",
        "CAMPAÑA INCOMPLETA",
      );
    } else {
      alert(
        "⚠️ [VariUs Online]: Campaña vacía. Se requiere asunto y cuerpo del mensaje.",
      );
    }
    return;
  }

  if (totalDestinatarios === 0) {
    if (typeof window._notificarVariusBoletin === "function") {
      window._notificarVariusBoletin(
        "No hay suscriptores ni clientes seleccionados en el boletín.",
        "error",
        "SIN DESTINATARIOS",
      );
    } else {
      alert("⚠️ Error crítico: No hay suscriptores en el Boletin.");
    }
    return;
  }

  const canalActual = window.canalInyeccionSeleccionado || "WHATSAPP";

  const confirmado = await window.confirmarDespachoVisual({
    canal: canalActual,
    total: totalDestinatarios,
    asunto: asuntoVal,
  });

  if (!confirmado) {
    window.cancelarDespachoConfirmado();
    return;
  }

  await window.procederConDespachoMasivoReal();
};

// ==========================================
// 📲 FLUJO DEFINITIVO DE BOLETINES POR WHATSAPP (ESQUEMA REAL FIRESTORE)
// ==========================================

function extraerDigitosWhatsAppVarius(telefonoRaw = "") {
  let limpio = String(telefonoRaw || "")
    .trim()
    .replace(/\s+/g, "")
    .replace(/\D/g, "");

  if (!limpio) return "";
  if (limpio.length === 10 && limpio.startsWith("4")) return "58" + limpio;
  if (limpio.length === 11 && limpio.startsWith("0"))
    return "58" + limpio.substring(1);
  return limpio;
}

function formatearTelefonoVisibleVarius(telefonoRaw = "") {
  const texto = String(telefonoRaw || "").trim();
  if (texto) return texto;
  return "N/A";
}

function reemplazarMarcadorNombreVarius(texto = "", nombre = "Cliente VIP") {
  const nombreLimpio = String(nombre || "Cliente VIP").trim() || "Cliente VIP";
  return String(texto || "")
    .replace(/\[\(NOMBRE\)\]/gi, nombreLimpio)
    .replace(/\{\{nombre\}\}/gi, nombreLimpio)
    .replace(/\{nombre\}/gi, nombreLimpio);
}

function construirMensajeWhatsAppBoletin({
  nombre = "Cliente VIP",
  asuntoBase = "",
  cuerpoBase = "",
  urlAdjunta = "",
  incluirSaludoAuditoria = false,
}) {
  const nombreLimpio = String(nombre || "Cliente VIP").trim() || "Cliente VIP";
  const asuntoLimpiado = reemplazarMarcadorNombreVarius(
    asuntoBase,
    nombreLimpio,
  ).trim();
  let mensaje = reemplazarMarcadorNombreVarius(cuerpoBase, nombreLimpio).trim();

  if (asuntoLimpiado && !mensaje.includes(asuntoLimpiado)) {
    mensaje = `${asuntoLimpiado}\n\n${mensaje}`.trim();
  }
  if (incluirSaludoAuditoria && !/^¡?hola\b/i.test(mensaje)) {
    mensaje = `¡Hola, ${nombreLimpio}! 👋\n\n${mensaje}`;
  }

  const enlaceLimpio = String(urlAdjunta || "").trim();
  if (enlaceLimpio && !mensaje.includes(enlaceLimpio)) {
    mensaje = `${mensaje}\n\n🎯 Catálogo VIP: ${enlaceLimpio}`;
  }
  if (!/\*?varius\*?/i.test(mensaje)) {
    mensaje = `${mensaje}\n\n✨ *Varius* ✨`;
  }
  if (!/www\.variusonline\.com/i.test(mensaje)) {
    mensaje = `${mensaje}\n🌐 www.variusonline.com`;
  }

  return mensaje.trim();
}

function sincronizarContadoresAuditoriaYHistorial(idDoc, destinatarios = []) {
  const lista = Array.isArray(destinatarios) ? destinatarios : [];
  const total = lista.length;
  const enviados = lista.filter((d) => d && d.envioWhatsapp === true).length;
  const pendientes = lista.filter(
    (d) =>
      d &&
      d.envioWhatsapp !== true &&
      Boolean(extraerDigitosWhatsAppVarius(d.telefono || "")),
  ).length;

  const badgeTotal = document.getElementById("auditoria-campana-total");
  if (badgeTotal) {
    badgeTotal.textContent = `${enviados} / ${total}`;
  }

  const btnSiguiente = document.getElementById("btn-siguiente-pendiente-wa");
  if (btnSiguiente) {
    btnSiguiente.disabled = pendientes === 0;
    btnSiguiente.innerHTML =
      pendientes > 0
        ? `<i class="fa-brands fa-whatsapp text-xs"></i> <span>Siguiente Pendiente (${pendientes})</span>`
        : `<i class="fa-solid fa-check-double text-xs"></i> <span>Todos Enviados (${enviados}/${total})</span>`;
  }

  if (idDoc) {
    const filaHistorial = document.querySelector(
      `[data-id-boletin="${idDoc}"], [data-campana-id="${idDoc}"]`,
    );
    if (filaHistorial) {
      const contadorEl = filaHistorial.querySelector(
        "[data-contador-envios-wa], .contador-envios-wa",
      );
      if (contadorEl) {
        contadorEl.textContent = `${enviados} / ${total}`;
      }
    }
  }
}

// async function marcarDestinatarioEnviadoYGuardar(
//   idDoc,
//   destinatarios,
//   index,
//   urlWhatsApp,
// ) {
//   if (!Array.isArray(destinatarios) || !destinatarios[index]) return;

//   if (urlWhatsApp) {
//     window.open(urlWhatsApp, "_blank", "noopener,noreferrer");
//   }

//   destinatarios[index].envioWhatsapp = true;
//   marcarComoEnviadoVisual(index);

//   if (window._mapaHistorialBoletines instanceof Map && idDoc) {
//     const actual = window._mapaHistorialBoletines.get(idDoc) || {};
//     window._mapaHistorialBoletines.set(idDoc, {
//       ...actual,
//       destinatarios,
//     });
//   }

//   sincronizarContadoresAuditoriaYHistorial(idDoc, destinatarios);

//   if (idDoc) {
//     await actualizarEstadoEnFirestore(idDoc, destinatarios);
//   }
// }

function actualizarPanelColaWhatsAppBoletin() {
  const cola = Array.isArray(window._colaEnvioWhatsAppBoletin)
    ? window._colaEnvioWhatsAppBoletin
    : [];
  const indice = Number.isInteger(window._indiceColaWhatsAppBoletin)
    ? window._indiceColaWhatsAppBoletin
    : 0;
  const restantes = cola.slice(indice);

  let panel = document.getElementById("varius-cola-wa-boletin");

  if (restantes.length === 0) {
    if (panel) panel.remove();
    return;
  }

  if (!panel) {
    panel = document.createElement("div");
    panel.id = "varius-cola-wa-boletin";
    panel.className =
      "fixed bottom-6 right-6 z-[10002] w-[calc(100%-3rem)] max-w-sm bg-slate-950 text-white border border-emerald-500/40 rounded-2xl p-4 shadow-2xl space-y-3";
    document.body.appendChild(panel);
  }

  const siguiente = restantes[0];

  panel.innerHTML = `
    <div class="flex items-start justify-between gap-2">
      <div>
        <span class="text-[9px] font-black uppercase tracking-widest text-emerald-400 block">
          Cola de WhatsApp (${indice} / ${cola.length} abiertos)
        </span>
        <p class="text-xs font-black text-white uppercase truncate mt-0.5">
          Siguiente: ${siguiente.nombre}
        </p>
        <p class="text-[11px] font-mono text-slate-300">
          ${siguiente.telefonoVisible} • ${restantes.length} pendiente(s)
        </p>
      </div>
      <button
        type="button"
        onclick="document.getElementById('varius-cola-wa-boletin')?.remove()"
        class="w-7 h-7 rounded-lg bg-slate-900 hover:bg-rose-500 text-slate-400 hover:text-white flex items-center justify-center text-xs cursor-pointer transition-colors"
        title="Ocultar barra de cola"
      >
        <i class="fa-solid fa-xmark"></i>
      </button>
    </div>
    <div class="flex items-center gap-2">
      <button
        type="button"
        onclick="window.abrirSiguienteWhatsAppBoletin()"
        class="flex-1 h-9 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95"
      >
        <i class="fa-brands fa-whatsapp text-xs"></i>
        <span>Abrir Siguiente (${restantes.length})</span>
      </button>
      <button
        type="button"
        onclick="const reg = window._mapaHistorialBoletines?.get('${siguiente.idDoc}'); if (reg) window.abrirAuditoriaCampana('${siguiente.idDoc}', reg.destinatarios || [], encodeURIComponent(reg.cuerpo || ''), reg.urlAdjunta || '');"
        class="h-9 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors"
        title="Abrir auditoría de esta campaña"
      >
        Auditoría
      </button>
    </div>
  `;
}

async function registrarEnvioWhatsAppDestinatario(idDoc, indexDestinatario) {
  const _waLog = (etapa, datos) => {
    console.log(`[WA-DEBUG] ${etapa}:`, datos);
  };

  _waLog("inicio registrarEnvioWhatsAppDestinatario", {
    idDoc,
    indexDestinatario,
  });

  if (
    !idDoc ||
    typeof indexDestinatario !== "number" ||
    !Number.isInteger(indexDestinatario) ||
    indexDestinatario < 0
  ) {
    _waLog("abortado por parametros invalidos", { idDoc, indexDestinatario });
    return;
  }

  const registroMapa =
    window._mapaHistorialBoletines instanceof Map
      ? window._mapaHistorialBoletines.get(idDoc)
      : null;

  if (
    registroMapa &&
    Array.isArray(registroMapa.destinatarios) &&
    registroMapa.destinatarios[indexDestinatario]
  ) {
    if (typeof marcarComoEnviadoVisual === "function") {
      marcarComoEnviadoVisual(indexDestinatario);
    }

    const actualizadosMapa = registroMapa.destinatarios.map((item, i) =>
      i === indexDestinatario ? { ...item, envioWhatsapp: true } : item,
    );

    window._mapaHistorialBoletines.set(idDoc, {
      ...registroMapa,
      destinatarios: actualizadosMapa,
    });

    _waLog("actualizando desde _mapaHistorialBoletines", {
      idDoc,
      indexDestinatario,
      estados: actualizadosMapa.map((d, i) => ({
        i,
        nombre: d?.nombre,
        envioWhatsapp: d?.envioWhatsapp,
      })),
    });

    await actualizarEstadoEnFirestore(idDoc, actualizadosMapa);
    if (typeof window._waRefrescarContadores === "function") {
      window._waRefrescarContadores(idDoc, actualizadosMapa);
    }
    return;
  }

  try {
    const docRef = doc(db, "newsletter_history", idDoc);
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      _waLog("documento no existe en newsletter_history", { idDoc });
      return;
    }

    const data = snap.data() || {};
    const destArray = Array.isArray(data.destinatarios)
      ? [...data.destinatarios]
      : [];

    if (!destArray[indexDestinatario]) {
      _waLog("indice inexistente en destinatarios de Firestore", {
        idDoc,
        indexDestinatario,
        total: destArray.length,
      });
      return;
    }

    if (typeof marcarComoEnviadoVisual === "function") {
      marcarComoEnviadoVisual(indexDestinatario);
    }

    const actualizadosDoc = destArray.map((item, i) =>
      i === indexDestinatario ? { ...item, envioWhatsapp: true } : item,
    );

    if (window._mapaHistorialBoletines instanceof Map) {
      window._mapaHistorialBoletines.set(idDoc, {
        ...(registroMapa || {}),
        destinatarios: actualizadosDoc,
      });
    }

    _waLog("actualizando desde getDoc de Firestore", {
      idDoc,
      indexDestinatario,
      estados: actualizadosDoc.map((d, i) => ({
        i,
        nombre: d?.nombre,
        envioWhatsapp: d?.envioWhatsapp,
      })),
    });

    await actualizarEstadoEnFirestore(idDoc, actualizadosDoc);
    if (typeof window._waRefrescarContadores === "function") {
      window._waRefrescarContadores(idDoc, actualizadosDoc);
    }
  } catch (err) {
    console.warn(
      "⚠️ [VariUs WhatsApp]: No se pudo actualizar destinatario en cola:",
      err,
    );
  }
}

window.abrirSiguienteWhatsAppBoletin = function () {
  const cola = Array.isArray(window._colaEnvioWhatsAppBoletin)
    ? window._colaEnvioWhatsAppBoletin
    : [];
  const indice = Number.isInteger(window._indiceColaWhatsAppBoletin)
    ? window._indiceColaWhatsAppBoletin
    : 0;

  if (indice >= cola.length) {
    actualizarPanelColaWhatsAppBoletin();
    return null;
  }

  const item = cola[indice];
  window._indiceColaWhatsAppBoletin = indice + 1;

  window.open(item.url, "_blank", "noopener,noreferrer");
  registrarEnvioWhatsAppDestinatario(item.idDoc, item.index);
  actualizarPanelColaWhatsAppBoletin();

  return item;
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    if (typeof window.window_crearEstructuraModalNueva === "function") {
      window.window_crearEstructuraModalNueva();
    }
    if (typeof window.asegurarModalConfirmacionDespacho === "function") {
      window.asegurarModalConfirmacionDespacho();
    }
  });
} else {
  if (typeof window.window_crearEstructuraModalNueva === "function") {
    window.window_crearEstructuraModalNueva();
  }
  if (typeof window.asegurarModalConfirmacionDespacho === "function") {
    window.asegurarModalConfirmacionDespacho();
  }
}

window.canalInyeccionSeleccionado =
  window.canalInyeccionSeleccionado || "WHATSAPP";

window.cambiarCanalCampana = function (canal = "WHATSAPP") {
  const canalNormalizado = canal === "CORREO" ? "CORREO" : "WHATSAPP";
  window.canalInyeccionSeleccionado = canalNormalizado;

  const btnEmail = document.getElementById("btn-canal-email");
  const btnWhatsapp = document.getElementById("btn-canal-whatsapp");
  if (!btnEmail || !btnWhatsapp) return;

  const esWhatsapp = canalNormalizado === "WHATSAPP";
  const esCorreo = canalNormalizado === "CORREO";

  const claseActivaWhatsapp =
    "h-11 px-3 rounded-2xl border-2 border-emerald-500 bg-emerald-50 text-emerald-900 text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-sm ring-2 ring-emerald-500/20 transition-all";
  const claseActivaCorreo =
    "h-11 px-3 rounded-2xl border-2 border-blue-500 bg-blue-50 text-blue-900 text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-sm ring-2 ring-blue-500/20 transition-all";
  const claseInactiva =
    "h-11 px-3 rounded-2xl border border-slate-200 bg-slate-50 text-slate-500 text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer opacity-75 hover:opacity-100 hover:bg-slate-100 transition-all";

  btnWhatsapp.className = esWhatsapp ? claseActivaWhatsapp : claseInactiva;
  btnWhatsapp.setAttribute("aria-pressed", esWhatsapp ? "true" : "false");
  btnWhatsapp.innerHTML = `
    <i class="fa-brands fa-whatsapp text-sm ${esWhatsapp ? "text-emerald-600" : "text-slate-400"}"></i>
    <span>WHATSAPP MASIVO</span>
    ${esWhatsapp ? `<span class="ml-1 px-1.5 py-0.5 text-[9px] font-black rounded-md bg-emerald-600 text-white tracking-wider">ACTIVO</span>` : ""}
  `;

  btnEmail.className = esCorreo ? claseActivaCorreo : claseInactiva;
  btnEmail.setAttribute("aria-pressed", esCorreo ? "true" : "false");
  btnEmail.innerHTML = `
    <i class="fa-regular fa-envelope text-sm ${esCorreo ? "text-blue-600" : "text-slate-400"}"></i>
    <span>CORREO (EMAIL)</span>
    ${esCorreo ? `<span class="ml-1 px-1.5 py-0.5 text-[9px] font-black rounded-md bg-blue-600 text-white tracking-wider">ACTIVO</span>` : ""}
  `;

  console.log(`📡 [Canal Target]: Modificado a modo ${canalNormalizado}`);
};
function extraerNombreDeCorreo(correo) {
  if (!correo || typeof correo !== "string") {
    return "VariUs Online Sin Correo";
  }
  const correoLimpio = correo.trim();
  if (!correoLimpio.includes("@")) {
    return "VariUs Online Sin Correo";
  }
  const nombreLimpio = correoLimpio.split("@")[0].trim();
  return nombreLimpio ? nombreLimpio.toUpperCase() : "VariUs Online Sin Correo";
}

window._notificarVariusBoletin = function (
  mensaje,
  tipo = "warning",
  titulo = "VariUs Online • Aviso",
) {
  const textoMsg = String(mensaje ?? "");
  const textoTipo = String(tipo ?? "warning");
  const textoTitulo = String(titulo ?? "VariUs Online • Aviso");

  if (typeof window.mostrarAlertaVarius === "function") {
    try {
      window.mostrarAlertaVarius(textoTitulo, textoMsg, textoTipo);
      return;
    } catch (_) {
      // Si mostrarAlertaVarius falla o difiere, usamos el toast visual de respaldo
    }
  }

  const escaparHTML = (str) =>
    str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  let toast = document.getElementById("varius-toast-boletin-aviso");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "varius-toast-boletin-aviso";
    toast.className =
      "fixed top-5 right-5 z-[99999] max-w-md w-[calc(100%-2.5rem)] bg-white border-2 border-pink-200 rounded-2xl shadow-2xl p-4 flex items-start gap-3 transition-all duration-200";
    toast.style.fontFamily = "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif";
    document.body.appendChild(toast);
  }

  const esError = textoTipo === "error" || textoTipo === "danger";
  const badgeBg = esError
    ? "bg-rose-100 text-rose-700 border-rose-200"
    : "bg-pink-100 text-pink-700 border-pink-200";
  const icono = esError ? "fa-circle-exclamation" : "fa-triangle-exclamation";

  toast.innerHTML = `
    <div class="w-9 h-9 rounded-xl ${badgeBg} border flex items-center justify-center flex-shrink-0 mt-0.5">
      <i class="fa-solid ${icono} text-sm"></i>
    </div>
    <div class="min-w-0 flex-1">
      <p class="text-[10px] font-black uppercase tracking-widest text-pink-600">${escaparHTML(textoTitulo)}</p>
      <p class="text-xs font-bold text-slate-800 mt-0.5 leading-snug">${escaparHTML(textoMsg)}</p>
    </div>
    <button
      type="button"
      data-cerrar-toast-varius="1"
      class="text-slate-400 hover:text-rose-600 transition-colors cursor-pointer px-1"
      aria-label="Cerrar notificación"
    >
      <i class="fa-solid fa-xmark text-xs"></i>
    </button>
  `;

  const btnCerrar = toast.querySelector('[data-cerrar-toast-varius="1"]');
  if (btnCerrar) {
    btnCerrar.addEventListener("click", () => {
      clearTimeout(window._timerToastBoletinAviso);
      toast.classList.add("hidden");
    });
  }

  toast.classList.remove("hidden");
  clearTimeout(window._timerToastBoletinAviso);
  window._timerToastBoletinAviso = setTimeout(() => {
    toast?.classList.add("hidden");
  }, 4200);
};

window.dispararFlujoEnvioMasivo = function () {
  console.log(
    "📡 [VariUs Online]: Capturando Boletin unificado de checkboxes activos de ambos acordeones...",
  );

  if (typeof window.window_crearEstructuraModalNueva === "function") {
    window.window_crearEstructuraModalNueva();
  }

  const modalInstance = document.getElementById("varius-modal-comunicaciones");

  // 🔍 Selector universal corregido: apunta a las clases y atributos reales del código (checkbox-suscriptor-vip y checkbox-cliente-lead)
  const checkboxesActivos = document.querySelectorAll(
    "input[type='checkbox'].checkbox-suscriptor-vip:checked, input[type='checkbox'].checkbox-cliente-lead:checked, input[type='checkbox'].dynamic-subscriber-checkbox:checked, input[type='checkbox'].lead-checkbox:checked, input[type='checkbox']:checked[data-id-suscriptor], input[type='checkbox']:checked[data-id-lead], input[type='checkbox']:checked[data-id]",
  );

  if (checkboxesActivos.length === 0) {
    window._notificarVariusBoletin(
      "Selecciona al menos un cliente o suscriptor activo en la grilla antes de disparar el boletín.",
      "warning",
      "Selección Requerida",
    );
    return;
  }

  const suscriptoresActivos = Array.from(checkboxesActivos).map((cb) => {
    const tarjetaElemento = cb.closest(".w-full") || cb.closest("div");

    // Extraer nombre con respaldo seguro
    const nombreExtraido = tarjetaElemento
      ? tarjetaElemento.querySelector("h4")?.innerText ||
        tarjetaElemento.querySelector(".font-black")?.innerText
      : "CLIENTE / SUSCRIPTOR";

    // 🔍 Extracción robusta del teléfono: busca atributo, dataset o lo lee directamente del texto de la tarjeta visual
    let telefonoReal =
      cb.getAttribute("data-telefono") ||
      tarjetaElemento?.getAttribute("data-telefono") ||
      "";

    if (!telefonoReal || telefonoReal === "N/A" || telefonoReal.trim() === "") {
      // Buscar el bloque del teléfono dentro de la tarjeta visual del lead/suscriptor
      const parrafoTelefono = tarjetaElemento
        ? tarjetaElemento.querySelector(".font-mono.font-black")
        : null;
      if (parrafoTelefono) {
        telefonoReal = parrafoTelefono.innerText.trim();
      }
    }

    // 🏷️ Extracción milimétrica de la categoría precargada en la tarjeta (Orders / Leads)
    let categoriaCard = cb.getAttribute("data-categoria") || "";
    if (!categoriaCard && tarjetaElemento) {
      const badgeCat = tarjetaElemento.querySelector(
        "span[title*='Categoría']",
      );
      if (badgeCat) {
        categoriaCard = badgeCat.innerText.replace("🏷️", "").trim();
      }
    }

    let interesesCard = [];
    if (tarjetaElemento) {
      const badges = tarjetaElemento.querySelectorAll(
        ".inline-flex.items-center.gap-1, .inline-flex.items-center.gap-1\\.5",
      );
      interesesCard = Array.from(badges).map((b) => b.innerText.trim());
    }

    // Si detectamos categoría de pedidos o leads, la anteponemos o sumamos a los intereses para la IA
    if (categoriaCard && !interesesCard.includes(categoriaCard)) {
      interesesCard.unshift(categoriaCard);
    }

    return {
      id:
        cb.getAttribute("data-id-suscriptor") ||
        cb.getAttribute("data-id-lead") ||
        cb.getAttribute("data-id") ||
        cb.dataset.id,
      email:
        cb.getAttribute("data-email") ||
        cb.value ||
        cb.getAttribute("value") ||
        "Sin email",
      nombre: nombreExtraido ? nombreExtraido.trim().toUpperCase() : "CLIENTE",
      telefono:
        telefonoReal && telefonoReal !== "N/A"
          ? telefonoReal.trim()
          : "SIN TELÉFONO",
      intereses: interesesCard,
    };
  });

  window.loteSuscriptoresSeleccionados = suscriptoresActivos;

  const contenedorPrevia = document.getElementById("nuevo-modal-lista-previa");
  if (contenedorPrevia) {
    contenedorPrevia.innerHTML = suscriptoresActivos
      .map(
        (s) => `
            <div class="flex flex-col border-b border-slate-200/80 pb-2 mb-1.5 last:border-0 last:mb-0 last:pb-0 min-w-0 bg-white p-1.5 rounded-lg shadow-sm">
                <span class="text-slate-950 font-black truncate text-xs uppercase tracking-wide">${s.nombre}</span>
                <span class="text-emerald-700 font-mono text-[11px] font-bold truncate block w-full flex items-center gap-1.5 mt-0.5">
                    <i class="fa-solid fa-phone text-[9px] text-emerald-600"></i> ${s.telefono && s.telefono !== "N/A" ? s.telefono : "SIN TELÉFONO REGISTRADO"}
                </span>
            </div>
        `,
      )
      .join("");
  }

  window.canalInyeccionSeleccionado = "WHATSAPP";
  if (typeof window.cambiarCanalCampana === "function") {
    window.cambiarCanalCampana("WHATSAPP");
  }

  if (modalInstance) {
    modalInstance.classList.remove("hidden");

    const todosLosIntereses = suscriptoresActivos
      .map((s) => s.intereses || [])
      .flat();
    const categoriasLimpias = [...new Set(todosLosIntereses)].filter((cat) => {
      const c = cat.toLowerCase();
      return (
        c !== "general" &&
        c !== "" &&
        !c.includes("tipo") &&
        !c.includes("nuevo") &&
        c !== "activo" &&
        c !== "baja"
      );
    });

    console.log(
      "🤖 [VariUs IA]: Categorías detectadas para auto-redacción:",
      categoriasLimpias,
    );
    window.categoriasLoteActual = categoriasLimpias;

    if (typeof window.renderizarCategoriasEnModal === "function") {
      window.renderizarCategoriasEnModal(categoriasLimpias);
    }
  } else {
    console.error(
      "❌ [VariUs Error]: No se encontró la instancia del modal de comunicaciones en el DOM.",
    );
  }
};

function extraerCategoriasDeTarjeta(checkboxEl) {
  if (!checkboxEl) return [];

  const tarjeta = checkboxEl.closest("div[class*='rounded-[2rem]'], .w-full");
  const categorias = [];

  const agregarLimpias = (valor) => {
    if (!valor) return;
    const partes = Array.isArray(valor) ? valor : String(valor).split(",");
    partes.forEach((raw) => {
      const limpia = String(raw || "")
        .replace(/^🏷️\s*/, "")
        .replace(/\s+/g, " ")
        .trim();
      const lower = limpia.toLowerCase();
      if (
        !limpia ||
        lower === "general" ||
        lower === "activo" ||
        lower === "baja" ||
        lower.includes("tipo") ||
        lower.includes("nuevo")
      ) {
        return;
      }
      if (!categorias.includes(limpia)) {
        categorias.push(limpia);
      }
    });
  };

  // 1. Categoría directa en checkbox o badge de cliente (leads/orders)
  agregarLimpias(checkboxEl.getAttribute("data-categoria"));
  if (tarjeta) {
    const badgeCatCliente = tarjeta.querySelector("span[title*='Categoría']");
    if (badgeCatCliente) agregarLimpias(badgeCatCliente.textContent);
  }

  // 2. Intereses/categorías en tarjetas VIP (suscripciones)
  if (tarjeta) {
    const badgesInteres = tarjeta.querySelectorAll(
      ".style-scrollbar span.inline-flex, .inline-flex.items-center.gap-1",
    );
    badgesInteres.forEach((badge) => agregarLimpias(badge.textContent));
  }

  return categorias;
}

function sincronizarModalWhatsAppConCategorias({
  modalEl,
  checkboxEl,
  selectCategoriaEl,
  inputProductoEl,
  textareaMensajeEl,
  catalogoProductos = [],
  construirMensajeFn,
  forzarActualizacionMensaje = false,
}) {
  if (!modalEl) return [];

  const categoriasDetectadas = extraerCategoriasDeTarjeta(checkboxEl);
  const categoriaPrincipal = categoriasDetectadas[0] || "";

  // 1. Intentar seleccionar la opción en "Categoría / Diálogo" si coincide
  if (selectCategoriaEl && categoriaPrincipal) {
    const target = categoriaPrincipal.toLowerCase();
    const opcionMatch = Array.from(selectCategoriaEl.options).find((opt) => {
      const textoOpt = (opt.textContent || "").toLowerCase();
      const valOpt = (opt.value || "").toLowerCase();
      return textoOpt.includes(target) || valOpt.includes(target);
    });

    if (opcionMatch) {
      selectCategoriaEl.value = opcionMatch.value;
    }
  }

  // 2. Sugerir Producto asociado a la categoría si el input está vacío o se abre desde tarjeta
  if (inputProductoEl && categoriaPrincipal) {
    const target = categoriaPrincipal.toLowerCase();
    const productoSugerido = catalogoProductos.find((prod) => {
      const catProd = String(
        prod.categoria || prod.category || "",
      ).toLowerCase();
      return catProd.includes(target);
    });

    const nombreSugerido =
      productoSugerido?.nombre ||
      productoSugerido?.name ||
      `Serum ${categoriaPrincipal}`;

    if (!inputProductoEl.value.trim() || forzarActualizacionMensaje) {
      inputProductoEl.value = nombreSugerido;
    }
  }

  // 3. Actualizar "Mensaje a enviar" si corresponde
  if (textareaMensajeEl && typeof construirMensajeFn === "function") {
    const yaEditadoManualmente =
      textareaMensajeEl.dataset.editadoManual === "true";
    if (!yaEditadoManualmente || forzarActualizacionMensaje) {
      textareaMensajeEl.value = construirMensajeFn({
        categorias: categoriasDetectadas,
        categoriaSeleccionada: selectCategoriaEl?.value || "",
        textoCategoria:
          selectCategoriaEl?.selectedOptions?.[0]?.textContent?.trim() ||
          categoriaPrincipal,
        producto: inputProductoEl?.value?.trim() || "",
      });
    }
  }

  // Guardar categorías detectadas en el modal por si se usan al guardar/enviar
  modalEl.dataset.categoriasDetectadas = JSON.stringify(categoriasDetectadas);
  return categoriasDetectadas;
}

function enlazarEventosModalWhatsApp({
  modalEl,
  selectCategoriaEl,
  inputProductoEl,
  textareaMensajeEl,
  construirMensajeFn,
}) {
  if (!modalEl || modalEl.dataset.eventosEnlazados === "true") return;
  modalEl.dataset.eventosEnlazados = "true";

  const recalcularMensaje = () => {
    if (!textareaMensajeEl || typeof construirMensajeFn !== "function") return;
    if (textareaMensajeEl.dataset.editadoManual === "true") return;

    let categorias = [];
    try {
      categorias = JSON.parse(modalEl.dataset.categoriasDetectadas || "[]");
    } catch (_) {
      categorias = [];
    }

    textareaMensajeEl.value = construirMensajeFn({
      categorias,
      categoriaSeleccionada: selectCategoriaEl?.value || "",
      textoCategoria:
        selectCategoriaEl?.selectedOptions?.[0]?.textContent?.trim() || "",
      producto: inputProductoEl?.value?.trim() || "",
    });
  };

  selectCategoriaEl?.addEventListener("change", recalcularMensaje);
  inputProductoEl?.addEventListener("input", recalcularMensaje);

  textareaMensajeEl?.addEventListener("input", () => {
    textareaMensajeEl.dataset.editadoManual = "true";
  });
}

window.renderizarCategoriasEnModal = function (listaCategorias) {
  const contenedorBadges = document.getElementById(
    "ia-categorias-seleccionadas",
  );
  if (contenedorBadges) {
    contenedorBadges.innerHTML = "";
    if (!listaCategorias || listaCategorias.length === 0) {
      contenedorBadges.innerHTML = `<span class="text-[10px] text-amber-400/90 font-bold px-2">⚡ Libre albedrío activo.</span>`;
      return;
    }
    listaCategorias.forEach((cat) => {
      const span = document.createElement("span");
      span.className =
        "text-[9px] font-black px-2 py-0.5 bg-emerald-500/10 text-emerald-400 rounded border border-emerald-500/20 uppercase tracking-wider";
      span.innerText = `🏷️ ${cat}`;
      contenedorBadges.appendChild(span);
    });
  }
};

window.openModalCampanaNewsletter = function () {
  const checkboxes = document.querySelectorAll(
    ".newsletter-selector-checkbox:checked",
  );
  let listaDestinatarios = [];
  checkboxes.forEach((cb) => {
    const emailKey = String(cb.value).trim().toLowerCase();
    const subData = window.newslettersCache[emailKey] || {};
    listaDestinatarios.push({
      email: cb.value,
      telefono: subData.telefono || "",
      nombre: cb.getAttribute("data-name") || "Varius Online",
    });
  });
  let modal = document.getElementById("modal-redactor-news");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "modal-redactor-news";
    modal.className =
      "fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[80] hidden items-center justify-center p-4 animate-in fade-in duration-200";
    document.body.appendChild(modal);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) window.cerrarModalRedactorNews();
    });
  }
  let tagsHTML = "";
  if (listaDestinatarios.length > 0) {
    listaDestinatarios.forEach((d) => {
      tagsHTML += `
                <span class="inline-flex items-center gap-1 bg-slate-100 text-slate-800 text-[9px] font-black uppercase tracking-tight px-2.5 py-1 rounded-lg border border-slate-200 shadow-sm animate-in zoom-in-95">
                    <i class="fa-solid fa-user text-[8px] text-blue-500"></i> ${d.nombre.substring(0, 10)}
                    ${d.telefono ? `<i class="fa-brands fa-whatsapp text-emerald-500 ml-1"></i>` : `<i class="fa-regular fa-envelope text-blue-400 ml-1"></i>`}
                </span>`;
    });
  } else {
    tagsHTML = `
            <span class="inline-flex items-center gap-1 bg-amber-50 text-amber-700 text-[9px] font-black uppercase tracking-tight px-2.5 py-1 rounded-lg border border-amber-200">
                <i class="fa-solid fa-triangle-exclamation animate-pulse"></i> Todo el Tanque General (5 Suscriptores Activos)
            </span>`;
  }
  modal.innerHTML = `
        <div class="bg-white rounded-[2rem] shadow-2xl border border-slate-100 w-full max-w-md overflow-hidden transform transition-all flex flex-col">
            <div class="bg-slate-950 p-5 text-white flex items-center justify-between">
                <div class="flex items-center gap-3">
                    <div class="w-8 h-8 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-xl flex items-center justify-center text-xs">
                        <i class="fa-solid fa-paper-plane"></i>
                    </div>
                    <div>
                        <span class="text-[8px] font-black uppercase tracking-widest text-blue-400 block leading-none">Inyector Omnicanal</span>
                        <h3 class="text-xs font-black tracking-tight mt-1">Lanzamiento de Campaña</h3>
                    </div>
                </div>
                <button onclick="window.cerrarModalRedactorNews()" class="w-7 h-7 rounded-full bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer transition-colors border border-slate-800">
                    <i class="fa-solid fa-xmark text-[10px]"></i>
                </button>
            </div>
            <div class="p-6 space-y-4 max-h-[450px] overflow-y-auto style-scrollbar">
                <div>
                    <label class="text-[9px] font-black uppercase tracking-wider text-slate-400 block mb-1.5">
                        Suscriptores Seleccionados <span class="ml-1 px-1.5 py-0.5 rounded bg-slate-900 text-white text-[8px] font-mono">${listaDestinatarios.length}</span>
                    </label>
                    <div class="flex flex-wrap gap-1.5 p-3 bg-slate-50 border border-slate-200 rounded-xl max-h-20 overflow-y-auto style-scrollbar">
                        ${tagsHTML}
                    </div>
                </div>
                <div>
                    <label class="text-[9px] font-black uppercase tracking-wider text-slate-400 block mb-1.5">Canal de Inyección Comercial</label>
                    <div class="grid grid-cols-2 gap-2">
                        <label class="flex items-center justify-center gap-2 h-10 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer text-xs font-bold text-slate-600 peer-checked:border-blue-500 has-[:checked]:bg-blue-50 has-[:checked]:text-blue-700 has-[:checked]:border-blue-500 transition-all">
                            <input type="radio" name="canal-despacho" value="EMAIL" checked class="sr-only">
                            <i class="fa-solid fa-envelope"></i> CORREO (EMAIL)
                        </label>
                        <label class="flex items-center justify-center gap-2 h-10 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer text-xs font-bold text-slate-600 has-[:checked]:bg-emerald-50 has-[:checked]:text-emerald-700 has-[:checked]:border-emerald-500 transition-all">
                            <input type="radio" name="canal-despacho" value="WHATSAPP" class="sr-only">
                            <i class="fa-brands fa-whatsapp text-sm"></i> WHATSAPP MASIVO
                        </label>
                    </div>
                </div>
                <div>
                    <label class="text-[9px] font-black uppercase tracking-wider text-slate-400 block mb-1.5">Asunto del Boletín / Título WhatsApp</label>
                    <input type="text" id="campana-asunto" placeholder="Ej: Nueva Propuesta de Servidores Dell & HP" class="w-full h-10 px-4 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:border-blue-500 transition-colors">
                </div>
                <div>
                    <label class="text-[9px] font-black uppercase tracking-wider text-slate-400 block mb-1.5">Enlace del Catálogo VIP (Opcional)</label>
                    <input type="text" id="campana-url" placeholder="https://varius.online/admin/catalogos..." class="w-full h-10 px-4 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:border-blue-500 transition-colors">
                </div>
                <div>
                    <label class="text-[9px] font-black uppercase tracking-wider text-slate-400 block mb-1.5">Cuerpo del Mensaje Comercial</label>
                    <textarea id="campana-cuerpo" placeholder="Escribe el mensaje para la fidelización masiva, colega..." class="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 font-medium h-24 resize-none style-scrollbar"></textarea>
                </div>
            </div>
            <div class="p-5 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                <span class="text-[9px] font-bold text-slate-400 uppercase tracking-wider"><i class="fa-solid fa-microchip mr-1"></i> VariUs Online</span>
                <button onclick="window.ejecutarDisparoMasivoBoletin()" class="h-9 px-5 rounded-xl bg-slate-950 hover:bg-slate-900 text-white text-[10px] font-black uppercase tracking-wider shadow-md cursor-pointer transition-colors">
                    <i class="fa-solid fa-rocket mr-1"></i> Despachar Boletin
                </button>
            </div>
        </div>
    `;
  window.listaDestinatariosCampanaActual = listaDestinatarios;
  modal.classList.remove("hidden");
  modal.classList.add("flex");
  document.body.style.overflow = "hidden";
};
// 🧹 Limpia SOLO los valores/instrucciones ingresados o de estado de la IA,
// manteniendo intactos "Categorias Detectadas" y "Vista Previa Clientes".
window.limpiarSoloValoresIA = function () {
  const promptIA = document.getElementById("promptManualIA");
  const statusIA = document.getElementById("status-ia-modal");
  const progressContainer = document.getElementById(
    "ia-progress-bar-container",
  );
  const progressBar = document.getElementById("ia-progress-bar");

  if (promptIA) promptIA.value = "";
  if (statusIA) statusIA.textContent = "Esperando telemetría...";
  if (progressBar) progressBar.style.width = "0%";
  if (progressContainer) progressContainer.classList.add("hidden");

  console.log(
    "🧹 [VariUs IA]: Valores de IA limpiados (Categorias Detectadas y Vista Previa Clientes).",
  );
};

// 🔒 Cierra el modal localizado y limpia por completo todos sus campos y estados.
window.cerrarModalRedactorNews = function () {
  const modalTarget =
    document.getElementById("varius-modal-comunicaciones") ||
    document.getElementById("openModalCampanaNewsletter") ||
    document.getElementById("modalCampanaNewsletter") ||
    window.parent.document.getElementById("openModalCampanaNewsletter");

  if (modalTarget) {
    modalTarget.classList.add("hidden");
    console.log(
      "✅ [VariUs Online]: Modal de comunicaciones cerrado exitosamente.",
    );
  } else {
    console.error(
      "❌ [VariUs Online]: No se pudo localizar el contenedor del modal para ejecutar el cierre.",
    );
  }

  // 1. Limpiar valores/estado de IA + Categorias Detectadas al cerrar el modal
  window.limpiarSoloValoresIA();
  const nichosContenedor = document.getElementById(
    "ia-categorias-seleccionadas",
  );
  if (nichosContenedor) {
    nichosContenedor.innerHTML = `<span class="text-xs text-amber-600 font-bold px-2">🏷️ Esperando Boletin...</span>`;
  }

  // 3. Limpiar Asunto, Catálogo, Vista Previa Clientes y Cuerpo del Mensaje
  const inputAsunto = document.getElementById("nuevo-campana-asunto");
  if (inputAsunto) inputAsunto.value = "";

  const inputCatalogo = document.getElementById("nuevo-campana-catalogo");
  if (inputCatalogo) inputCatalogo.value = "";

  const listaPrevia = document.getElementById("nuevo-modal-lista-previa");
  if (listaPrevia) listaPrevia.innerHTML = "";

  const textareaCuerpo = document.getElementById("nuevo-campana-cuerpo");
  if (textareaCuerpo) textareaCuerpo.value = "";

  // 4. Vaciar arreglo global de Boletin seleccionado
  window.loteSuscriptoresSeleccionados = [];

  console.log(
    "🧼 [VariUs Online]: Campos del Modal y Boletin limpiados por completo.",
  );
};

window.abrirModalEditarSuscriptorVIP = function (btn) {
  if (!btn || typeof btn.getAttribute !== "function") return;

  const idDoc = btn.getAttribute("data-id");
  const nombre = btn.getAttribute("data-nombre") || "";
  const telefono = btn.getAttribute("data-telefono") || "";
  const edad = btn.getAttribute("data-edad") || "";
  const regionActual = btn.getAttribute("data-region") || "Distrito Capital";

  const modalViejo = document.getElementById("varius-modal-editor-vip");
  if (modalViejo) modalViejo.remove();

  const modalHtml = document.createElement("div");
  modalHtml.id = "varius-modal-editor-vip";
  modalHtml.className =
    "fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200";

  modalHtml.innerHTML = `
        <div class="w-full max-w-md bg-white rounded-3xl border border-slate-100 shadow-2xl p-6 transform transition-all animate-in zoom-in-95 duration-200 flex flex-col gap-4 font-sans">

            <div class="flex justify-between items-start border-b border-slate-100 pb-3">
                <div>
                    <div class="flex items-center gap-1.5">
                        <span class="text-[8px] font-black uppercase tracking-widest text-emerald-600">Ficha Técnica</span>
                        <span class="bg-emerald-500 text-white font-black text-[7px] tracking-widest px-1.5 py-0.5 rounded-md uppercase"><i class="fa-solid fa-crown text-[6px]"></i> VIP</span>
                    </div>
                    <h3 class="text-xs font-black text-slate-900 uppercase mt-1 tracking-tight">Actualizar Perfil del Suscriptor</h3>
                </div>
                <button onclick="document.getElementById('varius-modal-editor-vip').remove()" class="w-6 h-6 bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-slate-700 rounded-full flex items-center justify-center text-xs cursor-pointer transition-all">✕</button>
            </div>

            <div class="space-y-3">
                <div>
                    <label class="text-[8px] font-black uppercase tracking-wider text-slate-400 block mb-1">Nombre Completo</label>
                    <input type="text" id="v-edit-nombre" value="${nombre}" class="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all" placeholder="Ej: JUAN PÉREZ">
                </div>

                <div>
                    <label class="text-[8px] font-black uppercase tracking-wider text-slate-400 block mb-1">Número Telefónico</label>
                    <input type="tel" id="v-edit-telefono" value="${telefono}" class="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono font-black text-slate-700 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all" placeholder="Ej: 04124804354">
                </div>

                <div class="grid grid-cols-3 gap-3">
                    <div class="col-span-1">
                        <label class="text-[8px] font-black uppercase tracking-wider text-slate-400 block mb-1">Edad</label>
                        <input type="number" id="v-edit-edad" value="${edad}" class="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all" placeholder="25" min="15" max="99">
                    </div>

                    <div class="col-span-1">
                        <label class="text-[8px] font-black uppercase tracking-wider text-slate-400 block mb-1">Sexo</label>
                        <div class="relative w-full">
                            <select id="v-edit-sexo" class="w-full h-10 pl-3 pr-8 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all cursor-pointer appearance-none">
                                <option value="masculino">MASCULINO</option>
                                <option value="femenino">FEMENINO</option>
                            </select>
                            <div class="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-400 text-[8px]">
                                <i class="fa-solid fa-chevron-down"></i>
                            </div>
                        </div>
                    </div>

                    <div class="col-span-1">
                        <label class="text-[8px] font-black uppercase tracking-wider text-slate-400 block mb-1">Región / Estado</label>
                        <div class="relative w-full">
                            <select id="v-edit-region" class="w-full h-10 pl-2 pr-7 rounded-xl bg-slate-50 border border-slate-200 text-[10px] font-bold text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all cursor-pointer appearance-none">
                                ${[
                                  "Distrito Capital",
                                  "Zulia",
                                  "Carabobo",
                                  "Lara",
                                  "Aragua",
                                  "Anzoátegui",
                                  "Bolívar",
                                  "Falcón",
                                  "Monagas",
                                  "Mérida",
                                  "Nueva Esparta",
                                  "Portuguesa",
                                  "Táchira",
                                  "Trujillo",
                                  "Yaracuy",
                                ]
                                  .map(
                                    (estado) => `
                                    <option value="${estado}" ${regionActual === estado ? "selected" : ""}>${estado}</option>
                                `,
                                  )
                                  .join("")}
                            </select>
                            <div class="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none text-slate-400 text-[8px]">
                                <i class="fa-solid fa-chevron-down"></i>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="border-t border-slate-100 pt-3 flex justify-end gap-2">
                <button type="button" onclick="document.getElementById('varius-modal-editor-vip').remove()" class="h-9 px-4 bg-slate-100 hover:bg-slate-200 text-slate-600 text-[9px] font-black uppercase tracking-wider rounded-xl transition-all active:scale-95 cursor-pointer">
                    Cancelar
                </button>
                <button type="button" onclick="window.procesarGuardadoFichaVIP('${idDoc}')" class="h-9 px-4 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-[9px] font-black uppercase tracking-wider rounded-xl shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer flex items-center gap-1.5">
                    <i class="fa-solid fa-cloud-arrow-up text-[10px]"></i>
                    <span>Actualizar Ficha VIP</span>
                </button>
            </div>
        </div>
    `;

  document.body.appendChild(modalHtml);

  try {
    const selectSexo = document.getElementById("v-edit-sexo");
    if (selectSexo) {
      const attrSexo = btn.getAttribute("data-sexo") || "masculino";
      selectSexo.value = attrSexo.toLowerCase().trim();
    }
  } catch (e) {
    console.warn("Aviso controlado de telemetría de sexo al iniciar modal.");
  }
};

window.abrirModalEditarLead = function (btn) {
  const idDoc = btn.getAttribute("data-id");
  const nombre = btn.getAttribute("data-nombre") || "";
  const telefono = btn.getAttribute("data-telefono") || "";
  const email = btn.getAttribute("data-email") || "";
  const edad = btn.getAttribute("data-edad") || "";
  const sexoActual = btn.getAttribute("data-sexo") || "Masculino";
  const regionActual = btn.getAttribute("data-region") || "Distrito Capital";

  const modalViejo = document.getElementById("varius-modal-editor-lead");
  if (modalViejo) modalViejo.remove();

  const modalHtml = document.createElement("div");
  modalHtml.id = "varius-modal-editor-lead";
  modalHtml.className =
    "fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200";
  modalHtml.innerHTML = `
        <div class="w-full max-w-md bg-white rounded-3xl border border-slate-100 shadow-2xl p-6 transform transition-all animate-in zoom-in-95 duration-200 flex flex-col gap-4 font-sans">

            <div class="flex justify-between items-start border-b border-slate-100 pb-3">
                <div>
                    <div class="flex items-center gap-1.5">
                        <span class="text-[8px] font-black uppercase tracking-widest text-purple-600">Ficha Técnica</span>
                        <span class="bg-purple-600 text-white font-black text-[7px] tracking-widest px-1.5 py-0.5 rounded-md uppercase"><i class="fa-solid fa-address-card text-[6px]"></i> LEAD</span>
                    </div>
                    <h3 class="text-xs font-black text-slate-900 uppercase mt-1 tracking-tight">Actualizar Perfil del Lead</h3>
                </div>
                <button onclick="document.getElementById('varius-modal-editor-lead').remove()" class="w-6 h-6 bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-slate-700 rounded-full flex items-center justify-center text-xs cursor-pointer transition-all">✕</button>
            </div>

            <div class="space-y-3">
                <div>
                    <label class="text-[8px] font-black uppercase tracking-wider text-slate-400 block mb-1">Nombre Completo (Protegido)</label>
                    <input type="text" id="l-edit-nombre" value="${nombre}" disabled class="w-full h-10 px-3 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-400 cursor-not-allowed select-none focus:outline-none" title="No se permite modificar el nombre original">
                </div>

                <div>
                    <label class="text-[8px] font-black uppercase tracking-wider text-slate-400 block mb-1">Número Telefónico (Protegido)</label>
                    <input type="tel" id="l-edit-telefono" value="${telefono}" disabled class="w-full h-10 px-3 rounded-xl bg-slate-100 border border-slate-200 text-xs font-mono font-black text-slate-400 cursor-not-allowed select-none focus:outline-none" title="No se permite modificar el teléfono original">
                </div>

                <div>
                    <label class="text-[8px] font-black uppercase tracking-wider text-slate-400 block mb-1">Correo Electrónico</label>
                    <input type="email" id="l-edit-email" value="${email}" class="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-purple-500 focus:bg-white transition-all" placeholder="Ej: contacto@varius.com">
                </div>

                <div class="grid grid-cols-3 gap-3">
                    <div class="col-span-1">
                        <label class="text-[8px] font-black uppercase tracking-wider text-slate-400 block mb-1">Edad</label>
                        <input type="number" id="l-edit-edad" value="${edad}" class="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-purple-500 focus:bg-white transition-all" placeholder="25" min="15" max="99">
                    </div>

                    <div class="col-span-1">
                        <label class="text-[8px] font-black uppercase tracking-wider text-slate-400 block mb-1">Sexo / Género</label>
                        <select id="l-edit-sexo" class="w-full h-10 px-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-purple-500 focus:bg-white transition-all cursor-pointer">
                            <option value="masculino" ${sexoActual.toLowerCase().trim() === "masculino" ? "selected" : ""}>MASCULINO</option>
                            <option value="femenino" ${sexoActual.toLowerCase().trim() === "femenino" ? "selected" : ""}>FEMENINO</option>
                        </select>
                    </div>

                    <div class="col-span-1">
                        <label class="text-[8px] font-black uppercase tracking-wider text-slate-400 block mb-1">Región / Estado</label>
                        <select id="l-edit-region" class="w-full h-10 px-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-purple-500 focus:bg-white transition-all cursor-pointer">
                            ${[
                              "Distrito Capital",
                              "Zulia",
                              "Carabobo",
                              "Lara",
                              "Aragua",
                              "Anzoátegui",
                              "Bolívar",
                              "Falcón",
                              "Monagas",
                              "Mérida",
                              "Nueva Esparta",
                              "Portuguesa",
                              "Táchira",
                              "Trujillo",
                              "Yaracuy",
                            ]
                              .map(
                                (estado) => `
                                <option value="${estado}" ${regionActual.trim() === estado.trim() ? "selected" : ""}>${estado}</option>
                            `,
                              )
                              .join("")}
                        </select>
                    </div>
                </div>
            </div>

            <div class="border-t border-slate-100 pt-3 flex justify-end gap-2">
                <button type="button" onclick="document.getElementById('varius-modal-editor-lead').remove()" class="h-9 px-4 bg-slate-100 hover:bg-slate-200 text-slate-600 text-[9px] font-black uppercase tracking-wider rounded-xl transition-all active:scale-95 cursor-pointer">
                    Cancelar
                </button>
                <button type="button" onclick="window.procesarGuardadoLeadVIP('${idDoc}')" class="h-9 px-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white text-[9px] font-black uppercase tracking-wider rounded-xl shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer flex items-center gap-1.5">
                    <i class="fa-cloud-arrow-up fa-solid text-[10px]"></i>
                    <span>Actualizar Ficha Lead</span>
                </button>
            </div>
        </div>
    `;

  document.body.appendChild(modalHtml);
};

window.procesarGuardadoLeadVIP = async function (idDoc) {
  const inputEmail = document.getElementById("l-edit-email");
  const inputEdad = document.getElementById("l-edit-edad");
  const inputSexo = document.getElementById("l-edit-sexo");
  const inputRegion = document.getElementById("l-edit-region");

  const nuevoEmail = inputEmail ? inputEmail.value.trim() : "";
  const nuevaEdad = inputEdad ? inputEdad.value.trim() : "";
  const nuevoSexo = inputSexo ? inputSexo.value.toLowerCase().trim() : "";
  const nuevaRegion = inputRegion ? inputRegion.value.trim() : "";

  try {
    let nombreClienteObjetivo = "";
    let telefonoClienteObjetivo = "";
    let emailClienteObjetivo = "";

    // Buscar datos base del cliente en caché CRM o en "leads"
    const clienteCache = Array.isArray(window.cacheClientesCRM)
      ? window.cacheClientesCRM.find((c) => c.idDoc === idDoc)
      : null;

    if (clienteCache) {
      nombreClienteObjetivo = String(clienteCache.nombre || "")
        .trim()
        .toUpperCase();
      telefonoClienteObjetivo = String(clienteCache.telefono || "")
        .replace(/\D/g, "")
        .slice(-10);
      emailClienteObjetivo = String(clienteCache.email || "")
        .trim()
        .toLowerCase();
    }

    const leadRef = doc(db, "leads", idDoc);
    const leadSnapDoc = await getDocs(query(collection(db, "leads")));
    let existeEnLeads = false;

    leadSnapDoc.forEach((d) => {
      if (d.id === idDoc) {
        existeEnLeads = true;
        const dData = d.data() || {};
        if (!nombreClienteObjetivo) {
          nombreClienteObjetivo = String(dData.nombre || "")
            .trim()
            .toUpperCase();
        }
        if (!telefonoClienteObjetivo) {
          telefonoClienteObjetivo = String(dData.telefono || "")
            .replace(/\D/g, "")
            .slice(-10);
        }
        if (!emailClienteObjetivo) {
          emailClienteObjetivo = String(dData.email || "")
            .trim()
            .toLowerCase();
        }
      }
    });

    if (existeEnLeads) {
      await setDoc(
        leadRef,
        {
          email: nuevoEmail,
          edad: nuevaEdad,
          sexo: nuevoSexo,
          region: nuevaRegion,
          fichaActualizada: true,
          fechaUltimaActualizacion: serverTimestamp(),
        },
        { merge: true },
      );
    }

    // Actualizar dentro del mapa customerData en "orders"
    const ordersRef = collection(db, "orders");
    const ordersSnap = await getDocs(ordersRef);
    const promesasActualizacionOrders = [];

    ordersSnap.forEach((orderDoc) => {
      const orderData = orderDoc.data() || {};
      const customerData = orderData.customerData || {};

      const nombreOrder = String(
        customerData.Customname ||
          customerData.customname ||
          customerData.customName ||
          customerData.nombre ||
          orderData.customerName ||
          "",
      )
        .trim()
        .toUpperCase();

      const telOrder = String(customerData.phone || orderData.phone || "")
        .replace(/\D/g, "")
        .slice(-10);

      const emailOrder = String(customerData.email || orderData.email || "")
        .trim()
        .toLowerCase();

      const coincideDocumentoDirecto = orderDoc.id === idDoc;
      const coincideNombre =
        nombreClienteObjetivo && nombreOrder === nombreClienteObjetivo;
      const coincideTelefono =
        telefonoClienteObjetivo &&
        telefonoClienteObjetivo.length >= 7 &&
        telOrder === telefonoClienteObjetivo;
      const coincideEmail =
        emailClienteObjetivo &&
        emailClienteObjetivo !== "s/e" &&
        emailOrder === emailClienteObjetivo;

      if (
        coincideDocumentoDirecto ||
        coincideNombre ||
        coincideTelefono ||
        coincideEmail
      ) {
        const orderDocRef = doc(db, "orders", orderDoc.id);
        const payloadCustomerData = {
          ...customerData,
          email: nuevoEmail,
          edad: nuevaEdad,
          sexo: nuevoSexo,
          region: nuevaRegion,
        };

        promesasActualizacionOrders.push(
          setDoc(
            orderDocRef,
            {
              customerData: payloadCustomerData,
              fichaActualizada: true,
              fechaUltimaActualizacion: serverTimestamp(),
            },
            { merge: true },
          ),
        );
      }
    });

    if (promesasActualizacionOrders.length > 0) {
      await Promise.all(promesasActualizacionOrders);
    }

    const modal = document.getElementById("varius-modal-editor-lead");
    if (modal) modal.remove();

    const esMismoCliente = (cli) => {
      const telCli = String(cli?.telefono || "")
        .replace(/\D/g, "")
        .slice(-10);
      const emailCli = String(cli?.email || "")
        .trim()
        .toLowerCase();
      const nomCli = String(cli?.nombre || "")
        .trim()
        .toUpperCase();

      return (
        cli?.idDoc === idDoc ||
        (nombreClienteObjetivo && nomCli === nombreClienteObjetivo) ||
        (telefonoClienteObjetivo &&
          telefonoClienteObjetivo.length >= 7 &&
          telCli === telefonoClienteObjetivo) ||
        (emailClienteObjetivo &&
          emailClienteObjetivo !== "s/e" &&
          emailCli === emailClienteObjetivo)
      );
    };

    if (Array.isArray(window.cacheClientesCRM)) {
      window.cacheClientesCRM = window.cacheClientesCRM.map((cli) => {
        if (!esMismoCliente(cli)) return cli;
        return {
          ...cli,
          email: nuevoEmail || "S/E",
          edad: nuevaEdad,
          sexo: nuevoSexo,
          region: nuevaRegion,
        };
      });
    }

    if (
      typeof mapaClientesUnicos !== "undefined" &&
      mapaClientesUnicos instanceof Map
    ) {
      mapaClientesUnicos.forEach((val, key) => {
        if (esMismoCliente(val)) {
          mapaClientesUnicos.set(key, {
            ...val,
            email: nuevoEmail || "S/E",
            edad: nuevaEdad,
            sexo: nuevoSexo,
            region: nuevaRegion,
          });
        }
      });
    }

    if (typeof renderizarTodoUnificado === "function") {
      renderizarTodoUnificado();
    }
  } catch (error) {
    console.error("❌ Error al actualizar leads y orders:", error);
    alert("Error al guardar los datos en el perfil y en orders.");
  }
};

window.procesarGuardadoFichaVIP = async function (idDoc) {
  const nuevoNombre = document.getElementById("v-edit-nombre").value.trim();
  const nuevoTelefonoRaw = document
    .getElementById("v-edit-telefono")
    .value.trim();
  const nuevaEdad = document.getElementById("v-edit-edad").value.trim();
  const nuevaRegion = document.getElementById("v-edit-region").value;

  const nuevoSexoRaw =
    document.getElementById("v-edit-sexo")?.value || "masculino";
  const sexoFormateado = nuevoSexoRaw.toLowerCase().trim();

  const nuevoTelefono = nuevoTelefonoRaw
    .replace(/\s+/g, "")
    .replace(/[^0-9]/g, "");

  if (nuevoNombre === "" || nuevoTelefono === "") {
    alert("⚠️ El Nombre y el Teléfono son obligatorios, colega.");
    return;
  }

  try {
    const suscriptorRef = doc(db, "suscripciones", idDoc);

    await updateDoc(suscriptorRef, {
      nombre: nuevoNombre.toUpperCase(),
      telefono: nuevoTelefono,
      edad: nuevaEdad !== "" ? parseInt(nuevaEdad) : null,
      region: nuevaRegion,

      sexo: sexoFormateado,
      "data.sexo": sexoFormateado,

      fichaActualizada: true,
      fechaUltimaActualizacion: serverTimestamp(),
    });

    const modal = document.getElementById("varius-modal-editor-vip");
    if (modal) modal.remove();

    const lanzarNotificacionFichaVIP = () => {
      const toast = document.createElement("div");
      toast.id = "varius-toast-vip-dinamico";
      toast.className =
        "fixed z-[99999] flex items-center gap-3 bg-slate-900/95 backdrop-blur-md border border-slate-800 p-3.5 rounded-2xl shadow-2xl transition-all duration-300 transform";

      toast.style.top = "24px";
      toast.style.left = "50%";
      toast.style.transform = "translateX(-50%) translateY(0)";

      toast.innerHTML = `
                <div class="w-6 h-6 bg-purple-500/10 text-purple-400 rounded-lg flex items-center justify-center border border-purple-500/20 flex-shrink-0">
                    <i class="fa-solid fa-crown text-[10px]"></i>
                </div>
                <div class="flex flex-col pr-2">
                    <span class="text-[9px] font-black uppercase tracking-widest text-purple-400">Sincronización VIP</span>
                    <span class="text-[11px] font-bold text-slate-200 mt-0.5 tracking-tight">Ficha técnica sincronizada con éxito.</span>
                </div>
            `;

      document.body.appendChild(toast);

      setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transform = "translateX(-50%) translateY(-10px)";
        setTimeout(() => toast.remove(), 300);
      }, 4000);
    };

    lanzarNotificacionFichaVIP();
  } catch (error) {
    console.error(
      "❌ Error de telemetría al actualizar la ficha VIP en Firestore:",
      error,
    );
    alert("❌ Error de escritura en la base de datos.");
  }
};

window.toggleAcordeonComunicaciones = function (idAcordeon) {
  const cuerpo = document.getElementById(idAcordeon);
  let idFlecha =
    "flecha" + idAcordeon.charAt(0).toUpperCase() + idAcordeon.slice(1);

  // Compatibilidad con los acordeones anteriores si aplican
  if (idAcordeon === "acordeonSuscriptores")
    idFlecha = "flechaAcordeonSuscriptores";
  if (idAcordeon === "acordeonClientes") idFlecha = "flechaAcordeonClientes";

  const flecha = document.getElementById(idFlecha);

  if (!cuerpo) return;

  if (cuerpo.classList.contains("hidden")) {
    cuerpo.classList.remove("hidden");
    if (flecha) flecha.classList.add("rotate-180");
    console.log(`🟢 [VariUs Online]: Sección desplegada: ${idAcordeon}`);
  } else {
    cuerpo.classList.add("hidden");
    if (flecha) flecha.classList.remove("rotate-180");
    console.log(`🔴 [VariUs Online]: Sección colapsada: ${idAcordeon}`);
  }
};

// Ejemplo de renderizado de fila con miniatura y conexión cloud
window.agregarFilaProductoVIP = function (productoSeleccionado = {}) {
  const contenedor = document.getElementById("contenedorProductosVIP");
  if (!contenedor) return;

  const divFila = document.createElement("div");
  // 🔍 CORRECCIÓN CLAVE: Se añade la clase "fila-producto-vip" para que el selector la detecte al guardar
  divFila.className =
    "fila-producto-vip flex items-center gap-2 bg-slate-50/80 p-2.5 rounded-2xl border border-pink-100 shadow-sm";

  let optionsHtml = '<option value="">Seleccione un artículo...</option>';
  if (window.listaProductosCloud && Array.isArray(window.listaProductosCloud)) {
    window.listaProductosCloud.forEach((p) => {
      const selected = productoSeleccionado.id === p.id ? "selected" : "";
      optionsHtml += `<option value="${p.id}" data-img="${p.imagen || ""}" ${selected}>${p.nombre}</option>`;
    });
  }

  divFila.innerHTML = `
        <div class="thumb-preview-box w-9 h-9 rounded-xl bg-white border border-pink-200 overflow-hidden flex items-center justify-center flex-shrink-0 shadow-inner">
            <img src="${productoSeleccionado.imagen || "../assets/img/placeholder.png"}" class="w-full h-full object-cover preview-miniatura" alt="Item">
        </div>
        <select class="select-producto-vip cat-prod-id flex-1 h-9 bg-white border border-pink-200 rounded-xl px-2.5 text-xs font-bold text-slate-800 outline-none focus:border-pink-500 shadow-sm">
            ${optionsHtml}
        </select>
        <input type="number" min="1" value="${productoSeleccionado.cantidad || 1}" class="cat-prod-cant w-16 h-9 bg-white border border-pink-200 rounded-xl text-center text-xs font-bold text-slate-900 shadow-sm outline-none focus:border-pink-500">
        <input type="hidden" class="cat-prod-desc" value="0">
        <button type="button" onclick="this.parentElement.remove()" class="w-9 h-9 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center transition-all active:scale-95 flex-shrink-0 cursor-pointer border border-rose-200 shadow-sm">
            <i class="fa-solid fa-trash-can text-xs"></i>
        </button>
    `;

  const selectEl = divFila.querySelector("select");
  const imgEl = divFila.querySelector(".preview-miniatura");
  selectEl.addEventListener("change", (e) => {
    const selectedOption = e.target.options[e.target.selectedIndex];
    const imgUrl = selectedOption.getAttribute("data-img");
    if (imgUrl) {
      imgEl.src = imgUrl;
    } else {
      imgEl.src = "../assets/img/placeholder.png";
    }
  });

  contenedor.appendChild(divFila);
};

// ==========================================
// ⚡ MÓDULO DE INTELIGENCIA ARTIFICIAL VARIUS
// ==========================================

// Configuración Global Centralizada de IA
window.VARIUS_IA_CONFIG = {
  API_KEY: "", // No se usa en frontend
  ENDPOINT_URL: "/api/gemini-comunicaciones", // Tu ruta backend / Function
  MODELO: "gemini-2.5-flash",
  TIMEOUT_MS: 15000,
};

window.ejecutarPromptGenerativoIA = async function () {
  const promptInput = document.getElementById("promptManualIA");
  const statusTxt = document.getElementById("status-ia-modal");
  const btnGenerar =
    promptInput?.closest("div")?.querySelector("button") ||
    document.getElementById("btn-ia-generar-master");
  const containerBar = document.getElementById("ia-progress-bar-container");
  const progressBar = document.getElementById("ia-progress-bar");
  const orden = promptInput?.value.trim();

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${window.VARIUS_IA_CONFIG.MODELO}:generateContent?key=${window.VARIUS_IA_CONFIG.API_KEY}`;

  // Detectar si el Boletin es de 1 solo cliente para personalizar al máximo
  const loteActual = window.loteSuscriptoresSeleccionados || [];
  const esIndividual = loteActual.length === 1;
  const nombreClienteUnico = esIndividual ? loteActual[0].nombre : null;

  const ordenFinal =
    orden ||
    "Lanzamiento de novedades, disponibilidad inmediata y beneficios exclusivos del catálogo VIP.";

  let progressInterval;

  const encenderBarraProgreso = () => {
    if (!containerBar || !progressBar) return;
    containerBar.classList.remove("hidden");
    progressBar.style.width = "0%";
    let porcentaje = 0;

    progressInterval = setInterval(() => {
      if (porcentaje < 90) {
        porcentaje += Math.floor(Math.random() * 6) + 3;
        progressBar.style.width = `${porcentaje}%`;
      }
    }, 150);
  };

  const apagarBarraProgreso = () => {
    clearInterval(progressInterval);
    if (!progressBar || !containerBar) return;
    progressBar.style.width = "100%";
    setTimeout(() => {
      containerBar.classList.add("hidden");
      progressBar.style.width = "0%";
    }, 300);
  };

  const _resolverEnlaceSeguro = () => {
    const inputEnlace = document.getElementById("nuevo-campana-catalogo");
    const actual = String(inputEnlace?.value || "")
      .trim()
      .replace(/variusonline\.shop/gi, "variusonline.com");
    return /catalogo\.html\?id=/i.test(actual) ? actual : "";
  };

  const _sanearCuerpoIA = (texto = "") => {
    return String(texto || "")
      .replace(/\\n/g, "\n")
      .replace(/\uFFFD/g, "")
      .replace(/https?:\/\/\S+/gi, "")
      .replace(/^¡?hola[,!\s]+[^\n]+\n+/i, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  };

  const categoriasSeleccionadas = window.categoriasLoteActual || [];
  let contextoCategorias =
    "El enfoque debe ser versátil, atractivo y adaptado a clientes corporativos y VIP de tecnología y suministros.";

  if (categoriasSeleccionadas.length > 0) {
    contextoCategorias = `El mensaje debe enfocarse de forma MANDATORIA y orgánica en los siguientes intereses comerciales detectados en la(s) categoria(s): [${categoriasSeleccionadas.join(", ")}].`;
  }

  const instruccionPersonalizacion = esIndividual
    ? `El mensaje va dirigido exclusivamente a "${nombreClienteUnico}". Mantén un tono cercano y directo sin repetir saludos iniciales.`
    : `El mensaje es para un Cliente VIP. Si necesitas mencionar al destinatario dentro del cuerpo, usa como máximo una vez la etiqueta "{{nombre}}" o "colega VIP", sin saludo inicial duplicado.`;

  async function realizarPeticionConReintento(
    intentosRestantes = 2,
    retraso = 1500,
  ) {
    const promptSistema = `Eres el Director Comercial y Copywriter Senior de "VariUs" (variusonline.com).
Tu objetivo es redactar una campaña comercial de altísima conversión basada en esta directriz: "${ordenFinal}".

CONTEXTO DE AUDIENCIA:
- ${contextoCategorias}
- ${instruccionPersonalizacion}

REGLAS DE COPYWRITING DE ÉLITE:
1. ASUNTO: Máximo 60 caracteres. Usa emojis estratégicos, sentido de exclusividad VIP, curiosidad o urgencia comercial. Que sea imposible de ignorar.
2. CUERPO: Aplica estrictamente la fórmula AIDA:
  - ATENCIÓN: Primera línea impactante que enganche de inmediato (NO empieces con "¡Hola!" ni repitas saludos).
  - INTERÉS: Conecta con sus necesidades o categorias detectadas.
  - DESEO: Destaca disponibilidad inmediata, respaldo técnico y condiciones preferenciales.
  - ACCIÓN (CTA): Cierre directo invitando a revisar el catálogo o responder por WhatsApp/Correo.
   *NO incluyas URLs ni enlaces dentro del cuerpo (el enlace oficial se adjunta aparte).*
   *Usa obligatoriamente la palabra "colega" en el texto para mantener la cercanía de marca. Usa saltos de línea claros (\\n\\n) para que sea fácil de leer en pantallas móviles.*

Responde ÚNICAMENTE con un objeto JSON válido con estas 2 llaves exactas:
{
  "asunto": "...",
  "cuerpo": "..."
}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => controller.abort(),
      window.VARIUS_IA_CONFIG.TIMEOUT_MS,
    );

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: promptSistema }] }],
          generationConfig: {
            temperature: 0.75,
            maxOutputTokens: 2048,
            responseMimeType: "application/json",
          },
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        if (
          (response.status === 503 || response.status === 429) &&
          intentosRestantes > 0
        ) {
          if (statusTxt) {
            statusTxt.innerText = `⏳ Recalculando ruta en boxes (${intentosRestantes})...`;
            statusTxt.className =
              "text-orange-600 font-bold animate-pulse text-[10px]";
          }
          await new Promise((resolve) => setTimeout(resolve, retraso));
          return realizarPeticionConReintento(
            intentosRestantes - 1,
            retraso * 2,
          );
        }
        throw new Error(
          `HTTP ${response.status}: ${errorData.error?.message || response.statusText}`,
        );
      }
      return response.json();
    } catch (err) {
      clearTimeout(timeoutId);
      if (err.name === "AbortError" && intentosRestantes > 0) {
        return realizarPeticionConReintento(intentosRestantes - 1, retraso);
      }
      throw err;
    }
  }

  try {
    if (statusTxt) {
      statusTxt.innerText = "⚡ Redactando copy de alta conversión (AIDA)...";
      statusTxt.className =
        "text-purple-700 font-black animate-pulse text-[10px]";
    }
    if (btnGenerar) {
      btnGenerar.disabled = true;
      btnGenerar.classList.add("opacity-50", "cursor-not-allowed");
    }
    encenderBarraProgreso();

    const data = await realizarPeticionConReintento();

    if (!data.candidates || !data.candidates[0]?.content?.parts?.[0]?.text) {
      throw new Error("Respuesta inválida o vacía de Gemini");
    }

    let textoRespuesta = data.candidates[0].content.parts[0].text
      .trim()
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();

    let resultado;
    try {
      resultado = JSON.parse(textoRespuesta);
    } catch (parseError) {
      const jsonSanitizado = textoRespuesta.replace(/[\u0000-\u001F]+/g, " ");
      resultado = JSON.parse(jsonSanitizado);
    }

    const enlaceSeguro = _resolverEnlaceSeguro();
    const cuerpoLimpio = _sanearCuerpoIA(resultado.cuerpo);

    window.inyectarCamposModal(resultado.asunto, enlaceSeguro, cuerpoLimpio);

    if (statusTxt) {
      statusTxt.innerText = "🟢 Copy AIDA listo para impactar (Gemini 2.5).";
      statusTxt.className = "text-emerald-700 font-black text-[10px]";
    }

    if (promptInput) promptInput.value = "";
    apagarBarraProgreso();
  } catch (error) {
    console.error(
      "❌ [VariUs IA] Activando plantilla AIDA de respaldo:",
      error,
    );
    apagarBarraProgreso();

    if (statusTxt) {
      statusTxt.innerText = "🟢 Plantilla AIDA Offline activada.";
      statusTxt.className = "text-amber-700 font-black text-[10px]";
    }

    setTimeout(() => {
      const referencia = esIndividual ? nombreClienteUnico : "colega VIP";
      const asunto = `🔥 [VIP] Disponibilidad inmediata en ${categoriasSeleccionadas[0] || "Catálogo VariUs"}`;
      const enlaceSeguro = _resolverEnlaceSeguro();
      const cuerpo = `Hemos reservado acceso prioritario para ti, ${referencia}, sobre: "${ordenFinal}".\n\nSabemos lo importante que es contar con equipos y suministros listos para operar sin demoras. Por eso, activamos condiciones preferenciales para nuestro círculo VIP.\n\nRevisa los detalles en el enlace de abajo y confírmanos tu requerimiento hoy mismo.\n\nUn abrazo,\nEquipo VariUs Online`;
      window.inyectarCamposModal(asunto, enlaceSeguro, cuerpo);
    }, 200);
  } finally {
    if (btnGenerar) {
      btnGenerar.disabled = false;
      btnGenerar.classList.remove("opacity-50", "cursor-not-allowed");
    }
  }
};

window.inyectarCamposModal = function (asunto, enlace, cuerpo) {
  const campoAsunto = document.getElementById("nuevo-campana-asunto");
  const campoEnlace = document.getElementById("nuevo-campana-catalogo");
  const campoCuerpo = document.getElementById("nuevo-campana-cuerpo");

  const normUrl = (u = "") =>
    String(u || "")
      .trim()
      .replace(/variusonline\.shop/gi, "variusonline.com");

  if (campoAsunto) {
    campoAsunto.value = String(asunto || "")
      .replace(/\uFFFD/g, "")
      .trim();
    campoAsunto.dispatchEvent(new Event("input", { bubbles: true }));
  }

  if (campoEnlace) {
    const actual = normUrl(campoEnlace.value);
    const entrante = normUrl(enlace);
    const actualEsCatalogoReal = /catalogo\.html\?id=/i.test(actual);
    const entranteEsCatalogoReal = /catalogo\.html\?id=/i.test(entrante);

    if (entranteEsCatalogoReal) {
      campoEnlace.value = entrante;
    } else if (!actualEsCatalogoReal) {
      // Si no hay catálogo real seleccionado, no forzar enlaces inventados por la IA
      campoEnlace.value = "";
    }
    campoEnlace.dispatchEvent(new Event("input", { bubbles: true }));
  }

  if (campoCuerpo) {
    const textoLimpio = String(cuerpo || "")
      .replace(/\\n/g, "\n")
      .replace(/\uFFFD/g, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    campoCuerpo.value = textoLimpio;
    campoCuerpo.dispatchEvent(new Event("input", { bubbles: true }));
  }

  console.log(
    "🔌 [VariUs IA]: Handshake e inyección purgada con éxito en el DOM.",
  );
};

window.conmutarPanelInteligenciaIA = async function (suscriptorId) {
  console.log(
    `📡 [VariUs IA]: Solicitando análisis de perfil para ID: ${suscriptorId}`,
  );

  const panelIA = document.getElementById(
    `panel-ia-suscriptor-${suscriptorId}`,
  );
  const loaderIA = document.getElementById(
    `loader-ia-suscriptor-${suscriptorId}`,
  );
  const txtSalud = document.getElementById(`ia-salud-${suscriptorId}`);
  const txtEstrategia = document.getElementById(
    `ia-estrategia-${suscriptorId}`,
  );

  if (!panelIA) {
    console.error(
      `❌ [VariUs IA]: Sub-chasis no localizado para ID: ${suscriptorId}`,
    );
    return;
  }

  if (!panelIA.classList.contains("hidden")) {
    panelIA.classList.add("hidden");
    console.log(`⚪ [VariUs UI]: Sub-chasis ${suscriptorId} replegado.`);
    return;
  }

  panelIA.classList.remove("hidden");

  const cacheKey = `varius_ia_perfil_${suscriptorId}`;
  const cacheData = localStorage.getItem(cacheKey);
  const TIEMPO_EXPIRACION = 24 * 60 * 60 * 1000;

  if (cacheData) {
    try {
      const cacheParseado = JSON.parse(cacheData);
      if (Date.now() - cacheParseado.timestamp < TIEMPO_EXPIRACION) {
        console.log(
          `⚡ [VariUs IA]: Caché detectado para ID: ${suscriptorId}.`,
        );
        window.inyectarDatosCromaticosTarjeta(
          cacheParseado.data,
          txtSalud,
          txtEstrategia,
          panelIA,
        );
        if (loaderIA) loaderIA.classList.add("hidden");
        return;
      }
    } catch (e) {
      localStorage.removeItem(cacheKey);
    }
  }

  if (loaderIA) loaderIA.classList.remove("hidden");

  if (txtSalud) {
    txtSalud.innerHTML = `
        <span class="inline-block w-1.5 h-1.5 rounded-full bg-blue-500 animate-ping"></span>
        <span class="text-[8.5px] font-black text-blue-600 uppercase tracking-wider animate-pulse">Analizando...</span>
    `;
  }
  if (txtEstrategia) {
    txtEstrategia.innerText = "CALCULANDO...";
    txtEstrategia.className =
      "text-[8.5px] font-bold text-slate-400 animate-pulse truncate uppercase block text-center w-full";
  }

  const tarjeta = panelIA.closest(".w-full, .tarjeta-suscriptor");
  const nombre = tarjeta
    ? tarjeta.querySelector("h4")?.innerText.trim()
    : "SUSCRIPTOR VIP";
  const email = tarjeta
    ? tarjeta.querySelector("p.font-mono")?.innerText.trim()
    : "Sin email";
  const status = tarjeta
    ? tarjeta.querySelector("span.rounded-full")?.innerText.trim().toUpperCase()
    : "ACTIVO";

  let interesesArray = [];
  if (tarjeta) {
    const badges = tarjeta.querySelectorAll(".inline-flex.items-center.gap-1");
    interesesArray = Array.from(badges).map((b) => b.innerText.trim());
  }
  if (interesesArray.length === 0) interesesArray = ["General"];

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${window.VARIUS_IA_CONFIG.MODELO}:generateContent?key=${window.VARIUS_IA_CONFIG.API_KEY}`;

  async function dispararEscanerConReintento(
    intentosRestantes = 2,
    retraso = 1200,
  ) {
    const promptPerfil = `Eres el analista de Business Intelligence de la plataforma comercial "VariUs".
Analiza de forma aislada el comportamiento y perfil del siguiente cliente/suscriptor:
- Nombre: ${nombre}
- Email: ${email}
- Estado del Cliente: ${status}
- Intereses Registrados: [${interesesArray.join(", ")}]

Responde MANDATORIAMENTE con un único objeto JSON plano y válido (sin formato markdown, sin explicaciones) con estas 3 llaves exactas:
{
  "score": "Número entero del 1 al 100 basado en su salud comercial",
  "radar": "Establece el nivel de riesgo de baja eligiendo estrictamente una de estas opciones: BAJO, MEDIO o ALTO",
  "sugerencia": "Recomendación corta de producto o acción ganadora de máximo 4 palabras basada en sus intereses"
}`;

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptPerfil }] }],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 400,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!response.ok) {
      if (
        (response.status === 503 || response.status === 429) &&
        intentosRestantes > 0
      ) {
        await new Promise((resolve) => setTimeout(resolve, retraso));
        return dispararEscanerConReintento(intentosRestantes - 1, retraso * 2);
      }
      throw new Error(`HTTP ${response.status}`);
    }
    return response.json();
  }

  try {
    const data = await dispararEscanerConReintento();

    if (!data.candidates || !data.candidates[0]?.content?.parts?.[0]?.text) {
      throw new Error("Respuesta de API corrupta");
    }

    let textoRespuesta = data.candidates[0].content.parts[0].text
      .trim()
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();

    const resultado = JSON.parse(textoRespuesta);

    localStorage.setItem(
      cacheKey,
      JSON.stringify({
        timestamp: Date.now(),
        data: resultado,
      }),
    );

    window.inyectarDatosCromaticosTarjeta(
      resultado,
      txtSalud,
      txtEstrategia,
      panelIA,
    );
  } catch (error) {
    console.error(
      `❌ [VariUs IA - Perfil]: Fallo en acople de tarjeta ${suscriptorId}:`,
      error,
    );

    if (txtSalud) {
      txtSalud.innerHTML = `
          <span class="inline-block w-1.5 h-1.5 rounded-full bg-amber-500"></span>
          <span class="text-[10px] font-black text-amber-700 uppercase tracking-tight">Offline: 75%</span>
      `;
    }
    if (txtEstrategia) {
      txtEstrategia.innerText = `OFERTA ${interesesArray[0].toUpperCase()}`;
      txtEstrategia.className =
        "text-[8.5px] font-black px-2 py-0.5 rounded-md border bg-amber-500/10 text-amber-800 border-amber-500/20 mt-0.5 truncate uppercase tracking-tight block text-center w-full";
    }
  } finally {
    if (loaderIA) loaderIA.classList.add("hidden");
  }
};

window.inyectarDatosCromaticosTarjeta = function (
  resultado,
  txtSalud,
  txtEstrategia,
  panelIA,
) {
  let colorRadarClass =
    "bg-emerald-500/10 text-emerald-800 border-emerald-500/30";
  let ledRadar = "bg-emerald-500";
  const riesgo = String(resultado.radar || "BAJO").toUpperCase();

  if (riesgo === "ALTO") {
    colorRadarClass =
      "bg-rose-500/10 text-rose-800 border-rose-500/30 animate-pulse";
    ledRadar = "bg-rose-500 shadow-sm shadow-rose-500";
  } else if (riesgo === "MEDIO") {
    colorRadarClass = "bg-amber-500/10 text-amber-800 border-amber-500/30";
    ledRadar = "bg-amber-500";
  }

  if (txtSalud) {
    txtSalud.innerHTML = `
        <span class="inline-block w-1.5 h-1.5 rounded-full ${ledRadar}"></span>
        <span class="text-[10px] font-black text-slate-800 tracking-tight uppercase">Fiel: ${resultado.score}%</span>
    `;
  }

  if (txtEstrategia) {
    txtEstrategia.innerText = resultado.sugerencia || "ENVIAR BOLETÍN";
    txtEstrategia.className = `text-[8.5px] font-black px-2 py-0.5 rounded-md border ${colorRadarClass} mt-0.5 truncate uppercase tracking-tight block text-center w-full`;
    txtEstrategia.title = resultado.sugerencia;
  }

  if (panelIA) {
    panelIA.dataset.radarRiesgo = riesgo;
  }
};

window.ejecutarFiltroAutomaticoIA = async function () {
  const inputPrompt = document.getElementById("promptFiltroMasivoIA");
  const btnFiltro = document.getElementById("btn-ejecutar-filtro-ia");
  const badgeLila = document.getElementById("ia-contador-badge-lila");
  const ordenTexto = inputPrompt?.value.trim();

  if (badgeLila) {
    badgeLila.innerText = "0";
    badgeLila.className =
      "bg-slate-900 text-slate-500 border border-slate-800 font-extrabold text-[8px] tracking-wide px-1.5 py-0.5 rounded-md uppercase min-w-[18px] text-center shadow-sm opacity-60 transition-all duration-200";
  }

  if (!ordenTexto) {
    alert("⚠️ [VariUs IA]: Escribe una orden de selección primero, colega.");
    return;
  }

  const GEMINI_API_KEY =
    "AQ.Ab8RN6Lsj4gGu4_ONSGRyEROj27Q3MyeWw-7oRJTbXeHDTJdkQ";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;
  let criterios = null;

  const limpiarTextoAbsoluto = (str) => {
    if (!str) return "";
    return String(str)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  };

  const sinonimosInteres = {
    skincare: ["skincare", "piel", "facial", "hidratacion", "serum"],
    piel: ["piel", "skincare", "facial", "hidratacion"],
    capilar: ["capilar", "cabello", "anticaida", "shampoo", "keratina"],
    cabello: ["cabello", "capilar", "anticaida", "shampoo"],
    maquillaje: ["maquillaje", "cosmetico", "cosmetica", "labial", "rubor"],
    cosmetico: ["cosmetico", "cosmetica", "maquillaje"],
    "higiene bucal": ["higiene bucal", "bucal", "dental", "dientes"],
    bucal: ["bucal", "higiene bucal", "dental", "dientes"],
    tecnologia: ["tecnologia", "electron", "celular", "gadget"],
  };

  const sinonimosRegion = {
    carabobo: [
      "carabobo",
      "valencia",
      "naguanagua",
      "san diego",
      "guacara",
      "puerto cabello",
    ],
    zulia: ["zulia", "maracaibo", "san francisco", "cabimas"],
    "distrito capital": ["distrito capital", "caracas", "ccs"],
    caracas: ["caracas", "distrito capital", "ccs"],
    miranda: [
      "miranda",
      "los teques",
      "guarenas",
      "guatire",
      "baruta",
      "chacao",
      "petare",
    ],
    aragua: ["aragua", "maracay", "turmero", "la victoria"],
    lara: ["lara", "barquisimeto", "cabudare"],
    bolivar: ["bolivar", "puerto ordaz", "ciudad guayana", "san felix"],
    falcon: ["falcon", "coro", "punto fijo"],
    anzoategui: [
      "anzoategui",
      "barcelona",
      "puerto la cruz",
      "lecheria",
      "el tigre",
    ],
    tachira: ["tachira", "san cristobal"],
    merida: ["merida"],
    monagas: ["monagas", "maturin"],
    "nueva esparta": ["nueva esparta", "margarita", "porlamar"],
    portuguesa: ["portuguesa", "acarigua"],
    trujillo: ["trujillo", "valera"],
    yaracuy: ["yaracuy", "san felipe"],
    vargas: ["vargas", "la guaira", "macuto"],
    "la guaira": ["la guaira", "vargas"],
  };

  try {
    if (btnFiltro) {
      btnFiltro.disabled = true;
      btnFiltro.innerHTML = `<i class="fa-solid fa-circle-notch animate-spin text-[8px]"></i> Procesando...`;
    }

    const promptEstrategico = `Eres el traductor relacional de VariUs Online.
        Mapea la orden libre del usuario: "${ordenTexto}".
        Devuelve un único objeto JSON plano y válido con esta estructura exacta (sin markdown, sin prosa):
        {
        "interes": "Primer interés o categoría principal en minúsculas si se menciona, sino \\"\\"",
        "intereses": ["Lista de TODOS los intereses o categorías mencionados en minúsculas, ej: ['capilar', 'skincare']. Si no hay, dejar array vacío []"],
        "regiones": ["Lista de TODOS los estados o ciudades mencionados en minúsculas, ej: ['carabobo', 'zulia']. Si no menciona, dejar array vacío []"],
        "sexo": "Coloca 'femenino' si pide mujeres/femenino, 'masculino' si pide hombres/masculino, sino \\"\\"",
        "edad_operador": "Elige estrictamente: 'IGUAL', 'MAYOR', 'MENOR', 'ENTRE', 'TODOS'",
        "edad_valor": 0,
        "edad_min": 0,
        "edad_max": 0,
        "sin_telefono": true o false (Coloca true SOLO si el usuario pide explícitamente los que NO tienen teléfono o celular, sino false)
        }`;

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptEstrategico }] }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!response.ok) {
      criterios = ejecutarParacaidasLectorLocal(ordenTexto);
    } else {
      const data = await response.json();
      let txtJson = data.candidates[0].content.parts[0].text.trim();
      txtJson = txtJson
        .replace(/```json/g, "")
        .replace(/```/g, "")
        .trim();
      const parsed = JSON.parse(txtJson);

      const opSanitizado = [
        "IGUAL",
        "MAYOR",
        "MENOR",
        "ENTRE",
        "TODOS",
      ].includes(parsed.edad_operador)
        ? parsed.edad_operador
        : "TODOS";

      let minSanitizado = parseInt(parsed.edad_min, 10) || 0;
      let maxSanitizado = parseInt(parsed.edad_max, 10) || 0;
      const valSanitizado = parseInt(parsed.edad_valor, 10) || 0;

      if (opSanitizado === "ENTRE") {
        if (!minSanitizado && valSanitizado) minSanitizado = valSanitizado;
        if (
          minSanitizado > 0 &&
          maxSanitizado > 0 &&
          minSanitizado > maxSanitizado
        ) {
          const tmp = minSanitizado;
          minSanitizado = maxSanitizado;
          maxSanitizado = tmp;
        }
      }

      const interesesParsed = Array.isArray(parsed.intereses)
        ? parsed.intereses.map((i) => String(i || "").trim()).filter(Boolean)
        : [];
      const interesSimple =
        typeof parsed.interes === "string" ? parsed.interes.trim() : "";

      if (interesSimple && !interesesParsed.includes(interesSimple)) {
        interesesParsed.unshift(interesSimple);
      }

      // 🛡️ VALOR AGREGADO 1: Sanitización estricta post-parseo para evitar fallos por nulos
      criterios = {
        interes: interesSimple || interesesParsed[0] || "",
        intereses: interesesParsed,
        regiones: Array.isArray(parsed.regiones) ? parsed.regiones : [],
        sexo: typeof parsed.sexo === "string" ? parsed.sexo : "",
        edad_operador: opSanitizado,
        edad_valor: valSanitizado,
        edad_min: minSanitizado,
        edad_max: maxSanitizado,
        sin_telefono: Boolean(parsed.sin_telefono),
      };
    }
  } catch (err) {
    criterios = ejecutarParacaidasLectorLocal(ordenTexto);
  }

  if (!criterios) {
    if (btnFiltro) {
      btnFiltro.disabled = false;
      btnFiltro.innerHTML = `<i class="fa-solid fa-bolt text-[8px]"></i> Auto-Marcar`;
    }
    return;
  }

  // Respaldo de emergencia si Gemini dejó algún campo vacío o incompleto
  const respaldoLocal =
    typeof ejecutarParacaidasLectorLocal === "function"
      ? ejecutarParacaidasLectorLocal(ordenTexto)
      : null;

  if (respaldoLocal) {
    if (
      Array.isArray(respaldoLocal.intereses) &&
      respaldoLocal.intereses.length > 0
    ) {
      criterios.intereses = Array.isArray(criterios.intereses)
        ? criterios.intereses
        : [];
      respaldoLocal.intereses.forEach((item) => {
        if (!criterios.intereses.includes(item)) {
          criterios.intereses.push(item);
        }
      });
    }
    if (
      !criterios.interes &&
      (respaldoLocal.interes || criterios.intereses?.[0])
    ) {
      criterios.interes = respaldoLocal.interes || criterios.intereses[0] || "";
    }
    if (
      (!criterios.regiones || criterios.regiones.length === 0) &&
      respaldoLocal.regiones?.length > 0
    ) {
      criterios.regiones = respaldoLocal.regiones;
    }
    if (!criterios.sexo && respaldoLocal.sexo) {
      criterios.sexo = respaldoLocal.sexo;
    }
    if (
      (!criterios.edad_operador || criterios.edad_operador === "TODOS") &&
      respaldoLocal.edad_operador !== "TODOS"
    ) {
      criterios.edad_operador = respaldoLocal.edad_operador;
      criterios.edad_valor = respaldoLocal.edad_valor;
      criterios.edad_min = respaldoLocal.edad_min || 0;
      criterios.edad_max = respaldoLocal.edad_max || 0;
    }
    if (!criterios.sin_telefono && respaldoLocal.sin_telefono) {
      criterios.sin_telefono = true;
    }
  }

  const todosLosCheckboxes = document.querySelectorAll(
    ".checkbox-suscriptor-vip, .checkbox-cliente-lead, .dynamic-subscriber-checkbox",
  );

  let contadorMarcadosVIP = 0;
  let contadorMarcadosLeads = 0;

  // Limpiar selecciones previas y remover efectos visuales anteriores
  todosLosCheckboxes.forEach((cb) => {
    cb.checked = false;
    const tarjeta = cb.closest(
      ".w-full, .tarjeta-suscriptor, div[class*='rounded-']",
    );
    if (tarjeta) {
      tarjeta.classList.remove(
        "ring-2",
        "ring-purple-500",
        "scale-[1.02]",
        "shadow-lg",
      );
    }
  });

  const ordenLimpia = limpiarTextoAbsoluto(ordenTexto);
  const detectarIntencionCompras = (textoLimpioPrompt, parsedObj) => {
    const pideMasCompras =
      Boolean(parsedObj?.ordenar_por_compras) ||
      /\b(mas compras|mayor compra|mayores compras|compraron mas|hayan comprado mas|mas productos|comprado mas productos|mas pedidos|mas ordenes|top compras|clientes con mas)\b/.test(
        textoLimpioPrompt,
      );

    const sinInteres =
      Boolean(parsedObj?.ignorar_interes_en_compras) ||
      /\b(sin importar la categoria|sin importar el interes|sin importar categorias|sin importar intereses|cualquier categoria|cualquier interes|todas las categorias|todos los intereses)\b/.test(
        textoLimpioPrompt,
      );

    let topN = parseInt(parsedObj?.top_compras, 10) || 0;
    if (!topN && pideMasCompras) {
      const mTop = textoLimpioPrompt.match(
        /\b(?:top|primeros?|los)\s+(\d{1,2})\s+(?:clientes?|compradores?|suscriptores?|leads?)?\s*(?:con\s+mas)?/,
      );
      if (mTop && mTop[1]) {
        topN = parseInt(mTop[1], 10) || 0;
      }
    }

    return {
      pideMasCompras,
      sinInteres,
      topN,
    };
  };

  const intencionCompras = detectarIntencionCompras(ordenLimpia, criterios);

  if (intencionCompras.sinInteres) {
    criterios.interes = "";
    criterios.intereses = [];
  }

  const extraerCantidadProductosTarjeta = (tarjetaEl, textoLimpio) => {
    // 1) Badge específico con title="Total productos comprados" -> ej. "4 🛒"
    const badgeTotalProd = tarjetaEl.querySelector?.(
      '[title*="Total productos comprados"]',
    );
    if (badgeTotalProd) {
      const matchBadge = limpiarTextoAbsoluto(
        badgeTotalProd.textContent || "",
      ).match(/\b(\d{1,4})\b/);
      if (matchBadge && matchBadge[1]) {
        return parseInt(matchBadge[1], 10) || 0;
      }
    }

    // 2) Patrón directo en texto tipo "4 🛒" o "4 productos"
    const mEmoji = textoLimpio.match(
      /\b(\d{1,4})\s*(?:🛒|productos?|items?)\b/,
    );
    if (mEmoji && mEmoji[1]) {
      return parseInt(mEmoji[1], 10) || 0;
    }

    // 3) Si es tarjeta de compra pero no se leyó número, devolver 0 (o 1 si menciona compra genérica)
    if (/\b(ultima compra|ver pedido|compras)\b/.test(textoLimpio)) {
      return 1;
    }

    return 0;
  };

  const calcularScoreComprasTarjeta = (
    tarjetaEl,
    textoLimpio,
    listaInteresesActivos,
  ) => {
    const cantidadProductos = extraerCantidadProductosTarjeta(
      tarjetaEl,
      textoLimpio,
    );

    if (
      Array.isArray(listaInteresesActivos) &&
      listaInteresesActivos.length > 0
    ) {
      const palabrasRelleno = new Set([
        "para",
        "con",
        "los",
        "las",
        "del",
        "por",
        "y",
        "o",
        "en",
        "de",
        "interes",
        "categoria",
        "productos",
        "producto",
        "piel",
      ]);

      let coincideCategoria = false;
      listaInteresesActivos.forEach((itemInteres) => {
        const base = limpiarTextoAbsoluto(itemInteres);
        if (!base) return;
        const terminos = [
          base,
          ...(sinonimosInteres[base] || []),
          ...base
            .split(/\s+/)
            .filter((p) => p.length >= 3 && !palabrasRelleno.has(p)),
        ]
          .map(limpiarTextoAbsoluto)
          .filter(Boolean);

        if (terminos.some((term) => textoLimpio.includes(term))) {
          coincideCategoria = true;
        }
      });

      if (!coincideCategoria) return 0;
      // Prioriza la cantidad real de productos comprados en esa categoría
      return cantidadProductos > 0 ? cantidadProductos : 1;
    }

    return cantidadProductos;
  };

  const extraerTextoCompletoTarjeta = (el) => {
    const parts = [
      el.innerText || "",
      el.textContent || "",
      el.getAttribute?.("data-region") || "",
      el.getAttribute?.("data-interes") || "",
      el.getAttribute?.("data-categoria") || "",
      el.getAttribute?.("data-edad") || "",
      el.getAttribute?.("data-sexo") || "",
    ];
    el.querySelectorAll?.(
      "[title], [data-region], [data-interes], [data-categoria]",
    ).forEach((node) => {
      if (node.title) parts.push(node.title);
      if (node.dataset?.region) parts.push(node.dataset.region);
      if (node.dataset?.interes) parts.push(node.dataset.interes);
      if (node.dataset?.categoria) parts.push(node.dataset.categoria);
    });
    return limpiarTextoAbsoluto(parts.join(" "));
  };

  const extraerEdadTarjeta = (textoLimpio) => {
    // 1) "edad: 34" o "edad 34"
    let m = textoLimpio.match(/\bedad\s*:?\s*(\d{1,2})\b/);
    if (m && m[1]) return parseInt(m[1], 10);

    // 2) "34 anos" o "34 ano"
    m = textoLimpio.match(/\b(\d{1,2})\s*(?:anos|ano)\b/);
    if (m && m[1]) return parseInt(m[1], 10);

    // 3) Número aislado de 2 dígitos plausible para edad (15..99) evitando teléfonos/fechas/IDs
    const candidatos = [...textoLimpio.matchAll(/\b([1-9]\d)\b/g)]
      .map((x) => parseInt(x[1], 10))
      .filter((n) => n >= 15 && n <= 99);

    return candidatos.length > 0 ? candidatos[0] : 0;
  };

  let descartadasPorFiltro = {
    baja: 0,
    region: 0,
    telefono: 0,
    sexo: 0,
    edad: 0,
    interes: 0,
  };

  todosLosCheckboxes.forEach((cb) => {
    try {
      const tarjetaRaiz = cb.closest(
        ".w-full, .tarjeta-suscriptor, div[class*='rounded-']",
      );
      if (!tarjetaRaiz) return;

      const textoTarjetaLimpio = extraerTextoCompletoTarjeta(tarjetaRaiz);
      if (!textoTarjetaLimpio) return;

      // Solo descartar si explícitamente dice "estado: baja" o "baja" sin ser lead/compra ni activo
      const esLeadOCompra =
        /\b(origen|lead|leads|compra|compras|pedido|pedidos)\b/.test(
          textoTarjetaLimpio,
        );
      const esBajaExplicita =
        /\b(estado\s*:?\s*baja|dado de baja|baja)\b/.test(textoTarjetaLimpio) &&
        !/\bactivo\b/.test(textoTarjetaLimpio) &&
        !esLeadOCompra;

      if (esBajaExplicita) {
        descartadasPorFiltro.baja++;
        return;
      }

      // 1. Región (soporta múltiples regiones/ciudades con lógica OR)
      let matchRegion = true;
      if (criterios.regiones && criterios.regiones.length > 0) {
        matchRegion = criterios.regiones.some((reg) => {
          const regLimpia = limpiarTextoAbsoluto(reg);
          if (!regLimpia) return false;
          const candidatosRegion = sinonimosRegion[regLimpia] || [regLimpia];
          return candidatosRegion.some((cand) =>
            textoTarjetaLimpio.includes(limpiarTextoAbsoluto(cand)),
          );
        });
      }
      if (!matchRegion) {
        descartadasPorFiltro.region++;
        return;
      }

      // 2. Teléfono
      let matchTelefono = true;
      if (criterios.sin_telefono === true) {
        matchTelefono = /\b(sin telefono|no tiene telefono|sin celular)\b/.test(
          textoTarjetaLimpio,
        );
      } else if (
        /\b(con telefono|tiene telefono|con celular)\b/.test(ordenLimpia)
      ) {
        matchTelefono =
          !/\b(sin telefono|no tiene telefono|sin celular)\b/.test(
            textoTarjetaLimpio,
          );
      }
      if (!matchTelefono) {
        descartadasPorFiltro.telefono++;
        return;
      }

      // 3. Sexo
      let matchSexo = true;
      if (criterios.sexo && criterios.sexo !== "") {
        const cSexo = limpiarTextoAbsoluto(criterios.sexo);
        if (["femenino", "mujer", "mujeres", "f"].includes(cSexo)) {
          matchSexo =
            /\bm\s*f\s*:?\s*f\b/.test(textoTarjetaLimpio) ||
            /\bsexo\s*:?\s*f(emenino)?\b/.test(textoTarjetaLimpio) ||
            /\b(femenino|mujer|mujeres)\b/.test(textoTarjetaLimpio);
        } else if (["masculino", "hombre", "hombres", "m"].includes(cSexo)) {
          matchSexo =
            /\bm\s*f\s*:?\s*m\b/.test(textoTarjetaLimpio) ||
            /\bsexo\s*:?\s*m(asculino)?\b/.test(textoTarjetaLimpio) ||
            /\b(masculino|hombre|hombres)\b/.test(textoTarjetaLimpio);
        }
      }
      if (!matchSexo) {
        descartadasPorFiltro.sexo++;
        return;
      }

      // 4. Edad (soporta IGUAL, MAYOR, MENOR y ENTRE inclusive)
      let matchEdad = true;
      if (criterios.edad_operador && criterios.edad_operador !== "TODOS") {
        const edadCard = extraerEdadTarjeta(textoTarjetaLimpio);
        const val = parseInt(criterios.edad_valor, 10) || 0;
        const minEd = parseInt(criterios.edad_min, 10) || 0;
        const maxEd = parseInt(criterios.edad_max, 10) || 0;
        const op = criterios.edad_operador;

        if (edadCard <= 0) {
          matchEdad = false;
        } else if (op === "ENTRE") {
          const limiteInferior = minEd > 0 ? minEd : val;
          const limiteSuperior = maxEd > 0 ? maxEd : limiteInferior;
          matchEdad =
            limiteInferior > 0 &&
            edadCard >= limiteInferior &&
            edadCard <= limiteSuperior;
        } else if (op === "MAYOR") {
          matchEdad = edadCard > val;
        } else if (op === "MENOR") {
          matchEdad = edadCard < val;
        } else if (op === "IGUAL") {
          matchEdad = edadCard === val;
        }
      }
      if (!matchEdad) {
        descartadasPorFiltro.edad++;
        return;
      }

      // 5. Intereses / Categorías (soporta múltiples con lógica OR)
      let matchInteres = true;
      const listaIntereses =
        Array.isArray(criterios.intereses) && criterios.intereses.length > 0
          ? criterios.intereses
          : criterios.interes
            ? [criterios.interes]
            : [];

      if (listaIntereses.length > 0) {
        const palabrasRelleno = new Set([
          "para",
          "con",
          "los",
          "las",
          "del",
          "por",
          "y",
          "o",
          "en",
          "de",
          "interes",
          "categoria",
        ]);

        matchInteres = listaIntereses.some((itemInteres) => {
          const base = limpiarTextoAbsoluto(itemInteres);
          if (!base) return false;

          const terminos = [
            base,
            ...(sinonimosInteres[base] || []),
            ...base
              .split(/\s+/)
              .filter((p) => p.length >= 4 && !palabrasRelleno.has(p)),
          ]
            .map(limpiarTextoAbsoluto)
            .filter(Boolean);

          return terminos.some((termino) =>
            textoTarjetaLimpio.includes(termino),
          );
        });
      }
      if (!matchInteres) {
        descartadasPorFiltro.interes++;
        return;
      }

      // Match completo
      cb.checked = true;
      tarjetaRaiz.classList.add(
        "ring-2",
        "ring-purple-500",
        "scale-[1.02]",
        "shadow-lg",
        "transition-all",
        "duration-300",
      );

      if (cb.classList.contains("checkbox-suscriptor-vip")) {
        contadorMarcadosVIP++;
      } else {
        contadorMarcadosLeads++;
      }
    } catch (e) {
      console.warn("Aviso de control al escanear tarjeta:", e);
    }
  });

  if (intencionCompras.pideMasCompras || intencionCompras.topN > 0) {
    const listaInteresesActivos =
      Array.isArray(criterios.intereses) && criterios.intereses.length > 0
        ? criterios.intereses
        : criterios.interes
          ? [criterios.interes]
          : [];

    const marcadasConScore = Array.from(todosLosCheckboxes)
      .filter((cb) => cb.checked)
      .map((cb) => {
        const tarjetaRaiz = cb.closest(
          ".w-full, .tarjeta-suscriptor, div[class*='rounded-']",
        );
        const textoLimpio = tarjetaRaiz
          ? extraerTextoCompletoTarjeta(tarjetaRaiz)
          : "";
        const score = tarjetaRaiz
          ? calcularScoreComprasTarjeta(
              tarjetaRaiz,
              textoLimpio,
              listaInteresesActivos,
            )
          : 0;
        return { cb, tarjetaRaiz, score };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score);

    const seleccionadasFinales =
      intencionCompras.topN > 0
        ? marcadasConScore.slice(0, intencionCompras.topN)
        : marcadasConScore;

    const setFinal = new Set(seleccionadasFinales.map((x) => x.cb));
    contadorMarcadosVIP = 0;
    contadorMarcadosLeads = 0;

    todosLosCheckboxes.forEach((cb) => {
      const debeQuedar = setFinal.has(cb);
      cb.checked = debeQuedar;
      const tarjetaRaiz = cb.closest(
        ".w-full, .tarjeta-suscriptor, div[class*='rounded-']",
      );
      if (tarjetaRaiz) {
        tarjetaRaiz.classList.toggle("ring-2", debeQuedar);
        tarjetaRaiz.classList.toggle("ring-purple-500", debeQuedar);
        tarjetaRaiz.classList.toggle("scale-[1.02]", debeQuedar);
        tarjetaRaiz.classList.toggle("shadow-lg", debeQuedar);
      }
      if (debeQuedar) {
        if (cb.classList.contains("checkbox-suscriptor-vip")) {
          contadorMarcadosVIP++;
        } else {
          contadorMarcadosLeads++;
        }
      }
    });
  }

  console.log("🧪 [VariUs IA - Descarte por criterio]:", descartadasPorFiltro);

  const totalMarcadosGeneral = contadorMarcadosVIP + contadorMarcadosLeads;
  console.log(
    `📊 [Telemetría IA]: Marcados con éxito -> VIP: ${contadorMarcadosVIP} | Leads: ${contadorMarcadosLeads} | Total: ${totalMarcadosGeneral}`,
  );

  if (typeof window.actualizarContadorDesmarcar === "function") {
    window.actualizarContadorDesmarcar();
  }

  if (badgeLila) {
    badgeLila.innerText = totalMarcadosGeneral;
    if (totalMarcadosGeneral > 0) {
      badgeLila.className =
        "bg-purple-600 text-white border border-purple-500 font-extrabold text-[8px] tracking-wide px-1.5 py-0.5 rounded-md uppercase min-w-[18px] text-center shadow-md scale-105 transition-all duration-200 animate-pulse";
    } else {
      badgeLila.className =
        "bg-slate-900 text-slate-500 border border-slate-800 font-extrabold text-[8px] tracking-wide px-1.5 py-0.5 rounded-md uppercase min-w-[18px] text-center shadow-sm opacity-60 transition-all duration-200";
    }
  }
  if (inputPrompt) inputPrompt.value = "";
  if (btnFiltro) {
    btnFiltro.disabled = false;
    btnFiltro.innerHTML = `<i class="fa-solid fa-bolt text-[8px]"></i> Auto-Marcar`;
  }
};

function ejecutarParacaidasLectorLocal(promptTexto) {
  const normalizar = (str) => {
    if (!str) return "";
    return String(str)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  };

  const txtLimpio = normalizar(promptTexto);
  const txtSinPuntuacion = txtLimpio
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const txtConBordes = ` ${txtSinPuntuacion} `;

  const obj = {
    interes: "",
    intereses: [],
    regiones: [],
    sexo: "",
    edad_operador: "TODOS",
    edad_valor: 0,
    edad_min: 0,
    edad_max: 0,
    sin_telefono: false,
  };

  // 1. Sexo (palabras completas y marcadores M/F o sexo)
  if (
    /\b(hombre|hombres|masculino|varon|varones)\b/.test(txtConBordes) ||
    /\b(m\/f:\s*m|sexo:\s*m|m)\b/.test(txtConBordes)
  ) {
    obj.sexo = "masculino";
  } else if (
    /\b(mujer|mujeres|femenino|femenina)\b/.test(txtConBordes) ||
    /\b(m\/f:\s*f|sexo:\s*f|f)\b/.test(txtConBordes)
  ) {
    obj.sexo = "femenino";
  }

  // 2. Regiones (desde #v-edit-region o respaldo estático + ciudades clave)
  const agregarRegionUnica = (regionNombre) => {
    const limp = normalizar(regionNombre);
    if (limp && !obj.regiones.includes(limp)) {
      obj.regiones.push(limp);
    }
  };

  try {
    const selectRegionElement = document.getElementById("v-edit-region");
    let listaEstados = [];

    if (selectRegionElement && selectRegionElement.options.length > 0) {
      listaEstados = Array.from(selectRegionElement.options).map(
        (opt) => opt.value,
      );
    } else {
      listaEstados = [
        "Distrito Capital",
        "Zulia",
        "Carabobo",
        "Lara",
        "Aragua",
        "Anzoátegui",
        "Bolívar",
        "Falcón",
        "Monagas",
        "Mérida",
        "Nueva Esparta",
        "Portuguesa",
        "Táchira",
        "Trujillo",
        "Yaracuy",
      ];
    }

    listaEstados.forEach((estado) => {
      const estadoNormalizado = normalizar(estado);
      if (
        estadoNormalizado &&
        txtConBordes.includes(` ${estadoNormalizado} `)
      ) {
        agregarRegionUnica(estado);
      }
    });
  } catch (errDOM) {
    console.warn(
      "VariUs Online: Utilizando array estático de respaldo para regiones.",
    );
  }

  // Ciudades/zonas frecuentes que apuntan a su región
  const mapaCiudadesARegion = {
    valencia: "carabobo",
    naguanagua: "carabobo",
    "san diego": "carabobo",
    guacara: "carabobo",
    "puerto cabello": "carabobo",
    maracaibo: "zulia",
    "san francisco": "zulia",
    cabimas: "zulia",
    caracas: "distrito capital",
    ccs: "distrito capital",
    "los teques": "miranda",
    guarenas: "miranda",
    guatire: "miranda",
    baruta: "miranda",
    chacao: "miranda",
    petare: "miranda",
    maracay: "aragua",
    turmero: "aragua",
    "la victoria": "aragua",
    barquisimeto: "lara",
    cabudare: "lara",
    "puerto ordaz": "bolivar",
    "ciudad guayana": "bolivar",
    "san felix": "bolivar",
    coro: "falcon",
    "punto fijo": "falcon",
    barcelona: "anzoategui",
    "puerto la cruz": "anzoategui",
    lecheria: "anzoategui",
    "el tigre": "anzoategui",
    "san cristobal": "tachira",
    porlamar: "nueva esparta",
    margarita: "nueva esparta",
    acarigua: "portuguesa",
    valera: "trujillo",
    "san felipe": "yaracuy",
    "la guaira": "vargas",
  };

  Object.entries(mapaCiudadesARegion).forEach(([ciudad, regionOficial]) => {
    const ciudadNorm = normalizar(ciudad);
    if (ciudadNorm && txtConBordes.includes(` ${ciudadNorm} `)) {
      agregarRegionUnica(regionOficial);
    }
  });

  // 3. Intereses / categorías frecuentes (acumula múltiples coincidencias)
  const reglasInteres = [
    {
      clave: "capilar",
      patrones: ["capilar", "cabello", "anticaida", "shampoo", "keratina"],
    },
    {
      clave: "skincare",
      patrones: ["skincare", "piel", "facial", "hidratacion", "serum"],
    },
    {
      clave: "maquillaje",
      patrones: ["maquillaje", "cosmetico", "cosmetica", "labial", "rubor"],
    },
    {
      clave: "higiene bucal",
      patrones: ["higiene bucal", "bucal", "dental", "dientes"],
    },
    {
      clave: "tecnologia",
      patrones: ["tecnologia", "electron", "celular", "gadget"],
    },
  ];

  for (const regla of reglasInteres) {
    const coincide = regla.patrones.some((p) =>
      txtConBordes.includes(normalizar(p)),
    );
    if (coincide && !obj.intereses.includes(regla.clave)) {
      obj.intereses.push(regla.clave);
    }
  }
  obj.interes = obj.intereses[0] || "";

  // 4. Teléfono ausente
  if (
    /\b(sin telefono|no tiene telefono|sin celular|sin whatsapp|sin numero)\b/.test(
      txtConBordes,
    )
  ) {
    obj.sin_telefono = true;
  }

  // 5. Edad (evita tomar números largos como teléfonos o IDs)
  const matchRango = txtConBordes.match(
    /\b(?:entre(?:\s+las\s+edades\s+de|\s+edad(?:es)?(?:\s+de)?)?|\bde)\s+(\d{1,2})\s+(?:y|a|hasta|-)\s+(\d{1,2})\b/,
  );

  if (matchRango && matchRango[1] && matchRango[2]) {
    let minEdad = parseInt(matchRango[1], 10);
    let maxEdad = parseInt(matchRango[2], 10);
    if (minEdad > 0 && maxEdad > 0 && minEdad <= 110 && maxEdad <= 110) {
      if (minEdad > maxEdad) {
        const tmp = minEdad;
        minEdad = maxEdad;
        maxEdad = tmp;
      }
      obj.edad_operador = "ENTRE";
      obj.edad_min = minEdad;
      obj.edad_max = maxEdad;
      obj.edad_valor = minEdad;
    }
  } else {
    const matchEdad = txtConBordes.match(/\b(\d{1,2})\b/);
    if (matchEdad && matchEdad[1]) {
      const valorEdad = parseInt(matchEdad[1], 10);
      if (valorEdad > 0 && valorEdad <= 110) {
        obj.edad_valor = valorEdad;
        if (
          txtConBordes.includes(" mayor") ||
          txtConBordes.includes(" mayores") ||
          txtConBordes.includes(" mas de") ||
          txtConBordes.includes(" arriba de") ||
          txtLimpio.includes(" >")
        ) {
          obj.edad_operador = "MAYOR";
        } else if (
          txtConBordes.includes(" menor") ||
          txtConBordes.includes(" menores") ||
          txtConBordes.includes(" menos de") ||
          txtConBordes.includes(" debajo de") ||
          txtLimpio.includes(" <")
        ) {
          obj.edad_operador = "MENOR";
        } else if (
          txtConBordes.includes(" edad") ||
          txtConBordes.includes(" anos") ||
          txtConBordes.includes(" ano") ||
          txtConBordes.includes(" igual") ||
          txtConBordes.includes(" de ") ||
          txtLimpio.includes(" =")
        ) {
          obj.edad_operador = "IGUAL";
        }
      }
    }
  }

  return obj;
}

window.desmarcarCoincidenciasFiltroIA = function () {
  const inputPrompt = document.getElementById("promptFiltroMasivoIA");
  const badgeLila = document.getElementById("ia-contador-badge-lila");
  const todosLosCheckboxes = document.querySelectorAll(
    ".checkbox-suscriptor-vip, .checkbox-cliente-lead, .dynamic-subscriber-checkbox",
  );

  let totalDesmarcados = 0;

  todosLosCheckboxes.forEach((cb) => {
    if (cb.checked) {
      cb.checked = false;
      totalDesmarcados++;
    }
    // Remover también los estilos visuales de selección de las tarjetas
    const tarjeta = cb.closest(
      ".w-full, .tarjeta-suscriptor, div[class*='rounded-[2rem]']",
    );
    if (tarjeta) {
      tarjeta.classList.remove(
        "ring-2",
        "ring-purple-500",
        "scale-[1.02]",
        "shadow-lg",
      );
    }
  });

  if (inputPrompt) inputPrompt.value = "";

  if (badgeLila) {
    badgeLila.innerText = "0";
    badgeLila.className =
      "bg-slate-900 text-slate-500 border border-slate-800 font-extrabold text-[8px] tracking-wide px-1.5 py-0.5 rounded-md uppercase min-w-[18px] text-center shadow-sm opacity-60 transition-all duration-200";
  }

  if (typeof actualizarContadorDesmarcar === "function") {
    actualizarContadorDesmarcar(true);
    setTimeout(() => actualizarContadorDesmarcar(true), 80);
  }

  console.log(
    `🧹 [VariUs Online]: Limpieza de grilla procesada. Se liberaron ${totalDesmarcados} ganchos de ráfaga y se restauraron las tarjetas.`,
  );
};

// ==========================================
// 🌟 BLOQUE NUEVO: LISTA DE 15 PRESETS Y MENÚ IA
// ==========================================

const listaAutoPromptsVarius = [
  "Selecciona a todos los registros activos",
  "Marcar a las mujeres registradas",
  "Selecciona a los hombres del sistema",
  "Busca perfiles en Carabobo",
  "Filtra usuarios en el Distrito Capital",
  "Selecciona suscriptores de Zulia",
  "Marcar perfiles mayores de 30 años",
  "Selecciona personas menores de 25 años",
  "Busca perfiles con interés en capilar",
  "Selecciona registros interesados en skincare",
  "Filtra mujeres mayores de 35 años",
  "Marcar hombres en Lara menores de 40 años",
  "Selecciona perfiles que no tengan teléfono",
  "Busca clientes de Carabobo con interés capilar",
  "Marcar usuarios activos en Zulia mayores de 25 años",
];

// ==========================================
// 📦 RESUMEN EN VIVO Y ACCIONES RÁPIDAS DE ARTÍCULOS VIP
// ==========================================
window._indiceRotacionIAVIP = 0;

window._obtenerInventarioVIPSeguro = function () {
  if (
    Array.isArray(window.listaProductosCloud) &&
    window.listaProductosCloud.length > 0
  ) {
    return window.listaProductosCloud;
  }
  if (
    typeof cacheProductosInventario !== "undefined" &&
    Array.isArray(cacheProductosInventario)
  ) {
    return cacheProductosInventario;
  }
  return [];
};

window.actualizarResumenArticulosVIP = function () {
  const contenedor = document.getElementById("contenedorProductosVIP");
  const elUnidades = document.getElementById("vipResumenUnidades");
  const elFilas = document.getElementById("vipResumenFilas");
  const elMonto = document.getElementById("vipResumenMonto");
  if (!contenedor) return;

  const filas = contenedor.querySelectorAll(".fila-producto-vip");
  const inventario = window._obtenerInventarioVIPSeguro();

  let totalFilas = filas.length;
  let totalUnidades = 0;
  let montoEstimado = 0;

  filas.forEach((fila) => {
    const idProd = fila.querySelector(".cat-prod-id")?.value || "";
    const cant = Math.max(
      1,
      parseInt(fila.querySelector(".cat-prod-cant")?.value || "1", 10) || 1,
    );
    const desc = Math.min(
      100,
      Math.max(
        0,
        parseFloat(fila.querySelector(".cat-prod-desc")?.value || "0") || 0,
      ),
    );

    if (idProd) {
      totalUnidades += cant;
      const prod = inventario.find((p) => String(p.id) === String(idProd));
      const precioBase = Number(prod?.precio || prod?.price || 0);
      const precioNeto = precioBase * (1 - desc / 100);
      montoEstimado += precioNeto * cant;
    }
  });

  if (elUnidades) elUnidades.textContent = String(totalUnidades);
  if (elFilas) elFilas.textContent = String(totalFilas);
  if (elMonto) {
    elMonto.textContent = `$ ${montoEstimado.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
};

window._obtenerProductosOrdenadosPorAfinidad = async function (
  rotarOffset = 0,
) {
  if (typeof cargarCacheProductosDesdeFirestore === "function") {
    await cargarCacheProductosDesdeFirestore();
  }
  const inventario = window._obtenerInventarioVIPSeguro().filter(
    (p) =>
      String(p?.status || "ACTIVE")
        .trim()
        .toUpperCase() === "ACTIVE",
  );
  if (inventario.length === 0) return [];

  const normalizar = (txt) =>
    String(txt || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();

  const nombreCliente = normalizar(
    document.getElementById("catClienteNombre")?.value || "",
  );
  let perfil = null;

  if (Array.isArray(window.cacheClientesCRM) && nombreCliente) {
    perfil = window.cacheClientesCRM.find(
      (c) => normalizar(c?.nombre) === nombreCliente,
    );
  }
  if (!perfil && Array.isArray(window._cacheSuscriptoresVIP) && nombreCliente) {
    const sub = window._cacheSuscriptoresVIP.find(
      (s) => normalizar(s?.nombre) === nombreCliente,
    );
    if (sub) {
      perfil = {
        categoriaProducto: Array.isArray(sub.intereses)
          ? sub.intereses.join(" ")
          : "",
        sexo: sub.sexo || "",
        edad: sub.edad || "",
      };
    }
  }

  const categoriaBase = perfil?.categoriaProducto || "";
  const sexoCliente = normalizar(perfil?.sexo || "");
  const pistas = normalizar(categoriaBase)
    .split(/[\s,]+/)
    .filter((p) => p && p !== "general");

  const puntuados = inventario.map((prod, idx) => {
    const textoProd = normalizar(
      `${prod?.category || ""} ${prod?.nombre || ""}`,
    );

    const coincideCategoria =
      pistas.length > 0 && pistas.some((p) => textoProd.includes(p));

    let score = 0;
    // +10 puntos si coincide con la categoría / interés del cliente
    if (coincideCategoria) score += 10;
    // +4 puntos si es Combo activo (isCombo === true)
    if (prod.isCombo === true) score += 4;
    // +3 puntos si está en Oferta activa (isOffer === "on")
    if (prod.isOffer === true) score += 3;
    // +1 punto extra si hay afinidad de perfil por sexo cuando aplica
    if (
      (sexoCliente.startsWith("f") &&
        (textoProd.includes("capilar") ||
          textoProd.includes("skin") ||
          textoProd.includes("serum") ||
          textoProd.includes("acido"))) ||
      (sexoCliente.startsWith("m") &&
        (textoProd.includes("barba") ||
          textoProd.includes("anticaida") ||
          textoProd.includes("tecnologia")))
    ) {
      score += 1;
    }

    return { prod, coincideCategoria, score, idx };
  });

  // Si hay productos que coinciden con la categoría/interés del cliente, restringimos a ellos
  const coincidencias = puntuados.filter((item) => item.coincideCategoria);
  const candidatos = coincidencias.length > 0 ? coincidencias : puntuados;

  candidatos.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return (b.prod.salesCount || 0) - (a.prod.salesCount || 0) || a.idx - b.idx;
  });

  const listaOrdenada = candidatos.map((x) => x.prod);
  if (listaOrdenada.length <= 1 || !rotarOffset) return listaOrdenada;

  const salto =
    ((rotarOffset % listaOrdenada.length) + listaOrdenada.length) %
    listaOrdenada.length;
  return [...listaOrdenada.slice(salto), ...listaOrdenada.slice(0, salto)];
};

window.completarArticulosVIPConAfines = async function (objetivoFilas = 3) {
  const contenedor = document.getElementById("contenedorProductosVIP");
  if (!contenedor || typeof window.agregarFilaProductoVIP !== "function")
    return;

  const ordenados = await window._obtenerProductosOrdenadosPorAfinidad(
    window._indiceRotacionIAVIP,
  );
  if (ordenados.length === 0) return;

  const filasActuales = Array.from(
    contenedor.querySelectorAll(".fila-producto-vip"),
  );
  const idsYaUsados = new Set();

  filasActuales.forEach((fila) => {
    const val = fila.querySelector(".cat-prod-id")?.value;
    if (val) idsYaUsados.add(String(val));
  });

  const candidatos = ordenados.filter((p) => !idsYaUsados.has(String(p.id)));
  let idxCandidato = 0;

  // 1. Rellenar filas existentes que estén vacías
  filasActuales.forEach((fila) => {
    const select = fila.querySelector(".cat-prod-id");
    if (select && !select.value && idxCandidato < candidatos.length) {
      const prod = candidatos[idxCandidato++];
      select.value = prod.id;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      idsYaUsados.add(String(prod.id));
    }
  });

  // 2. Agregar filas nuevas hasta alcanzar objetivoFilas
  let conteoFilas = contenedor.querySelectorAll(".fila-producto-vip").length;
  while (conteoFilas < objetivoFilas && idxCandidato < candidatos.length) {
    const prod = candidatos[idxCandidato++];
    window.agregarFilaProductoVIP({
      id: prod.id,
      imagen: prod.imagen,
      cantidad: 1,
      descuento: 0,
    });
    conteoFilas++;
  }

  window.actualizarResumenArticulosVIP();
};

window.regirarSugerenciaArticulosIA = async function () {
  const contenedor = document.getElementById("contenedorProductosVIP");
  if (!contenedor || typeof window.agregarFilaProductoVIP !== "function")
    return;

  window._indiceRotacionIAVIP += 1;
  const ordenados = await window._obtenerProductosOrdenadosPorAfinidad(
    window._indiceRotacionIAVIP,
  );
  if (ordenados.length === 0) return;

  const filasExistentes =
    contenedor.querySelectorAll(".fila-producto-vip").length;
  const cantidadFilas = Math.max(
    filasExistentes || 3,
    Math.min(3, ordenados.length),
  );

  contenedor.innerHTML = "";
  ordenados.slice(0, cantidadFilas).forEach((prod) => {
    window.agregarFilaProductoVIP({
      id: prod.id,
      imagen: prod.imagen,
      cantidad: 1,
      descuento: 0,
    });
  });

  window.actualizarResumenArticulosVIP();
};

// Sincronización en vivo ante cualquier cambio, alta o eliminación de filas
document.addEventListener("input", (e) => {
  if (e.target?.closest("#contenedorProductosVIP")) {
    window.actualizarResumenArticulosVIP();
  }
});

document.addEventListener("change", (e) => {
  if (e.target?.closest("#contenedorProductosVIP")) {
    window.actualizarResumenArticulosVIP();
  }
});

document.addEventListener("click", (e) => {
  if (
    e.target?.closest(
      "#contenedorProductosVIP, [onclick*='agregarFilaProductoVIP'], [onclick*='completarArticulosVIPConAfines'], [onclick*='regirarSugerenciaArticulosIA']",
    )
  ) {
    setTimeout(() => window.actualizarResumenArticulosVIP(), 30);
  }
});

window.toggleMenuPresetsIA = function (event) {
  if (event) event.stopPropagation();

  const menu = document.getElementById("menuPresetsIA");
  const contenedor = document.getElementById("lista-presets-container");

  console.log("[PresetsIA] toggleMenuPresetsIA() disparado", {
    menuExiste: !!menu,
    contenedorExiste: !!contenedor,
    teniaHidden: menu ? menu.classList.contains("hidden") : null,
    hijosAntes: contenedor ? contenedor.children.length : null,
  });

  if (!menu) {
    console.warn("[PresetsIA] No se encontró #menuPresetsIA en el DOM.");
    return;
  }

  if (contenedor && contenedor.children.length === 0) {
    console.log(
      "[PresetsIA] Contenedor vacío al abrir; llamando a renderizarPresetsIA()...",
    );
    renderizarPresetsIA();
  }

  menu.classList.toggle("hidden");

  const rect = menu.getBoundingClientRect();
  const styles = window.getComputedStyle(menu);

  console.log("[PresetsIA] Estado post-toggle:", {
    ahoraTieneHidden: menu.classList.contains("hidden"),
    hijosDespues: contenedor ? contenedor.children.length : null,
    display: styles.display,
    visibility: styles.visibility,
    zIndex: styles.zIndex,
    rect: {
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
    },
  });
};

function renderizarPresetsIA() {
  const contenedor = document.getElementById("lista-presets-container");
  console.log(
    "[PresetsIA] renderizarPresetsIA() -> contenedor:",
    !!contenedor,
    "hijos actuales:",
    contenedor ? contenedor.children.length : 0,
  );

  if (!contenedor) {
    console.warn(
      "[PresetsIA] No se encontró #lista-presets-container en el DOM.",
    );
    return;
  }

  if (contenedor.children.length > 0) {
    console.log("[PresetsIA] Contenedor ya poblado, omitiendo re-render.");
    return;
  }

  listaAutoPromptsVarius.forEach((promptText, index) => {
    const btnPreset = document.createElement("button");
    btnPreset.type = "button";
    btnPreset.className =
      "w-full min-w-0 text-left px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-purple-50 hover:text-purple-900 transition-all flex items-center gap-2.5 group cursor-pointer border border-transparent hover:border-purple-200";
    btnPreset.title = promptText;
    btnPreset.innerHTML = `
      <span class="w-5 h-5 rounded-lg bg-purple-100 text-purple-700 group-hover:bg-purple-600 group-hover:text-white flex items-center justify-center text-[10px] font-black flex-shrink-0 transition-colors">${index + 1}</span>
      <span class="truncate flex-1 min-w-0">${promptText}</span>
    `;

    btnPreset.onclick = (e) => {
      e.stopPropagation();
      const input = document.getElementById("promptFiltroMasivoIA");
      if (input) {
        input.value = promptText;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.focus();
      }
      const menu = document.getElementById("menuPresetsIA");
      if (menu) menu.classList.add("hidden");
    };

    contenedor.appendChild(btnPreset);
  });
  console.log(
    "[PresetsIA] Presets renderizados. Total hijos en #lista-presets-container:",
    contenedor.children.length,
  );
}

function inicializarCierrePresetsIA() {
  document.addEventListener("click", (e) => {
    const menu = document.getElementById("menuPresetsIA");
    const input = document.getElementById("promptFiltroMasivoIA");
    if (!menu || menu.classList.contains("hidden")) return;

    const clicEnMenu = menu.contains(e.target);
    const clicEnInput = input && input.contains(e.target);
    const clicEnDisparador = Boolean(
      e.target.closest("[data-toggle-presets-ia], #btnPresetsIA"),
    );

    if (!clicEnMenu && !clicEnInput && !clicEnDisparador) {
      menu.classList.add("hidden");
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      const menu = document.getElementById("menuPresetsIA");
      if (menu && !menu.classList.contains("hidden")) {
        menu.classList.add("hidden");
      }
    }
  });
}

// Llamar justo al inicializar el módulo de comunicaciones
inicializarCierrePresetsIA();

// Cerrar el menú al hacer clic fuera
document.addEventListener("click", (e) => {
  const menu = document.getElementById("menuPresetsIA");
  const btnTrigger = e.target.closest("button[onclick*='toggleMenuPresetsIA']");
  const dentroMenu = e.target.closest("#menuPresetsIA");

  if (
    menu &&
    !menu.classList.contains("hidden") &&
    !btnTrigger &&
    !dentroMenu
  ) {
    menu.classList.add("hidden");
  }
});
(() => {
  if (window.__promptsCampanaInicializado) return;
  window.__promptsCampanaInicializado = true;

  const PROMPTS_ENFOQUE_CAMPANA = [
    {
      id: 1,
      nivel: "Básico",
      titulo: "Anuncio directo de disponibilidad",
      texto:
        "Promociona nuestros productos disponibles en [CATEGORÍAS] con un mensaje claro, cercano y directo al punto.",
    },
    {
      id: 2,
      nivel: "Básico",
      titulo: "Novedades y destacados del catálogo",
      texto:
        "Destaca los productos más atractivos y recientes de [CATEGORÍAS] invitando a los clientes a explorar el catálogo.",
    },
    {
      id: 3,
      nivel: "Básico",
      titulo: "Recordatorio amigable de catálogo",
      texto:
        "Envía un recordatorio cordial sobre las opciones de [CATEGORÍAS] para quienes buscan renovar sus productos esenciales.",
    },
    {
      id: 4,
      nivel: "Intermedio",
      titulo: "Beneficio práctico en el día a día",
      texto:
        "Enfoca el mensaje en cómo los productos de [CATEGORÍAS] resuelven necesidades cotidianas de forma rápida y práctica.",
    },
    {
      id: 5,
      nivel: "Intermedio",
      titulo: "Oferta especial por tiempo limitado",
      texto:
        "Crea una campaña promocional con sentido de oportunidad para [CATEGORÍAS], resaltando ahorro y disponibilidad inmediata.",
    },
    {
      id: 6,
      nivel: "Intermedio",
      titulo: "Reactivación de clientes frecuentes",
      texto:
        "Redacta un mensaje de reenganche para clientes que ya conocen VariUs, destacando novedades y beneficios en [CATEGORÍAS].",
    },
    {
      id: 7,
      nivel: "Avanzado",
      titulo: "Combinación ganadora / rutina completa",
      texto:
        "Propón combinar productos complementarios dentro de [CATEGORÍAS] para lograr mejores resultados y mayor valor en cada compra.",
    },
    {
      id: 8,
      nivel: "Avanzado",
      titulo: "Enfoque en confianza, calidad y respaldo",
      texto:
        "Construye un mensaje persuasivo centrado en la calidad, respaldo y experiencia VariUs en [CATEGORÍAS], reduciendo dudas de compra.",
    },
    {
      id: 9,
      nivel: "Avanzado",
      titulo: "Urgencia por stock y alta rotación",
      texto:
        "Genera urgencia auténtica por alta demanda y unidades limitadas en [CATEGORÍAS], con llamado a la acción claro para apartar pedido.",
    },
    {
      id: 10,
      nivel: "Completo",
      titulo: "Campaña integral de conversión (Gancho + Valor + CTA)",
      texto:
        "Diseña una campaña de alto impacto para [CATEGORÍAS] con gancho inicial potente, beneficios clave, validación de valor, sensación de oportunidad y un llamado a la acción directo para consultar o comprar de inmediato.",
    },
  ];

  function obtenerCategoriasDetectadasTexto() {
    const box = document.getElementById("ia-categorias-seleccionadas");
    if (!box) return "nuestro catálogo";

    const chips = box.querySelectorAll("span, button, div");
    const textos = Array.from(chips)
      .map((el) => (el.childElementCount === 0 ? el.textContent : ""))
      .map((txt) =>
        String(txt || "")
          .replace(/[^\p{L}\p{N}\s,.-]/gu, "")
          .replace(/\s+/g, " ")
          .trim(),
      )
      .filter(
        (txt) =>
          txt.length > 0 &&
          !txt.toLowerCase().includes("esperando boletin") &&
          !txt.toLowerCase().includes("categorias detectadas"),
      );

    const unicas = [...new Set(textos)];
    return unicas.length > 0 ? unicas.join(", ") : "nuestro catálogo";
  }

  function obtenerOCrearPopoverPrompts() {
    let popover = document.getElementById("popover-prompts-campana");
    if (!popover) {
      popover = document.createElement("div");
      popover.id = "popover-prompts-campana";
      popover.className =
        "hidden fixed z-[9999] w-[min(92vw,440px)] bg-white border border-purple-200/90 shadow-2xl rounded-2xl p-3 max-h-72 overflow-y-auto style-scrollbar";
      popover.innerHTML = `
        <div class="flex items-center justify-between px-2 pb-2 mb-2 border-b border-slate-100">
          <span class="text-[9px] font-black uppercase tracking-widest text-purple-700">
            ⚡ Sugerencias inteligentes (10 presets)
          </span>
          <span class="text-[9px] font-bold text-slate-400">Básico → Completo</span>
        </div>
        <div id="lista-prompts-campana" class="space-y-1.5"></div>
      `;
    }

    // Garantiza que cuelgue directo de <body> para evitar recortes por overflow/transform del modal
    if (popover.parentElement !== document.body) {
      document.body.appendChild(popover);
    }
    return popover;
  }

  function posicionarPopoverPromptsCampana() {
    const btnAbrir = document.getElementById("btn-abrir-prompts-campana");
    const popover = document.getElementById("popover-prompts-campana");
    if (!btnAbrir || !popover) return;

    const rect = btnAbrir.getBoundingClientRect();
    const popoverWidth = Math.min(window.innerWidth * 0.92, 440);
    const margin = 12;

    let left = rect.right - popoverWidth;
    if (left < margin) left = margin;
    if (left + popoverWidth > window.innerWidth - margin) {
      left = window.innerWidth - popoverWidth - margin;
    }

    const popoverHeight = Math.min(popover.scrollHeight || 288, 288);
    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const top =
      spaceBelow >= popoverHeight
        ? rect.bottom + 6
        : Math.max(margin, rect.top - popoverHeight - 6);

    popover.style.width = `${popoverWidth}px`;
    popover.style.left = `${left}px`;
    popover.style.top = `${top}px`;
  }

  function obtenerProductoSugeridoPorContexto(interesesOCategoria = []) {
    const lista =
      Array.isArray(window.listaProductosCloud) &&
      window.listaProductosCloud.length
        ? window.listaProductosCloud
        : Array.isArray(cacheProductosInventario)
          ? cacheProductosInventario
          : [];

    if (!lista.length) return "";

    const terminos = (
      Array.isArray(interesesOCategoria)
        ? interesesOCategoria
        : [interesesOCategoria]
    )
      .filter(Boolean)
      .map((t) => String(t).toLowerCase().trim());

    const activos = lista.filter(
      (p) => !p.estado || String(p.estado).toUpperCase() === "ACTIVO",
    );
    const pool = activos.length ? activos : lista;

    if (terminos.length) {
      const coincidencia = pool.find((prod) => {
        const cat = String(prod.categoria || prod.category || "").toLowerCase();
        const nombre = String(prod.nombre || prod.name || "").toLowerCase();
        return terminos.some(
          (term) => cat.includes(term) || nombre.includes(term),
        );
      });
      if (coincidencia) {
        return coincidencia.nombre || coincidencia.name || "";
      }
    }

    return pool[0]?.nombre || pool[0]?.name || "";
  }

  window.abrirDialogoWhatsAppTarjeta = function (payload = {}, intento = 0) {
    const tel = String(payload.phone || "").replace(/\D/g, "");
    const nombre = String(payload.name || "Cliente")
      .replace(/\*/g, "")
      .trim();

    if (typeof window.abrirSelectorDialogoWhatsApp !== "function") {
      if (intento < 15) {
        setTimeout(() => {
          window.abrirDialogoWhatsAppTarjeta(payload, intento + 1);
        }, 100);
        return;
      }

      console.error(
        "[VARIUS] window.abrirSelectorDialogoWhatsApp sigue sin estar definida. Revisa errores de carga en whatsapp-dialogos.js.",
      );

      if (tel) {
        const textoRespaldo = `Hola *${nombre}*! Te saluda *VariUs*. Conoce nuestro catalogo en: https://www.variusonline.com`;
        window.open(
          `https://wa.me/${tel}?text=${encodeURIComponent(textoRespaldo)}`,
          "_blank",
          "noopener,noreferrer",
        );
      }
      return;
    }

    window.abrirSelectorDialogoWhatsApp(db, {
      name: nombre || "Cliente",
      phone: tel,
      region: payload.region || "",
      category: payload.category || "",
      suggestedProduct: payload.suggestedProduct || "",
      originType: payload.originType || "lead",
    });
  };

  function renderizarYMostrarPopoverPromptsCampana() {
    const popover = obtenerOCrearPopoverPrompts();
    const listaContenedor = document.getElementById("lista-prompts-campana");
    const inputEnfoque = document.getElementById("promptManualIA");
    if (!popover || !listaContenedor || !inputEnfoque) return;

    const categoriasTexto = obtenerCategoriasDetectadasTexto();

    listaContenedor.innerHTML = PROMPTS_ENFOQUE_CAMPANA.map((prompt) => {
      const promptResuelto = prompt.texto.replace(
        /\[CATEGORÍAS\]/g,
        categoriasTexto,
      );
      const badgeColor =
        prompt.nivel === "Básico"
          ? "bg-slate-100 text-slate-700"
          : prompt.nivel === "Intermedio"
            ? "bg-purple-100 text-purple-700"
            : prompt.nivel === "Avanzado"
              ? "bg-rose-100 text-rose-700"
              : "bg-emerald-100 text-emerald-700";

      return `
        <button
          type="button"
          data-prompt-id="${prompt.id}"
          class="w-full text-left p-2.5 rounded-xl hover:bg-purple-50/80 border border-transparent hover:border-purple-200/70 transition-all cursor-pointer group"
        >
          <div class="flex items-center justify-between gap-2 mb-0.5">
            <span class="text-[10px] font-black text-slate-800 group-hover:text-purple-700">
              ${prompt.id}. ${prompt.titulo}
            </span>
            <span class="text-[8px] font-black uppercase px-2 py-0.5 rounded-md ${badgeColor} flex-shrink-0">
              ${prompt.nivel}
            </span>
          </div>
          <p class="text-[10px] text-slate-500 line-clamp-2 leading-snug">
            ${promptResuelto}
          </p>
        </button>
      `;
    }).join("");

    listaContenedor
      .querySelectorAll("button[data-prompt-id]")
      .forEach((btn) => {
        btn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          const idNum = Number(btn.getAttribute("data-prompt-id"));
          const seleccionado = PROMPTS_ENFOQUE_CAMPANA.find(
            (p) => p.id === idNum,
          );
          if (!seleccionado) return;

          inputEnfoque.value = seleccionado.texto.replace(
            /\[CATEGORÍAS\]/g,
            obtenerCategoriasDetectadasTexto(),
          );
          inputEnfoque.dispatchEvent(new Event("input", { bubbles: true }));
          inputEnfoque.dispatchEvent(new Event("change", { bubbles: true }));
          inputEnfoque.focus();
          popover.classList.add("hidden");
        });
      });

    popover.classList.remove("hidden");
    posicionarPopoverPromptsCampana();
  }

  function obtenerTotalTarjetasSeleccionadas() {
    const selector =
      ".checkbox-suscriptor-vip, .checkbox-cliente-lead, .dynamic-subscriber-checkbox";
    const todos = Array.from(document.querySelectorAll(selector));

    const marcadas = todos.filter(
      (cb) => cb instanceof HTMLInputElement && cb.checked,
    );
    const vipMarcados = marcadas.filter(
      (cb) =>
        cb.classList.contains("checkbox-suscriptor-vip") ||
        cb.classList.contains("dynamic-subscriber-checkbox"),
    ).length;
    const clientesMarcados = marcadas.filter((cb) =>
      cb.classList.contains("checkbox-cliente-lead"),
    ).length;

    return {
      vip: vipMarcados,
      clientes: clientesMarcados,
      total: marcadas.length,
    };
  }

  function encontrarBotonDesmarcar() {
    // Busca por id/data-action primero; si no existe, busca el botón cuyo texto sea "Desmarcar"
    const directo = document.querySelector(
      '#btn-desmarcar-seleccion, [data-accion="desmarcar"]',
    );
    if (directo) return directo;

    const botones = Array.from(document.querySelectorAll("button"));
    return (
      botones.find((btn) =>
        /^\s*desmarcar\b/i.test((btn.textContent || "").trim()),
      ) || null
    );
  }

  function actualizarContadorDesmarcar(forzarCero = false) {
    const botones = Array.from(document.querySelectorAll("button"));
    const btn =
      document.querySelector(
        '#btn-desmarcar-seleccion, [data-accion="desmarcar"]',
      ) ||
      botones.find((el) => /\bdesmarcar\b/i.test(el.textContent || "")) ||
      null;

    if (!btn) return;

    const total = forzarCero ? 0 : obtenerTotalTarjetasSeleccionadas().total;
    const textoTotal = String(total);

    // Actualizar #contador-desmarcar si existe
    const badgePorId = document.getElementById("contador-desmarcar");
    if (badgePorId) {
      badgePorId.textContent = textoTotal;
      badgePorId.classList.toggle("opacity-60", total === 0);
    }

    // Actualizar el span contador dentro del botón DESMARCAR
    const spans = Array.from(btn.querySelectorAll("span"));
    let badgeBoton =
      btn.querySelector("#contador-desmarcar") ||
      btn.querySelector("[data-contador-desmarcar]") ||
      spans.find((s) => !/desmarcar/i.test((s.textContent || "").trim())) ||
      null;

    if (!badgeBoton) {
      badgeBoton = document.createElement("span");
      badgeBoton.id = "contador-desmarcar";
      badgeBoton.className =
        "ml-1.5 inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-extrabold rounded-full bg-slate-200 text-slate-700";
      btn.appendChild(badgeBoton);
    }

    badgeBoton.textContent = textoTotal;
    badgeBoton.classList.toggle("opacity-60", total === 0);
  }

  window.actualizarContadorDesmarcar = actualizarContadorDesmarcar;

  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    if (
      target.matches(".checkbox-suscriptor-vip") ||
      target.matches(".checkbox-cliente-lead") ||
      target.matches(".dynamic-subscriber-checkbox")
    ) {
      setTimeout(() => actualizarContadorDesmarcar(), 0);
    }
  });

  // Delegación global: funciona siempre aunque el modal se abra o re-renderice dinámicamente
  document.addEventListener("click", (e) => {
    const btnAbrir = e.target.closest("#btn-abrir-prompts-campana");
    const popover = document.getElementById("popover-prompts-campana");

    if (btnAbrir) {
      e.preventDefault();
      e.stopPropagation();
      if (popover && !popover.classList.contains("hidden")) {
        popover.classList.add("hidden");
      } else {
        renderizarYMostrarPopoverPromptsCampana();
      }
      return;
    }

    if (
      popover &&
      !popover.classList.contains("hidden") &&
      !popover.contains(e.target)
    ) {
      popover.classList.add("hidden");
    }
  });

  window.addEventListener("resize", () => {
    const popover = document.getElementById("popover-prompts-campana");
    if (popover && !popover.classList.contains("hidden")) {
      posicionarPopoverPromptsCampana();
    }
  });

  document.addEventListener(
    "scroll",
    () => {
      const popover = document.getElementById("popover-prompts-campana");
      if (popover && !popover.classList.contains("hidden")) {
        posicionarPopoverPromptsCampana();
      }
    },
    true,
  );

  window.initPromptsEnfoqueCampana = renderizarYMostrarPopoverPromptsCampana;
})();

// ==========================================
// 📲 FLUJO UNIFICADO DE BOLETINES POR WHATSAPP + AUDITORÍA + SIGUIENTE PENDIENTE
// ==========================================

const _waTrace = (paso, payload) => {
  try {
    console.log(
      `%c[WA-TRACE] ${paso}`,
      "color:#10b981;font-weight:bold;",
      payload,
    );
  } catch (_) {}
};
function _waDigitosVarius(tel = "") {
  let d = String(tel || "")
    .trim()
    .replace(/\s+/g, "")
    .replace(/\D/g, "");
  if (!d) return "";
  if (d.length === 10 && d.startsWith("4")) return "58" + d;
  if (d.length === 11 && d.startsWith("0")) return "58" + d.substring(1);
  return d;
}

function _waTextoVarius({
  nombre = "Cliente VIP",
  asunto = "",
  cuerpo = "",
  urlAdjunta = "",
  saludo = false,
}) {
  const nom = String(nombre || "Cliente VIP").trim() || "Cliente VIP";
  const sub = String(asunto || "")
    .replace(/\[\(NOMBRE\)\]/gi, nom)
    .replace(/\{\{nombre\}\}/gi, nom)
    .replace(/\{nombre\}/gi, nom)
    .replace(/\uFFFD/g, "")
    .trim();

  let txt = String(cuerpo || "")
    .replace(/\[\(NOMBRE\)\]/gi, nom)
    .replace(/\{\{nombre\}\}/gi, nom)
    .replace(/\{nombre\}/gi, nom)
    .replace(/\uFFFD/g, "")
    .trim();

  // Quita líneas previas de "Catálogo VIP:" o URLs sueltas para evitar duplicados
  txt = txt
    .replace(/^[🔗🎯]?\s*Catálogo VIP:\s*https?:\/\/\S+/gim, "")
    .replace(/https?:\/\/(?:www\.)?variusonline\.com\S*/gi, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  // Evita doble saludo si el cuerpo ya empieza con Hola / ¡Hola
  const yaSaluda = /^¡?hola\b/i.test(txt);
  if (saludo && !yaSaluda) {
    txt = `¡Hola, ${nom}!\n\n${txt}`;
  }

  const partes = [];
  if (sub && !txt.toLowerCase().includes(sub.toLowerCase())) {
    partes.push(`*${sub}*`);
  }
  if (txt) partes.push(txt);

  const link = String(urlAdjunta || "").trim();
  if (link) {
    partes.push(`Catálogo VIP: ${link}`);
  }

  partes.push("_Varius Online_");
  return partes.join("\n\n").trim();
}

function _waObtenerConteoPendientes(destinatarios = []) {
  const arr = Array.isArray(destinatarios) ? destinatarios : [];
  const total = arr.length;
  const enviados = arr.filter((x) => x && x.envioWhatsapp === true).length;
  const pendientes = arr.filter(
    (x) =>
      x &&
      x.envioWhatsapp !== true &&
      Boolean(
        typeof _waDigitosVarius === "function"
          ? _waDigitosVarius(x.telefono || "")
          : "",
      ),
  ).length;
  return { total, enviados, pendientes };
}

function _waRefrescarContadores(idDoc, destinatarios = []) {
  const { total, enviados, pendientes } =
    _waObtenerConteoPendientes(destinatarios);

  const badge = document.getElementById("auditoria-campana-total");
  if (badge) badge.textContent = `${enviados} / ${total}`;

  const btnSig = document.getElementById("btn-siguiente-pendiente-wa");
  if (btnSig) {
    btnSig.disabled = pendientes === 0;
    btnSig.innerHTML =
      pendientes > 0
        ? `<i class="fa-brands fa-whatsapp text-xs"></i> <span>Siguiente Pendiente (${pendientes})</span>`
        : `<i class="fa-solid fa-check-double text-xs"></i> <span>Todos Enviados (${enviados}/${total})</span>`;
  }

  if (idDoc) {
    const fila = document.querySelector(`[data-id-boletin="${idDoc}"]`);
    const spanCont = fila?.querySelector(".contador-envios-wa");
    if (spanCont) spanCont.textContent = `${enviados} / ${total}`;
  }
}

function _waRenderizarBarraSiguientePendiente(
  idDoc,
  asunto,
  cuerpo,
  urlAdjunta,
  destinatarios,
) {
  const listaActual =
    window._mapaHistorialBoletines instanceof Map && idDoc
      ? window._mapaHistorialBoletines.get(idDoc)?.destinatarios ||
        destinatarios
      : destinatarios;

  const destSeguros = Array.isArray(listaActual) ? listaActual : [];
  const { total, enviados, pendientes } =
    typeof _waObtenerConteoPendientes === "function"
      ? _waObtenerConteoPendientes(destSeguros)
      : {
          total: destSeguros.length,
          enviados: destSeguros.filter((x) => x?.envioWhatsapp === true).length,
          pendientes: destSeguros.filter(
            (x) =>
              x &&
              x.envioWhatsapp !== true &&
              Boolean(
                typeof _waDigitosVarius === "function"
                  ? _waDigitosVarius(x.telefono || "")
                  : "",
              ),
          ).length,
        };

  let barra = document.getElementById("varius-barra-siguiente-pendiente");

  if (!idDoc || pendientes <= 0) {
    if (barra) barra.remove();
    return;
  }

  if (!barra) {
    barra = document.createElement("div");
    barra.id = "varius-barra-siguiente-pendiente";
    barra.className =
      "fixed bottom-5 right-5 z-[10002] w-[calc(100%-2.5rem)] max-w-sm bg-slate-950 text-white border border-emerald-500/40 rounded-2xl p-4 shadow-2xl space-y-3";
    document.body.appendChild(barra);
  }

  const escapar = (v) =>
    String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const siguiente = destSeguros.find(
    (x) =>
      x &&
      x.envioWhatsapp !== true &&
      Boolean(
        typeof _waDigitosVarius === "function"
          ? _waDigitosVarius(x.telefono || "")
          : "",
      ),
  );

  barra.innerHTML = `
    <div class="flex items-start justify-between gap-2">
      <div class="min-w-0">
        <span class="text-[9px] font-black uppercase tracking-widest text-emerald-400 block">
          Despacho WhatsApp (${enviados} / ${total} enviados)
        </span>
        <p class="text-xs font-black text-white uppercase truncate mt-0.5">
          Próximo: ${escapar(siguiente?.nombre || "Cliente VIP")}
        </p>
        <p class="text-[11px] font-mono text-slate-300 truncate">
          ${escapar(siguiente?.telefono || "N/A")} • ${pendientes} pendiente(s)
        </p>
      </div>
      <button
        id="btn-flotante-cerrar-pendiente"
        type="button"
        class="w-7 h-7 rounded-lg bg-slate-900 hover:bg-rose-500 text-slate-400 hover:text-white flex items-center justify-center text-xs cursor-pointer transition-colors flex-shrink-0"
        title="Cerrar panel"
      >
        <i class="fa-solid fa-xmark"></i>
      </button>
    </div>
    <div class="flex items-center gap-2">
      <button
        id="btn-flotante-siguiente-pendiente"
        type="button"
        class="flex-1 h-9 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-60 text-white text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95"
      >
        <i class="fa-brands fa-whatsapp text-xs"></i>
        <span>Siguiente Pendiente (${pendientes})</span>
      </button>
      <button
        id="btn-flotante-abrir-auditoria"
        type="button"
        class="h-9 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors"
      >
        Auditar
      </button>
    </div>
  `;

  document
    .getElementById("btn-flotante-cerrar-pendiente")
    ?.addEventListener("click", () => {
      document.getElementById("varius-barra-siguiente-pendiente")?.remove();
    });

  const btnSiguiente = document.getElementById(
    "btn-flotante-siguiente-pendiente",
  );
  btnSiguiente?.addEventListener("click", async () => {
    if (btnSiguiente.disabled) return;
    btnSiguiente.disabled = true;

    try {
      const listaActiva =
        window._mapaHistorialBoletines instanceof Map && idDoc
          ? window._mapaHistorialBoletines.get(idDoc)?.destinatarios ||
            destSeguros
          : destSeguros;

      const idxPend = listaActiva.findIndex(
        (s) =>
          s &&
          s.envioWhatsapp !== true &&
          Boolean(
            typeof _waDigitosVarius === "function"
              ? _waDigitosVarius(s.telefono || "")
              : "",
          ),
      );

      if (idxPend === -1) {
        barra.remove();
        return;
      }

      const dest = listaActiva[idxPend];
      const digitos =
        typeof _waDigitosVarius === "function"
          ? _waDigitosVarius(dest.telefono || "")
          : "";
      const msg =
        typeof _waTextoVarius === "function"
          ? _waTextoVarius({
              nombre: dest.nombre || "Cliente VIP",
              asunto,
              cuerpo,
              urlAdjunta,
              saludo: true,
            })
          : cuerpo;
      const urlWa = `https://wa.me/${digitos}?text=${encodeURIComponent(msg)}`;

      await _waMarcarYGuardarUno(idDoc, listaActiva, idxPend, urlWa);
      _waRenderizarBarraSiguientePendiente(
        idDoc,
        asunto,
        cuerpo,
        urlAdjunta,
        listaActiva,
      );
    } finally {
      if (document.body.contains(btnSiguiente)) {
        btnSiguiente.disabled = false;
      }
    }
  });

  document
    .getElementById("btn-flotante-abrir-auditoria")
    ?.addEventListener("click", () => {
      const listaActiva =
        window._mapaHistorialBoletines instanceof Map && idDoc
          ? window._mapaHistorialBoletines.get(idDoc)?.destinatarios ||
            destSeguros
          : destSeguros;

      window.abrirAuditoriaCampana(
        idDoc,
        listaActiva,
        encodeURIComponent(cuerpo || ""),
        urlAdjunta || "",
      );
    });
}

async function _waMarcarYGuardarUno(idDoc, destinatarios, idx, urlWa) {
  if (
    !Array.isArray(destinatarios) ||
    typeof idx !== "number" ||
    !Number.isInteger(idx) ||
    idx < 0 ||
    !destinatarios[idx]
  ) {
    return false;
  }

  if (urlWa) {
    window.open(urlWa, "_blank", "noopener,noreferrer");
  }

  // Marcar en true SOLO el destinatario correspondiente a idx; los demás mantienen su estado actual
  destinatarios[idx] = {
    ...destinatarios[idx],
    envioWhatsapp: true,
  };

  if (typeof marcarComoEnviadoVisual === "function") {
    marcarComoEnviadoVisual(idx);
  }

  if (window._mapaHistorialBoletines instanceof Map && idDoc) {
    const prev = window._mapaHistorialBoletines.get(idDoc) || {};
    window._mapaHistorialBoletines.set(idDoc, {
      ...prev,
      destinatarios: [...destinatarios],
    });
  }

  const refrescarContadores =
    typeof _waRefrescarContadores === "function"
      ? _waRefrescarContadores
      : typeof window._waRefrescarContadores === "function"
        ? window._waRefrescarContadores
        : null;

  if (refrescarContadores) {
    refrescarContadores(idDoc, destinatarios);
  }

  if (idDoc && typeof actualizarEstadoEnFirestore === "function") {
    return await actualizarEstadoEnFirestore(idDoc, destinatarios);
  }

  return true;
}

window.procederConDespachoMasivoReal = async function () {
  const modalInstance = document.getElementById("varius-modal-comunicaciones");
  const overlayConfirm =
    document.getElementById("varius-confirm-despacho") ||
    document.getElementById("varius-confirm-overlay");

  if (overlayConfirm) {
    overlayConfirm.classList.add("hidden");
    overlayConfirm.classList.remove("flex");
  }

  const asuntoInput = document.getElementById("nuevo-campana-asunto");
  const enlaceInput = document.getElementById("nuevo-campana-catalogo");
  const cuerpoTextarea = document.getElementById("nuevo-campana-cuerpo");

  const normUrl = (u = "") =>
    String(u || "")
      .trim()
      .replace(/variusonline\.shop/gi, "variusonline.com");
  const asunto = asuntoInput ? asuntoInput.value.trim().toUpperCase() : "";
  const cuerpo = cuerpoTextarea ? cuerpoTextarea.value.trim() : "";
  const urlAdjunta = normUrl(enlaceInput ? enlaceInput.value : "");
  if (enlaceInput && enlaceInput.value.trim() !== urlAdjunta) {
    enlaceInput.value = urlAdjunta;
  }

  const seleccionados = Array.isArray(window.loteSuscriptoresSeleccionados)
    ? [...window.loteSuscriptoresSeleccionados]
    : [];
  const canalActual = String(window.canalInyeccionSeleccionado || "WHATSAPP")
    .trim()
    .toUpperCase();

  const cuerpoBase = normUrl(cuerpo)
    .replace(/\uFFFD/g, "")
    .replace(/^[🔗🎯]?\s*Catálogo VIP:\s*https?:\/\/\S+/gim, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  const cuerpoFinal = cuerpoBase;

  const btnDespachar = modalInstance?.querySelector(
    'button[onclick*="ejecutarDisparoMasivoBoletin"]',
  );
  const htmlOriginal = btnDespachar ? btnDespachar.innerHTML : "";

  const TELEFONO_RESPALDO_EMPRESA = "584125035325";
  const _normalizarTelefonoRegistrado = (raw = "") => {
    let d = String(raw || "").replace(/\D+/g, "");
    if (!d) return "";
    if (d.startsWith("0") && d.length === 11) d = `58${d.slice(1)}`;
    else if (d.length === 10) d = `58${d}`;
    return d;
  };

  const _extraerIdCatalogoDesdeUrl = (urlTexto = "") => {
    const raw = String(urlTexto || "").trim();
    if (!raw) return "";
    try {
      const parsed = new URL(raw, window.location.origin);
      const idParam = parsed.searchParams.get("id");
      if (idParam) return String(idParam).trim().toLowerCase();
    } catch (_) {}
    const match = raw.match(/[?&]id=([^&#]+)/i);
    return match ? decodeURIComponent(match[1]).trim().toLowerCase() : "";
  };

  try {
    if (btnDespachar) {
      btnDespachar.disabled = true;
      btnDespachar.innerHTML = `<i class="fa-solid fa-circle-notch animate-spin text-xs"></i> <span>Procesando Boletin...</span>`;
    }

    const listaDestinatarios = seleccionados.map((sub) => {
      const telRaw =
        sub.telefono || sub.phone || sub.celular || sub.whatsapp || "";
      const telLimpioTexto = String(telRaw || "").trim();
      return {
        nombre: sub.nombre || "SUSCRIPTOR VIP",
        email: sub.email || "Sin correo",
        telefono:
          telLimpioTexto && telLimpioTexto.toUpperCase() !== "SIN TELÉFONO"
            ? telLimpioTexto
            : "N/A",
        envioWhatsapp: false,
      };
    });

    if (typeof _waTrace === "function") {
      _waTrace("1. listaDestinatarios creada", {
        total: listaDestinatarios.length,
        estados: listaDestinatarios.map((d, i) => ({
          i,
          nombre: d.nombre,
          tel: d.telefono,
          envioWhatsapp: d.envioWhatsapp,
        })),
      });
    }

    const firestoreInst =
      typeof db !== "undefined" && db && db.type === "firestore"
        ? db
        : window.db && window.db.type === "firestore"
          ? window.db
          : null;

    if (!firestoreInst) {
      throw new Error("No se encontró instancia válida de Firestore (db).");
    }

    // Resolver teléfono registrado del usuario autenticado desde users/<uid>
    let telefonoEmisor = "";
    let emisorUid = "";
    try {
      const authMod =
        await import("https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js");
      const authInst =
        typeof auth !== "undefined" && auth ? auth : authMod.getAuth();
      const usuarioActual = authInst?.currentUser || null;

      if (usuarioActual?.uid) {
        emisorUid = usuarioActual.uid;
        let fnDoc = typeof doc !== "undefined" ? doc : window.doc;
        let fnGetDoc = typeof getDoc !== "undefined" ? getDoc : window.getDoc;
        if (!fnDoc || !fnGetDoc) {
          const fsMod =
            await import("https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js");
          fnDoc = fnDoc || fsMod.doc;
          fnGetDoc = fnGetDoc || fsMod.getDoc;
        }
        const userSnap = await fnGetDoc(
          fnDoc(firestoreInst, "users", usuarioActual.uid),
        );
        if (userSnap.exists()) {
          telefonoEmisor = _normalizarTelefonoRegistrado(
            userSnap.data()?.phone,
          );
        }
      }
    } catch (errUser) {
      console.warn(
        "⚠️ [VariUs VIP]: No se pudo leer el teléfono del usuario en users/<uid>:",
        errUser,
      );
    }
    telefonoEmisor = telefonoEmisor || TELEFONO_RESPALDO_EMPRESA;

    if (typeof _waTrace === "function") {
      _waTrace("2. Payload antes de addDoc", {
        totalEnviados: seleccionados.length,
        estados: listaDestinatarios.map((d, i) => ({
          i,
          envioWhatsapp: d.envioWhatsapp,
        })),
      });
    }

    const nuevoDoc = await addDoc(
      collection(firestoreInst, "newsletter_history"),
      {
        asunto,
        cuerpo: cuerpoFinal,
        canalUtilizado: canalActual,
        totalEnviados: seleccionados.length,
        urlAdjunta,
        telefonoEmisor,
        ...(emisorUid ? { emisorUid } : {}),
        fechaDespacho: serverTimestamp(),
        destinatarios: listaDestinatarios,
      },
    );

    // Sincronizar telefonoEmisor y estado de envío en catalogos_medida si hay ?id= en urlAdjunta
    const idCatalogoAdjunto = _extraerIdCatalogoDesdeUrl(urlAdjunta);
    if (idCatalogoAdjunto) {
      try {
        let fnDoc = typeof doc !== "undefined" ? doc : window.doc;
        let fnUpdateDoc =
          typeof updateDoc !== "undefined" ? updateDoc : window.updateDoc;
        if (!fnDoc || !fnUpdateDoc) {
          const fsMod =
            await import("https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js");
          fnDoc = fnDoc || fsMod.doc;
          fnUpdateDoc = fnUpdateDoc || fsMod.updateDoc;
        }
        let fnIncrement =
          typeof increment !== "undefined" ? increment : window.increment;
        if (!fnIncrement) {
          const fsMod =
            await import("https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js");
          fnIncrement = fsMod.increment;
        }
        await fnUpdateDoc(
          fnDoc(firestoreInst, "catalogos_medida", idCatalogoAdjunto),
          {
            telefonoEmisor,
            ...(emisorUid ? { emisorUid } : {}),
            statusEnvio: "ENVIADO",
            fechaEnvio: serverTimestamp(),
            enviosCount: fnIncrement(1),
          },
        );
      } catch (errCat) {
        console.warn(
          `⚠️ [VariUs VIP]: No se pudo sincronizar telefonoEmisor en catalogos_medida/${idCatalogoAdjunto}:`,
          errCat,
        );
      }
    }

    if (window._mapaHistorialBoletines instanceof Map) {
      window._mapaHistorialBoletines.set(nuevoDoc.id, {
        asunto,
        cuerpo: cuerpoFinal,
        urlAdjunta,
        telefonoEmisor,
        destinatarios: [...listaDestinatarios],
      });
    }

    // Abrir ÚNICAMENTE el primer destinatario con teléfono válido y marcar solo ese en true
    if (canalActual === "WHATSAPP") {
      const primerIdx = listaDestinatarios.findIndex((item) =>
        Boolean(
          typeof _waDigitosVarius === "function"
            ? _waDigitosVarius(item.telefono || "")
            : "",
        ),
      );

      if (primerIdx !== -1) {
        const destPrimero = listaDestinatarios[primerIdx];
        const digitosPrimero =
          typeof _waDigitosVarius === "function"
            ? _waDigitosVarius(destPrimero.telefono || "")
            : "";
        const msgPrimero =
          typeof _waTextoVarius === "function"
            ? _waTextoVarius({
                nombre: destPrimero.nombre || "Cliente VIP",
                asunto,
                cuerpo: cuerpoFinal,
                urlAdjunta,
                saludo: false,
              })
            : cuerpoFinal;

        const urlPrimero = `https://wa.me/${digitosPrimero}?text=${encodeURIComponent(msgPrimero)}`;

        if (typeof _waTrace === "function") {
          _waTrace("3. Marcando primerIdx vía _waMarcarYGuardarUno", {
            docId: nuevoDoc.id,
            primerIdx,
          });
        }

        await _waMarcarYGuardarUno(
          nuevoDoc.id,
          listaDestinatarios,
          primerIdx,
          urlPrimero,
        );
      }

      if (typeof _waRenderizarBarraSiguientePendiente === "function") {
        _waRenderizarBarraSiguientePendiente(
          nuevoDoc.id,
          asunto,
          cuerpoFinal,
          urlAdjunta,
          listaDestinatarios,
        );
      }
    }

    window.loteSuscriptoresSeleccionados = [];

    if (typeof window.cerrarModalRedactorNews === "function") {
      window.cerrarModalRedactorNews();
    } else {
      if (asuntoInput) asuntoInput.value = "";
      if (cuerpoTextarea) cuerpoTextarea.value = "";
      if (enlaceInput) enlaceInput.value = "";
      if (modalInstance) modalInstance.classList.add("hidden");
    }

    document
      .querySelectorAll(
        ".dynamic-subscriber-checkbox:checked, .checkbox-suscriptor-vip:checked, .checkbox-cliente-lead:checked",
      )
      .forEach((cb) => {
        cb.checked = false;
        const tarjeta = cb.closest(
          ".w-full, .tarjeta-suscriptor, div[class*='rounded-[2rem]']",
        );
        if (tarjeta) {
          tarjeta.classList.remove(
            "ring-2",
            "ring-purple-500",
            "scale-[1.02]",
            "shadow-lg",
          );
        }
      });

    if (typeof window.lanzarNotificacionVarius === "function") {
      window.lanzarNotificacionVarius();
    }
  } catch (err) {
    console.error("❌ Error en procederConDespachoMasivoReal:", err);
    if (typeof window._notificarVariusBoletin === "function") {
      window._notificarVariusBoletin(
        "Error al procesar el boletín en Firestore.",
        "error",
        "ERROR DE DESPACHO",
      );
    } else {
      alert("⚠️ Error al procesar el boletín.");
    }
  } finally {
    if (btnDespachar) {
      btnDespachar.disabled = false;
      btnDespachar.innerHTML =
        htmlOriginal ||
        `<i class="fa-solid fa-paper-plane text-xs"></i> Despachar Boletin`;
    }
  }
};

(function () {
  const DOMINIO_CATALOGO_VIP = "https://variusonline.com/";

  const _normalizarTextoVIP = (txt = "") =>
    String(txt || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();

  const _generarSlugVIP = (txt = "propuesta-vip") =>
    String(txt || "propuesta-vip")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 36) || "propuesta-vip";

  const _resolverDbVIP = () =>
    typeof db !== "undefined" && db && db.type === "firestore"
      ? db
      : window.db && window.db.type === "firestore"
        ? window.db
        : null;

  const _construirUrlCatalogoVIP = (idDoc = "") => {
    const limpios = String(idDoc || "").trim();
    if (!limpios) return "https://variusonline.com/catalogo.html";
    return `https://variusonline.com/catalogo.html?id=${encodeURIComponent(limpios)}`;
  };

  const _construirUrlPreviewLocalVIP = (idDoc = "") => {
    const limpios = String(idDoc || "").trim();
    if (!limpios) return `${window.location.origin}/catalogo.html`;
    return `${window.location.origin}/catalogo.html?id=${encodeURIComponent(limpios)}`;
  };

  async function _obtenerCatalogosMedidaVIP(forzarRecarga = false) {
    if (
      !forzarRecarga &&
      Array.isArray(window._cacheCatalogosMedidaVIP) &&
      window._cacheCatalogosMedidaVIP.length > 0
    ) {
      return window._cacheCatalogosMedidaVIP;
    }

    const firestoreInst = _resolverDbVIP();
    if (!firestoreInst) return window._cacheCatalogosMedidaVIP || [];

    try {
      let funcionGetDocs =
        typeof getDocs !== "undefined" ? getDocs : window.getDocs;
      if (!funcionGetDocs) {
        const mod =
          await import("https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js");
        funcionGetDocs = mod.getDocs;
      }

      const snap = await funcionGetDocs(
        collection(firestoreInst, "catalogos_medida"),
      );
      const lista = [];

      if (snap && typeof snap.forEach === "function") {
        snap.forEach((docSnap) => {
          const data = docSnap.data() || {};
          const estado = String(data.status || "ACTIVO")
            .trim()
            .toUpperCase();
          if (estado === "INACTIVO" || estado === "ARCHIVADO") return;

          lista.push({
            id: docSnap.id,
            clienteDestino: String(data.clienteDestino || "").trim(),
            tituloCatalogo: String(
              data.tituloCatalogo || data.titulo || docSnap.id,
            ).trim(),
            descripcion: String(data.descripcion || "").trim(),
            url: _construirUrlCatalogoVIP(docSnap.id),
          });
        });
      }

      window._cacheCatalogosMedidaVIP = lista;
      return lista;
    } catch (err) {
      console.warn("⚠️ [VariUs VIP]: No se pudo cargar catalogos_medida:", err);
      return window._cacheCatalogosMedidaVIP || [];
    }
  }

  function _ordenarCatalogosPorContexto(catalogos = []) {
    const lote = Array.isArray(window.loteSuscriptoresSeleccionados)
      ? window.loteSuscriptoresSeleccionados
      : [];
    const nombresLote = lote.map((s) => _normalizarTextoVIP(s?.nombre || ""));
    const catsLote = Array.isArray(window.categoriasLoteActual)
      ? window.categoriasLoteActual.map((c) => _normalizarTextoVIP(c))
      : [];

    const scoreCatalogo = (cat) => {
      let score = 0;
      const clienteNorm = _normalizarTextoVIP(cat.clienteDestino);
      const textoNorm = _normalizarTextoVIP(
        `${cat.clienteDestino} ${cat.tituloCatalogo} ${cat.descripcion} ${cat.id}`,
      );

      if (
        clienteNorm &&
        nombresLote.some(
          (n) => n && (clienteNorm.includes(n) || n.includes(clienteNorm)),
        )
      ) {
        score += 20;
      }
      if (catsLote.some((c) => c && textoNorm.includes(c))) {
        score += 10;
      }
      return score;
    };

    return [...catalogos].sort((a, b) => scoreCatalogo(b) - scoreCatalogo(a));
  }

  async function _poblarSelectorCatalogosVIP(
    idSeleccionado = "",
    forzar = false,
  ) {
    const selectEl = document.getElementById("selector-catalogo-vip-existente");
    if (!selectEl) return;

    const catalogosRaw = await _obtenerCatalogosMedidaVIP(forzar);
    const ordenados = _ordenarCatalogosPorContexto(catalogosRaw);

    const valorActual = idSeleccionado || selectEl.value || "";
    const fragment = document.createDocumentFragment();

    const optDefault = document.createElement("option");
    optDefault.value = "";
    optDefault.textContent = `— Catálogos VIP (${ordenados.length}) —`;
    fragment.appendChild(optDefault);

    ordenados.forEach((cat) => {
      const opt = document.createElement("option");
      opt.value = cat.id;
      const etiquetaCliente = cat.clienteDestino
        ? `${cat.clienteDestino} · `
        : "";
      const textoCompleto = `${etiquetaCliente}${cat.tituloCatalogo} (${cat.id})`;
      opt.textContent =
        textoCompleto.length > 42
          ? `${textoCompleto.slice(0, 39)}...`
          : textoCompleto;
      opt.title = textoCompleto;
      opt.dataset.url = cat.url;
      if (cat.id === valorActual) opt.selected = true;
      fragment.appendChild(opt);
    });

    selectEl.innerHTML = "";
    selectEl.appendChild(fragment);
  }

  function _renderizarPrevisualizacionVIP(estadoEl, idCatalogo = "") {
    if (!estadoEl) return;

    if (!idCatalogo) {
      estadoEl.className =
        "mt-1.5 text-[10px] font-medium text-slate-500 flex items-center gap-1 min-w-0";
      estadoEl.innerHTML = `<i class="fa-solid fa-circle-info text-[10px] shrink-0"></i><span class="truncate">Elige un catálogo existente, créalo con IA o deja el enlace vacío/manual.</span>`;
      return;
    }

    const urlPreview = _construirUrlPreviewLocalVIP(idCatalogo);
    estadoEl.className =
      "mt-1.5 text-[10px] font-bold text-emerald-700 flex items-center gap-1.5 min-w-0";
    estadoEl.innerHTML = `
    <i class="fa-solid fa-eye text-[10px] shrink-0"></i>
    <a href="${urlPreview}" target="_blank" rel="noopener noreferrer"
      class="underline hover:text-emerald-900 truncate"
      title="Previsualizar catálogo en este entorno: ${urlPreview}">
      Previsualizar catálogo VIP: ${idCatalogo}
    </a>
  `;
  }

  window.seleccionarCatalogoVIPExistente = function (idCatalogo) {
    const inputEnlace = document.getElementById("nuevo-campana-catalogo");
    const estadoEl = document.getElementById("estado-asistente-catalogo-vip");
    if (!inputEnlace) return;

    if (!idCatalogo) {
      inputEnlace.value = "";
      inputEnlace.dispatchEvent(new Event("input", { bubbles: true }));
      _renderizarPrevisualizacionVIP(estadoEl, "", "");
      return;
    }

    const urlReal = _construirUrlCatalogoVIP(idCatalogo);
    inputEnlace.value = urlReal;
    inputEnlace.dispatchEvent(new Event("input", { bubbles: true }));
    _renderizarPrevisualizacionVIP(estadoEl, idCatalogo, urlReal);
  };

  window.generarCatalogoVIPDesdeCampanaConIA = async function () {
    const inputEnlace = document.getElementById("nuevo-campana-catalogo");
    const btnGenerarCat = document.getElementById(
      "btn-generar-catalogo-vip-ia",
    );
    const estadoEl = document.getElementById("estado-asistente-catalogo-vip");

    if (typeof window.guardarCatalogoAMedida !== "function") {
      alert("⚠️ No está disponible guardarCatalogoAMedida.");
      return;
    }

    const setEstado = (html, clase = "text-purple-700") => {
      if (!estadoEl) return;
      estadoEl.className = `mt-1.5 text-[10px] font-bold ${clase} flex items-center gap-1 min-w-0`;
      estadoEl.innerHTML = html;
    };

    const htmlPrevio = btnGenerarCat ? btnGenerarCat.innerHTML : "";
    if (btnGenerarCat) {
      btnGenerarCat.disabled = true;
      btnGenerarCat.innerHTML = `<i class="fa-solid fa-circle-notch animate-spin text-[10px]"></i> <span>Creando...</span>`;
    }

    try {
      setEstado(
        `<i class="fa-solid fa-wand-magic-sparkles shrink-0"></i> <span class="truncate">Analizando cliente, categorías e inventario ACTIVE...</span>`,
        "text-purple-700",
      );

      if (typeof cargarCacheProductosDesdeFirestore === "function") {
        await cargarCacheProductosDesdeFirestore();
      }

      const inventario =
        Array.isArray(window.listaProductosCloud) &&
        window.listaProductosCloud.length > 0
          ? window.listaProductosCloud
          : typeof cacheProductosInventario !== "undefined" &&
              Array.isArray(cacheProductosInventario)
            ? cacheProductosInventario
            : [];

      if (inventario.length === 0) {
        throw new Error(
          "No hay productos ACTIVE disponibles para armar el catálogo.",
        );
      }

      const lote = Array.isArray(window.loteSuscriptoresSeleccionados)
        ? window.loteSuscriptoresSeleccionados
        : [];
      const clienteBase =
        lote.length === 1 && lote[0]?.nombre
          ? String(lote[0].nombre).trim().toUpperCase()
          : "CLIENTES VIP VARIUS";

      const categoriasLote = Array.isArray(window.categoriasLoteActual)
        ? window.categoriasLoteActual.filter(Boolean)
        : [];

      const categoriasDisponibles = [
        ...new Set(
          inventario
            .map((p) =>
              String(p?.category || p?.categoria || "")
                .trim()
                .toUpperCase(),
            )
            .filter((c) => c && c !== "GENERAL"),
        ),
      ];

      const categoriaPrincipal =
        categoriasLote[0] || categoriasDisponibles[0] || "SELECCIÓN VIP";

      let propuesta = {
        titulo: `PROPUESTA VIP — ${String(categoriaPrincipal).toUpperCase()}`,
        slug: _generarSlugVIP(`${clienteBase}-${categoriaPrincipal}`),
        descripcion: `Selección exclusiva preparada para ${clienteBase} con enfoque en ${(categoriasLote.length ? categoriasLote : [categoriaPrincipal]).join(" y ")}, disponibilidad inmediata y atención preferencial.`,
        categoriasAfin: categoriasLote.length
          ? categoriasLote
          : [categoriaPrincipal],
      };

      const apiKey = window.VARIUS_IA_CONFIG?.API_KEY;
      const modelo = window.VARIUS_IA_CONFIG?.MODELO || "gemini-2.5-flash";

      if (apiKey) {
        try {
          const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${apiKey}`;
          const prompt = `Eres el asistente comercial de VariUs (variusonline.com).
Genera una propuesta de catálogo a medida con estos datos:
- Cliente / Audiencia: ${clienteBase}
- Categorías detectadas: ${categoriasLote.length ? categoriasLote.join(", ") : "No especificadas"}
- Categorías en inventario: ${categoriasDisponibles.join(", ") || "Variadas"}
- Asunto o idea actual: ${document.getElementById("nuevo-campana-asunto")?.value || "Campaña VIP"}

Devuelve ÚNICAMENTE un JSON válido con estas llaves:
{
  "titulo": "Título corto en mayúsculas (máx 65 chars)",
  "slug": "slug-corto-minusculas-sin-espacios",
  "descripcion": "Descripción persuasiva breve (1-2 oraciones)",
  "categoriasAfin": ["CATEGORIA_1", "CATEGORIA_2"]
}`;

          const resp = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.45,
                maxOutputTokens: 500,
                responseMimeType: "application/json",
              },
            }),
          });

          if (resp.ok) {
            const jsonResp = await resp.json();
            const rawText =
              jsonResp?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
              "";
            const limpio = rawText
              .replace(/^```json\s*/i, "")
              .replace(/^```\s*/i, "")
              .replace(/\s*```$/, "")
              .trim();
            const parsed = JSON.parse(limpio);

            propuesta = {
              titulo: String(parsed.titulo || propuesta.titulo)
                .toUpperCase()
                .slice(0, 75),
              slug: _generarSlugVIP(parsed.slug || propuesta.slug),
              descripcion: String(
                parsed.descripcion || propuesta.descripcion,
              ).trim(),
              categoriasAfin: Array.isArray(parsed.categoriasAfin)
                ? parsed.categoriasAfin
                    .map((x) => String(x).trim())
                    .filter(Boolean)
                : propuesta.categoriasAfin,
            };
          }
        } catch (errIA) {
          console.warn(
            "⚠️ [VariUs VIP]: Fallback local al crear catálogo con IA:",
            errIA,
          );
        }
      }

      const catsNorm = (propuesta.categoriasAfin || []).map(
        _normalizarTextoVIP,
      );
      const productosOrdenados = [...inventario].sort((a, b) => {
        const txtA = _normalizarTextoVIP(
          `${a?.category || ""} ${a?.categoria || ""} ${a?.nombre || ""}`,
        );
        const txtB = _normalizarTextoVIP(
          `${b?.category || ""} ${b?.categoria || ""} ${b?.nombre || ""}`,
        );
        const scoreA =
          (catsNorm.some((c) => c && txtA.includes(c)) ? 10 : 0) +
          (a?.isCombo ? 4 : 0) +
          (a?.isOffer ? 3 : 0);
        const scoreB =
          (catsNorm.some((c) => c && txtB.includes(c)) ? 10 : 0) +
          (b?.isCombo ? 4 : 0) +
          (b?.isOffer ? 3 : 0);
        return scoreB - scoreA;
      });

      const productosSeleccionados = productosOrdenados
        .slice(0, Math.min(3, productosOrdenados.length))
        .map((prod) => ({
          id_producto: prod.id,
          cantidad: 1,
          descuento_aplicado: 0,
        }));

      const idUnico = `${propuesta.slug}-${Date.now().toString(36).slice(-4)}`;
      const guardado = await window.guardarCatalogoAMedida(idUnico, {
        cliente: clienteBase,
        titulo: propuesta.titulo,
        descripcion: propuesta.descripcion,
        productos: productosSeleccionados,
      });

      if (!guardado?.exito) {
        throw new Error("No se pudo guardar el catálogo en catalogos_medida.");
      }

      const urlFinalVIP = _construirUrlCatalogoVIP(idUnico);
      if (inputEnlace) {
        inputEnlace.value = urlFinalVIP;
        inputEnlace.dispatchEvent(new Event("input", { bubbles: true }));
      }

      window._cacheCatalogosMedidaVIP = [];
      await _poblarSelectorCatalogosVIP(idUnico, true);
      _renderizarPrevisualizacionVIP(estadoEl, idUnico, urlFinalVIP);
    } catch (err) {
      console.error("❌ [VariUs VIP]: Error generando catálogo con IA:", err);
      if (inputEnlace && !inputEnlace.value.trim()) {
        inputEnlace.value = DOMINIO_CATALOGO_VIP;
        inputEnlace.dispatchEvent(new Event("input", { bubbles: true }));
      }
      setEstado(
        `<i class="fa-solid fa-triangle-exclamation shrink-0"></i> <span class="truncate">${err?.message || "No se pudo generar el catálogo VIP."}</span>`,
        "text-rose-600",
      );
    } finally {
      if (btnGenerarCat) {
        btnGenerarCat.disabled = false;
        btnGenerarCat.innerHTML = htmlPrevio;
      }
    }
  };

  window.prepararAsistenteCatalogoVIP = function () {
    const inputEnlace = document.getElementById("nuevo-campana-catalogo");
    if (!inputEnlace) return;

    if (!document.getElementById("asistente-catalogo-vip-panel")) {
      const panel = document.createElement("div");
      panel.id = "asistente-catalogo-vip-panel";
      panel.className =
        "mt-2 p-2 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 w-full max-w-full min-w-0 overflow-hidden";

      panel.innerHTML = `
        <div class="flex flex-col sm:flex-row gap-1.5 w-full min-w-0">
          <select id="selector-catalogo-vip-existente"
            onchange="window.seleccionarCatalogoVIPExistente(this.value)"
            class="flex-1 min-w-0 w-full text-[11px] font-semibold bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-slate-700 truncate focus:outline-none focus:border-purple-500">
            <option value="">— Catálogos VIP —</option>
          </select>
          <button type="button" id="btn-generar-catalogo-vip-ia"
            onclick="window.generarCatalogoVIPDesdeCampanaConIA()"
            class="shrink-0 bg-purple-600 hover:bg-purple-700 text-white font-black text-[9px] uppercase tracking-wider px-2.5 py-1.5 rounded-lg transition-all active:scale-95 flex items-center justify-center gap-1 shadow-sm whitespace-nowrap">
            <i class="fa-solid fa-wand-magic-sparkles text-[9px]"></i>
            <span>Crear VIP IA</span>
          </button>
        </div>
        <div id="estado-asistente-catalogo-vip"
          class="text-[10px] font-medium text-slate-500 flex items-center gap-1 min-w-0">
          <i class="fa-solid fa-circle-info text-[10px] shrink-0"></i>
          <span class="truncate">Elige un catálogo existente, créalo con IA o deja el enlace vacío/manual.</span>
        </div>
      `;

      inputEnlace.insertAdjacentElement("afterend", panel);
    }

    _poblarSelectorCatalogosVIP("", false);
  };

  const _observadorLigeroModal = new MutationObserver(() => {
    const inputEnlace = document.getElementById("nuevo-campana-catalogo");
    if (
      inputEnlace &&
      !document.getElementById("asistente-catalogo-vip-panel")
    ) {
      window.prepararAsistenteCatalogoVIP();
    }
  });

  if (document.body) {
    _observadorLigeroModal.observe(document.body, {
      childList: true,
      subtree: true,
    });
  }

  if (typeof window.inyectarCamposModal === "function") {
    const _inyectarOriginal = window.inyectarCamposModal;
    window.inyectarCamposModal = function (...args) {
      const res = _inyectarOriginal.apply(this, args);
      setTimeout(() => window.prepararAsistenteCatalogoVIP(), 30);
      return res;
    };
  }
})();

window.abrirAuditoriaCampana = function (
  idDoc,
  destinatarios,
  cuerpoCodificado,
  urlAdjunta,
) {
  const listaDest = Array.isArray(destinatarios) ? destinatarios : [];

  if (typeof _waTrace === "function") {
    _waTrace("5. abrirAuditoriaCampana recibio", {
      idDoc,
      total: listaDest.length,
      estados: listaDest.map((d, i) => ({
        i,
        nombre: d?.nombre,
        envioWhatsapp: d?.envioWhatsapp,
        typoWhtsapp: d?.envioWhtsapp,
      })),
    });
  }

  const modal = document.getElementById("modal-auditoria-boletin");
  const titulo = document.getElementById("auditoria-campana-titulo");
  const lista = document.getElementById("lista-destinatarios-auditoria");
  if (!modal || !lista) return;

  const escapar = (v) =>
    String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  if (titulo) titulo.innerText = "Destinatarios del Boletín";

  let cuerpoOrig = "";
  try {
    cuerpoOrig = decodeURIComponent(cuerpoCodificado || "");
  } catch (_) {
    cuerpoOrig = cuerpoCodificado || "";
  }

  const regMapa =
    window._mapaHistorialBoletines instanceof Map && idDoc
      ? window._mapaHistorialBoletines.get(idDoc)
      : null;
  const asuntoCampana = regMapa?.asunto || "";

  let btnSig = document.getElementById("btn-siguiente-pendiente-wa");
  if (!btnSig && lista.parentElement) {
    btnSig = document.createElement("button");
    btnSig.id = "btn-siguiente-pendiente-wa";
    btnSig.type = "button";
    btnSig.className =
      "mb-3 w-full h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-500 text-white text-[11px] font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-all shadow-sm";
    lista.parentElement.insertBefore(btnSig, lista);
  }

  const actualizarBotonSiguiente = () => {
    if (!btnSig) return;
    const pendientesCount = listaDest.filter(
      (s) =>
        s &&
        s.envioWhatsapp !== true &&
        Boolean(
          typeof _waDigitosVarius === "function"
            ? _waDigitosVarius(s.telefono || "")
            : "",
        ),
    ).length;

    btnSig.disabled = pendientesCount === 0;
    btnSig.innerHTML =
      pendientesCount > 0
        ? `<i class="fa-brands fa-whatsapp text-xs"></i> <span>Siguiente Pendiente (${pendientesCount})</span>`
        : `<i class="fa-solid fa-check-double text-xs"></i> <span>Todos los WhatsApp enviados</span>`;
  };

  const urlsMap = new Map();
  lista.innerHTML = "";

  listaDest.forEach((sub, index) => {
    const nombre = sub?.nombre || "SUSCRIPTOR VIP";
    const email = sub?.email || "Sin correo";
    const telRaw = sub?.telefono || "";
    const enviado = sub?.envioWhatsapp === true;
    const digitos =
      typeof _waDigitosVarius === "function" ? _waDigitosVarius(telRaw) : "";

    const textoWa =
      typeof _waTextoVarius === "function"
        ? _waTextoVarius({
            nombre,
            asunto: asuntoCampana,
            cuerpo: cuerpoOrig,
            urlAdjunta,
            saludo: true,
          })
        : cuerpoOrig;
    const urlWa = digitos
      ? `https://wa.me/${digitos}?text=${encodeURIComponent(textoWa)}`
      : "";
    if (digitos && urlWa) urlsMap.set(index, urlWa);

    const fila = document.createElement("div");
    fila.id = `fila-suscriptor-${index}`;
    fila.className = enviado
      ? "bg-gradient-to-r from-emerald-50/80 to-teal-50/60 border border-emerald-200/80 rounded-2xl p-3.5 flex items-center justify-between gap-4 transition-all"
      : "bg-gradient-to-r from-white via-pink-50/30 to-rose-50/30 border border-pink-200/70 rounded-2xl p-3.5 flex items-center justify-between gap-4 hover:border-pink-300 transition-all shadow-2xs";

    fila.innerHTML = `
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-2">
          <span class="text-xs font-black text-slate-950 uppercase truncate">${escapar(nombre)}</span>
          <span class="text-[10px] bg-gradient-to-r from-pink-100 to-rose-100 text-rose-700 border border-pink-200 px-2 py-0.5 rounded-full font-black tracking-wider">VIP</span>
        </div>
        <span class="text-[11px] text-slate-600 font-medium font-mono block truncate mt-0.5">${escapar(email)}</span>
      </div>
      <div class="flex items-center gap-2 flex-shrink-0">
        ${
          digitos
            ? enviado
              ? `
                <span class="text-[11px] font-mono text-slate-700 font-bold bg-white px-2.5 py-1 rounded-lg border border-emerald-200/80 shadow-2xs">${escapar(telRaw)}</span>
                <span class="h-7 px-3 bg-emerald-100 text-emerald-800 border border-emerald-200 font-black text-[10px] uppercase tracking-wider rounded-xl flex items-center justify-center gap-1 cursor-default">
                  <i class="fa-solid fa-check text-[11px] text-emerald-700"></i>
                  <span>Enviado</span>
                </span>
              `
              : `
                <span class="text-[11px] font-mono text-slate-700 font-bold bg-white px-2.5 py-1 rounded-lg border border-pink-200/80 shadow-2xs">${escapar(telRaw)}</span>
                <button type="button" data-index="${index}"
                  class="btn-enviar-wa h-7 px-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 disabled:opacity-60 text-white font-black text-[10px] uppercase tracking-wider rounded-xl shadow-sm shadow-emerald-500/20 transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-95">
                  <i class="fa-brands fa-whatsapp text-xs"></i>
                  <span>Enviar</span>
                </button>
              `
            : `
              <span class="text-[10px] font-black text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200 uppercase tracking-tight">Sin Teléfono</span>
            `
        }
      </div>
    `;

    const btnEnv = fila.querySelector(".btn-enviar-wa");
    if (btnEnv && digitos) {
      btnEnv.addEventListener("click", async () => {
        if (btnEnv.disabled) return;
        btnEnv.disabled = true;
        if (btnSig) btnSig.disabled = true;
        try {
          await _waMarcarYGuardarUno(idDoc, listaDest, index, urlWa);
          actualizarBotonSiguiente();
          if (typeof _waRenderizarBarraSiguientePendiente === "function") {
            _waRenderizarBarraSiguientePendiente(
              idDoc,
              asuntoCampana,
              cuerpoOrig,
              urlAdjunta,
              listaDest,
            );
          }
        } finally {
          if (document.body.contains(btnEnv)) {
            btnEnv.disabled = false;
          }
          actualizarBotonSiguiente();
        }
      });
    }

    lista.appendChild(fila);
  });

  if (btnSig) {
    btnSig.onclick = async () => {
      if (btnSig.disabled) return;
      btnSig.disabled = true;
      try {
        const idxPend = listaDest.findIndex(
          (s) =>
            s &&
            s.envioWhatsapp !== true &&
            Boolean(
              typeof _waDigitosVarius === "function"
                ? _waDigitosVarius(s.telefono || "")
                : "",
            ),
        );
        if (idxPend === -1) return;
        await _waMarcarYGuardarUno(
          idDoc,
          listaDest,
          idxPend,
          urlsMap.get(idxPend),
        );
        actualizarBotonSiguiente();
        if (typeof _waRenderizarBarraSiguientePendiente === "function") {
          _waRenderizarBarraSiguientePendiente(
            idDoc,
            asuntoCampana,
            cuerpoOrig,
            urlAdjunta,
            listaDest,
          );
        }
      } finally {
        actualizarBotonSiguiente();
      }
    };
  }

  actualizarBotonSiguiente();

  if (typeof _waRefrescarContadores === "function") {
    _waRefrescarContadores(idDoc, listaDest);
  }
  modal.classList.remove("hidden");
  modal.classList.add("flex");
};

function marcarComoEnviadoVisual(index) {
  const fila = document.getElementById(`fila-suscriptor-${index}`);
  if (!fila) return;
  fila.className =
    "bg-gradient-to-r from-emerald-50/80 to-teal-50/60 border border-emerald-200/80 rounded-2xl p-3.5 flex items-center justify-between gap-4 transition-all";
  const btn = fila.querySelector(".btn-enviar-wa");
  if (btn) {
    btn.disabled = true;
    btn.style.pointerEvents = "none";
    btn.className =
      "h-7 px-3 bg-emerald-100 text-emerald-800 border border-emerald-200 font-black text-[10px] uppercase tracking-wider rounded-xl flex items-center justify-center gap-1 cursor-default";
    btn.innerHTML = `<i class="fa-solid fa-check text-[11px] text-emerald-700"></i> <span>Enviado</span>`;
  }
}

window.marcarComoEnviado = marcarComoEnviadoVisual;

async function actualizarEstadoEnFirestore(
  idDoc,
  arrayDestinatariosActualizado,
) {
  const _waLog = (etapa, datos) => {
    console.log(`[WA-DEBUG] ${etapa}:`, datos);
  };

  if (!idDoc || !Array.isArray(arrayDestinatariosActualizado)) {
    _waLog("updateDoc omitido por parametros invalidos", {
      idDoc,
      esArray: Array.isArray(arrayDestinatariosActualizado),
    });
    return false;
  }

  const firestoreInst =
    typeof db !== "undefined" && db && db.type === "firestore"
      ? db
      : window.db && window.db.type === "firestore"
        ? window.db
        : null;

  if (!firestoreInst) {
    _waLog("error en updateDoc", {
      idDoc,
      error: "No se encontró instancia válida de Firestore (db).",
    });
    return false;
  }

  _waLog("antes de updateDoc", {
    idDoc,
    estados: arrayDestinatariosActualizado.map((d, i) => ({
      i,
      nombre: d?.nombre,
      envioWhatsapp: d?.envioWhatsapp,
    })),
  });

  try {
    const docRef = doc(firestoreInst, "newsletter_history", idDoc);
    await updateDoc(docRef, {
      destinatarios: arrayDestinatariosActualizado,
    });
    _waLog("despues de updateDoc ok", {
      idDoc,
      totalTrues: arrayDestinatariosActualizado.filter(
        (d) => d?.envioWhatsapp === true,
      ).length,
    });
    return true;
  } catch (error) {
    console.error("❌ Error al actualizar destinatarios en Firestore:", error);
    _waLog("error en updateDoc", {
      idDoc,
      error: error?.message || String(error),
    });
    return false;
  }
}
