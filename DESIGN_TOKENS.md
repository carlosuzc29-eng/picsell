# Sistema visual Picsell — "Constelación"

Los valores viven en `:root`, al inicio de `assets/styles.css`.

Paleta oficial de **Picsell** (`kit_picsell`: Naranja `#FF6B24` y Azul Marino `#10243A`). Para ajustarla basta con ese bloque
(y el `theme-color` de los HTML y `site.webmanifest`): la constelación lee de ahí sus colores.

| Uso | Token | Valor |
| --- | --- | --- |
| Fondo | `--color-bg` | `#f5f6f8` |
| Bloques y etiquetas claras | `--color-surface` | `#ffffff` |
| Texto y titulares (Marino Picsell) | `--color-text` | `#10243a` |
| Texto secundario | `--color-text-soft` / `--color-text-muted` | `#3a4f66` / `#586c82` |
| Líneas de progreso | `--color-line` | `#d4dce6` |
| Acción (Naranja Picsell) | `--color-accent` | `#ff6b24` |
| Etiquetas y énfasis sobre claro | `--color-accent-strong` | `#c8470a` |
| Texto sobre naranja | `--color-on-accent` | `#10243a` |
| Partículas | `--particle-1` … `--particle-4` | naranja, naranja claro, marino, acero |

## Reglas
- Titulares en peso 400 con tracking de -0.04em: la jerarquía la da el tamaño, no la negrita.
- Texto en peso 300.
- Primero el trabajo: cada sección enseña piezas reales de clientes, no ilustraciones.
- Una sola píldora naranja por vista. Como fondo, el naranja solo aparece en la franja de funciones.
- Sin sombras ni degradados. Los bloques de color son paneles de marca, no tarjetas decorativas.
- Textos directos: qué es el cliente, qué se hizo y qué función lo hizo. Sin metáforas.

## Color por cliente
Cada cliente aporta su color con una clase `.brand--<cliente>`, que define `--brand` (fondo),
`--on-brand` (texto) y `--bar` (progreso del selector de portada). Para un cliente nuevo:
añade su clase, su portada `assets/img/cover-<cliente>.jpg` y sus piezas (`npm run showcase -- <cliente>`).

### Página de cada cliente
`.theme--<cliente>` (styles.css) cambia todos los colores de su página: fondo casi blanco con un matiz de la marca
y color fuerte solo en el panel de piezas y los botones. `assets/js/client-theme.js` guarda sus cuatro dibujos de línea:
flotan en el fondo y el primero se forma con partículas en «Qué hicimos».

### Pasar de un proyecto a otro
`assets/js/project-switcher.js` pone una barra fija abajo: anterior, lista de los siete y siguiente. En las páginas de cliente
cambia de caso (también con ← →); en el inicio recorre los paneles. Se alimenta de `projects` en `assets/main.js`.

## Tamaños
- Titular de portada 40–76 px, de sección 35–62 px, texto 18 px (17 en móvil), mínimo 14 px.
- Un panel de cliente cabe siempre entero en pantalla (`--panel-h`).
- El aire entre secciones sale de `--section`; no añadir márgenes sueltos encima.

## Movimiento
- Entradas de 500–650 ms.
- Pantalla de carga (`assets/js/preloader.js`): en el inicio y en las páginas de cliente, una vez por visita. Dura entre 1,2 y 7 s según lo que tarde en llegar lo que se mueve.
- Portada: rota un cliente cada 6 s, con botón de pausa.
- Los cambios de pieza solo mueven `transform`, con la curva `--ease-glide`: nada de `clip-path` en rotaciones.
- El scroll es siempre el del navegador: nada lo intercepta y ningún bloque se queda fijo a mitad de camino.
- Clientes: solo se reproduce el video del panel que cruza el centro de la pantalla.
- Piezas de cada cliente: los diseños rotan cada 2,8 s y el reel cambia al terminar (`assets/js/rotator.js`), con pausa y siguiente; el cursor encima las detiene.
- Sonido (`assets/js/sound.js`): empieza apagado; un botón vale para toda la página y solo suena un video a la vez.
- Clips: 30 fps, 600 px, hasta 10 s, con audio (`npm run showcase -- --solo-videos` los rehace).
- Con «reducir movimiento» activado no hay rotación, desplazamientos ni reproducción automática.
- Radio de 24 px en imágenes y videos.

## Tipografía
Inter (`assets/fonts`, licencia abierta) sustituye a PP Neue Montreal, que es de pago.
Con la licencia, basta con añadir su `@font-face` como `PPNeueMontreal`: ya es la primera opción.

## Constelación (`assets/js/constellation.js`)
La partícula es un **píxel**, por el nombre de la marca y por el píxel de seguimiento que mide los anuncios en una web:
- Cuadrado de esquinas apenas redondeadas, siempre derecho (no gira): lleno, en marco o en marco con un punto dentro.
- Son pequeños (3–6 px) y las figuras se forman con trazos sueltos, como polvo: nunca sobre una cuadrícula rígida.
- Los píxeles sueltos se conectan en ángulo recto con una señal que los recorre, y también con el cursor: es la visita que registran.

Cada `<div aria-hidden="true" class="stage" data-shape="…"></div>` es un sitio donde se forma una figura;
las partículas viajan de una a la siguiente con el scroll.

| Figura | Significado | Dónde |
| --- | --- | --- |
| `halo` | anillo que toma el color del cliente en pantalla | portada |
| `wave` | el orden | método |
| `rings` | pensar y ejecutar | estudio |
| `aperture` | seis láminas, seis servicios | servicios |
| `estrategia`, `redes`, `contenido`, `diseno`, `anuncios`, `analisis` | un dibujo con movimiento por servicio (`SCENES`) | servicios, en el inicio y en su página |
| `noise` | algo perdido | 404 |
| `marca` | la «p» del logotipo en píxeles, algunos en marcha | cierres |
| `field` | polvo tenue tras el contenido | con `class="stage stage--cover"` |

Si cambia el `data-shape` de un sitio a la vista, los píxeles viajan ahí mismo a la figura nueva: así funciona la lista de servicios.
No dibujar escenas aparte en SVG: toda animación de fondo se forma con estas partículas.

Opciones: `data-alpha`, `data-shapes`, `data-veil`, `data-size`, `data-fit`, `data-focus`, `data-tint` (explicadas al inicio del archivo).
