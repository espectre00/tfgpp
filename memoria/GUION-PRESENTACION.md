# Guion de la defensa — Gestor Integral de Centro Educativo

Ponentes: **José Hidalgo** y **Héctor Herrera**. Duración objetivo ≈ 15 min
(≈ 5 min diapositivas + ≈ 6 min demo + ≈ 2 min cierre). El reparto de voces es
una propuesta: cambiadlo si os encaja mejor. No leáis; son apuntes.

> **Regla de oro de la demo:** *enseñar, no operar.* Con los datos demo ya cargados
> no se crea nada en directo (ni se rellena el asistente, ni se pasa lista entera,
> ni se edita celda a celda). Se **navega y se señala**. Un clic, una frase, siguiente.
> Si os apetece teclear algo, **un solo dato** como muestra y a otra cosa.

---

## 1 · Portada — *José* · ~30 s
- "Buenos días. Somos José Hidalgo y Héctor Herrera y presentamos nuestro Proyecto
  Final de Ciclo de SMR: el **Gestor Integral de Centro Educativo**."
- "Es una aplicación web de gestión interna —un *backoffice*— para el profesorado,
  la secretaría y la dirección de un centro."
→ *"Empecemos por el problema que quisimos resolver."*

## 2 · El problema — *José* · ~1 min
- "Un centro, cada curso, genera muchísima información y tareas administrativas:
  matrículas, notas, asistencia, incidencias, comunicación…"
- "Hoy todo eso se reparte entre hojas de cálculo, correos, grupos de mensajería y papel."
- "¿El resultado? Datos duplicados, información que se pierde y una comunicación
  que no se puede seguir."
→ *"Nuestra propuesta es unificarlo todo en un único sitio."*

## 3 · La solución (panel principal) — *José* · ~1 min
- "Una **única plataforma web** que centraliza la gestión académica, administrativa
  y de comunicación del centro."
- "Lo que se ve es el panel principal: cada persona, al entrar, ve **solo lo que le
  corresponde** según su rol."
- "Y toda la información vive en una sola base de datos, no dispersa."
→ *"¿Y quién la usa exactamente?"*

## 4 · ¿Quién la usa? Roles — *José* · ~45 s
- "Cuatro perfiles: **Administración** configura el centro y el curso; el
  **Profesorado** califica, pasa lista y se comunica; **Secretaría** gestiona el
  alumnado; y **Dirección**, con un permiso especial, tiene la visión global."
→ *"Estos perfiles guiaron los objetivos que nos marcamos."*

## 5 · Objetivos del proyecto — *José → entrega a Héctor* · ~45 s
- "Nos fijamos seis objetivos: acceso seguro, configurar el curso sin errores,
  seguimiento del alumnado, trazabilidad de incidencias y partes, comunicación
  interna y una visión para dirección."
- "Todos se han cumplido, como veréis ahora en la demostración."
→ *"Héctor os cuenta cómo está construida por dentro."* **(cambio de voz)**

## 6 · Cómo está construida — *Héctor* · ~1 min
- "Gracias. Es una arquitectura web cliente-servidor. El servidor es **Node.js con
  Express**, todo en JavaScript."
- "Las vistas se generan en el servidor con **EJS y Tailwind**; los datos en
  **PostgreSQL** sobre Supabase."
- "Y el **tiempo real** —mensajería y avisos— con **Pusher**."
→ *"Un punto al que dimos especial importancia: la seguridad."*

## 7 · Seguridad y privacidad — *Héctor* · ~1 min
- "Manejamos datos sensibles, incluso de menores, así que la seguridad fue un
  **requisito de diseño**, no un parche al final."
- "Contraseñas cifradas con bcrypt, control de acceso por roles, protección CSRF y
  cabeceras con Helmet, validación de todo lo que entra y **consultas
  parametrizadas** contra inyección SQL."
- "Y las operaciones críticas van dentro de **transacciones**, para no dejar datos
  a medias."
→ *"Pero lo mejor es verlo funcionando. Vamos con la demo."*

## 8 · DEMO EN VIVO — *ambos* · ~6 min (cronometrada)
> Esta diapositiva ("Demo · La app en funcionamiento") se queda de fondo mientras
> mostráis la app real. **Recorrido cerrado y cronometrado** — si un paso se alarga,
> se corta y se sigue. El objetivo es **enseñar las pantallas**, no demostrar que
> sabéis rellenarlas.

1. **Login y roles** *(Héctor) · 60 s* — entrar como administración y como
   profesorado; única idea: **el menú cambia** según el rol. No tocar nada más.
2. **El curso ya configurado** *(Héctor) · 75 s* — **no rellenéis el asistente en
   vivo.** Abrid el asistente, enseñad **la primera pantalla** para que se vea cómo
   guía paso a paso, decid de palabra *"detecta conflictos y guarda todo en una sola
   transacción"*, y mostrad el **resultado ya hecho** (etapas, grupos y asignaturas
   listados). Salir.
3. **Académico: notas y asistencia** *(José) · 90 s* — abrir **una** clase. En la
   **rejilla de notas**, editar **una sola celda** para que se vea que se puede, y
   parar. En **asistencia**, marcar **un** alumno y enseñar la pantalla. Nada más.
4. **Comunicación en tiempo real** *(José) · 60 s* — dos ventanas ya abiertas;
   enviar **un** mensaje y que se vea **llegar al instante** en la otra. Ese es el
   "wow", no os entretengáis después.
5. **Panel de dirección** *(cualquiera) · 45 s* — abrir el panel, señalar
   **indicadores y gráficos** con la mano, una frase de cierre. Fin.

**Antes de empezar (imprescindible):** sesión iniciada o **pestañas ya abiertas en
cada pantalla** (login, asistente-resultado, clase, chat ×2, dirección) para saltar
de una a otra sin cargar ni buscar; datos demo cargados (`npm run seed`); servidor
levantado. Cuanto menos naveguéis en vivo, menos tiempo perdéis. Si algo falla,
tiráis del **Anexo de capturas** del final.
→ *"Volvemos a las diapositivas para terminar."*

## 9 · Líneas futuras — *José* · ~45 s
- "El proyecto queda abierto a crecer: **portal para familias**, avisos por correo,
  más informes para dirección, evolucionar el frontend a una **SPA con Angular**,
  accesibilidad e internacionalización, y **despliegue continuo (CI/CD)**."
→ *"Para cerrar…"*

## 10 · En resumen / Gracias — *Héctor* · ~45 s
- "En resumen: una aplicación **completa, funcional y segura** que resuelve un
  problema real de un centro."
- "Y que integra, en un solo producto, las competencias del ciclo: sistemas, redes,
  bases de datos, seguridad y desarrollo."
- "**Muchas gracias.** Quedamos a vuestra disposición para cualquier pregunta."

---

## Anexo (diapositivas 11–16) — no se presentan
Son el **respaldo** por si la demo en vivo falla (login, asistente, calificaciones,
mensajería, dirección). Pasáis a ellas solo si hace falta.

## Por si el tribunal pregunta (respuestas de 1 línea)
- **¿Por qué no una SPA / Angular?** SSR con EJS simplifica la arquitectura y sobra
  para una herramienta interna; queda como línea futura usar el servidor como API.
- **¿Cómo funciona el tiempo real?** Canales privados por usuario en Pusher; el
  servidor publica el evento y el navegador lo recibe sin recargar. Si Pusher no
  está, la app sigue funcionando (degradación elegante).
- **¿Y los datos de menores?** Acceso por roles, cifrado, validación y consultas
  parametrizadas; nada de datos en claro.
- **¿Trabajo en equipo?** Control de versiones con Git y reparto por módulos.

---

### Nota
En la diapositiva 2 el texto pone *"Un cada curso de un centro, genera…"* —
revisa esa frase (mejor: **"Cada curso, un centro genera muchísima información y
tareas administrativas."**).
