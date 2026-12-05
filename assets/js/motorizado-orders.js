// assets/js/motorizado-orders.js
// Versión unificada y blindada: Gestión de órdenes, inventario en custodia, trazabilidad y cobros.
import {
    getApps,
    initializeApp,
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";
import {
    getAuth,
    onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";
import {
    addDoc,
    collection,
    connectFirestoreEmulator,
    doc,
    getDoc,
    getDocs,
    getFirestore,
    onSnapshot,
    query,
    runTransaction,
    serverTimestamp,
    updateDoc,
    where,
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const FALLBACK_FAVICON_URL = new URL("../img/favicon.png", import.meta.url).href;

// Control de entorno seguro de emulador
const USAR_EMULADOR = false;
if (location.hostname === "127.0.0.1" || location.hostname === "localhost") {
  if (USAR_EMULADOR) {
    try {
      connectFirestoreEmulator(db, "127.0.0.1", 8080);
    } catch (e) {
      console.warn("⚠️ El emulador ya estaba conectado:", e);
    }
  }
}

// Variables globales de estado y caché
window.coordenadasProductosCache = {};
const tbody = document.getElementById("ordersTbody");
const applyBtn = document.getElementById("applyFilters");
const resetBtn = document.getElementById("resetFilters");
const searchInput = document.getElementById("q");
const downloadCsvBtn = document.getElementById("downloadCsv");
const toastEl = document.getElementById("toast");
const kpiAssigned = document.getElementById("kpi-assigned");
const deliveredEl = document.getElementById("kpi-delivered");
const deliveredTodayEl = document.getElementById("kpi-delivered-today");

let currentUser = null;
let currentUserRole = null;
let unsubscribeOrders = null;
let unsubscribeDespachos = null;
let ordersCache = [];
let productosEnCustodiaCache = [];
let activeFilter = {};
let motorizadoId = null;
let tipoMotorizadoSesion = "interno";
let cacheRutasModal = [];
let despachoActivoCobroId = null;
let motorizadoNombre = "Cargando...";
let motorizadoTipo = "interno";

// Sistema de notificaciones unificado
window.showVariusNotification = (titulo, mensaje, tipo = "success") => {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    container.className =
      "fixed top-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3 pointer-events-none px-4 w-full max-w-sm z-[999999]";
    document.body.appendChild(container);
  }
  container.style.setProperty("z-index", "999999", "important");
  const toast = document.createElement("div");
  const config = {
    success: {
      icon: "fa-check-circle",
      color: "bg-emerald-500",
      light: "bg-emerald-50",
      text: "text-emerald-700",
    },
    error: {
      icon: "fa-exclamation-triangle",
      color: "bg-rose-500",
      light: "bg-rose-50",
      text: "text-rose-700",
    },
    warning: {
      icon: "fa-triangle-exclamation",
      color: "bg-amber-500",
      light: "bg-amber-50",
      text: "text-amber-800",
    },
    info: {
      icon: "fa-circle-info",
      color: "bg-indigo-500",
      light: "bg-indigo-50",
      text: "text-indigo-700",
    },
  }[tipo] || {
    icon: "fa-check-circle",
    color: "bg-emerald-500",
    light: "bg-emerald-50",
    text: "text-emerald-700",
  };

  toast.className = `flex items-center w-full p-4 rounded-[1.8rem] shadow-[0_25px_60px_rgba(0,0,0,0.2)] border border-white/90 ${config.light} pointer-events-auto transform transition-all duration-500 animate-slide-down`;
  toast.style.setProperty("z-index", "999999", "important");
  toast.innerHTML = `
        <div class="flex-shrink-0 w-11 h-11 ${config.color} text-white rounded-2xl flex items-center justify-center shadow-lg shadow-black/5">
            <i class="fa-solid ${config.icon} text-lg"></i>
        </div>
        <div class="ml-4 flex-1">
            <h4 class="text-[11px] font-black uppercase tracking-[0.15em] ${config.text} leading-none">${titulo}</h4>
            <p class="text-[10px] text-slate-500 font-bold leading-tight mt-1">${mensaje}</p>
        </div>
    `;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add("opacity-0", "-translate-y-4", "scale-95");
    setTimeout(() => toast.remove(), 500);
  }, 4000);
};

function escapeHtml(s) {
  if (s === undefined || s === null) return "";
  return String(s).replace(
    /[&<>"'`=\/]/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ] || c,
  );
}

function formatDate(ts) {
  if (!ts) return "-";
  if (ts.toDate) ts = ts.toDate();
  const d = new Date(ts);
  return d.toLocaleString();
}

function toDateSafe(value) {
  if (!value) return null;
  if (value.toDate) return value.toDate();
  try {
    return new Date(value);
  } catch (e) {
    return null;
  }
}

function startOfTodayLocal() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

async function ensureRoleIsMotorized(user) {
  try {
    const userRef = doc(db, "users", user.uid);
    const snap = await getDoc(userRef);
    const role = snap.exists() ? snap.data().role || snap.data().rol || "" : "";
    currentUserRole = role.toLowerCase().trim();
    return currentUserRole === "motorizado";
  } catch (err) {
    console.error("Error leyendo rol:", err);
    return false;
  }
}

function forzarFiltroOcultarKpisAdmin() {
  const kpisAdminIds = [
    "kpi-stock",
    "kpi-orders",
    "kpi-ventas-dia-value",
    "kpi-visitas-carrito-value",
    "kpi-cash",
  ];
  kpisAdminIds.forEach((id) => {
    const elementoKpi = document.getElementById(id);
    if (elementoKpi) {
      const tarjetaContenedora = elementoKpi.closest(".bg-white.rounded-3xl");
      if (
        tarjetaContenedora &&
        tarjetaContenedora.id !== "kpiContratadosContainer"
      ) {
        tarjetaContenedora.style.setProperty("display", "none", "important");
      }
    }
  });
  document
    .querySelectorAll(".admin-only")
    .forEach((el) => el.style.setProperty("display", "none", "important"));
}

// Sincronización de inventario en custodia y despachos
async function listenDespachosInventario(userEmail) {
  if (unsubscribeDespachos) {
    unsubscribeDespachos();
    unsubscribeDespachos = null;
  }
  try {
    const usersRef = collection(db, "users");
    const qUser = query(usersRef, where("email", "==", userEmail));
    const userSnapshot = await getDocs(qUser);
    if (userSnapshot.empty) return;

    const datosUsuarioBadge = userSnapshot.docs[0].data();
    const userDocId = userSnapshot.docs[0].id;
    const motoId =
      datosUsuarioBadge.motoId || datosUsuarioBadge.name || userDocId;
    const tipoCrudo =
      datosUsuarioBadge.tipoMotorizado || datosUsuarioBadge.type || "interno";
    tipoMotorizadoSesion = tipoCrudo.toLowerCase().trim();

    const badgeEl = document.getElementById("user-type-badge");
    if (badgeEl) {
      badgeEl.textContent = tipoMotorizadoSesion;
      if (tipoMotorizadoSesion === "externo") {
        badgeEl.className =
          "inline-block text-[9px] font-black uppercase px-2 py-1 rounded-lg bg-purple-50 text-purple-600 border border-purple-100 animate-pulse";
      } else if (tipoMotorizadoSesion === "subcontratado") {
        badgeEl.className =
          "inline-block text-[9px] font-black uppercase px-2 py-1 rounded-lg bg-blue-50 text-blue-600 border border-blue-100";
      } else {
        badgeEl.className =
          "inline-block text-[9px] font-black uppercase px-2 py-1 rounded-lg bg-gray-50 text-gray-500 border border-gray-100";
      }
    }

    const despachosRef = collection(db, "despachos");
    const qDespachos = query(
      despachosRef,
      where("motorizadoId", "in", [motoId, datosUsuarioBadge.name, userDocId]),
    );
    unsubscribeDespachos = onSnapshot(qDespachos, async (snapshot) => {
      let unidadesTotales = 0;
      const mapeosPromesas = [];
      const inventarioTemporal = {};
      const docsOrdenados = snapshot.docs.slice().sort((a, b) => {
        const dataA = a.data();
        const dataB = b.data();
        const dateA =
          dataA.fecha && typeof dataA.fecha.toDate === "function"
            ? dataA.fecha.toDate()
            : new Date(0);
        const dateB =
          dataB.fecha && typeof dataB.fecha.toDate === "function"
            ? dataB.fecha.toDate()
            : new Date(0);
        return dateB - dateA;
      });

      docsOrdenados.forEach((despachoDoc) => {
        const despachoData = despachoDoc.data();
        const estado = String(despachoData.estado || despachoData.status || "")
          .toLowerCase()
          .trim();
        if (
          estado === "entregado" ||
          estado === "cancelado" ||
          estado === "devuelto"
        )
          return;

        const items = despachoData.items || [];
        let fechaTexto = "Hoy";
        let objetoFechaNativa = new Date(0);
        if (despachoData.fecha) {
          fechaTexto = despachoData.fecha.toDate
            ? formatDate(despachoData.fecha)
            : String(despachoData.fecha);
          objetoFechaNativa = despachoData.fecha.toDate
            ? despachoData.fecha.toDate()
            : new Date(despachoData.fecha);
        }

        items.forEach((item) => {
          const prodId = String(item.id || "").trim();
          const cantidad = parseInt(item.cantidad) || 0;
          const precio = parseFloat(item.precioUnitario) || 0;
          if (!prodId) return;
          unidadesTotales += cantidad;

          if (inventarioTemporal[prodId]) {
            inventarioTemporal[prodId].quantity += cantidad;
            inventarioTemporal[prodId].subtotal += precio * cantidad;
            if (objetoFechaNativa > inventarioTemporal[prodId]._rawDate) {
              inventarioTemporal[prodId].fecha = fechaTexto;
              inventarioTemporal[prodId]._rawDate = objetoFechaNativa;
            }
          } else {
            inventarioTemporal[prodId] = {
              id: prodId,
              sku: item.sku || "N/A",
              name: item.name || item.nombre || "Producto",
              image: FALLBACK_FAVICON_URL,
              price: precio,
              quantity: cantidad,
              subtotal: precio * cantidad,
              fecha: fechaTexto,
              _rawDate: objetoFechaNativa,
              clienteNombre:
                despachoData.clienteNombre ||
                despachoData.cliente ||
                "Cliente Varius",
              clienteTelefono:
                despachoData.clienteTelefono ||
                despachoData.telefono ||
                "Sin Registro",
            };
            const promesaFoto = getDoc(doc(db, "product", prodId))
              .then((prodSnap) => {
                if (prodSnap.exists()) {
                  const prodData = prodSnap.data();
                  if (prodData.imageUrls?.[0])
                    inventarioTemporal[prodId].image = prodData.imageUrls[0];
                  else if (prodData.images?.[0])
                    inventarioTemporal[prodId].image = prodData.images[0];
                }
              })
              .catch((e) => console.error(e));
            mapeosPromesas.push(promesaFoto);
          }
        });
      });

      await Promise.all(mapeosPromesas);
      productosEnCustodiaCache = Object.values(inventarioTemporal).sort(
        (a, b) => b._rawDate - a._rawDate,
      );
      const kpiPossesion = document.getElementById("kpi-possesion-value");
      if (kpiPossesion) kpiPossesion.textContent = String(unidadesTotales);

      const modalCustodia = document.getElementById("possessionModal");
      if (modalCustodia && !modalCustodia.classList.contains("hidden")) {
        if (typeof window.renderPossessionProducts === "function") {
          window.renderPossessionProducts(productosEnCustodiaCache);
        }
      }
    });
  } catch (err) {
    console.error("Error en inventario de despachos:", err);
  }
}

// Escucha de pedidos asignados al motorizado
function listenMotorOrders(uid) {
  if (unsubscribeOrders) {
    unsubscribeOrders();
    unsubscribeOrders = null;
  }
  const ordersCol = collection(db, "orders");
  const q = query(ordersCol, where("assignedMotor", "==", uid));

  unsubscribeOrders = onSnapshot(
    q,
    (snapshot) => {
      let totalDelivered = 0;
      let deliveredToday = 0;
      let assignedCount = 0;
      const todayStart = startOfTodayLocal();
      const arr = [];

      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        arr.push({ id: docSnap.id, ...data });
        assignedCount++;
        const status = (data.shippingStatus || data.status || "")
          .toString()
          .toLowerCase();
        if (status === "entregado" || status === "delivered") {
          totalDelivered++;
          const deliveredAt =
            data.deliveredAt && typeof data.deliveredAt.toDate === "function"
              ? data.deliveredAt.toDate()
              : data.shippingUpdatedAt &&
                  typeof data.shippingUpdatedAt.toDate === "function"
                ? data.shippingUpdatedAt.toDate()
                : null;
          if (deliveredAt && deliveredAt >= todayStart) deliveredToday++;
        }
      });

      arr.sort((a, b) => {
        const da = toDateSafe(a.orderDate || a.createdAt);
        const dbt = toDateSafe(b.orderDate || b.createdAt);
        if (!da && !dbt) return 0;
        if (!da) return 1;
        if (!dbt) return -1;
        return dbt - da;
      });

      ordersCache = arr;
      if (deliveredEl) deliveredEl.textContent = String(totalDelivered);
      if (deliveredTodayEl)
        deliveredTodayEl.textContent = String(deliveredToday);
      if (kpiAssigned) kpiAssigned.textContent = String(assignedCount);
      renderOrders();
    },
    (err) => {
      console.error("Orders onSnapshot error:", err);
    },
  );
}

function normalizeOrder(raw) {
  const o = { ...raw };
  o.clientName =
    (raw.customerData &&
      (raw.customerData.Customname ||
        raw.customerData.name ||
        raw.customerData.customName)) ||
    raw.customerName ||
    raw.customer ||
    "";
  o.productTitle =
    Array.isArray(raw.items) && raw.items.length
      ? raw.items.map((i) => i.name || i.title || "").join(", ")
      : raw.productTitle || "";
  o._orderDate =
    raw.orderDate && raw.orderDate.toDate
      ? raw.orderDate.toDate()
      : raw.orderDate
        ? new Date(raw.orderDate)
        : raw.createdAt && raw.createdAt.toDate
          ? raw.createdAt.toDate()
          : null;
  o.paymentStatus = (raw.paymentStatus || "").toString().toLowerCase();
  o.shippingStatus = (raw.shippingStatus || raw.status || "")
    .toString()
    .toLowerCase();
  return o;
}

function matchesFilters(o, filters) {
  if (filters.search) {
    const s = filters.search.toLowerCase();
    const possible = [
      (o.clientName || "").toLowerCase(),
      (o.productTitle || "").toLowerCase(),
      (o.id || "").toLowerCase(),
    ];
    if (!possible.some((p) => p.includes(s))) return false;
  }
  return true;
}

function renderOrders() {
  if (!tbody) return;
  tbody.innerHTML = "";
  const visible = ordersCache
    .map(normalizeOrder)
    .filter((o) => matchesFilters(o, activeFilter));
  forzarFiltroOcultarKpisAdmin();

  if (visible.length === 0) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td colspan="10" style="text-align:center;padding:18px;">No hay pedidos para mostrar</td>`;
    tbody.appendChild(tr);
    return;
  }

  visible.forEach((o) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
        <td>${escapeHtml(o.id)}</td>
        <td>${escapeHtml(o.clientName || "")}</td>
        <td>${escapeHtml(o.productTitle || "")}</td>
        <td>${formatDate(o._orderDate)}</td>
        <td>$${escapeHtml(o.total || 0)}</td>
        <td><span class="badge ${o.paymentStatus === "pagado" || o.paymentStatus === "paid" ? "paid" : "pending"}">${escapeHtml(o.paymentStatus || "pendiente")}</span></td>
        <td><span class="badge badge-pending">${escapeHtml(o.shippingStatus || "pendiente")}</span></td>
        <td>${escapeHtml(o.assignedSellerName || "—")}</td>
        <td>${escapeHtml(o.assignedMotorName || "—")}</td>
        <td class="actions">
            <button class="icon-btn view-btn" data-order="${o.id}"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-eye" viewBox="0 0 16 16"><path d="M16 8s-3-5.5-8-5.5S0 8 0 8s3 5.5 8 5.5S16 8 16 8M1.173 8a13 13 0 0 1 1.66-2.043C4.12 4.668 5.88 3.5 8 3.5s3.879 1.168 5.168 2.457A13 13 0 0 1 14.828 8q-.086.13-.195.288c-.335.48-.83 1.12-1.465 1.755C11.879 11.332 10.119 12.5 8 12.5s-3.879-1.168-5.168-2.457A13 13 0 0 1 1.172 8z"/><path d="M8 5.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M4.5 8a3.5 3.5 0 1 1 7 0 3.5 3.5 0 0 1-7 0"/></svg></button>
            <button class="icon-btn contact-btn" data-order="${o.id}"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-whatsapp" viewBox="0 0 16 16"><path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232"/></svg></button>
        </td>
    `;
    tbody.appendChild(tr);
  });

  document.querySelectorAll(".contact-btn").forEach((btn) => {
    btn.onclick = () => {
      if (typeof window.openContactModal === "function")
        window.openContactModal(btn.dataset.order);
    };
  });
}

// 📦 MODAL POSESIÓN Y TRASPASO
window.abrirModalPossession = async function () {
  const modal = document.getElementById("possessionModal");
  const listContainer = document.getElementById("possessionList");
  if (!modal || !listContainer) return;

  modal.classList.remove("hidden");
  listContainer.innerHTML =
    '<div class="text-center py-12"><i class="fa-solid fa-circle-notch fa-spin text-indigo-500 text-3xl"></i><p class="text-[9px] font-black uppercase text-slate-400 tracking-widest mt-2 font-sans">Compilando historial de la jornada...</p></div>';

  if (!auth.currentUser) return;

  try {
    const qDespachos = query(
      collection(db, "despachos"),
      where("motorizadoId", "==", auth.currentUser.uid),
    );
    const snapDespachos = await getDocs(qDespachos);
    let mapaProductosJornada = {};

    snapDespachos.docs.forEach((docSnap) => {
      const dData = docSnap.data();
      const estado = String(dData.estado || dData.status || "")
        .toLowerCase()
        .trim();
      if (estado === "cancelado" || estado === "devuelto") return;

      const items = dData.items || [];
      items.forEach((item) => {
        const idLimpio = String(item.id).trim();
        if (!mapaProductosJornada[idLimpio]) {
          mapaProductosJornada[idLimpio] = {
            id: idLimpio,
            sku: item.sku || "N/A",
            name: item.name || item.nombre || "PRODUCTO VARIUS",
            image: FALLBACK_FAVICON_URL,
            price: parseFloat(item.precioUnitario || item.price || 0),
            quantityInitial: parseInt(
              item.cantidadInicial || item.cantidad || 0,
            ),
            quantityCurrentCustody: parseInt(item.cantidad || 0),
          };
        } else {
          mapaProductosJornada[idLimpio].quantityInitial += parseInt(
            item.cantidadInicial || item.cantidad || 0,
          );
          mapaProductosJornada[idLimpio].quantityCurrentCustody += parseInt(
            item.cantidad || 0,
          );
        }
      });
    });

    const listaProductosAuditoria = Object.values(mapaProductosJornada);
    const promesasFotos = listaProductosAuditoria.map(async (prod) => {
      try {
        const prodSnap = await getDoc(doc(db, "product", prod.id));
        if (prodSnap.exists()) {
          const prodData = prodSnap.data();
          if (prodData.imageUrls?.[0]) prod.image = prodData.imageUrls[0];
          else if (prodData.images?.[0]) prod.image = prodData.images[0];
        }
      } catch (errImg) {
        console.error(errImg);
      }
    });
    await Promise.all(promesasFotos);

    if (listaProductosAuditoria.length === 0) {
      listContainer.innerHTML = `<div class="text-center py-12 font-sans"><i class="fa-solid fa-box-open text-slate-300 text-4xl mb-2"></i><p class="text-[10px] font-black text-slate-400 uppercase tracking-widest">No posees productos asignados en esta jornada</p></div>`;
      return;
    }

    window.renderPossessionProducts(listaProductosAuditoria);
    if (typeof window.cargarMotorizadosActivos === "function") {
      window.cargarMotorizadosActivos();
    }
  } catch (error) {
    console.error("❌ Fallo en compilación de trazabilidad:", error);
    listContainer.innerHTML =
      '<div class="text-center py-6 text-[10px] font-black text-rose-500 font-sans">ERROR AL COMPILAR HOJA DE RUTA</div>';
  }
};

window.closePossessionModal = function () {
  const modal = document.getElementById("possessionModal");
  if (modal) {
    modal.classList.add("hidden");
    window.coordenadasProductosCache = {};
  }
};

window.renderPossessionProducts = async (productos) => {
  const listContainer = document.getElementById("possessionList");
  if (!listContainer) return;
  listContainer.innerHTML = "";

  for (const prod of productos) {
    let unidadesComprometidasEnRuta = 0;
    let unidadesEntregadasExitosamente = 0;
    let conteoChoferesRutaActiva = 0;

    try {
      const q = query(
        collection(db, "despachoscontratados"),
        where("emisorId", "==", auth.currentUser.uid),
      );
      const snap = await getDocs(q);

      snap.docs.forEach((docSnap) => {
        const docData = docSnap.data();
        const statusRuta = String(docData.status || "PENDIENTE")
          .toUpperCase()
          .trim();
        const items = docData.items || [];
        const found = items.find(
          (item) => String(item.id).trim() === String(prod.id).trim(),
        );
        if (found) {
          const cantItem = parseInt(found.quantity || found.cantidad || 0);
          if (statusRuta === "PENDIENTE") {
            unidadesComprometidasEnRuta += cantItem;
            conteoChoferesRutaActiva++;
          } else if (statusRuta === "ENTREGADO") {
            unidadesEntregadasExitosamente += cantItem;
          }
        }
      });
    } catch (e) {
      console.error("❌ Error auditando manifiestos contratados:", e);
    }

    const disponibleParaAsignar = Math.max(
      0,
      prod.quantityCurrentCustody - unidadesComprometidasEnRuta,
    );
    const esEntregadoTotal =
      unidadesEntregadasExitosamente >= prod.quantityInitial ||
      (prod.quantityInitial > 0 &&
        prod.quantityCurrentCustody === 0 &&
        unidadesComprometidasEnRuta === 0);

    const cachedLat = window.coordenadasProductosCache?.[prod.id]?.lat || "";
    const cachedLng = window.coordenadasProductosCache?.[prod.id]?.lng || "";
    const yaTieneDestino = cachedLat !== "";

    let badgeEntregaHTML = "";
    const tienePerdidasORechazoCritico =
      prod.quantityCurrentCustody === 0 &&
      unidadesComprometidasEnRuta === 0 &&
      unidadesEntregadasExitosamente === 0 &&
      prod.quantityInitial > 0;

    if (tienePerdidasORechazoCritico) {
      badgeEntregaHTML = `<span class="px-2 py-0.5 bg-red-600 text-white rounded-lg text-[8px] font-black uppercase tracking-widest flex items-center gap-1 animate-pulse">SIN RETORNO</span>`;
    } else if (esEntregadoTotal) {
      badgeEntregaHTML = `<span class="px-2 py-0.5 bg-emerald-50 text-emerald-600 border border-emerald-200 rounded-lg text-[8px] font-black uppercase tracking-widest flex items-center gap-1">ENTREGADO</span>`;
    } else if (unidadesComprometidasEnRuta > 0) {
      badgeEntregaHTML = `<span class="px-2 py-0.5 bg-amber-50 text-amber-600 border border-amber-200 rounded-lg text-[8px] font-black uppercase tracking-widest flex items-center gap-1">EN RUTA: ${unidadesComprometidasEnRuta} U.</span>`;
    } else {
      badgeEntregaHTML = `<span class="px-2 py-0.5 bg-indigo-50 text-indigo-600 border border-indigo-200 rounded-lg text-[8px] font-black uppercase tracking-widest flex items-center gap-1">EN CUSTODIA</span>`;
    }

    const puedeOperar = disponibleParaAsignar > 0 && !esEntregadoTotal;
    const imagenReal = prod.image || FALLBACK_FAVICON_URL;

    const item = document.createElement("div");
    // Restaurado el gradiente suave de fondo y bordes sutiles
    item.className = `flex flex-col p-5 rounded-[2.2rem] border mb-5 shadow-sm bg-gradient-to-r from-purple-500/15 via-pink-500/15 to-rose-500/15 backdrop-blur-md border-pink-200/60 font-sans antialiased`;

    item.innerHTML = `
            <div class="flex items-center justify-between w-full gap-3 pb-3 border-b border-pink-200/40">
                <div class="flex items-center gap-3.5 min-w-0 flex-1">
                    <input type="checkbox" id="check-${prod.id}"
                           class="prod-select w-4 h-4 rounded border-slate-300 text-slate-900 cursor-pointer focus:ring-1 focus:ring-slate-900 ${!puedeOperar ? "hidden" : ""}"
                           data-id="${prod.id}" data-name="${prod.name}"
                           data-lat="${cachedLat}" data-lng="${cachedLng}"
                           ${!puedeOperar ? "disabled" : ""} ${yaTieneDestino && puedeOperar ? "checked" : ""}>

                    <div class="w-12 h-12 min-w-[48px] rounded-2xl bg-white border border-slate-200/80 flex items-center justify-center overflow-hidden p-1 shadow-inner">
                        <img src="${imagenReal}" class="w-full h-full object-cover rounded-xl" onerror="this.onerror=null;this.src='${FALLBACK_FAVICON_URL}';">
                    </div>

                    <div class="min-w-0 flex-1">
                        <h4 class="font-black text-slate-800 text-xs uppercase tracking-tight truncate">${prod.name}</h4>
                        <span class="inline-block mt-1 text-[9px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-md border border-emerald-200">
                            Disponible: ${disponibleParaAsignar} UDS
                        </span>
                    </div>
                </div>

                <!-- 🚀 BOTÓN DE TRAZABILIDAD INCORPORADO (Llamada a window.verTrazabilidadProducto) -->
                <button type="button" onclick="window.verTrazabilidadProducto('${prod.id}', '${prod.name}')"
                    class="w-12 h-12 min-w-[48px] flex-shrink-0 flex flex-col items-center justify-center rounded-2xl transition-all shadow-md cursor-pointer z-30
                    ${conteoChoferesRutaActiva > 0 ? "bg-indigo-600 text-white shadow-indigo-200/50 hover:bg-indigo-700" : "bg-white text-slate-400 border border-pink-200"} hover:scale-105 active:scale-95">
                    <span class="text-[11px] font-black leading-none mb-0.5">${conteoChoferesRutaActiva}</span>
                    <i class="fa-solid fa-truck-fast text-[9px]"></i>
                </button>
            </div>

            <div class="bg-white/90 p-4 rounded-2xl border border-pink-100 shadow-inner space-y-3 mt-3">
                <div class="flex flex-col gap-1.5">
                    <label class="text-[9px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5 ml-0.5">
                        <i class="fa-solid fa-user text-purple-500"></i> Nombre del Cliente
                    </label>
                    <input type="text" id="input-cliente-nombre-${prod.id}"
                           placeholder="EJ. JUAN PÉREZ"
                           class="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl font-black text-xs sm:text-sm text-slate-700 uppercase outline-none focus:border-slate-800 transition-all shadow-inner">
                </div>

                <div class="flex flex-col gap-1.5">
                    <label class="text-[9px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5 ml-0.5">
                        <i class="fa-solid fa-phone text-emerald-500"></i> Teléfono de Contacto
                    </label>
                    <input type="text" id="input-cliente-telefono-${prod.id}"
                           placeholder="04121234567"
                           maxlength="11"
                           oninput="this.value = this.value.replace(/\\D/g, '')"
                           class="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl font-mono font-bold text-xs sm:text-sm text-slate-700 outline-none focus:border-slate-800 transition-all shadow-inner">
                </div>
            </div>

            <div class="flex items-center justify-between gap-2 flex-wrap pl-0.5 mt-3">
                <div class="flex items-center gap-2 flex-wrap">
                    <span class="text-[8px] text-slate-500 font-black uppercase tracking-widest bg-white px-2.5 py-1 rounded-lg border border-pink-200/50 font-sans shadow-sm">
                        Asignado Inicial: ${prod.quantityInitial} U.
                    </span>
                    <span class="text-[8px] text-slate-500 font-black uppercase tracking-widest bg-white px-2.5 py-1 rounded-lg border border-pink-200/50 font-sans shadow-sm">
                        Liquidado: ${unidadesEntregadasExitosamente} U.
                    </span>
                    ${badgeEntregaHTML}
                </div>
            </div>

            <div class="mt-3">
                <button type="button"
                    onclick="window.abrirSelectorMapaParaProducto('${prod.id}')"
                    id="btn-mapa-${prod.id}"
                    class="w-full h-11 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all border flex items-center justify-center gap-2.5 shadow-sm ${yaTieneDestino ? "bg-emerald-500 text-white border-transparent shadow-emerald-200" : "bg-white text-slate-700 border-pink-200 hover:bg-slate-50"}">
                    <i class="fa-solid ${yaTieneDestino ? "fa-map-pin" : "fa-map-location-dot"} text-xs"></i>
                    <span id="label-mapa-${prod.id}">${yaTieneDestino ? "📍 Destino Fijado con Éxito" : "Establecer Destino de Entrega"}</span>
                </button>
            </div>

            <div class="flex items-center justify-between pt-3 mt-3 border-t border-pink-200/40">
                <span class="text-[9px] font-black text-slate-500 uppercase tracking-widest">Cantidad a asignar</span>
                <div class="flex items-center gap-2 bg-white border border-pink-200/60 rounded-2xl p-1 shadow-inner">
                    <button type="button"
                        onclick="window.modificarCantidadPossession('${prod.id}', -1, ${disponibleParaAsignar})"
                        class="w-7 h-7 rounded-xl bg-pink-100 text-pink-600 hover:bg-pink-200 font-black shadow-sm flex items-center justify-center transition-all active:scale-95">
                        <i class="fa-solid fa-minus text-[9px]"></i>
                    </button>

                    <input type="number" id="qty-input-${prod.id}"
                           class="prod-qty w-10 bg-transparent text-center font-black text-xs text-slate-700 outline-none select-none"
                           value="1" min="1" max="${disponibleParaAsignar}" readonly>

                    <button type="button"
                        onclick="window.modificarCantidadPossession('${prod.id}', 1, ${disponibleParaAsignar})"
                        class="w-7 h-7 rounded-xl bg-pink-100 text-pink-600 hover:bg-pink-200 font-black shadow-sm flex items-center justify-center transition-all active:scale-95">
                        <i class="fa-solid fa-plus text-[9px]"></i>
                    </button>
                </div>
            </div>
        `;
    listContainer.appendChild(item);
  }
};

window.modificarCantidadPossession = (prodId, delta, stockDisponible) => {
  const input = document.getElementById(`qty-input-${prodId}`);
  if (!input) return;

  let valorActual = parseInt(input.value) || 1;
  let nuevoValor = valorActual + delta;

  if (nuevoValor < 1) {
    nuevoValor = 1;
  } else if (nuevoValor > stockDisponible) {
    if (typeof window.showVariusNotification === "function") {
      window.showVariusNotification(
        "Límite de Stock",
        `Solo tienes ${stockDisponible} unidades disponibles de este producto.`,
        "warning",
      );
    }
    nuevoValor = stockDisponible;
  }

  input.value = nuevoValor;
};

window.cargarMotorizadosActivos = async () => {
  const select = document.getElementById("selectMotorizadoContratado");
  if (!select || !auth.currentUser) return;

  try {
    const q = query(
      collection(db, "users"),
      where("bossPointer", "==", auth.currentUser.uid),
      where("status", "==", "Activo"),
    );
    const querySnapshot = await getDocs(q);

    // 1. Limpiamos y dejamos la opción por defecto con estilo limpio (fondo blanco)
    select.innerHTML = '<option value="">— SELECCIONAR CHOFER —</option>';

    // 2. Poblamos con los motorizados activos de Firebase
    querySnapshot.forEach((docSnap) => {
      const user = docSnap.data();
      const option = document.createElement("option");
      option.value = docSnap.id;
      option.textContent = (user.name || "MOTORIZADO").toUpperCase();
      option.className = "bg-white text-slate-700 font-bold py-2";
      select.appendChild(option);
    });

    // 3. Añadimos la opción de registro separada visualmente al final
    const optionCrear = document.createElement("option");
    optionCrear.value = "CREAR_NUEVO";
    optionCrear.textContent = "+ ➕ REGISTRAR NUEVO MOTORIZADO";
    optionCrear.className = "bg-emerald-50 text-emerald-700 font-black";
    select.appendChild(optionCrear);

    // 4. Asignamos el escuchador de eventos para abrir el modal
    select.onchange = (e) => {
      if (e.target.value === "CREAR_NUEVO") {
        e.target.value = ""; // Resetea el select visualmente
        if (typeof window.openSubcontractorModal === "function") {
          window.openSubcontractorModal();
        } else {
          console.warn(
            "⚠️ La función openSubcontractorModal no está disponible en este ámbito.",
          );
        }
      }
    };
  } catch (error) {
    console.error("❌ Error cargando motorizados activos:", error);
  }
};

window.asignarProductosAMotorizado = async () => {
  const selectElement = document.getElementById("selectMotorizadoContratado");
  const receptorId = selectElement ? selectElement.value : "";
  const receptorNombre =
    selectElement && selectElement.selectedIndex >= 0
      ? selectElement.options[selectElement.selectedIndex].text
      : "";
  const seleccionados = document.querySelectorAll(".prod-select:checked");

  if (!receptorId) {
    window.showVariusNotification(
      "DATOS INCOMPLETOS",
      "Debes seleccionar un motorizado de destino.",
      "warning",
    );
    return;
  }
  if (seleccionados.length === 0) {
    window.showVariusNotification(
      "SIN SELECCIÓN",
      "Selecciona al menos un producto.",
      "warning",
    );
    return;
  }

  try {
    await runTransaction(db, async (transaction) => {
      seleccionados.forEach((checkbox) => {
        const prodId = checkbox.dataset.id;
        const tarjeta = checkbox.closest(".flex-col");
        const qtyInput = tarjeta ? tarjeta.querySelector(".prod-qty") : null;
        const qty = qtyInput ? parseInt(qtyInput.value) : 1;
        const clienteNombre =
          document.getElementById(`input-cliente-nombre-${prodId}`)?.value ||
          "CLIENTE VARIUS";
        const clienteTelefono =
          document.getElementById(`input-cliente-telefono-${prodId}`)?.value ||
          "SIN REGISTRO";

        const nuevoRef = doc(collection(db, "despachoscontratados"));
        transaction.set(nuevoRef, {
          emisorId: auth.currentUser.uid,
          emisorNombre: motorizadoNombre.toUpperCase(),
          receptorId: receptorId,
          receptorNombre: receptorNombre.toUpperCase(),
          fecha: serverTimestamp(),
          status: "PENDIENTE",
          latitud: parseFloat(checkbox.dataset.lat || 10.4806),
          longitud: parseFloat(checkbox.dataset.lng || -66.9036),
          clienteNombre: clienteNombre.toUpperCase(),
          clienteTelefono: clienteTelefono,
          items: [{ id: prodId, name: checkbox.dataset.name, quantity: qty }],
        });
      });
    });

    window.showVariusNotification(
      "Traspaso Exitoso",
      "Inventario asignado correctamente.",
      "success",
    );
    window.closePossessionModal();
  } catch (error) {
    console.error(error);
    window.showVariusNotification(
      "Error",
      "No se pudo completar el traspaso.",
      "error",
    );
  }
};

// 🚚 MÓDULO DE TRAZABILIDAD Y RASTREO DE DISTRIBUCIÓN (ESTÉTICA PREMIUM Y UNIFICADA)
window.verTrazabilidadProducto = async (productoId, productoNombre) => {
  const modalTrazabilidad =
    document.getElementById("traceabilityModal") ||
    document.getElementById("trazabilidadModal") ||
    document.getElementById("trackingModal");
  const contenedorLista =
    document.getElementById("traceList") ||
    document.getElementById("trazabilidadList") ||
    document.getElementById("trackingList");
  const tituloModal =
    document.getElementById("traceProductName") ||
    document.getElementById("traceProduct") ||
    document.getElementById("trazabilidadTitulo");

  const selectMotorizado = document.getElementById("traceFilterMotorizado");
  const selectEstatus = document.getElementById("traceFilterEstatus");

  const nombreBuscar = String(productoNombre || "")
    .toUpperCase()
    .trim();

  const cabeceraInternaModal =
    modalTrazabilidad?.querySelector("div.bg-\\[\\#0f172a\\]") ||
    modalTrazabilidad?.querySelector(".p-6.relative.flex");

  if (cabeceraInternaModal) {
    cabeceraInternaModal.className =
      "pt-5 pb-4 px-7 relative flex items-start justify-between bg-white border-b border-slate-100 flex-shrink-0 w-full";

    const contenedorIconoCaja =
      cabeceraInternaModal.querySelector(".w-14.h-14") ||
      cabeceraInternaModal.querySelector("div.rounded-2xl");
    if (contenedorIconoCaja) {
      contenedorIconoCaja.remove();
    }

    if (tituloModal) {
      tituloModal.textContent = "RASTREO DE DISTRIBUCIÓN";
      tituloModal.className =
        "text-slate-900 font-black text-base tracking-wider leading-none font-sans uppercase block";
    }

    const subtituloProducto = document.getElementById("traceProductName");
    if (subtituloProducto) {
      subtituloProducto.className =
        "text-indigo-600 font-bold text-xs uppercase mt-1.5 tracking-tight truncate pr-4 block";
      subtituloProducto.textContent = nombreBuscar;
    }
  }

  let botonCierreViejo =
    cabeceraInternaModal?.querySelector('button[type="button"]') ||
    cabeceraInternaModal?.querySelector("button");
  if (botonCierreViejo) {
    botonCierreViejo.className =
      "w-9 h-9 rounded-full bg-slate-50 text-slate-400 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-100 border border-slate-100 flex items-center justify-center transition-all duration-200 active:scale-95 group flex-shrink-0";
    botonCierreViejo.innerHTML = `<i class="fa-solid fa-xmark text-xs transition-transform duration-300 group-hover:rotate-90"></i>`;
  }

  if (contenedorLista) {
    contenedorLista.innerHTML = `
            <div class="flex flex-col items-center justify-center py-16 text-slate-400 font-sans">
                <i class="fa-solid fa-circle-notch fa-spin text-3xl text-indigo-600 mb-3"></i>
                <span class="text-xs font-black uppercase tracking-widest text-slate-600">Sincronizando Hojas de Ruta...</span>
            </div>
        `;
  }

  if (selectMotorizado)
    selectMotorizado.innerHTML =
      '<option value="ALL">Todos los Choferes</option>';
  if (modalTrazabilidad) {
    modalTrazabilidad.classList.remove("hidden");
    modalTrazabilidad.style.setProperty("display", "flex", "important");
  }

  try {
    let urlImagenProducto = FALLBACK_FAVICON_URL;
    try {
      const productSnap = await getDoc(doc(db, "product", productoId));
      if (productSnap.exists()) {
        const prodData = productSnap.data();
        if (
          prodData.imageUrls &&
          Array.isArray(prodData.imageUrls) &&
          prodData.imageUrls[0]
        ) {
          urlImagenProducto = prodData.imageUrls[0];
        } else if (
          prodData.images &&
          Array.isArray(prodData.images) &&
          prodData.images[0]
        ) {
          urlImagenProducto = prodData.images[0];
        }
      }
    } catch (imgErr) {
      console.error("⚠️ Error recuperando foto del inventario:", imgErr);
    }

    const q = query(
      collection(db, "despachoscontratados"),
      where("emisorId", "==", auth.currentUser.uid),
    );

    const snapshot = await getDocs(q);
    if (!contenedorLista) return;
    contenedorLista.innerHTML = "";

    let totalProductosDistribuidos = 0;
    let rutasFiltradas = [];
    let choferesUnicosSet = new Set();

    snapshot.docs.forEach((docSnap) => {
      const data = docSnap.data();
      const items = data.items || [];

      const foundItem = items.find(
        (item) =>
          String(item.id).trim() === String(productoId).trim() ||
          String(item.name).toUpperCase().trim().includes(nombreBuscar) ||
          nombreBuscar.includes(String(item.name).toUpperCase().trim()),
      );

      if (foundItem) {
        totalProductosDistribuidos += parseInt(foundItem.quantity) || 0;
        rutasFiltradas.push({
          idDoc: docSnap.id,
          ...data,
          itemMatch: foundItem,
        });

        if (data.receptorNombre) {
          choferesUnicosSet.add(data.receptorNombre.toUpperCase().trim());
        }
      }
    });

    rutasFiltradas.sort((a, b) => {
      const dateA =
        a.fecha && typeof a.fecha.toDate === "function"
          ? a.fecha.toDate()
          : new Date(0);
      const dateB =
        b.fecha && typeof b.fecha.toDate === "function"
          ? b.fecha.toDate()
          : new Date(0);
      return dateB - dateA;
    });

    cacheRutasModal = rutasFiltradas;

    if (rutasFiltradas.length === 0) {
      contenedorLista.innerHTML = `
                <div class="text-center py-16 font-sans bg-slate-50/60 rounded-3xl border border-dashed border-slate-200 p-6">
                    <i class="fa-solid fa-ghost text-slate-300 text-4xl mb-3"></i>
                    <p class="text-slate-500 text-xs font-black uppercase tracking-wider">Sin registros de despacho activos</p>
                </div>`;
      return;
    }

    if (selectMotorizado) {
      choferesUnicosSet.forEach((chofer) => {
        const opt = document.createElement("option");
        opt.value = chofer;
        opt.textContent = chofer;
        selectMotorizado.appendChild(opt);
      });
    }

    const cabeceraResumen = document.createElement("div");
    cabeceraResumen.className =
      "w-full p-4 rounded-[2.2rem] bg-gradient-to-r from-purple-500/15 via-pink-500/15 to-rose-500/15 backdrop-blur-md border border-pink-200/60 flex items-center justify-between shadow-sm mb-5 font-sans relative overflow-hidden";
    cabeceraResumen.innerHTML = `
            <div class="flex items-center gap-3.5 min-w-0 relative z-10">
                <div class="w-12 h-12 bg-white rounded-2xl overflow-hidden flex items-center justify-center flex-shrink-0 p-1 border border-pink-200 shadow-inner">
                    <img src="${urlImagenProducto}" class="w-full h-full object-cover rounded-xl" onerror="this.onerror=null;this.src='${FALLBACK_FAVICON_URL}'">
                </div>
                <div class="min-w-0">
                    <span class="px-2 py-0.5 bg-purple-500/15 text-purple-700 border border-purple-200/60 rounded-lg text-[8px] font-black uppercase tracking-widest inline-block mb-1">
                        MONITOR EN VIVO
                    </span>
                    <h4 class="text-xs font-black text-slate-800 uppercase tracking-tight truncate pr-2">${nombreBuscar}</h4>
                </div>
            </div>
            <div class="flex flex-col items-end flex-shrink-0 relative z-10">
                <span class="text-xs font-black tracking-tight bg-emerald-500 text-white px-3.5 py-1.5 rounded-xl font-mono shadow-md shadow-emerald-500/20">
                    ${totalProductosDistribuidos} UNID.
                </span>
            </div>
        `;

    const subContenedorTarjetas = document.createElement("div");
    subContenedorTarjetas.id = "traceSubContainerCards";
    subContenedorTarjetas.className = "space-y-4";

    contenedorLista.appendChild(cabeceraResumen);
    contenedorLista.appendChild(subContenedorTarjetas);

    const aplicarFiltrosInternosModal = async () => {
      subContenedorTarjetas.innerHTML =
        '<div class="text-center py-6"><i class="fa-solid fa-circle-notch fa-spin text-indigo-600 text-lg"></i></div>';

      const filtroChoferSeleccionado = selectMotorizado
        ? selectMotorizado.value
        : "ALL";
      const filtroEstatusSeleccionado = selectEstatus
        ? selectEstatus.value
        : "ALL";

      const registrosVisibles = cacheRutasModal.filter((data) => {
        const cumpleChofer =
          filtroChoferSeleccionado === "ALL" ||
          String(data.receptorNombre || "")
            .toUpperCase()
            .trim() === filtroChoferSeleccionado;
        const cumpleEstatus =
          filtroEstatusSeleccionado === "ALL" ||
          String(data.status || "PENDIENTE")
            .toUpperCase()
            .trim() === filtroEstatusSeleccionado;
        return cumpleChofer && cumpleEstatus;
      });

      subContenedorTarjetas.innerHTML = "";

      if (registrosVisibles.length === 0) {
        subContenedorTarjetas.innerHTML = `
                    <div class="text-center py-10 font-sans text-slate-400 bg-slate-50 border border-dashed border-slate-200 rounded-3xl p-4">
                        <i class="fa-solid fa-filter-circle-xmark text-2xl mb-1.5 opacity-60"></i>
                        <p class="text-[10px] font-black uppercase tracking-widest">Ningún despacho coincide con los filtros</p>
                    </div>`;
        return;
      }

      for (const data of registrosVisibles) {
        let fechaFormateada = "RECIENTE";
        if (data.fecha && typeof data.fecha.toDate === "function") {
          const d = data.fecha.toDate();
          fechaFormateada =
            d.toLocaleDateString() +
            " - " +
            d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        }
        const latDestino = data.latitud || 10.4806;
        const lngDestino = data.longitud || -66.9036;
        const estatusLimpio = String(data.status || "PENDIENTE")
          .toUpperCase()
          .trim();

        let badgeClase = "bg-amber-50 text-amber-600 border-amber-200";
        if (estatusLimpio === "ENTREGADO")
          badgeClase = "bg-emerald-50 text-emerald-600 border-emerald-200";
        if (estatusLimpio === "DEVOLUCION")
          badgeClase = "bg-rose-50 text-rose-600 border-rose-200";

        const card = document.createElement("div");
        card.className =
          "w-full p-4 rounded-[2.2rem] bg-gradient-to-r from-purple-500/15 via-pink-500/15 to-rose-500/15 backdrop-blur-md border border-pink-200/60 flex flex-col gap-3 shadow-sm font-sans mb-3";

        let htmlCard = `
                    <div class="flex items-center justify-between w-full border-b border-pink-200/40 pb-3 gap-2 font-sans">
                        <div class="flex items-center gap-3 min-w-0 flex-1">
                            <div class="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-black text-xs shadow-md shadow-indigo-100 flex-shrink-0">
                                ${
                                  data.receptorNombre
                                    ? data.receptorNombre
                                        .split(" ")
                                        .map((n) => n[0])
                                        .join("")
                                        .slice(0, 2)
                                        .toUpperCase()
                                    : "M"
                                }
                            </div>
                            <div class="min-w-0 flex-1">
                                <h5 class="text-xs font-black text-slate-800 uppercase tracking-tight truncate">${data.receptorNombre || "MOTORIZADO"}</h5>
                                <p class="text-[9px] text-slate-500 font-bold uppercase tracking-wider truncate mt-0.5">📅 Asignado: ${fechaFormateada}</p>
                            </div>
                        </div>
                        <div class="flex items-center gap-2 flex-shrink-0">
                            <span class="px-2.5 py-1 rounded-xl text-[9px] font-black uppercase tracking-wider border bg-white/80 ${badgeClase}">${estatusLimpio}</span>
                            <div class="bg-indigo-50 text-indigo-700 font-mono font-black text-xs px-3 py-1 rounded-xl border border-indigo-100 shadow-inner">
                                ${data.itemMatch.quantity} U.
                            </div>
                        </div>
                    </div>
                    <div class="flex flex-col gap-2.5 p-3.5 bg-white/90 border border-pink-100 rounded-2xl shadow-inner font-sans">
                        <div class="flex items-center gap-2 text-slate-600">
                            <i class="fa-solid fa-user text-[11px] text-purple-500 w-4 text-center"></i>
                            <span class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Cliente:</span>
                            <span class="text-[11px] font-black text-slate-800 uppercase tracking-tight truncate">${data.clienteNombre || "CLIENTE GENERAL"}</span>
                        </div>
                        <div class="flex items-center gap-2 text-slate-600">
                            <i class="fa-solid fa-phone text-[11px] text-emerald-500 w-4 text-center"></i>
                            <span class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Contacto:</span>
                            <a href="tel:${data.clienteTelefono}" class="text-xs sm:text-sm font-black text-emerald-700 font-mono tracking-tight hover:underline transition-colors">${data.clienteTelefono || "SIN REGISTRO"}</a>
                        </div>
                        <div class="flex items-center justify-between w-full pt-2.5 mt-1 border-t border-slate-100">
                            <div class="flex items-center gap-2">
                                <i class="fa-solid fa-location-dot text-[10px] text-rose-500 w-4 text-center"></i>
                                <span class="text-[9px] font-mono font-bold text-slate-600 bg-white px-2.5 py-1 rounded-lg border border-slate-200/60 shadow-sm">
                                    ${Number(latDestino).toFixed(4)}, ${Number(lngDestino).toFixed(4)}
                                </span>
                            </div>
                            <a href="http://maps.google.com/?q=${latDestino},${lngDestino}" target="_blank"
                               class="px-3.5 py-1.5 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white rounded-xl border border-rose-100 text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-sm">
                                <i class="fa-solid fa-diamond-turn-right"></i> Ver GPS
                            </a>
                        </div>
                    </div>`;

        // 🌟 INTEGRACIÓN DEL BOTÓN COLAPSIBLE SOLO SI EL ESTATUS ES ENTREGADO
        if (estatusLimpio === "ENTREGADO") {
          htmlCard += `
            <div class="pt-1">
              <button
                type="button"
                onclick="window.toggleDetalleCobranzaExterna('${data.idDoc}')"
                class="w-full py-2.5 px-3.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-2xl font-bold text-[10px] uppercase tracking-wider flex items-center justify-between transition-all cursor-pointer border border-emerald-200/60 shadow-sm">
                <span class="flex items-center gap-2">
                  <i class="fa-solid fa-receipt text-xs"></i>
                  <span>Ver Forma de Pago Recaudada</span>
                </span>
                <i id="flecha-cobro-${data.idDoc}" class="fa-solid fa-chevron-down transition-transform duration-200"></i>
              </button>

              <!-- Contenedor Colapsable Oculto por Defecto -->
              <div id="detalle-cobro-${data.idDoc}" class="hidden mt-2 p-3.5 bg-white/95 border border-pink-200/60 rounded-2xl text-[11px] space-y-2 shadow-inner">
                <div class="flex justify-between items-center text-slate-400 font-bold text-[9px] uppercase tracking-widest pb-1 border-b border-slate-100">
                  <span>Método de Pago</span>
                  <span>Monto Registrado</span>
                </div>
                <div id="contenido-desglose-${data.idDoc}" class="space-y-1.5 font-medium text-slate-700">
                  <p class="text-center text-slate-400 italic py-1">Cargando detalles de cobranza...</p>
                </div>
              </div>
            </div>
          `;
        }

        card.innerHTML = htmlCard;
        subContenedorTarjetas.appendChild(card);
      }
    };

    if (selectMotorizado)
      selectMotorizado.onchange = aplicarFiltrosInternosModal;
    if (selectEstatus) selectEstatus.onchange = aplicarFiltrosInternosModal;
    aplicarFiltrosInternosModal();
  } catch (e) {
    console.error("❌ Fallo crítico en el motor de trazabilidad unificado:", e);
  }
};

// 💱 Función global para colapsar/expandir y consultar el desglose de Firestore
window.toggleDetalleCobranzaExterna = async function (despachoId) {
  const contenedor = document.getElementById(`detalle-cobro-${despachoId}`);
  const flecha = document.getElementById(`flecha-cobro-${despachoId}`);
  const contenidoDiv = document.getElementById(
    `contenido-desglose-${despachoId}`,
  );

  if (!contenedor) return;

  const estaOculto = contenedor.classList.contains("hidden");

  if (estaOculto) {
    contenedor.classList.remove("hidden");
    if (flecha) flecha.style.transform = "rotate(180deg)";

    try {
      contenidoDiv.innerHTML = `<p class="text-center text-slate-400 italic py-1">Consultando registros...</p>`;

      const qRecaudacion = query(
        collection(db, "recaudacionexterna"),
        where("despachoContratadoId", "==", despachoId),
      );
      const querySnap = await getDocs(qRecaudacion);

      if (querySnap.empty) {
        contenidoDiv.innerHTML = `<p class="text-rose-500 text-center font-bold">⚠️ No se encontró registro de recaudación para este despacho.</p>`;
        return;
      }

      const dataRecaudacion = querySnap.docs[0].data();
      const desglose = dataRecaudacion.desglosePagos || {};
      const totalFacturado = dataRecaudacion.montoTotalFacturadoUSD || 0;

      let htmlDesglose = ``;

      if (desglose.efectivoUSD > 0) {
        htmlDesglose += `<div class="flex justify-between"><span>💵 Efectivo USD:</span><span class="font-bold text-slate-900">$ ${desglose.efectivoUSD.toFixed(2)}</span></div>`;
      }
      if (desglose.efectivoBs > 0) {
        htmlDesglose += `<div class="flex justify-between"><span>💵 Efectivo Bs.:</span><span class="font-bold text-slate-900">${desglose.efectivoBs.toFixed(2)} Bs.</span></div>`;
      }
      if (desglose.zelleUSD > 0) {
        htmlDesglose += `<div class="flex justify-between"><span>💳 Zelle (USD):</span><span class="font-bold text-slate-900">$ ${desglose.zelleUSD.toFixed(2)}</span></div>`;
      }
      if (desglose.paypalUSD > 0) {
        htmlDesglose += `<div class="flex justify-between"><span>🅿️ PayPal (USD):</span><span class="font-bold text-slate-900">$ ${desglose.paypalUSD.toFixed(2)}</span></div>`;
      }
      if (desglose.pagoMovil) {
        const pm = desglose.pagoMovil;
        htmlDesglose += `
          <div class="border-t border-slate-100 pt-1.5 mt-1.5">
            <div class="flex justify-between font-bold text-indigo-600">
              <span>📱 Pago Móvil:</span>
              <span>${pm.montoBs.toFixed(2)} Bs.</span>
            </div>
            <div class="text-[10px] text-slate-500 flex justify-between mt-0.5">
              <span>Banco: ${pm.banco}</span>
              <span>Ref: ${pm.referencia}</span>
            </div>
          </div>`;
      }
      if (desglose.otrosUSD > 0) {
        htmlDesglose += `<div class="flex justify-between"><span>📦 Otros (USD):</span><span class="font-bold text-slate-900">$ ${desglose.otrosUSD.toFixed(2)}</span></div>`;
      }

      htmlDesglose += `
        <div class="border-t border-slate-100 pt-2 mt-2 flex justify-between text-xs font-black text-slate-800">
          <span>Total Facturado:</span>
          <span class="text-emerald-600">$ ${totalFacturado.toFixed(2)}</span>
        </div>
        <div class="text-[9px] text-slate-400 text-right mt-1">
          Registrado por: <strong class="text-slate-600">${dataRecaudacion.motorizadoSubcontratadoNombre || "N/A"}</strong>
        </div>`;

      contenidoDiv.innerHTML = htmlDesglose;
    } catch (errorConsulta) {
      console.error(
        "❌ Error al obtener los detalles de cobranza:",
        errorConsulta,
      );
      contenidoDiv.innerHTML = `<p class="text-rose-500 text-center font-bold">Error al cargar la información de pago.</p>`;
    }
  } else {
    contenedor.classList.add("hidden");
    if (flecha) flecha.style.transform = "rotate(0deg)";
  }
};

window.cerrarTrazabilidadModal = () => {
  const contenedorModal =
    document.getElementById("trazabilidadModal") ||
    document.getElementById("traceabilityModal") ||
    document.getElementById("trackingModal");
  if (contenedorModal) {
    contenedorModal.classList.add("hidden");
    contenedorModal.style.setProperty("display", "none", "important");
  }
};

window.cerrarTrazabilidadModal = () => {
  const contenedorModal =
    document.getElementById("trazabilidadModal") ||
    document.getElementById("traceabilityModal") ||
    document.getElementById("trackingModal");
  if (contenedorModal) {
    contenedorModal.classList.add("hidden");
    contenedorModal.style.setProperty("display", "none", "important");
  }
};

window.cerrarTrazabilidadModal = () => {
  console.log(
    "🧼 Iniciando repliegue automático del modal de rastreo de distribución...",
  );
  const contenedorModal =
    document.getElementById("trazabilidadModal") ||
    document.getElementById("traceabilityModal") ||
    document.getElementById("trackingModal");
  if (contenedorModal) {
    contenedorModal.classList.add("hidden");
    contenedorModal.style.display = "none";
    contenedorModal.style.setProperty("display", "none", "important");
    console.log("¡ÉXITO! Interfaz replegada y DOM Varius limpio.");
  } else {
    console.warn(
      "No se localizó un contenedor de trazabilidad compatible en el HTML actual.",
    );
  }
};

// 🔄 FUNCIÓN AUXILIAR 1: Cargar conceptos dinámicos de devolución en ruta
window.poblarConceptosDevolucionEnRuta = async function (idDocDespacho) {
  const selectDestino = document.getElementById(
    `select-concepto-${idDocDespacho}`,
  );
  if (!selectDestino) return;

  if (selectDestino.options.length > 1) return;

  try {
    const conceptosRef = collection(db, "conceptos");
    const q = query(
      conceptosRef,
      where("tipoProceso", "==", "DEVOLUCION"),
      where("status", "==", "ACTIVO"),
    );

    const snapConceptos = await getDocs(q);
    selectDestino.innerHTML = "";

    if (snapConceptos.empty) {
      selectDestino.innerHTML = `<option value="RECHAZADO GENERAL" selected>RECHAZADO GENERAL (FALLBACK)</option>`;
      return;
    }

    snapConceptos.forEach((docSnap) => {
      const data = docSnap.data();
      const option = document.createElement("option");
      option.value = data.nombreConcepto.toUpperCase().trim();
      option.textContent = data.nombreConcepto.toUpperCase().trim();
      option.className =
        "font-sans font-black text-[9px] text-slate-700 uppercase tracking-tight";
      selectDestino.appendChild(option);
    });
  } catch (errLayout) {
    console.error("❌ Fallo en la lectura de conceptos:", errLayout);
    selectDestino.innerHTML = `<option value="RECHAZADO POR CLIENTE">RECHAZADO POR CLIENTE</option>`;
  }
};

// 🔙 FUNCIÓN AUXILIAR 2: Procesar el reingreso o devolución del stock desde la trazabilidad
window.procesarDevolucionDesdeTrazabilidad = async function (
  idDocDespacho,
  productoId,
  cantidadADevolver,
) {
  const concepto =
    document.getElementById(`select-concepto-${idDocDespacho}`)?.value ||
    "RECHAZADO GENERAL";
  const nota =
    document.getElementById(`nota-devolucion-${idDocDespacho}`)?.value.trim() ||
    "SIN DETALLES";

  let confirmModal = document.getElementById("varius-route-confirm-dialog");
  if (!confirmModal) {
    confirmModal = document.createElement("div");
    confirmModal.id = "varius-route-confirm-dialog";
    confirmModal.className =
      "fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[9999] animate-in fade-in duration-200 font-sans select-none px-4";
    document.body.appendChild(confirmModal);
  }

  confirmModal.innerHTML = `
        <div class="bg-white p-6 rounded-[2.2rem] shadow-[0_25px_60px_rgba(0,0,0,0.15)] border border-slate-100 w-full max-w-sm flex flex-col text-center">
            <div class="flex items-center gap-3.5 mb-2 text-left">
                <div class="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 shadow-lg shadow-rose-100 flex items-center justify-center flex-shrink-0">
                    <i class="fa-solid fa-arrow-rotate-left text-sm"></i>
                </div>
                <div>
                    <h4 class="text-slate-800 font-black text-[12px] uppercase tracking-wider font-sans">Reversar Despacho</h4>
                    <p class="text-slate-400 text-[9px] font-bold uppercase tracking-tight mt-0.5 font-sans">Retorno de Custodia Física</p>
                </div>
            </div>

            <hr class="border-slate-100 my-3.5" />

            <p class="text-[10px] text-slate-500 font-medium text-left leading-relaxed mb-6 px-1 uppercase tracking-wide font-sans">
                ¿Deseas confirmar la <span class="text-rose-600 font-black">Devolución</span> de <span class="text-slate-800 font-black">${cantidadADevolver} unidades</span> bajo el motivo <span class="text-indigo-600 font-black">"${concepto}"</span>?
            </p>

            <div class="flex items-center gap-2.5 font-sans">
                <button type="button" onclick="document.getElementById('varius-route-confirm-dialog').remove()"
                        class="flex-1 py-3 bg-slate-50 hover:bg-slate-100 text-slate-500 border border-slate-200/60 font-black uppercase tracking-widest text-[9px] rounded-xl transition-all active:scale-95">
                    Cancelar
                </button>
                <button type="button" id="btnProcesarReingresoFisicoRuta"
                        class="flex-1 py-3 bg-rose-600 hover:bg-rose-700 text-white font-black uppercase tracking-widest text-[9px] rounded-xl transition-all shadow-lg shadow-rose-200 active:scale-95">
                    Confirmar
                </button>
            </div>
        </div>
    `;

  document.getElementById("btnProcesarReingresoFisicoRuta").onclick =
    async () => {
      try {
        confirmModal.remove();

        if (typeof window.showVariusNotification === "function") {
          window.showVariusNotification(
            "Evaluando Regla",
            "Consultando acción de inventario configurada...",
            "info",
          );
        }

        const conceptosRef = collection(db, "conceptos");
        const qConcepto = query(
          conceptosRef,
          where("nombreConcepto", "==", concepto),
          where("tipoProceso", "==", "DEVOLUCION"),
        );
        const snapConcepto = await getDocs(qConcepto);

        let accionReglaInventario = "SUMAR";
        if (!snapConcepto.empty) {
          accionReglaInventario = String(
            snapConcepto.docs[0].data().accionInventario || "SUMAR",
          )
            .toUpperCase()
            .trim();
        }

        let factorVariacionStock = 0;
        if (
          accionReglaInventario === "SUMAR" ||
          accionReglaInventario === "+"
        ) {
          factorVariacionStock = parseInt(cantidadADevolver);
        } else if (
          accionReglaInventario === "RESTAR" ||
          accionReglaInventario === "-"
        ) {
          factorVariacionStock = -parseInt(cantidadADevolver);
        }

        await updateDoc(doc(db, "despachoscontratados", idDocDespacho), {
          status: "DEVOLUCION",
          conceptoDevolucion: concepto,
          notaDevolucion: nota.toUpperCase(),
          devueltoAt: serverTimestamp(),
        });

        const despachosRef = collection(db, "despachos");
        const qDespachos = query(
          despachosRef,
          where("motorizadoId", "==", auth.currentUser.uid),
        );
        const snapDespachos = await getDocs(qDespachos);

        if (!snapDespachos.empty && factorVariacionStock !== 0) {
          let documentoAsignadoRef = null;
          let itemsModificados = [];

          for (const docSnap of snapDespachos.docs) {
            const dData = docSnap.data();
            const estado = String(dData.estado || dData.status || "")
              .toLowerCase()
              .trim();
            if (
              estado === "entregado" ||
              estado === "cancelado" ||
              estado === "devuelto"
            )
              continue;

            const items = dData.items || [];
            const matchIndex = items.findIndex(
              (i) => String(i.id).trim() === String(productoId).trim(),
            );

            if (matchIndex !== -1) {
              documentoAsignadoRef = docSnap.ref;
              itemsModificados = [...items];
              const cantidadFisicaActual =
                parseInt(itemsModificados[matchIndex].cantidad) || 0;
              itemsModificados[matchIndex].cantidad = Math.max(
                0,
                cantidadFisicaActual + factorVariacionStock,
              );
              break;
            }
          }

          if (documentoAsignadoRef) {
            await updateDoc(documentoAsignadoRef, { items: itemsModificados });
          }
        }

        if (typeof window.showVariusNotification === "function") {
          window.showVariusNotification(
            "Devolución Procesada",
            `Regla ejecutada: ${concepto}`,
            "success",
          );
        }

        const tituloModal = document.getElementById("traceProductName");
        const nombreProducto = tituloModal
          ? tituloModal.textContent
          : "Producto";
        await window.verTrazabilidadProducto(productoId, nombreProducto);
      } catch (error) {
        console.error("❌ Error en flujo inversor:", error);
        if (typeof window.showVariusNotification === "function") {
          window.showVariusNotification(
            "Error de Servidor",
            "No se pudo alterar el stock transaccional.",
            "error",
          );
        }
      }
    };
};

let mapaGlobalInstancia = null;
let marcadorGlobalInstancia = null;
let productoSeleccionadoId = null;
let coordsTemporales = { lat: 10.4806, lng: -66.9036 };
window.abrirSelectorMapaParaProducto = function (productoId) {
  const checkbox = document.getElementById(`check-${productoId}`);
  if (checkbox && checkbox.dataset.lat && checkbox.dataset.lng) {
    const modalConfirm = document.getElementById("modalConfirmarUbicacion");
    const btnModificar = document.getElementById("btnAccionModificar");
    const btnEliminar = document.getElementById("btnAccionEliminar");
    if (modalConfirm && btnModificar && btnEliminar) {
      modalConfirm.style.display = "flex";
      modalConfirm.classList.remove("hidden");
      btnModificar.onclick = () => {
        window.cerrarConfirmacionUbicacion();
        window.levantarMapaDespliegueCore(productoId, checkbox);
      };
      btnEliminar.onclick = () => {
        window.cerrarConfirmacionUbicacion();
        checkbox.dataset.lat = "";
        checkbox.dataset.lng = "";
        checkbox.checked = false;
        if (
          window.coordenadasProductosCache &&
          window.coordenadasProductosCache[productoId]
        ) {
          delete window.coordenadasProductosCache[productoId];
        }
        const botonMapa = document.getElementById(`btn-mapa-${productoId}`);
        if (botonMapa) {
          botonMapa.className =
            "w-full h-11 rounded-xl font-black text-[9px] uppercase tracking-widest transition-all duration-300 bg-slate-50 text-slate-600 border-slate-200/60 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-100 flex items-center justify-center gap-2.5 shadow-sm active:scale-[0.99]";
          botonMapa.innerHTML = `<i class="fa-solid fa-map-location-dot text-xs"></i><span>Establecer Destino de Entrega</span>`;
        }
        window.showVariusNotification(
          "Ubicación Removida",
          "El destino geográfico ha sido disuelto correctamente.",
          "info",
        );
      };
    }
    return;
  }
  window.levantarMapaDespliegueCore(productoId, checkbox);
};
window.cerrarConfirmacionUbicacion = function () {
  const modalConfirm = document.getElementById("modalConfirmarUbicacion");
  if (modalConfirm) {
    modalConfirm.style.display = "none";
    modalConfirm.classList.add("hidden");
  }
};
window.levantarMapaDespliegueCore = function (productoId, checkbox) {
  productoSeleccionadoId = productoId;
  const modal = document.getElementById("modalMapaLogistico");
  if (!modal) return;
  modal.style.display = "flex";
  modal.classList.remove("hidden");
  if (checkbox && checkbox.dataset.lat && checkbox.dataset.lng) {
    coordsTemporales.lat = parseFloat(checkbox.dataset.lat);
    coordsTemporales.lng = parseFloat(checkbox.dataset.lng);
  } else {
    coordsTemporales = { lat: 10.4806, lng: -66.9036 };
  }
  setTimeout(() => {
    if (!mapaGlobalInstancia) {
      mapaGlobalInstancia = L.map("mapaLogisticoInstancia").setView(
        [coordsTemporales.lat, coordsTemporales.lng],
        15,
      );
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap",
      }).addTo(mapaGlobalInstancia);
      marcadorGlobalInstancia = L.marker(
        [coordsTemporales.lat, coordsTemporales.lng],
        {
          draggable: true,
        },
      ).addTo(mapaGlobalInstancia);
      marcadorGlobalInstancia.on("dragend", function (e) {
        const pos = e.target.getLatLng();
        coordsTemporales.lat = pos.lat;
        coordsTemporales.lng = pos.lng;
        document.getElementById("txtCoordsFlotantes").innerText =
          `Lat: ${pos.lat.toFixed(5)} | Lng: ${pos.lng.toFixed(5)}`;
      });
      mapaGlobalInstancia.on("click", function (e) {
        const pos = e.latlng;
        marcadorGlobalInstancia.setLatLng(pos);
        coordsTemporales.lat = pos.lat;
        coordsTemporales.lng = pos.lng;
        document.getElementById("txtCoordsFlotantes").innerText =
          `Lat: ${pos.lat.toFixed(5)} | Lng: ${pos.lng.toFixed(5)}`;
      });
    } else {
      mapaGlobalInstancia.setView(
        [coordsTemporales.lat, coordsTemporales.lng],
        15,
      );
      marcadorGlobalInstancia.setLatLng([
        coordsTemporales.lat,
        coordsTemporales.lng,
      ]);
      mapaGlobalInstancia.invalidateSize();
    }
    document.getElementById("txtCoordsFlotantes").innerText =
      `Lat: ${coordsTemporales.lat.toFixed(5)} | Lng: ${coordsTemporales.lng.toFixed(5)}`;
  }, 200);
};
window.cerrarModalMapaLogistico = function () {
  const modal = document.getElementById("modalMapaLogistico");
  if (modal) {
    modal.style.display = "none";
    modal.classList.add("hidden");
  }
};
window.confirmarCoordenadasProducto = function () {
  if (!productoSeleccionadoId) return;
  const checkbox = document.getElementById(`check-${productoSeleccionadoId}`);
  const botonMapa = document.getElementById(
    `btn-mapa-${productoSeleccionadoId}`,
  );
  const labelMapa = document.getElementById(
    `label-mapa-${productoSeleccionadoId}`,
  );
  if (checkbox) {
    checkbox.dataset.lat = coordsTemporales.lat;
    checkbox.dataset.lng = coordsTemporales.lng;
    checkbox.checked = true;
    window.coordenadasProductosCache[productoSeleccionadoId] = {
      lat: coordsTemporales.lat,
      lng: coordsTemporales.lng,
    };
  }
  if (botonMapa && labelMapa) {
    botonMapa.className =
      "w-full h-11 rounded-xl font-black text-[9px] uppercase tracking-widest transition-all duration-300 bg-emerald-500 text-white border-transparent shadow-md shadow-emerald-200/50 flex items-center justify-center gap-2.5";
    botonMapa.innerHTML = `<i class="fa-solid fa-map-pin text-xs"></i><span>📍 Destino Fijado con Éxito</span>`;
  }
  window.showVariusNotification(
    "Ubicación Sincronizada",
    "Coordenadas consolidadas correctamente al ítem.",
    "success",
  );
  window.cerrarModalMapaLogistico();
};

// Autenticación principal y arranque
onAuthStateChanged(auth, async (user) => {
  const loginUrl = new URL("../../login.html", import.meta.url).href;
  if (!user) {
    window.location.href = loginUrl;
    return;
  }
  currentUser = user;
  motorizadoId = user.uid;
  const isMotor = await ensureRoleIsMotorized(user);
  if (!isMotor) {
    window.location.href = loginUrl;
    return;
  }

  try {
    const userDocRef = doc(db, "users", user.uid);
    const userDocSnap = await getDoc(userDocRef);
    if (userDocSnap.exists()) {
      const userData = userDocSnap.data();
      motorizadoNombre = userData.nombre || userData.name || "MOTORIZADO";
      motorizadoTipo = (userData.tipoMotorizado || userData.type || "interno")
        .toLowerCase()
        .trim();

      forzarFiltroOcultarKpisAdmin();
      listenMotorOrders(user.uid);
      if (user.email) {
        await listenDespachosInventario(user.email);
      }

      // 🚀 AGREGAR ESTA LÍNEA AQUÍ PARA ACTIVAR EL KPI DE CONTRATADOS
      if (typeof window.initKpiMotorizadosContratados === "function") {
        await window.initKpiMotorizadosContratados(userData);
      }
    }
  } catch (err) {
    console.error("Error en inicialización:", err);
  }
});
// ==========================================
// 👥 MÓDULO DE GESTIÓN Y KPI DE MOTORIZADOS CONTRATADOS (FLOTA EXTERNA)
// ==========================================

window.initKpiMotorizadosContratados = async function (userData) {
  const rango = String(userData.role || userData.rol || "")
    .toLowerCase()
    .trim();
  const modalidad = String(userData.tipoMotorizado || userData.type || "")
    .toLowerCase()
    .trim();
  const kpiBoxContainer = document.getElementById("kpiContratadosContainer");
  const txtKpiContratados = document.getElementById("txtKpiContratados");

  if (
    rango === "motorizado" &&
    (modalidad === "externo" || modalidad === "subcontratado")
  ) {
    if (kpiBoxContainer) {
      kpiBoxContainer.classList.remove("hidden");
      kpiBoxContainer.style.setProperty("display", "block", "important");
    }
    try {
      const qChoferes = query(
        collection(db, "users"),
        where("bossPointer", "==", auth.currentUser.uid),
      );
      const snapChoferes = await getDocs(qChoferes);
      if (txtKpiContratados) {
        txtKpiContratados.innerText = snapChoferes.size;
      }
      console.log(
        `📊 KPI Dashboard -> Nómina Sincronizada: ${snapChoferes.size} Choferes.`,
      );

      const crmListContainer = document.getElementById("crmContratadosList");
      if (
        crmListContainer &&
        !document
          .getElementById("crmContratadosModal")
          .classList.contains("hidden")
      ) {
        if (typeof window.abrirModalContratados === "function") {
          await window.abrirModalContratados();
        }
      }
    } catch (e) {
      console.error(
        "❌ Error actualizando número o lista de KPI contratados:",
        e,
      );
    }
  }
};

window.abrirModalContratados = async () => {
  const modal = document.getElementById("crmContratadosModal");
  const list = document.getElementById("crmContratadosList");
  if (!list) return;
  list.innerHTML =
    '<div class="text-center py-10"><i class="fa-solid fa-circle-notch fa-spin text-indigo-500 text-3xl"></i></div>';
  if (modal) {
    modal.classList.remove("hidden");
    modal.style.display = "flex";
  }
  try {
    const qUsers = query(
      collection(db, "users"),
      where("bossPointer", "==", auth.currentUser.uid),
    );
    let snapUsers = await getDocs(qUsers);
    const qDespachos = query(
      collection(db, "despachoscontratados"),
      where("emisorId", "==", auth.currentUser.uid),
      where("status", "==", "PENDIENTE"),
    );
    const snapDespachos = await getDocs(qDespachos);
    list.innerHTML = "";
    if (snapUsers.empty) {
      list.innerHTML =
        '<p class="text-center py-10 text-slate-400 font-bold text-[10px] uppercase tracking-widest">No tienes motorizados contratados asociados</p>';
      return;
    }
    snapUsers.forEach((docSnap) => {
      const user = docSnap.data();
      const userId = docSnap.id;
      const esSuspendido =
        String(user.status || "").toUpperCase() === "SUSPENDIDO";
      let productosAsignados = 0;
      snapDespachos.docs.forEach((d) => {
        if (d.data().receptorId === userId) {
          const items = d.data().items || [];
          items.forEach((i) => {
            productosAsignados += parseInt(i.quantity) || 0;
          });
        }
      });
      const fechaCreacion =
        user.createdAt && typeof user.createdAt.toDate === "function"
          ? user.createdAt.toDate().toLocaleDateString()
          : "Activo";
      const telefonoCrudo = String(user.phone || "")
        .trim()
        .replace(/\D/g, "");
      let whatsappFormatted = telefonoCrudo;
      if (whatsappFormatted.startsWith("0")) {
        whatsappFormatted = "58" + whatsappFormatted.substring(1);
      } else if (
        !whatsappFormatted.startsWith("58") &&
        whatsappFormatted.length > 0
      ) {
        whatsappFormatted = "58" + whatsappFormatted;
      }
      const mensajePlano = `¡Hola, ${user.name || "Socio"}! Te saluda el equipo de Varius Online. Tienes un total de (${productosAsignados}) unidades asignadas en custodia para tu ruta de hoy. Por favor, confírmanos tu estatus operativo actual. 🏍️📦`;
      const mensajeCodificado = encodeURIComponent(mensajePlano);

      const card = document.createElement("div");
      card.className = `p-4 rounded-3xl border flex items-center justify-between transition-all font-sans ${esSuspendido ? "bg-rose-50/20 border-rose-200 opacity-80" : "bg-slate-50/60 border-slate-100 shadow-sm hover:border-indigo-100 hover:bg-white"}`;
      card.innerHTML = `
                <div class="flex items-center gap-4 min-w-0 flex-1 pr-2">
                    <div class="w-12 h-12 rounded-2xl flex items-center justify-center font-black text-xs shadow-md flex-shrink-0 ${esSuspendido ? "bg-rose-500 text-white shadow-rose-100" : "bg-indigo-600 text-white shadow-indigo-100"}">
                        ${
                          user.name
                            ? user.name
                                .split(" ")
                                .map((n) => n[0])
                                .join("")
                                .slice(0, 2)
                                .toUpperCase()
                            : "M"
                        }
                    </div>
                    <div class="min-w-0 flex-1">
                        <div class="flex items-center gap-2 flex-wrap">
                            <h5 class="text-[11px] font-black text-slate-700 uppercase tracking-tight truncate">${user.name || "Sin Nombre"}</h5>
                            ${esSuspendido ? '<span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-600 text-[7px] font-black uppercase tracking-widest animate-pulse border border-rose-200">SUSPENDIDO</span>' : ""}
                        </div>
                        <p class="text-[9px] font-black uppercase mt-0.5 ${productosAsignados > 0 ? "text-amber-600" : "text-slate-400"}">
                            Asignados: ${productosAsignados} Unid.
                        </p>
                        <p class="text-[8px] text-slate-400 font-bold uppercase mt-1">📅 Ingreso: ${fechaCreacion}</p>
                    </div>
                </div>

                <!-- 4 Botones de Acción Estilizados -->
                <div class="flex items-center gap-1.5 flex-shrink-0">
                    <a href="https://wa.me/${whatsappFormatted}?text=${mensajeCodificado}" target="_blank"
                        class="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center hover:bg-emerald-500 hover:text-white transition-all border border-emerald-100 shadow-sm"
                        title="Enviar Notificación Express">
                        <i class="fa-brands fa-whatsapp text-base"></i>
                    </a>
                    <button onclick="window.generarQrLlamada('${whatsappFormatted}', '${user.name || "Motorizado"}')"
                        class="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center hover:bg-indigo-600 hover:text-white transition-all border border-indigo-100 shadow-sm"
                        title="Llamar vía Código QR">
                        <i class="fa-solid fa-phone-flip text-xs"></i>
                    </button>
                    <button onclick="window.toggleSuspensionMotorizado('${userId}', '${user.status || "Activo"}')"
                        class="w-9 h-9 rounded-xl flex items-center justify-center transition-all border shadow-sm ${esSuspendido ? "bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-500 hover:text-white" : "bg-rose-50 text-rose-600 border-rose-100 hover:bg-rose-500 hover:text-white"}"
                        title="${esSuspendido ? "Reactivar Motorizado" : "Suspender Motorizado"}">
                        <i class="fa-solid ${esSuspendido ? "fa-user-check" : "fa-user-slash"} text-xs"></i>
                    </button>
                    <button onclick="window.solicitarCambioPassword('${userId}', '${user.name || "Motorizado"}')"
                        class="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center hover:bg-amber-500 hover:text-white transition-all border border-amber-100 shadow-sm"
                        title="Cambiar Contraseña">
                        <i class="fa-solid fa-key text-xs"></i>
                    </button>
                </div>
            `;
      list.appendChild(card);
    });
  } catch (e) {
    console.error("❌ Error en CRM render:", e);
    list.innerHTML =
      '<p class="text-rose-500 text-center py-10 font-black text-[10px]">ERROR AL RENDERIZAR NÓMINA</p>';
  }
};

window.toggleSuspensionMotorizado = async (userId, currentStatus) => {
  const estadoLimpio = String(currentStatus || "")
    .trim()
    .toLowerCase();
  const nuevoEstado = estadoLimpio === "suspendido" ? "Activo" : "SUSPENDIDO";
  const msg =
    nuevoEstado === "SUSPENDIDO"
      ? "Motorizado inhabilitado. Se restringió su acceso y asignación."
      : "Motorizado reactivado con éxito en la plataforma.";
  try {
    const userRef = doc(db, "users", userId);
    await updateDoc(userRef, {
      status: nuevoEstado,
    });
    window.showVariusNotification(
      nuevoEstado === "SUSPENDIDO" ? "SUSPENSIÓN ACTIVA" : "ACTIVACIÓN EXITOSA",
      msg,
      nuevoEstado === "SUSPENDIDO" ? "warning" : "success",
    );
    await window.abrirModalContratados();
  } catch (e) {
    console.error("❌ Error al mutar el estado del motorizado:", e);
    window.showVariusNotification(
      "ERROR DE VÍNCULO",
      e.message || "No se pudieron guardar los cambios en Firestore.",
      "error",
    );
  }
};

window.toggleSuspensionMotorizado = async (userId, currentStatus) => {
  const estadoLimpio = String(currentStatus || "")
    .trim()
    .toLowerCase();
  const nuevoEstado = estadoLimpio === "suspendido" ? "Activo" : "SUSPENDIDO";
  const msg =
    nuevoEstado === "SUSPENDIDO"
      ? "Motorizado inhabilitado. Se restringió su acceso y asignación."
      : "Motorizado reactivado con éxito en la plataforma.";
  try {
    const userRef = doc(db, "users", userId);
    await updateDoc(userRef, {
      status: nuevoEstado,
    });
    window.showVariusNotification(
      nuevoEstado === "SUSPENDIDO" ? "SUSPENSIÓN ACTIVA" : "ACTIVACIÓN EXITOSA",
      msg,
      nuevoEstado === "SUSPENDIDO" ? "warning" : "success",
    );
    await window.abrirModalContratados();
  } catch (e) {
    console.error("❌ Error al mutar el estado del motorizado:", e);
    window.showVariusNotification(
      "ERROR DE VÍNCULO",
      e.message || "No se pudieron guardar los cambios en Firestore.",
      "error",
    );
  }
};

window.solicitarCambioPassword = function (userId, nombreMotorizado) {
  let passwordModal = document.getElementById("varius-password-modal");
  if (!passwordModal) {
    passwordModal = document.createElement("div");
    passwordModal.id = "varius-password-modal";
    passwordModal.className =
      "fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-[9995] animate-fade-in";
    document.body.appendChild(passwordModal);
  }
  passwordModal.innerHTML = `
        <div class="bg-white p-6 rounded-[2rem] shadow-[0_20px_50px_rgba(0,0,0,0.15)] border border-slate-100 w-full max-w-sm flex flex-col font-sans">
            <div class="flex items-center gap-3 mb-2">
                <div class="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shadow-md shadow-amber-100">
                    <i class="fa-solid fa-shield-halved text-sm"></i>
                </div>
                <div>
                    <h4 class="text-slate-800 font-black text-[12px] uppercase tracking-wider">Seguridad de Ruta</h4>
                    <p class="text-slate-400 text-[9px] font-black uppercase tracking-tight">Cambiar clave a: <span class="text-indigo-600">${nombreMotorizado}</span></p>
                </div>
            </div>

            <hr class="border-slate-100 my-3" />

            <label class="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Nueva Clave de Ingreso</label>
            <div class="relative flex items-center mb-1">
                <i class="fa-solid fa-lock absolute left-4 text-slate-400 text-xs"></i>
                <input type="text" id="nueva-pass-input" placeholder="Ej: Clave2026.c0m"
                       class="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:outline-none focus:border-amber-500 text-slate-700 font-bold transition-all" />
            </div>
            <p class="text-[8px] text-indigo-600 font-black uppercase mb-4 tracking-tight px-1">Requisito: Mínimo 6 caracteres, Mayúscula, Número y Símbolo</p>

            <div class="flex items-center gap-2">
                <button onclick="document.getElementById('varius-password-modal').remove()"
                        class="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-black uppercase tracking-widest text-[10px] rounded-xl transition-all">
                    Cancelar
                </button>
                <button onclick="window.procesarCambioPassword('${userId}')"
                        class="flex-1 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-black uppercase tracking-widest text-[10px] rounded-xl transition-all shadow-lg shadow-amber-200">
                    Guardar Clave
                </button>
            </div>
        </div>
    `;
};

window.procesarCambioPassword = async function (userId) {
  const inputPass = document.getElementById("nueva-pass-input");
  const nuevaPassword = inputPass ? inputPass.value.trim() : "";
  const regexValidacion = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{6,}$/;
  if (!regexValidacion.test(nuevaPassword)) {
    window.showVariusNotification(
      "Formato Inválido",
      "La clave requiere mínimo 6 caracteres, una Mayúscula, un Número y un Símbolo.",
      "error",
    );
    return;
  }
  try {
    window.showVariusNotification(
      "Sincronizando",
      "Actualizando credenciales...",
      "info",
    );

    // Actualización directa segura en Firestore (o mediante Auth si usas Admin SDK)
    const userRef = doc(db, "users", userId);
    await updateDoc(userRef, {
      tempPasswordPlain: nuevaPassword, // Registro operativo temporal para el socio
      updatedAt: serverTimestamp(),
    });

    const modalPassword = document.getElementById("varius-password-modal");
    if (modalPassword) modalPassword.remove();

    window.showVariusNotification(
      "Éxito",
      "Contraseña actualizada correctamente.",
      "success",
    );
    await window.abrirModalContratados();
  } catch (error) {
    console.error("❌ Fallo al actualizar credenciales:", error);
    window.showVariusNotification(
      "Error de Servidor",
      error.message || "No se pudo actualizar la clave.",
      "error",
    );
  }
};

window.generarQrLlamada = function (numero, nombre) {
  if (!numero) return;
  const numeroLimpio = numero.replace(/\D/g, "");
  let formatoTel = "tel:+";
  if (numeroLimpio.startsWith("58")) {
    formatoTel += numeroLimpio;
  } else if (numeroLimpio.startsWith("0")) {
    formatoTel += "58" + numeroLimpio.substring(1);
  } else {
    formatoTel += "58" + numeroLimpio;
  }
  const urlQrServer = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(formatoTel)}`;
  let qrModal = document.getElementById("varius-qr-flotante");
  if (!qrModal) {
    qrModal = document.createElement("div");
    qrModal.id = "varius-qr-flotante";
    qrModal.className =
      "fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-[9999]";
    document.body.appendChild(qrModal);
  }
  qrModal.innerHTML = `
        <div class="bg-white p-6 rounded-3xl shadow-xl border border-slate-100 flex flex-col items-center max-w-xs text-center animate-fade-in font-sans">
            <h4 class="text-slate-800 font-black text-sm uppercase tracking-wide mb-1">Llamada Tradicional</h4>
            <p class="text-slate-400 text-[10px] font-bold uppercase mb-4">Escanea para marcar a: <span class="text-indigo-600">${nombre}</span></p>
            <div class="bg-slate-50 p-3 rounded-2xl border border-slate-100 mb-4 flex items-center justify-center min-w-[180px] min-h-[180px]">
                <img src="${urlQrServer}" alt="Código QR de marcado rápido" class="w-40 h-40" />
            </div>
            <div class="text-indigo-600 font-mono text-xs font-black bg-indigo-50/70 px-3 py-1.5 rounded-xl mb-4 tracking-wider">
                ${formatoTel.replace("tel:", "")}
            </div>
            <button onclick="document.getElementById('varius-qr-flotante').remove()"
                    class="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 font-black uppercase tracking-wider text-[10px] rounded-xl transition-all">
                Cerrar Ventana
            </button>
        </div>
    `;
};
// A. Función encargada de transformar el grid de KPIs para el subcontratado
window.initKpiSubcontratadoExclusivo = async function (uidUsuario) {
  const kpiGrid = document.querySelector("main .grid");
  if (!kpiGrid) return;
  try {
    const q = query(
      collection(db, "despachoscontratados"),
      where("receptorId", "==", uidUsuario),
      where("status", "==", "PENDIENTE"),
    );
    const snapDespachos = await getDocs(q);
    let totalProductosEnCustodia = 0;
    snapDespachos.docs.forEach((doc) => {
      const items = doc.data().items || [];
      items.forEach((i) => {
        totalProductosEnCustodia += parseInt(i.quantity) || 0;
      });
    });

    // Limpiamos el grid múltiple y montamos la tarjeta exclusiva
    kpiGrid.innerHTML = "";
    const kpiCard = document.createElement("div");
    kpiCard.id = "kpiSubcontratadoUnico";
    kpiCard.onclick = () => window.abrirModalProductosEntregar(uidUsuario);
    kpiCard.className =
      "bg-gradient-to-r from-purple-500/15 via-pink-500/15 to-rose-500/15 backdrop-blur-md border border-pink-200/60 rounded-[2.2rem] p-6 text-slate-800 shadow-sm hover:shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer flex items-center justify-between col-span-full md:col-span-1 max-w-sm mx-auto w-full";
    kpiCard.innerHTML = `
            <div class="font-sans">
                <span class="w-10 h-10 bg-white/80 border border-pink-200/60 rounded-2xl flex items-center justify-center text-lg mb-3 shadow-sm">📦</span>
                <h3 class="text-[10px] font-black uppercase tracking-widest text-slate-500">Productos para Entregar</h3>
                <p class="text-3xl font-black tracking-tight text-slate-900 mt-1" id="numKpiSubcontratado">${totalProductosEnCustodia}</p>
            </div>
            <div class="w-10 h-10 rounded-2xl bg-white/80 border border-pink-200/60 flex items-center justify-center text-pink-600 hover:bg-pink-500 hover:text-white transition-all shadow-sm group">
                <i class="fa-solid fa-chevron-right text-xs transition-transform duration-300 group-hover:translate-x-0.5"></i>
            </div>
        `;
    kpiGrid.appendChild(kpiCard);
  } catch (error) {
    console.error(
      "❌ Error inicializando KPI exclusivo de subcontratado:",
      error,
    );
  }
};

window.abrirModalProductosEntregar = async function (uidUsuario) {
  const modal = document.getElementById("modalProductosParaEntregar");
  const container = document.getElementById("listaProductosEntregarSub");
  if (!container) return;

  container.innerHTML =
    '<div class="text-center py-10"><i class="fa-solid fa-circle-notch fa-spin text-pink-500 text-3xl"></i></div>';
  if (modal) {
    modal.classList.remove("hidden");
    modal.style.display = "flex";
  }

  try {
    const q = query(
      collection(db, "despachoscontratados"),
      where("receptorId", "==", uidUsuario),
    );
    const snap = await getDocs(q);
    container.innerHTML = "";

    if (snap.empty) {
      container.innerHTML = `
        <div class="text-center py-12 font-sans">
            <span class="text-3xl">🏁</span>
            <h4 class="font-black text-slate-700 text-[10px] uppercase tracking-widest mt-3">¡Sin Asignaciones!</h4>
            <p class="text-[9px] text-slate-400 font-bold uppercase tracking-tight mt-1">No tienes hojas de ruta cargadas en tu historial.</p>
        </div>`;
      return;
    }

    const documentosOrdenados = snap.docs.slice().sort((a, b) => {
      const dataA = a.data();
      const dataB = b.data();
      const dateA =
        dataA.fecha && typeof dataA.fecha.toDate === "function"
          ? dataA.fecha.toDate()
          : new Date(0);
      const dateB =
        dataB.fecha && typeof dataB.fecha.toDate === "function"
          ? dataB.fecha.toDate()
          : new Date(0);
      return dateB - dateA;
    });

    for (const docSnap of documentosOrdenados) {
      const despacho = docSnap.data();
      const idDocDespacho = docSnap.id;
      const fechaTxt = despacho.fecha
        ? despacho.fecha.toDate().toLocaleDateString()
        : "Hoy";
      const latDestino = parseFloat(despacho.latitud) || 10.4806;
      const lngDestino = parseFloat(despacho.longitud) || -66.9036;
      const estatusReal = String(despacho.status || "PENDIENTE")
        .toUpperCase()
        .trim();
      const items = despacho.items || [];

      for (const item of items) {
        // Búsqueda inteligente y robusta de la imagen real del producto
        let urlImagenFinal =
          item.imagen ||
          item.image ||
          item.imageUrl ||
          FALLBACK_FAVICON_URL;

        try {
          const prodIdLimpio = String(
            item.id || item.productId || item.productoId || "",
          ).trim();
          if (
            prodIdLimpio &&
            (urlImagenFinal === FALLBACK_FAVICON_URL || !urlImagenFinal)
          ) {
            const productDocSnap = await getDoc(
              doc(db, "product", prodIdLimpio),
            );
            if (productDocSnap.exists()) {
              const prodData = productDocSnap.data();
              if (
                prodData.imageUrls &&
                Array.isArray(prodData.imageUrls) &&
                prodData.imageUrls[0]
              ) {
                urlImagenFinal = prodData.imageUrls[0];
              } else if (
                prodData.images &&
                Array.isArray(prodData.images) &&
                prodData.images[0]
              ) {
                urlImagenFinal = prodData.images[0];
              } else if (prodData.imagen) {
                urlImagenFinal = prodData.imagen;
              }
            }
          }
        } catch (errImg) {
          console.error(`⚠️ Error recuperando foto del item:`, errImg);
        }

        let htmlBadgeEstatus = "";
        let clasesDeshabilitado = "";
        let deshabilitarBotones = "";

        if (estatusReal === "ENTREGADO") {
          htmlBadgeEstatus = `<span class="px-2 py-0.5 bg-emerald-50 text-emerald-600 rounded-lg text-[8px] font-black uppercase tracking-widest border border-emerald-100/60 flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>ENTREGADO</span>`;
          clasesDeshabilitado =
            "opacity-60 bg-slate-50/50 pointer-events-none select-none";
          deshabilitarBotones = "disabled";
        } else {
          htmlBadgeEstatus = `<span class="px-2 py-0.5 bg-amber-50 text-amber-600 rounded-lg text-[8px] font-black uppercase tracking-widest animate-pulse border border-amber-100/60 flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>PENDIENTE</span>`;
        }

        const card = document.createElement("div");
        card.className = `border rounded-3xl p-4 sm:p-5 shadow-sm font-sans flex flex-col gap-4 transition-all duration-300 hover:shadow-md ${
          estatusReal === "ENTREGADO"
            ? "bg-emerald-50/20 border-emerald-500/60 ring-1 ring-emerald-500/20"
            : "bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-rose-500/10 border-pink-200/60"
        }`;

        card.innerHTML = `
            <div class="flex items-start gap-4 w-full">
                <!-- IMAGEN REAL DEL PRODUCTO CON BORDES REDONDEADOS -->
                <div class="w-16 h-16 bg-white border border-pink-200/60 rounded-2xl overflow-hidden flex items-center justify-center flex-shrink-0 p-1.5 shadow-sm">
                    <img src="${urlImagenFinal}" class="w-full h-full object-contain rounded-xl" onerror="this.onerror=null;this.src='${FALLBACK_FAVICON_URL}';">
                </div>

                <div class="flex-1 min-w-0 space-y-1.5">
                    <h4 class="font-black text-slate-800 text-xs uppercase tracking-tight leading-tight break-words">
                        ${item.name || item.nombre || "PRODUCTO SIN NOMBRE"}
                    </h4>

                    <div class="flex items-center gap-1.5 text-pink-600 font-extrabold text-[10px] uppercase tracking-wide bg-white/80 px-2.5 py-1 rounded-xl w-fit max-w-full border border-pink-200/50 shadow-sm">
                        <i class="fa-solid fa-user text-[9px] flex-shrink-0"></i>
                        <span class="truncate font-sans font-black">Destinatario: ${String(despacho.clienteNombre || "Cliente Varius").toUpperCase()}</span>
                    </div>
                </div>
            </div>
            <div class="flex items-center gap-2 flex-wrap pl-0.5">
                <span class="px-2.5 py-1 bg-white/80 text-slate-700 border border-pink-200/50 rounded-xl text-[11px] font-black uppercase tracking-tight font-sans shadow-sm">
                    Cant: ${item.quantity || item.cantidad || 1} Unid.
                </span>
                <span class="text-[10px] text-slate-600 font-black uppercase tracking-widest bg-white/80 px-2.5 py-1 rounded-xl border border-pink-200/50 font-sans shadow-sm">
                    📅 ${fechaTxt}
                </span>
                ${htmlBadgeEstatus}
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 border-t border-pink-200/40 pt-3.5 ${clasesDeshabilitado}">
                <button type="button" ${deshabilitarBotones} onclick="window.abrirMapaEnModal(${latDestino}, ${lngDestino}, '${(item.name || "").replace(/'/g, "\\'")}')"
                    class="w-full py-3 rounded-xl bg-white text-pink-600 border border-pink-200 font-black text-[10px] uppercase tracking-widest text-center hover:bg-pink-600 hover:text-white transition-all flex items-center justify-center gap-1.5 shadow-sm active:scale-95 font-sans">
                    <i class="fa-solid fa-map-location-dot text-[11px]"></i>
                    <span>Ubicación</span>
                </button>

                <div class="grid grid-cols-2 gap-2 sm:col-span-2">
                    <a href="tel:${despacho.clienteTelefono || "04121234567"}" ${deshabilitarBotones}
                        class="w-full py-3 rounded-xl bg-white text-pink-600 border border-pink-200 font-black text-[10px] uppercase tracking-widest text-center hover:bg-pink-600 hover:text-white transition-all flex items-center justify-center gap-1.5 shadow-sm active:scale-95 font-sans">
                        <i class="fa-solid fa-phone text-[11px]"></i>
                        <span>Teléfono</span>
                    </a>

                    <button type="button" ${deshabilitarBotones} onclick="window.abrirCobranzaSubcontratado('${idDocDespacho}', '${item.id || item.productId || ""}', '${despacho.clienteNombre || "Cliente Varius"}')"
                        class="w-full py-3 rounded-xl bg-white text-pink-600 border border-pink-200 font-black text-[10px] uppercase tracking-widest text-center hover:bg-pink-600 hover:text-white transition-all flex items-center justify-center gap-1.5 shadow-sm active:scale-95 font-sans">
                        <i class="fa-solid fa-money-bill-wave text-[11px]"></i>
                        <span>Cobranza</span>
                    </button>
                </div>
            </div>
        `;
        container.appendChild(card);
      }
    }
  } catch (error) {
    console.error("❌ Error poblando manifiesto subcontratado:", error);
  }
};

// B. Bloque de validación dentro del onAuthStateChanged de motorizado-orders.js
onAuthStateChanged(auth, async (user) => {
  if (user) {
    const userDocRef = doc(db, "users", user.uid);
    const userDocSnap = await getDoc(userDocRef);
    if (userDocSnap.exists()) {
      const userData = userDocSnap.data();
      const motorizadoTipo = (
        userData.tipoMotorizado ||
        userData.type ||
        userData.tipo ||
        "interno"
      )
        .toLowerCase()
        .trim();

      if (motorizadoTipo === "subcontratado") {
        console.log(
          "📦 Inicializando entorno exclusivo para chofer subcontratado...",
        );
        sessionStorage.setItem("user_role", "motorizado");
        sessionStorage.setItem("motorizado_tipo", "subcontratado");

        setTimeout(() => {
          if (typeof window.initKpiSubcontratadoExclusivo === "function") {
            window.initKpiSubcontratadoExclusivo(user.uid);
          }
        }, 300);
      } else {
        console.log(
          "🖥️ Inicializando entorno administrativo para motorizado principal...",
        );
        // Ejecución normal de KPIs múltiples y filtros de admin
      }
    }
  }
});

window.abrirCobranzaSubcontratado = async function (
  idDespacho,
  productoId,
  clienteNombre,
) {
  console.log(
    `💵 Iniciando pasarela de cobro segura para Despacho: ${idDespacho}`,
  );
  despachoActivoCobroId = idDespacho;
  const modalPago = document.getElementById("paymentModal");
  const labelCliente = document.getElementById("pmCustomerName");
  const labelTotal = document.getElementById("pmTotal");
  const labelTotalBs = document.getElementById("pmTotalBs");

  if (!modalPago)
    return console.error("❌ No se encontró 'paymentModal' en el HTML.");
  if (labelCliente)
    labelCliente.textContent = String(clienteNombre).toUpperCase();
  if (labelTotal) labelTotal.textContent = "$ --.--";

  let montoCalculadoUSD = 0;

  // 💱 Función auxiliar para obtener la tasa dinámica activa desde la API/DOM
  const obtenerTasaActivaLocal = () => {
    const checkUsd = document.querySelector(
      '.pm-conv-check[data-conv="usd_bcv"]',
    );
    const checkEur = document.querySelector(
      '.pm-conv-check[data-conv="eur_bcv"]',
    );
    const checkAssign = document.querySelector(
      '.pm-conv-check[data-conv="assign"]',
    );
    const assignInput = document.getElementById("pmAssignRate");

    const extraerValorTasa = (elementId, fallback) => {
      const el = document.getElementById(elementId);
      if (!el) return fallback;
      const texto = el.textContent || "";
      const match = texto.match(/[\d.,]+/);
      if (match) {
        return (
          parseFloat(match[0].replace(/\./g, "").replace(/,/g, ".")) || fallback
        );
      }
      return fallback;
    };

    const tasaApiUSD =
      window.tasaDolarBCVActual || extraerValorTasa("rate-usd", 36.5);
    const tasaApiEUR =
      window.tasaEuroBCVActual || extraerValorTasa("rate-eur", 39.2);

    if (checkUsd && checkUsd.checked) return tasaApiUSD;
    if (checkEur && checkEur.checked) return tasaApiEUR;
    if (checkAssign && checkAssign.checked) {
      const valCustom = parseFloat(assignInput?.value.replace(",", ".")) || 0;
      return valCustom > 0 ? valCustom : tasaApiUSD;
    }
    return tasaApiUSD;
  };

  try {
    const despachoSnap = await getDoc(
      doc(db, "despachoscontratados", idDespacho),
    );
    if (despachoSnap.exists()) {
      const dataDespacho = despachoSnap.data();
      const items = dataDespacho.items || [];
      const itemMatch = items.find((i) => i.id === productoId);
      if (itemMatch) {
        const prodSnap = await getDoc(doc(db, "products", productoId));
        const precioUnitario = prodSnap.exists()
          ? parseFloat(prodSnap.data().price) || 0
          : 10;
        montoCalculadoUSD =
          precioUnitario * (parseInt(itemMatch.quantity) || 1);
      }
    }

    const tasaActual = obtenerTasaActivaLocal();

    if (labelTotal)
      labelTotal.textContent = `$ ${montoCalculadoUSD.toFixed(2)}`;
    if (labelTotalBs)
      labelTotalBs.textContent = `Equivalente: ${(montoCalculadoUSD * tasaActual).toFixed(2)} Bs.`;

    document.querySelectorAll(".pm-amount").forEach((inp) => {
      inp.value = "0";
      inp.disabled = true;
    });

    const labelRecibido = document.getElementById("pmReceived");
    const labelResto = document.getElementById("pmRemaining");
    if (labelRecibido) labelRecibido.textContent = "$. 0.00";
    if (labelResto) labelResto.textContent = "Resto: $. 0.00";

    const ejecutarSumaPasarela = () => {
      let totalRecibidoUSD = 0;
      const tasaVigente = obtenerTasaActivaLocal();

      const parsearMontoInput = (selector) => {
        const el = document.querySelector(selector);
        if (!el || !el.value) return 0;
        let val = String(el.value).trim();
        val = val.replace(/\./g, "").replace(/,/g, ".");
        return parseFloat(val) || 0;
      };

      const cashBs = parsearMontoInput('.pm-amount[data-method="cash"]');
      const cashUsd = parsearMontoInput('.pm-amount[data-method="usd"]');
      const mobileBs = parsearMontoInput('.pm-amount[data-method="mobile"]');
      const paypalUsd = parsearMontoInput('.pm-amount[data-method="paypal"]');
      const zelleUsd = parsearMontoInput('.pm-amount[data-method="zelle"]');
      const otherUsd = parsearMontoInput('.pm-amount[data-method="other"]');

      totalRecibidoUSD += cashUsd + paypalUsd + zelleUsd + otherUsd;
      totalRecibidoUSD += cashBs / tasaVigente;
      totalRecibidoUSD += mobileBs / tasaVigente;

      // Actualizamos Monto Recibido en USD y su equivalente en Bs.
      if (labelRecibido)
        labelRecibido.textContent = `$. ${totalRecibidoUSD.toFixed(2).replace(".", ",")}`;

      const labelRecibidoBs = document.getElementById("pmReceivedBs");
      if (labelRecibidoBs) {
        const montoTotalBs = totalRecibidoUSD * tasaVigente;
        labelRecibidoBs.textContent = `Equivalente: ${montoTotalBs.toFixed(2).replace(".", ",")} Bs.`;
      }

      const diferencia = totalRecibidoUSD - montoCalculadoUSD;
      const btnConfirmar = document.getElementById("pmConfirmBtn");

      if (labelResto) {
        if (Math.abs(diferencia) < 0.01) {
          labelResto.textContent = `¡Pago Exacto! ($. 0,00)`;
          labelResto.className = "text-emerald-400 font-bold text-xs font-sans";

          if (btnConfirmar) {
            btnConfirmar.disabled = false;
            btnConfirmar.className =
              "flex-1 h-12 bg-pink-600 hover:bg-pink-700 text-white font-black text-[10px] uppercase tracking-widest rounded-xl shadow-lg shadow-pink-500/20 transition-all active:scale-[0.98] cursor-pointer text-center flex items-center justify-center gap-2";
          }

          document.querySelectorAll(".pm-check").forEach((chk) => {
            if (!chk.checked) {
              chk.disabled = true;
              const metodo = chk.dataset.method;
              const inp = document.querySelector(
                `.pm-amount[data-method="${metodo}"]`,
              );
              if (inp) inp.disabled = true;
            }
          });
        } else if (diferencia > 0.01) {
          labelResto.textContent = `⚠️ ¡Excede el total por $. ${diferencia.toFixed(2).replace(".", ",")}!`;
          labelResto.className =
            "text-amber-400 font-bold text-[11px] font-sans animate-pulse";

          if (btnConfirmar) {
            btnConfirmar.disabled = true;
            btnConfirmar.className =
              "flex-1 h-12 bg-slate-200 text-slate-400 font-black text-[10px] uppercase tracking-widest rounded-xl transition-all cursor-not-allowed text-center flex items-center justify-center gap-2 shadow-sm";
          }
        } else {
          labelResto.textContent = `Faltan: $. ${Math.abs(diferencia).toFixed(2).replace(".", ",")}`;
          labelResto.className = "text-rose-400 font-bold text-xs font-sans";

          if (btnConfirmar) {
            btnConfirmar.disabled = true;
            btnConfirmar.className =
              "flex-1 h-12 bg-slate-200 text-slate-400 font-black text-[10px] uppercase tracking-widest rounded-xl transition-all cursor-not-allowed text-center flex items-center justify-center gap-2 shadow-sm";
          }

          document.querySelectorAll(".pm-check").forEach((chk) => {
            chk.disabled = false;
          });
        }
      }
    };

    // Configuración de los eventos para inputs numéricos y checkboxes
    document.querySelectorAll(".pm-amount").forEach((inputField) => {
      inputField.type = "text";
      inputField.oninput = function () {
        let valorLimpio = this.value.replace(/[^0-9.,]/g, "");
        const partes = valorLimpio.split(",");
        if (partes.length > 2) {
          valorLimpio = partes[0] + "," + partes.slice(1).join("");
        }
        this.value = valorLimpio;
        ejecutarSumaPasarela();
      };
    });

    document.querySelectorAll(".pm-check").forEach((chk) => {
      chk.checked = false;
      chk.onclick = function () {
        const metodo = this.dataset.method;
        const inputAsociado = document.querySelector(
          `.pm-amount[data-method="${metodo}"]`,
        );
        if (inputAsociado) {
          inputAsociado.disabled = !this.checked;
          if (this.checked) {
            if (inputAsociado.value === "0" || inputAsociado.value === "0.00")
              inputAsociado.value = "";
            inputAsociado.focus();
            if (metodo === "mobile") {
              const detailsMobile = document.getElementById("pmMobileDetails");
              if (detailsMobile) detailsMobile.style.display = "block";
            }
          } else {
            inputAsociado.value = "0";
            if (metodo === "mobile") {
              const detailsMobile = document.getElementById("pmMobileDetails");
              if (detailsMobile) detailsMobile.style.display = "none";
            }
          }
          ejecutarSumaPasarela();
        }
      };
    });

    modalPago.classList.remove("hidden");
    modalPago.style.setProperty("display", "flex", "important");
    modalPago.style.setProperty("z-index", "2500", "important");
  } catch (errCobro) {
    console.error("❌ Error levantando la pasarela de cobro:", errCobro);
  }
};

document.addEventListener("DOMContentLoaded", () => {
  const btnConfirmarCobro = document.getElementById("pmConfirmBtn");
  const btnLimpiarCobro = document.getElementById("pmClearBtn");
  const btnCerrarX = document.getElementById("paymentModalClose");

  const convChecks = document.querySelectorAll(".pm-conv-check");
  const assignWrap = document.getElementById("pmAssignRateWrap");
  const assignInput = document.getElementById("pmAssignRate");
  const convInfo = document.getElementById("pmConvInfo");
  const btnApplyConv = document.getElementById("pmApplyConversion");

  // Control de selección exclusiva para los checkboxes de tasas
  convChecks.forEach((chk) => {
    chk.onchange = function () {
      if (this.checked) {
        convChecks.forEach((other) => {
          if (other !== this) other.checked = false;
        });
      }
      if (assignWrap) {
        assignWrap.style.display = document.querySelector(
          '.pm-conv-check[data-conv="assign"]',
        )?.checked
          ? "block"
          : "none";
      }
      actualizarTextoInformativoTasa();
    };
  });

  if (assignInput) {
    assignInput.oninput = function () {
      actualizarTextoInformativoTasa();
    };
  }

  // 💱 Función optimizada para extraer dinámicamente las tasas reales desde la API (DOM / variables globales)
  function obtenerTasaActiva() {
    const checkUsd = document.querySelector(
      '.pm-conv-check[data-conv="usd_bcv"]',
    );
    const checkEur = document.querySelector(
      '.pm-conv-check[data-conv="eur_bcv"]',
    );
    const checkAssign = document.querySelector(
      '.pm-conv-check[data-conv="assign"]',
    );

    const extraerValorTasa = (elementId, fallback) => {
      const el = document.getElementById(elementId);
      if (!el) return fallback;
      const texto = el.textContent || "";
      const match = texto.match(/[\d.,]+/);
      if (match) {
        return (
          parseFloat(match[0].replace(/\./g, "").replace(/,/g, ".")) || fallback
        );
      }
      return fallback;
    };

    const tasaApiUSD =
      window.tasaDolarBCVActual || extraerValorTasa("rate-usd", 36.5);
    const tasaApiEUR =
      window.tasaEuroBCVActual || extraerValorTasa("rate-eur", 39.2);

    if (checkUsd && checkUsd.checked) return tasaApiUSD;
    if (checkEur && checkEur.checked) return tasaApiEUR;
    if (checkAssign && checkAssign.checked) {
      const valCustom = parseFloat(assignInput?.value.replace(",", ".")) || 0;
      return valCustom > 0 ? valCustom : tasaApiUSD;
    }
    return tasaApiUSD; // Tasa por defecto sincronizada con la API del sistema
  }

  function actualizarTextoInformativoTasa() {
    if (!convInfo) return;
    const tasaActual = obtenerTasaActiva();
    convInfo.textContent = `💱 Tasa activa aplicada: ${tasaActual.toFixed(2)} Bs/USD`;
    convInfo.style.display = "block";
  }

  // Operatividad del botón "Convertir resto a Pago Móvil / Efectivo (Bs)"
  if (btnApplyConv) {
    btnApplyConv.onclick = function () {
      const totalText = document.getElementById("pmTotal")?.textContent || "0";
      const totalUSD = parseFloat(totalText.replace("$", "").trim()) || 0;

      let pagadoUSD = 0;
      document.querySelectorAll(".pm-amount").forEach((inp) => {
        const metodo = inp.dataset.method;
        if (metodo !== "cash" && metodo !== "mobile") {
          const val =
            parseFloat(
              String(inp.value).replace(/\./g, "").replace(/,/g, "."),
            ) || 0;
          pagadoUSD += val;
        }
      });

      const restoUSD = Math.max(0, totalUSD - pagadoUSD);
      if (restoUSD <= 0) {
        if (typeof window.showVariusNotification === "function") {
          window.showVariusNotification(
            "Aviso",
            "El monto total ya ha sido cubierto o no hay saldo pendiente.",
            "warning",
          );
        }
        return;
      }

      const tasaSeleccionada = obtenerTasaActiva();
      const restoEnBs = restoUSD * tasaSeleccionada;

      const checkMobile = document.querySelector(
        '.pm-check[data-method="mobile"]',
      );
      const inputMobile = document.querySelector(
        '.pm-amount[data-method="mobile"]',
      );
      const checkCash = document.querySelector('.pm-check[data-method="cash"]');
      const inputCash = document.querySelector(
        '.pm-amount[data-method="cash"]',
      );

      if (checkMobile && inputMobile) {
        checkMobile.checked = true;
        inputMobile.disabled = false;
        inputMobile.value = restoEnBs.toFixed(2).replace(".", ",");

        const detailsMobile = document.getElementById("pmMobileDetails");
        if (detailsMobile) detailsMobile.style.display = "block";
      } else if (checkCash && inputCash) {
        checkCash.checked = true;
        inputCash.disabled = false;
        inputCash.value = restoEnBs.toFixed(2).replace(".", ",");
      }

      if (inputMobile) {
        inputMobile.dispatchEvent(new Event("input", { bubbles: true }));
      }

      if (typeof window.showVariusNotification === "function") {
        window.showVariusNotification(
          "Conversión Exitosa",
          `Resto de $${restoUSD.toFixed(2)} convertido a ${restoEnBs.toFixed(2)} Bs.`,
          "success",
        );
      }
    };
  }

  if (btnConfirmarCobro) {
    btnConfirmarCobro.onclick = async function () {
      if (!despachoActivoCobroId) return;
      try {
        const parsearMontoInputGlobal = (selector) => {
          const el = document.querySelector(selector);
          if (!el || !el.value) return 0;
          let val = String(el.value).trim();
          return parseFloat(val.replace(/\./g, "").replace(/,/g, ".")) || 0;
        };

        const cashBsValue = parsearMontoInputGlobal(
          'input.pm-amount[data-method="cash"]',
        );
        const cashUsdValue = parsearMontoInputGlobal(
          'input.pm-amount[data-method="usd"]',
        );
        const mobileAmountValue = parsearMontoInputGlobal(
          'input.pm-amount[data-method="mobile"]',
        );
        const paypalUsdValue = parsearMontoInputGlobal(
          'input.pm-amount[data-method="paypal"]',
        );
        const zelleUsdValue = parsearMontoInputGlobal(
          'input.pm-amount[data-method="zelle"]',
        );
        const otherUsdValue = parsearMontoInputGlobal(
          'input.pm-amount[data-method="other"]',
        );

        const mobileRefValue =
          document.getElementById("pmMobileRef")?.value || "SIN REF";
        const bancoSeleccionado =
          document.getElementById("pmMobileBank")?.value || "SIN BANCO";
        const labelTotalUSD =
          document
            .getElementById("pmTotal")
            ?.textContent.replace("$", "")
            .trim() || "0";
        const labelClienteName =
          document.getElementById("pmCustomerName")?.textContent ||
          "CLIENTE EXTERNO";

        const despachoSnap = await getDoc(
          doc(db, "despachoscontratados", despachoActivoCobroId),
        );
        let emisorId = auth.currentUser ? auth.currentUser.uid : null;
        let emisorNombre =
          window.usuarioActualNombre || "MOTORIZADO SUBCONTRATADO";
        let itemsDespachados = [];

        if (despachoSnap.exists()) {
          const dData = despachoSnap.data();
          emisorId = dData.emisorId || emisorId;
          emisorNombre = dData.emisorNombre || emisorNombre;
          itemsDespachados = dData.items || [];
        }

        const desgloseEstructurado = {};
        if (cashUsdValue > 0) desgloseEstructurado.efectivoUSD = cashUsdValue;
        if (cashBsValue > 0) desgloseEstructurado.efectivoBs = cashBsValue;
        if (paypalUsdValue > 0) desgloseEstructurado.paypalUSD = paypalUsdValue;
        if (zelleUsdValue > 0) desgloseEstructurado.zelleUSD = zelleUsdValue;
        if (otherUsdValue > 0) desgloseEstructurado.otrosUSD = otherUsdValue;
        if (mobileAmountValue > 0) {
          desgloseEstructurado.pagoMovil = {
            montoBs: mobileAmountValue,
            banco: bancoSeleccionado.toUpperCase(),
            referencia: mobileRefValue.trim().toUpperCase(),
          };
        }

        if (auth.currentUser) {
          await addDoc(collection(db, "recaudacionexterna"), {
            despachoContratadoId: despachoActivoCobroId,
            motorizadoSubcontratadoId: auth.currentUser.uid,
            motorizadoSubcontratadoNombre: emisorNombre.toUpperCase(),
            bossPointerId: emisorId,
            clienteNombre: labelClienteName.toUpperCase().trim(),
            fechaRecaudacion: serverTimestamp(),
            montoTotalFacturadoUSD: parseFloat(labelTotalUSD),
            desglosePagos: desgloseEstructurado,
            items: itemsDespachados,
            tipoFlujo: "SUBCONTRATADO_EXTERNO",
          });
        }

        await updateDoc(
          doc(db, "despachoscontratados", despachoActivoCobroId),
          {
            status: "ENTREGADO",
            recaudadoAt: serverTimestamp(),
            recaudacionExternaAsociada: true,
          },
        );

        if (emisorId) {
          const despachosRef = collection(db, "despachos");
          const qDespachos = query(
            despachosRef,
            where("motorizadoId", "==", emisorId),
          );
          const snapDespachos = await getDocs(qDespachos);

          if (!snapDespachos.empty) {
            let documentoAsignadoRef = null;
            let itemsModificados = [];

            for (const docSnap of snapDespachos.docs) {
              const dData = docSnap.data();
              const estado = String(dData.estado || dData.status || "")
                .toLowerCase()
                .trim();
              if (
                estado === "entregado" ||
                estado === "cancelado" ||
                estado === "devuelto"
              )
                continue;

              const items = dData.items || [];
              itemsDespachados.forEach((itemEntregado) => {
                const matchIndex = items.findIndex(
                  (i) =>
                    String(i.id).trim() === String(itemEntregado.id).trim(),
                );
                if (matchIndex !== -1) {
                  documentoAsignadoRef = docSnap.ref;
                  if (itemsModificados.length === 0)
                    itemsModificados = [...items];
                  const cantidadActual =
                    parseInt(itemsModificados[matchIndex].cantidad) || 0;
                  const cantidadEntregada =
                    parseInt(itemEntregado.quantity) || 0;
                  itemsModificados[matchIndex].cantidad = Math.max(
                    0,
                    cantidadActual - cantidadEntregada,
                  );
                }
              });
              if (documentoAsignadoRef) break;
            }

            if (documentoAsignadoRef) {
              const todoEntregado = itemsModificados.every(
                (i) => (parseInt(i.cantidad) || 0) === 0,
              );
              const camposActualizar = { items: itemsModificados };
              if (todoEntregado) camposActualizar.estado = "entregado";
              await updateDoc(documentoAsignadoRef, camposActualizar);
            }
          }
        }

        if (typeof window.showVariusNotification === "function") {
          window.showVariusNotification(
            "Cobranza Exitosa",
            "Transacción registrada en Firestore correctamente.",
            "success",
          );
        }

        const modalPago = document.getElementById("paymentModal");
        if (modalPago) {
          modalPago.classList.add("hidden");
          modalPago.style.display = "none";
        }

        if (auth.currentUser) {
          try {
            const q = query(
              collection(db, "despachoscontratados"),
              where("receptorId", "==", auth.currentUser.uid),
              where("status", "==", "PENDIENTE"),
            );
            const snapDespachos = await getDocs(q);
            let totalProductosEnCustodia = 0;
            snapDespachos.docs.forEach((d) => {
              const items = d.data().items || [];
              items.forEach((i) => {
                totalProductosEnCustodia += parseInt(i.quantity) || 0;
              });
            });

            const spanNum = document.getElementById("numKpiSubcontratado");
            if (spanNum) spanNum.textContent = totalProductosEnCustodia;

            if (typeof window.abrirModalProductosEntregar === "function") {
              window.abrirModalProductosEntregar(auth.currentUser.uid);
            }
          } catch (errRefresco) {
            console.error(
              "⚠️ Error actualizando contadores internos:",
              errRefresco,
            );
          }
        }
      } catch (errorTransac) {
        console.error(
          "❌ Fallo crítico en el asentamiento de la recaudación externa:",
          errorTransac,
        );
        if (typeof window.showVariusNotification === "function") {
          window.showVariusNotification(
            "Error de Transacción",
            "No se pudo registrar la cobranza en Firestore.",
            "error",
          );
        }
      }
    };
  }

  // Función para reiniciar por completo los inputs y casillas de verificación de la pasarela
  const limpiarDatosPasarela = (e) => {
    if (e) e.preventDefault();
    document.querySelectorAll(".pm-check").forEach((chk) => {
      chk.checked = false;
      chk.disabled = false;
    });
    document.querySelectorAll(".pm-amount").forEach((inp) => {
      inp.value = "0";
      inp.disabled = true;
    });

    convChecks.forEach((chk) => (chk.checked = false));
    if (assignWrap) assignWrap.style.display = "none";
    if (assignInput) assignInput.value = "";
    if (convInfo) convInfo.style.display = "none";

    const detailsMobile = document.getElementById("pmMobileDetails");
    if (detailsMobile) detailsMobile.style.display = "none";

    const mobileRef = document.getElementById("pmMobileRef");
    if (mobileRef) mobileRef.value = "";

    const labelRecibido = document.getElementById("pmReceived");
    const labelRecibidoBs = document.getElementById("pmReceivedBs");
    const labelResto = document.getElementById("pmRemaining");

    if (labelRecibido) labelRecibido.textContent = "$. 0,00";
    if (labelRecibidoBs) labelRecibidoBs.textContent = "Equivalente: 0,00 Bs.";
    if (labelResto) {
      labelResto.textContent = "Resto: $. 0,00";
      labelResto.className = "text-xs font-bold text-slate-300";
    }
  };

  if (btnLimpiarCobro) btnLimpiarCobro.onclick = limpiarDatosPasarela;

  const forzarCierrePasarelaManual = (e) => {
    if (e) e.preventDefault();
    limpiarDatosPasarela();
    const modalPago = document.getElementById("paymentModal");
    if (modalPago) {
      modalPago.classList.add("hidden");
      modalPago.style.display = "none";
    }
  };

  if (btnCerrarX) btnCerrarX.onclick = forzarCierrePasarelaManual;
});
window.cerrarModalProductosEntregar = function () {
  const modal = document.getElementById("modalProductosParaEntregar");
  if (modal) {
    modal.classList.add("hidden");
    modal.style.display = "none";
  }
};
// --- FUNCIONALIDAD DE MAPA IN-APP PARA MOTORIZADO SUBCONTRATADO ---
let mapaSubInstance = null;
let directionsServiceSub = null;
let directionsRendererSub = null;

window.abrirMapaEnModal = function (latDestino, lngDestino, nombreProducto) {
  console.log(
    `🗺️ Trazando ruta in-app hacia destino: Lat ${latDestino}, Lng ${lngDestino}`,
  );

  const modalMapa = document.getElementById("modalMapaSubcontratado");
  if (modalMapa) {
    modalMapa.classList.remove("hidden");
    modalMapa.classList.add("flex");
    modalMapa.style.setProperty("display", "flex", "important");
    modalMapa.style.setProperty("z-index", "99999", "important");
  }

  // Inicializamos o redimensionamos el mapa de Google Maps
  setTimeout(() => {
    const mapContainer = document.getElementById("google-map-sub");
    if (!mapContainer) return;

    if (!mapaSubInstance) {
      mapaSubInstance = new google.maps.Map(mapContainer, {
        zoom: 14,
        center: { lat: latDestino, lng: lngDestino },
        mapTypeControl: false,
        streetViewControl: false,
      });
      directionsServiceSub = new google.maps.DirectionsService();
      directionsRendererSub = new google.maps.DirectionsRenderer({
        map: mapaSubInstance,
        suppressMarkers: false,
      });
    } else {
      google.maps.event.trigger(mapaSubInstance, "resize");
      mapaSubInstance.setCenter({ lat: latDestino, lng: lngDestino });
      directionsRendererSub.setMap(null);
      directionsRendererSub.setMap(mapaSubInstance);
    }

    // Trazado de ruta GPS o marcador fijo de respaldo
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (posicion) => {
          const origenChofer = {
            lat: posicion.coords.latitude,
            lng: posicion.coords.longitude,
          };
          const destinoCliente = { lat: latDestino, lng: lngDestino };

          directionsServiceSub.route(
            {
              origin: origenChofer,
              destination: destinoCliente,
              travelMode: google.maps.TravelMode.DRIVING,
            },
            (response, status) => {
              if (status === "OK") {
                directionsRendererSub.setDirections(response);
              } else {
                console.warn(
                  "⚠️ Falló DirectionsService, aplicando marcador fijo.",
                );
                colocarMarcadorFijo(destinoCliente, nombreProducto);
              }
            },
          );
        },
        (errorGeo) => {
          console.error("❌ Geolocalización denegada:", errorGeo);
          colocarMarcadorFijo(
            { lat: latDestino, lng: lngDestino },
            nombreProducto,
          );
        },
      );
    } else {
      colocarMarcadorFijo({ lat: latDestino, lng: lngDestino }, nombreProducto);
    }
  }, 150);
};

function colocarMarcadorFijo(coordenadas, titulo) {
  if (!mapaSubInstance) return;
  mapaSubInstance.setCenter(coordenadas);
  mapaSubInstance.setZoom(15);
  new google.maps.Marker({
    position: coordenadas,
    map: mapaSubInstance,
    title: titulo,
    animation: google.maps.Animation.DROP,
  });
}

window.cerrarMapaSubcontratado = function () {
  const modalMapa = document.getElementById("modalMapaSubcontratado");
  if (modalMapa) {
    modalMapa.classList.add("hidden");
    modalMapa.classList.remove("flex");
    modalMapa.style.setProperty("display", "none", "important");
  }
};
// Función para colapsar/expandir y cargar los datos de recaudación externa
window.toggleDetalleCobranzaExterna = async function (despachoId) {
  const contenedor = document.getElementById(`detalle-cobro-${despachoId}`);
  const flecha = document.getElementById(`flecha-cobro-${despachoId}`);
  const contenidoDiv = document.getElementById(
    `contenido-desglose-${despachoId}`,
  );

  if (!contenedor) return;

  // Alternar visibilidad tipo acordeón
  const estaOculto = contenedor.classList.contains("hidden");

  if (estaOculto) {
    contenedor.classList.remove("hidden");
    if (flecha) flecha.style.transform = "rotate(180deg)";

    // Consultar Firestore para extraer el desglose de pago de la recaudación externa
    try {
      contenidoDiv.innerHTML = `<p class="text-center text-slate-400 italic py-1">Consultando registros...</p>`;

      const qRecaudacion = query(
        collection(db, "recaudacionexterna"),
        where("despachoContratadoId", "==", despachoId),
      );
      const querySnap = await getDocs(qRecaudacion);

      if (querySnap.empty) {
        contenidoDiv.innerHTML = `<p class="text-rose-500 text-center font-bold">⚠️ No se encontró registro de recaudación para este despacho.</p>`;
        return;
      }

      // Tomamos el documento de recaudación asociado
      const dataRecaudacion = querySnap.docs[0].data();
      const desglose = dataRecaudacion.desglosePagos || {};
      const totalFacturado = dataRecaudacion.montoTotalFacturadoUSD || 0;

      let htmlDesglose = ``;
      let totalVerificado = 0;

      if (desglose.efectivoUSD > 0) {
        htmlDesglose += `<div class="flex justify-between"><span>💵 Efectivo USD:</span><span class="font-bold text-slate-900">$ ${desglose.efectivoUSD.toFixed(2)}</span></div>`;
        totalVerificado += desglose.efectivoUSD;
      }
      if (desglose.efectivoBs > 0) {
        htmlDesglose += `<div class="flex justify-between"><span>💵 Efectivo Bs.:</span><span class="font-bold text-slate-900">${desglose.efectivoBs.toFixed(2)} Bs.</span></div>`;
      }
      if (desglose.zelleUSD > 0) {
        htmlDesglose += `<div class="flex justify-between"><span>💳 Zelle (USD):</span><span class="font-bold text-slate-900">$ ${desglose.zelleUSD.toFixed(2)}</span></div>`;
        totalVerificado += desglose.zelleUSD;
      }
      if (desglose.paypalUSD > 0) {
        htmlDesglose += `<div class="flex justify-between"><span>🅿️ PayPal (USD):</span><span class="font-bold text-slate-900">$ ${desglose.paypalUSD.toFixed(2)}</span></div>`;
        totalVerificado += desglose.paypalUSD;
      }
      if (desglose.pagoMovil) {
        const pm = desglose.pagoMovil;
        htmlDesglose += `
          <div class="border-t border-slate-200 pt-1.5 mt-1.5">
            <div class="flex justify-between font-bold text-indigo-600">
              <span>📱 Pago Móvil:</span>
              <span>${pm.montoBs.toFixed(2)} Bs.</span>
            </div>
            <div class="text-[10px] text-slate-500 flex justify-between mt-0.5">
              <span>Banco: ${pm.banco}</span>
              <span>Ref: ${pm.referencia}</span>
            </div>
          </div>`;
      }
      if (desglose.otrosUSD > 0) {
        htmlDesglose += `<div class="flex justify-between"><span>📦 Otros (USD):</span><span class="font-bold text-slate-900">$ ${desglose.otrosUSD.toFixed(2)}</span></div>`;
        totalVerificado += desglose.otrosUSD;
      }

      htmlDesglose += `
        <div class="border-t border-slate-200 pt-2 mt-2 flex justify-between text-xs font-black text-slate-800">
          <span>Total Facturado:</span>
          <span class="text-emerald-600">$ ${totalFacturado.toFixed(2)}</span>
        </div>
        <div class="text-[9px] text-slate-400 text-right mt-1">
          Registrado por: <strong class="text-slate-600">${dataRecaudacion.motorizadoSubcontratadoNombre || "N/A"}</strong>
        </div>`;

      contenidoDiv.innerHTML = htmlDesglose;
    } catch (errorConsulta) {
      console.error(
        "❌ Error al obtener los detalles de cobranza:",
        errorConsulta,
      );
      contenidoDiv.innerHTML = `<p class="text-rose-500 text-center font-bold">Error al cargar la información de pago.</p>`;
    }
  } else {
    contenedor.classList.add("hidden");
    if (flecha) flecha.style.transform = "rotate(0deg)";
  }
};
