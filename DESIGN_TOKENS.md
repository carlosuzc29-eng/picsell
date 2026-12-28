# Sistema visual Picsell — "Constelación"

Los valores viven en `:root`, al inicio de `assets/styles.css`.

| Uso | Token | Valor |
| --- | --- | --- |
| Fondo (siempre) | `--color-void` | `#000000` |
| Texto y titulares | `--color-bone-white` | `#ffffff` |
| Texto secundario | `--color-silver-mist` / `--color-ash-gray` | `#bdbdbd` / `#9a9a9a` |
| Acción principal | `--color-electric-iris` | `#8052ff` |
| Etiquetas y énfasis | `--color-saffron-spark` | `#ffb829` |
| Degradado del símbolo | `--color-deep-verdant` | `#15846e` |

## Reglas
- Titulares en peso 400 con tracking de -0.04em: la jerarquía la da el tamaño, no la negrita.
- Texto en peso 300.
- Primero el trabajo: cada sección enseña piezas reales de clientes, no ilustraciones.
- Una sola píldora violeta por vista. Como fondo, el violeta solo aparece en la franja de funciones.
- Sin sombras ni degradados. Los bloques de color son paneles de marca, no tarjetas decorativas.
- Textos directos: qué es el cliente, qué se hizo y qué función lo hizo. Sin metáforas.

## Color por cliente
Cada cliente aporta su color con una clase `.brand--<cliente>`, que define `--brand` (fondo),
`--on-brand` (texto) y `--bar` (progreso del selector de portada). Para un cliente nuevo:
añade su clase, su portada `assets/img/cover-<cliente>.jpg` y sus piezas (`npm run showcase -- <cliente>`).

## Tamaños
- Titular de portada 40–76 px, de sección 35–62 px, texto 18 px (17 en móvil), mínimo 14 px.
- Un panel de cliente cabe siempre entero en pantalla (`--panel-h`) y deja asomar el siguiente.
- El aire entre secciones sale de `--section`; no añadir márgenes sueltos encima.

## Movimiento
- Entradas de 500–650 ms. Lo que depende del scroll lo persigue con suavidad, no va pegado a él.
- Portada: rota un cliente cada 6 s, con botón de pausa.
- Clientes: los paneles se apilan con el scroll y solo se reproduce el video del que está delante.
- Piezas de cada cliente: rotan una a una cada 2,4 s (`assets/js/rotator.js`), con pausa y siguiente; el cursor encima las detiene.
- Con «reducir movimiento» activado no hay rotación, desplazamientos ni reproducción automática.
- Radio de 24 px en imágenes y videos.

## Tipografía
Inter (`assets/fonts`, licencia abierta) sustituye a PP Neue Montreal, que es de pago.
Con la licencia, basta con añadir su `@font-face` como `PPNeueMontreal`: ya es la primera opción.

## Constelación (`assets/js/constellation.js`)
Cada `<div aria-hidden="true" class="stage" data-shape="…"></div>` es un sitio donde se forma una figura;
las partículas viajan de una a la siguiente con el scroll.

| Figura | Significado | Dónde |
| --- | --- | --- |
| `halo` | anillo que toma el color del cliente en pantalla | portada |
| `wave` | el orden | método |
| `rings` | pensar y ejecutar | estudio |
| `aperture` | seis láminas, seis servicios | servicios |
| `noise` | algo perdido | 404 |
| `play` | la acción; es también el símbolo | cierres |
| `field` | polvo tenue tras el contenido | con `class="stage stage--cover"` |

Opciones: `data-alpha`, `data-size`, `data-fit`, `data-focus`, `data-tint` (explicadas al inicio del archivo).
