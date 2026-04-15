/**
 * AUTOMECHANIC GT - SISTEMA DE GESTIÓN TÉCNICA
 * Lógica de conexión, renderizado y gestión de estadísticas.
 */

const URL_WEB_APP = "https://script.google.com/macros/s/AKfycbyH2ygQrvGKzBbb5znTQC5aMJkzVfkXymGTGcQjmcBu1QzwvcOHKBzjA8Rbf2Ez36zSTw/exec";

/**
 * Carga principal de datos y actualización de la interfaz
 */
async function cargarHistorial() {
    const loadingOverlay = document.getElementById('loading-overlay');
    
    try {
        // Mostrar cargando
        if (loadingOverlay) loadingOverlay.style.display = 'flex';

        const response = await fetch(URL_WEB_APP);
        const res = await response.json();

        // --- LÓGICA DE ESTADÍSTICAS ---
        const totalFinalizados = res.finalizado ? res.finalizado.length : 0;
        const totalCotizaciones = res.datos ? res.datos.length : 0;
        
        const elFinished = document.getElementById('stat-finished');
        const elTotal = document.getElementById('stat-total');
        
        if (elFinished) elFinished.innerText = totalFinalizados;
        if (elTotal) elTotal.innerText = totalCotizaciones;

        /**
         * Función interna para procesar y dar formato a cada fila (TR)
         */
        const renderizarFila = (datos, esFinalizado) => {
            const tr = document.createElement("tr");
            
            datos.forEach((valor, i) => {
                const td = document.createElement("td");
                
                // ¡ÍNDICES ACTUALIZADOS!
                // Al agregar "Subtotal" (13), se recorren los demás hacia la derecha:
                // Tiempo ahora es 14, Recomendaciones es 15, Fecha Inicio es 16, etc.
                
                // Columnas con textos extensos: Daños(6), Repuestos(7), Mano Obra(9), Recomendaciones(15)
                const columnasLargos = [6, 7, 9, 15];

                if (i === 0) { // Columna COD
                    const badgeClass = esFinalizado ? 'badge-finalizado' : 'badge-borrador';
                    td.innerHTML = `<span class="badge ${badgeClass}">${valor}</span>`;
                } 
                else if (i === 1) { // Vehículo y VIN
                    const texto = valor || "-";
                    td.innerHTML = `<span class="text-mono vin-text">${texto}</span>`;
                }
                else if (columnasLargos.includes(i)) { 
                    td.innerHTML = `<div class="celda-scroll">${valor || "-"}</div>`;
                }
                else if ([8, 10, 12, 13].includes(i)) { 
                    // Formato de moneda ($0.00)
                    // Agregamos la columna 13 (Subtotal) para que también tenga el color verde y el signo de dólar
                    const num = parseFloat(valor);
                    if (!isNaN(num)) {
                        const formatted = num.toLocaleString('en-US', {
                            minimumFractionDigits: 2, 
                            maximumFractionDigits: 2
                        });
                        td.innerHTML = `<b class="text-success">$${formatted}</b>`;
                    } else {
                        td.innerText = valor || "-";
                    }
                }
                else if (i === 16 || (esFinalizado && i === 20)) { 
                    // Formato de Fechas
                    // El Registro ahora es la columna 16, y Fecha de Finalización es la 20
                    td.style.color = "var(--text-muted)";
                    if (valor) {
                        const fecha = new Date(valor);
                        td.innerHTML = `<span class="text-mono">${isNaN(fecha) ? valor : fecha.toLocaleDateString('es-GT')}</span>`;
                    } else {
                        td.innerText = "-";
                    }
                }
                else {
                    // Aquí cae Deducciones(11), Tiempo(14) y el resto de textos cortos del finalizado
                    td.innerText = valor || "-";
                }
                tr.appendChild(td);
            });
            return tr;
        };

        const tbodyFinal = document.querySelector("#tabla-finalizado tbody");
        if (tbodyFinal) {
            tbodyFinal.innerHTML = "";
            res.finalizado.forEach(fila => {
                if(fila[0]) tbodyFinal.appendChild(renderizarFila(fila, true));
            });
        }

        const tbodyDatos = document.querySelector("#tabla-datos tbody");
        if (tbodyDatos) {
            tbodyDatos.innerHTML = "";
            res.datos.forEach(fila => {
                if(fila[0]) tbodyDatos.appendChild(renderizarFila(fila, false));
            });
        }

        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }

    } catch (error) {
        console.error("Error al sincronizar historial:", error);
    } finally {
        // Ocultar cargando al finalizar (con un pequeño delay para suavidad)
        if (loadingOverlay) {
            setTimeout(() => {
                loadingOverlay.style.opacity = '0';
                setTimeout(() => {
                    loadingOverlay.style.display = 'none';
                }, 300);
            }, 500);
        }
    }
}

/**
 * Buscador Global en tiempo real
 */
function filtrarTablas() {
    const input = document.getElementById('inputBusqueda');
    if (!input) return;
    
    const filter = input.value.toLowerCase();
    const tablas = ['tabla-finalizado', 'tabla-datos'];

    tablas.forEach(idTabla => {
        const table = document.getElementById(idTabla);
        if (!table) return;
        
        const tr = table.getElementsByTagName('tr');
        for (let i = 1; i < tr.length; i++) {
            const rowText = tr[i].innerText.toLowerCase();
            tr[i].style.display = rowText.includes(filter) ? "" : "none";
        }
    });
}

document.addEventListener("DOMContentLoaded", cargarHistorial);