const URL_WEB_APP = "https://script.google.com/macros/s/AKfycbzfnXR3ZOAhrWfdzZDrN9L8LMfeyld0P8obllVHtfDdZx6P9__e5_RDaMfnvNrlY8UN/exec";

// Estructura de datos para almacenar la cotización
let datosCotizacion = {
    repuestos: [],
    manoObra: [],
    deducciones: []
};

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
        nombre = desc; // Usamos 'nombre' genérico para la lógica de abajo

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

    // 2. Renderizar la lista visualmente y actualizar totales
    renderizarLista(tipo);
    actualizarVista();
}

// Función para dibujar la lista en pantalla con el botón de eliminar
function renderizarLista(tipo) {
    let contenedorId = "";
    let listaDatos = [];

    // Mapear el tipo (del botón HTML) a la estructura de datos interna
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
    contenedor.innerHTML = ""; // Limpiar lista actual

    // Reconstruir la lista
    listaDatos.forEach((item, index) => {
        const div = document.createElement('div');
        // Usar la clase CSS que definimos antes, agregando 'deduccion' si corresponde
        div.className = 'item-agregado' + (tipo === 'deducciones' ? ' deduccion' : '');
        
        // Determinar el texto a mostrar (algunos usan 'nombre', otros 'desc' o 'motivo')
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

    // Volver a dibujar la lista y calcular totales
    renderizarLista(tipo);
    actualizarVista();
}

// Función para calcular y mostrar los totales
function actualizarVista() {
    const totalR = datosCotizacion.repuestos.reduce((acc, item) => acc + item.precio, 0);
    const totalMO = datosCotizacion.manoObra.reduce((acc, item) => acc + item.precio, 0);
    const totalD = datosCotizacion.deducciones.reduce((acc, item) => acc + item.cant, 0);
    const totalFinal = (totalR + totalMO) - totalD;

    document.getElementById('t-repuestos').innerText = totalR.toFixed(2);
    document.getElementById('t-mo').innerText = totalMO.toFixed(2);
    document.getElementById('t-deducciones').innerText = totalD.toFixed(2);
    document.getElementById('t-final').innerText = totalFinal.toFixed(2);
}

// Función de envío a Google Sheets con pantalla de carga
async function enviarDatos(accion) {
    // Validar datos mínimos
    if (!document.getElementById('vin').value) {
        alert("Por favor, ingrese el VIN del vehículo.");
        return;
    }

    // Mostrar "Guardando..."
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
        nombreCliente: document.getElementById('nombre-cliente').value,
        telefonoCliente: document.getElementById('telefono-cliente').value,
        placas: document.getElementById('placas-vehiculo').value
    };

    try {
        await fetch(URL_WEB_APP, {
            method: 'POST',
            mode: 'no-cors',
            body: JSON.stringify(payload)
        });
        
        // Ocultar "Guardando..." antes del mensaje
        if (overlay) overlay.style.display = 'none';

        alert("¡Datos enviados correctamente!");
        if (accion === 'finalizar_cotizacion') location.reload();
        
    } catch (e) {
        // Ocultar "Guardando..." en caso de error
        if (overlay) overlay.style.display = 'none';
        
        console.error(e);
        alert("Error al enviar los datos.");
    }
}