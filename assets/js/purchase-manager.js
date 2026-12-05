import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-app.js";
import {
  getAuth,
  signInAnonymously,
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js"; // <--- ¡AQUÍ ESTABA EL DETALLE, FALTABA ESTA IMPORTACIÓN!
import {
  addDoc,
  collection,
  connectFirestoreEmulator,
  doc,
  getDocs,
  getFirestore,
  increment,
  serverTimestamp,
  updateDoc,
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";
import {
  connectStorageEmulator,
  getDownloadURL,
  getStorage,
  ref,
  uploadBytes,
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-storage.js";
import { firebaseConfig } from "./firebase-config.js";

// 1. Inicialización en orden estricto
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const storage = getStorage(app);
const auth = getAuth(app); // Instancia de Auth

// Autenticación silenciosa para cumplir con las reglas de Storage en producción
signInAnonymously(auth)
  .then(() => {
    console.log("🔒 [VARIUS COMPRAS] Sesión anónima activa para Storage.");
  })
  .catch((error) => {
    console.error("❌ Error en autenticación anónima:", error);
  });

// ==========================================
// CONTROL DE ENTORNO UNIFICADO
// ==========================================
const USAR_EMULADOR = false;

if (location.hostname === "127.0.0.1" || location.hostname === "localhost") {
  if (USAR_EMULADOR) {
    connectFirestoreEmulator(db, "127.0.0.1", 8080);
    connectStorageEmulator(storage, "127.0.0.1", 9399);
    console.log(
      "🔗 [VARIUS] Conectado a Emuladores locales (Firestore 8080 / Storage 9399)",
    );
  } else {
    console.log(
      "☁️ [VARIUS] Conectado a Firestore y Storage de PRODUCCIÓN (Nube Real)",
    );
  }
}

let inventoryData = [];
let cart = [];
let uploadedImageUrl = "";

// Referencias DOM
const productSelector = document.getElementById("product-selector");
const purchaseList = document.getElementById("purchase-list");
const grandTotalDisplay = document.getElementById("grand-total");
const modal = document.getElementById("quick-product-modal");
const quickForm = document.getElementById("quick-product-form");

const previewContainer = document.getElementById("image-preview-container");
const previewImg = document.getElementById("image-preview");
const btnRemovePhoto = document.getElementById("btn-remove-photo");
const uploadLabel = document.getElementById("upload-label");

// --- Lógica de Inventario y Carrito ---

async function loadProducts() {
  const querySnapshot = await getDocs(collection(db, "product"));
  // Almacenamos los datos en nuestro array local
  inventoryData = querySnapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));

  // --- ORDEN ALFABÉTICO PARA EL SELECTOR ---
  inventoryData.sort((a, b) => a.name.localeCompare(b.name));

  // Limpiamos y llenamos el selector
  productSelector.innerHTML =
    '<option value="">Seleccionar Producto...</option>';
  inventoryData.forEach((product) => {
    const option = document.createElement("option");
    option.value = product.id;
    option.textContent = product.name;
    productSelector.appendChild(option);
  });
}

productSelector.addEventListener("change", (e) => {
  const product = inventoryData.find((p) => p.id === e.target.value);
  if (product) addToCart(product);
  e.target.value = "";
});

function addToCart(product) {
  const existing = cart.find((item) => item.id === product.id);
  if (existing) {
    existing.cantidad++;
  } else {
    const precioVentaRef = Number(product.price) || 0;
    const precioCompraInicial =
      product.precio_compra !== undefined
        ? Number(product.precio_compra) || 0
        : precioVentaRef;

    cart.push({
      id: product.id,
      nombre: product.name || product.nombre,
      sku: product.sku,
      imagen: product.imageUrls ? product.imageUrls[0] : product.imagen || "",
      precio_venta_ref: precioVentaRef,
      precio_compra: precioCompraInicial,
      cantidad: product.cantidad_desde_modal || 1,
      stock_actual: product.stock !== undefined ? product.stock : 0,
      incomplety: product.incomplety || false,
    });
  }
  renderCart();
}

window.updateCompraPrice = (index, nuevoValor) => {
  if (!cart[index]) return;
  const parsed = parseFloat(nuevoValor);
  cart[index].precio_compra = !isNaN(parsed) && parsed >= 0 ? parsed : 0;

  let total = 0;
  cart.forEach((item) => {
    total += item.precio_compra * item.cantidad;
  });
  grandTotalDisplay.innerHTML = `<span class="font-[900] text-2xl text-emerald-600 tracking-tighter tabular-nums">$${total.toLocaleString("es-VE", { minimumFractionDigits: 2 })}</span>`;

  const row = document.getElementById(`purchase-item-${index}`);
  if (row) {
    const badge = row.querySelector(".ganancia-badge");
    if (badge) {
      const { porcentajeGanancia } = calcularMetricasGanancia(
        cart[index].precio_venta_ref,
        cart[index].precio_compra,
      );
      const esPositiva = porcentajeGanancia >= 0;
      badge.className = `ganancia-badge px-2.5 py-0.5 text-[10px] font-black rounded-lg border uppercase tracking-wider inline-flex items-center gap-1 ${
        esPositiva
          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
          : "bg-rose-50 text-rose-700 border-rose-200"
      }`;
      badge.innerHTML = `<i class="fa-solid fa-percent text-[9px]"></i>Ganancia: ${porcentajeGanancia.toFixed(2)}%`;
    }
  }

  validarEstadoBoton();
};

async function loadCategories() {
  const categorySelector = document.getElementById("new-category");
  if (!categorySelector) return;

  try {
    const querySnapshot = await getDocs(collection(db, "category"));
    let html = '<option value="">Seleccionar...</option>';
    querySnapshot.forEach((doc) => {
      const cat = doc.data();
      const nombreCategoria = cat.name || cat.nombre || doc.id;
      html += `<option value="${nombreCategoria}">${nombreCategoria}</option>`;
    });
    categorySelector.innerHTML = html;
  } catch (e) {
    console.error("Error cargando categorías:", e);
  }
}

// --- Función para la Generación Automática del SKU según la Categoría ---
window.actualizarSKU = function () {
  const select = document.getElementById("new-category");
  let cat = select?.value?.trim() || "";

  const skuInput = document.getElementById("new-sku");
  if (!skuInput) return;

  if (!cat) {
    skuInput.value = "";
    return;
  }

  // Genera el prefijo de 3 letras normalizado
  let prefix = cat
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase()
    .slice(0, 3);
  if (prefix.length < 3) prefix = (prefix + "XXX").slice(0, 3);

  const num = Math.floor(100000 + Math.random() * 900000);
  const sufijo = Math.random().toString(36).substring(2, 6).toUpperCase();

  skuInput.value = `${prefix}-${num}${sufijo}`;
};

function renderCart() {
  cart.sort((a, b) => a.nombre.localeCompare(b.nombre));
  purchaseList.innerHTML = "";
  let total = 0;

  cart.forEach((item, index) => {
    const compraActual = Number(item.precio_compra) || 0;
    const ventaRef = Number(item.precio_venta_ref) || 0;
    const { porcentajeGanancia } = calcularMetricasGanancia(
      ventaRef,
      compraActual,
    );
    const esGananciaPositiva = porcentajeGanancia >= 0;

    total += compraActual * item.cantidad;

    // --- Badge de Pendiente ---
    const incompletyBadge = item.incomplety
      ? `<span class="px-2.5 py-0.5 bg-amber-500/10 text-amber-600 text-[8px] font-black rounded-lg border border-amber-200 uppercase tracking-wider inline-flex items-center gap-1">
                <i class="fa-solid fa-clock-rotate-left"></i>Pendiente
               </span>`
      : "";

    const currentStock =
      item.stock_actual !== undefined ? item.stock_actual : item.stock || 0;

    // Badge de Stock Estilizado
    const stockBadge = `
            <span class="px-2.5 py-0.5 bg-blue-50 text-blue-600 text-[8px] font-black rounded-lg border border-blue-200 uppercase tracking-wider inline-flex items-center gap-1">
                <i class="fa-solid fa-boxes-stacked"></i>Stock: ${currentStock}
            </span>`;

    // Badge de % de Ganancia
    const gananciaBadge = `
            <span class="ganancia-badge px-2.5 py-0.5 text-[10px] font-black rounded-lg border uppercase tracking-wider inline-flex items-center gap-1 ${
              esGananciaPositiva
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-rose-50 text-rose-700 border-rose-200"
            }">
                <i class="fa-solid fa-percent text-[9px]"></i>Ganancia: ${porcentajeGanancia.toFixed(2)}%
            </span>`;

    // Renderizado con la nueva estética unificada (Idéntica al Inventario)
    purchaseList.innerHTML += `
    <div id="purchase-item-${index}" class="bg-white p-5 rounded-[2rem] border border-slate-200/80 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4 transition-all duration-300 hover:shadow-md">
        <div class="flex items-center gap-4 w-full md:w-auto">
            <div class="w-20 h-20 bg-slate-50 rounded-2xl overflow-hidden border border-slate-200/60 flex-shrink-0 flex items-center justify-center shadow-inner">
                <img src="${item.imagen || "https://via.placeholder.com/150"}" class="w-full h-full object-cover">
            </div>
            <div class="flex-1">
                <div class="flex items-center flex-wrap gap-2 mb-1">
                    <h4 class="text-base font-black text-slate-800 tracking-tight">${item.nombre}</h4>
                    ${incompletyBadge}
                    ${stockBadge}
                    ${gananciaBadge}
                </div>
                <p class="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider mb-2">SKU: ${item.sku || "N/A"} · Venta Ref: $${ventaRef.toLocaleString("es-VE", { minimumFractionDigits: 2 })}</p>
                <div class="flex items-center gap-2">
                    <label class="text-[10px] font-black text-slate-500 uppercase tracking-wider">Precio Compra:</label>
                    <input
                        type="number"
                        step="0.01"
                        min="0"
                        value="${compraActual}"
                        oninput="window.updateCompraPrice(${index}, this.value)"
                        class="w-28 bg-slate-50 border border-slate-200 focus:border-emerald-500 rounded-xl px-3 py-1.5 text-xs font-black text-emerald-700 tabular-nums outline-none transition-all"
                    />
                </div>
            </div>
        </div>

        <div class="flex items-center justify-between md:justify-end gap-4 w-full md:w-auto pt-3 md:pt-0 border-t md:border-t-0 border-slate-100">
            <!-- Selector de Cantidad Estilizado -->
            <div class="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-2xl border border-slate-200/60 shadow-inner">
                 <button onclick="changeQty(${index}, -1)" class="w-9 h-9 bg-white hover:bg-purple-500 hover:text-white text-slate-700 rounded-xl flex items-center justify-center transition-all shadow-sm active:scale-90 font-bold" title="Disminuir">
                    <i class="fa-solid fa-minus text-xs"></i>
                 </button>
                 <span class="w-9 text-center text-xs font-black text-slate-800 font-mono">${item.cantidad}</span>
                 <button onclick="changeQty(${index}, 1)" class="w-9 h-9 bg-white hover:bg-purple-500 hover:text-white text-slate-700 rounded-2xl flex items-center justify-center transition-all shadow-sm active:scale-90 font-bold" title="Aumentar">
                    <i class="fa-solid fa-plus text-xs"></i>
                </button>
            </div>

            <!-- Botón Eliminar Estilizado -->
            <button onclick="removeItem(${index})" class="w-11 h-11 bg-rose-50 text-rose-500 hover:bg-rose-500 hover:text-white rounded-2xl flex items-center justify-center transition-all shadow-sm border border-rose-100 active:scale-90" title="Eliminar ítem">
                <i class="fa-solid fa-trash-can text-sm"></i>
            </button>
        </div>
    </div>`;
  });

  grandTotalDisplay.innerHTML = `<span class="font-[900] text-2xl text-emerald-600 tracking-tighter tabular-nums">$${total.toLocaleString("es-VE", { minimumFractionDigits: 2 })}</span>`;
  validarEstadoBoton();
}

// --- Lógica Multimedia (Escáner y Fotos) ---

window.startScanner = () => {
  const reader = document.getElementById("reader");
  reader.classList.remove("hidden");
  const html5QrCode = new Html5Qrcode("reader");
  html5QrCode.start(
    { facingMode: "environment" },
    { fps: 10, qrbox: 250 },
    (decodedText) => {
      document.getElementById("new-sku").value = decodedText;
      html5QrCode.stop();
      reader.classList.add("hidden");
    },
    (err) => {
      console.warn("Escaneando...");
    },
  );
};

// --- Lógica de Subida con Previsualización ---
// --- Lógica de Subida con Previsualización Blindada ---
document
  .getElementById("image-upload")
  .addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const statusLabel = document.getElementById("upload-status");
    const skeleton = document.getElementById("image-skeleton");
    const pContainer = document.getElementById("image-preview-container");
    const pImg = document.getElementById("image-preview");
    const uLabel = document.getElementById("upload-label");

    statusLabel.innerText = "SUBIENDO...";

    try {
      // 1. Validar contenedores DOM
      if (pContainer) pContainer.classList.remove("hidden");
      if (skeleton) skeleton.classList.remove("hidden");
      if (pImg) pImg.classList.add("opacity-0");
      if (uLabel) uLabel.classList.add("hidden");

      const fileName = `products/${Date.now()}_${file.name.replace(/\s/g, "_")}`;
      const storageRef = ref(storage, fileName);

      const snapshot = await uploadBytes(storageRef, file);
      uploadedImageUrl = await getDownloadURL(snapshot.ref);

      // 2. Activación de la imagen cargada
      if (pImg) {
        pImg.onload = () => {
          if (skeleton) skeleton.classList.add("hidden");
          pImg.classList.remove("opacity-0");
          pImg.classList.add("opacity-100");
        };
        pImg.src = uploadedImageUrl;
      }

      statusLabel.innerText = "¡Producto Listo!";
      statusLabel.style.color = "#059669"; // Esmeralda corporativo
      statusLabel.style.fontWeight = "900";
    } catch (error) {
      console.error("❌ Error detallado al subir imagen a Storage:", error);
      statusLabel.innerText = "Error al Subir";
      statusLabel.style.color = "#DC2626";
      if (pContainer) pContainer.classList.add("hidden");
      if (uLabel) uLabel.classList.remove("hidden");
    }
  });

// --- Función para Quitar la Foto y elegir otra (Blindada) ---
const btnRemovePhotoEl = document.getElementById("btn-remove-photo");
if (btnRemovePhotoEl) {
  btnRemovePhotoEl.addEventListener("click", () => {
    uploadedImageUrl = "";
    const pContainer = document.getElementById("image-preview-container");
    const uLabel = document.getElementById("upload-label");
    const statusLabel = document.getElementById("upload-status");

    if (pContainer) pContainer.classList.add("hidden");
    if (uLabel) uLabel.classList.remove("hidden");

    if (statusLabel) {
      statusLabel.innerText = "Subir Foto de Producto";
      statusLabel.style.color = "#475569";
    }
    const imgUpload = document.getElementById("image-upload");
    if (imgUpload) imgUpload.value = "";
  });
}

// --- Modal y Creación de Productos ---

document.getElementById("btn-quick-create").onclick = () =>
  modal.classList.remove("hidden");
document.getElementById("close-modal").addEventListener("click", () => {
  modal.classList.add("hidden");
  quickForm.reset();
  previewContainer.classList.add("hidden");
  uploadLabel.classList.remove("hidden");
  uploadedImageUrl = ""; // Reset de la variable
  statusLabel.innerText = "SUBIR FOTO";
});
previewContainer.classList.add("hidden");
uploadLabel.classList.remove("hidden");

// --- FUNCIÓN UNIFICADA DE CREACIÓN ---
quickForm.onsubmit = async (e) => {
  e.preventDefault();
  if (!uploadedImageUrl) {
    const uploadLabel = document.getElementById("upload-label");
    uploadLabel.classList.add("border-red-400", "bg-red-50");
    setTimeout(
      () => uploadLabel.classList.remove("border-red-400", "bg-red-50"),
      2000,
    );
    return;
  }
  // Capturamos los valores de los nuevos inputs
  const newPrice = parseFloat(document.getElementById("new-price").value) || 0;
  const newQty = parseInt(document.getElementById("new-qty").value) || 1;
  const vendor =
    document.getElementById("vendor-name").value || "Proveedor Nuevo";

  const newProductData = {
    name: document.getElementById("new-name").value.trim(),
    sku: document.getElementById("new-sku").value.toUpperCase().trim(),
    category: document.getElementById("new-category").value,
    imageUrls: [uploadedImageUrl || ""],
    price: newPrice, // Se guarda en la base de datos
    stock: 0, // Stock inicial
    suppliername: vendor,
    username: "Admin Varius",
    incomplety: true,
    timestamp: serverTimestamp(),
  };

  try {
    const docRef = await addDoc(collection(db, "product"), newProductData);
    mostrarToastActualizame();

    // Enviamos al carrito con la propiedad 'cantidad_desde_modal'
    addToCart({
      id: docRef.id,
      nombre: newProductData.name,
      sku: newProductData.sku,
      imagen: uploadedImageUrl,
      precio_compra: newPrice,
      cantidad_desde_modal: newQty, // <--- Esto soluciona tu problema de cantidad
      stock_actual: 0, // En la DB aún hay 0
      incomplety: true,
    });

    modal.classList.add("hidden");
    quickForm.reset();
    // Limpiar preview de imagen...
  } catch (err) {
    console.error(err);
  }
};

function setControlsDisabled(disabled) {
  const vendorInput = document.getElementById("vendor-name");
  const productSelector = document.getElementById("product-selector");
  const btnNewProduct = document.getElementById("btn-quick-create"); // ID correcto
  const btnFinalizar = document.getElementById("btn-submit-purchase");

  // Bloqueamos/Desbloqueamos inputs y selector
  vendorInput.disabled = disabled;
  productSelector.disabled = disabled;

  if (disabled) {
    // Estilo visual de bloqueo para el botón finalizar
    btnFinalizar.disabled = true;
    btnFinalizar.style.opacity = "0.5";
    btnFinalizar.style.cursor = "not-allowed";

    // Bloqueo del botón "Crear Nuevo Producto"
    if (btnNewProduct) {
      btnNewProduct.disabled = true;
      btnNewProduct.style.pointerEvents = "none";
      btnNewProduct.style.opacity = "0.5";
    }
  } else {
    // Al rehabilitar, la validación normal decide el estado del botón finalizar
    validarEstadoBoton();

    if (btnNewProduct) {
      btnNewProduct.disabled = false;
      btnNewProduct.style.pointerEvents = "auto";
      btnNewProduct.style.opacity = "1";
    }
  }
}

function mostrarToastActualizame() {
  // Buscamos el formulario o el modal para insertar la alerta dentro de él
  const modalForm = document.getElementById("quick-product-form");
  if (!modalForm) return;

  // Eliminamos alertas previas si ya existían para evitar duplicados
  const alertaExistente = document.getElementById("toast-actualizame-modal");
  if (alertaExistente) alertaExistente.remove();

  const toast = document.createElement("div");
  toast.id = "toast-actualizame-modal";
  toast.className =
    "bg-amber-500/10 border border-amber-500/30 text-amber-700 p-4 rounded-2xl flex items-center gap-3 animate-fade-in my-3";
  toast.innerHTML = `
    <div class="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
      <i class="fa-solid fa-triangle-exclamation text-xs animate-pulse"></i>
    </div>
    <div>
      <p class="text-[10px] font-black uppercase tracking-wider">¡Atención requerida!</p>
      <p class="text-[10px] font-bold opacity-80">Actualízame: Producto creado con stock pendiente.</p>
    </div>
  `;

  // Insertamos la alerta al inicio del formulario dentro del modal
  modalForm.prepend(toast);

  // Auto-eliminación tras unos segundos
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transition = "opacity 0.5s ease";
    setTimeout(() => toast.remove(), 500);
  }, 4000);
}

const vendorInput = document.getElementById("vendor-name");

if (vendorInput) {
  vendorInput.addEventListener("blur", (e) => {
    const value = e.target.value;
    // Convierte: "juan perez" -> "Juan Perez"
    e.target.value = value
      .toLowerCase()
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  });
}

document.getElementById("new-name").addEventListener("blur", (e) => {
  e.target.value = e.target.value
    .toLowerCase()
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
});

function validarFormularioCompra() {
  const btnFinalizar = document.getElementById("btn-submit-purchase");
  const vendor = document.getElementById("vendor-name")?.value.trim() || "";
  const isCartValid = cart.length > 0;
  const isVendorValid = vendor.length >= 3;

  if (!btnFinalizar) return;

  if (isCartValid && isVendorValid) {
    btnFinalizar.disabled = false;
    btnFinalizar.style.opacity = "1";
    btnFinalizar.style.cursor = "pointer";
    btnFinalizar.classList.remove("opacity-50", "cursor-not-allowed");
    btnFinalizar.classList.add("shadow-[#99D9C9]/30");
  } else {
    btnFinalizar.disabled = true;
    btnFinalizar.style.opacity = "0.5";
    btnFinalizar.style.cursor = "not-allowed";
    btnFinalizar.classList.add("opacity-50", "cursor-not-allowed");
    btnFinalizar.classList.remove("shadow-[#99D9C9]/30");
  }
}

function validarEstadoBoton() {
  validarFormularioCompra();
}

const vendorInputEl = document.getElementById("vendor-name");
if (vendorInputEl) {
  vendorInputEl.addEventListener("input", validarEstadoBoton);
}

let isSavingPurchase = false;

// Finalizar Compra e Incremento de Stock
document
  .getElementById("btn-submit-purchase")
  .addEventListener("click", async () => {
    if (isSavingPurchase) return;

    // 1. Validaciones iniciales
    if (cart.length === 0) return alert("El Carrito está Vacio.");
    const vendor = document.getElementById("vendor-name").value.trim();
    if (!vendor) return alert("Por favor, indica el nombre del proveedor.");

    isSavingPurchase = true;
    setControlsDisabled(true);

    try {
      // 2. Crear el registro en la colección 'compras'
      // Guardamos una "foto" de la compra con precio de compra, referencia y % de ganancia
      const productosFormateados = cart.map((item) => {
        const precioCompra = Number(item.precio_compra) || 0;
        const precioVentaRef = Number(item.precio_venta_ref) || 0;
        const { porcentajeGanancia } = calcularMetricasGanancia(
          precioVentaRef,
          precioCompra,
        );

        return {
          id: item.id,
          nombre: item.nombre,
          sku: item.sku,
          precio_compra: precioCompra,
          precio_venta_ref: precioVentaRef,
          porcentaje_ganancia: porcentajeGanancia,
          cantidad: item.cantidad,
        };
      });

      const compraData = {
        idcompras: `CMP-${Date.now().toString().slice(-6)}`,
        proveedor: vendor,
        productos: productosFormateados,
        total_compra: productosFormateados.reduce(
          (acc, i) => acc + i.precio_compra * i.cantidad,
          0,
        ),
        fecha_compra: serverTimestamp(),
        nombre_usuario: "Admin Varius",
        metodo_pago: "Efectivo",
        estado: "Completado",
      };

      await addDoc(collection(db, "compras"), compraData);

      // 3. Actualización de Inventario (Solo si el ID coincide)
      // Usamos Promise.all para que todas las actualizaciones se hagan en paralelo
      const updatePromises = cart.map((item) => {
        const productRef = doc(db, "product", item.id);

        // updateDoc solo actuará sobre el documento con ese ID exacto
        return updateDoc(productRef, {
          stock: increment(item.cantidad), // Incremento atómico en Firebase
          suppliername: vendor, // Registra el último proveedor
          timestamp: serverTimestamp(), // Marca de tiempo de actualización
        });
      });

      await Promise.all(updatePromises);

      // 4. Éxito y Limpieza
      showSuccessNotification();
    } catch (err) {
      console.error("Error al procesar la compra:", err);
      setControlsDisabled(false);
      alert("Error al procesar la compra");
    } finally {
      isSavingPurchase = false;
    }
  });

function calcularMetricasGanancia(precioVenta, precioCompra) {
  const venta = Number(precioVenta) || 0;
  const compra = Number(precioCompra) || 0;

  if (compra <= 0) {
    return {
      gananciaUnitaria: 0,
      porcentajeGanancia: 0,
    };
  }

  const gananciaUnitaria = venta - compra;
  const porcentajeGanancia = Number(
    ((gananciaUnitaria / compra) * 100).toFixed(2),
  );

  return {
    gananciaUnitaria,
    porcentajeGanancia,
  };
}

function showSuccessNotification() {
  // Creamos un contenedor flotante superior o central con diseño enterprise
  const overlay = document.createElement("div");
  overlay.className =
    "fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[999] flex items-center justify-center p-4 animate-fade-in";
  overlay.innerHTML = `
    <div class="bg-white rounded-[2.5rem] p-8 shadow-2xl border border-slate-100 max-w-sm w-full text-center space-y-4 animate-in zoom-in-95 duration-200">
      <div class="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto border border-emerald-100/60 shadow-inner">
        <i class="fa-solid fa-circle-check text-2xl"></i>
      </div>
      <div>
        <h3 class="text-sm font-black text-slate-800 uppercase tracking-tight">¡Compra Exitosa!</h3>
        <p class="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">El inventario y el stock han sido actualizados.</p>
      </div>
      <div class="pt-2">
        <span class="inline-block w-12 h-1 bg-emerald-500 rounded-full animate-pulse"></span>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  setTimeout(() => {
    overlay.style.opacity = "0";
    overlay.style.transition = "opacity 0.4s ease";
    setTimeout(async () => {
      overlay.remove();

      // --- LÓGICA DE LIMPIEZA TOTAL ---
      cart = [];
      document.getElementById("vendor-name").value = "";

      if (productSelector) productSelector.value = "";
      setControlsDisabled(false);
      await loadProducts();
      renderCart();
      validarEstadoBoton();
    }, 400);
  }, 2200);
}

// Funciones globales
window.changeQty = (index, delta) => {
  cart[index].cantidad = Math.max(1, cart[index].cantidad + delta);
  renderCart();
};
window.removeItem = (index) => {
  cart.splice(index, 1);
  renderCart();
};

window.addEventListener("load", () => {
  loadProducts();
  loadCategories();
});
