const URL_WEB_APP = "https://script.google.com/macros/s/AKfycbyH2ygQrvGKzBbb5znTQC5aMJkzVfkXymGTGcQjmcBu1QzwvcOHKBzjA8Rbf2Ez36zSTw/exec";
const STORAGE_KEY = 'automechanic_backup_v1'; // Clave para el guardado local

// Estructura de datos para almacenar la cotización
let datosCotizacion = {
    repuestos: [],
    manoObra: [],
    deducciones: []
};

// --- INICIO: CARGA AUTOMÁTICA DE DATOS ---
window.addEventListener('load', () => {
    cargarDatosLocales();
    
    // Agregar "escuchas" a todos los campos de texto para guardar mientras escribes
    const inputs = document.querySelectorAll('input, textarea');
    inputs.forEach(input => {
        // Ignoramos los campos temporales de agregar items
        if(!['repuesto-nombre', 'repuesto-precio', 'mo-descripcion', 'mo-precio', 'deduccion-motivo', 'deduccion-cantidad'].includes(input.id)) {
            input.addEventListener('input', guardarDatosLocales);
        }
    });
});

// Función principal para agregar items
function agregarItem(tipo) {
    let nombre = "";
    let precio = 0;

    // 1. Obtener valores según el tipo
    if (tipo === 'repuestos') {
        nombre = document.getElementById('repuesto-nombre').value;
        precio = parseFloat(document.getElementById('repuesto-precio').value) || 0;
        
        if (nombre && precio > 0) {
            datosCotizacion.repuestos.push({ nombre, precio });
            // Limpiar inputs
            document.getElementById('repuesto-nombre').value = "";
            document.getElementById('repuesto-precio').value = "";
            document.getElementById('repuesto-nombre').focus();
        } else {
            alert("Ingrese nombre y precio válido.");
            return;
        }

    } else if (tipo === 'mano-obra') {
        const desc = document.getElementById('mo-descripcion').value;
        precio = parseFloat(document.getElementById('mo-precio').value) || 0;
        nombre = desc;

        if (desc && precio > 0) {
            datosCotizacion.manoObra.push({ desc, precio });
            // Limpiar inputs
            document.getElementById('mo-descripcion').value = "";
            document.getElementById('mo-precio').value = "";
            document.getElementById('mo-descripcion').focus();
        } else {
            alert("Ingrese descripción y precio válido.");
            return;
        }

    } else if (tipo === 'deducciones') {
        const motivo = document.getElementById('deduccion-motivo').value;
        const cant = parseFloat(document.getElementById('deduccion-cantidad').value) || 0;
        nombre = motivo;
        precio = cant;

        if (motivo && cant > 0) {
            datosCotizacion.deducciones.push({ motivo, cant });
            // Limpiar inputs
            document.getElementById('deduccion-motivo').value = "";
            document.getElementById('deduccion-cantidad').value = "";
            document.getElementById('deduccion-motivo').focus();
        } else {
            alert("Ingrese motivo y cantidad válida.");
            return;
        }
    }

    // 2. Renderizar, Actualizar y GUARDAR LOCALMENTE
    renderizarLista(tipo);
    actualizarVista();
    guardarDatosLocales(); 
}

// Función para dibujar la lista en pantalla
function renderizarLista(tipo) {
    let contenedorId = "";
    let listaDatos = [];

    if (tipo === 'repuestos') {
        contenedorId = 'lista-repuestos';
        listaDatos = datosCotizacion.repuestos;
    } else if (tipo === 'mano-obra') {
        contenedorId = 'lista-mano-obra';
        listaDatos = datosCotizacion.manoObra;
    } else if (tipo === 'deducciones') {
        contenedorId = 'lista-deducciones';
        listaDatos = datosCotizacion.deducciones;
    }

    const contenedor = document.getElementById(contenedorId);
    contenedor.innerHTML = ""; 

    listaDatos.forEach((item, index) => {
        const div = document.createElement('div');
        div.className = 'item-agregado' + (tipo === 'deducciones' ? ' deduccion' : '');
        
        let texto = "";
        let valor = 0;
        if (tipo === 'repuestos') { texto = item.nombre; valor = item.precio; }
        else if (tipo === 'mano-obra') { texto = item.desc; valor = item.precio; }
        else if (tipo === 'deducciones') { texto = item.motivo; valor = item.cant; }

        div.innerHTML = `
            <div class="item-texto">
                <strong>${texto}</strong> - $${valor.toFixed(2)}
            </div>
            <button class="btn-eliminar-item" onclick="eliminarItem('${tipo}', ${index})">✕</button>
        `;
        contenedor.appendChild(div);
    });
}

// ... existing code ...
// Función para eliminar un item específico
function eliminarItem(tipo, index) {
    if (!confirm("¿Desea eliminar este ítem?")) return;

    if (tipo === 'repuestos') {
        datosCotizacion.repuestos.splice(index, 1);
    } else if (tipo === 'mano-obra') {
        datosCotizacion.manoObra.splice(index, 1);
    } else if (tipo === 'deducciones') {
        datosCotizacion.deducciones.splice(index, 1);
    }

    renderizarLista(tipo);
    actualizarVista();
    guardarDatosLocales(); // Guardar cambios al eliminar
}

// Función para calcular y mostrar los totales
function actualizarVista() {
    const totalR = datosCotizacion.repuestos.reduce((acc, item) => acc + item.precio, 0);
    const totalMO = datosCotizacion.manoObra.reduce((acc, item) => acc + item.precio, 0);
    const totalD = datosCotizacion.deducciones.reduce((acc, item) => acc + item.cant, 0);
    
    // NUEVO: Calcular subtotal (Repuestos + Mano de Obra)
    const subtotal = totalR + totalMO;
    
    // MODIFICADO: El total final ahora se calcula restando las deducciones al subtotal
    const totalFinal = subtotal - totalD;

    document.getElementById('t-repuestos').innerText = totalR.toFixed(2);
    document.getElementById('t-mo').innerText = totalMO.toFixed(2);
    document.getElementById('t-subtotal').innerText = subtotal.toFixed(2); // NUEVO: Mostrar subtotal
    document.getElementById('t-deducciones').innerText = totalD.toFixed(2);
    document.getElementById('t-final').innerText = totalFinal.toFixed(2);
}

// Función de envío a Google Sheets
async function enviarDatos(accion) {
    if (!document.getElementById('vin').value) {
        alert("Por favor, ingrese el VIN del vehículo.");
        return;
    }

    const overlay = document.getElementById('loading-overlay');
    if (overlay) overlay.style.display = 'flex';

    const repuestosTxt = datosCotizacion.repuestos.map(r => `${r.nombre} precio ${r.precio}`).join(" / ");
    const moTxt = datosCotizacion.manoObra.map(m => `${m.desc} precio ${m.precio}`).join(" / ");
    const deducTxt = datosCotizacion.deducciones.map(d => `${d.motivo} / ${d.cant}`).join(" / ");

    const payload = {
        action: accion,
        marca: document.getElementById('marca').value,
        vin: document.getElementById('vin').value,
        modelo: document.getElementById('modelo').value,
        color: document.getElementById('color').value,
        año: document.getElementById('anio').value,
        millas: document.getElementById('millas').value,
        daños: document.getElementById('danos').value,
        recomendaciones: document.getElementById('recomendaciones').value,
        tiempoEstimado: document.getElementById('tiempo').value,
        repuestosTxt: repuestosTxt,
        totalRepuestos: parseFloat(document.getElementById('t-repuestos').innerText),
        manoObraTxt: moTxt,
        totalManoObra: parseFloat(document.getElementById('t-mo').innerText),
        deduccionesTxt: deducTxt,
        totalFinal: parseFloat(document.getElementById('t-final').innerText),
        subtotal: parseFloat(document.getElementById('t-subtotal').innerText), // NUEVO: Enviar subtotal a Google Sheets
        nombreCliente: document.getElementById('nombre-cliente').value,
        telefonoCliente: document.getElementById('telefono-cliente').value,
        placas: document.getElementById('placas-vehiculo').value
    };

    try {
        await fetch(URL_WEB_APP, {
// ... existing code ...
            method: 'POST',
            mode: 'no-cors',
            body: JSON.stringify(payload)
        });
        
        if (overlay) overlay.style.display = 'none';
        alert("¡Datos enviados correctamente! (Se mantienen en pantalla)");
        
    } catch (e) {
        if (overlay) overlay.style.display = 'none';
        console.error(e);
        alert("Error al enviar los datos.");
    }
}

// --- FUNCIONES DE ALMACENAMIENTO LOCAL Y RESET ---

// 1. Guardar todo en el navegador
function guardarDatosLocales() {
    const estado = {
        cotizacion: datosCotizacion,
        campos: {
            marca: document.getElementById('marca').value,
            vin: document.getElementById('vin').value,
            modelo: document.getElementById('modelo').value,
            color: document.getElementById('color').value,
            anio: document.getElementById('anio').value,
            millas: document.getElementById('millas').value,
            danos: document.getElementById('danos').value,
            recomendaciones: document.getElementById('recomendaciones').value,
            tiempo: document.getElementById('tiempo').value,
            nombreCliente: document.getElementById('nombre-cliente').value,
            telefonoCliente: document.getElementById('telefono-cliente').value,
            placas: document.getElementById('placas-vehiculo').value
        }
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(estado));
}

// 2. Recuperar datos al abrir
function cargarDatosLocales() {
    const guardado = localStorage.getItem(STORAGE_KEY);
    if (!guardado) return; // No hay nada guardado

    try {
        const estado = JSON.parse(guardado);
        
        // Restaurar Items
        datosCotizacion = estado.cotizacion || { repuestos: [], manoObra: [], deducciones: [] };
        
        // Restaurar Campos de Texto
        if (estado.campos) {
            document.getElementById('marca').value = estado.campos.marca || "";
            document.getElementById('vin').value = estado.campos.vin || "";
            document.getElementById('modelo').value = estado.campos.modelo || "";
            document.getElementById('color').value = estado.campos.color || "";
            document.getElementById('anio').value = estado.campos.anio || "";
            document.getElementById('millas').value = estado.campos.millas || "";
            document.getElementById('danos').value = estado.campos.danos || "";
            document.getElementById('recomendaciones').value = estado.campos.recomendaciones || "";
            document.getElementById('tiempo').value = estado.campos.tiempo || "";
            document.getElementById('nombre-cliente').value = estado.campos.nombreCliente || "";
            document.getElementById('telefono-cliente').value = estado.campos.telefonoCliente || "";
            document.getElementById('placas-vehiculo').value = estado.campos.placas || "";
        }

        // Renderizar todo de nuevo
        renderizarLista('repuestos');
        renderizarLista('mano-obra');
        renderizarLista('deducciones');
        actualizarVista();

    } catch (e) {
        console.error("Error recuperando backup local", e);
    }
}

// 3. NUEVA COTIZACIÓN (Limpiar todo)
function nuevaCotizacion() {
    if(!confirm("¿Estás seguro de que quieres borrar todo e iniciar una NUEVA COTIZACIÓN? Esta acción borrará los datos actuales.")) return;
    
    // a. Borrar memoria del navegador
    localStorage.removeItem(STORAGE_KEY);

    // b. Reiniciar variables internas
    datosCotizacion = {
        repuestos: [],
        manoObra: [],
        deducciones: []
    };
    
    // c. Limpiar Listas Visuales
    document.getElementById('lista-repuestos').innerHTML = "";
    document.getElementById('lista-mano-obra').innerHTML = "";
    document.getElementById('lista-deducciones').innerHTML = "";
    
    // d. Limpiar todos los Inputs
    const inputs = document.querySelectorAll('input, textarea');
    inputs.forEach(input => input.value = '');
    
    // e. Reiniciar Totales
    actualizarVista();
    
    // f. Subir al inicio
    window.scrollTo({ top: 0, behavior: 'smooth' });
}