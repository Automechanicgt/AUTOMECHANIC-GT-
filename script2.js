// script2.js - Generación de JPG Diseño "Black Wide" (FULL UPPERCASE)

async function generarJPG(tipo) {
    const overlay = document.getElementById('loading-overlay');
    const loadingText = overlay.querySelector('.loading-text');
    loadingText.innerText = "MAQUETANDO DOCUMENTO..."; // Texto en mayúsculas también
    overlay.style.display = 'flex';

    try {
        llenarPlantilla(tipo);
        
        const template = document.getElementById('invoice-template');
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
    // Helper para mayúsculas seguro
    const toUpper = (id) => (document.getElementById(id).value || "---").toUpperCase();

    // --- A. ENCABEZADO (Datos Vehículo) ---
    const marca = toUpper('marca');
    const modelo = toUpper('modelo');
    const anio = toUpper('anio');
    const color = toUpper('color');
    
    // Título principal (Ej: TOYOTA COROLLA 2015 (ROJO))
    const descCarro = `${marca} ${modelo} ${anio} ${color !== "---" ? '('+color+')' : ''}`;
    document.getElementById('inv-header-model').innerText = descCarro; // Ya viene upper
    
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

    // --- C. DIAGNÓSTICO ---
    const diagArea = document.getElementById('inv-diagnosis-area');
    diagArea.innerHTML = ""; 
    
    // Forzamos mayúsculas en el contenido también
    const danos = toUpper('danos');
    const recs = toUpper('recomendaciones');
    const tiempo = toUpper('tiempo');
    
    if (danos !== "---") {
        diagArea.innerHTML += `
            <div class="inv-obs-box border-danger">
                <span class="inv-obs-title text-danger">DAÑOS REPORTADOS / FALLAS:</span>
                <div class="inv-obs-text">${danos}</div>
            </div>`;
    }
    
    if (recs !== "---") {
        diagArea.innerHTML += `
            <div class="inv-obs-box border-info">
                <span class="inv-obs-title" style="color:#0097b8">RECOMENDACIONES TÉCNICAS:</span>
                <div class="inv-obs-text">${recs}</div>
            </div>`;
    }
    
    if (tiempo !== "---") {
        diagArea.innerHTML += `
            <div class="inv-obs-box" style="padding:10px 15px; background:#f4f4f4; border-left:5px solid #555;">
                <span class="inv-obs-text">
                    <strong>TIEMPO ESTIMADO DE ENTREGA:</strong> ${tiempo}
                </span>
            </div>`;
    }

    // --- D. TABLA DE COSTOS ---
    const tbody = document.getElementById('inv-table-body');
    tbody.innerHTML = ""; 
    
    const addSection = (title, items, isDed = false) => {
        if (items && items.length > 0) {
            tbody.innerHTML += `
                <tr>
                    <td colspan="2" style="background:#e9e9e9; color:#000; font-weight:900; font-size:11px; padding:8px 15px; letter-spacing:1px; border-bottom:1px solid #ccc;">
                        ${title}
                    </td>
                </tr>`;
            
            items.forEach(item => {
                // Asegurar mayúsculas en items de la lista
                const rawName = item.nombre || item.desc || item.motivo || "Item";
                const name = rawName.toUpperCase();
                const price = item.precio || item.cant || 0;
                
                const style = isDed ? "color:#ff6b6b;" : "";
                const sign = isDed ? "-" : "";
                
                tbody.innerHTML += `
                    <tr>
                        <td style="padding:10px 15px; border-bottom:1px solid #eee;">${name}</td>
                        <td style="text-align:right; font-weight:bold; ${style} padding:10px 15px; border-bottom:1px solid #eee;">
                            ${sign}$${price.toFixed(2)}
                        </td>
                    </tr>`;
            });
        }
    };
    
    if (typeof datosCotizacion !== 'undefined') {
        addSection("REPUESTOS Y MATERIALES", datosCotizacion.repuestos);
        addSection("MANO DE OBRA / SERVICIOS", datosCotizacion.manoObra);
        addSection("DEDUCCIONES / ANTICIPOS", datosCotizacion.deducciones, true);
    } else {
        tbody.innerHTML = '<tr><td colspan="2" style="padding:20px; text-align:center; color:#999; font-style:italic;">NO SE HAN AGREGADO ITEMS A LA COTIZACIÓN.</td></tr>';
    }

    // --- E. PIE DE PÁGINA ---
    document.getElementById('inv-foot-rep').innerText = "$" + (document.getElementById('t-repuestos').innerText || "0.00");
    document.getElementById('inv-foot-mo').innerText = "$" + (document.getElementById('t-mo').innerText || "0.00");
    
    const dedVal = document.getElementById('t-deducciones').innerText || "0.00";
    document.getElementById('inv-foot-ded').innerText = dedVal !== "0.00" ? `-$${dedVal}` : "$0.00";
    
    document.getElementById('inv-foot-total').innerText = "$" + (document.getElementById('t-final').innerText || "0.00");
}