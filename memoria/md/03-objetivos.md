# 2. Objetivos

## 2.1. Objetivo general

Diseñar y desarrollar una aplicación web de *backoffice*, segura y modular, que centralice la gestión académica, administrativa y de comunicación interna de un centro educativo, proporcionando a cada perfil de usuario las herramientas que necesita para su trabajo diario.

## 2.2. Objetivos específicos

Para alcanzar el objetivo general, se plantean los siguientes objetivos específicos, formulados de manera que sea posible verificar su cumplimiento:

1. **Implementar un sistema de autenticación y de control de acceso por roles** que distinga, como mínimo, los perfiles de administración, profesorado y secretaría, y que restrinja cada funcionalidad al perfil correspondiente.

2. **Modelar y construir una base de datos relacional** normalizada que represente fielmente el dominio del centro (cursos, etapas, niveles, grupos, asignaturas, profesorado, alumnado, calificaciones, asistencia, incidencias, partes, comunicaciones y eventos), garantizando la integridad de los datos.

3. **Desarrollar un módulo de configuración académica** que permita definir la estructura del curso (etapas, niveles, grupos, asignaturas, horarios y aulas), incluyendo un **asistente guiado** que reduzca los errores de la configuración manual y detecte conflictos de planificación.

4. **Desarrollar el módulo académico de seguimiento del alumnado**: gestión de calificaciones por categorías y tareas, control de asistencia y registro de observaciones.

5. **Implementar la gestión de incidencias técnicas y de partes de conducta**, ambas con seguimiento de estado e historial de cambios para garantizar la trazabilidad.

6. **Construir un sistema de comunicación interna** que combine comunicados globales con seguimiento de lectura y una mensajería privada y de grupo con entrega **en tiempo real**.

7. **Proporcionar herramientas de planificación**: una agenda con calendario para eventos del centro y personales, y la gestión de horarios.

8. **Ofrecer a la dirección un panel con información agregada** sobre el estado del centro, apoyado en visualizaciones gráficas.

9. **Aplicar medidas de seguridad acordes al tratamiento de datos sensibles**: cifrado de contraseñas, protección frente a CSRF, cabeceras de seguridad, validación de entradas y consultas parametrizadas frente a inyección SQL.

10. **Garantizar la calidad y la mantenibilidad del código** mediante una arquitectura por capas, una organización modular y una batería de pruebas de integración automatizadas.
