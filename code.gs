const SPREADSHEET_ID = '1WreHgqe4rQ3GMmFosL2npuc10LCdwhYRLLg1VA9BG2U';

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const action = data.action; // Nueva variable para decidir el destino
    
    // 1. Lógica para generar o mantener el CÓDIGO (Columna B)
    const sheetDatos = ss.getSheetByName('DATOS');
    let codigoFinal = data.codigoExistente; 

    if (!codigoFinal) {
      const lastRowDatos = sheetDatos.getLastRow();
      let nextNum = 1;
      if (lastRowDatos > 1) {
        const lastCode = sheetDatos.getRange(lastRowDatos, 2).getValue();
        nextNum = parseInt(lastCode.substring(1)) + 1;
      }
      codigoFinal = "E" + nextNum.toString().padStart(3, '0');
    }

    // 2. Preparar el bloque de datos base (B hasta Q)
    const baseData = [
      codigoFinal,                                   // B: CODIGO
      `${data.marca} / VIN ${data.vin}`,             // C: VEHICULO / VIN
      data.modelo,                                   // D: Modelo
      data.color,                                    // E: Color
      data.millas,                                   // F: Millas
      data.año,                                      // G: Año
      data.daños,                                    // H: Daños observados
      data.repuestosTxt,                             // I: Repuestos
      data.totalRepuestos,                           // J: Total Repuestos
      data.manoObraTxt,                              // K: Mano de obra
      data.totalManoObra,                            // L: Total M.O.
      data.deduccionesTxt,                           // M: Deducciones
      data.totalFinal,                               // N: Total a pagar
      data.tiempoEstimado,                           // O: Tiempo estimado
      data.recomendaciones,                          // P: Recomendaciones
      new Date()                                     // Q: FECHA
    ];

    // 3. Decidir destino según la acción
    if (action === "guardar_borrador") {
      sheetDatos.getRange(sheetDatos.getLastRow() + 1, 2, 1, baseData.length).setValues([baseData]);
      
      return ContentService.createTextOutput(JSON.stringify({
        "result": "success",
        "folio": codigoFinal,
        "msg": "Borrador guardado en DATOS"
      })).setMimeType(ContentService.MimeType.JSON);

    } else if (action === "finalizar_cotizacion") {
      const sheetFinalizado = ss.getSheetByName('FINALIZADO');
      
      // Agregar campos extras para la hoja FINALIZADO (R, S, T, U)
      const finalData = [
        ...baseData,           // B hasta Q
        data.nombreCliente,    // R: Nombre
        data.telefonoCliente,  // S: Teléfono
        data.placas,           // T: Placas
        new Date()             // U: Fecha Finalización
      ];
      
      sheetFinalizado.getRange(sheetFinalizado.getLastRow() + 1, 2, 1, finalData.length).setValues([finalData]);

      return ContentService.createTextOutput(JSON.stringify({
        "result": "success",
        "folio": codigoFinal,
        "msg": "Cotización finalizada con éxito"
      })).setMimeType(ContentService.MimeType.JSON);
    }

  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      "result": "error",
      "message": error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}