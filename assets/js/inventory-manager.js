import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-app.js";
import {
  addDoc,
  collection,
  connectFirestoreEmulator,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const FALLBACK_FAVICON_URL = new URL("../img/favicon.png", import.meta.url).href;

// Forzamos temporalmente a false para salir de dudas con la nube real
// Activamos el uso del emulador local
const USAR_EMULADOR = false;

if (location.hostname === "127.0.0.1" || location.hostname === "localhost") {
  if (USAR_EMULADOR) {
    // Usamos el puerto gRPC real del emulador de Firestore (generalmente 8080 o el que indique tu terminal)
    const puertoEmulador = 8080;
    try {
      connectFirestoreEmulator(db, "127.0.0.1", puertoEmulador);
      console.log(
        `🔗 [VARIUS] Conectado al Emulador de Firestore en puerto: ${puertoEmulador}`,
      );
    } catch (e) {
      console.warn("⚠️ El emulador ya estaba conectado o hubo un detalle:", e);
    }
  }
}

let allItems = [];
let currentCategory = "all";
let showOnlyCritical = false;
let activeKPIFilter = "all";
let editingProductId = null;
let acumuladoComprasMap = new Map();
let acumuladoDespachosMap = new Map();
let acumuladoDevolucionesMap = new Map();
let usuariosCacheMap = new Map();
let acumuladoVentasRealesMap = new Map();
// Detección automática y dinámica del puerto del emulador de Firestore

const listContainer = document.getElementById("inventory-list");

async function precargarFlujosDeInventario() {
  try {
    console.log("Iniciando consolidación de flujos de inventario...");
    acumuladoComprasMap.clear();
    acumuladoDespachosMap.clear();
    acumuladoDevolucionesMap.clear();
    acumuladoVentasRealesMap.clear();
    const usersSnap = await getDocs(collection(db, "users"));
    usuariosCacheMap.clear();
    usersSnap.forEach((docSnap) => {
      const dataU = docSnap.data();
      if (dataU && dataU.name) {
        usuariosCacheMap.set(docSnap.id, {
          nombre: dataU.name.toUpperCase(),
          tipo: String(dataU.tipoMotorizado || "interno")
            .toLowerCase()
            .trim(), // Extrae "externo" o "interno" de forma nativa
        });
      }
    });
    console.log(
      `📋 Caché de motorizados consolidada: ${usuariosCacheMap.size} operadores listos.`,
    );
    const comprasSnap = await getDocs(collection(db, "compras"));
    comprasSnap.forEach((docSnap) => {
      const data = docSnap.data();
      if (data.productos && Array.isArray(data.productos)) {
        data.productos.forEach((p) => {
          const cant = parseInt(p.cantidad || 0);
          const actual = acumuladoComprasMap.get(p.id) || 0;
          acumuladoComprasMap.set(p.id, actual + cant);
        });
      }
    });
    const despachosSnap = await getDocs(collection(db, "despachos"));
    despachosSnap.forEach((docSnap) => {
      const data = docSnap.data();
      if (data.items && Array.isArray(data.items)) {
        data.items.forEach((item) => {
          const cant = parseInt(item.cantidad || 0);
          const actual = acumuladoDespachosMap.get(item.id) || 0;
          acumuladoDespachosMap.set(item.id, actual + cant);
        });
      }
    });
    const devolucionesSnap = await getDocs(collection(db, "devoluciones"));
    devolucionesSnap.forEach((docSnap) => {
      const data = docSnap.data();
      if (data.productoNombre) {
        const nombreKey = data.productoNombre.trim().toLowerCase();
        const cant = parseInt(data.cantidadDevuelta || data.cantidad || 0);
        const actual = acumuladoDevolucionesMap.get(nombreKey) || 0;
        acumuladoDevolucionesMap.set(nombreKey, actual + cant);
      }
    });
    const despachadosContratadosSnap = await getDocs(
      collection(db, "despachoscontratados"),
    );
    despachadosContratadosSnap.forEach((docSnap) => {
      const data = docSnap.data();
      const statusLimpio = String(data.status || "")
        .toUpperCase()
        .trim();
      const items = data.items || [];

      if (statusLimpio === "ENTREGADO") {
        items.forEach((item) => {
          const idProd = String(item.id).trim();
          const qty = parseInt(item.quantity || item.cantidad || 0);
          if (acumuladoVentasRealesMap.has(idProd)) {
            acumuladoVentasRealesMap.set(
              idProd,
              acumuladoVentasRealesMap.get(idProd) + qty,
            );
          } else {
            acumuladoVentasRealesMap.set(idProd, qty);
          }
        });
      }
    });

    // Consolidar ventas pagadas desde la colección "orders"
    const ordersSnap = await getDocs(collection(db, "orders"));
    ordersSnap.forEach((docSnap) => {
      const dataO = docSnap.data();
      const estadoPago = String(dataO.paymentStatus || "")
        .toLowerCase()
        .trim();
      const items = Array.isArray(dataO.items) ? dataO.items : [];

      if (estadoPago === "pagado") {
        items.forEach((item) => {
          const idProd = String(
            item.productId || item.id || item.productoId || "",
          ).trim();
          if (!idProd) return;

          const qty = parseInt(item.quantity || item.cantidad || 0, 10) || 0;
          const actual = acumuladoVentasRealesMap.get(idProd) || 0;
          acumuladoVentasRealesMap.set(idProd, actual + qty);
        });
      }
    });
    if (typeof window.actualizarImagenBotonMasVendidos === "function") {
      window.actualizarImagenBotonMasVendidos();
    }

    console.log("Consolidación de flujos finalizada con éxito.");
  } catch (error) {
    console.error("Error al precargar flujos consolidados:", error);
  }
}

window.cerrarModalMasVendidosAdmin = function () {
  const modal = document.getElementById("adminTopSalesModal");
  if (modal) {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
  }
};

window.abrirModalMasVendidosAdmin = async function (
  criterioOrden = "cantidad",
) {
  const modal = document.getElementById("adminTopSalesModal");
  const body = document.getElementById("adminTopSalesModalBody");
  if (!modal || !body) return;

  modal.classList.remove("hidden");
  modal.classList.add("flex");

  // Resaltar botón de orden activo
  const botones = {
    cantidad: document.getElementById("btn-orden-cantidad"),
    precio: document.getElementById("btn-orden-precio"),
    fecha: document.getElementById("btn-orden-fecha"),
  };
  Object.keys(botones).forEach((k) => {
    const btn = botones[k];
    if (!btn) return;
    if (k === criterioOrden) {
      btn.className =
        "px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider bg-rose-600 text-white cursor-pointer shadow-sm";
    } else {
      btn.className =
        "px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider bg-white text-slate-700 border border-slate-200 hover:bg-rose-50/60 cursor-pointer";
    }
  });

  body.innerHTML = `
    <div class="text-center py-10">
      <i class="fa-solid fa-circle-notch fa-spin text-rose-600 text-2xl"></i>
      <p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2">Calculando ranking de ventas...</p>
    </div>`;

  try {
    const mapaVentas = new Map();

    const registrarVenta = (prodIdRaw, cantRaw, fechaRaw) => {
      const prodId = String(prodIdRaw || "").trim();
      if (!prodId) return;
      const qty = parseInt(cantRaw || 0, 10) || 0;
      if (qty <= 0) return;

      const fechaObj =
        fechaRaw && typeof fechaRaw.toDate === "function"
          ? fechaRaw.toDate()
          : fechaRaw
            ? new Date(fechaRaw)
            : new Date(0);
      const fechaValida = isNaN(fechaObj.getTime()) ? new Date(0) : fechaObj;

      const actual = mapaVentas.get(prodId) || {
        cantidad: 0,
        ultimaFecha: new Date(0),
      };
      actual.cantidad += qty;
      if (fechaValida > actual.ultimaFecha) {
        actual.ultimaFecha = fechaValida;
      }
      mapaVentas.set(prodId, actual);
    };

    // 1. despachoscontratados (ENTREGADO)
    const qDespachos = query(
      collection(db, "despachoscontratados"),
      where("status", "==", "ENTREGADO"),
    );
    const snapDespachos = await getDocs(qDespachos);
    snapDespachos.forEach((docSnap) => {
      const d = docSnap.data() || {};
      const fechaVenta = d.fecha || d.recaudadoAt || d.entregadoAt;
      const items = Array.isArray(d.items) ? d.items : [];
      items.forEach((it) => {
        registrarVenta(
          it.id || it.productId,
          it.quantity || it.cantidad,
          fechaVenta,
        );
      });
    });

    // 2. orders (paymentStatus === "pagado", fecha en shippingUpdatedAt)
    const snapOrders = await getDocs(collection(db, "orders"));
    snapOrders.forEach((docSnap) => {
      const o = docSnap.data() || {};
      const estadoPago = String(o.paymentStatus || "")
        .toLowerCase()
        .trim();
      if (estadoPago !== "pagado") return;

      const fechaVenta =
        o.shippingUpdatedAt || o.paidAt || o.timestamp || o.lastUpdate;
      const items = Array.isArray(o.items) ? o.items : [];
      items.forEach((it) => {
        registrarVenta(
          it.productId || it.id || it.productoId,
          it.quantity || it.cantidad,
          fechaVenta,
        );
      });
    });

    const catalogoLocal = Array.isArray(window.allItems)
      ? window.allItems
      : typeof allItems !== "undefined"
        ? allItems
        : [];

    const ranking = [];
    mapaVentas.forEach((stats, prodId) => {
      const prod =
        catalogoLocal.find((p) => String(p.id).trim() === prodId) || {};
      const precioUnit = Number(prod.price || 0) || 0;
      const subtotal = stats.cantidad * precioUnit;
      const imgUrl =
        (Array.isArray(prod.imageUrls) && prod.imageUrls[0]) ||
        prod.imageUrl ||
        FALLBACK_FAVICON_URL;

      ranking.push({
        id: prodId,
        nombre: prod.name || "Producto sin nombre",
        descripcion: prod.description || prod.category || "Sin descripción",
        imagen: imgUrl,
        cantidad: stats.cantidad,
        precio: precioUnit,
        subtotal,
        ultimaFecha: stats.ultimaFecha,
      });
    });

    if (ranking.length === 0) {
      body.innerHTML = `
        <div class="text-center py-10 text-slate-400">
          <p class="text-xs font-bold uppercase tracking-wider">No hay productos vendidos registrados aún</p>
        </div>`;
      return;
    }

    // Ordenar según criterio: "precio" ordena por subtotal vendido
    if (criterioOrden === "precio") {
      ranking.sort(
        (a, b) => b.subtotal - a.subtotal || b.cantidad - a.cantidad,
      );
    } else if (criterioOrden === "fecha") {
      ranking.sort((a, b) => b.ultimaFecha - a.ultimaFecha);
    } else {
      ranking.sort(
        (a, b) => b.cantidad - a.cantidad || b.subtotal - a.subtotal,
      );
    }

    const totalGeneral = ranking.reduce((acc, item) => acc + item.subtotal, 0);

    const filasHtml = ranking
      .map((item, idx) => {
        const fechaStr =
          item.ultimaFecha && item.ultimaFecha.getTime() > 0
            ? item.ultimaFecha.toLocaleDateString("es-ES", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
              })
            : "N/A";

        return `
          <div class="p-4 rounded-2xl border border-rose-200 bg-rose-50/90 text-rose-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
            <div class="flex items-start gap-3.5 min-w-0">
              <span class="w-7 h-7 rounded-xl bg-rose-600 text-white text-xs font-black flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">#${idx + 1}</span>
              <img src="${item.imagen}" alt="${item.nombre}" class="w-14 h-14 rounded-xl object-cover border border-rose-200 bg-white flex-shrink-0" onerror="this.onerror=null;this.src='${FALLBACK_FAVICON_URL}'">
              <div class="min-w-0">
                <h4 class="text-xs font-black text-rose-700 uppercase truncate">${item.nombre}</h4>
                <p class="text-[11px] text-slate-600 line-clamp-2 mt-0.5">${item.descripcion}</p>
                <div class="flex flex-wrap items-center gap-3 mt-1.5 text-[10px] font-bold text-slate-600">
                  <span>Cantidad: <strong class="text-slate-800">${item.cantidad} uds</strong></span>
                  <span>Precio: <strong class="text-slate-800">$${item.precio.toFixed(2)}</strong></span>
                  <span>Última venta: <strong class="text-slate-800 font-mono">${fechaStr}</strong></span>
                </div>
              </div>
            </div>
            <div class="sm:text-right flex-shrink-0 bg-rose-500/10 px-3.5 py-2 rounded-xl border border-rose-200">
              <span class="text-[9px] font-black uppercase tracking-wider text-rose-700 block">Subtotal</span>
              <span class="text-sm font-black text-rose-700 font-mono tabular-nums">$${item.subtotal.toFixed(2)}</span>
            </div>
          </div>
        `;
      })
      .join("");

    body.innerHTML = `
      <div class="space-y-3">${filasHtml}</div>
      <div class="mt-5 p-4 rounded-2xl bg-rose-50/90 border border-rose-200 flex items-center justify-between">
        <span class="text-xs font-black uppercase tracking-wider text-rose-700">Total General (Todos los productos)</span>
        <span class="text-lg font-black text-rose-700 font-mono tabular-nums">$${totalGeneral.toFixed(2)}</span>
      </div>
    `;
  } catch (err) {
    console.error("❌ Error al cargar productos más vendidos:", err);
    body.innerHTML = `
      <div class="text-center py-10 text-rose-700">
        <p class="text-xs font-bold">No se pudo cargar el ranking de ventas. Revisa la consola.</p>
      </div>`;
  }
};

window.actualizarImagenBotonMasVendidos = async function () {
  const imgEl = document.getElementById("kpi-img-mas-vendidos");
  if (!imgEl) return;

  const fallbackImg = FALLBACK_FAVICON_URL;
  if (
    typeof acumuladoVentasRealesMap === "undefined" ||
    !(acumuladoVentasRealesMap instanceof Map) ||
    acumuladoVentasRealesMap.size === 0
  ) {
    imgEl.src = fallbackImg;
    return;
  }

  let topProdId = null;
  let maxQty = 0;

  acumuladoVentasRealesMap.forEach((qty, prodId) => {
    const cantidadNum = Number(qty) || 0;
    if (cantidadNum > maxQty) {
      maxQty = cantidadNum;
      topProdId = String(prodId).trim();
    }
  });

  if (!topProdId || maxQty <= 0) {
    imgEl.src = fallbackImg;
    return;
  }

  const catalogoLocal = Array.isArray(window.allItems)
    ? window.allItems
    : typeof allItems !== "undefined"
      ? allItems
      : [];

  let prodTop = catalogoLocal.find(
    (p) => String(p.id || "").trim() === topProdId,
  );

  // Respaldo directo a Firestore si aún no está en el arreglo local
  if (
    !prodTop &&
    typeof db !== "undefined" &&
    typeof getDoc === "function" &&
    typeof doc === "function"
  ) {
    try {
      const snapProd = await getDoc(doc(db, "product", topProdId));
      if (snapProd.exists()) {
        prodTop = { id: snapProd.id, ...snapProd.data() };
      }
    } catch (errDoc) {
      console.warn("Aviso al consultar producto top en Firestore:", errDoc);
    }
  }

  const urlTop =
    (prodTop && Array.isArray(prodTop.imageUrls) && prodTop.imageUrls[0]) ||
    (prodTop && prodTop.imageUrl) ||
    (prodTop && Array.isArray(prodTop.images) && prodTop.images[0]) ||
    fallbackImg;

  imgEl.src = urlTop;
  if (prodTop && prodTop.name) {
    imgEl.alt = prodTop.name;
    imgEl.title = `Top #1: ${prodTop.name} (${maxQty} uds)`;
  }
};

function esHoy(timestampFirestore) {
  if (!timestampFirestore) return false;
  const fechaObj =
    typeof timestampFirestore.toDate === "function"
      ? timestampFirestore.toDate()
      : new Date(timestampFirestore);

  const hoy = new Date();
  return (
    fechaObj.getDate() === hoy.getDate() &&
    fechaObj.getMonth() === hoy.getMonth() &&
    fechaObj.getFullYear() === hoy.getFullYear()
  );
}

function initInventory() {
  const q = query(collection(db, "product"), orderBy("name", "asc"));
  const dropzone = document.getElementById("dropzone");
  const fileInput = document.getElementById("fileInput");
  const previewContainer = document.getElementById("previewContainer");
  if (dropzone && fileInput) {
    dropzone.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", (e) => {
      manejarArchivos(e.target.files);
    });
    dropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      dropzone.classList.remove("border-emerald-500", "bg-emerald-50");
      const archivos = e.dataTransfer.files;
      manejarArchivos(archivos);
    });
    ["dragenter", "dragover", "dragleave", "drop"].forEach((eventName) => {
      dropzone.addEventListener(eventName, (e) => e.preventDefault());
    });
  }
  const btnCerrarX = document.querySelector(
    '#productModal button[onclick="cerrarModal()"]',
  );
  const btnCancelar = document.querySelector(
    '#productForm button[onclick="cerrarModal()"]',
  );
  if (btnCerrarX) btnCerrarX.onclick = () => window.cerrarModal();
  if (btnCancelar) btnCancelar.onclick = () => window.cerrarModal();
  onSnapshot(q, async (snapshot) => {
    allItems = [];
    const categories = new Set();
    await precargarFlujosDeInventario();
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      allItems.push({ id: docSnap.id, ...data });
      if (data.category) categories.add(data.category.toLowerCase());
    });
    window.allItems = allItems;
    if (typeof window.actualizarImagenBotonMasVendidos === "function") {
      window.actualizarImagenBotonMasVendidos();
    }
    renderCategoryFilters(Array.from(categories));
    applyFilters();
    updateKPIs(allItems);
  });
  const searchInput = document.getElementById("inventory-search");
  if (searchInput) searchInput.addEventListener("input", applyFilters);
  const setupKPIFilter = (id, filterValue) => {
    const target = document.getElementById(id);
    if (!target) {
      console.warn(`⚠️ No se encontró el elemento KPI con id="${id}"`);
      return;
    }

    const element =
      target.closest(".kpi-card") ||
      target.closest("button, [role='button']") ||
      target.closest(".bg-white, .bg-white\\/80") ||
      target;

    element.style.cursor = "pointer";
    element.addEventListener("click", () => {
      activeKPIFilter = activeKPIFilter === filterValue ? "all" : filterValue;
      document
        .querySelectorAll(".kpi-card")
        .forEach((card) =>
          card.classList.remove(
            "ring-2",
            "ring-blue-500",
            "ring-emerald-500",
            "bg-blue-50/50",
            "bg-emerald-50/30",
          ),
        );
      if (activeKPIFilter !== "all") {
        element.classList.add("ring-2", "ring-emerald-500", "bg-emerald-50/30");
      }

      applyFilters();
    });
  };
  setupKPIFilter("kpi-critical-stock", "critical");
  setupKPIFilter("kpi-total", "all");
  setupKPIFilter("kpi-activos", "active");
  setupKPIFilter("kpi-ofertas", "offers");
  setupKPIFilter("kpi-incompletos", "incomplete");
  setupKPIFilter("kpi-suspendidos", "suspended");
  setupKPIFilter("kpi-vistas-hoy", "vistas_hoy"); // 🌟 Nuevo filtro registrado
  const inputNombre = document.querySelector('#productForm input[name="name"]');
  if (inputNombre) {
    inputNombre.addEventListener("blur", function () {
      if (this.value.length > 0) {
        const texto = this.value.trim().toLowerCase();
        const corregido = texto
          .split(" ")
          .map((palabra) => palabra.charAt(0).toUpperCase() + palabra.slice(1))
          .join(" ");
        this.value = corregido;
      }
    });
  }
}
document
  .getElementById("btn-confirm-delete")
  ?.addEventListener("click", async () => {
    if (!idParaLimpiar) return;
    try {
      const productRef = doc(db, "product", idParaLimpiar);
      await updateDoc(productRef, {
        "sharedVideo.network": "",
        "sharedVideo.url": "",
        updatedAt: new Date(),
      });
      window.mostrarNotificacion("Vínculo eliminado correctamente", "success");
      window.cerrarConfirmacion();
    } catch (error) {
      console.error("Error al limpiar:", error);
    }
  });
document
  .getElementById("productForm")
  ?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const submitBtn = document.getElementById("submitBtn");
    submitBtn.disabled = true;
    submitBtn.innerText = "Guardando...";
    const formData = new FormData(e.target);
    const previews = document.querySelectorAll("#previewContainer img");
    const imagenesCapturadas = Array.from(previews).map((img) => img.src);
    const precioLimpio = formData
      .get("price")
      .replace(/\./g, "")
      .replace(",", ".");
    const categorySelect = document.querySelector('select[name="category"]');
    const categoriaTexto =
      categorySelect.options[categorySelect.selectedIndex].text;
    const nuevoProducto = {
      name: formData.get("name"),
      description: formData.get("description"),
      sku: document.getElementById("skuInput").value,
      category: categoriaTexto,
      price: parseFloat(precioLimpio) || 0,
      status: formData.get("status") || "ACTIVE",
      suppliername: "VariusOnline",
      salesCount: 0,
      incomplety: false,
      onOffer: document.querySelector('input[name="isOffer"]').checked,
      offer: parseInt(formData.get("discount")) || 0,
      isOnSale: document.querySelector('input[name="isOffer"]').checked,
      discountPrice: 0,
      imageUrls: imagenesCapturadas,
      images: imagenesCapturadas,
      sharedVideo: { network: "", url: "", username: "" },
      timestamp: new Date(),
      updatedAt: new Date(),
    };
    try {
      if (editingProductId) {
        const productRef = doc(db, "product", editingProductId);
        await updateDoc(productRef, nuevoProducto);
        window.mostrarNotificacion("¡Producto Actualizado!", "success");
      } else {
        await addDoc(collection(db, "product"), {
          ...nuevoProducto,
          timestamp: new Date(),
          incomplety: false,
        });
        window.mostrarNotificacion("¡Producto Creado!", "success");
      }
      window.cerrarModal();
    } catch (error) {
      console.error("Error:", error);
      window.mostrarNotificacion("Error al procesar", "error");
    } finally {
      editingProductId = null;
      submitBtn.disabled = false;
      submitBtn.innerText = "Guardar Cambios";
    }
  });
document
  .getElementById("formCompartir")
  ?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!editingProductId) {
      window.mostrarNotificacion(
        "Error: ID de producto no encontrado",
        "error",
      );
      return;
    }
    const network = document.getElementById("selectRedSocial").value;
    const url = document.getElementById("inputUrlVideo").value;
    try {
      const productRef = doc(db, "product", editingProductId);
      await updateDoc(productRef, {
        "sharedVideo.network": network,
        "sharedVideo.url": url,
        updatedAt: new Date(),
      });
      window.mostrarNotificacion("¡Red Social Vinculada!", "success");
      window.cerrarModalCompartir();
    } catch (error) {
      console.error("Error al vincular red social:", error);
      window.mostrarNotificacion("Error al guardar los datos", "error");
    } finally {
      editingProductId = null;
    }
  });
window.mostrarNotificacion = (mensaje, tipo = "success") => {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const toast = document.createElement("div");
  toast.className = "toast-varius shadow-xl";
  const icon =
    tipo === "success"
      ? '<i class="fa-solid fa-circle-check text-emerald-500 text-lg"></i>'
      : '<i class="fa-solid fa-circle-exclamation text-red-500 text-lg"></i>';
  toast.innerHTML = `
        ${icon}
        <span class="text-sm font-semibold text-slate-700 capitalize">${mensaje}</span>
    `;
  container.appendChild(toast);
  setTimeout(() => toast.classList.add("show"), 100);
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 500);
  }, 3500);
};

window.manejarCambioMotorizadoSelect = (selectElement) => {
  if (selectElement.value === "CREAR_NUEVO") {
    // Restablecemos el select de forma pasiva
    selectElement.value = "";
    // Ejecutamos tu función existente para abrir el modal de nuevo motorizado
    if (typeof window.openSubcontractorModal === "function") {
      window.openSubcontractorModal();
    } else {
      console.warn(
        "⚠️ La función openSubcontractorModal no está definida en el ámbito global.",
      );
    }
  }
};
let comprasChart = null;
window.verHistorialCompras = async (productoId, nombreProducto) => {
  const contenedor = document.getElementById("historial-items-container");
  const titulo = document.getElementById("historial-titulo-producto");
  const product = allItems.find((p) => p.id === productoId);
  const imgUrl = product?.imageUrls
    ? product.imageUrls[0]
    : "https://via.placeholder.com/100";
  const precioCatalogoActual = Number(product?.price) || 0;

  if (titulo) titulo.innerText = nombreProducto.toUpperCase();
  const container = document.getElementById("historial-items-container");
  if (container)
    container.innerHTML =
      '<div class="text-slate-400 text-xs font-bold uppercase tracking-wider text-center py-8">Buscando registros en ruta...</div>';
  const modal = document.getElementById("modal-historial");
  if (modal) {
    modal.classList.remove("hidden");
    modal.classList.add("flex");
  }
  titulo.innerText = nombreProducto;
  contenedor.innerHTML = `
        <div id="stats-compras-global" class="space-y-6 mb-8 hidden animate-in fade-in duration-500">
            <div class="bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-rose-500/10 backdrop-blur-xl p-6 rounded-[2.5rem] shadow-sm border border-pink-200/50 relative overflow-hidden">
                <div class="flex items-center gap-5 relative z-10">
                    <div class="w-20 h-20 bg-white rounded-3xl overflow-hidden flex-shrink-0 border border-slate-200/80 shadow-inner flex items-center justify-center">
                        <img src="${imgUrl}" class="w-full h-full object-cover">
                    </div>
                    <div class="flex-1 grid grid-cols-3 gap-2 divide-x divide-pink-200/50">
                        <div class="px-2">
                            <p class="text-[8px] uppercase font-black text-slate-400 tracking-[0.15em] mb-1">Inversión</p>
                            <h2 id="total-compras-monto" class="text-lg font-black text-emerald-600 tabular-nums tracking-tighter">$0.00</h2>
                        </div>
                        <div class="px-3">
                            <p class="text-[8px] uppercase font-black text-slate-400 tracking-[0.15em] mb-1">Entradas</p>
                            <h2 id="conteo-compras" class="text-lg font-black text-slate-700 tabular-nums font-mono">0</h2>
                        </div>
                        <div class="pl-3">
                            <p class="text-[8px] uppercase font-black text-slate-400 tracking-[0.15em] mb-1">Frecuencia</p>
                            <h2 id="promedio-dias" class="text-lg font-black text-purple-600 tabular-nums font-mono">0 d</h2>
                        </div>
                    </div>
                </div>
            </div>
            <div class="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm">
                <div class="flex items-center justify-between mb-6">
                    <h4 class="text-[10px] font-black text-slate-400 uppercase tracking-widest">Periodo entre Compras</h4>
                    <span class="flex h-2 w-2 relative">
                        <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                        <span class="relative inline-flex rounded-full h-2 w-2 bg-purple-500"></span>
                    </span>
                </div>
                <div class="h-[180px] relative">
                    <canvas id="chartCompras"></canvas>
                </div>
            </div>
        </div>
        <div id="loading-compras-global" class="p-20 text-center">
            <i class="fa-solid fa-circle-notch animate-spin text-emerald-500 text-4xl"></i>
            <p class="text-[10px] mt-4 uppercase font-black text-slate-400 tracking-widest">Sincronizando adquisiciones...</p>
        </div>
        <div id="lista-compras-final" class="space-y-4 pb-12"></div>
    `;
  document
    .getElementById("modal-historial")
    .classList.replace("hidden", "flex");

  try {
    const q = query(collection(db, "compras"), orderBy("fecha_compra", "asc"));
    const querySnapshot = await getDocs(q);
    let totalAcumulado = 0,
      dataParaCalculo = [],
      numCompras = 0,
      htmlItems = "";

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      const match = data.productos?.find((i) => i.id === productoId);
      if (match) {
        const precioCompraItem = Number(match.precio_compra) || 0;
        const precioVentaItem =
          match.precio_venta_ref !== undefined
            ? Number(match.precio_venta_ref) || 0
            : precioCatalogoActual;

        let porcentajeGananciaItem = 0;
        if (
          match.porcentaje_ganancia !== undefined &&
          match.porcentaje_ganancia !== null
        ) {
          porcentajeGananciaItem = Number(match.porcentaje_ganancia) || 0;
        } else if (precioCompraItem > 0) {
          porcentajeGananciaItem = Number(
            (
              ((precioVentaItem - precioCompraItem) / precioCompraItem) *
              100
            ).toFixed(2),
          );
        }

        numCompras++;
        totalAcumulado += Number(match.cantidad) * precioCompraItem;
        dataParaCalculo.push({
          fecha: data.fecha_compra.toDate(),
          id: doc.id,
          cantidad: match.cantidad,
          precio: precioCompraItem,
          precioVenta: precioVentaItem,
          porcentajeGanancia: porcentajeGananciaItem,
        });
      }
    });

    document.getElementById("loading-compras-global").classList.add("hidden");

    if (dataParaCalculo.length > 0) {
      document
        .getElementById("stats-compras-global")
        .classList.remove("hidden");
      let dataPoints = [],
        sumaDias = 0;

      dataParaCalculo.forEach((compra, index) => {
        let diasDiff = 0;
        if (index > 0) {
          const msDiff =
            compra.fecha.getTime() - dataParaCalculo[index - 1].fecha.getTime();
          diasDiff = Math.round(msDiff / (1000 * 60 * 60 * 24));
          sumaDias += diasDiff;
        }
        dataPoints.push({ x: compra.fecha, y: diasDiff });

        const subtotal = Number(compra.cantidad) * Number(compra.precio);
        const esPositiva = Number(compra.porcentajeGanancia) >= 0;

        htmlItems =
          `
            <div class="bg-gradient-to-r from-purple-500/15 via-pink-500/15 to-rose-500/15 backdrop-blur-md p-5 rounded-[2rem] border border-pink-200/60 shadow-sm flex flex-col gap-4 animate-in fade-in transition-all duration-300 hover:shadow-md">
                <div class="flex justify-between items-center">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 bg-white rounded-2xl flex items-center justify-center text-emerald-600 shadow-sm border border-slate-200/60">
                            <i class="fa-solid fa-cart-shopping text-[11px]"></i>
                        </div>
                        <div>
                            <p class="text-[11px] font-black text-slate-800 uppercase tracking-tight">Orden #${compra.id.substring(0, 6)}</p>
                            <p class="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">${compra.fecha.toLocaleDateString()}</p>
                        </div>
                    </div>
                    <div class="text-right">
                        <p class="text-[9px] text-slate-400 font-bold uppercase tracking-widest mb-0.5">Inversión</p>
                        <p class="text-sm font-black text-emerald-600 tracking-tight tabular-nums">$${subtotal.toLocaleString("es-VE", { minimumFractionDigits: 2 })}</p>
                    </div>
                </div>
                <div class="grid grid-cols-2 gap-3 pt-3 border-t border-pink-200/40">
                    <div class="bg-white p-3 rounded-2xl flex items-center justify-between border border-slate-200/60 shadow-inner">
                        <span class="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Cantidad</span>
                        <span class="text-xs font-black text-slate-700 font-mono">${compra.cantidad} <span class="opacity-60 text-[9px]">und</span></span>
                    </div>
                    <div class="bg-white p-3 rounded-2xl flex items-center justify-between border border-slate-200/60 shadow-inner">
                        <span class="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Precio</span>
                        <span class="text-xs font-black text-slate-700 font-mono tabular-nums">$${Number(compra.precio).toLocaleString("es-VE", { minimumFractionDigits: 2 })}</span>
                    </div>
                    <div class="bg-white p-3 rounded-2xl flex items-center justify-between border border-slate-200/60 shadow-inner">
                        <span class="text-[9px] text-slate-400 font-bold uppercase tracking-wider">P. Venta</span>
                        <span class="text-xs font-black text-slate-700 font-mono tabular-nums">$${Number(compra.precioVenta).toLocaleString("es-VE", { minimumFractionDigits: 2 })}</span>
                    </div>
                    <div class="bg-white p-3 rounded-2xl flex items-center justify-between border border-slate-200/60 shadow-inner">
                        <span class="text-[9px] text-slate-400 font-bold uppercase tracking-wider">% Ganancia</span>
                        <span class="text-xs font-black font-mono tabular-nums ${esPositiva ? "text-emerald-600" : "text-rose-600"}">${Number(compra.porcentajeGanancia).toFixed(2)}%</span>
                    </div>
                </div>
            </div>` + htmlItems;
      });

      document.getElementById("total-compras-monto").innerText =
        `$${totalAcumulado.toLocaleString("es-VE", { minimumFractionDigits: 2 })}`;
      document.getElementById("conteo-compras").innerText = numCompras;
      const promedio =
        dataParaCalculo.length > 1
          ? (sumaDias / (dataParaCalculo.length - 1)).toFixed(1)
          : 0;
      document.getElementById("promedio-dias").innerText = `${promedio} d`;
      const ctx = document.getElementById("chartCompras").getContext("2d");
      if (window.comprasChart) window.comprasChart.destroy();
      window.comprasChart = new Chart(ctx, {
        type: "line",
        data: {
          datasets: [
            {
              data: dataPoints,
              borderColor: "#10b981",
              backgroundColor: "rgba(16, 185, 129, 0.05)",
              borderWidth: 3,
              tension: 0.4,
              fill: true,
              pointRadius: 5,
              pointBackgroundColor: "#fff",
              pointBorderColor: "#10b981",
              pointBorderWidth: 2,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: "#064e3b",
              callbacks: {
                label: (context) => `Intervalo: ${context.parsed.y} días`,
              },
            },
          },
          scales: {
            x: {
              type: "time",
              time: { unit: "day" },
              grid: { display: false },
            },
            y: { beginAtZero: true, grid: { color: "#f0fdf4" } },
          },
        },
      });
      document.getElementById("lista-compras-final").innerHTML = htmlItems;
    } else {
      document.getElementById("lista-compras-final").innerHTML = `
                <div class="p-20 text-center opacity-40">
                    <i class="fa-solid fa-box-open text-4xl mb-4"></i>
                    <p class="text-[10px] font-black uppercase tracking-widest">Sin Registros de Compras</p>
                </div>`;
    }
  } catch (e) {
    console.error("Error:", e);
  }
};
window.verHistorialProducto = async (productoId, nombreProducto) => {
  const contenedor = document.getElementById("historial-items-container");
  const titulo = document.getElementById("historial-titulo-producto");
  const product = allItems.find((p) => p.id === productoId);
  const imgUrl =
    product && product.imageUrls && product.imageUrls.length > 0
      ? product.imageUrls[0]
      : "https://via.placeholder.com/100";
  if (titulo) titulo.innerText = `DESPACHOS: ${nombreProducto.toUpperCase()}`;
  if (contenedor)
    contenedor.innerHTML =
      '<div class="p-10 text-center"><i class="fa-solid fa-circle-notch animate-spin text-emerald-500 text-2xl"></i><p class="text-[10px] mt-2 uppercase font-black tracking-widest text-slate-400">Buscando en registros...</p></div>';
  const modal = document.getElementById("modal-historial");
  if (modal) {
    modal.classList.remove("hidden");
    modal.classList.add("flex");
  }
  try {
    const q = query(collection(db, "despachos"), orderBy("fecha", "desc"));
    const querySnapshot = await getDocs(q);
    let registrosDespacho = [];
    let totalMontoVendido = 0;
    let totalSalidasConteo = 0;
    let totalUnidadesDespachadas = 0;
    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      const itemEncontrado =
        data.items && data.items.find((i) => i.id === productoId);
      if (itemEncontrado) {
        totalSalidasConteo++;
        const cant = parseInt(itemEncontrado.cantidad || 0);
        const precio = parseFloat(itemEncontrado.precioUnitario || 0);
        const subtotal = cant * precio;
        totalUnidadesDespachadas += cant;
        totalMontoVendido += subtotal;
        let fechaTexto = "20/05/2026";
        if (data.fecha && data.fecha.toDate) {
          fechaTexto = data.fecha.toDate().toLocaleDateString("es-VE");
        }
        const perfilMotorizado = usuariosCacheMap.get(data.motorizadoId);
        const nombreResponsable = perfilMotorizado
          ? perfilMotorizado.nombre
          : data.motorizado || "NO IDENTIFICADO";
        const tipoMotorizadoReal = perfilMotorizado
          ? perfilMotorizado.tipo
          : "interno";

        registrosDespacho.push({
          idCorto: docSnap.id.substring(0, 8).toUpperCase(),
          fecha: fechaTexto,
          motorizado: nombreResponsable,
          motorizadoId: data.motorizadoId,
          cantidad: cant,
          precio: precio,
          subtotal: subtotal,
          tipo: tipoMotorizadoReal,
        });
      }
    });
    if (registrosDespacho.length === 0) {
      contenedor.innerHTML =
        '<p class="text-center p-10 text-slate-400 text-[10px] font-bold tracking-widest uppercase">No hay despachos registrados para este producto.</p>';
      return;
    }
    contenedor.innerHTML = `
            <div class="bg-gradient-to-r from-purple-500/15 via-pink-500/15 to-rose-500/15 backdrop-blur-md p-5 rounded-[2.25rem] border border-pink-200/60 shadow-sm flex items-center gap-5 text-slate-800 relative overflow-hidden mb-5">
                <div class="w-20 h-20 bg-white rounded-[1.75rem] overflow-hidden flex-shrink-0 border border-slate-200/80 shadow-inner flex items-center justify-center">
                    <img src="${imgUrl}" class="w-full h-full object-cover" onerror="this.src='https://via.placeholder.com/100'">
                </div>
                <div class="flex-1 grid grid-cols-3 gap-2 divide-x divide-pink-200/50 text-center items-center">
                    <div class="px-2 text-left">
                        <p class="text-[8px] uppercase font-black text-slate-400 tracking-[0.15em] mb-1">TOTAL $</p>
                        <h2 class="text-xs md:text-sm font-black text-emerald-600 tracking-tight tabular-nums">$${totalMontoVendido.toFixed(2).replace(".", ",")}</h2>
                    </div>
                    <div class="px-2">
                        <p class="text-[8px] uppercase font-black text-slate-400 tracking-[0.15em] mb-1">SALIDAS</p>
                        <h2 class="text-xs md:text-sm font-black text-slate-700 tabular-nums font-mono">${totalSalidasConteo}</h2>
                    </div>
                    <div class="pl-2 text-right">
                        <p class="text-[8px] uppercase font-black text-slate-400 tracking-[0.15em] mb-1">UNDS</p>
                        <h2 class="text-xs md:text-sm font-black text-purple-600 tabular-nums font-mono">${totalUnidadesDespachadas}</h2>
                    </div>
                </div>
            </div>
            <div class="grid grid-cols-2 gap-3 mb-5 sticky top-0 bg-white/90 backdrop-blur-md z-20 py-2">
                <div class="relative">
                    <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-purple-500 text-xs pointer-events-none">
                        <i class="fa-solid fa-motorcycle"></i>
                    </span>
                    <select id="filtro-historial-moto" class="w-full h-12 bg-gradient-to-r from-purple-500/15 via-pink-500/15 to-rose-500/15 border border-pink-200/60 rounded-2xl pl-10 pr-8 text-[10px] font-black text-slate-700 outline-none uppercase tracking-tight shadow-sm cursor-pointer appearance-none">
                        <option value="all">TODOS LOS MOTORIZADOS</option>
                    </select>
                    <span class="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-[10px] pointer-events-none">
                        <i class="fa-solid fa-chevron-down"></i>
                    </span>
                </div>
                <div class="relative">
                    <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-pink-500 text-xs pointer-events-none">
                        <i class="fa-solid fa-tag"></i>
                    </span>
                    <select id="filtro-historial-tipo" class="w-full h-12 bg-gradient-to-r from-purple-500/15 via-pink-500/15 to-rose-500/15 border border-pink-200/60 rounded-2xl pl-10 pr-8 text-[10px] font-black text-slate-700 outline-none uppercase tracking-tight shadow-sm cursor-pointer appearance-none">
                        <option value="all">TODOS LOS TIPOS</option>
                        <option value="interno">INTERNO</option>
                        <option value="externo">EXTERNO</option>
                    </select>
                    <span class="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-[10px] pointer-events-none">
                        <i class="fa-solid fa-chevron-down"></i>
                    </span>
                </div>
            </div>
            <div id="feed-dinamico-historial" class="flex flex-col gap-4"></div>
        `;
    const feedDinamico = document.getElementById("feed-dinamico-historial");
    const selectMoto = document.getElementById("filtro-historial-moto");
    const selectTipo = document.getElementById("filtro-historial-tipo");

    const motorizadosUnicos = new Set(
      registrosDespacho.map((r) => r.motorizado),
    );
    motorizadosUnicos.forEach((m) => {
      if (selectMoto)
        selectMoto.innerHTML += `<option value="${m}">${m}</option>`;
    });
    const filtrarYRenderizarHistorial = () => {
      const valMoto = selectMoto ? selectMoto.value : "all";
      const valTipo = selectTipo ? selectTipo.value : "all";
      let htmlCards = "";
      registrosDespacho.forEach((reg) => {
        if (valMoto !== "all" && reg.motorizado !== valMoto) return;
        if (valTipo !== "all" && reg.tipo !== valTipo) return;
        const badgeColor =
          reg.tipo === "externo"
            ? "bg-purple-100 text-purple-700 border-purple-200"
            : "bg-emerald-100 text-emerald-700 border-emerald-200";
        htmlCards += `
                    <div class="bg-gradient-to-r from-purple-500/15 via-pink-500/15 to-rose-500/15 backdrop-blur-md p-5 rounded-[2rem] border border-pink-200/60 shadow-sm flex flex-col gap-3 animate-fade-in transition-all duration-300 hover:shadow-md">
                        <div class="flex justify-between items-center pb-2 border-b border-pink-200/40">
                            <div class="flex items-center gap-2.5">
                                <div class="w-9 h-9 bg-white rounded-xl flex items-center justify-center text-emerald-600 shadow-sm border border-slate-200/60">
                                    <i class="fa-solid fa-truck text-xs"></i>
                                </div>
                                <p class="text-[11px] font-black text-slate-800 uppercase tracking-tight">DESPACHO #${reg.idCorto}</p>
                            </div>
                            <div class="text-right">
                                <span class="text-[9px] text-slate-400 font-bold uppercase tracking-widest block mb-0.5">TOTAL SALIDA</span>
                                <span class="text-xs font-black text-emerald-600 tracking-tight tabular-nums">$${reg.subtotal.toFixed(2).replace(".", ",")}</span>
                            </div>
                        </div>
                        <div class="grid grid-cols-2 gap-3 pt-1">
                            <div class="bg-white p-3 rounded-2xl flex items-center justify-between border border-slate-200/60 shadow-inner">
                                <span class="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Motorizado</span>
                                <span class="text-[10px] font-black text-slate-700 uppercase truncate max-w-[120px]">${reg.motorizado}</span>
                            </div>
                            <div class="bg-white p-3 rounded-2xl flex items-center justify-between border border-slate-200/60 shadow-inner">
                                <span class="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Tipo</span>
                                <span class="px-2.5 py-0.5 ${badgeColor} text-[8px] font-black uppercase rounded-lg border">
                                    ${reg.tipo}
                                </span>
                            </div>
                        </div>
                        <div class="grid grid-cols-2 gap-3 pt-1">
                            <div class="bg-white p-3 rounded-2xl flex items-center justify-between border border-slate-200/60 shadow-inner">
                                <span class="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Unidades</span>
                                <span class="text-xs font-black text-slate-700 font-mono">${reg.cantidad} <span class="opacity-60 text-[9px]">uds</span></span>
                            </div>
                            <div class="bg-white p-3 rounded-2xl flex items-center justify-between border border-slate-200/60 shadow-inner">
                                <span class="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Unitario</span>
                                <span class="text-xs font-black text-slate-700 font-mono tabular-nums">$${reg.precio.toFixed(2).replace(".", ",")}</span>
                            </div>
                        </div>
                    </div>
                `;
      });
      if (feedDinamico) feedDinamico.innerHTML = htmlCards;
    };
    filtrarYRenderizarHistorial();
    if (selectMoto)
      selectMoto.addEventListener("change", filtrarYRenderizarHistorial);
    if (selectTipo)
      selectTipo.addEventListener("change", filtrarYRenderizarHistorial);
  } catch (error) {
    console.error("❌ Error en el motor relacional espejo:", error);
    if (contenedor)
      contenedor.innerHTML =
        '<p class="text-center p-10 text-red-400 text-[10px] font-bold">Error crítico al estructurar el preset.</p>';
  }
};
let temporalProductImages = [];
function manejarArchivos(files) {
  if (!previewContainer) return;
  const newFiles = Array.from(files).filter((file) =>
    file.type.startsWith("image/"),
  );
  newFiles.forEach((file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const imgId = `img-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      temporalProductImages.push({
        id: imgId,
        file: file,
        dataUrl: e.target.result,
      });
      renderImagePreviews();
    };
    reader.readAsDataURL(file);
  });
}
function renderImagePreviews() {
  const previewContainer = document.getElementById("previewContainer");
  if (!previewContainer) return;
  previewContainer.innerHTML = "";
  temporalProductImages.forEach((imgObj) => {
    const div = document.createElement("div");
    div.className =
      "relative w-16 h-16 rounded-lg overflow-hidden border border-slate-200 shadow-sm group cursor-pointer";
    div.innerHTML = `
            <img src="${imgObj.dataUrl}" class="w-full h-full object-cover">
            <div class="absolute inset-0 bg-red-500/80 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200 z-10"
                 onclick="window.eliminarImagenTemporal('${imgObj.id}')">
                <i class="fa-solid fa-trash-can text-white text-xs"></i>
            </div>
        `;
    previewContainer.appendChild(div);
  });
}
window.eliminarImagenTemporal = (id) => {
  temporalProductImages = temporalProductImages.filter((img) => img.id !== id);
  renderImagePreviews();
};
window.cerrarHistorial = function () {
  const modal = document.getElementById("modal-historial");
  if (modal) {
    modal.classList.remove("flex");
    modal.classList.add("hidden");
    console.log("✨ Modal de historial cerrado limpiamente.");
  }
};
function renderCategoryFilters(categories) {
  const filterContainer = document.getElementById("category-filters");
  if (!filterContainer) return;

  const baseClass =
    "filter-btn px-3 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-wider shadow-sm transition-all whitespace-nowrap border flex items-center gap-2 cursor-pointer";

  // 🌟 1. Calcular el total general para la etiqueta "Todos"
  const totalGeneral = allItems.length;
  const isTodosActive = currentCategory === "all";

  let html = `
    <button class="${baseClass} ${isTodosActive ? "bg-purple-600 text-white border-purple-600 shadow-md" : "bg-white text-slate-600 border-slate-200/80 hover:bg-slate-50"}" data-category="all">
      <span>Todos</span>
      <span class="px-1.5 py-0.5 rounded-lg text-[9px] font-mono ${isTodosActive ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"}">
        ${totalGeneral}
      </span>
    </button>
  `;

  // 🌟 2. Iterar sobre las categorías y contar cuántos productos tiene cada una
  categories.forEach((cat) => {
    const isActive = currentCategory === cat;

    // Contamos los productos que pertenecen exactamente a esta categoría
    const countCat = allItems.filter(
      (item) => (item.category || "").toLowerCase() === cat.toLowerCase(),
    ).length;

    html += `
      <button class="${baseClass} ${isActive ? "bg-purple-600 text-white border-purple-600 shadow-md" : "bg-white text-slate-600 border-slate-200/80 hover:bg-slate-50"}" data-category="${cat}">
        <span>${cat}</span>
        <span class="px-1.5 py-0.5 rounded-lg text-[9px] font-mono ${isActive ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"}">
          ${countCat}
        </span>
      </button>
    `;
  });

  filterContainer.innerHTML = html;

  // Reasignar los eventos de clic a los botones generados
  filterContainer.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentCategory = btn.dataset.category;
      renderCategoryFilters(categories);
      applyFilters();
    });
  });
}
function renderCards(items) {
  listContainer.innerHTML = "";
  const categoryColors = {
    cabello: {
      bg: "bg-purple-50",
      text: "text-purple-700",
      border: "border-purple-200/60",
    },
    tecnologia: {
      bg: "bg-blue-50",
      text: "text-blue-700",
      border: "border-blue-200/60",
    },
    piel: {
      bg: "bg-pink-50",
      text: "text-pink-700",
      border: "border-pink-200/60",
    },
    default: {
      bg: "bg-slate-100/70",
      text: "text-slate-700",
      border: "border-slate-200/60",
    },
  };

  items.forEach((item) => {
    const isSuspended = item.status === "SUSPENDED";
    const hasVideo = item.sharedVideo && item.sharedVideo.url;
    const isIncomplete = item.incomplety === true;
    const categoriaLower = (item.category || "").toLowerCase();
    const colors = categoryColors[categoriaLower] || categoryColors["default"];
    const imageSrc =
      item.imageUrls && item.imageUrls.length > 0
        ? item.imageUrls[0]
        : item.imageUrl || "";

    const cardBgClass = isSuspended
      ? "bg-red-50/60 border-red-200/80 shadow-red-100/20"
      : "bg-white border-slate-200/70 shadow-sm hover:shadow-xl hover:border-slate-300/80";

    const precioBase = Number(item.price || 0);
    const tieneOferta =
      item.onOffer === true && (item.offer > 0 || item.discount > 0);
    const porcentaje = item.offer || item.discount || 0;
    const precioFinal = tieneOferta
      ? precioBase * (1 - porcentaje / 100)
      : precioBase;

    const totalComprado = acumuladoComprasMap.get(item.id) || 0;
    const totalDespachado = acumuladoDespachadoMapCount(item.id);
    const totalDevuelto =
      acumuladoDevolucionesMap.get(item.name.trim().toLowerCase()) || 0;
    const unidadesVendidasCalculadas =
      acumuladoVentasRealesMap.get(item.id) || 0;

    // 🌟 1. Procesar formato seguro de la última vista y vistas
    let ultimaVistaStr = "Sin vistas aún";
    if (item.ultimaVista && typeof item.ultimaVista.toDate === "function") {
      ultimaVistaStr = item.ultimaVista.toDate().toLocaleDateString("es-ES", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    }

    const totalVistas = item.vistasCount || 0;

    // 🌟 2. Bloque HTML ultra compacto en una sola línea con degradado corporativo
    const statsVistasHTML = `
    <div class="flex items-center justify-between gap-2 my-2 px-3.5 py-2 rounded-xl border border-pink-200/60 shadow-sm backdrop-blur-md text-[10px]" style="background: linear-gradient(to right, rgba(168, 85, 247, 0.08), rgba(236, 72, 153, 0.08), rgba(244, 63, 94, 0.08));">

        <!-- Izquierda: Interés Catálogo y Vistas destacadas -->
        <div class="flex items-center gap-2 min-w-0">
            <span class="w-6 h-6 bg-white rounded-lg flex items-center justify-center text-purple-600 shadow-sm border border-pink-100 flex-shrink-0">
                <i class="fa-solid fa-eye text-[10px]"></i>
            </span>
            <div class="flex items-baseline gap-1.5 min-w-0 truncate">
                <span class="font-black text-purple-700 uppercase tracking-wider">Interés Catálogo:</span>
                <span class="font-black text-slate-900 text-xs font-mono">${totalVistas}</span>
                <span class="font-bold text-slate-500 text-[9px]">vistas</span>
            </div>
        </div>

        <!-- Derecha: Última Actividad y Fecha -->
        <div class="flex items-center gap-2 flex-shrink-0">
            <div class="flex items-center gap-1.5">
                <span class="font-black text-rose-600 uppercase tracking-wider">Última Actividad:</span>
                <span class="font-bold text-slate-600 font-mono text-[9px]">${ultimaVistaStr}</span>
            </div>
            <span class="w-6 h-6 bg-white rounded-lg flex items-center justify-center text-rose-500 shadow-sm border border-pink-100 flex-shrink-0">
                <i class="fa-solid fa-clock-rotate-left text-[10px]"></i>
            </span>
        </div>

    </div>
`;

    // 🌟 1. DECLARAR FECHA Y MARQUESINA DE VENTAS ENTREGADAS
    const fechaUltimaEntregaTxt = item.updatedAt
      ? new Date(
          item.updatedAt.toDate ? item.updatedAt.toDate() : item.updatedAt,
        ).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit" })
      : "HOY";

    let marquesinaVentaEntregadaHTML = "";
    if (unidadesVendidasCalculadas > 0) {
      marquesinaVentaEntregadaHTML = `
            <div class="mt-4 w-full bg-emerald-50/90 border border-emerald-200/80 rounded-2xl py-2 px-3.5 overflow-hidden shadow-inner select-none pointer-events-none backdrop-blur-sm">
                <marquee behavior="scroll" direction="left" scrollamount="3" class="text-[9.5px] font-black text-emerald-800 uppercase tracking-wider font-sans">
                    🎉 ALERTA DE INVENTARIO PRINCIPAL: PRODUCTO ENTREGADO Y COBRADO CON ÉXITO — DESPACHO REGISTRADO EL: ${fechaUltimaEntregaTxt} ✅
                </marquee>
            </div>`;
    }

    // --- FORMATEO DE FECHAS Y DÍAS DE SUSPENSIÓN (UNA SOLA LÍNEA) ---
    const fechaCreacionObj = item.timestamp?.toDate
      ? item.timestamp.toDate()
      : item.timestamp
        ? new Date(item.timestamp)
        : null;
    const fechaCreacionTxt = fechaCreacionObj
      ? fechaCreacionObj.toLocaleDateString("es-ES", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        })
      : "N/A";

    let metadatosFechasHTML = `
        <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-1">
            <span class="flex items-center gap-1.5">
                <i class="fa-regular fa-calendar-plus text-slate-400"></i> Creado: <span class="text-slate-600 font-mono">${fechaCreacionTxt}</span>
            </span>`;

    if (isSuspended) {
      const fechaSuspensionObj = item.updatedAt?.toDate
        ? item.updatedAt.toDate()
        : item.updatedAt
          ? new Date(item.updatedAt)
          : new Date();
      const fechaSuspensionTxt = fechaSuspensionObj.toLocaleDateString(
        "es-ES",
        { day: "2-digit", month: "2-digit", year: "numeric" },
      );

      const diferenciaMs = new Date() - fechaSuspensionObj;
      const diasSuspendido = Math.max(
        0,
        Math.floor(diferenciaMs / (1000 * 60 * 60 * 24)),
      );

      metadatosFechasHTML += `
            <span class="flex items-center gap-1.5 text-red-600 bg-red-100/60 px-2 py-0.5 rounded-lg border border-red-200">
                <i class="fa-solid fa-clock-rotate-left"></i> Pausado: ${fechaSuspensionTxt} (${diasSuspendido} ${diasSuspendido === 1 ? "día" : "días"})
            </span>`;
    }

    metadatosFechasHTML += `</div>`;

    const playIcon = hasVideo ? "fa-play" : "fa-share";
    const playTitle = hasVideo ? "Ver Reel" : "Vincular Video";
    const playColor = hasVideo
      ? "bg-gradient-to-tr from-purple-600 to-pink-500 text-white shadow-md shadow-purple-500/20 hover:scale-105"
      : "bg-purple-50 text-purple-600 border border-purple-200/60 hover:bg-purple-600 hover:text-white";

    const videoActionHtml = `
        <div class="relative inline-block" style="position: relative;">
            <button onclick="window.toggleMenuVideo(event, '${item.id}')"
                    class="w-10 h-10 ${playColor} rounded-xl flex items-center justify-center transition-all shadow-sm active:scale-95"
                    title="${playTitle}">
                <i class="fa-solid ${playIcon} text-xs"></i>
            </button>
            <div id="menu-video-${item.id}"
                 class="absolute hidden z-[200] bg-white border border-slate-200 shadow-2xl rounded-2xl p-2 w-44 animate-fade-in"
                 style="bottom: calc(100% + 12px); left: 50%; transform: translateX(-50%);">
                <div class="absolute w-3 h-3 bg-white rotate-45 border-r border-b border-slate-200"
                     style="bottom: -6px; left: 50%; transform: translateX(-50%) rotate(45deg); z-index: 10;">
                </div>
                <div class="relative z-20 flex flex-col gap-1">
                    <a href="${item.sharedVideo?.url}" target="_blank"
                       class="flex items-center gap-2.5 px-3 py-2.5 hover:bg-purple-50 text-slate-700 hover:text-purple-600 rounded-xl text-[11px] font-bold uppercase transition-colors">
                        <i class="fa-solid fa-arrow-up-right-from-square text-purple-500"></i> Ver Video
                    </a>
                    <button onclick="window.ejecutarLimpiezaDirecta('${item.id}')"
                            class="w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-red-50 text-slate-700 hover:text-red-600 rounded-xl text-[11px] font-bold uppercase transition-colors text-left">
                        <i class="fa-solid fa-link-slash text-red-500"></i> Desvincular
                    </button>
                </div>
            </div>
        </div>
    `;

    const topActionsBarHtml = `
        <div class="flex flex-wrap items-center justify-between gap-3 mt-4 w-full">
            <div class="flex items-center gap-2 bg-slate-50/80 p-1.5 rounded-2xl border border-slate-200/60 shadow-inner">
                <button onclick="window.copyProductLink('${item.id}')" class="w-10 h-10 bg-cyan-50 text-cyan-600 rounded-xl flex items-center justify-center hover:bg-cyan-600 hover:text-white transition-all shadow-sm border border-cyan-200/60 active:scale-95" title="Copiar Enlace">
                    <i class="fa-solid fa-link text-xs"></i>
                </button>
                <button onclick="window.abrirVinculoRapido('${item.id}')" class="w-10 h-10 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center hover:bg-amber-500 hover:text-white transition-all shadow-sm border border-amber-200/60 active:scale-95" title="Vincular Red Social">
                    <i class="fa-solid fa-share-nodes text-xs"></i>
                </button>
                ${videoActionHtml}
            </div>
            <button onclick="window.abrirModalParaEditar('${item.id}')" class="h-11 px-6 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl flex items-center justify-center gap-2 shadow-md hover:shadow-emerald-500/20 active:scale-95 transition-all border-b-4 border-emerald-700">
                <i class="fa-solid fa-pen-to-square text-xs"></i> <span class="text-xs font-black uppercase tracking-wider">Editar Producto</span>
            </button>
        </div>`;

    const microKPIsHtml = `
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4 w-full">
            <button onclick="window.verHistorialCompras('${item.id}', '${item.name.replace(/'/g, "\\'")}')" class="flex items-center gap-3 bg-blue-50/60 hover:bg-blue-100/80 p-3 rounded-2xl border border-blue-200/50 shadow-sm transition-all text-left cursor-pointer">
                <div class="w-9 h-9 rounded-xl bg-blue-500 text-white flex items-center justify-center flex-shrink-0"><i class="fa-solid fa-cart-flatbed text-xs"></i></div>
                <div><span class="text-[9px] font-extrabold text-blue-800 uppercase tracking-widest block">Comprado</span><span class="text-sm font-black text-slate-800">${totalComprado} uds</span></div>
            </button>
            <button onclick="window.verHistorialProducto('${item.id}', '${item.name.replace(/'/g, "\\'")}')" class="flex items-center gap-3 bg-emerald-50/60 hover:bg-emerald-100/80 p-3 rounded-2xl border border-emerald-200/50 shadow-sm transition-all text-left cursor-pointer">
                <div class="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center flex-shrink-0"><i class="fa-solid fa-truck-fast text-xs"></i></div>
                <div><span class="text-[9px] font-extrabold text-emerald-800 uppercase tracking-widest block">Despachado</span><span class="text-sm font-black text-slate-800">${totalDespachado} uds</span></div>
            </button>
            <button onclick="window.verDevolucionesProducto('${item.id}')" class="flex items-center gap-3 bg-rose-50/60 hover:bg-rose-100/80 p-3 rounded-2xl border border-rose-200/50 shadow-sm transition-all text-left cursor-pointer">
                <div class="w-9 h-9 rounded-xl bg-rose-500 text-white flex items-center justify-center flex-shrink-0"><i class="fa-solid fa-rotate-left text-xs"></i></div>
                <div><span class="text-[9px] font-extrabold text-rose-800 uppercase tracking-widest block">Devuelto</span><span class="text-sm font-black text-rose-700">${totalDevuelto} uds</span></div>
            </button>
            <button onclick="window.abrirModalVisualizarVentasAdmin('${item.id}')" class="flex items-center gap-3 bg-emerald-50/70 hover:bg-emerald-100/80 p-3 rounded-2xl border border-emerald-200/50 shadow-sm transition-all text-left cursor-pointer">
                <div class="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0"><i class="fa-solid fa-basket-shopping text-xs"></i></div>
                <div><span class="text-[9px] font-extrabold text-emerald-800 uppercase tracking-widest block">Vendido</span><span class="text-sm font-black text-slate-800">${unidadesVendidasCalculadas} uds</span></div>
            </button>
        </div>`;

    const warningBadge = isIncomplete
      ? `<div class="absolute -bottom-2 left-1/2 -translate-x-1/2 z-10 w-[105%]" style="margin-bottom:-10px;"><div class="bg-gradient-to-r from-orange-600 to-amber-500 text-white text-[8px] py-1 rounded-xl font-black uppercase tracking-wider shadow-md flex items-center justify-center gap-1.5 border-2 border-white"><i class="fa-solid fa-triangle-exclamation animate-pulse"></i> Incompleto</div></div>`
      : "";

    listContainer.innerHTML += `
        <div ondblclick="window.toggleStatusRapido('${item.id}', '${item.status}')"
             class="relative p-6 rounded-[2rem] border ${cardBgClass} transition-all duration-300 mb-5 group antialiased cursor-pointer select-none"
             style="font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;"
             title="Haz doble clic en cualquier parte para cambiar estatus (Activo/Suspender)">

            ${isSuspended ? `<div class="absolute -top-3 left-8 bg-red-500 text-white text-[9px] font-black uppercase px-4 py-1.5 rounded-full z-20 border-2 border-white tracking-widest shadow-md">Producto Pausado</div>` : ""}

            <!-- 🌟 Estructura Principal en Grid para aprovechar espacios en blanco -->
            <div class="flex flex-col lg:flex-row gap-6 items-start">

                <!-- Columna Izquierda: Imagen y Enlaces Rápidos de Redes -->
                <div class="flex flex-col gap-4 items-center flex-shrink-0 w-full lg:w-auto">
                    <div class="relative">
                        <div class="w-36 h-36 bg-slate-50 rounded-2xl overflow-hidden border-2 ${isSuspended ? "border-red-200" : "border-slate-100"} shadow-inner flex items-center justify-center">
                            <img src="${imageSrc || "https://via.placeholder.com/150"}" class="w-full h-full object-cover ${isSuspended ? "grayscale contrast-[0.8] opacity-60" : ""}" onerror="this.src='https://via.placeholder.com/150'">
                        </div>
                        ${warningBadge}
                    </div>

                    <!-- Botones de Enlaces Rápidos debajo de la imagen -->
                    <div class="flex items-center gap-2 bg-slate-50/80 p-1.5 rounded-2xl border border-slate-200/60 shadow-inner w-full justify-center">
                        <button onclick="window.copyProductLink('${item.id}')" class="w-9 h-9 bg-cyan-50 text-cyan-600 rounded-xl flex items-center justify-center hover:bg-cyan-600 hover:text-white transition-all shadow-sm border border-cyan-200/60 active:scale-95" title="Copiar Enlace">
                            <i class="fa-solid fa-link text-xs"></i>
                        </button>
                        <button onclick="window.abrirVinculoRapido('${item.id}')" class="w-9 h-9 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center hover:bg-amber-500 hover:text-white transition-all shadow-sm border border-amber-200/60 active:scale-95" title="Vincular Red Social">
                            <i class="fa-solid fa-share-nodes text-xs"></i>
                        </button>
                        ${videoActionHtml}
                    </div>
                </div>

                <!-- Columna Derecha: Información, Precios, Analíticas y Botón de Edición -->
                <div class="flex-1 w-full min-w-0">

                    <!-- Fila Superior: Proveedor, SKU y Analítica de Vistas en una sola línea fluida -->
                    <div class="flex flex-col xl:flex-row xl:items-center justify-between gap-3 mb-2 pb-2 border-b border-slate-100">
                        <div class="flex items-center gap-3">
                            <p class="text-[9px] text-slate-400 font-black uppercase tracking-widest">PROVEEDOR: ${item.suppliername || "VariusOnline"}</p>
                            <span class="text-[10px] font-black text-slate-700 font-mono bg-slate-100/80 px-2.5 py-1 rounded-xl border border-slate-200/60 shadow-inner">SKU: ${item.sku || "N/A"}</span>
                        </div>
                        <!-- Analítica de Vistas Compacta -->
                        <div class="flex-shrink-0">
                            ${statsVistasHTML}
                        </div>
                    </div>

                    <!-- Fila Central: Título, Fechas, Categoría, Stock y Precio -->
                    <div class="flex flex-col md:flex-row md:items-start justify-between gap-4 my-3">
                        <div class="flex-1 min-w-0">
                            <h3 class="text-xl font-black ${isSuspended ? "text-red-950" : "text-slate-800"} tracking-tight mb-1 truncate">${item.name}</h3>
                            ${metadatosFechasHTML}

                            <div class="flex flex-wrap items-center gap-3 mt-3">
                                <span class="px-3 py-1 rounded-xl ${colors.bg} ${colors.text} text-[10px] font-black uppercase border ${colors.border}">${item.category || "General"}</span>
                                <span class="px-3 py-1 rounded-xl bg-blue-50/80 text-slate-700 text-[10px] font-black tracking-tight border border-blue-100">Stock: <span class="text-blue-600 font-black text-xs font-mono tabular-nums">${item.stock || 0}</span> uds</span>
                            </div>
                        </div>

                        <!-- Bloque de Precio y Botón de Editar a la Derecha (Aprovechando espacio en blanco) -->
                        <div class="flex flex-col md:items-end justify-between gap-3 flex-shrink-0">
                            <div class="flex md:flex-col items-baseline md:items-end gap-2">
                                <span class="text-2xl text-emerald-600 font-black tracking-tighter leading-none">
                                    $${precioFinal.toLocaleString("es-VE", { minimumFractionDigits: 2 })}
                                </span>
                                ${
                                  tieneOferta
                                    ? `
                                    <div class="flex items-center gap-1.5">
                                        <span class="text-xs text-slate-400 line-through decoration-red-400 opacity-70 font-mono">
                                            $${precioBase.toLocaleString("es-VE", { minimumFractionDigits: 2 })}
                                        </span>
                                        <span class="bg-red-500 text-white text-[8px] font-black px-2 py-0.5 rounded-lg animate-pulse">
                                            -${porcentaje}%
                                        </span>
                                    </div>
                                `
                                    : ""
                                }
                            </div>

                            <button onclick="window.abrirModalParaEditar('${item.id}')" class="h-11 px-6 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl flex items-center justify-center gap-2 shadow-md hover:shadow-emerald-500/20 active:scale-95 transition-all border-b-4 border-emerald-700">
                                <i class="fa-solid fa-pen-to-square text-xs"></i> <span class="text-xs font-black uppercase tracking-wider">Editar Producto</span>
                            </button>
                        </div>
                    </div>

                    <!-- Micro-KPIs Operativos inferiores -->
                    ${microKPIsHtml}

                    <!-- Marquesina de Venta Entregada -->
                    ${marquesinaVentaEntregadaHTML}

                </div>
            </div>
        </div>`;
  });
}
function acumuladoDespachadoMapCount(id) {
  return acumuladoDespachosMap.get(id) || 0;
}
function applyFilters() {
  const searchTerm =
    document.getElementById("inventory-search")?.value.toLowerCase() || "";
  const filtered = allItems.filter((item) => {
    const matchesSearch =
      item.name?.toLowerCase().includes(searchTerm) ||
      item.sku?.toLowerCase().includes(searchTerm) ||
      item.suppliername?.toLowerCase().includes(searchTerm);
    const matchesCategory =
      currentCategory === "all" ||
      item.category?.toLowerCase() === currentCategory;
    let matchesKPI = true;
    if (activeKPIFilter === "critical") matchesKPI = (item.stock || 0) <= 5;
    if (activeKPIFilter === "active") matchesKPI = (item.stock || 0) > 0;
    if (activeKPIFilter === "offers")
      matchesKPI = item.onOffer === true || item.isOnSale === true;
    if (activeKPIFilter === "incomplete") matchesKPI = item.incomplety === true;
    if (activeKPIFilter === "suspended")
      matchesKPI = item.status === "SUSPENDED";
    if (activeKPIFilter === "vistas_hoy") matchesKPI = esHoy(item.ultimaVista); // 🌟 Filtro aplicado
    return matchesSearch && matchesCategory && matchesKPI;
  });
  renderCards(filtered);
}
function renderHistoryChart(labels, data) {
  const ctx = document.getElementById("purchaseChart").getContext("2d");
  if (myChart) myChart.destroy();
  myChart = new Chart(ctx, {
    type: "line",
    data: {
      labels: labels,
      datasets: [
        {
          label: "Cant. Comprada",
          data: data,
          borderColor: "#cdb4ff",
          backgroundColor: "rgba(205, 180, 255, 0.1)",
          borderWidth: 3,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: "#1E293B",
          pointRadius: 4,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        y: {
          beginAtZero: true,
          grid: { display: false },
          ticks: { font: { size: 9 } },
        },
        x: {
          grid: { display: false },
          ticks: {
            maxRotation: 45,
            minRotation: 45,
            font: { size: 8, weight: "bold" },
            color: "#94A3B8",
          },
        },
      },
    },
  });
}
window.formatearPrecio = (input) => {
  let value = input.value.replace(/\D/g, "");
  value = (value / 100).toFixed(2).replace(".", ",");
  input.value = value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
};
window.actualizarSKU = () => {
  const cat = document.querySelector('select[name="category"]').value;
  const random = Math.floor(1000 + Math.random() * 9000);
  document.getElementById("skuInput").value = `${cat}-${random}`;
};
const originalAbrir = window.abrirModalParaNuevo;
window.abrirModalParaNuevo = () => {
  const modal = document.getElementById("productModal");
  if (modal) {
    document.getElementById("productForm").reset();
    document.getElementById("previewContainer").innerHTML = "";
    document.getElementById("modalTitle").innerText = "Nuevo Producto Varius";
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    if (window.actualizarSKU) window.actualizarSKU();
  }
};
window.cerrarModal = () => {
  const modal = document.getElementById("productModal");
  if (modal) {
    modal.classList.add("hidden");
    const form = document.getElementById("productForm");
    if (form) form.reset();
    editingProductId = null;
    temporalProductImages = [];
    document.getElementById("previewContainer").innerHTML = "";
  }
};
window.copyProductLink = async (id) => {
  const link = new URL(`../../carrito.html?add=${encodeURIComponent(id)}&openCart=1`, import.meta.url).href;
  try {
    await navigator.clipboard.writeText(link);
    window.mostrarNotificacion("¡Enlace de compra copiado!", "success");
  } catch (err) {
    console.error("Error al copiar al portapapeles:", err);
    window.mostrarNotificacion("Error al copiar el enlace", "error");
  }
};
window.abrirModalParaEditar = (id) => {
  const item = allItems.find((p) => p.id === id);
  if (!item) return;
  window.abrirModalParaNuevo();
  editingProductId = id;
  document.getElementById("modalTitle").innerText =
    "Editar Producto: " + item.name;
  const statusField = document.querySelector('select[name="status"]');
  if (statusField) statusField.value = item.status || "ACTIVE";
  const netField = document.getElementById("videoNetwork");
  const urlField = document.getElementById("videoUrl");
  if (netField) netField.value = item.sharedVideo?.network || "";
  if (urlField) urlField.value = item.sharedVideo?.url || "";
  const form = document.getElementById("productForm");
  form.name.value = item.name || "";
  form.description.value = item.description || "";
  form.stock.value = item.stock || 0;
  form.price.value = (item.price || 0).toLocaleString("es-VE", {
    minimumFractionDigits: 2,
  });
  document.getElementById("skuInput").value = item.sku || "";
  form.isOffer.checked = item.onOffer || false;
  if (item.onOffer) {
    form.discount.value = item.offer || item.discount || 0;
    window.toggleOferta();
  }
  const preview = document.getElementById("previewContainer");
  if (preview) {
    preview.innerHTML = "";
    temporalProductImages = [];
    if (item.imageUrls && item.imageUrls.length > 0) {
      item.imageUrls.forEach((url) => {
        const imgId = `img-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
        temporalProductImages.push({
          id: imgId,
          dataUrl: url,
        });
      });
      renderImagePreviews();
    }
  }
};
window.toggleOferta = () => {
  const isOfferCheckbox = document.querySelector('input[name="isOffer"]');
  const offerContainer = document.getElementById("offerInputContainer");
  const discountInput = document.querySelector('input[name="discount"]');
  if (isOfferCheckbox && offerContainer) {
    if (isOfferCheckbox.checked) {
      offerContainer.classList.remove("hidden");
      if (discountInput) discountInput.required = true;
    } else {
      offerContainer.classList.add("hidden");
      if (discountInput) {
        discountInput.required = false;
        discountInput.value = "";
      }
    }
  }
};
const inputUrl = document.getElementById("inputUrlVideo");
const previewVideoContainer = document.getElementById("previewVideoContainer");
if (inputUrl && previewVideoContainer) {
  inputUrl.addEventListener("input", (e) => {
    const url = e.target.value.trim();
    const youtubeRegExp =
      /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(youtubeRegExp);
    if (match && match[2].length === 11) {
      const videoId = match[2];
      previewVideoContainer.innerHTML = `
                <iframe
                    class="w-full h-full rounded-2xl shadow-inner"
                    src="https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1"
                    frameborder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowfullscreen>
                </iframe>`;
    } else if (url === "") {
      previewVideoContainer.innerHTML =
        '<span class="text-slate-400 text-xs italic">Esperando URL de video...</span>';
    } else {
      previewVideoContainer.innerHTML = `
                <div class="flex flex-col items-center text-amber-500">
                    <i class="fa-solid fa-circle-exclamation text-2xl mb-2"></i>
                    <span class="text-[10px] font-bold">URL no reconocida como video válido</span>
                </div>`;
    }
  });
}
window.limpiarEnlaceVideo = () => {
  const input = document.getElementById("inputUrlVideo");
  const preview = document.getElementById("previewVideoContainer");
  const select = document.getElementById("selectRedSocial");
  const networkIcon = document.getElementById("networkIconContainer");
  if (input) input.value = "";
  if (select) select.value = "";
  if (networkIcon) {
    networkIcon.innerHTML =
      '<i class="fa-solid fa-share-nodes text-emerald-500 transition-transform"></i>';
  }
  if (preview) {
    preview.innerHTML =
      '<span class="text-slate-400 text-xs italic">Previsualización del video...</span>';
  }
};
document
  .getElementById("selectRedSocial")
  ?.addEventListener("change", function (e) {
    const iconContainer = document.getElementById("networkIconContainer");
    const valor = e.target.value;
    const iconos = {
      instagram:
        '<i class="fa-brands fa-instagram text-pink-500 scale-125 transition-transform"></i>',
      youtube:
        '<i class="fa-brands fa-youtube text-red-600 scale-125 transition-transform"></i>',
      tiktok:
        '<i class="fa-brands fa-tiktok text-slate-800 scale-125 transition-transform"></i>',
      default:
        '<i class="fa-solid fa-share-nodes text-emerald-500 transition-transform"></i>',
    };
    iconContainer.style.opacity = "0";
    setTimeout(() => {
      iconContainer.innerHTML = iconos[valor] || iconos["default"];
      iconContainer.style.opacity = "1";
    }, 150);
  });
window.toggleMenuVideo = (event, id) => {
  event.stopPropagation();
  document.querySelectorAll('[id^="menu-video-"]').forEach((el) => {
    if (el.id !== `menu-video-${id}`) el.classList.add("hidden");
  });
  const menu = document.getElementById(`menu-video-${id}`);
  menu.classList.toggle("hidden");
};
let idParaLimpiar = null;
window.ejecutarLimpiezaDirecta = (id) => {
  idParaLimpiar = id;
  const modal = document.getElementById("modal-confirm-delete");
  if (modal) {
    modal.classList.remove("hidden");
    modal.classList.add("flex");
  }
};
window.cerrarConfirmacion = () => {
  const modal = document.getElementById("modal-confirm-delete");
  if (modal) {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
  }
  idParaLimpiar = null;
};
document.addEventListener("click", () => {
  document
    .querySelectorAll('[id^="menu-video-"]')
    .forEach((el) => el.classList.add("hidden"));
});
window.cerrarModalCompartir = () => {
  const modal = document.getElementById("modal-compartir");
  if (modal) {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
  }
};
window.aplicarFiltrosDespacho = () => {
  const nombreFiltro = document
    .getElementById("filter-moto-nombre")
    .value.toLowerCase();
  const tipoFiltro = document
    .getElementById("filter-moto-tipo")
    .value.toLowerCase();
  const items = document.querySelectorAll("#historial-lista > div");
  items.forEach((card) => {
    const nombreCard = card
      .querySelector(".nombre-moto-card")
      .innerText.toLowerCase();
    const tipoCard = card
      .querySelector(".tipo-moto-card")
      .innerText.toLowerCase();
    const coincideNombre =
      nombreFiltro === "all" || nombreCard.includes(nombreFiltro);
    const coincideTipo = tipoFiltro === "all" || tipoCard.includes(tipoFiltro);
    if (coincideNombre && coincideTipo) {
      card.classList.remove("hidden");
    } else {
      card.classList.add("hidden");
    }
  });
};
function animateKPI(id, targetValue) {
  const element = document.getElementById(id);
  if (!element) return;
  let startValue = 0;
  const duration = 1500;
  const startTime = performance.now();
  function updateCounter(currentTime) {
    const elapsedTime = currentTime - startTime;
    const progress = Math.min(elapsedTime / duration, 1);
    const easedProgress = progress * (2 - progress);
    const currentValue = Math.floor(easedProgress * targetValue);
    element.textContent = currentValue.toLocaleString("es-VE");
    if (progress < 1) {
      requestAnimationFrame(updateCounter);
    }
  }
  requestAnimationFrame(updateCounter);
}
function updateKPIs(items) {
  let totalVal = 0,
    lowCount = 0;
  const totalProd = items.length;
  const activos = items.filter((i) => (i.stock || 0) > 0).length;
  const ofertas = items.filter(
    (i) => i.onOffer === true && (i.offer > 0 || i.discount > 0),
  ).length;
  const incompletos = items.filter((i) => i.incomplety === true).length;
  const suspendidos = items.filter((i) => i.status === "SUSPENDED").length;

  // 🌟 Conteo de productos visualizados el día de hoy
  const vistasHoyCount = items.filter((i) => esHoy(i.ultimaVista)).length;

  items.forEach((i) => {
    totalVal += (i.price || 0) * (i.stock || 0);
    if ((i.stock || 0) <= 5) lowCount++;
  });

  const lowElem = document.getElementById("stat-low-stock");
  const valElem = document.getElementById("stat-total-value");
  if (lowElem) lowElem.innerText = lowCount;
  if (valElem)
    valElem.innerText = `$${totalVal.toLocaleString("es-VE", { minimumFractionDigits: 2 })}`;

  animateKPI("kpi-total", totalProd);
  animateKPI("kpi-activos", activos);
  animateKPI("kpi-ofertas", ofertas);
  animateKPI("kpi-incompletos", incompletos);
  animateKPI("kpi-suspendidos", suspendidos);
  animateKPI("kpi-vistas-hoy", vistasHoyCount); // 🌟 Animamos el nuevo KPI
}
let myChart = null;
window.verHistorial = async (productId, productName) => {
  const modal = document.getElementById("history-modal");
  const tableBody = document.getElementById("history-table-body");
  const nameDisplay = document.getElementById("history-product-name");
  const totalDisplay = document.getElementById("history-grand-total");
  const product = allItems.find((p) => p.id === productId);
  const imgUrl = product?.imageUrls
    ? product.imageUrls[0]
    : "https://via.placeholder.com/50";
  nameDisplay.innerText = productName;
  nameDisplay.innerHTML = `
        <div class="flex items-center gap-3">
            <img src="${imgUrl}" class="w-10 h-10 rounded-xl object-cover border border-[#cdb4ff]/30 shadow-sm">
            <span class="px-3 py-1 bg-[#cdb4ff]/10 text-[#1E293B] text-sm rounded-xl border border-[#cdb4ff]/20">
                ${productName}
            </span>
        </div>
    `;
  nameDisplay.className = "inline-block mb-4";
  modal.classList.remove("hidden");
  modal.classList.add("flex");
  try {
    const q = query(collection(db, "compras"), orderBy("fecha_compra", "desc"));
    const querySnapshot = await getDocs(q);
    const chartLabels = [];
    const chartData = [];
    let html = "";
    let totalAcumulado = 0;
    querySnapshot.forEach((doc) => {
      const compra = doc.data();
      const itemMatch = compra.productos.find((p) => p.id === productId);
      if (itemMatch) {
        const fechaRaw = compra.fecha_compra?.toDate();
        const fechaStr = fechaRaw.toLocaleDateString("es-VE", {
          day: "2-digit",
          month: "short",
        });
        const subtotal =
          Number(itemMatch.precio_compra) * Number(itemMatch.cantidad);
        totalAcumulado += subtotal;
        chartLabels.push(fechaStr);
        chartData.push(itemMatch.cantidad);
        const row = `
                    <tr class="bg-white hover:bg-[#cdb4ff]/5 transition-colors">
                        <td class="py-4 pl-4 rounded-l-2xl border-b border-slate-50">
                            <p class="text-[10px] text-[#1E293B]">${fechaRaw.toLocaleDateString("es-VE")}</p>
                            <p class="text-[8px] text-[#cdb4ff] tracking-wider">${itemMatch.sku}</p>
                        </td>
                        <td class="py-4 border-b border-slate-50 text-[10px] text-slate-600">${compra.proveedor}</td>
                        <td class="py-4 text-center border-b border-slate-50">
                            <span class="bg-[#99D9C9]/20 text-[#2D6A4F] px-2.5 py-1 rounded-lg text-[10px]">${itemMatch.cantidad}</span>
                        </td>
                        <td class="py-4 text-right pr-4 rounded-r-2xl border-b border-slate-50">
                            <span class="text-[11px] text-[#1E293B]">$ ${Number(itemMatch.precio_compra).toLocaleString("es-VE", { minimumFractionDigits: 2 })}</span>
                        </td>
                    </tr>`;
        html = row + html;
      }
    });
    tableBody.innerHTML =
      html ||
      '<tr><td colspan="4" class="text-center py-10 text-slate-400 text-xs tracking-widest">Sin Registros de Compra</td></tr>';
    renderHistoryChart(chartLabels, chartData);
    totalDisplay.innerHTML = `
        <div class="flex flex-col items-end w-full">
            <span class="text-[9px] text-[#2D6A4F] tracking-[0.2em] mb-1">Inversión Total Acumulada</span>
            <div class="flex items-baseline gap-1">
                <span class="text-xs text-[#3b81f4]">$</span>
                <span class="text-2xl text-[#3b81f4] tracking-tighter">
                    ${totalAcumulado.toLocaleString("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
            </div>
        </div>`;
  } catch (error) {
    console.error("Error al cargar historial:", error);
    tableBody.innerHTML =
      '<tr><td colspan="4" class="text-center py-10 text-red-400 text-xs">Error al conectar con la base de datos</td></tr>';
    if (myChart) {
      myChart.destroy();
      myChart = null;
    }
  }
};
window.closeHistoryModal = () => {
  const modal = document.getElementById("history-modal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
};
window.verDevolucionesProducto = async (productoId) => {
  const modal = document.getElementById("modal-devoluciones-producto");
  const titulo = document.getElementById("dev-modal-titulo-producto");
  const skuLabel = document.getElementById("dev-modal-sku-producto");
  const imgContainer = document.getElementById("dev-modal-img-container");
  const container = document.getElementById("dev-modal-items-container");
  const totalMermasLabel = document.getElementById("dev-modal-total-mermas");

  if (!modal || !container) return;

  const product = allItems.find((p) => p.id === productoId);
  if (!product) {
    console.error("Error: Producto no encontrado en memoria local.");
    return;
  }

  const nombre = product.name || "N/A";
  const sku = product.sku || "N/A";
  const imagenUrl =
    product.imageUrls && product.imageUrls.length > 0
      ? product.imageUrls[0]
      : product.imageUrl || "";

  if (titulo) titulo.innerText = nombre;
  if (skuLabel) skuLabel.innerText = `SKU: ${sku}`;

  if (imgContainer) {
    if (imagenUrl) {
      imgContainer.innerHTML = `<img src="${imagenUrl}" class="w-full h-full object-cover rounded-[1.5rem] border border-pink-200 shadow-inner" alt="${nombre}">`;
    } else {
      imgContainer.innerHTML = `<div class="w-full h-full bg-white flex items-center justify-center rounded-[1.5rem] border border-pink-200 shadow-inner"><i class="fa-solid fa-box text-slate-300 text-lg"></i></div>`;
    }
  }

  container.innerHTML = `
        <div class="flex flex-col items-center justify-center py-20 text-slate-400">
            <i class="fa-solid fa-circle-notch animate-spin text-3xl text-purple-500 mb-3"></i>
            <p class="text-[10px] font-black uppercase tracking-widest text-slate-400">Sincronizando devoluciones...</p>
        </div>
    `;

  modal.classList.remove("hidden");
  modal.classList.add("flex");

  try {
    const devQuery = query(
      collection(db, "devoluciones"),
      orderBy("fechaDevolucion", "desc"),
    );
    const snapshot = await getDocs(devQuery);
    container.innerHTML = "";

    const registrosFiltrados = [];
    let totalMermasAcumulado = 0;

    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      if (
        data.productoNombre &&
        data.productoNombre.trim().toLowerCase() === nombre.trim().toLowerCase()
      ) {
        registrosFiltrados.push(data);
        totalMermasAcumulado += parseInt(
          data.cantidadDevuelta || data.cantidad || 0,
        );
      }
    });

    if (totalMermasLabel) {
      totalMermasLabel.innerText = `${totalMermasAcumulado} uds`;
    }

    if (registrosFiltrados.length === 0) {
      container.innerHTML = `
                <div class="flex flex-col items-center justify-center py-20 text-center opacity-80">
                    <div class="w-16 h-16 bg-purple-50 text-purple-500 rounded-[2rem] flex items-center justify-center mb-3 border border-purple-100 shadow-inner">
                        <i class="fa-solid fa-shield-heart text-2xl"></i>
                    </div>
                    <p class="text-slate-800 font-black text-xs uppercase tracking-wider">Sin Devoluciones</p>
                    <p class="text-[10px] text-slate-400 mt-1 max-w-[240px] font-medium">Este producto no registra mermas, roturas o cancelaciones de transporte.</p>
                </div>
            `;
      return;
    }

    registrosFiltrados.forEach((d) => {
      const fechaStr = d.fechaDevolucion
        ? d.fechaDevolucion.toDate().toLocaleDateString("es-ES", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          })
        : "Justo ahora";

      const notaHTML = d.nota
        ? `<div class="mt-3 p-3 bg-white/90 border border-pink-200/60 rounded-[1.5rem] text-[10px] text-slate-600 font-medium leading-relaxed shadow-inner">
                 <i class="fa-solid fa-comment-dots mr-1.5 text-purple-500"></i><strong class="uppercase text-[9px] tracking-wider text-slate-400">Nota:</strong> ${d.nota}
               </div>`
        : "";

      const devCard = document.createElement("div");
      devCard.className =
        "backdrop-blur-md p-5 rounded-[2.2rem] border border-pink-200/70 shadow-sm flex flex-col gap-4 transform transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md mb-3";
      devCard.style.background =
        "linear-gradient(to right, rgba(168, 85, 247, 0.12), rgba(236, 72, 153, 0.12), rgba(244, 63, 94, 0.12))";

      devCard.innerHTML = `
                <div class="flex justify-between items-center">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 bg-white rounded-[1.2rem] flex items-center justify-center text-purple-600 shadow-sm border border-pink-100">
                            <i class="fa-solid fa-rotate-left text-[11px]"></i>
                        </div>
                        <div>
                            <p class="text-[11px] font-black text-slate-800 uppercase tracking-tight">Retorno #${d.despachoId ? d.despachoId.substring(0, 6) : "N/A"}</p>
                            <p class="text-[10px] text-slate-400 font-bold">${fechaStr}</p>
                        </div>
                    </div>
                    <div class="text-right">
                        <p class="text-[9px] text-rose-600 font-black uppercase tracking-widest mb-0.5">Total Merma</p>
                        <p class="text-sm font-black text-rose-600 tracking-tight">-${d.cantidadDevuelta || d.cantidad || 0} UDS</p>
                    </div>
                </div>
                <div class="grid grid-cols-1 gap-2">
                    <div class="bg-white/90 p-3 rounded-[1.4rem] flex justify-between items-center shadow-inner border border-pink-100/60">
                        <div class="flex items-center gap-2">
                            <i class="fa-solid fa-user-check text-purple-400 text-[10px]"></i>
                            <span class="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Motorizado</span>
                        </div>
                        <span class="text-xs font-black text-slate-700 uppercase tracking-tight">${d.motorizadoNombre || "Sin Nombre"}</span>
                    </div>
                    <div class="bg-white/90 p-3 rounded-[1.4rem] flex justify-between items-center shadow-inner border border-pink-100/60">
                        <div class="flex items-center gap-2">
                            <i class="fa-solid fa-tag text-purple-400 text-[10px]"></i>
                            <span class="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Categoría</span>
                        </div>
                        <span class="text-[10px] font-black uppercase px-3 py-1 rounded-xl border bg-purple-50 text-purple-700 border-purple-200">
                            ${d.motorizadoTipo || "Moto"}
                        </span>
                    </div>
                </div>
                <div class="pt-3 border-t border-pink-200/50 flex flex-col">
                    <span class="text-[8px] text-slate-400 font-black uppercase tracking-widest mb-1">Motivo de Devolución</span>
                    <div class="flex items-center gap-1.5">
                        <span class="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span>
                        <span class="text-xs font-black text-rose-600 uppercase tracking-tight">${d.conceptoMerma || d.concepto || "No especificado"}</span>
                    </div>
                </div>
                ${notaHTML}
            `;
      container.appendChild(devCard);
    });
  } catch (e) {
    console.error("Error al cargar devoluciones del producto:", e);
  }
};
window.toggleStatusRapido = async (id, statusActual) => {
  try {
    const nuevoEstado = statusActual === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";
    const productRef = doc(db, "product", id);

    await updateDoc(productRef, {
      status: nuevoEstado,
      updatedAt: new Date(),
    });
    const msg =
      nuevoEstado === "SUSPENDED"
        ? "Producto Suspendido / Pausado"
        : "Producto Activado con éxito";
    window.mostrarNotificacion(msg, "success");
  } catch (error) {
    console.error("Error al cambiar estado rápido:", error);
    window.mostrarNotificacion(
      "Error al cambiar el estado del producto",
      "error",
    );
  }
};
window.abrirVinculoRapido = (id) => {
  editingProductId = id;
  const modal = document.getElementById("modal-compartir");
  if (modal) {
    window.limpiarEnlaceVideo();
    modal.classList.remove("hidden");
    modal.classList.add("flex");
  }
};
window.toggleMenuVideo = (event, id) => {
  event.stopPropagation();
  document.querySelectorAll('[id^="menu-video-"]').forEach((el) => {
    if (el.id !== `menu-video-${id}`) el.classList.add("hidden");
  });

  const menu = document.getElementById(`menu-video-${id}`);
  if (menu) {
    menu.classList.toggle("hidden");
  }
};
window.abrirModalVisualizarVentasAdmin = async function (
  productoId,
  filtroFechaSeleccionada = null,
) {
  const modal = document.getElementById("adminSalesVisualizationModal");
  const body = document.getElementById("adminSalesModalBody");
  if (!modal || !body) return;
  modal.classList.remove("hidden");

  if (!filtroFechaSeleccionada) {
    body.innerHTML = `
            <div class="text-center py-12 font-sans">
                <i class="fa-solid fa-circle-notch fa-spin text-emerald-500 text-2xl"></i>
                <p class="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-2">
                    Cargando Auditoría...
                </p>
            </div>`;
  }

  function resolverFechaVenta(rawFecha) {
    if (!rawFecha) return new Date();
    if (typeof rawFecha.toDate === "function") {
      const d = rawFecha.toDate();
      return isNaN(d.getTime()) ? new Date() : d;
    }
    if (rawFecha instanceof Date) {
      return isNaN(rawFecha.getTime()) ? new Date() : rawFecha;
    }
    if (typeof rawFecha === "number") {
      const d = new Date(rawFecha);
      return isNaN(d.getTime()) ? new Date() : d;
    }
    if (typeof rawFecha === "string") {
      const texto = rawFecha.trim();
      const dIso = new Date(texto);
      if (!isNaN(dIso.getTime())) return dIso;

      // Respaldo simple para cadenas tipo "YYYY-MM-DD..."
      const soloFecha = texto.slice(0, 10);
      const partes = soloFecha.split("-");
      if (partes.length === 3) {
        const dPartes = new Date(
          parseInt(partes[0], 10),
          parseInt(partes[1], 10) - 1,
          parseInt(partes[2], 10),
        );
        if (!isNaN(dPartes.getTime())) return dPartes;
      }
    }
    return new Date();
  }

  function formatearClaveJornada(dateObj) {
    const yyyy = dateObj.getFullYear();
    const mm = String(dateObj.getMonth() + 1).padStart(2, "0");
    const dd = String(dateObj.getDate()).padStart(2, "0");
    return yyyy + "-" + mm + "-" + dd;
  }

  try {
    const todasLasVentasProducto = [];
    const prodIdLimpio = String(productoId || "").trim();

    // 1. Ventas desde despachoscontratados (ENTREGADO)
    const despachosContratadosRef = collection(db, "despachoscontratados");
    const qDespachos = query(
      despachosContratadosRef,
      where("status", "==", "ENTREGADO"),
    );
    const snapDespachos = await getDocs(qDespachos);

    snapDespachos.docs.forEach((docSnap) => {
      const dataD = docSnap.data() || {};
      const items = Array.isArray(dataD.items) ? dataD.items : [];
      const foundItem = items.find(
        (i) => String(i.id || i.productId || "").trim() === prodIdLimpio,
      );

      if (foundItem) {
        const rawFecha = dataD.fecha || dataD.recaudadoAt || dataD.entregadoAt;
        const dateObj = resolverFechaVenta(rawFecha);
        todasLasVentasProducto.push({
          origen: "RUTA_CONTRATADA",
          idDocDespacho: docSnap.id,
          despachoMatch: dataD,
          itemMatchDoc: foundItem,
          objetoFecha: dateObj,
          fechaFiltroKey: formatearClaveJornada(dateObj),
        });
      }
    });

    // 2. Ventas desde orders (paymentStatus === "pagado", fecha en shippingUpdatedAt)
    try {
      const snapOrders = await getDocs(collection(db, "orders"));
      snapOrders.docs.forEach((docSnap) => {
        const dataO = docSnap.data() || {};
        const estadoPago = String(dataO.paymentStatus || "")
          .toLowerCase()
          .trim();
        if (estadoPago !== "pagado") return;

        const items = Array.isArray(dataO.items) ? dataO.items : [];
        const foundItem = items.find(
          (i) =>
            String(i.productId || i.id || i.productoId || "").trim() ===
            prodIdLimpio,
        );

        if (foundItem) {
          const rawFechaOrder =
            dataO.shippingUpdatedAt ||
            dataO.paidAt ||
            dataO.timestamp ||
            dataO.lastUpdate ||
            dataO.orderDate;
          const dateObj = resolverFechaVenta(rawFechaOrder);

          const cust = dataO.customerData || {};
          const pay = dataO.payment || {};
          const primerMetodo =
            Array.isArray(pay.methods) && pay.methods.length > 0
              ? pay.methods[0]
              : {};

          const qtyItem =
            parseInt(foundItem.quantity || foundItem.cantidad || 1, 10) || 1;
          const precioItem = parseFloat(foundItem.price || 0) || 0;
          const subtotalItem = parseFloat(foundItem.subtotal || 0) || 0;

          const baseUsd =
            dataO.totalUSD !== undefined && dataO.totalUSD !== null
              ? dataO.totalUSD
              : pay.usdEquivalent !== undefined && pay.usdEquivalent !== null
                ? pay.usdEquivalent
                : dataO.total !== undefined && dataO.total !== null
                  ? dataO.total
                  : subtotalItem > 0
                    ? subtotalItem
                    : precioItem * qtyItem;

          const montoUsdNum = Number(baseUsd) || 0;

          const baseBs =
            dataO.totalInBsAtRate !== undefined &&
            dataO.totalInBsAtRate !== null
              ? dataO.totalInBsAtRate
              : dataO.totalReceivedBs !== undefined &&
                  dataO.totalReceivedBs !== null
                ? dataO.totalReceivedBs
                : pay.bsAmount !== undefined && pay.bsAmount !== null
                  ? pay.bsAmount
                  : pay.originalAmount || 0;

          const montoBsNum = Number(baseBs) || 0;

          const partesPago = [];
          if (montoUsdNum > 0) {
            partesPago.push("USD: $" + montoUsdNum.toFixed(2));
          }
          if (montoBsNum > 0) {
            partesPago.push(
              "Bs: " +
                montoBsNum.toLocaleString("es-VE", {
                  minimumFractionDigits: 2,
                }),
            );
          }
          if (primerMetodo.bank) {
            partesPago.push(
              String(primerMetodo.bank).replace(/_/g, " ").toUpperCase(),
            );
          }
          if (pay.reference) {
            partesPago.push("Ref: " + pay.reference);
          }

          const tipoPagoOrder = String(
            pay.method || (pay.conversion && pay.conversion.type) || "EN LINEA",
          )
            .toUpperCase()
            .trim();

          const responsableOrder = String(
            dataO.assignedMotorizedName ||
              dataO.assignedSellerName ||
              dataO.assignmentSource ||
              "PEDIDO EN LINEA",
          )
            .toUpperCase()
            .trim();

          todasLasVentasProducto.push({
            origen: "ORDERS",
            idDocDespacho: docSnap.id,
            despachoMatch: {
              receptorNombre: responsableOrder,
              clienteNombre:
                cust.Customname ||
                cust.customName ||
                cust.nombre ||
                "CLIENTE VARIUS",
              clienteTelefono: cust.phone || dataO.phone || "SIN REGISTRO",
              tipoPagoSimplificado: tipoPagoOrder,
              detallePagoFinal:
                partesPago.length > 0
                  ? partesPago.join(" | ")
                  : "Pagado en Linea",
              montoTotalFacturado: montoUsdNum.toFixed(2),
            },
            itemMatchDoc: foundItem,
            objetoFecha: dateObj,
            fechaFiltroKey: formatearClaveJornada(dateObj),
          });
        }
      });
    } catch (errOrders) {
      console.warn(
        "⚠️ Aviso al consultar orders en modal de ventas:",
        errOrders,
      );
    }

    if (todasLasVentasProducto.length === 0) {
      body.innerHTML = `
                <div class="text-center py-12 font-sans text-slate-400">
                    <i class="fa-solid fa-folder-open text-2xl mb-2 text-slate-300"></i>
                    <p class="text-[9px] font-bold uppercase tracking-widest">Sin entregas registradas</p>
                </div>`;
      return;
    }

    todasLasVentasProducto.sort((a, b) => b.objetoFecha - a.objetoFecha);
    const fechasUnicasDisponibles = [
      ...new Set(todasLasVentasProducto.map((v) => v.fechaFiltroKey)),
    ];
    if (!filtroFechaSeleccionada) {
      filtroFechaSeleccionada = fechasUnicasDisponibles[0];
    }

    const ventasDelDiaFiltradas = todasLasVentasProducto.filter(
      (v) => v.fechaFiltroKey === filtroFechaSeleccionada,
    );

    let cantidadAcumuladaJornada = 0;
    let montoTotalGeneralJornada = 0;

    ventasDelDiaFiltradas.forEach((v) => {
      cantidadAcumuladaJornada +=
        parseInt(v.itemMatchDoc.quantity || v.itemMatchDoc.cantidad || 0, 10) ||
        0;
    });

    let htmlContenedorTarjetas = "";
    for (let index = 0; index < ventasDelDiaFiltradas.length; index++) {
      const registro = ventasDelDiaFiltradas[index];
      const despachoMatch = registro.despachoMatch;
      const itemMatchDoc = registro.itemMatchDoc;
      const idDocumentoDespachoContratado = registro.idDocDespacho;
      const esOrderOnline = registro.origen === "ORDERS";

      let fechaTxt = "00/00/0000 — 00:00:00";
      if (registro.objetoFecha) {
        fechaTxt = registro.objetoFecha
          .toLocaleString("es-ES", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false,
          })
          .replace(",", " —");
      }

      let montoTotalFacturado = despachoMatch.montoTotalFacturado;
      let stringTipoPagoSimplificado = despachoMatch.tipoPagoSimplificado;
      let stringDetallePagoFinal = despachoMatch.detallePagoFinal;

      if (!esOrderOnline) {
        let datosPagoMatch = null;
        try {
          const recaudacionRef = collection(db, "recaudacionexterna");
          const qRecaudacion = query(
            recaudacionRef,
            where("despachoContratadoId", "==", idDocumentoDespachoContratado),
          );
          const snapRecaudacion = await getDocs(qRecaudacion);
          if (!snapRecaudacion.empty) {
            datosPagoMatch = snapRecaudacion.docs[0].data();
          }
        } catch (e) {
          console.warn("Aviso pasivo pasarela:", e);
        }

        const desglose =
          (datosPagoMatch && datosPagoMatch.desglosePagos) ||
          despachoMatch.desglosePagos ||
          {};
        const bufferMetodosPago = [];
        stringTipoPagoSimplificado = "EFECTIVO";
        if (desglose.efectivoUSD)
          bufferMetodosPago.push("USD: $" + desglose.efectivoUSD);
        if (desglose.efectivoBs)
          bufferMetodosPago.push("Bs: " + desglose.efectivoBs);
        if (desglose.zelleUSD) {
          bufferMetodosPago.push("Zelle: $" + desglose.zelleUSD);
          stringTipoPagoSimplificado = "ZELLE / MIXTO";
        }
        if (desglose.pagoMovil && desglose.pagoMovil.montoBs) {
          bufferMetodosPago.push("PM: " + desglose.pagoMovil.montoBs + " Bs");
          stringTipoPagoSimplificado = "PAGO MÓVIL / MIXTO";
        }
        stringDetallePagoFinal =
          bufferMetodosPago.length > 0
            ? bufferMetodosPago.join(" | ")
            : "Liquidado Comercial en Ruta";

        montoTotalFacturado = Number(
          (datosPagoMatch && datosPagoMatch.montoTotalFacturadoUSD) ||
            despachoMatch.montoTotal ||
            parseFloat(itemMatchDoc.price || 0) *
              parseInt(itemMatchDoc.quantity || itemMatchDoc.cantidad || 1, 10),
        ).toFixed(2);
      }

      montoTotalGeneralJornada += parseFloat(montoTotalFacturado || 0);

      const idAcordeonCliente = "acordeonCliente_" + index;
      const idIconoCliente = "iconoFlechaCliente_" + index;
      const idAcordeonPago = "acordeonPago_" + index;
      const idIconoPago = "iconoFlechaPago_" + index;
      const cantItem =
        parseInt(itemMatchDoc.quantity || itemMatchDoc.cantidad || 1, 10) || 1;

      htmlContenedorTarjetas += `
                <div class="bg-gradient-to-r from-purple-500/15 via-pink-500/15 to-rose-500/15 backdrop-blur-md p-5 rounded-[2rem] border border-pink-200/60 shadow-sm flex flex-col gap-3 animate-fade-in transition-all duration-300 hover:shadow-md mb-4">
                    <div class="flex justify-between items-center pb-2 border-b border-pink-200/40 gap-2">
                        <div class="flex items-center gap-2.5 min-w-0">
                            <div class="w-9 h-9 bg-white rounded-xl flex items-center justify-center text-emerald-600 shadow-sm border border-slate-200/60 flex-shrink-0">
                                <i class="fa-solid fa-basket-shopping text-xs"></i>
                            </div>
                            <div class="min-w-0">
                                <p class="text-[11px] font-black text-slate-800 uppercase tracking-tight truncate">ORDEN #${index + 1} · ${cantItem} UD${cantItem === 1 ? "" : "S"}</p>
                                <span class="inline-block mt-0.5 px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-wider ${esOrderOnline ? "bg-purple-100 text-purple-700 border border-purple-200" : "bg-slate-100 text-slate-600 border border-slate-200"}">
                                    ${esOrderOnline ? "PEDIDO ONLINE (ORDERS)" : "RUTA CONTRATADA"}
                                </span>
                            </div>
                        </div>
                        <div class="text-right bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/20 shadow-inner flex-shrink-0">
                            <span class="text-[8px] text-emerald-700 font-extrabold uppercase tracking-widest block mb-0.5">MONTO TOTAL</span>
                            <span class="text-sm font-black text-emerald-600 tracking-tight tabular-nums">$${montoTotalFacturado}</span>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 gap-2 pt-1">
                        <div class="bg-white p-3 rounded-2xl flex items-center justify-between border border-slate-200/60 shadow-inner">
                            <span class="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Responsable</span>
                            <span class="text-[11px] font-black text-slate-800 uppercase">${despachoMatch.receptorNombre || "MOTORIZADO"}</span>
                        </div>
                        <div class="bg-white p-3 rounded-2xl flex items-center justify-between border border-slate-200/60 shadow-inner">
                            <span class="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Fecha y Hora</span>
                            <span class="text-[10px] font-black text-slate-800 uppercase font-mono">${fechaTxt}</span>
                        </div>
                    </div>

                    <div class="bg-white rounded-2xl border border-slate-200/60 overflow-hidden shadow-inner mt-1">
                        <button type="button" onclick="window.toggleAcordeonVarius('${idAcordeonCliente}', '${idIconoCliente}')"
                            class="w-full px-4 py-3 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer">
                            <div class="flex items-center gap-2">
                                <i class="fa-solid fa-user-group text-purple-600 text-[10px]"></i>
                                <span class="text-[9px] font-black text-slate-700 uppercase tracking-wider">Ficha del Cliente</span>
                            </div>
                            <i id="${idIconoCliente}" class="fa-solid fa-chevron-down text-slate-400 text-[9px] transition-transform duration-200"></i>
                        </button>
                        <div id="${idAcordeonCliente}" class="hidden p-4 space-y-2 border-t border-slate-100 bg-slate-50/50 text-[10px]">
                            <div class="flex justify-between items-center">
                                <span class="text-slate-400 font-bold uppercase">Cliente:</span>
                                <span class="text-slate-800 font-black uppercase text-[11px]">${despachoMatch.clienteNombre || "CLIENTE VARIUS"}</span>
                            </div>
                            <div class="flex justify-between items-center pt-1 border-t border-slate-100">
                                <span class="text-slate-400 font-bold uppercase">Teléfono:</span>
                                <span class="text-emerald-700 font-mono font-black text-xs bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-100">${despachoMatch.clienteTelefono || "SIN REGISTRO"}</span>
                            </div>
                        </div>
                    </div>

                    <div class="bg-white rounded-2xl border border-slate-200/60 overflow-hidden shadow-inner">
                        <button type="button" onclick="window.toggleAcordeonVarius('${idAcordeonPago}', '${idIconoPago}')"
                            class="w-full px-4 py-3 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer">
                            <div class="flex items-center gap-2">
                                <i class="fa-solid fa-credit-card text-emerald-600 text-[10px]"></i>
                                <span class="text-[9px] font-black text-slate-700 uppercase tracking-wider">Detalle del Pago y Conciliación</span>
                            </div>
                            <i id="${idIconoPago}" class="fa-solid fa-chevron-down text-slate-400 text-[9px] transition-transform duration-200"></i>
                        </button>
                        <div id="${idAcordeonPago}" class="hidden p-4 space-y-2 border-t border-slate-100 bg-slate-50/50 text-[10px]">
                            <div class="flex justify-between">
                                <span class="text-slate-400 font-bold uppercase">Tipo de Pago:</span>
                                <span class="text-slate-700 font-black uppercase">${stringTipoPagoSimplificado}</span>
                            </div>
                            <div class="flex justify-between gap-3">
                                <span class="text-slate-400 font-bold uppercase flex-shrink-0">Liquidación:</span>
                                <span class="text-slate-700 font-black uppercase text-right">${stringDetallePagoFinal}</span>
                            </div>
                        </div>
                    </div>
                </div>
            `;
    }

    let opcionesFechasHtml = "";
    fechasUnicasDisponibles.forEach((fKey) => {
      const partesF = fKey.split("-");
      opcionesFechasHtml += `<option value="${fKey}" ${fKey === filtroFechaSeleccionada ? "selected" : ""}>📅 JORNADA: ${partesF[2]}/${partesF[1]}/${partesF[0]}</option>`;
    });

    let urlImagen = FALLBACK_FAVICON_URL;
    try {
      const productDoc = await getDoc(doc(db, "product", productoId));
      if (productDoc.exists()) {
        const pData = productDoc.data() || {};
        urlImagen =
          (pData.imageUrls && pData.imageUrls[0]) ||
          (pData.images && pData.images[0]) ||
          FALLBACK_FAVICON_URL;
      }
    } catch (errProd) {}

    const primerVenta =
      ventasDelDiaFiltradas[0] && ventasDelDiaFiltradas[0].itemMatchDoc;
    const nombreMaestroProd = String(
      (primerVenta && (primerVenta.name || primerVenta.nombre)) || "PRODUCTO",
    )
      .toUpperCase()
      .trim();

    body.innerHTML = `
            <div class="w-full space-y-4 font-sans text-slate-600 antialiased tracking-wide select-none">
                <div class="relative">
                    <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-purple-500 text-xs pointer-events-none">
                        <i class="fa-solid fa-calendar-days"></i>
                    </span>
                    <select onchange="window.abrirModalVisualizarVentasAdmin('${productoId}', this.value)"
                            class="w-full h-12 bg-gradient-to-r from-purple-500/15 via-pink-500/15 to-rose-500/15 border border-pink-200/60 rounded-2xl pl-10 pr-8 text-[10px] font-black text-slate-700 outline-none uppercase tracking-tight shadow-sm cursor-pointer appearance-none">
                        ${opcionesFechasHtml}
                    </select>
                    <span class="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-[10px] pointer-events-none">
                        <i class="fa-solid fa-chevron-down"></i>
                    </span>
                </div>

                <div class="bg-gradient-to-r from-purple-500/15 via-pink-500/15 to-rose-500/15 backdrop-blur-md p-5 rounded-[2.25rem] border border-pink-200/60 shadow-sm flex items-center gap-5 text-slate-800 relative overflow-hidden">
                    <div class="w-20 h-20 bg-white rounded-[1.75rem] overflow-hidden flex-shrink-0 border border-slate-200/80 shadow-inner flex items-center justify-center">
                        <img src="${urlImagen}" class="w-full h-full object-cover" onerror="this.onerror=null;this.src='${FALLBACK_FAVICON_URL}'">
                    </div>
                    <div class="flex-1 min-w-0">
                        <span class="px-2.5 py-0.5 bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-[8px] font-black uppercase tracking-widest inline-block mb-1">
                            Ventas en Línea
                        </span>
                        <h4 class="text-xs md:text-sm font-black text-slate-800 uppercase tracking-tight truncate">
                            ${nombreMaestroProd}
                        </h4>
                        <p class="text-[9px] text-emerald-600 font-black uppercase tracking-wider mt-1">
                            Acumulado: ${cantidadAcumuladaJornada} UDS
                        </p>
                    </div>
                </div>

                <div class="space-y-3 pt-2">
                    ${htmlContenedorTarjetas}
                </div>

                <div class="bg-gradient-to-r from-emerald-500/15 via-emerald-400/10 to-teal-500/15 backdrop-blur-md p-5 rounded-[2rem] border border-emerald-200/60 shadow-sm flex items-center justify-between mt-4 text-slate-800">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-emerald-600 shadow-sm border border-slate-200/60">
                            <i class="fa-solid fa-wallet text-sm"></i>
                        </div>
                        <div>
                            <p class="text-[8px] font-black text-slate-400 uppercase tracking-widest">Balance Total Jornada</p>
                            <p class="text-[11px] font-black text-slate-800 uppercase tracking-tight">${ventasDelDiaFiltradas.length} Órdenes Registradas</p>
                        </div>
                    </div>
                    <div class="text-right bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/20 shadow-inner">
                        <span class="text-[8px] text-emerald-700 font-extrabold uppercase tracking-widest block mb-0.5">TOTAL GENERAL</span>
                        <span class="text-base font-black text-emerald-600 tracking-tight tabular-nums">$${montoTotalGeneralJornada.toFixed(2)}</span>
                    </div>
                </div>
            </div>
        `;
  } catch (error) {
    console.error("❌ Error en renderizado estético del modal:", error);
  }
};
window.toggleAcordeonVarius = function (idAcordeon, idIcono) {
  const contenedor = document.getElementById(idAcordeon);
  const icono = document.getElementById(idIcono);
  if (!contenedor) return;
  if (contenedor.classList.contains("hidden")) {
    contenedor.classList.remove("hidden");
    if (icono) icono.classList.add("rotate-180");
  } else {
    contenedor.classList.add("hidden");
    if (icono) icono.classList.remove("rotate-180");
  }
};
window.cerrarModalVisualizarVentasAdmin = function () {
  const modal = document.getElementById("adminSalesVisualizationModal");
  if (modal) modal.classList.add("hidden");
};
window.addEventListener("load", initInventory);
// ==========================================
// CONTROLADOR DE CANTIDAD DE POSESIÓN (- / +)
// ==========================================

window.modificarCantidadPossession = (prodId, delta, stockDisponible) => {
  const input = document.getElementById(`qty-input-${prodId}`);
  if (!input) return;

  let valorActual = parseInt(input.value) || 1;
  let nuevoValor = valorActual + delta;

  if (nuevoValor < 1) {
    nuevoValor = 1;
  } else if (nuevoValor > stockDisponible) {
    window.showVariusNotification(
      "Límite de Stock",
      `Solo tienes ${stockDisponible} unidades disponibles de este producto.`,
      "warning",
    );
    nuevoValor = stockDisponible;
  }

  input.value = nuevoValor;
};
// 🌟 Controladores de Apertura y Cierre del Modal de Resumen de Vistas
window.abrirModalResumenVistas = function () {
  const modal = document.getElementById("modalResumenVistas");
  if (modal) {
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    window.renderizarListaResumenVistas("mas_vistos"); // Por defecto inicia ordenado por más vistos
  }
};

window.cerrarModalResumenVistas = function () {
  const modal = document.getElementById("modalResumenVistas");
  if (modal) {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
  }
};

// 🌟 Motor de Renderizado y Ordenamiento del Resumen de Vistas
window.renderizarListaResumenVistas = function (criterio) {
  const container = document.getElementById("contenedorListaVistas");
  if (!container) return;

  // Actualizar estilos activos de los botones de filtro en el modal
  ["mas", "menos", "ultimos"].forEach((tipo) => {
    const btn = document.getElementById(`btn-filtro-${tipo}`);
    if (!btn) return;
    if (tipo === criterio.replace("_vistos", "")) {
      btn.className =
        "py-2.5 px-3 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all bg-purple-600 text-white shadow-sm";
    } else {
      btn.className =
        "py-2.5 px-3 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all bg-white text-slate-600 hover:bg-slate-100";
    }
  });

  // Clonamos el arreglo global para no afectar el orden original del inventario
  let listaOrdenada = [...allItems];

  if (criterio === "mas_vistos") {
    listaOrdenada.sort((a, b) => (b.vistasCount || 0) - (a.vistasCount || 0));
  } else if (criterio === "menos_vistos") {
    listaOrdenada.sort((a, b) => (a.vistasCount || 0) - (a.vistasCount || 0));
  } else if (criterio === "ultimos_vistos") {
    listaOrdenada.sort((a, b) => {
      const fechaA = a.ultimaVista?.toDate
        ? a.ultimaVista.toDate()
        : a.ultimaVista
          ? new Date(a.ultimaVista)
          : new Date(0);
      const fechaB = b.ultimaVista?.toDate
        ? b.ultimaVista.toDate()
        : b.ultimaVista
          ? new Date(b.ultimaVista)
          : new Date(0);
      return fechaB - fechaA; // Del más reciente al más antiguo
    });
  }

  if (listaOrdenada.length === 0) {
    container.innerHTML = `
            <div class="text-center py-16 opacity-40">
                <i class="fa-solid fa-box-open text-4xl mb-3"></i>
                <p class="text-[10px] font-black uppercase tracking-widest">No hay productos registrados</p>
            </div>
        `;
    return;
  }

  container.innerHTML = listaOrdenada
    .map((item, index) => {
      const totalVistas = item.vistasCount || 0;
      const imgUrl =
        item.imageUrls && item.imageUrls.length > 0
          ? item.imageUrls[0]
          : item.imageUrl || "https://via.placeholder.com/100";

      let ultimaFechaStr = "Sin actividad";
      if (item.ultimaVista && typeof item.ultimaVista.toDate === "function") {
        ultimaFechaStr = item.ultimaVista.toDate().toLocaleDateString("es-ES", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
      }

      return `
            <div class="p-4 rounded-2xl border border-pink-200/60 shadow-sm flex items-center justify-between gap-4 transition-all hover:shadow-md" style="background: linear-gradient(to right, rgba(168, 85, 247, 0.05), rgba(236, 72, 153, 0.05), rgba(244, 63, 94, 0.05));">
                <div class="flex items-center gap-3.5 min-w-0">
                    <span class="w-6 text-center text-xs font-black text-slate-400 font-mono">#${index + 1}</span>
                    <div class="w-14 h-14 bg-white rounded-xl overflow-hidden border border-slate-200/80 flex-shrink-0 flex items-center justify-center shadow-inner">
                        <img src="${imgUrl}" class="w-full h-full object-cover" onerror="this.src='https://via.placeholder.com/100'">
                    </div>
                    <div class="min-w-0">
                        <h4 class="text-xs font-black text-slate-800 tracking-tight truncate uppercase">${item.name}</h4>
                        <div class="flex items-center gap-2 mt-1">
                            <span class="px-2 py-0.5 bg-purple-50 text-purple-700 border border-purple-200/60 rounded-md text-[8px] font-black uppercase">${item.category || "General"}</span>
                            <span class="text-[9px] font-mono font-bold text-slate-400">SKU: ${item.sku || "N/A"}</span>
                        </div>
                    </div>
                </div>

                <div class="text-right flex-shrink-0">
                    <div class="flex items-center justify-end gap-1.5 text-purple-700">
                        <i class="fa-solid fa-eye text-xs"></i>
                        <span class="text-sm font-black font-mono">${totalVistas}</span>
                        <span class="text-[9px] font-bold text-slate-500">vistas</span>
                    </div>
                    <span class="text-[9px] font-mono text-slate-400 block mt-0.5">${ultimaFechaStr}</span>
                </div>
            </div>
        `;
    })
    .join("");
};
