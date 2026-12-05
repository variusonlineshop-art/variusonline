import {
    getApps,
    initializeApp,
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";
import {
    getAuth,
    onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";
import {
    doc as fsDoc,
    getDoc,
    getFirestore,
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
import "./presence.js";
import { applyUiRestrictions } from "./rbac.js";
import { logout } from "./auth.js";

const PAGE_CATALOG = {
  panel: { name: "Panel", icon: "🏠", url: "./" },
  usuarios: { name: "Usuarios", icon: "👥", url: "./usuarios.html" },
  productos: { name: "Productos", icon: "📦", url: "./product.html" },
  categoria: { name: "Categoría", icon: "🔖", url: "./category.html" },
  pedidos: { name: "Pedidos", icon: "📋", url: "./orders.html" },
  cierre_caja: {
    name: "Cierre de Caja",
    icon: "💰",
    url: "./cierre-caja.html",
  },
  crm: { name: "CRM", icon: "🖥️", url: "./crm.html" },
  chat: { name: "Chat", icon: "💬", url: "./chats.html" },
  visitas: { name: "Visitas", icon: "👁️", url: "./visits.html" },
  routes: { name: "Mis Rutas", icon: "📍", url: "./routes.html" },
  postpone: { name: "Postergados", icon: "⚠️", url: "./postponeHistory.html" },
  comunicaciones: {
    name: "Comunicaciones",
    icon: "📢",
    url: "./comunicaciones.html",
  },
};

// Inicialización Firebase
const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// --- UTILIDADES DE UI ---

function updateSidebarUI(name, role, email = "") {
  const nameEl =
    document.querySelector(".sidebar-user .name") ||
    document.getElementById("sidebar-name");
  const metaEl =
    document.querySelector(".sidebar-user .email") ||
    document.getElementById("sidebar-email");
  const avatarEl =
    document.querySelector(".sidebar-user .avatar") ||
    document.getElementById("sidebar-avatar");

  if (nameEl) nameEl.textContent = name;
  if (metaEl) metaEl.textContent = role || email;
  if (avatarEl) {
    const initials = name
      ? name
          .split(" ")
          .map((s) => s[0])
          .join("")
          .slice(0, 2)
          .toUpperCase()
      : "U";
    avatarEl.textContent = initials || "U";
  }
}

/** Construye el menú lateral con telemetría y reintento automático */
function buildSidebarMenu(allowedPages) {
  const navList = document.querySelector(".nav-list");

  console.log(
    "🔍 [Sidebar Telemetría]: Intentando construir menú. Contenedor .nav-list hallado:",
    !!navList,
  );
  console.log(
    "🔍 [Sidebar Telemetría]: Páginas recibidas para pintar:",
    allowedPages,
  );

  if (!navList) {
    console.warn(
      "⚠️ [Sidebar Telemetría]: Contenedor .nav-list no encontrado aún. Reintentando en 50ms...",
    );
    setTimeout(() => buildSidebarMenu(allowedPages), 50);
    return;
  }

  if (!Array.isArray(allowedPages) || !allowedPages.length) {
    console.warn(
      "⚠️ [Sidebar Telemetría]: allowedPages está vacío o no es un array. Pintando skeleton.",
    );
    navList.innerHTML = `
        <li class="nav-skeleton"></li>
        <li class="nav-skeleton"></li>
        <li class="nav-skeleton"></li>
    `;
    return;
  }

  let html = "";
  const current = window.location.pathname.split("/").pop() || "index.html";
  const panelPages = new Set([
    "index.html",
    "administrador.html",
    "vendedor.html",
    "gerente.html",
    "motorizado.html",
  ]);

  allowedPages.forEach((key) => {
    const page = PAGE_CATALOG[key];
    if (!page) {
      console.warn(
        `⚠️ [Sidebar Telemetría]: La clave '${key}' no existe en el PAGE_CATALOG.`,
      );
      return;
    }
    const targetFile = page.url.replace(/^\.\//, "");
    const isActive = (
      key === "panel" ? panelPages.has(current) : targetFile === current
    )
      ? "active"
      : "";
    html += `
        <li class="nav-item ${isActive}">
            <a href="${page.url}" class="nav-link">
                <span class="nav-icon">${page.icon}</span>
                <span class="nav-text">${page.name}</span>
            </a>
        </li>`;
  });

  navList.innerHTML = html;
  bindSidebarLogout();
  console.log("🟢 [Sidebar Telemetría]: Menú pintado exitosamente en el DOM.");
}

function bindSidebarLogout() {
  const buttons = document.querySelectorAll("#logout, .logout-btn");
  buttons.forEach((btn) => {
    if (btn.dataset.logoutBound === "true") return;
    btn.dataset.logoutBound = "true";
    btn.addEventListener("click", async (e) => {
      e.preventDefault();
      try {
        await logout();
      } catch (err) {
        console.error("Error al cerrar sesión:", err);
      }
    });
  });
}

function showSidebarUserError(msg) {
  console.error("❌ [Sidebar Telemetría Error]:", msg);
  updateSidebarUI("Invitado", msg || "No disponible");
  buildSidebarMenu(["panel"]);
}

// ------ FLUJO PRINCIPAL: AuthStateChanged con Telemetría Completa ---------
onAuthStateChanged(auth, async (user) => {
  console.log("🚀 [Auth Telemetría]: onAuthStateChanged disparado.");
  const sidebarEl = document.querySelector("aside.sidebar");
  if (sidebarEl) sidebarEl.classList.add("sidebar-loading");

  if (!user) {
    console.warn("⚠️ [Auth Telemetría]: No hay usuario autenticado.");
    showSidebarUserError("No autenticado");
    if (sidebarEl) sidebarEl.classList.remove("sidebar-loading");
    return;
  }

  console.log(
    "👤 [Auth Telemetría]: Usuario detectado UID:",
    user.uid,
    "Email:",
    user.email,
  );

  updateSidebarUI(
    user.displayName || (user.email ? user.email.split("@")[0] : "Usuario"),
    "Cargando…",
    user.email || "",
  );

  // Pintado preventivo inmediato para garantizar que aparezca de golpe
  buildSidebarMenu([
    "panel",
    "usuarios",
    "productos",
    "categoria",
    "pedidos",
    "cierre_caja",
    "crm",
    "chat",
    "visitas",
    "routes",
    "postpone",
    "comunicaciones",
  ]);

  try {
    console.log(
      "📡 [Firestore Telemetría]: Consultando documento users/" + user.uid,
    );
    const userSnap = await getDoc(fsDoc(db, "users", user.uid));

    if (userSnap.exists()) {
      const data = userSnap.data();
      console.log(
        "🟢 [Firestore Telemetría]: Datos del usuario recuperados con éxito:",
        data,
      );

      const finalName =
        data.name ||
        user.displayName ||
        (user.email ? user.email.split("@")[0] : "Usuario");
      const finalRole = data.role || "Usuario";

      updateSidebarUI(finalName, finalRole, user.email);
      applyUiRestrictions(finalRole);

      const rolLower = finalRole.toLowerCase();
      const isAdmin = rolLower === "administrador" || rolLower === "admin";

      if (Array.isArray(data.allowedPages) && data.allowedPages.length > 0) {
        let pages = [...data.allowedPages];
        console.log("📦 [Páginas Firestore]:", pages);

        if (isAdmin && !pages.includes("comunicaciones")) {
          console.log(
            "🛠️ [Blindaje]: Inyectando 'comunicaciones' al array de Firestore.",
          );
          pages.push("comunicaciones");
        }
        buildSidebarMenu(pages);
      } else {
        console.warn(
          "⚠️ [Firestore Telemetría]: allowedPages está vacío en Firestore. Aplicando fallback de Admin.",
        );
        const fallbackPages = isAdmin
          ? [
              "panel",
              "usuarios",
              "productos",
              "categoria",
              "pedidos",
              "cierre_caja",
              "crm",
              "chat",
              "visitas",
              "routes",
              "postpone",
              "comunicaciones",
            ]
          : ["panel"];
        buildSidebarMenu(fallbackPages);
      }
    } else {
      console.error(
        "❌ [Firestore Telemetría]: El documento del usuario no existe en la colección 'users'.",
      );
      showSidebarUserError("Usuario sin datos");
    }
  } catch (err) {
    console.error("❌ [Firestore Telemetría Error]: Excepción capturada:", err);
    showSidebarUserError("Error de conexión");
  } finally {
    if (sidebarEl) sidebarEl.classList.remove("sidebar-loading");
    console.log("🏁 [Auth Telemetría]: Ciclo de carga del sidebar finalizado.");
  }
});

updateSidebarUI("Cargando…", "", "");
