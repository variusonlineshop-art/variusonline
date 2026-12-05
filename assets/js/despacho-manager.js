import {
  deleteApp,
  initializeApp,
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-app.js";
import {
  createUserWithEmailAndPassword,
  getAuth,
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js";
import {
  addDoc,
  collection,
  connectFirestoreEmulator,
  doc,
  getDocs,
  getFirestore,
  increment,
  query,
  setDoc,
  updateDoc,
  where,
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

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

let motorizadoId = null;
let itemsDespacho = [];
let productosCache = [];

window.seleccionarTipoMoto = async (tipo) => {
  const btnInt = document.getElementById("btn-tipo-interno");
  const btnExt = document.getElementById("btn-tipo-externo");
  [btnInt, btnExt].forEach((b) =>
    b.classList.remove(
      "border-emerald-500",
      "bg-emerald-50/30",
      "border-amber-500",
      "bg-amber-50/30",
    ),
  );
  const btn = tipo === "interno" ? btnInt : btnExt;
  btn.classList.add(
    tipo === "interno" ? "border-emerald-500" : "border-amber-500",
    tipo === "interno" ? "bg-emerald-50/30" : "bg-amber-50/30",
  );

  const select = document.getElementById("lista-motorizados");
  select.innerHTML =
    '<option value="">Cargando responsables de la nube...</option>';
  select.classList.remove("hidden");

  try {
    const q = query(
      collection(db, "users"),
      where("role", "==", "motorizado"),
      where("status", "==", "Activo"),
    );
    const snap = await getDocs(q);
    let html = '<option value="">Seleccionar Responsable</option>';

    const listaUsuarios = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((user) => {
        const tipoMoto = (user.tipoMotorizado || user.type || "")
          .toLowerCase()
          .trim();
        if (tipo === "interno") {
          return tipoMoto !== "externo" && tipoMoto !== "subcontratado";
        } else {
          return tipoMoto === "externo";
        }
      })
      .sort((a, b) => (a.name || "").localeCompare(b.name || ""));

    listaUsuarios.forEach((user) => {
      html += `<option value="${user.id}">${(user.name || "Sin Nombre").toUpperCase()}</option>`;
    });

    // 🌟 Añadimos la opción de registro tanto para interno como para externo
    if (tipo === "externo") {
      html += `<option value="ABRIR_MODAL_NUEVO_EXT" style="color: #f59e0b; font-weight: 900;">➕ REGISTRAR NUEVO MOTORIZADO EXTERNO</option>`;
    } else if (tipo === "interno") {
      html += `<option value="ABRIR_MODAL_NUEVO_INT" style="color: #10b981; font-weight: 900;">➕ REGISTRAR NUEVO MOTORIZADO INTERNO</option>`;
    }

    select.innerHTML = html;
  } catch (error) {
    console.error("❌ Error cargando motorizados desde la nube:", error);
    select.innerHTML =
      '<option value="">Error al cargar desde la nube</option>';
  }

  select.onchange = (e) => {
    const valor = e.target.value;
    if (valor === "ABRIR_MODAL_NUEVO_EXT") {
      select.value = "";
      window.openExternoModal();
      return;
    }
    if (valor === "ABRIR_MODAL_NUEVO_INT") {
      select.value = "";
      window.openInternoModal();
      return;
    }
    if (valor) {
      motorizadoId = valor;
      document
        .getElementById("step-2")
        .classList.remove("opacity-30", "pointer-events-none");
    } else {
      document
        .getElementById("step-2")
        .classList.add("opacity-30", "pointer-events-none");
    }
  };
};

// 🌟 Controladores para el modal de Interno
window.openInternoModal = function () {
  const modal = document.getElementById("internoModal");
  if (modal) {
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    setTimeout(() => document.getElementById("intName")?.focus(), 100);
  }
};

window.closeInternoModal = function () {
  const modal = document.getElementById("internoModal");
  if (modal) {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
    document.getElementById("internoForm")?.reset();
  }
};

// Vinculación de formato de inputs para el formulario interno
document.addEventListener("DOMContentLoaded", () => {
  // ... (tus listeners previos de externo)
  const intNameInput = document.getElementById("intName");
  const intPhoneInput = document.getElementById("intPhone");

  intNameInput?.addEventListener("blur", (e) => {
    let valor = e.target.value.toLowerCase();
    e.target.value = valor.replace(/\b\w/g, (l) => l.toUpperCase());
  });
  intPhoneInput?.addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/\D/g, "");
  });
});

// 🌟 Manejador de Registro de Motorizado Interno
document
  .getElementById("internoForm")
  ?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const submitBtn = document.getElementById("btnSubmitInterno");
    const select = document.getElementById("lista-motorizados");
    submitBtn.disabled = true;
    submitBtn.innerHTML =
      '<i class="fa-solid fa-circle-notch fa-spin mr-2"></i> Procesando credencial...';

    const name = document.getElementById("intName").value.trim();
    const email = document.getElementById("intEmail").value.trim();
    const phone = document.getElementById("intPhone").value.trim();
    const password = document.getElementById("intPassword").value;

    if (phone.length < 7) {
      window.showVariusNotification(
        "Datos Inválidos",
        "El número de teléfono es demasiado corto.",
        "error",
      );
      submitBtn.disabled = false;
      submitBtn.innerHTML =
        '<i class="fa-solid fa-cloud-arrow-up"></i> Registrar y Añadir';
      return;
    }

    let administradorUid = "c6VHCA7IvFllJDvpwy6V3ru5ANdO";
    if (auth.currentUser && auth.currentUser.uid) {
      administradorUid = auth.currentUser.uid;
    }

    const esLocal =
      location.hostname === "localhost" || location.hostname === "127.0.0.1";
    const configParaUsar =
      esLocal && USAR_EMULADOR
        ? {
            apiKey: "fake-api-key-for-emulator",
            authDomain: "varius-online.firebaseapp.com",
            projectId: "varius-online",
            storageBucket: "varius-online.appspot.com",
            messagingSenderId: "123456789",
            appId: "1:12345:web:12345",
          }
        : firebaseConfig;

    try {
      const tempApp = initializeApp(
        configParaUsar,
        "TempExpressInternoApp_" + Date.now(),
      );
      const tempAuth = getAuth(tempApp);

      const userCredential = await createUserWithEmailAndPassword(
        tempAuth,
        email,
        password,
      );
      const nuevoUid = userCredential.user.uid;

      const intData = {
        name: name,
        email: email,
        password: password,
        phone: phone,
        role: "motorizado",
        status: "Activo",
        type: "interno",
        tipoMotorizado: "interno", // 🌟 Definido como interno
        bossPointer: administradorUid,
        allowedPages: ["panel", "pedidos", "chat", "routes"],
        createdAt: new Date(),
      };
      await setDoc(doc(db, "users", nuevoUid), intData);
      await deleteApp(tempApp);

      if (typeof window.showVariusNotification === "function") {
        window.showVariusNotification(
          "Registro Exitoso",
          `El motorizado interno ${intData.name} ha sido credencializado correctamente.`,
          "success",
        );
      }

      setTimeout(async () => {
        const form = document.getElementById("internoForm");
        if (form) form.reset();
        if (typeof window.closeInternoModal === "function")
          window.closeInternoModal();
        if (typeof window.seleccionarTipoMoto === "function")
          await window.seleccionarTipoMoto("interno");
        if (select) {
          select.value = nuevoUid;
          motorizadoId = nuevoUid;
          const step2 = document.getElementById("step-2");
          if (step2)
            step2.classList.remove("opacity-30", "pointer-events-none");
        }
      }, 1500);
    } catch (error) {
      if (typeof window.showVariusNotification === "function") {
        window.showVariusNotification(
          "Error de Registro",
          error.message,
          "error",
        );
      } else {
        alert("Error de Automatización: " + error.message);
      }
    } finally {
      setTimeout(() => {
        submitBtn.disabled = false;
        submitBtn.innerHTML =
          '<i class="fa-solid fa-cloud-arrow-up"></i> Registrar y Añadir';
      }, 1500);
    }
  });

window.openExternoModal = function () {
  const modal = document.getElementById("externoModal");
  if (modal) {
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    setTimeout(() => document.getElementById("extName")?.focus(), 100);
  }
};

window.closeExternoModal = function () {
  const modal = document.getElementById("externoModal");
  if (modal) {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
    document.getElementById("externoForm")?.reset();
  }
};

document.addEventListener("DOMContentLoaded", () => {
  const extNameInput = document.getElementById("extName");
  const extEmailInput = document.getElementById("extEmail");
  const extPhoneInput = document.getElementById("extPhone");

  extNameInput?.addEventListener("blur", (e) => {
    let valor = e.target.value.toLowerCase();
    e.target.value = valor.replace(/\b\w/g, (l) => l.toUpperCase());
  });
  extEmailInput?.addEventListener("input", (e) => {
    e.target.value = e.target.value.toLowerCase();
  });
  extPhoneInput?.addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/\D/g, "");
  });
});

document
  .getElementById("externoForm")
  ?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const submitBtn = document.getElementById("btnSubmitExterno");
    const select = document.getElementById("lista-motorizados");
    submitBtn.disabled = true;
    submitBtn.innerHTML =
      '<i class="fa-solid fa-circle-notch fa-spin mr-2"></i> Procesando credencial...';

    const name = document.getElementById("extName").value.trim();
    const email = document.getElementById("extEmail").value.trim();
    const phone = document.getElementById("extPhone").value.trim();
    const password = document.getElementById("extPassword").value;

    if (phone.length < 7) {
      window.showVariusNotification(
        "Datos Inválidos",
        "El número de teléfono es demasiado corto.",
        "error",
      );
      submitBtn.disabled = false;
      submitBtn.innerHTML =
        '<i class="fa-solid fa-cloud-arrow-up"></i> Registrar Chofer';
      return;
    }

    let administradorUid = "c6VHCA7IvFllJDvpwy6V3ru5ANdO";
    if (auth.currentUser && auth.currentUser.uid) {
      administradorUid = auth.currentUser.uid;
    }

    // 🌟 Detección automática de entorno (Local vs Nube)
    const esLocal =
      location.hostname === "localhost" || location.hostname === "127.0.0.1";

    // Configuración condicional automática
    const configParaUsar =
      esLocal && USAR_EMULADOR
        ? {
            apiKey: "fake-api-key-for-emulator",
            authDomain: "varius-online.firebaseapp.com",
            projectId: "varius-online",
            storageBucket: "varius-online.appspot.com",
            messagingSenderId: "123456789",
            appId: "1:12345:web:12345",
          }
        : firebaseConfig; // En la nube usa siempre la real

    try {
      const tempApp = initializeApp(
        configParaUsar,
        "TempExpressExternoApp_" + Date.now(),
      );
      const tempAuth = getAuth(tempApp);

      // Si estamos en local con emulador activo, conectamos su auth emulator
      if (esLocal && USAR_EMULADOR && !tempAuth.emulatorConfig) {
        connectAuthEmulator(tempAuth, `http://${location.hostname}:9099`, {
          disableWarnings: true,
        });
      }

      const userCredential = await createUserWithEmailAndPassword(
        tempAuth,
        email,
        password,
      );
      const nuevoUid = userCredential.user.uid;

      const extData = {
        name: name,
        email: email,
        password: password,
        phone: phone,
        role: "motorizado",
        status: "Activo",
        type: "externo",
        tipoMotorizado: "externo",
        bossPointer: administradorUid,
        allowedPages: ["panel", "pedidos", "chat", "routes"],
        createdAt: new Date(),
      };
      await setDoc(doc(db, "users", nuevoUid), extData);
      await deleteApp(tempApp);

      if (typeof window.showVariusNotification === "function") {
        window.showVariusNotification(
          "Registro Exitoso",
          `El motorizado externo ${extData.name} ha sido credencializado correctamente.`,
          "success",
        );
      }

      setTimeout(async () => {
        const form = document.getElementById("externoForm");
        if (form) form.reset();
        if (typeof window.closeExternoModal === "function")
          window.closeExternoModal();
        if (typeof window.seleccionarTipoMoto === "function")
          await window.seleccionarTipoMoto("externo");
        if (select) {
          select.value = nuevoUid;
          motorizadoId = nuevoUid;
          const step2 = document.getElementById("step-2");
          if (step2)
            step2.classList.remove("opacity-30", "pointer-events-none");
        }
      }, 1500);
    } catch (error) {
      if (typeof window.showVariusNotification === "function") {
        window.showVariusNotification(
          "Error de Registro",
          error.message,
          "error",
        );
      } else {
        alert("Error de Automatización: " + error.message);
      }
    } finally {
      setTimeout(() => {
        submitBtn.disabled = false;
        submitBtn.innerHTML =
          '<i class="fa-solid fa-cloud-arrow-up"></i> Registrar Chofer';
      }, 1500);
    }
  });

window.abrirBusquedaManual = async () => {
  document.getElementById("modal-busqueda").classList.replace("hidden", "flex");
  const snap = await getDocs(collection(db, "product"));
  productosCache = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderResultados("");
};

// Vinculación segura del buscador del modal
document.addEventListener("DOMContentLoaded", () => {
  const inputBuscador = document.getElementById("input-buscador-modal");
  if (inputBuscador) {
    inputBuscador.addEventListener("input", (e) => {
      const textoFiltro = e.target.value.toLowerCase().trim();
      window.renderResultados(textoFiltro);
    });
  }
});

// Función global única para renderizar los resultados en el modal
window.renderResultados = function (filtro) {
  const container = document.getElementById("resultados-contenedor");
  if (!container) return;

  const filtroLower = (filtro || "").toLowerCase().trim();
  const filtrados = productosCache.filter((p) => {
    const nombre = (p.name || "").toLowerCase();
    const sku = (p.sku || "").toLowerCase();
    return nombre.includes(filtroLower) || sku.includes(filtroLower);
  });

  if (filtrados.length === 0) {
    container.innerHTML =
      '<p class="text-center p-10 text-slate-400 text-xs font-bold italic">Sin coincidencias</p>';
    return;
  }

  container.innerHTML = filtrados
    .map((p) => {
      const imgUrl =
        p.imageUrls && p.imageUrls.length > 0 ? p.imageUrls[0] : null;
      return `
        <div class="backdrop-blur-md p-4 rounded-[2rem] border border-pink-200/70 flex items-center justify-between shadow-sm hover:shadow-md transition-all mb-3" style="background: linear-gradient(to right, rgba(168, 85, 247, 0.15), rgba(236, 72, 153, 0.15), rgba(244, 63, 94, 0.15));">
            <div class="flex items-center gap-4 min-w-0">
                <div class="w-16 h-16 bg-white rounded-2xl overflow-hidden flex-shrink-0 flex items-center justify-center border border-pink-200 shadow-inner">
                    ${
                      imgUrl
                        ? `<img src="${imgUrl}" alt="${p.name}" class="w-full h-full object-cover">`
                        : `<i class="fa-solid fa-box text-slate-300 text-xl"></i>`
                    }
                </div>
                <div class="min-w-0">
                    <h4 class="text-sm font-black text-slate-800 tracking-tight leading-tight truncate">${p.name}</h4>
                    <p class="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-1">
                        Stock: <span class="text-slate-700 font-black">${p.stock}</span> | SKU: ${p.sku || "N/A"}
                    </p>
                </div>
            </div>
            <button type="button" onclick="window.agregarItem('${p.id}')"
                class="w-11 h-11 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl shadow-lg shadow-emerald-100 flex items-center justify-center active:scale-90 transition-all font-bold flex-shrink-0 ml-3 cursor-pointer">
                <i class="fa-solid fa-plus text-sm pointer-events-none"></i>
            </button>
        </div>`;
    })
    .join("");
};

// Función global única para agregar el ítem a la pantalla principal
window.agregarItem = function (id) {
  const prod = productosCache.find((p) => p.id === id);
  if (!prod) return;

  const existe = itemsDespacho.find((i) => i.id === id);
  if (existe) {
    if (existe.cantidad < prod.stock) existe.cantidad++;
  } else {
    itemsDespacho.push({ ...prod, cantidad: 1 });
  }

  actualizarVista();
  window.cerrarBusquedaManual();
};

window.showVariusNotification = (titulo, mensaje, tipo = "success") => {
  const container = document.getElementById("toast-container");
  if (!container) return;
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
  }[tipo];

  toast.className = `flex items-center w-full p-4 rounded-[1.8rem] shadow-[0_20px_50px_rgba(0,0,0,0.15)] border border-white/80 ${config.light} pointer-events-auto transform transition-all duration-500 animate-slide-down`;
  toast.innerHTML = `
        <div class="flex-shrink-0 w-11 h-11 ${config.color} text-white rounded-2xl flex items-center justify-center shadow-lg">
            <i class="fa-solid ${config.icon} text-lg"></i>
        </div>
        <div class="ml-4 flex-1">
            <h4 class="text-[11px] font-black uppercase tracking-[0.15em] ${config.text} leading-none">${titulo}</h4>
            <p class="text-[10px] text-slate-500 font-bold leading-tight mt-1">${mensaje}</p>
        </div>
    `;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add("opacity-0", "translate-x-10");
    setTimeout(() => toast.remove(), 500);
  }, 4000);
};

window.cerrarBusquedaManual = () =>
  document.getElementById("modal-busqueda").classList.replace("flex", "hidden");

// document.getElementById("input-search").oninput = (e) =>
//   renderResultados(e.target.value.toLowerCase());

function renderResultados(filtro) {
  const container = document.getElementById("resultados-contenedor");
  if (!container) return;

  // Aseguramos que el filtro sea un texto en minúsculas de forma segura
  const filtroLower = (filtro || "").toLowerCase().trim();

  const filtrados = productosCache.filter((p) => {
    const nombre = (p.name || "").toLowerCase();
    const sku = (p.sku || "").toLowerCase();
    return nombre.includes(filtroLower) || sku.includes(filtroLower);
  });

  if (filtrados.length === 0) {
    container.innerHTML =
      '<p class="text-center p-10 text-slate-400 text-xs font-bold italic">Sin coincidencias</p>';
    return;
  }

  container.innerHTML = filtrados
    .map((p) => {
      const imgUrl =
        p.imageUrls && p.imageUrls.length > 0 ? p.imageUrls[0] : null;
      return `
        <div class="backdrop-blur-md p-4 rounded-[2rem] border border-pink-200/70 flex items-center justify-between shadow-sm hover:shadow-md transition-all mb-3" style="background: linear-gradient(to right, rgba(168, 85, 247, 0.15), rgba(236, 72, 153, 0.15), rgba(244, 63, 94, 0.15));">
            <div class="flex items-center gap-4 min-w-0">
                <div class="w-16 h-16 bg-white rounded-2xl overflow-hidden flex-shrink-0 flex items-center justify-center border border-pink-200 shadow-inner">
                    ${
                      imgUrl
                        ? `<img src="${imgUrl}" alt="${p.name}" class="w-full h-full object-cover">`
                        : `<i class="fa-solid fa-box text-slate-300 text-xl"></i>`
                    }
                </div>
                <div class="min-w-0">
                    <h4 class="text-sm font-black text-slate-800 tracking-tight leading-tight truncate">${p.name}</h4>
                    <p class="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-1">
                        Stock: <span class="text-slate-700 font-black">${p.stock}</span> | SKU: ${p.sku || "N/A"}
                    </p>
                </div>
            </div>
            <button type="button" onclick="window.agregarItem('${p.id}')"
                class="w-11 h-11 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl shadow-lg shadow-emerald-100 flex items-center justify-center active:scale-90 transition-all font-bold flex-shrink-0 ml-3 cursor-pointer">
                <i class="fa-solid fa-plus text-sm pointer-events-none"></i>
            </button>
        </div>`;
    })
    .join("");
}

// window.agregarItem = (id) => {
//   const prod = productosCache.find((p) => p.id === id);
//   const existe = itemsDespacho.find((i) => i.id === id);
//   if (existe) {
//     if (existe.cantidad < prod.stock) existe.cantidad++;
//   } else {
//     itemsDespacho.push({ ...prod, cantidad: 1 });
//   }
//   actualizarVista();
//   window.cerrarBusquedaManual();
// };

window.cambiarCantidad = (id, delta) => {
  const item = itemsDespacho.find((i) => i.id === id);
  const original = productosCache.find((p) => p.id === id);
  if (
    item &&
    item.cantidad + delta > 0 &&
    item.cantidad + delta <= original.stock
  ) {
    item.cantidad += delta;
    actualizarVista();
  }
};

window.quitarItem = (id) => {
  itemsDespacho = itemsDespacho.filter((i) => i.id !== id);
  actualizarVista();
};

function actualizarVista() {
  const container = document.getElementById("lista-despacho-items");
  const resumen = document.getElementById("resumen-totales");
  const footer = document.getElementById("footer-confirmar");
  const tieneItems = itemsDespacho.length > 0;

  resumen.classList.toggle("hidden", !tieneItems);
  footer.classList.toggle("translate-y-full", !tieneItems);

  const porcentaje = Math.min((itemsDespacho.length / 10) * 100, 100);
  const progressBar = document.getElementById("progress-bar");
  if (progressBar) progressBar.style.width = `${porcentaje}%`;

  if (!tieneItems) {
    container.innerHTML = `
            <div class="text-center py-20 opacity-20 select-none">
                <i class="fa-solid fa-box-open text-5xl mb-4"></i>
                <p class="text-[10px] font-black uppercase tracking-[0.2em]">Esperando Selección...</p>
            </div>`;
    return;
  }

  let total = 0;
  let cant = 0;
  container.innerHTML = itemsDespacho
    .map((item, index) => {
      const subtotal = item.price * item.cantidad;
      total += subtotal;
      cant += item.cantidad;
      const prodOriginal = productosCache.find((p) => p.id === item.id);
      const stockRestante =
        (prodOriginal ? prodOriginal.stock : 0) - item.cantidad;
      const imgUrl =
        prodOriginal?.imageUrls && prodOriginal.imageUrls.length > 0
          ? prodOriginal.imageUrls[0]
          : null;

      return `
        <div class="bg-white p-5 rounded-[2rem] border border-slate-200/80 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4 transition-all duration-300 hover:shadow-md">
            <div class="flex items-center gap-4 w-full md:w-auto">
                <div class="w-20 h-20 bg-slate-50 rounded-2xl overflow-hidden border border-slate-200/60 flex-shrink-0 flex items-center justify-center shadow-inner">
                    ${
                      imgUrl
                        ? `<img src="${imgUrl}" alt="${item.name}" class="w-full h-full object-cover">`
                        : `<i class="fa-solid fa-box text-slate-200 text-xl"></i>`
                    }
                </div>
                <div class="flex-1">
                    <div class="flex items-center flex-wrap gap-2 mb-1">
                        <h4 class="text-base font-black text-slate-800 tracking-tight">${item.name}</h4>
                        <span class="px-2.5 py-0.5 ${stockRestante < 5 ? "bg-rose-50 text-rose-600 border-rose-200" : "bg-blue-50 text-blue-600 border-blue-200"} text-[8px] font-black rounded-lg border uppercase tracking-wider inline-flex items-center gap-1">
                            <i class="fa-solid fa-boxes-stacked"></i> ${stockRestante === 0 ? "Sin stock" : `Stock: ${stockRestante}`}
                        </span>
                    </div>
                    <p class="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider mb-2">SKU: ${item.sku || "N/A"}</p>
                    <span class="text-sm font-black text-emerald-600 tabular-nums">
                        $${Number(subtotal).toLocaleString("es-VE", { minimumFractionDigits: 2 })}
                    </span>
                </div>
            </div>

            <div class="flex items-center justify-between md:justify-end gap-4 w-full md:w-auto pt-3 md:pt-0 border-t md:border-t-0 border-slate-100">
                <div class="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-2xl border border-slate-200/60 shadow-inner">
                     <button onclick="window.cambiarCantidad('${item.id}', -1)" class="w-9 h-9 bg-white hover:bg-purple-500 hover:text-white text-slate-700 rounded-xl flex items-center justify-center transition-all shadow-sm active:scale-90 font-bold" title="Disminuir">
                        <i class="fa-solid fa-minus text-xs"></i>
                     </button>
                     <span class="w-9 text-center text-xs font-black text-slate-800 font-mono">${item.cantidad}</span>
                     <button onclick="window.cambiarCantidad('${item.id}', 1)" class="w-9 h-9 bg-white hover:bg-purple-500 hover:text-white text-slate-700 rounded-xl flex items-center justify-center transition-all shadow-sm active:scale-90 font-bold" title="Aumentar">
                        <i class="fa-solid fa-plus text-xs"></i>
                    </button>
                </div>

                <button onclick="window.quitarItem('${item.id}')" class="w-11 h-11 bg-rose-50 text-rose-500 hover:bg-rose-500 hover:text-white rounded-2xl flex items-center justify-center transition-all shadow-sm border border-rose-100 active:scale-90" title="Eliminar ítem">
                    <i class="fa-solid fa-trash-can text-sm"></i>
                </button>
            </div>
        </div>`;
    })
    .join("");

  document.getElementById("txt-total-items").innerText = cant;
  document.getElementById("txt-total-general").innerHTML =
    `<span class="font-[900] text-2xl text-emerald-400 tracking-tighter tabular-nums">$${total.toLocaleString("es-VE", { minimumFractionDigits: 2 })}</span>`;
}

function mostrarNotificacionExito(mensaje) {
  const toast = document.getElementById("toast-notification");
  const textElement = document.getElementById("toast-message");
  if (!toast) {
    setTimeout(() => (window.location.href = "inventory.html"), 1000);
    return;
  }
  textElement.innerText = mensaje;
  toast.classList.remove("translate-y-[-150%]");
  toast.classList.add("translate-y-0");
  setTimeout(() => {
    toast.classList.remove("translate-y-0");
    toast.classList.add("translate-y-[-150%]");
    setTimeout(() => {
      window.location.href = "inventory.html";
    }, 500);
  }, 2500);
}

window.confirmarSalida = async () => {
  if (!motorizadoId) {
    alert("⚠️ Por favor, selecciona un transportista responsable.");
    return;
  }
  if (itemsDespacho.length === 0) {
    alert("⚠️ No hay productos en la lista de despacho.");
    return;
  }
  if ("vibrate" in navigator) {
    navigator.vibrate([50, 30, 50]);
  }
  try {
    const totalMonto = itemsDespacho.reduce(
      (acc, i) => acc + i.price * i.cantidad,
      0,
    );
    const totalUnidades = itemsDespacho.reduce((acc, i) => acc + i.cantidad, 0);
    const actualizacionesStock = itemsDespacho.map((item) => {
      const productRef = doc(db, "product", item.id);
      return updateDoc(productRef, {
        stock: increment(-item.cantidad),
      });
    });
    await Promise.all(actualizacionesStock);
    const despachoDoc = {
      fecha: new Date(),
      motorizadoId: motorizadoId,
      items: itemsDespacho.map((i) => ({
        id: i.id,
        nombre: i.name,
        sku: i.sku,
        cantidad: i.cantidad,
        precioUnitario: i.price,
      })),
      montoTotal: totalMonto,
      unidadesTotales: totalUnidades,
      status: "completado",
    };
    await addDoc(collection(db, "despachos"), despachoDoc);
    itemsDespacho = [];
    mostrarNotificacionExito(
      "¡Despacho procesado! El inventario ha sido actualizado.",
    );
  } catch (error) {
    console.error("Error al procesar el despacho:", error);
    alert("❌ Error crítico: No se pudo completar el despacho.");
  }
};
