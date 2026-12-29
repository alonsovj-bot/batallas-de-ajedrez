# Batallas de ajedrez

## Cómo correrlo

1. Descomprime el zip.
2. En VS Code: Archivo > Abrir carpeta > `batallas-de-ajedrez`.
3. Instala la extensión **Live Server** (VS Code te la sugiere al abrir la carpeta).
4. Clic derecho en `index.html` > **Open with Live Server**.

También funciona con doble clic en `index.html`. No hay nada que instalar ni compilar.

## Archivos

| Archivo | Qué contiene |
|---|---|
| `index.html` | Estructura de la página |
| `css/style.css` | Colores y diseño |
| `js/motor.js` | Reglas del ajedrez e IA, sin nada de interfaz |
| `js/app.js` | Tablero, partida, vistas 2D y 3D, toques, controles y guardado |
| `libs/three.min.js` | Three.js r128 (licencia MIT), para la vista 3D |

Si la vista 3D falla, la 2D sigue funcionando.

## Cambios comunes en `js/app.js`

- Máximo de piezas por bando: `const MAX=3000`
- Batallas listas: la lista `PRE`. Orden de cada bando: `[0, peones, caballos, alfiles, torres, damas, reyes]`

## Cómo verificar que quedó bien

1. Al abrir se ve el tablero y el botón **3D** está activo.
2. Escribe 3 damas claras y 500 peones oscuros: el contador debe marcar 3 y 500.
3. Pulsa **Iniciar**: el contador de movimientos debe subir.
