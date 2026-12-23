# ShelfWise · Mercado Norte

Caso de estudio interactivo de una tienda de conveniencia ficticia en Monterrey, México. Compara dos distribuciones de **70 m²** y permite ajustar **11 módulos, 7 categorías y 28 SKU**.

![Plano de distribución de Mercado Norte en ShelfWise](preview.png)

## Recorrido de la demo

Abre `index.html` directamente en el navegador. No requiere conexión, instalación, cuentas ni dependencias.

1. Compara **Actual** (referencia de solo lectura) y **Propuesta**. Observa el cambio de posición de la caja y del exhibidor junto a la entrada.
2. En **Propuesta**, arrastra una góndola o introduce sus coordenadas en centímetros. Usa la flecha para aplicar los valores. El plano bloquea superposiciones, salidas del perímetro y la zona reservada de entrada.
3. Activa **Mapa de calor** y **Recorrido** para explorar la hipótesis de circulación. Cambia a **3D** y arrastra para girar la cámara.
4. En **Planogramas**, selecciona un bloque de producto y modifica sus frentes con `+` y `−`. Para sustituirlo, elige una categoría y pulsa el producto o arrástralo sobre el bloque. El editor verifica la longitud disponible.
5. En **Análisis**, compara los frentes de cada SKU con su demanda simulada. **Exportar** descarga el detalle por módulo en CSV o abre la impresión de la vista actual. Desde **Guía** puedes imprimir las instrucciones operativas.

![Vista tridimensional de la propuesta](vista-3d.png)

## Alcance y supuestos

- Las ventas, marcas y dimensiones son ficticias. El mapa de calor y el recorrido son capas ilustrativas fijas, no mediciones ni predicciones. Reubicar muebles no simula un aumento en ventas.
- La ocupación lineal considera una cara por módulo, con cuatro bloques por nivel. Los paquetes de la vista 3D son esquemáticos. No se verifica accesibilidad normativa, capacidad estructural, refrigeración ni seguridad física.
- La rotación usa unidades vendidas en 30 días divididas por inventario promedio. El objetivo de reposición supone seis unidades por frente y una reposición diaria, sin reserva de seguridad.
- Los cambios se guardan en el navegador si admite almacenamiento local. **Deshacer** conserva hasta 30 pasos durante la sesión. La flecha circular de la barra del plano permite restaurar la propuesta inicial.

## Implementación

`index.html` contiene la navegación y la estructura principal; `styles.css`, los componentes y las reglas de impresión; `app.js`, los datos, la edición, las fórmulas, el plano SVG y la proyección 3D sobre Canvas.
