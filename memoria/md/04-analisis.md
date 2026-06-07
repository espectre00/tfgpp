# 3. Análisis

## 3.1. Situación de partida y necesidades

Antes de diseñar la solución se analizó cómo se desarrolla habitualmente el trabajo de gestión en un centro y qué carencias presenta. De ese análisis surgieron los problemas que el sistema debe resolver:

- **Información dispersa.** Los datos del alumnado, las calificaciones o las incidencias suelen vivir en hojas de cálculo independientes, sin relación entre sí y difíciles de mantener al día.
- **Comunicación poco trazable.** Los avisos al claustro circulan por correo o por aplicaciones de mensajería personales, sin forma de saber quién los ha leído.
- **Configuración académica propensa a errores.** Preparar un curso (grupos, asignaturas, horarios, aulas) a mano es laborioso y es fácil que aparezcan solapamientos de profesorado, de grupo o de aula.
- **Falta de control de acceso.** Sin un sistema de permisos, cualquier persona con acceso al fichero puede ver o modificar información que no le corresponde.
- **Ausencia de una visión de conjunto.** La dirección carece de un cuadro de mando que resuma de un vistazo el estado del centro.

La solución propuesta responde a cada una de estas carencias con un sistema centralizado, con permisos por rol, con un asistente que valida la configuración académica y con paneles de seguimiento.

## 3.2. Actores del sistema

El sistema define tres **roles** de usuario, validados en el código a través de una lista cerrada de roles permitidos, y un **permiso adicional** que habilita el acceso al panel de dirección y que puede concederse a cualquier usuario con independencia de su rol.

*Tabla 1. Actores del sistema y sus responsabilidades.*

| Actor | Rol técnico | Responsabilidades principales |
|---|---|---|
| **Administración** | `admin` | Configura el curso académico, gestiona usuarios y permisos, administra la identidad del centro y tiene acceso transversal a la práctica totalidad de los módulos. |
| **Profesorado** | `profesor` | Evalúa y controla la asistencia de su alumnado, registra incidencias y partes, participa en la comunicación interna y gestiona su agenda y su horario. |
| **Secretaría** | `secretaria` | Gestiona el registro y los movimientos del alumnado (altas, matrículas, archivado) y participa en la comunicación interna. |
| **Dirección** | *permiso* `canViewManagementDashboard` | Acceso al panel de dirección con información agregada del centro. Es un permiso que se activa por usuario, no un rol independiente. |

![Figura 5. Listado de usuarios.](../img/captura-usuarios-lista.png)

*Figura 5. Listado de usuarios con sus roles y el indicador de acceso al panel de dirección.*

## 3.3. Requisitos funcionales

A partir del análisis se definieron los siguientes requisitos funcionales, agrupados por área. Cada uno se materializa en un módulo de la aplicación (descrito en el capítulo 6).

**Acceso y usuarios**
- RF-01. El sistema permitirá iniciar y cerrar sesión mediante usuario/correo y contraseña.
- RF-02. El sistema restringirá cada funcionalidad según el rol del usuario.
- RF-03. La administración podrá crear, editar, activar/desactivar usuarios y restablecer sus contraseñas.
- RF-04. Cada usuario podrá gestionar su perfil y su foto.

**Configuración académica**
- RF-05. La administración podrá definir cursos académicos, etapas, niveles, grupos, asignaturas, aulas, franjas horarias y días lectivos.
- RF-06. El sistema ofrecerá un asistente guiado para configurar el curso paso a paso.
- RF-07. El sistema asignará profesorado y tutorías a los grupos y asignaturas.
- RF-08. El sistema detectará conflictos de planificación (solapes de profesor, grupo o aula; sesiones sin aula o sin docente).
- RF-09. El sistema registrará una auditoría de los cambios de configuración.

**Seguimiento académico**
- RF-10. El profesorado podrá organizar la evaluación en categorías y tareas, y calificar al alumnado.
- RF-11. El profesorado podrá registrar la asistencia por sesión (presente, ausente, retraso, justificada).
- RF-12. El sistema permitirá registrar observaciones académicas del alumnado.

**Alumnado**
- RF-13. La secretaría podrá registrar alumnado, gestionar sus matrículas y archivarlo o reactivarlo.

**Incidencias y partes**
- RF-14. Cualquier usuario podrá registrar incidencias técnicas, asignarlas y cambiar su estado, con historial.
- RF-15. El sistema permitirá registrar partes de conducta con su estado e historial.

**Comunicación**
- RF-16. El sistema permitirá publicar comunicados globales y registrar qué usuarios los han leído.
- RF-17. El sistema ofrecerá mensajería privada y de grupo con entrega en tiempo real y contador de mensajes no leídos.
- RF-18. El sistema dispondrá de un centro de notificaciones.

**Planificación y dirección**
- RF-19. El sistema mostrará una agenda con eventos del centro y personales, y la gestión de horarios.
- RF-20. La dirección dispondrá de un panel con indicadores agregados del centro.

## 3.4. Requisitos no funcionales

- **RNF-01. Seguridad.** Las contraseñas se almacenarán cifradas; las operaciones que modifican datos estarán protegidas frente a CSRF; se aplicarán cabeceras de seguridad HTTP; las entradas se validarán y las consultas serán parametrizadas.
- **RNF-02. Privacidad y control de acceso.** El acceso a cada dato estará condicionado al rol y los permisos del usuario.
- **RNF-03. Usabilidad.** La interfaz será coherente, responsiva y comprensible, con una navegación común a todos los módulos.
- **RNF-04. Rendimiento.** El acceso a la base de datos se realizará mediante un *pool* de conexiones; las vistas con mucho movimiento (mensajería, notificaciones) se actualizarán en tiempo real para evitar recargas.
- **RNF-05. Mantenibilidad.** El código se organizará por capas (rutas, controladores, servicios y modelos) y por módulos funcionales.
- **RNF-06. Portabilidad.** La aplicación se ejecutará sobre Node.js y PostgreSQL, sin dependencias de un sistema operativo concreto, y su configuración se externalizará mediante variables de entorno.
- **RNF-07. Fiabilidad.** Las operaciones que afectan a varias tablas se ejecutarán dentro de transacciones para preservar la consistencia.

## 3.5. Estudio de alternativas

Existen plataformas comerciales de gestión escolar (por ejemplo, sistemas de gestión integral autonómicos o productos privativos), pero presentan inconvenientes para el objetivo de este proyecto: son cerradas, no adaptables al flujo concreto del centro y, sobre todo, no permiten demostrar el desarrollo técnico que persigue un proyecto de ciclo. Por ese motivo se descartó adoptar una herramienta existente y se optó por un **desarrollo propio**, que ofrece control total sobre el modelo de datos, la seguridad y las funcionalidades, y que constituye el verdadero objeto de evaluación del proyecto.

En cuanto a las alternativas **tecnológicas**, la justificación detallada de las decisiones (lenguaje, framework, base de datos y bibliotecas) se desarrolla en el capítulo 4.
