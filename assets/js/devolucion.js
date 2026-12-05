import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-app.js";
import {
  collection,
  connectFirestoreEmulator,
  doc,
  getDocs,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
// 🔗 FORZAR NUBE DE PRODUCCIÓN (Cero emulador local)
const USAR_EMULADOR = false;

if (location.hostname === "127.0.0.1" || location.hostname === "localhost") {
  if (USAR_EMULADOR) {
    const puertoEmulador = 8080;
    try {
      connectFirestoreEmulator(db, "127.0.0.1", puertoEmulador);
      console.log(
        `🔗 [VARIUS DESPACHO] Conectado al Emulador de Firestore en puerto: ${puertoEmulador}`,
      );
    } catch (e) {
      console.warn("⚠️ El emulador ya estaba conectado:", e);
    }
  } else {
    console.log(
      "☁️ [VARIUS DESPACHO] Apuntando directamente a la NUBE de Producción.",
    );
  }
}
const selectMotorizado = document.getElementById("select-motorizado");
const tipoMotorizadoLabel = document.getElementById("tipo-motorizado");
const telMotorizadoLabel = document.getElementById("tel-motorizado");
const listaContenedorDinamico = document.getElementById(
  "lista-productos-asignados",
);
const tablaDevolucionesBody = document.getElementById(
  "tabla-devoluciones-body",
);
const containerBtnLote = document.getElementById("container-btn-lote");
const btnProcesarLote = document.getElementById("btn-procesar-lote");
const countLoteSpan = document.getElementById("count-lote");
const filterMotorizado = document.getElementById("filter-motorizado");
const filterProducto = document.getElementById("filter-producto");
const filterConcepto = document.getElementById("filter-concepto");
const btnResetFilters = document.getElementById("btn-reset-filters");
const acordeonWrapper = document.querySelector(".filtros-acordeon-wrapper");
const btnToggleFiltros = document.getElementById("btn-toggle-filtros");
const badgeFiltrosActivos = document.getElementById("badge-filtros-activos");
let motorizadosActivosMap = new Map();
let catalogoMaestroImagenesMap = new Map();
let catalogoNombresImagenesMap = new Map();
let todasLasDevoluciones = []; // Única declaración global válida
let productosEnCola = [];
if (btnToggleFiltros) {
  btnToggleFiltros.addEventListener("click", () => {
    acordeonWrapper.classList.toggle("abierto");
  });
}

function mostrarNotificacion(mensaje, tipo = "success") {
  const existente = document.querySelector(".toast-notification");
  if (existente) {
    existente.remove();
  }
  const toast = document.createElement("div");
  toast.className = `toast-notification ${tipo} animate-fade-in`;
  const titulo = tipo === "success" ? "ÉXITO" : "ERROR";
  const icon =
    tipo === "success"
      ? '<i class="fa-solid fa-circle-check"></i>'
      : '<i class="fa-solid fa-circle-xmark"></i>';
  toast.innerHTML = `
        <div class="toast-icon-wrapper">
            ${icon}
        </div>
        <div class="toast-text-wrapper">
            <span class="toast-title">${titulo}</span>
            <span class="toast-message">${mensaje}</span>
        </div>
    `;
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translate(-50%, -20px)";
    toast.style.transition = "opacity 0.3s ease, transform 0.3s ease";
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

async function cargarCatalogoMaestroImagenes() {
  try {
    console.log(
      "🔍 Cargando catálogo maestro de imágenes desde la colección 'product'...",
    );
    catalogoMaestroImagenesMap.clear();
    catalogoNombresImagenesMap.clear();

    // Apuntamos directamente a la colección real confirmada en Firebase: "product"
    const productosSnapshot = await getDocs(collection(db, "product"));

    productosSnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      let imgUrl = "";

      if (
        data.imageUrls &&
        Array.isArray(data.imageUrls) &&
        data.imageUrls.length > 0
      ) {
        imgUrl = data.imageUrls[0];
      } else if (
        data.images &&
        Array.isArray(data.images) &&
        data.images.length > 0
      ) {
        imgUrl = data.images[0];
      } else if (data.imageUrl) {
        imgUrl = data.imageUrl;
      }

      if (imgUrl && data.name) {
        catalogoMaestroImagenesMap.set(docSnap.id, imgUrl);
        const nombreKey = normalizarNombre(data.name);
        if (nombreKey) {
          catalogoNombresImagenesMap.set(nombreKey, imgUrl);
        }
      }
    });

    console.log(
      `✅ ¡Catálogo mapeado con éxito! Total productos con imagen en memoria: ${catalogoNombresImagenesMap.size}`,
    );
  } catch (error) {
    console.error("❌ Error al cargar el catálogo maestro de imágenes:", error);
  }
}
async function cargarMotorizadosConDespachos() {
  try {
    const despachosQuery = query(
      collection(db, "despachos"),
      where("status", "==", "completado"),
    );
    const despachosSnapshot = await getDocs(despachosQuery);
    if (despachosSnapshot.empty) {
      selectMotorizado.innerHTML =
        '<option value="">No hay motorizados con mercancía</option>';
      return;
    }
    const motorizadosIdsConMercancia = new Set();
    despachosSnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      if (data.items && Array.isArray(data.items) && data.motorizadoId) {
        const tieneSaldoPendiente = data.items.some((item) => {
          const devuelto = item.cantidadDevuelta || 0;
          return item.cantidad - devuelto > 0;
        });
        if (tieneSaldoPendiente) {
          motorizadosIdsConMercancia.add(data.motorizadoId);
        }
      }
    });
    if (motorizadosIdsConMercancia.size === 0) {
      selectMotorizado.innerHTML =
        '<option value="">No hay motorizados con mercancía pendiente</option>';
      return;
    }
    selectMotorizado.innerHTML =
      '<option value="">-- Seleccione un motorizado --</option>';
    motorizadosActivosMap.clear();
    const motorizadosSnapshot = await getDocs(collection(db, "motorizados"));
    const usuariosSnapshot = await getDocs(collection(db, "users"));
    for (const id of motorizadosIdsConMercancia) {
      let motoData = null;
      motorizadosSnapshot.forEach((mDoc) => {
        if (mDoc.id === id) {
          motoData = { id: mDoc.id, ...mDoc.data() };
        }
      });
      if (!motoData) {
        usuariosSnapshot.forEach((uDoc) => {
          const uData = uDoc.data();
          if (uDoc.id === id || uData.motoId === id) {
            motoData = {
              id: id,
              nombre: uData.name || uData.nombre || "Sin Nombre",
              telefono: uData.phone || uData.telefono || "N/A",
              tipo: uData.tipoMotorizado || uData.tipo || "Moto",
            };
          }
        });
      }
      if (motoData) {
        motorizadosActivosMap.set(id, motoData);
        const option = document.createElement("option");
        option.value = id;
        option.textContent = motoData.nombre || motoData.Nombre || "Sin Nombre";
        selectMotorizado.appendChild(option);
      }
    }
  } catch (error) {
    console.error("Error al filtrar motorizados:", error);
  }
}
selectMotorizado.addEventListener("change", async (e) => {
  const motorizadoId = e.target.value;
  listaContenedorDinamico.innerHTML = "";
  productosEnCola = [];
  actualizarBotonLoteUI();
  if (!motorizadoId) {
    tipoMotorizadoLabel.textContent = "N/A";
    telMotorizadoLabel.textContent = "N/A";
    listaContenedorDinamico.innerHTML = `
            <div class="placeholder-empty">
                <i class="fa-solid fa-motorcycle"></i>
                <p>Selecciona un motorizado para visualizar sus productos pendientes.</p>
            </div>`;
    return;
  }
  const moto = motorizadosActivosMap.get(motorizadoId);
  if (!moto) return;
  tipoMotorizadoLabel.textContent = moto.tipo || moto.tipoMotorizado || "N/A";
  telMotorizadoLabel.textContent = moto.telefono || moto.phone || "N/A";
  try {
    const q = query(
      collection(db, "despachos"),
      where("status", "==", "completado"),
      where("motorizadoId", "==", motorizadoId),
    );
    const querySnapshot = await getDocs(q);
    let consolidadoProductos = {};
    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      const despachoId = docSnap.id;
      if (data.items && Array.isArray(data.items)) {
        data.items.forEach((item) => {
          const totalDevuelto = item.cantidadDevuelta || 0;
          const disponible = item.cantidad - totalDevuelto;
          if (disponible > 0) {
            if (!consolidadoProductos[item.id]) {
              const imgUrlCrucial =
                catalogoMaestroImagenesMap.get(item.id) || "";
              consolidadoProductos[item.id] = {
                id: item.id,
                nombre: item.nombre,
                sku: item.sku || "N/A",
                cantidad: 0,
                imagen: imgUrlCrucial,
                referenciasDespachos: [],
              };
            }
            consolidadoProductos[item.id].cantidad += disponible;
            consolidadoProductos[item.id].referenciasDespachos.push({
              despachoId: despachoId,
              itemIndex: data.items.findIndex((i) => i.id === item.id),
              disponibleEnDespacho: disponible,
              itemsCompletosOriginales: data.items,
            });
          }
        });
      }
    });
    const productosArray = Object.values(consolidadoProductos);
    if (productosArray.length === 0) {
      listaContenedorDinamico.innerHTML = `
                <div class="placeholder-empty">
                    <i class="fa-solid fa-circle-check" style="color: var(--accent-color, #10b981);"></i>
                    <p>Este motorizado no tiene productos pendientes por devolver.</p>
                </div>`;
      return;
    }
    productosArray.forEach((prod, idx) => {
      const card = document.createElement("div");
      // Añadimos el degradado por estilo en línea para garantizar que sobrescriba cualquier CSS estático
      card.className =
        "producto-item-card card-lote-mode animate-fade-in backdrop-blur-md p-5 rounded-[2.2rem] border border-pink-200/70 shadow-sm";
      card.style.background =
        "linear-gradient(to right, rgba(168, 85, 247, 0.15), rgba(236, 72, 153, 0.15), rgba(244, 63, 94, 0.15))";
      card.id = `card-prod-${idx}`;

      const imagenHTML = prod.imagen
        ? `<img src="${prod.imagen}" class="w-16 h-16 rounded-2xl object-cover border-2 border-pink-200 shadow-sm flex-shrink-0 bg-white" alt="${prod.nombre}">`
        : `<div class="w-16 h-16 rounded-2xl bg-white flex items-center justify-center text-slate-400 border-2 border-pink-200 shadow-sm flex-shrink-0"><i class="fa-solid fa-box text-base"></i></div>`;

      card.innerHTML = `
                <div class="producto-card-row-wrapper">
                    <div class="checkbox-lote-container">
                        <label class="custom-checkbox">
                            <input type="checkbox" id="check-${idx}" class="check-devolucion-lote" data-idx="${idx}">
                            <span class="checkmark"></span>
                        </label>
                    </div>
                    <div class="producto-card-image-col">
                        ${imagenHTML}
                    </div>
                    <div class="producto-card-content-col">
                        <div class="producto-item-header flex items-center justify-between">
                            <span class="product-name font-black text-slate-800 text-sm">${prod.nombre}</span>
                            <span class="product-qty text-xs font-bold text-slate-500 uppercase">En posesión: <strong class="text-indigo-600 text-sm sm:text-base font-black font-mono">${prod.cantidad}</strong> UND.</span>
                        </div>
                        <div class="action-grid actions-locked" id="actions-box-${idx}">
                            <div class="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-2xl border border-slate-200/60 shadow-inner w-fit">
                                <button type="button" onclick="window.cambiarCantidadDevolucion(${idx}, -1, ${prod.cantidad})" class="qty-btn" title="Disminuir"><i class="fa-solid fa-minus text-xs"></i></button>
                                <span id="cant-val-${idx}" class="w-8 text-center text-xs font-black text-slate-800 font-mono">1</span>
                                <input type="hidden" id="cant-${idx}" value="1">
                                <button type="button" onclick="window.cambiarCantidadDevolucion(${idx}, 1, ${prod.cantidad})" class="qty-btn" title="Aumentar"><i class="fa-solid fa-plus text-xs"></i></button>
                            </div>
                            <select id="concepto-${idx}" disabled>
                                <option value="Mal estado">⚠️ Mal estado</option>
                                <option value="Roto">💥 Roto</option>
                                <option value="No funciona">🔌 No funciona</option>
                                <option value="Devolución de cliente">👤 Cancelado por Cliente</option>
                            </select>
                        </div>
                        <div class="notes-container note-locked" id="notes-box-${idx}">
                            <i class="fa-regular fa-comment-dots note-icon"></i>
                            <input type="text" id="nota-${idx}" class="input-nota-producto" placeholder="Agregar una nota (opcional)..." data-idx="${idx}" disabled>
                            <button class="btn-clear-note" id="btn-clear-${idx}" style="display: none;" data-idx="${idx}">
                                <i class="fa-solid fa-circle-xmark"></i>
                            </button>
                        </div>
                    </div>
                </div>
            `;
      listaContenedorDinamico.appendChild(card);

      const checkbox = document.getElementById(`check-${idx}`);
      checkbox.addEventListener("change", (event) => {
        const targetCard = document.getElementById(`card-prod-${idx}`);
        const actionsBox = document.getElementById(`actions-box-${idx}`);
        const notesBox = document.getElementById(`notes-box-${idx}`);
        const inputCant = document.getElementById(`cant-${idx}`);
        const selectConcepto = document.getElementById(`concepto-${idx}`);
        const inputNota = document.getElementById(`nota-${idx}`);

        // 1. Eliminar cualquier duplicado previo de este índice con seguridad
        productosEnCola = productosEnCola.filter(
          (p) => String(p.indexUI) !== String(idx),
        );

        if (event.target.checked) {
          targetCard.classList.add("card-selected-lote");
          actionsBox.classList.remove("actions-locked");
          notesBox.classList.remove("note-locked");
          inputCant.disabled = false;
          selectConcepto.disabled = false;
          inputNota.disabled = false;

          // 2. Agregar una única vez
          productosEnCola.push({
            indexUI: idx,
            datosProducto: prod,
          });
        } else {
          targetCard.classList.remove("card-selected-lote");
          actionsBox.classList.add("actions-locked");
          notesBox.classList.add("note-locked");
          inputCant.disabled = true;
          selectConcepto.disabled = true;
          inputNota.disabled = true;
        }

        actualizarBotonLoteUI();
      });
    });
    document.querySelectorAll(".input-nota-producto").forEach((input) => {
      const idx = input.getAttribute("data-idx");
      const container = document.getElementById(`notes-box-${idx}`);
      const clearBtn = document.getElementById(`btn-clear-${idx}`);
      input.addEventListener("input", (e) => {
        const valor = e.target.value.trim();
        if (valor.length > 0) {
          container.classList.add("note-has-content");
          clearBtn.style.display = "flex";
        } else {
          container.classList.remove("note-has-content");
          clearBtn.style.display = "none";
        }
      });
    });
    document.querySelectorAll(".btn-clear-note").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const idx = e.currentTarget.getAttribute("data-idx");
        const input = document.getElementById(`nota-${idx}`);
        const container = document.getElementById(`notes-box-${idx}`);
        input.value = "";
        container.classList.remove("note-has-content");
        e.currentTarget.style.display = "none";
        input.focus();
      });
    });
  } catch (e) {
    console.error("Error al consolidar posesiones de despachos:", e);
  }
});

window.cambiarCantidadDevolucion = (idx, delta, maxStock) => {
  const inputHidden = document.getElementById(`cant-${idx}`);
  const spanVisual = document.getElementById(`cant-val-${idx}`);
  if (!inputHidden || !spanVisual) return;

  let actual = parseInt(inputHidden.value) || 1;
  let nuevo = actual + delta;
  if (nuevo >= 1 && nuevo <= maxStock) {
    inputHidden.value = nuevo;
    spanVisual.textContent = nuevo;
  }
};
function actualizarBotonLoteUI() {
  const totalSeleccionados = productosEnCola.length;
  if (totalSeleccionados > 0) {
    countLoteSpan.textContent = totalSeleccionados;
    containerBtnLote.style.display = "block";
  } else {
    containerBtnLote.style.display = "none";
  }
}
btnProcesarLote.addEventListener("click", async () => {
  if (productosEnCola.length === 0) return;
  const motorizadoId = selectMotorizado.value;
  const motorizado = motorizadosActivosMap.get(motorizadoId);
  if (!motorizado) return;
  for (const itemCola of productosEnCola) {
    const idx = itemCola.indexUI;
    const inputCantidad = document.getElementById(`cant-${idx}`);
    const selectConcepto = document.getElementById(`concepto-${idx}`);
    const inputNota = document.getElementById(`nota-${idx}`);
    const cantidadADevolver = parseInt(inputCantidad.value);
    const concepto = selectConcepto.value;
    const nota = inputNota.value.trim();
    const conceptosMermas = ["Mal estado", "Roto", "No funciona"];
    if (conceptosMermas.includes(concepto) && nota === "") {
      mostrarNotificacion(
        `Por favor, detalla la anomalía para "${itemCola.datosProducto.nombre}" en las notas.`,
        "error",
      );
      inputNota.focus();
      const container = document.getElementById(`notes-box-${idx}`);
      container.style.animation = "shakeError 0.4s ease";
      setTimeout(() => (container.style.animation = ""), 400);
      return;
    }
    if (
      isNaN(cantidadADevolver) ||
      cantidadADevolver <= 0 ||
      cantidadADevolver > itemCola.datosProducto.cantidad
    ) {
      mostrarNotificacion(
        `Cantidad inválida para "${itemCola.datosProducto.nombre}".`,
        "error",
      );
      inputCantidad.focus();
      return;
    }
    itemCola.cantidadValidada = cantidadADevolver;
    itemCola.conceptoValidado = concepto;
    itemCola.notaValidada = nota;
  }
  try {
    console.log("Iniciando procesamiento de transacción atómica por lote...");
    const batch = writeBatch(db);
    const nombreFinal = motorizado.nombre || motorizado.Nombre || "Sin Nombre";
    const tipoFinal =
      motorizado.tipo || motorizado.Tipo || motorizado.tipoMotorizado || "N/A";
    for (const itemCola of productosEnCola) {
      const prod = itemCola.datosProducto;
      let restantePorDescontar = itemCola.cantidadValidada;
      let idDelUltimoDespacho = "";
      for (const ref of prod.referenciasDespachos) {
        if (restantePorDescontar <= 0) break;
        const descontarDeEste = Math.min(
          ref.disponibleEnDespacho,
          restantePorDescontar,
        );
        const despachoRef = doc(db, "despachos", ref.despachoId);
        idDelUltimoDespacho = ref.despachoId;
        const itemsActualizados = ref.itemsCompletosOriginales.map(
          (item, idx) => {
            if (idx === ref.itemIndex) {
              const devueltoAnterior = item.cantidadDevuelta || 0;
              return {
                ...item,
                cantidadDevuelta: devueltoAnterior + descontarDeEste,
              };
            }
            return item;
          },
        );
        batch.update(despachoRef, { items: itemsActualizados });
        restantePorDescontar -= descontarDeEste;
      }
      const nuevaDevolucionRef = doc(collection(db, "devoluciones"));
      batch.set(nuevaDevolucionRef, {
        despachoId: idDelUltimoDespacho,
        motorizadoNombre: nombreFinal,
        motorizadoTipo: tipoFinal,
        productoNombre: prod.nombre,
        productoImagen: prod.imagen || "",
        cantidadDevuelta: itemCola.cantidadValidada,
        conceptoMerma: itemCola.conceptoValidado,
        nota: itemCola.notaValidada || "",
        fechaDevolucion: serverTimestamp(),
      });
    }
    await batch.commit();
    console.log("¡Transacción en lote completada con éxito!");
    mostrarNotificacion(
      `Se procesaron con éxito las devoluciones de (${productosEnCola.length}) productos.`,
    );
    await cargarMotorizadosConDespachos();
    selectMotorizado.value = "";
    selectMotorizado.dispatchEvent(new Event("change"));
  } catch (error) {
    console.error(
      "Error al procesar el lote de devoluciones en Firestore:",
      error,
    );
    mostrarNotificacion(
      "Ocurrió un problema procesando las transacciones.",
      "error",
    );
  }
});
function escucharHistorial() {
  try {
    const q = query(
      collection(db, "devoluciones"),
      orderBy("fechaDevolucion", "desc"),
    );
    onSnapshot(q, (snapshot) => {
      todasLasDevoluciones = [];
      if (snapshot.empty) {
        tablaDevolucionesBody.innerHTML = `<tr><td colspan="6" class="text-center text-muted">No hay registros de devoluciones.</td></tr>`;
        return;
      }
      snapshot.forEach((docSnap) => {
        todasLasDevoluciones.push({
          id: docSnap.id,
          ...docSnap.data(),
        });
      });
      poblarSelectoresFiltros(todasLasDevoluciones);
      aplicarFiltros();
    });
  } catch (e) {
    console.error("Error al escuchar historial de devoluciones:", e);
  }
}
function poblarSelectoresFiltros(devoluciones) {
  const motorizadoActual = filterMotorizado.value;
  const productoActual = filterProducto.value;
  const motorizadosUnicos = new Set();
  const productosUnicos = new Set();
  devoluciones.forEach((d) => {
    if (d.motorizadoNombre) motorizadosUnicos.add(d.motorizadoNombre);
    if (d.productoNombre) productosUnicos.add(d.productoNombre);
  });
  filterMotorizado.innerHTML =
    '<option value="">Todos los motorizados</option>';
  Array.from(motorizadosUnicos)
    .sort()
    .forEach((moto) => {
      const option = document.createElement("option");
      option.value = moto;
      option.textContent = moto;
      if (moto === motorizadoActual) option.selected = true;
      filterMotorizado.appendChild(option);
    });
  filterProducto.innerHTML = '<option value="">Todos los productos</option>';
  Array.from(productosUnicos)
    .sort()
    .forEach((prod) => {
      const option = document.createElement("option");
      option.value = prod;
      option.textContent = prod;
      if (prod === productoActual) option.selected = true;
      filterProducto.appendChild(option);
    });
}
function aplicarFiltros() {
  const motoSelected = filterMotorizado.value;
  const prodSelected = filterProducto.value;
  const conceptoSelected = filterConcepto.value;
  let filtrosActivosCount = 0;
  if (motoSelected) filtrosActivosCount++;
  if (prodSelected) filtrosActivosCount++;
  if (conceptoSelected) filtrosActivosCount++;
  if (filtrosActivosCount > 0) {
    badgeFiltrosActivos.textContent = `${filtrosActivosCount} activo${filtrosActivosCount > 1 ? "s" : ""}`;
    badgeFiltrosActivos.style.display = "inline-block";
  } else {
    badgeFiltrosActivos.style.display = "none";
  }
  const datosFiltrados = todasLasDevoluciones.filter((d) => {
    const cumpleMoto =
      !motoSelected ||
      (d.motorizadoNombre &&
        d.motorizadoNombre.toLowerCase() === motoSelected.toLowerCase());
    const cumpleProd =
      !prodSelected ||
      (d.productoNombre &&
        d.productoNombre.toLowerCase() === prodSelected.toLowerCase());
    const cumpleConcepto =
      !conceptoSelected ||
      (d.conceptoMerma &&
        d.conceptoMerma.toLowerCase() === conceptoSelected.toLowerCase());
    return cumpleMoto && cumpleProd && cumpleConcepto;
  });
  renderizarTablaFiltrada(datosFiltrados);
}
// --- FUNCIÓN DE NORMALIZACIÓN UNIVERSAL ---
function normalizarNombre(texto) {
  if (!texto) return "";
  return String(texto)
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Remueve tildes y acentos
    .replace(/[\-\–\—\/_.,]/g, " ") // Convierte guiones y símbolos en espacios
    .replace(/\s+/g, " "); // Compacta espacios múltiples en uno solo
}

function renderizarTablaFiltrada(datos) {
  // 1. Actualizar el contador en badge superior de forma segura
  const badgeContador = document.getElementById("badge-total-devoluciones");
  if (badgeContador) {
    const total = Array.isArray(datos) ? datos.length : 0;
    badgeContador.textContent = `${total} ${total === 1 ? "REGISTRO" : "REGISTROS"}`;
  }

  const contenedorDevoluciones = document.getElementById(
    "tabla-devoluciones-body",
  );
  if (!contenedorDevoluciones) return;

  contenedorDevoluciones.innerHTML = "";

  if (!Array.isArray(datos) || datos.length === 0) {
    contenedorDevoluciones.innerHTML = `
      <div class="text-center py-12 text-slate-400 font-bold uppercase tracking-wider text-[10px] bg-white/40 rounded-3xl border border-dashed border-pink-200 p-6">
        <i class="fa-solid fa-folder-open text-2xl mb-2 block opacity-40"></i>
        No se encontraron devoluciones que coincidan con los filtros aplicados.
      </div>`;
    return;
  }

  let htmlTarjetas = "";

  datos.forEach((d, index) => {
    try {
      // Formateo seguro de fecha
      let fechaStr = "Registrando...";
      if (d.fechaDevolucion && typeof d.fechaDevolucion.toDate === "function") {
        fechaStr = d.fechaDevolucion.toDate().toLocaleDateString("es-ES", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
      }

      // Nota opcional
      const notaHTML =
        d.nota && d.nota.trim() !== ""
          ? `<div class="mt-3 p-3 bg-white/90 border border-pink-200/60 rounded-2xl text-[11px] text-slate-600 font-medium flex items-start gap-2 shadow-inner">
             <i class="fa-solid fa-comment-dots text-purple-500 mt-0.5"></i>
             <div><strong class="uppercase text-[9px] text-slate-400 block tracking-wider">Nota del Operador:</strong> ${d.nota}</div>
           </div>`
          : "";

      // --- RESOLUCIÓN Y PRIORIZACIÓN MAESTRA DE IMAGEN ---
      let imagenParaHistorial = "";
      const nombreCrudo = d.productoNombre || d.nombre || "";
      const nombreBusqueda = normalizarNombre(nombreCrudo);

      console.log(
        `--- [EVALUACIÓN] Producto: "${nombreCrudo}" (Normalizado: "${nombreBusqueda}") ---`,
      );

      // 1. PRIORIDAD 1: Buscar primero en el Catálogo Maestro actual (más confiable y actualizado)
      if (
        nombreBusqueda &&
        typeof catalogoNombresImagenesMap !== "undefined" &&
        catalogoNombresImagenesMap instanceof Map
      ) {
        // Match exacto
        imagenParaHistorial =
          catalogoNombresImagenesMap.get(nombreBusqueda) || "";

        // Si no hay match exacto, búsqueda flexible
        if (!imagenParaHistorial) {
          for (const [key, url] of catalogoNombresImagenesMap.entries()) {
            if (key.includes(nombreBusqueda) || nombreBusqueda.includes(key)) {
              imagenParaHistorial = url;
              console.log(
                `✨ [MAPA] Match flexible exitoso con la clave: "${key}"`,
              );
              break;
            }
          }
        } else {
          console.log(
            `🎉 [MAPA] Match exacto encontrado en el catálogo maestro.`,
          );
        }
      }

      // 2. PRIORIDAD 2 (Respaldo): Si el catálogo no la tiene, intentamos usar la del registro histórico
      if (
        !imagenParaHistorial &&
        d.productoImagen &&
        typeof d.productoImagen === "string" &&
        d.productoImagen.trim() !== ""
      ) {
        imagenParaHistorial = d.productoImagen.trim();
        console.log(
          `📦 [RESPALDO] Usando imagen guardada en el registro de devolución.`,
        );
      }

      console.log(
        `🖼️ URL Final asignada para "${nombreCrudo}":`,
        imagenParaHistorial
          ? imagenParaHistorial
          : "❌ NINGUNA (Se usará icono por defecto)",
      );

      // --- RESOLUCIÓN FINAL CON AUDITORÍA DE CARGA DE IMAGEN ---
      let miniaturaHTML = "";
      if (imagenParaHistorial && imagenParaHistorial.trim() !== "") {
        // Añadimos un onerror nativo para detectar si la ruta da 404 (No encontrada)
        miniaturaHTML = `
          <img src="${imagenParaHistorial}"
               class="w-16 h-16 rounded-2xl object-cover border-2 border-pink-200 shadow-sm flex-shrink-0 bg-white"
               alt="Producto"
               onerror="console.error('❌ Error 404 al cargar la imagen en la ruta:', '${imagenParaHistorial}'); this.replaceWith(Object.assign(document.createElement('div'), {className:'w-16 h-16 rounded-2xl bg-white flex items-center justify-center text-slate-400 border-2 border-pink-200 shadow-sm flex-shrink-0', innerHTML:'<i class=\'fa-solid fa-triangle-exclamation text-base text-amber-500\' title=\'Error cargando imagen\'></i>'}));">`;
      } else {
        miniaturaHTML = `
          <div class="w-16 h-16 rounded-2xl bg-white flex items-center justify-center text-slate-400 border-2 border-pink-200 shadow-sm flex-shrink-0">
            <i class="fa-solid fa-box text-base"></i>
          </div>`;
      }

      const motorizadoNombre = d.motorizadoNombre || "Sin Asignar";
      const tipoMotorizado = String(d.motorizadoTipo || "N/A").toUpperCase();
      const badgeTipoClase =
        tipoMotorizado === "EXTERNO"
          ? "bg-purple-100 text-purple-700 border-purple-200"
          : "bg-emerald-100 text-emerald-700 border-emerald-200";

      const cantidadDevuelta = d.cantidadDevuelta || d.cantidad || 0;
      const conceptoMerma = d.conceptoMerma || d.concepto || "N/A";
      const productoNombre = d.productoNombre || "Producto Desconocido";

      htmlTarjetas += `
        <div class="bg-white/95 backdrop-blur-md p-5 rounded-[2.2rem] border border-pink-200/70 shadow-sm flex flex-col gap-4 font-sans mb-4 transition-all hover:shadow-md">
          <div class="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">

            <div class="flex items-center gap-4 min-w-0 flex-1">
              ${miniaturaHTML}
              <div class="min-w-0">
                <span class="text-[9px] font-black text-purple-600 uppercase tracking-widest block mb-0.5">Producto Devuelto</span>
                <h4 class="text-xs sm:text-sm font-black text-slate-800 uppercase tracking-tight truncate">${productoNombre}</h4>
                <div class="flex items-center gap-2 mt-1 flex-wrap">
                  <span class="px-2.5 py-0.5 bg-rose-50 text-rose-600 border border-rose-200 rounded-lg text-[9px] font-black uppercase tracking-wider">
                    Merma: ${conceptoMerma}
                  </span>
                  <span class="px-2.5 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-lg text-[9px] font-black font-mono">
                    ${cantidadDevuelta} UNIDADES
                  </span>
                </div>
              </div>
            </div>

            <div class="flex items-center justify-between lg:justify-end w-full lg:w-auto gap-4 border-t lg:border-t-0 pt-3 lg:pt-0 border-pink-100">
              <div class="text-left lg:text-right">
                <div class="flex items-center lg:justify-end gap-1.5 flex-wrap">
                  <span class="text-xs font-black text-slate-800 uppercase tracking-tight">${motorizadoNombre}</span>
                  <span class="px-2 py-0.5 rounded-lg text-[8px] font-black uppercase tracking-widest border ${badgeTipoClase}">${tipoMotorizado}</span>
                </div>
                <span class="text-[10px] font-mono font-bold text-slate-400 block mt-0.5">📅 ${fechaStr}</span>
              </div>
            </div>

          </div>
          ${notaHTML}
        </div>
      `;
    } catch (errItem) {
      console.error(
        "Error al renderizar tarjeta de devolución individual:",
        errItem,
      );
    }
  });

  contenedorDevoluciones.innerHTML = htmlTarjetas;
}
filterMotorizado.addEventListener("change", aplicarFiltros);
filterProducto.addEventListener("change", aplicarFiltros);
filterConcepto.addEventListener("change", aplicarFiltros);
btnResetFilters.addEventListener("click", () => {
  filterMotorizado.value = "";
  filterProducto.value = "";
  filterConcepto.value = "";
  aplicarFiltros();
});
cargarCatalogoMaestroImagenes().then(() => {
  cargarMotorizadosConDespachos();
  escucharHistorial();
});
