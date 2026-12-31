# DESIGN.md: davidcevallos.me, edición 2027

Reference: Figma (ritmo por bloques de color, escala de espaciado, radios), Nike (titulares enormes en mayúsculas, foto a sangre). Adapted, not cloned.

## 1. Visual Theme & Atmosphere

Una secuencia de campos de color a sangre, uno por sección, con titulares gigantes. La protagonista es Negra, la gata de David, y solo aparece en el hero: un modelo 3D con pelaje, esqueleto, collar rojo y placa de pescado, posada sobre su nombre. El nombre son letras macizas de Anton tejidas en paja toquilla, en la misma escena y con la misma luz, así que ella les da sombra y la cola cae por su cara. Un solo tema, sin modo claro/oscuro.

## 2. Color Palette & Roles

| Token | Hex | Uso |
|---|---|---|
| `azul` | `#4b57c6` | Hero y contacto (con degradado radial `#7c88ee` a `#3d48b2`) |
| `indigo` | `#1b1f52` | Sección de la frase |
| `crema` | `#fbf3dc` | Texto sobre azul, header, lista de proyectos, formulario |
| `oro` | `#f7c14e` | Acción principal y sección Sobre mí |
| `tinta` | `#14163a` | Texto sobre crema y oro, botones oscuros |
| `manabit`, `vainilla`, `coral` | `#282b4a`, `#eeebda`, `#d4573f` | Solo en la sección de Manabit |

Cada caso de portada trae su propio campo, texto y botón en `src/data/cases.ts`, tomados de la marca del proyecto.

## 3. Typography Rules

| Rol | Fuente | Tamaño |
|---|---|---|
| Nombre (3D) y HABLEMOS | Anton, tejido | 15 a 41vw |
| Frase | Anton, tejido | 12,4vw (17vw en móvil) |
| Título de sección | Anton | clamp(3rem, 9vw, 8.5rem) |
| Título de proyecto | Anton | clamp(1.6rem, 3vw, 2.6rem) |
| Texto | Archivo Variable | 17 a 20px, máximo 38rem de ancho |

`titular` fija mayúsculas e interlineado 1,1: menos que eso choca las tildes con la línea de arriba.

## 4. Component Stylings

- **Botón** (`boton`): alto mínimo 48px, radio 3px, peso 700, se encoge a 0,97 al pulsar. Uno dorado por pantalla.
- **Enlace redondo**: 48px, tinta sobre crema, flecha.
- **Campos**: fondo blanco, borde de 2px, etiqueta visible arriba.
- **Header**: transparente sobre el hero, crema sólido después.
- **Portón** (`Gate`): dos hojas tejidas con el retrato en un arco. Se abre en cada carga cuando Negra está lista (entre 1,5 y 3,6 s), o antes con clic, tecla o scroll. El retrato no se retoca.
- **Botones de Negra**: índigo translúcido, dorado mientras dura el acto; 44px mínimo. Solo aparecen cuando el 3D está vivo.
- **Ficha** (`Sheet`): `<dialog>` a pantalla completa para certificados y galería.

## 5. Layout Principles

Espaciado 4, 8, 12, 16, 24, 32, 48, 96. Margen lateral `gutter` (20 a 64px) y vertical `section` (72 a 144px). Las secciones van a sangre, sin tarjetas flotando sobre fondos neutros.

## 6. Depth & Elevation

La profundidad la dan la gata y las tarjetas que se hunden en 3D. Sombra solo bajo las capturas de los casos y el aviso de cookies.

### Movimiento de Negra

Los actos (`lib/cat/acts.ts`) solo piden una postura: dónde va la boca, qué pata se levanta, cuánto se agacha. `cat.ts` llega con resortes, clava las patas al suelo y da pasos cuando el cuerpo se aleja; `rig.ts` dobla codos y cuello; `chain.ts` da peso a la cola y al hilo. Orden natural: ojos, cabeza, hombros, cadera. Nunca girar el cuerpo sin pasos.

## 7. Do's and Don'ts

- Sí: medir las letras reales para sentar a la gata (`lib/seat.ts`). No: fijar píxeles.
- Sí: un campo de color por sección. No: degradados decorativos fuera del azul.
- Sí: máximo dos secciones fijadas al scroll. No: sumar más efectos de scroll.
- No: verde con amarillo en la misma sección, ni una cara de David generada o retocada.

## 8. Responsive Behavior

En vertical el nombre va en dos líneas y la gata se sienta en DAVID; en horizontal, en una línea y sobre CEVALLOS. La cinta de demos se mueve sola en escritorio y es scroll nativo en móvil. Con movimiento reducido no hay secciones fijadas, cinta ni entradas. Sin WebGL queda la imagen de la gata.

## 9. Agent Prompt Guide

"Sección nueva: campo de color a sangre distinto al de sus vecinas, título en `titular`, texto en Archivo de 17 a 20px, un botón `boton`, entrada con `Reveal`. Usar solo los tokens de `src/index.css`."
