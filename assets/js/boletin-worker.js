// ==========================================
// 🚀 WORKER DE CAMPAÑA MASIVA - VARIUS CORE
// ==========================================

self.onmessage = async function (e) {
  const { suscriptores, asunto, cuerpo, urlCatalogo } = e.data;

  console.log(
    `🚀 [Worker]: Iniciando ráfaga masiva para ${suscriptores.length} registros activos.`,
  );

  let enviados = 0;
  let fallidos = 0;
  const total = suscriptores.length;

  // 🛠️ Helper interno para formatear y personalizar texto por cada cliente
  const personalizarTexto = function (textoBase, cliente) {
    if (!textoBase) return "";
    const primerNombreRaw = (cliente.nombre || "Colega").trim().split(" ")[0];
    const primerNombre =
      primerNombreRaw.charAt(0).toUpperCase() +
      primerNombreRaw.slice(1).toLowerCase();

    return textoBase
      .replace(/\{\{nombre\}\}/gi, primerNombre)
      .replace(/\{\{nombre_completo\}\}/gi, cliente.nombre || "Colega VIP");
  };

  for (let i = 0; i < total; i++) {
    const piloto = suscriptores[i];

    const idCatalogoCliente = piloto.id || "general";
    // Si hay URL de catálogo, adjuntamos el parámetro, si no, lo dejamos vacío de forma limpia
    const urlPersonalizada =
      urlCatalogo && urlCatalogo.trim() !== ""
        ? `${urlCatalogo}${urlCatalogo.includes("?") ? "&" : "?"}id=${idCatalogoCliente}`
        : "";

    // Personalizar asunto y cuerpo con el nombre del cliente actual
    const asuntoPersonalizado = personalizarTexto(asunto, piloto);
    const cuerpoBasePersonalizado = personalizarTexto(cuerpo, piloto);

    // Construir bloque de enlace condicional
    let cuerpoMensajePersonalizado = cuerpoBasePersonalizado;
    if (urlPersonalizada) {
      cuerpoMensajePersonalizado += `\n\n🔗 Tu Catálogo VIP Personalizado:\n${urlPersonalizada}`;
    }

    try {
      // Pausa de cortesía en boxes para simular / regular el flujo de red (2 segundos)
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // 🔌 ESPACIO RESERVADO PARA EL FETCH REAL O DISPARO OMNICANAL:
      // const response = await fetch('TU_API_GATEWAY_URL', {
      //     method: 'POST',
      //     headers: { 'Content-Type': 'application/json' },
      //     body: JSON.stringify({
      //         to: piloto.email || piloto.telefono,
      //         subject: asuntoPersonalizado,
      //         body: cuerpoMensajePersonalizado
      //     })
      // });
      // if (!response.ok) throw new Error(`Código HTTP erróneo: ${response.status}`);

      enviados++;
    } catch (error) {
      console.error(
        `❌ [Worker]: Error procesando envío para ${piloto.nombre} (${piloto.email || piloto.telefono}):`,
        error,
      );
      fallidos++;
    }

    const porcentaje = Math.round(((i + 1) / total) * 100);

    // Reportar progreso al hilo principal (UI)
    self.postMessage({
      status: "PROGRESO",
      porcentaje: porcentaje,
      enviados: enviados,
      fallidos: fallidos,
      actual: piloto.email || piloto.telefono || piloto.nombre,
    });
  }

  console.log(
    `🏁 [Worker]: Ráfaga finalizada. Enviados: ${enviados}, Fallidos: ${fallidos}`,
  );
  self.postMessage({
    status: "COMPLETADO",
    totalEnviados: enviados,
    totalFallidos: fallidos,
  });
};
