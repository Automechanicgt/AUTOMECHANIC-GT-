// script7.js - Lógica para REIMPRIMIR cotizaciones antiguas

const URL_WEB_APP = "https://script.google.com/macros/s/AKfycbzfnXR3ZOAhrWfdzZDrN9L8LMfeyld0P8obllVHtfDdZx6P9__e5_RDaMfnvNrlY8UN/exec";
let baseDatos = []; // Aquí guardaremos la copia local de los datos

// 1. Cargar datos al inicio
document.addEventListener("DOMContentLoaded", async () => {
    const overlay = document.getElementById('loading-overlay');
    const status = document.getElementById('status-msg');
    
    try {
        const response = await fetch(URL_WEB_APP);
        const data = await response.json();
        
        // Unimos los "datos" (pendientes) y "finalizado" en una sola lista para buscar
        // Agregamos una marca para saber si estaba finalizada o no
        const pendientes = (data.datos || []).map(row => ({...row, _estado: 'PENDIENTE'}));
        const finalizados = (data.finalizado || []).map(row => ({...row, _estado: 'FINALIZADO'}));
        
        // NOTA: Google Sheets devuelve arrays de valores (filas), no objetos.
        // Asumimos que data.datos es un Array de Arrays.
        // Si data.datos es ya objetos, perfecto. Pero script1.js sugiere arrays.
        // Vamos a guardar la data cruda.
        
        baseDatos = [...(data.datos || []), ...(data.finalizado || [])];
        
        overlay.style.display = 'none';
        status.innerText = `BD CARGADA: ${baseDatos.length} REGISTROS DISPONIBLES.`;
        status.style.color = '#00d2ff';
        
    } catch (e) {
        console.error(e);
        overlay.style.display = 'none';
        status.innerText = "ERROR AL CARGAR BASE DE DATOS.";
        status.style.color = "red";
    }
});

// 2. Función de Búsqueda y Mapeo
function buscarYRenderizar() {
    const idBusqueda = document.getElementById('input-id').value.trim().toUpperCase();
    const status = document.getElementById('status-msg');
    const actions = document.getElementById('actions-panel');
    
    if (!idBusqueda) {
        status.innerText = "POR FAVOR ESCRIBE UN ID.";
        return;
    }

    // Buscar en la BD (Columna 0 suele ser el ID)
    const filaEncontrada = baseDatos.find(row => String(row[0]).toUpperCase() === idBusqueda);

    if (!filaEncontrada) {
        status.innerText = `NO SE ENCONTRÓ LA COTIZACIÓN: "${idBusqueda}"`;
        status.style.color = "orange";
        actions.style.display = 'none';
        limpiarPlantilla();
        return;
    }

    status.innerText = `ENCONTRADO: ${filaEncontrada[1] || 'VEHICULO'} (${filaEncontrada[0]})`;
    status.style.color = "#38ef7d";
    actions.style.display = 'flex'; // Mostrar botones de descarga

    // --- AQUÍ OCURRE LA MAGIA DE "DESEMPACAR" ---
    // Usamos los índices que vimos en tu script de historial.
    // Col 0: ID
    // Col 1: Vehículo (String completo)
    // Col 6: Daños (Texto largo)
    // Col 7: Repuestos (JSON o Texto)
    // Col 9: Mano Obra (JSON o Texto)
    // Col 11: Deducciones (Segun notas)
    // Col 14: Recomendaciones
    
    // --- A. LLENAR DATOS BÁSICOS ---
    setText('inv-header-model', filaEncontrada[1] || "---"); // Usamos la descripción completa del vehículo
    setText('inv-header-vin', filaEncontrada[2] || "---");   // Asumimos VIN en col 2 (ajustar si es diferente)
    setText('inv-header-plate', filaEncontrada[3] || "---"); // Asumimos Placas en col 3
    setText('inv-header-miles', filaEncontrada[5] || "---"); // Asumimos Millas en col 5
    
    // Datos Cliente (Adivinando indices basados en estructura común, ajusta si salen mal)
    // A veces el nombre del cliente viene pegado o separado.
    // Si no tienes columnas separadas en la tabla visual, usaremos placeholders o la data si existe.
    // Vamos a intentar buscar nombre en Col 2 o 4 si no es VIN.
    // *AJUSTE*: Si en tu script1 guardas Cliente en col 2, usa filaEncontrada[2].
    
    // Header Fecha
    const fechaRaw = filaEncontrada[15] || new Date(); // Col 15 según historial
    let fechaStr = "---";
    try {
        fechaStr = new Date(fechaRaw).toLocaleDateString('es-GT', { dateStyle: 'long' }).toUpperCase();
    } catch(e) { fechaStr = String(fechaRaw); }
    setText('inv-header-date', fechaStr);

    // --- B. LLENAR DIAGNÓSTICO ---
    const diagArea = document.getElementById('inv-diagnosis-area');
    diagArea.innerHTML = "";
    
    const danos = filaEncontrada[6] || "---"; // Col 6 Daños
    const recs = filaEncontrada[14] || "---"; // Col 14 Recomendaciones
    
    if (danos !== "---" && danos.length > 2) {
        diagArea.innerHTML += `
            <div class="inv-obs-box border-danger">
                <span class="inv-obs-title text-danger">DAÑOS / FALLAS:</span>
                <div class="inv-obs-text">${danos}</div>
            </div>`;
    }
    if (recs !== "---" && recs.length > 2) {
        diagArea.innerHTML += `
            <div class="inv-obs-box border-info">
                <span class="inv-obs-title" style="color:#0097b8">RECOMENDACIONES:</span>
                <div class="inv-obs-text">${recs}</div>
            </div>`;
    }

    // --- C. DESEMPACAR Y LLENAR TABLA (REPUESTOS / MO) ---
    const tbody = document.getElementById('inv-table-body');
    tbody.innerHTML = "";

    // Función auxiliar para parsear JSON seguro
    const parseItemData = (dataStr) => {
        if (!dataStr) return [];
        try {
            // Intentar parsear como JSON
            return JSON.parse(dataStr);
        } catch (e) {
            // Si falla, es texto plano antiguo o formato diferente. 
            // Retornamos un item genérico con el texto completo
            if (String(dataStr).length > 2) {
                return [{ nombre: String(dataStr), precio: 0 }];
            }
            return [];
        }
    };

    // Indices CLAVE (Basados en tu snippet):
    // 7: Repuestos
    // 9: Mano de Obra
    // 11: Deducciones
    
    const listRepuestos = parseItemData(filaEncontrada[7]);
    const listManoObra = parseItemData(filaEncontrada[9]);
    const listDeducciones = parseItemData(filaEncontrada[11]); // Verificar si Col 11 es deducciones
    
    const addSection = (title, items, isDed = false) => {
        if (items && items.length > 0) {
            tbody.innerHTML += `
                <tr>
                    <td colspan="2" style="background:#e9e9e9; color:#000; font-weight:900; font-size:10px; padding:5px 8px; letter-spacing:1px; border-bottom:1px solid #ccc;">
                        ${title}
                    </td>
                </tr>`;
            
            items.forEach(item => {
                const name = (item.nombre || item.desc || item.motivo || "Item").toUpperCase();
                const price = parseFloat(item.precio || item.cant || 0);
                const style = isDed ? "color:#ff6b6b;" : "";
                const sign = isDed ? "-" : "";
                
                tbody.innerHTML += `
                    <tr>
                        <td style="padding:6px 8px; border-bottom:1px solid #eee; font-size:12px;">${name}</td>
                        <td style="text-align:right; font-weight:bold; ${style} padding:6px 8px; border-bottom:1px solid #eee; font-size:12px;">
                            ${sign}$${price.toFixed(2)}
                        </td>
                    </tr>`;
            });
        }
    };

    addSection("REPUESTOS", listRepuestos);
    addSection("MANO DE OBRA", listManoObra);
    addSection("DEDUCCIONES", listDeducciones, true);
    
    if (tbody.innerHTML === "") {
        tbody.innerHTML = '<tr><td colspan="2" style="padding:20px; text-align:center; color:#999; font-style:italic;">SIN ITEMS DETALLADOS EN HISTORIAL.</td></tr>';
    }

    // --- D. LLENAR TOTALES ---
    // Usamos los totales calculados en la hoja (Col 8, 10, 12 según historial)
    // O si prefieres, recálculamos sumando los arrays parseados.
    // Usaremos los de la hoja por seguridad.
    
    const fmt = (n) => "$" + parseFloat(n || 0).toFixed(2);
    
    setText('inv-foot-rep', fmt(filaEncontrada[8]));  // Total Repuestos
    setText('inv-foot-mo', fmt(filaEncontrada[10])); // Total MO
    setText('inv-foot-ded', "-" + fmt(filaEncontrada[12])); // Total Ded
    
    // Total Final (Si no hay columna explicita, sumamos)
    // A veces total final está en ultima columna o se calcula
    // Voy a sumar visualmente para asegurar
    const tRep = parseFloat(filaEncontrada[8] || 0);
    const tMo = parseFloat(filaEncontrada[10] || 0);
    const tDed = parseFloat(filaEncontrada[12] || 0);
    const granTotal = (tRep + tMo) - tDed;
    
    setText('inv-foot-total', fmt(granTotal));
}

// Auxiliar para setear texto seguro
function setText(id, txt) {
    const el = document.getElementById(id);
    if (el) el.innerText = txt;
}

function limpiarPlantilla() {
    document.getElementById('inv-table-body').innerHTML = "";
    setText('inv-header-model', "---");
    // ... limpiar resto si es necesario
}

// 3. Generar JPG (Misma lógica que script2.js)
async function descargarJPG(tipo) {
    const template = document.getElementById('invoice-template');
    
    // Ocultar temporalmente el "Cliente strip" si es solo DATOS
    const clientStrip = document.getElementById('inv-client-strip');
    const originalDisplay = clientStrip.style.display;
    
    if (tipo === 'datos') {
        clientStrip.style.display = 'none';
    } else {
        clientStrip.style.display = 'flex';
    }

    try {
        const canvas = await html2canvas(template, {
            scale: 2,
            backgroundColor: "#ffffff",
            logging: false,
            useCORS: true,
            windowWidth: 1200
        });

        const link = document.createElement('a');
        const idCot = document.getElementById('input-id').value || "DOC";
        link.download = `REIMPRESION-${tipo.toUpperCase()}-${idCot}.jpg`;
        link.href = canvas.toDataURL("image/jpeg", 0.95);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

    } catch (e) {
        alert("Error generando imagen: " + e.message);
    } finally {
        // Restaurar
        clientStrip.style.display = originalDisplay;
    }
}