// script2.js - Generación de JPG Diseño "Compacto Industrial"

async function generarJPG(tipo) {
    const overlay = document.getElementById('loading-overlay');
    const loadingText = overlay.querySelector('.loading-text');
    loadingText.innerText = "MAQUETANDO DOCUMENTO..."; 
    overlay.style.display = 'flex';

    try {
        llenarPlantilla(tipo);
        
        const template = document.getElementById('invoice-template');
        // Pequeña espera para asegurar renderizado de fuentes
        await new Promise(r => setTimeout(r, 600));

        const canvas = await html2canvas(template, {
            scale: 2, 
            backgroundColor: "#ffffff",
            logging: false,
            useCORS: true,
            windowWidth: 1200
        });

        const link = document.createElement('a');
        const fecha = new Date().toLocaleDateString('es-GT').replace(/\//g, '-');
        
        const limpiarStr = (str) => (str || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, '_');
        const vehiculo = limpiarStr(document.getElementById('modelo').value) || "VEHICULO";
        
        let nombreArchivo = "";
        
        if (tipo === 'cliente') {
            const cliente = limpiarStr(document.getElementById('nombre-cliente').value) || "CLIENTE";
            nombreArchivo = `COTIZACION-${cliente}-${vehiculo}.jpg`;
        } else {
            nombreArchivo = `HOJA-DATOS-${vehiculo}-${fecha}.jpg`;
        }
        
        link.download = nombreArchivo;
        link.href = canvas.toDataURL("image/jpeg", 0.95);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        setTimeout(() => { overlay.style.display = 'none'; }, 500);

    } catch (e) {
        console.error("Error al generar JPG:", e);
        alert("HUBO UN ERROR AL GENERAR LA IMAGEN.");
        overlay.style.display = 'none';
    }
}

function llenarPlantilla(tipo) {
    const toUpper = (id) => (document.getElementById(id).value || "---").toUpperCase();

    // --- A. ENCABEZADO ---
    const marca = toUpper('marca');
    const modelo = toUpper('modelo');
    const anio = toUpper('anio');
    const color = toUpper('color');
    
    const descCarro = `${marca} ${modelo} ${anio} ${color !== "---" ? '('+color+')' : ''}`;
    document.getElementById('inv-header-model').innerText = descCarro;
    
    document.getElementById('inv-header-vin').innerText = toUpper('vin');
    document.getElementById('inv-header-plate').innerText = toUpper('placas-vehiculo');
    document.getElementById('inv-header-miles').innerText = document.getElementById('millas').value || "---";

    // --- B. BARRA DE CLIENTE ---
    const clientStrip = document.getElementById('inv-client-strip');
    
    if (tipo === 'datos') {
        clientStrip.style.display = 'none'; 
    } else {
        clientStrip.style.display = 'flex'; 
        document.getElementById('inv-header-client').innerText = toUpper('nombre-cliente');
        document.getElementById('inv-header-tel').innerText = document.getElementById('telefono-cliente').value || "---";
        const hoy = new Date().toLocaleDateString('es-GT', { dateStyle: 'long' });
        document.getElementById('inv-header-date').innerText = hoy.toUpperCase();
    }

    // --- C. DIAGNÓSTICO (Con padding reducido) ---
    const diagArea = document.getElementById('inv-diagnosis-area');
    diagArea.innerHTML = ""; 
    
    const danos = toUpper('danos');
    const recs = toUpper('recomendaciones');
    const tiempo = toUpper('tiempo');
    
    if (danos !== "---") {
        diagArea.innerHTML += `
            <div class="inv-obs-box border-danger">
                <span class="inv-obs-title text-danger">DAÑOS / FALLAS:</span>
                <div class="inv-obs-text">${danos}</div>
            </div>`;
    }
    
    if (recs !== "---") {
        diagArea.innerHTML += `
            <div class="inv-obs-box border-info">
                <span class="inv-obs-title" style="color:#0097b8">RECOMENDACIONES:</span>
                <div class="inv-obs-text">${recs}</div>
            </div>`;
    }
    
    if (tiempo !== "---") {
        diagArea.innerHTML += `
            <div class="inv-obs-box" style="padding:5px 10px; background:#f4f4f4; border-left:5px solid #555;">
                <span class="inv-obs-text" style="font-size:11px;">
                    <strong>TIEMPO ENTREGA:</strong> ${tiempo}
                </span>
            </div>`;
    }

    // --- D. TABLA DE COSTOS (Aquí ajustamos el espaciado vertical) ---
    const tbody = document.getElementById('inv-table-body');
    tbody.innerHTML = ""; 
    
    const addSection = (title, items, isDed = false) => {
        if (items && items.length > 0) {
            // Header de sección más delgado (padding 5px 8px)
            tbody.innerHTML += `
                <tr>
                    <td colspan="2" style="background:#e9e9e9; color:#000; font-weight:900; font-size:10px; padding:5px 8px; letter-spacing:1px; border-bottom:1px solid #ccc;">
                        ${title}
                    </td>
                </tr>`;
            
            items.forEach(item => {
                const rawName = item.nombre || item.desc || item.motivo || "Item";
                const name = rawName.toUpperCase();
                const price = item.precio || item.cant || 0;
                
                const style = isDed ? "color:#ff6b6b;" : "";
                const sign = isDed ? "-" : "";
                
                // Filas de items más delgadas (padding 6px 8px) y fuente legible (12px)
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
    
    // ... existing code ...
    if (typeof datosCotizacion !== 'undefined') {
        addSection("REPUESTOS", datosCotizacion.repuestos);
        addSection("MANO DE OBRA", datosCotizacion.manoObra);
        addSection("DEDUCCIONES", datosCotizacion.deducciones, true);
    } else {
        tbody.innerHTML = '<tr><td colspan="2" style="padding:20px; text-align:center; color:#999; font-style:italic;">SIN ITEMS.</td></tr>';
    }

    // --- E. PIE DE PÁGINA ---
    document.getElementById('inv-foot-rep').innerText = "$" + (document.getElementById('t-repuestos').innerText || "0.00");
    document.getElementById('inv-foot-mo').innerText = "$" + (document.getElementById('t-mo').innerText || "0.00");
    
    // NUEVO: Agregar el subtotal al pie de página de la plantilla JPG
    document.getElementById('inv-foot-sub').innerText = "$" + (document.getElementById('t-subtotal').innerText || "0.00");
    
    const dedVal = document.getElementById('t-deducciones').innerText || "0.00";
    document.getElementById('inv-foot-ded').innerText = "-$" + dedVal;

    document.getElementById('inv-foot-total').innerText = "$" + (document.getElementById('t-final').innerText || "0.00");

    // Reubicar la plantilla para html2canvas
    document.getElementById('invoice-template').style.top = "0";

}