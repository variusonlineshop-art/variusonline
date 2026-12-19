// firebase-config e inicialización
import {
  getApps,
  initializeApp,
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";
import {
  addDoc,
  collection,
  connectFirestoreEmulator,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  increment,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";
import {
  getDownloadURL,
  getStorage,
  ref as storageRef,
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-storage.js";
import { firebaseConfig } from "./firebase-config.js";

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const db = getFirestore(app);
const storage = getStorage(app);

// Forzamos temporalmente a false para salir de dudas con la nube real
const USAR_EMULADOR = false;

if (location.hostname === "127.0.0.1" || location.hostname === "localhost") {
  if (USAR_EMULADOR) {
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

/* ------------------- Variables Globales ------------------- */
let PRODUCTS = [];
let PRODUCTS_BY_ID = new Map();
let CURRENT_CATEGORY = "Todos";
let SEARCH_QUERY = "";
let CATALOG_CURRENT_PAGE = 1;
let CATALOG_PAGE_SIZE = 20;

const CART_COOKIE = "mi_tienda_cart_v1";
let CART = null;

/* ------------------- Helpers Carrito y Cookies ------------------- */
function generateCartToken() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const rnds = crypto.getRandomValues(new Uint8Array(16));
  rnds[6] = (rnds[6] & 0x0f) | 0x40;
  rnds[8] = (rnds[8] & 0x3f) | 0x80;
  const toHex = (b) => b.toString(16).padStart(2, "0");
  const uuid = [...rnds].map(toHex).join("");
  return `${uuid.slice(0, 8)}-${uuid.slice(8, 12)}-${uuid.slice(12, 16)}-${uuid.slice(16, 20)}-${uuid.slice(20)}`;
}

function setCookieJSON(name, value, days = 14) {
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(JSON.stringify(value))}; expires=${expires}; path=/; samesite=strict`;
}

function getCookieJSON(name) {
  const cookies = document.cookie ? document.cookie.split("; ") : [];
  for (const c of cookies) {
    const [k, v] = c.split("=");
    if (decodeURIComponent(k) === name) {
      try {
        return JSON.parse(decodeURIComponent(v));
      } catch (err) {
        return null;
      }
    }
  }
  return null;
}

function createEmptyCart() {
  return {
    cartToken: generateCartToken(),
    items: [],
    total: 0,
    timestamp: new Date().toISOString(),
  };
}

function loadCartFromCookie() {
  const c = getCookieJSON(CART_COOKIE);
  if (!c || !c.cartToken || !Array.isArray(c.items)) {
    CART = createEmptyCart();
    persistCart();
  } else {
    CART = c;
    recalcCart();
  }
  renderCartCount();
}

function persistCart() {
  setCookieJSON(CART_COOKIE, CART, 14);
  renderCartCount();
  try {
    renderCartPanel();
  } catch (e) {
    /* ignore */
  }
}

function recalcCart() {
  let total = 0;
  CART.items.forEach((it) => {
    it.subtotal = it.quantity * it.price;
    total += it.subtotal;
  });
  CART.total = total;
  CART.timestamp = new Date().toISOString();
}

function renderCartCount() {
  const count = CART.items.reduce((s, i) => s + i.quantity, 0);
  const el = document.getElementById("cartCount");
  if (el) el.textContent = count;
}

/* ------------------- Formato y Detección de Ofertas ------------------- */
function formatCurrency(num) {
  if (num === null || num === undefined || num === "") return "";
  const n = Number(num);
  if (!isFinite(n)) return String(num);
  return `€${n.toFixed(2)}`;
}

function isComboOrOffer(product) {
  const cat = (product.category || "").toLowerCase();
  const name = (product.name || "").toLowerCase();
  const hasDiscount =
    product.discountPrice &&
    Number(product.discountPrice) < Number(product.price);
  return (
    cat.includes("combo") ||
    cat.includes("promocion") ||
    name.includes("combo") ||
    product.isOnSale ||
    hasDiscount
  );
}

function isProductVisible(p) {
  if (!p) return false;
  if (p.incomplety === true) return false; // 👈 Oculta estrictamente si está incompleto
  if (!p.status) return true;
  const s = String(p.status).toLowerCase().trim();
  if (
    s === "suspendido" ||
    s === "suspended" ||
    s === "inactivo" ||
    s === "inactive"
  )
    return false;
  if (typeof p.stock === "number" && p.stock <= 0) return false;
  return true;
}

function escapeHtml(s) {
  if (!s) return "";
  return String(s).replace(
    /[&<>"']/g,
    (m) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        m
      ],
  );
}

function showToast(msg, ms = 2200) {
  const toastEl = document.getElementById("toast");
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  setTimeout(() => toastEl.classList.remove("show"), ms);
}

/* ------------------- Normalización y Storage ------------------- */
function normalizeProduct(docSnap) {
  const data = docSnap.data();
  const price = Number(data.price) || 0;
  let discountPrice = null;

  if (
    data.discountPrice !== undefined &&
    data.discountPrice !== null &&
    data.discountPrice !== ""
  ) {
    const dp = Number(data.discountPrice);
    if (isFinite(dp)) discountPrice = dp;
  }

  const isOnSale = !!(
    data.onOffer ||
    data.isOnSale ||
    (discountPrice && discountPrice < price)
  );
  const images =
    Array.isArray(data.imageUrls) && data.imageUrls.length
      ? data.imageUrls.slice()
      : data.imageUrl
        ? [data.imageUrl]
        : data.image
          ? [data.image]
          : Array.isArray(data.imagePaths)
            ? data.imagePaths.slice()
            : [];

  const isNew = data.isNew === true || data.isNew === "true";

  return {
    id: docSnap.id,
    name: data.name || data.title || "",
    price,
    incomplety: data.incomplety === true, // 👈 Forzado estricto booleano
    discountPrice:
      discountPrice && Number(discountPrice) > 0 ? discountPrice : null,
    isOnSale,
    isNew,
    images,
    image: images && images.length ? images[0] : "",
    description: data.description || "",
    category: data.category || "General",
    status: data.status || "Activo",
    stock: typeof data.stock !== "undefined" ? Number(data.stock) : null,
  };
}

const _resolvedImageCache = new Map();
async function resolveImagePath(pathOrUrl) {
  if (!pathOrUrl) return null;
  if (_resolvedImageCache.has(pathOrUrl))
    return _resolvedImageCache.get(pathOrUrl);
  if (/^https?:\/\//i.test(pathOrUrl)) {
    _resolvedImageCache.set(pathOrUrl, pathOrUrl);
    return pathOrUrl;
  }
  try {
    const ref = storageRef(storage, pathOrUrl);
    const url = await getDownloadURL(ref);
    _resolvedImageCache.set(pathOrUrl, url);
    return url;
  } catch (err) {
    _resolvedImageCache.set(pathOrUrl, null);
    return null;
  }
}

async function resolveProductImages(product) {
  if (!product) return [];
  if (product.__resolvedImages) return product.__resolvedImages;
  const imgs = Array.isArray(product.images)
    ? product.images
    : product.image
      ? [product.image]
      : [];
  const promises = imgs.map((p) => resolveImagePath(p));
  const urls = (await Promise.all(promises)).filter(Boolean);
  product.__resolvedImages = urls;
  if (!product.image && urls.length) product.image = urls[0];
  return urls;
}

async function fetchProducts() {
  const col = collection(db, "product");
  const snap = await getDocs(query(col, orderBy("name", "asc")));
  PRODUCTS = snap.docs.map(normalizeProduct);
  PRODUCTS_BY_ID = new Map(PRODUCTS.map((p) => [p.id, p]));
  await Promise.all(PRODUCTS.map((p) => resolveProductImages(p)));
}

/* ------------------- Carrito: Acciones ------------------- */
function addToCart(productId, qty = 1) {
  const p = PRODUCTS_BY_ID.get(productId);
  if (!p) {
    showToast("Producto no encontrado");
    return false;
  }
  if (!isProductVisible(p)) {
    showToast("Producto no disponible");
    return false;
  }

  const price =
    p.discountPrice && Number(p.discountPrice) > 0
      ? Number(p.discountPrice)
      : Number(p.price);
  const existing = CART.items.find((i) => i.productId === p.id);
  const resolvedImg =
    (p.__resolvedImages && p.__resolvedImages[0]) || p.image || "";

  if (existing) {
    existing.quantity = Math.min(999, existing.quantity + qty);
  } else {
    CART.items.push({
      productId: p.id,
      name: p.name,
      price,
      quantity: Math.max(1, Math.min(999, qty)),
      subtotal: price * qty,
      image: resolvedImg,
    });
  }

  recalcCart();
  persistCart();
  showToast("Producto agregado al carrito");
  return true;
}

function updateQuantity(productId, qty) {
  const item = CART.items.find((i) => i.productId === productId);
  if (!item) return;
  const q = Math.max(0, Math.min(999, Math.floor(qty)));
  if (q === 0) {
    removeItem(productId);
    return;
  }
  item.quantity = q;
  recalcCart();
  persistCart();
}

function removeItem(productId) {
  CART.items = CART.items.filter((i) => i.productId !== productId);
  recalcCart();
  persistCart();
}

window.addToCart = addToCart;
window.updateQuantity = updateQuantity;
window.removeItem = removeItem;

/* ------------------- Render: Slider de Productos Nuevos ------------------- */
function renderNewProductsSlider() {
  const container = document.getElementById("newProductsSliderContainer");
  const section = document.getElementById("newProductsSliderSection");
  if (!container || !section) return;

  const newProducts = PRODUCTS.filter((p) => p.isNew && isProductVisible(p));
  if (newProducts.length === 0) {
    section.classList.add("hidden");
    return;
  }

  section.classList.remove("hidden");
  container.innerHTML = newProducts
    .map((p) => {
      const img =
        (p.__resolvedImages && p.__resolvedImages[0]) || p.image || "";
      return `
      <div class="w-[calc(50%-0.5rem)] sm:w-[260px] md:w-[280px] flex-shrink-0 bg-white rounded-2xl p-3 border border-cyan-100 shadow-sm hover:shadow-md transition-all flex flex-col justify-between cursor-pointer" onclick="window.location.href='producto.html?id=${p.id}'">
        <div class="relative w-full aspect-square bg-slate-100 rounded-xl overflow-hidden mb-3">
          <span class="absolute top-2 left-2 bg-cyan-500 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-md uppercase z-10 shadow-sm">
            ✨ NUEVO
          </span>
          <img src="${escapeHtml(img)}" alt="${escapeHtml(p.name)}" class="w-full h-full object-cover">
        </div>
        <div class="flex-grow flex flex-col justify-between">
          <h3 class="text-xs sm:text-sm font-bold text-slate-800 line-clamp-2 h-10 mb-1">${escapeHtml(p.name)}</h3>
          <div class="flex items-center gap-1 sm:gap-2 mt-1">
            ${
              p.discountPrice
                ? `<span class="text-[10px] sm:text-xs text-slate-400 line-through">${formatCurrency(p.price)}</span><span class="text-sm sm:text-base font-bold text-cyan-600">${formatCurrency(p.discountPrice)}</span>`
                : `<span class="text-sm sm:text-base font-bold text-slate-800">${formatCurrency(p.price)}</span>`
            }
          </div>
        </div>
        <div class="mt-3 flex gap-1.5 sm:gap-2">
          <button class="flex-1 bg-cyan-50 hover:bg-cyan-100 text-cyan-700 font-semibold py-2 rounded-xl text-[11px] sm:text-xs transition-colors" onclick="event.stopPropagation(); window.location.href='producto.html?id=${p.id}'">
            Ver Detalle
          </button>
          <button class="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-2.5 sm:px-3 py-2 rounded-xl text-xs transition-colors" onclick="event.stopPropagation(); addToCart('${p.id}', 1)">
            🛒
          </button>
        </div>
      </div>
    `;
    })
    .join("");
}

/* ------------------- Render: Slider de Ofertas ------------------- */
function renderOffersSlider() {
  const container = document.getElementById("offersSliderContainer");
  const section = document.getElementById("offersSliderSection");
  if (!container || !section) return;

  const offers = PRODUCTS.filter(
    (p) => isComboOrOffer(p) && isProductVisible(p),
  );
  if (offers.length === 0) {
    section.classList.add("hidden");
    return;
  }

  section.classList.remove("hidden");
  container.innerHTML = offers
    .map((p) => {
      const img =
        (p.__resolvedImages && p.__resolvedImages[0]) || p.image || "";
      return `
      <div class="w-[calc(50%-0.5rem)] sm:w-[260px] md:w-[280px] flex-shrink-0 bg-white rounded-2xl p-3 border border-red-100 shadow-sm hover:shadow-md transition-all flex flex-col justify-between cursor-pointer" onclick="window.location.href='producto.html?id=${p.id}'">
        <div class="relative w-full aspect-square bg-slate-100 rounded-xl overflow-hidden mb-3">
          <span class="absolute top-2 left-2 bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-md uppercase z-10">Combo / Oferta</span>
          <img src="${escapeHtml(img)}" alt="${escapeHtml(p.name)}" class="w-full h-full object-cover">
        </div>
        <div class="flex-grow flex flex-col justify-between">
          <h3 class="text-xs sm:text-sm font-bold text-slate-800 line-clamp-2 h-10 mb-1">${escapeHtml(p.name)}</h3>
          <div class="flex items-center gap-1 sm:gap-2 mt-1">
            ${
              p.discountPrice
                ? `<span class="text-[10px] sm:text-xs text-slate-400 line-through">${formatCurrency(p.price)}</span><span class="text-sm sm:text-base font-bold text-red-600">${formatCurrency(p.discountPrice)}</span>`
                : `<span class="text-sm sm:text-base font-bold text-slate-800">${formatCurrency(p.price)}</span>`
            }
          </div>
        </div>
        <div class="mt-3 flex gap-1.5 sm:gap-2">
          <button class="flex-1 bg-red-50 hover:bg-red-100 text-red-600 font-semibold py-2 rounded-xl text-[11px] sm:text-xs transition-colors" onclick="event.stopPropagation(); window.location.href='producto.html?id=${p.id}'">
            Ver Detalle
          </button>
          <button class="bg-green-100 hover:bg-green-200 text-green-700 font-bold px-2.5 sm:px-3 py-2 rounded-xl text-xs transition-colors" onclick="event.stopPropagation(); addToCart('${p.id}', 1)">
            🛒
          </button>
        </div>
      </div>
    `;
    })
    .join("");
}

/* ------------------- Render: Categorías ------------------- */
function renderCategories() {
  const container = document.getElementById("catalogCategories");
  if (!container) return;

  const categories = [
    "Todos",
    ...new Set(
      PRODUCTS.filter((p) => !isComboOrOffer(p)).map((p) => p.category),
    ),
  ];
  container.innerHTML = categories
    .map(
      (cat) => `
    <button class="px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${CURRENT_CATEGORY === cat ? "bg-cyan-500 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}" onclick="window.selectCategory('${escapeHtml(cat)}')">
      ${escapeHtml(cat)}
    </button>
  `,
    )
    .join("");
}

window.selectCategory = (cat) => {
  CURRENT_CATEGORY = cat;
  CATALOG_CURRENT_PAGE = 1;
  renderCategories();
  renderProductsGrid();
};

/* ------------------- Render: Grilla Principal ------------------- */
function filterProducts() {
  return PRODUCTS.filter((p) => {
    if (p.incomplety === true) return false; // 👈 Excluye estrictamente si está incompleto
    if (!isProductVisible(p)) return false;
    if (isComboOrOffer(p)) return false;

    const matchesCategory =
      CURRENT_CATEGORY === "Todos" || p.category === CURRENT_CATEGORY;
    const matchesSearch = (p.name || "").toLowerCase().includes(SEARCH_QUERY);

    return matchesCategory && matchesSearch;
  });
}

function renderProductsGrid() {
  const grid = document.getElementById("productsGrid");
  if (!grid) return;

  const filtered = filterProducts();
  const totalProducts = filtered.length;
  const totalPages = Math.ceil(totalProducts / CATALOG_PAGE_SIZE) || 1;

  if (CATALOG_CURRENT_PAGE > totalPages) CATALOG_CURRENT_PAGE = totalPages;
  if (CATALOG_CURRENT_PAGE < 1) CATALOG_CURRENT_PAGE = 1;

  const startIdx = (CATALOG_CURRENT_PAGE - 1) * CATALOG_PAGE_SIZE;
  const paginated = filtered.slice(startIdx, startIdx + CATALOG_PAGE_SIZE);

  if (paginated.length === 0) {
    grid.innerHTML =
      '<div class="col-span-full text-center py-12 text-slate-400">No se encontraron productos disponibles.</div>';
    renderCatalogPagination(totalPages);
    return;
  }

  grid.innerHTML = paginated
    .map((p) => {
      const img =
        (p.__resolvedImages && p.__resolvedImages[0]) || p.image || "";
      return `
      <article class="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between cursor-pointer group" onclick="window.location.href='producto.html?id=${p.id}'">
        <div class="relative w-full aspect-square bg-slate-50 overflow-hidden">
          ${p.isNew ? `<span class="absolute top-2 left-2 bg-cyan-500 text-white text-[9px] font-extrabold px-2 py-0.5 rounded-md uppercase z-10 shadow-sm">NUEVO</span>` : ""}
          <img src="${escapeHtml(img)}" alt="${escapeHtml(p.name)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300">
        </div>
        <div class="p-4 flex flex-col flex-grow">
          <span class="text-[10px] uppercase font-semibold text-slate-400 mb-1">${escapeHtml(p.category)}</span>
          <h3 class="text-sm font-bold text-slate-800 line-clamp-2 mb-2 hover:text-cyan-600 transition-colors">${escapeHtml(p.name)}</h3>
          <div class="mt-auto flex items-center justify-between pt-2">
            <span class="text-base font-bold text-slate-900">${formatCurrency(p.price)}</span>
            <button class="p-2 bg-cyan-50 hover:bg-cyan-100 text-cyan-600 rounded-xl transition-colors font-bold" onclick="event.stopPropagation(); addToCart('${p.id}', 1)" aria-label="Agregar al carrito">
              🛒
            </button>
          </div>
        </div>
      </article>
    `;
    })
    .join("");

  renderCatalogPagination(totalPages);
}

/* ------------------- Paginación ------------------- */
function renderCatalogPagination(totalPages) {
  const el = document.getElementById("catalogPagination");
  if (!el) return;
  el.innerHTML = "";
  if (totalPages <= 1) return;

  const prevBtn = document.createElement("button");
  prevBtn.textContent = "←";
  prevBtn.className =
    "px-3 py-1 rounded bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-50";
  prevBtn.disabled = CATALOG_CURRENT_PAGE === 1;
  prevBtn.onclick = () => {
    if (CATALOG_CURRENT_PAGE > 1) {
      CATALOG_CURRENT_PAGE--;
      renderProductsGrid();
    }
  };
  el.appendChild(prevBtn);

  for (let i = 1; i <= totalPages; i++) {
    const btn = document.createElement("button");
    btn.textContent = i;
    btn.className = `px-3 py-1 rounded ${i === CATALOG_CURRENT_PAGE ? "bg-cyan-500 text-white font-bold" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`;
    btn.onclick = () => {
      CATALOG_CURRENT_PAGE = i;
      renderProductsGrid();
    };
    el.appendChild(btn);
  }

  const nextBtn = document.createElement("button");
  nextBtn.textContent = "→";
  nextBtn.className =
    "px-3 py-1 rounded bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-50";
  nextBtn.disabled = CATALOG_CURRENT_PAGE === totalPages;
  nextBtn.onclick = () => {
    if (CATALOG_CURRENT_PAGE < totalPages) {
      CATALOG_CURRENT_PAGE++;
      renderProductsGrid();
    }
  };
  el.appendChild(nextBtn);
}

/* ------------------- Render Panel Lateral Carrito ------------------- */
function renderCartPanel() {
  const selectedEl = document.getElementById("selectedProducts");
  if (!selectedEl) return;

  if (!CART.items.length) {
    selectedEl.innerHTML =
      '<div style="padding:12px;color:#64748b">No hay artículos seleccionados.</div>';
    return;
  }

  selectedEl.innerHTML = CART.items
    .map(
      (it) => `
    <div class="cart-item flex items-center gap-3 p-2 border-b border-slate-100">
      <img src="${escapeHtml(it.image)}" alt="${escapeHtml(it.name)}" class="w-12 h-12 object-cover rounded-lg">
      <div class="flex-1">
        <div class="font-bold text-xs text-slate-800 line-clamp-1">${escapeHtml(it.name)}</div>
        <div class="text-xs text-slate-500">${formatCurrency(it.price)} x ${it.quantity}</div>
      </div>
      <div class="flex items-center gap-1">
        <button onclick="updateQuantity('${it.productId}', ${it.quantity - 1})" class="px-2 py-0.5 bg-slate-100 rounded text-slate-700 font-bold">-</button>
        <span class="text-xs px-1">${it.quantity}</span>
        <button onclick="updateQuantity('${it.productId}', ${it.quantity + 1})" class="px-2 py-0.5 bg-slate-100 rounded text-slate-700 font-bold">+</button>
      </div>
    </div>
  `,
    )
    .join("");
}

/* ------------------- Inicialización ------------------- */
async function init() {
  loadCartFromCookie();

  // 🚀 INTEREPTOR VIP INMEDIATO: Verificamos si la página se abrió con un enlace de catálogo VIP (?id=...)
  const params = new URLSearchParams(window.location.search);
  const idCatVIP = params.get("id");

  if (idCatVIP) {
    console.log(`🎯 [Varius VIP]: Detectado parámetro ID en URL: ${idCatVIP}`);
    const tiendaPublica = document.getElementById("contenedorTiendaPublica");
    const contenedorVIP = document.getElementById("contenedorCatalogoVIP");

    if (tiendaPublica) tiendaPublica.classList.add("hidden");
    if (contenedorVIP) contenedorVIP.classList.remove("hidden");

    // Ejecutamos la carga del catálogo VIP y detenemos la ejecución de la tienda general
    await verificarYRenderizarCatalogoVIP();
    return;
  }

  // Si NO hay parámetro ID, la tienda pública carga de forma normal
  try {
    await fetchProducts();
    renderNewProductsSlider();
    renderOffersSlider();
    renderCategories();
    renderProductsGrid();

    inyectarFooterLuxuryVarius();
  } catch (err) {
    console.error("Error al cargar productos:", err);
  }

  const searchInput = document.getElementById("catalogSearch");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      SEARCH_QUERY = e.target.value.toLowerCase().trim();
      CATALOG_CURRENT_PAGE = 1;
      renderProductsGrid();
    });
  }
}

async function verificarYRenderizarCatalogoVIP() {
  const params = new URLSearchParams(window.location.search);
  const idCatVIP = params.get("id");
  const tiendaPublica = document.getElementById("contenedorTiendaPublica");
  const contenedorVIP = document.getElementById("contenedorCatalogoVIP");

  if (!idCatVIP) {
    if (tiendaPublica) tiendaPublica.classList.remove("hidden");
    return;
  }

  if (tiendaPublica && contenedorVIP) {
    tiendaPublica.classList.add("hidden");
    contenedorVIP.classList.remove("hidden");
  }

  const idCatalogoLimpio = idCatVIP.trim().toLowerCase();

  try {
    const docRef = doc(db, "catalogos_medida", idCatalogoLimpio);
    const snapVIP = await getDoc(docRef);

    if (!snapVIP.exists()) {
      desplegarPantallaCaducidadVIP(
        "OFERTA NO ENCONTRADA",
        "El enlace suministrado es inválido, ha sido removido o es incorrecto. Verifica la URL con tu asesor, colega.",
      );
      return;
    }

    const dataVIP = snapVIP.data();

    if (
      dataVIP.status &&
      String(dataVIP.status).toUpperCase() === "SUSPENDIDO"
    ) {
      desplegarPantallaCaducidadVIP(
        "PROPUESTA EXCLUSIVA CADUCADA",
        `Estimado cliente de <b>${dataVIP.clienteDestino || "Nuestra Audiencia VIP"}</b>, esta propuesta a medida ha cumplido su tiempo de vigencia en pits o el stock exclusivo ha sido reservado. Por favor, póngase en contacto con su Asesor Comercial de Varius Online para renovar su cotización.`,
      );
      return;
    }

    if (!PRODUCTS || PRODUCTS.length === 0) {
      console.log(
        "⏳ [VariUs Online]: Inventario base vacío. Esperando sincronización de red...",
      );
      if (typeof fetchAllProductsFromFirestore === "function") {
        await fetchAllProductsFromFirestore().catch((e) =>
          console.warn("Error preventivo:", e),
        );
      } else if (typeof fetchProducts === "function") {
        await fetchProducts().catch((e) =>
          console.warn("Error preventivo:", e),
        );
      }
    }

    // 🎨 Aplicar el nuevo estilo de estética visual degradada al contenedor del título
    const bannerCard = document.getElementById("vipBannerCard");
    if (bannerCard) {
      bannerCard.className =
        "bg-gradient-to-r from-purple-500/15 via-pink-500/15 to-rose-500/15 rounded-[2.5rem] p-8 text-slate-800 shadow-sm border border-pink-200/60 relative overflow-hidden backdrop-blur-md";
    }

    // Textos con colores adaptados a la nueva estética limpia y elegante
    const clienteEl = document.getElementById("vipClienteDestino");
    if (clienteEl) {
      clienteEl.className =
        "text-[10px] font-black uppercase tracking-widest text-purple-600";
      clienteEl.textContent = `PROPUESTA EXCLUSIVA PARA: ${(dataVIP.clienteDestino || "CLIENTE VIP").toUpperCase()}`;
    }

    const tituloEl = document.getElementById("vipTituloCampana");
    if (tituloEl) {
      tituloEl.className =
        "text-2xl font-black uppercase tracking-tight mt-1 text-slate-900";
      tituloEl.textContent = (
        dataVIP.tituloCatalogo || "PROPUESTA COMERCIAL"
      ).toUpperCase();
    }

    const descEl = document.getElementById("vipDescripcion");
    if (descEl) {
      descEl.className =
        "text-xs text-slate-600 font-medium leading-relaxed mt-4 border-t border-pink-200/50 pt-4";
      descEl.textContent =
        dataVIP.descripcion ||
        "Precios preferenciales y stock exclusivo configurado para su empresa.";
    }

    const grillaVIP = document.getElementById("grillaProductosVIP");
    if (!grillaVIP) return;
    grillaVIP.innerHTML = "";

    let totalNetoGeneral = 0;
    const productosAsignados = Array.isArray(dataVIP.productos)
      ? dataVIP.productos
      : [];
    const itemsProcesadosVIP = [];

    for (const itemVIP of productosAsignados) {
      const idProd = itemVIP.id_producto;
      const cantidad = Number(itemVIP.cantidad) || 1;
      const descuento = Number(itemVIP.descuento_aplicado) || 0;

      let pData = PRODUCTS_BY_ID.get(idProd);

      if (!pData && idProd) {
        try {
          const prodSnap = await getDoc(doc(db, "product", idProd));
          if (prodSnap.exists()) {
            pData = normalizeProduct(prodSnap);
            await resolveProductImages(pData);
          }
        } catch (e) {
          console.warn("No se pudo rescatar producto individual:", idProd);
        }
      }

      if (pData) {
        const nombreProd = pData.name || "PRODUCTO VIP";
        const precioBase = Number(pData.price) || 0;
        const imgProd =
          (pData.__resolvedImages && pData.__resolvedImages[0]) ||
          pData.image ||
          "assets/img/placeholder.png";

        const precioConDescuento = precioBase * (1 - descuento / 100);
        const subtotalFila = precioConDescuento * cantidad;
        totalNetoGeneral += subtotalFila;

        itemsProcesadosVIP.push({
          id: idProd,
          nombre: nombreProd,
          cantidad,
          precioOriginal: precioBase,
          descuento,
        });

        const cardItem = document.createElement("div");
        cardItem.className =
          "bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex items-center justify-between gap-4 hover:border-purple-300 hover:shadow-md transition-all cursor-pointer group";

        cardItem.onclick = () => {
          if (typeof window.openProductModal === "function") {
            window.openProductModal(pData);
          } else {
            window.location.href = `producto.html?id=${idProd}`;
          }
        };

        cardItem.innerHTML = `
          <div class="flex items-center gap-3">
            <div class="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200 overflow-hidden flex-shrink-0 flex items-center justify-center">
              <img src="${escapeHtml(imgProd)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform" onerror="this.src='assets/img/placeholder.png'" alt="Item">
            </div>
            <div>
              <h4 class="text-xs font-black text-slate-800 uppercase tracking-tight group-hover:text-purple-600 transition-colors">${escapeHtml(nombreProd)}</h4>
              <div class="flex items-center gap-2 mt-1 text-[10px] text-slate-500">
                <span>Cant: <strong class="text-slate-700">${cantidad}</strong></span>
                <span>•</span>
                <span>Desc: <strong class="text-emerald-600">${descuento}%</strong></span>
              </div>
            </div>
          </div>
          <div class="text-right">
            <span class="block text-xs font-black text-slate-900">${formatCurrency(subtotalFila)}</span>
            <span class="text-[9px] text-slate-400 font-mono">(${formatCurrency(precioConDescuento)} c/u)</span>
          </div>
        `;
        grillaVIP.appendChild(cardItem);
      }
    }

    const totalEl = document.getElementById("vipTotalNeto");
    if (totalEl) totalEl.textContent = formatCurrency(totalNetoGeneral);

    window.datosCatalogoVipActivo = {
      id: idCatalogoLimpio,
      clienteDestino: dataVIP.clienteDestino || "",
      tituloCatalogo: dataVIP.tituloCatalogo || "",
      telefonoEmisor: dataVIP.telefonoEmisor || "",
      emisorUid: dataVIP.emisorUid || "",
      itemsProcesados: itemsProcesadosVIP,
      totalFinalCalculated: totalNetoGeneral,
    };

    window.datosPropuestaActualVIP = {
      cliente: dataVIP.clienteDestino,
      titulo: dataVIP.tituloCatalogo,
      total: totalNetoGeneral,
      idLink: idCatVIP,
    };
  } catch (err) {
    console.error("Error al cargar catálogo VIP:", err);
  }
}

/* -------------------------------------------------------------
   MOTOR MAESTRO DEFINITIVO: INYECCIÓN Y SINCRONIZACIÓN VIP
   ------------------------------------------------------------- */
async function inyectarFooterLuxuryVarius() {
  const anclaFooter = document.getElementById("footerDinamicoVarius");
  const modalBadgesContainer = document.getElementById("modalBadgesContainer");

  if (!anclaFooter && !modalBadgesContainer) return;

  let htmlBadgesDinamicos = "";

  const obtenerIconoPorNombre = (nombre) => {
    const n = (nombre || "").toLowerCase();
    if (n.includes("capilar") || n.includes("cabello") || n.includes("bolt"))
      return "fa-bolt text-amber-400";
    if (n.includes("skin") || n.includes("piel") || n.includes("droplet"))
      return "fa-droplet text-sky-400";
    if (
      n.includes("maquillaje") ||
      n.includes("cosmetico") ||
      n.includes("sparkles")
    )
      return "fa-sparkles text-purple-400";
    if (
      n.includes("tecnologia") ||
      n.includes("electron") ||
      n.includes("laptop")
    )
      return "fa-laptop text-indigo-400";
    if (n.includes("bucal") || n.includes("diente") || n.includes("tooth"))
      return "fa-tooth text-teal-400";
    return "fa-tag text-slate-400";
  };

  try {
    const categoryRef = collection(db, "category");
    const snapCategories = await getDocs(categoryRef);

    htmlBadgesDinamicos += `
      <button type="button" data-interes="Todos"
        class="btn-interes-varius flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600/20 border border-purple-500/50 text-purple-300 text-[10px] font-bold transition-all cursor-pointer flex-shrink-0">
        <i class="fa-solid fa-globe text-[9px] text-purple-400"></i> Todos
      </button>
    `;

    snapCategories.forEach((docSnap) => {
      const catData = docSnap.data();
      const catName = catData.name ? catData.name.trim() : "";
      const catColor = catData.color || "#ec4899";
      const isActive = catData.active !== false;

      if (isActive && catName && catName.toLowerCase() !== "todos") {
        const iconoClase = obtenerIconoPorNombre(catName);
        htmlBadgesDinamicos += `
          <div data-interes="${catName}"
            data-color-cat="${catColor}"
            class="btn-interes-varius flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/60 border border-slate-800 text-[10px] font-bold text-slate-400 hover:text-slate-200 hover:border-slate-700 transition-all cursor-pointer select-none flex-shrink-0">
            <i class="fa-solid ${iconoClase} text-[9px]" style="color: ${catColor};"></i> ${catName}
          </div>
        `;
      }
    });
  } catch (firestoreError) {
    console.error(
      "❌ [Error Crítico cargando categorías dinámicas]:",
      firestoreError,
    );
  }

  if (anclaFooter && !document.getElementById("footerLuxuryVariusReal")) {
    anclaFooter.innerHTML = `
      <footer id="footerLuxuryVariusReal" class="bg-gradient-to-b from-slate-900 to-slate-950 px-6 py-10 md:py-14 mt-16 font-sans relative overflow-hidden border-t border-slate-800 w-full">
        <div class="max-w-5xl mx-auto flex flex-col lg:flex-row items-center justify-between gap-8 relative z-10">
          <div class="text-center lg:text-left space-y-1.5 max-w-md">
            <div class="flex items-center justify-center lg:justify-start gap-2">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              <span class="text-[9px] font-black tracking-widest text-purple-400 uppercase">Beneficios Exclusivos</span>
            </div>
            <h3 class="text-base md:text-lg font-black tracking-tight text-white uppercase">Únete a nuestra Audiencia VIP</h3>
            <p class="text-[11px] text-slate-400 font-medium leading-relaxed">
              Sé el primero en recibir propuestas a medida, liquidaciones de inventario y tarifas preferenciales directo en tu bandeja o WhatsApp.
            </p>
          </div>
          <div class="w-full lg:w-auto flex flex-col gap-4">
            <div class="flex flex-wrap items-center justify-center lg:justify-start gap-2 select-none">
                ${htmlBadgesDinamicos}
            </div>
            <form id="formCapturaLeadsPublico" onsubmit="window.procesarSuscripcionPublicaModal(event)" class="w-full flex flex-col sm:flex-row gap-3 items-stretch sm:items-center bg-slate-900/60 p-4 sm:p-2 rounded-[2rem] border border-slate-800 shadow-inner">
              <div class="relative flex-1 sm:w-64">
                <input type="email" id="emailModalLeadInput" required placeholder="Escribe tu correo electrónico..." autocomplete="off"
                  class="w-full pl-4 pr-4 py-3 bg-slate-950/80 border border-slate-800 rounded-2xl font-semibold text-[11px] text-white tracking-wide placeholder-slate-500 outline-none focus:border-purple-500">
              </div>
              <div class="relative flex-1 sm:w-52">
                <input type="tel" id="telefonoModalLeadInput" required placeholder="Teléfono (Ej: 0412...)" autocomplete="off"
                  oninput="window.filtrarSoloNumerosEnCaliente(this)" inputmode="numeric" pattern="[0-9]*"
                  class="w-full pl-4 pr-4 py-3 bg-slate-950/80 border border-slate-800 rounded-2xl font-black text-[11px] text-white tracking-wide placeholder-slate-500 outline-none focus:border-purple-500">
              </div>
              <div class="flex items-center gap-2.5 flex-shrink-0">
                <button type="submit" id="btnSubmitLeadPublico"
                  class="h-11 sm:h-12 px-6 bg-emerald-500 hover:bg-emerald-600 text-white font-black text-[10px] uppercase tracking-widest rounded-2xl shadow-lg transition-all cursor-pointer flex items-center gap-2">
                  <span>Suscribirme</span>
                </button>
              </div>
            </form>
            <div class="text-center lg:text-left pt-2">
              <div class="flex flex-col items-center justify-center lg:items-start gap-1 pt-1.5 w-full">
                <a href="javascript:void(0);"
                  onclick="window.enviarSuscripcionWhatsApp()"
                  class="flex flex-row items-center gap-2 text-[10px] font-bold text-slate-400 hover:text-emerald-400 transition-all uppercase tracking-wider group no-underline cursor-pointer">
                  <svg class="w-4 h-4 fill-current text-emerald-500 group-hover:text-emerald-400 transition-all duration-300 flex-shrink-0" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.713-1.455L0 24zm6.59-4.846c1.66.986 3.296 1.488 5.275 1.489 5.372 0 9.743-4.331 9.746-9.655.002-2.58-1.002-5.004-2.827-6.83-1.825-1.826-4.25-2.83-6.836-2.831-5.378 0-9.752 4.332-9.756 9.656-.001 1.914.501 3.784 1.457 5.43l-.993 3.626 3.734-.99zM17.41 14.8c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.501-.669-.51l-.57-.011c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                  </svg>
                  <span>¿Prefieres suscribirte directo por WhatsApp? <span class="underline decoration-dotted text-emerald-400 group-hover:text-emerald-300 font-bold">[Toca aquí]</span></span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </footer>
    `;
  }

  if (modalBadgesContainer) {
    modalBadgesContainer.className =
      "flex flex-wrap items-center justify-center gap-2 mb-5 py-1 w-full";
    modalBadgesContainer.innerHTML = htmlBadgesDinamicos;
  }
}

window.toggleModalSuscripcionVIP = async function (abrir) {
  const modal = document.getElementById("modalSuscripcionVIP");
  if (!modal) return;
  if (abrir) {
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    await inyectarFooterLuxuryVarius();
  } else {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
  }
};

window.filtrarSoloNumerosEnCaliente = function (input) {
  if (input) {
    input.value = input.value.replace(/[^0-9]/g, "");
  }
};

window.addEventListener("DOMContentLoaded", init);

document.addEventListener("click", function (event) {
  const botonActivo = event.target.closest(".btn-interes-varius");
  if (!botonActivo) return;

  event.preventDefault();
  const categoriaSeleccionada = botonActivo.getAttribute("data-interes").trim();
  const esTodos = categoriaSeleccionada.toLowerCase() === "todos";

  if (esTodos) {
    const estaActivoTodos = botonActivo.classList.contains("active-todos");
    document.querySelectorAll(".btn-interes-varius").forEach((btn) => {
      const btnCat = btn.getAttribute("data-interes");
      const btnColor = btn.getAttribute("data-color-cat") || "#ec4899";
      if (estaActivoTodos) {
        btn.classList.remove("active-todos", "active-tag");
        btn.style.background = "rgba(2, 6, 23, 0.6)";
        btn.style.borderColor = "#1e293b";
        btn.style.color = "#94a3b8";
        btn.style.boxShadow = "none";
      } else {
        if (btnCat.toLowerCase() === "todos") {
          btn.classList.add("active-todos");
          btn.style.background =
            "linear-gradient(135deg, rgba(236, 72, 153, 0.3), rgba(168, 85, 247, 0.4))";
          btn.style.borderColor = "rgba(236, 72, 153, 0.6)";
          btn.style.color = "#fbcfe8";
          btn.style.boxShadow = "0 4px 15px rgba(236, 72, 153, 0.2)";
        } else {
          btn.classList.add("active-tag");
          btn.style.background = `linear-gradient(135deg, ${btnColor}33, ${btnColor}66)`;
          btn.style.borderColor = btnColor;
          btn.style.color = "#ffffff";
          btn.style.boxShadow = `0 4px 15px ${btnColor}40`;
        }
      }
    });
  } else {
    const colorPersonalizado =
      botonActivo.getAttribute("data-color-cat") || "#ec4899";
    const yaEstaActivo = botonActivo.classList.contains("active-tag");
    if (yaEstaActivo) {
      botonActivo.classList.remove("active-tag");
      botonActivo.style.background = "rgba(2, 6, 23, 0.6)";
      botonActivo.style.borderColor = "#1e293b";
      botonActivo.style.color = "#94a3b8";
      botonActivo.style.boxShadow = "none";
    } else {
      botonActivo.classList.add("active-tag");
      botonActivo.style.background = `linear-gradient(135deg, ${colorPersonalizado}33, ${colorPersonalizado}66)`;
      botonActivo.style.borderColor = colorPersonalizado;
      botonActivo.style.color = "#ffffff";
      botonActivo.style.boxShadow = `0 4px 15px ${colorPersonalizado}40`;
    }
  }
});

function desplegarPantallaCaducidadVIP(titulo, mensaje) {
  const contenedorVIP = document.getElementById("contenedorCatalogoVIP");
  if (!contenedorVIP) return;

  contenedorVIP.innerHTML = `
        <div class="bg-slate-950 rounded-[2.5rem] p-8 md:p-10 text-center border border-slate-900 shadow-2xl relative overflow-hidden w-[92%] max-w-xl mx-auto my-12 animate-in fade-in zoom-in-95 duration-300 subpixel-antialiased">
            <div class="absolute -left-10 -bottom-10 w-40 h-40 bg-rose-500/5 rounded-full blur-3xl pointer-events-none"></div>

            <div class="w-16 h-16 bg-rose-500/10 text-rose-500 rounded-full flex items-center justify-center text-2xl mx-auto mb-6 border border-rose-500/20 shadow-inner">
                <i class="fa-solid fa-triangle-exclamation"></i>
            </div>

            <h1 class="text-sm md:text-base font-black uppercase tracking-widest text-rose-400 font-sans">${titulo}</h1>

            <p class="text-slate-400 font-medium text-[11px] leading-relaxed mt-4 normal-case font-sans border-t border-slate-900 pt-4 px-2">
                ${mensaje}
            </p>

            <div class="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 w-full px-2">

                <a href="${window.location.protocol}//${window.location.host}${window.location.pathname}"
                   class="w-full sm:flex-1 inline-flex h-10 px-5 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-[9px] uppercase tracking-widest rounded-xl transition-all active:scale-95 items-center justify-center border border-indigo-500 shadow-[0_4px_20px_rgba(79,70,229,0.2)] no-underline">
                    <i class="fa-solid fa-store mr-2 text-[10px]"></i>
                    Ver Catálogo Público
                </a>

                <a href="mailto:soporte@variusonline.com"
                   class="w-full sm:flex-1 inline-flex h-10 px-5 bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold text-[9px] uppercase tracking-widest rounded-xl transition-all active:scale-95 items-center justify-center border border-slate-800 shadow-md no-underline">
                    <i class="fa-solid fa-headset mr-2 text-[10px]"></i>
                    Contactar Asesor
                </a>

            </div>
        </div>
    `;
}

window.confirmarPedidoVIPWhatsApp = async function () {
  console.log("🟢 [VIP STEP 1] Entró a confirmarPedidoVIPWhatsApp", {
    tieneActivo: Boolean(window.datosCatalogoVipActivo),
    tienePropuesta: Boolean(window.datosPropuestaActualVIP),
    idUrl: new URLSearchParams(window.location.search).get("id"),
  });

  const catalogoActivo =
    typeof window.datosCatalogoVipActivo !== "undefined" &&
    window.datosCatalogoVipActivo
      ? window.datosCatalogoVipActivo
      : window.datosPropuestaActualVIP || null;

  if (!catalogoActivo) {
    alert("⚠️ Error en pits: No se han cargado los datos del catálogo activo.");
    return;
  }

  const TELEFONO_RESPALDO_EMPRESA = "584125035325";

  const _normalizarTelefonoWA = (rawTel = "", codigoPaisDefecto = "58") => {
    let digitos = String(rawTel || "").replace(/\D+/g, "");
    if (!digitos) return "";

    if (digitos.startsWith("0") && digitos.length === 11) {
      digitos = `${codigoPaisDefecto}${digitos.slice(1)}`;
    } else if (digitos.length === 10) {
      digitos = `${codigoPaisDefecto}${digitos}`;
    }

    return digitos;
  };

  const _extraerTelefonoDeObjeto = (obj = {}) => {
    if (!obj || typeof obj !== "object") return "";
    const candidatos = [
      obj.telefonoEmisor,
      obj.whatsappEncargado,
      obj.telefonoUsuario,
      obj.telefonoOperador,
      obj.creadoPorTelefono,
      obj.usuarioTelefono,
      obj.phone,
    ];
    for (const val of candidatos) {
      const normalizado = _normalizarTelefonoWA(val);
      if (normalizado) return normalizado;
    }
    return "";
  };

  const cliente = String(
    catalogoActivo.clienteDestino || catalogoActivo.cliente || "CLIENTE VIP",
  ).toUpperCase();

  const campana = String(
    catalogoActivo.tituloCatalogo ||
      catalogoActivo.titulo ||
      "PROPUESTA COMERCIAL",
  ).toUpperCase();

  const totalFinal = Number(
    catalogoActivo.totalFinalCalculated ?? catalogoActivo.total ?? 0,
  );

  let telefonoDestino = _extraerTelefonoDeObjeto(catalogoActivo);

  // 1. Incrementar contador de aceptaciones en catalogos_medida (y recuperar teléfono si hace falta)
  try {
    const paramsUrl = new URLSearchParams(window.location.search);
    const idCatalogoRaw = String(
      catalogoActivo.id ||
        catalogoActivo.slug ||
        catalogoActivo.idEnlaceCorto ||
        catalogoActivo.idLink ||
        paramsUrl.get("id") ||
        "",
    )
      .trim()
      .toLowerCase();

    if (idCatalogoRaw && db) {
      const refCatalogo = doc(db, "catalogos_medida", idCatalogoRaw);

      if (!telefonoDestino) {
        const snapDoc = await getDoc(refCatalogo);
        if (snapDoc.exists()) {
          telefonoDestino = _extraerTelefonoDeObjeto(snapDoc.data() || {});
        }
      }

      console.log("🟡 [VIP STEP 2] Actualizando catalogos_medida", {
        idCatalogoRaw,
        telefonoDestino,
      });

      await updateDoc(refCatalogo, {
        aceptacionesCount: increment(1),
        ultimaAceptacion: serverTimestamp(),
      });

      console.log("🟢 [VIP STEP 3] updateDoc OK -> aceptacionesCount +1", {
        idCatalogoRaw,
      });
    }
  } catch (errContador) {
    console.warn(
      "⚠️ [VariUs VIP]: No se pudo actualizar el contador de aceptaciones:",
      errContador,
    );
  }

  // 2. Armar mensaje y abrir contacto vía wa.me hacia el usuario encargado (o respaldo)
  let textoCrudo = `*👑 VARIUS — ONLINE *\n`;
  textoCrudo += `*⚡ PROPUESTA CORPORATIVA ACEPTADA*\n\n`;
  textoCrudo += `----------------------------------------------\n`;
  textoCrudo += `*🏢 CLIENTE:* ${cliente}\n`;
  textoCrudo += `*💼 CAMPAÑA:* ${campana}\n`;
  textoCrudo += `----------------------------------------------\n\n`;

  if (
    catalogoActivo.itemsProcesados &&
    Array.isArray(catalogoActivo.itemsProcesados)
  ) {
    textoCrudo += `*📦 DESGLOSE DE SOLICITUD:*\n`;

    catalogoActivo.itemsProcesados.forEach((p, index) => {
      const nombreArticulo = String(
        p.nombre || p.titulo || p.name || "Hardware Varius",
      ).toUpperCase();
      const cantidad = Number(p.cantidad || 1);
      const precioOriginal = Number(p.precioOriginal || p.precio || 0);
      const descuento = Number(p.descuento || 0);

      const factorDescuento = descuento / 100;
      const precioConDesc = precioOriginal * (1 - factorDescuento);
      const subtotal = precioConDesc * cantidad;

      textoCrudo += `${index + 1}. *${nombreArticulo}*\n`;
      textoCrudo += `    🔹 Cantidad: ${cantidad} und.\n`;
      if (descuento > 0) {
        textoCrudo += `    🔹 Tarifa VIP: $${precioConDesc.toFixed(2)} (-${descuento}% OFF)\n`;
      } else {
        textoCrudo += `    🔹 Tarifa: $${precioConDesc.toFixed(2)}\n`;
      }
      textoCrudo += `    🔹 Subtotal: $${subtotal.toFixed(2)}\n\n`;
    });

    textoCrudo += `----------------------------------------------\n`;
  }

  textoCrudo += `*💰 INVERSIÓN TOTAL COTIZADA: $ ${totalFinal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}*\n`;
  textoCrudo += `----------------------------------------------\n\n`;
  textoCrudo += `📢 _A la espera de los datos de facturación e instrucciones de despacho desde el panel de administración._`;

  const numeroTelefono = telefonoDestino || TELEFONO_RESPALDO_EMPRESA;
  const urlFinal = `https://wa.me/${numeroTelefono}?text=${encodeURIComponent(textoCrudo)}`;

  console.log("🚀 [VIP STEP 4] URL wa.me lista", {
    numeroTelefono,
    urlFinal,
  });

  const nuevaPestana = window.open(urlFinal, "_blank");
  if (
    !nuevaPestana ||
    nuevaPestana.closed ||
    typeof nuevaPestana.closed === "undefined"
  ) {
    window.location.href = urlFinal;
  }
};

window.procesarSuscripcionPublicaModal = async function (event) {
  if (event) event.preventDefault();
  const inputEmail = document.getElementById("emailModalLeadInput");
  const inputTelefono = document.getElementById("telefonoModalLeadInput");
  const btnSubmit = document.getElementById("btnSubmitLeadPublico");

  if (
    !inputEmail ||
    !inputEmail.value ||
    !inputTelefono ||
    !inputTelefono.value
  ) {
    mostrarNotificacionVIP(
      "Por favor completa todos los campos del formulario, colega.",
      "warning",
    );
    return;
  }

  const emailLimpio = inputEmail.value.trim().toLowerCase();
  const telefonoRaw = inputTelefono.value.trim();
  let telefonoLimpio = telefonoRaw.replace(/\s+/g, "").replace(/[^0-9]/g, "");

  if (telefonoLimpio.startsWith("04")) {
    telefonoLimpio = "58" + telefonoLimpio.substring(1);
  } else if (telefonoLimpio.startsWith("4")) {
    telefonoLimpio = "58" + telefonoLimpio;
  }

  if (btnSubmit) {
    btnSubmit.disabled = true;
    btnSubmit.innerHTML = `<i class="fa-solid fa-circle-notch animate-spin text-[9px]"></i> <span>Procesando...</span>`;
  }

  try {
    const suscripcionesRef = collection(db, "suscripciones");
    await addDoc(suscripcionesRef, {
      edad: null,
      email: emailLimpio,
      fechaSuscripcion: serverTimestamp(),
      grupo: "GENERAL",
      intereses: ["GENERAL"],
      nombre: emailLimpio.split("@")[0].toUpperCase(),
      origen: "MODAL_VIP",
      region: "Distrito Capital",
      status: "ACTIVO",
      telefono: telefonoLimpio,
    });

    mostrarNotificacionVIP(
      "¡Te has unido con éxito a la audiencia VIP de Varius Online!",
      "success",
    );
    if (inputEmail) inputEmail.value = "";
    if (inputTelefono) inputTelefono.value = "";

    setTimeout(() => {
      if (typeof window.toggleModalSuscripcionVIP === "function") {
        window.toggleModalSuscripcionVIP(false);
      }
    }, 2800);
  } catch (error) {
    console.error("❌ Error registrando suscriptor:", error);
    mostrarNotificacionVIP(
      "Ocurrió un error en pits. Inténtalo de nuevo.",
      "error",
    );
  } finally {
    if (btnSubmit) {
      btnSubmit.disabled = false;
      btnSubmit.innerHTML = `<span>Suscribirme</span>`;
    }
  }
};

function mostrarNotificacionVIP(mensaje, tipo = "success") {
  const modalFormContainer =
    document.querySelector("#modalSuscripcionVIP form") ||
    document.getElementById("modalSuscripcionVIP");
  if (!modalFormContainer) return;

  let alertaEl = document.getElementById("alertaEsteticaVIP");
  if (!alertaEl) {
    alertaEl = document.createElement("div");
    alertaEl.id = "alertaEsteticaVIP";
    alertaEl.className =
      "mb-4 transition-all duration-300 animate-in fade-in zoom-in-95";
    modalFormContainer.prepend(alertaEl);
  }

  let bgClasses = "bg-emerald-500/10 border-emerald-500/30 text-emerald-300";
  let icono = '<i class="fa-solid fa-circle-check text-emerald-400"></i>';

  if (tipo === "warning") {
    bgClasses = "bg-amber-500/10 border-amber-500/30 text-amber-300";
    icono = '<i class="fa-solid fa-triangle-exclamation text-amber-400"></i>';
  } else if (tipo === "error") {
    bgClasses = "bg-rose-500/10 border-rose-500/30 text-rose-300";
    icono = '<i class="fa-solid fa-circle-xmark text-rose-400"></i>';
  }

  alertaEl.innerHTML = `
    <div class="flex items-center gap-2.5 p-3 rounded-2xl border ${bgClasses} text-[11px] font-bold shadow-lg backdrop-blur-md">
      <span class="text-sm">${icono}</span>
      <span class="flex-1">${mensaje}</span>
    </div>
  `;
}

window.enviarSuscripcionWhatsApp = function () {
  let textoCrudo = `✨✨✨ *HOLA VARIUS ONLINE* ✨✨✨\n\n`;
  textoCrudo += `Necesito unirme a la Audiencia VIP para recibir catálogos y ofertas exclusivas 🚀`;
  const numeroTelefono = "584125035325";
  const urlFinal = `https://api.whatsapp.com/send?phone=${numeroTelefono}&text=${encodeURIComponent(textoCrudo)}`;
  window.open(urlFinal, "_blank");
};
export async function registrarVisitaProducto(productoId) {
  if (!productoId) return;

  try {
    // Apuntamos directamente a la colección "product" confirmada en tu base de datos
    const productRef = doc(db, "product", productoId);

    await updateDoc(productRef, {
      vistasCount: increment(1),
      ultimaVista: serverTimestamp(),
    });

    console.log(
      `👁️ Visita registrada correctamente para el producto ID: ${productoId}`,
    );
  } catch (error) {
    console.error(
      "❌ Error al registrar la visualización del producto:",
      error,
    );
  }
}
