import {
    addDoc,
    collection,
    doc,
    serverTimestamp,
    setDoc,
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

console.log("[VARIUS] whatsapp-dialogos.js build=CLEAN-TEXT-2026-11-25");

var RE_ACC = new RegExp(
  "[" + String.fromCharCode(0x300) + "-" + String.fromCharCode(0x36f) + "]",
  "g",
);
var RE_WS = new RegExp("[" + String.fromCharCode(9, 10, 13, 32) + "]+", "g");
var RE_NUM = /[^0-9]/g;
var RE_ALNUM = /[^a-z0-9]+/g;
var RE_UND = new RegExp(
  "^[" + String.fromCharCode(95) + "]+|[" + String.fromCharCode(95) + "]+$",
  "g",
);

var DIALOGOS = [
  {
    id: "bienvenida_varius",
    titulo: "Bienvenida VariUs",
    categoria: "bienvenida",
    plantilla:
      "Hola *{nombre}*! Te saluda *VariUs*. Que gusto saludarte. Cuentame que buscas hoy. https://www.variusonline.com",
  },
  {
    id: "oferta_cabello",
    titulo: "Oferta Cabello",
    categoria: "cabello",
    plantilla:
      "Hola *{nombre}*! Te escribe *VariUs*. Tenemos {producto} para cuidar y fortalecer desde la raiz. Precio y detalles? https://www.variusonline.com",
  },
  {
    id: "oferta_piel_cuidado",
    titulo: "Oferta Piel",
    categoria: "piel y cuidado personal",
    plantilla:
      "Hola *{nombre}*! Te contactamos de *VariUs*. Para tu Cuidado Personal tenemos {producto}. Te gustaria probarlo? https://www.variusonline.com",
  },
  {
    id: "oferta_higiene_bucal",
    titulo: "Oferta Higiene Bucal",
    categoria: "higiene bucal",
    plantilla:
      "Hola *{nombre}*! Te saluda *VariUs*. Para reforzar tu Higiene Bucal contamos con {producto}. Quieres que te reserve una? https://www.variusonline.com",
  },
  {
    id: "oferta_maquillaje",
    titulo: "Oferta Maquillaje",
    categoria: "maquillaje",
    plantilla:
      "Hola *{nombre}*! Te escribe *VariUs*. Tenemos {producto} en Maquillaje para un acabado impecable. Que tono prefieres? https://www.variusonline.com",
  },
  {
    id: "seguimiento_general",
    titulo: "Seguimiento Catalogo",
    categoria: "general",
    plantilla:
      "Hola *{nombre}*! Como estas? Te escribe *VariUs*. Hoy tenemos {producto}. Te envio precio y entrega en {region}. https://www.variusonline.com",
  },
];

function normalizarTexto(str) {
  return String(str || "")
    .normalize("NFD")
    .replace(RE_ACC, "")
    .toLowerCase()
    .trim();
}

function sanear(t) {
  var s = String(t || "");
  var b = String.fromCharCode(0xfffd, 0x2756, 0xfffe, 0xffff);
  for (var i = 0; i < b.length; i++) {
    s = s.split(b[i]).join("");
  }
  return s.replace(RE_WS, " ").trim();
}

function formatearDialogo(plantilla, datos) {
  var n = sanear((datos && datos.nombre) || "cliente").replace(/\*/g, "");
  var p = sanear((datos && datos.producto) || "nuestro producto destacado");
  var r = sanear((datos && datos.region) || "tu zona");
  var t = String(plantilla || "");
  t = t.split("{nombre}").join(n);
  t = t.split("{producto}").join(p);
  t = t.split("{region}").join(r);
  if (t.toLowerCase().indexOf("varius") === -1) {
    t = t + " - *VariUs*";
  }
  if (t.toLowerCase().indexOf("www.variusonline.com") === -1) {
    t = t + " https://www.variusonline.com";
  }
  return sanear(t);
}

function notificarEstado(mensaje, tipo) {
  if (typeof window.mostrarAlertaVarius === "function") {
    window.mostrarAlertaVarius(mensaje, tipo || "error");
    return;
  }
  console.log("[" + (tipo || "info").toUpperCase() + "] " + mensaje);
}

async function guardarMensajeEnChatsOrders(
  db,
  contacto,
  textoFinal,
  dialogId,
  categoria,
) {
  var inst = db || window.db || window.variusDb || null;
  if (!inst || inst.type !== "firestore") {
    throw new Error("Firestore no valido");
  }
  var tel = String((contacto && contacto.phone) || "").replace(RE_NUM, "");
  if (!tel) {
    throw new Error("Telefono invalido");
  }
  var name =
    String((contacto && contacto.name) || "Cliente").trim() || "Cliente";
  var slug =
    normalizarTexto(name).replace(RE_ALNUM, "_").replace(RE_UND, "") ||
    "cliente";
  var key = tel + "_" + slug;
  await setDoc(
    doc(inst, "chatsOrders", key),
    {
      contactKey: key,
      customerName: name,
      phone: tel,
      region: String((contacto && contacto.region) || ""),
      lastMessage: textoFinal,
      lastCategory: categoria || "bienvenida",
      updatedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    },
    { merge: true },
  );
  await addDoc(collection(inst, "chatsOrders", key, "messages"), {
    isMe: true,
    text: textoFinal,
    channel: "whatsapp_directo",
    dialogId: dialogId || "bienvenida_varius",
    category: categoria || "bienvenida",
    starred: false,
    timestamp: serverTimestamp(),
  });
}

function pintarEtiquetaCategoria(dialogo) {
  var badge = document.getElementById("wa-badge-categoria");
  if (!badge) return;
  var cat = (dialogo && dialogo.categoria) || "bienvenida";
  badge.textContent = cat.toUpperCase();
}

function asegurarModal() {
  if (document.getElementById("varius-wa-dialog-modal")) return;
  var h =
    '<div id="varius-wa-dialog-modal" class="fixed inset-0 z-[999] hidden items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">' +
    '<div class="bg-white w-full max-w-lg rounded-[2rem] border border-slate-200 shadow-2xl overflow-hidden">' +
    '<div class="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between gap-3">' +
    '<div class="flex items-center gap-2.5">' +
    '<p class="text-[10px] font-black uppercase tracking-wider text-emerald-600">WhatsApp Directo VariUs</p>' +
    '<span id="wa-badge-categoria" class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">BIENVENIDA</span>' +
    "</div>" +
    '<button id="wa-modal-cerrar" type="button" aria-label="Cerrar modal" class="w-8 h-8 rounded-full border border-slate-200 bg-white text-slate-500 flex items-center justify-center text-xs font-bold hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-colors cursor-pointer">X</button>' +
    "</div>" +
    '<div class="p-6 space-y-4">' +
    '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
    "<div>" +
    '<label for="wa-selector-dialogo" class="block text-[11px] font-bold text-slate-600 mb-1">Categoría / Diálogo</label>' +
    '<select id="wa-selector-dialogo" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-700 bg-white focus:outline-none focus:border-emerald-500"></select>' +
    "</div>" +
    "<div>" +
    '<label for="wa-input-producto" class="block text-[11px] font-bold text-slate-600 mb-1">Producto</label>' +
    '<input id="wa-input-producto" placeholder="Ej. Serum Capilar" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-emerald-500"/>' +
    "</div>" +
    "</div>" +
    "<div>" +
    '<label for="wa-textarea-mensaje" class="block text-[11px] font-bold text-slate-600 mb-1">Mensaje a enviar</label>' +
    '<textarea id="wa-textarea-mensaje" rows="4" class="w-full rounded-2xl border border-slate-200 p-3 text-xs text-slate-700 leading-relaxed focus:outline-none focus:border-emerald-500"></textarea>' +
    "</div>" +
    '<div class="flex justify-end items-center gap-2 pt-1">' +
    '<button id="wa-btn-cancelar" type="button" class="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer">Cancelar</button>' +
    '<button id="wa-btn-enviar" type="button" class="px-5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer">Guardar y Abrir WhatsApp</button>' +
    "</div>" +
    "</div>" +
    "</div>" +
    "</div>";
  document.body.insertAdjacentHTML("beforeend", h);
}

window.abrirSelectorDialogoWhatsApp = function (db, contacto) {
  asegurarModal();
  var modal = document.getElementById("varius-wa-dialog-modal");
  var sel = document.getElementById("wa-selector-dialogo");
  var prod = document.getElementById("wa-input-producto");
  var ta = document.getElementById("wa-textarea-mensaje");
  var btn = document.getElementById("wa-btn-enviar");

  // 1. Poblar opciones del selector y producto sugerido inicial
  sel.innerHTML = DIALOGOS.map(function (d) {
    return (
      '<option value="' +
      d.id +
      '">' +
      d.titulo +
      " (" +
      d.categoria +
      ")</option>"
    );
  }).join("");
  prod.value = (contacto && contacto.suggestedProduct) || "";

  // 2. Leer categorías/intereses unificados del contacto
  var categoriasContacto =
    Array.isArray(contacto && contacto.categories) && contacto.categories.length
      ? contacto.categories
      : Array.isArray(contacto && contacto.interests) &&
          contacto.interests.length
        ? contacto.interests
        : Array.isArray(contacto && contacto.categorias) &&
            contacto.categorias.length
          ? contacto.categorias
          : contacto && contacto.category
            ? [contacto.category]
            : [];

  var primeraCategoria = categoriasContacto[0] || "";
  var primeraCategoriaNorm = normalizarTexto(primeraCategoria);

  // 3. Seleccionar el diálogo que coincida con la categoría principal
  if (primeraCategoriaNorm) {
    var dialogoMatch = DIALOGOS.find(function (d) {
      var catDialogo = normalizarTexto(d.categoria);
      var titDialogo = normalizarTexto(d.titulo);
      return (
        catDialogo.indexOf(primeraCategoriaNorm) !== -1 ||
        primeraCategoriaNorm.indexOf(catDialogo) !== -1 ||
        titDialogo.indexOf(primeraCategoriaNorm) !== -1
      );
    });
    if (dialogoMatch) {
      sel.value = dialogoMatch.id;
    }
  }

  // 4. Fallback de producto si no vino suggestedProduct
  if (!prod.value && primeraCategoria) {
    prod.value = "Producto " + primeraCategoria;
  }

  function preview() {
    var s =
      DIALOGOS.find(function (d) {
        return d.id === sel.value;
      }) || DIALOGOS[0];
    pintarEtiquetaCategoria(s);
    ta.value = formatearDialogo(s.plantilla, {
      nombre: contacto && contacto.name,
      producto: prod.value,
      region: contacto && contacto.region,
    });
  }

  sel.onchange = preview;
  prod.oninput = preview;
  preview();

  function cerrar() {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
  }

  document.getElementById("wa-modal-cerrar").onclick = cerrar;
  document.getElementById("wa-btn-cancelar").onclick = cerrar;

  btn.onclick = async function () {
    var mensajeFinal = sanear(ta.value);
    var cleanPhone = String((contacto && contacto.phone) || "").replace(
      RE_NUM,
      "",
    );
    if (!mensajeFinal || !cleanPhone) return;

    var dialogoActual =
      DIALOGOS.find(function (d) {
        return d.id === sel.value;
      }) || DIALOGOS[0];

    btn.disabled = true;
    try {
      await guardarMensajeEnChatsOrders(
        db,
        contacto,
        mensajeFinal,
        dialogoActual.id,
        dialogoActual.categoria,
      );
      notificarEstado("Mensaje guardado en chatsOrders.", "success");
      var urlWa =
        "https://wa.me/" +
        cleanPhone +
        "?text=" +
        encodeURIComponent(mensajeFinal);
      window.open(urlWa, "_blank", "noopener,noreferrer");
      cerrar();
    } catch (err) {
      console.error("Error guardando conversacion en chatsOrders:", err);
      var detalle = err && err.code ? " (" + err.code + ")" : "";
      notificarEstado(
        "No se pudo registrar el mensaje en chatsOrders" + detalle + ".",
        "error",
      );
    } finally {
      btn.disabled = false;
    }
  };

  modal.classList.remove("hidden");
  modal.classList.add("flex");
};

window.__variusDebug = {
  formatearDialogo: formatearDialogo,
  DIALOGOS: DIALOGOS,
};
