---
name: diagnosticar
description: Diagnosticar un error de las consultas de Enrolamiento (certificaciones, datos de empresas, respaldos MiPyme) y decir qué hacer, reintentar más tarde, corregir la consulta, pedirle algo a la empresa o escribir a soporte. Úsela cuando una herramienta de Enrolamiento devuelva un error o un código como SII_ERROR_CXN, NO_CERTIFICATE, CERT_EXPIRADO, CERT_SIN_PERMISO, FUNCION_NO_CONTRATADA o SEC_EMP_NOT_AUTHORIZED, cuando diga «límite alcanzado» o «vínculo roto», o cuando pregunten por qué falla una consulta o por qué una certificación quedó con error.
---

# Diagnosticar un error

El plugin es de **solo lectura** y **no reintenta solo**: cuando algo falla, devuelve qué pasó y qué
hacer. Si lo que se pide no es una consulta (por ejemplo, retomar una certificación con error), no hay
herramienta que lo haga: dígalo y remita al portal o a la API de Enrolamiento, sin llamar herramientas. Usted decide con el **código**, no con el texto del mensaje: el mismo código puede venir con
mensajes distintos.

Reglas generales:

- No reintente en bucle. Un reintento, cuando corresponde, va después de esperar.
- Un error que pide una acción de la empresa o del certificado no se arregla reintentando.
- Explique al usuario quién tiene que actuar: usted, la empresa, el SII o soporte.

## Errores del propio plugin

| Lo que dice | Qué pasó | Qué hacer |
|---|---|---|
| **Límite alcanzado** (del plugin) | Se alcanzó el tope de consultas por minuto, o el de consultas al SII por hora de su cuenta. | Espere. No repita enseguida. Para seguir una certificación use `ver_certificacion`, que no consulta al SII. |
| **Límite alcanzado** (de la API) | La API de Enrolamiento rechazó la llamada por exceso de pedidos. No se ejecutó. El cupo puede ser compartido con otros. | Espere al menos 60 segundos antes de repetir. |
| **Vínculo roto** | La clave de API vinculada al plugin ya no sirve; casi siempre porque se cambió en el portal. | Vuelva a vincular su cuenta en la página de vínculo del plugin, con la clave vigente. Reintentar no sirve. |
| **Sin vínculo** | Su usuario todavía no vinculó una cuenta de Enrolamiento. | Vincule la cuenta en la página de vínculo del plugin. |
| **Consultas pausadas** | El plugin está pausado para su cuenta o para todos. | No reintente; si persiste, escriba a soporte. |
| **Respuesta lenta** | La consulta al SII tardó más de lo que el plugin espera. | Es una lectura: puede repetirla una vez, más tarde. |
| **Respuesta inesperada** | La API respondió algo que no son datos (por ejemplo, una página del SII). No es un éxito. | Repita una vez, más tarde. Si se repite, escriba a soporte. |
| **Dato inválido** | Un argumento está mal, por ejemplo un RUT con dígito verificador incorrecto. | Corrija el dato. El RUT va sin puntos, con guion: `11111111-1` (la K, si la hay, en mayúscula). |

## Reintentar más tarde

| Código | Qué pasó | Qué hacer |
|---|---|---|
| `SII_ERROR_CXN` | Falla de comunicación con el SII. Es frecuente e intermitente en producción. | Espere 30 segundos y repita; si sigue, 60 y después 120, con un tope de 3 intentos. Si persiste, espere 15 minutos (la sesión con el SII se reusa ese tiempo) y repita una vez. Si sigue, soporte. |
| `FUNCION_NO_VERIFICABLE` | La API no pudo verificar en ese momento si la función está contratada. No se ejecutó. | Repita pasados unos 30 segundos. |

## Revisar y repetir una vez

| Código | Qué hacer |
|---|---|
| `SEC_USER_NOT_AUTHENTICATED` | El certificado no quedó autenticado en el SII. Puede ser una sesión vencida: repita una vez. Si se repite, revise que el certificado esté habilitado para autenticarse en el SII. |
| `CERT_ERROR` | No se pudo cargar o validar el certificado. Casi siempre es el archivo o su contraseña: revíselos (por la API o el portal, no desde el plugin) antes de repetir. |
| `ERROR_GENERAL` | Genérico. Si el mensaje dice que el RUT no es válido, corríjalo; si no, consulte el estado con `ver_certificacion` antes de repetir. |
| `UKN` | No clasificado. Repita una vez; si se repite, soporte con el RUT y la hora. |

## Requieren acción: no reintente

**Del certificado digital** (lo resuelve el titular o la empresa; desde el plugin no se carga ni se cambia
un certificado):

| Código | Qué pasó | Qué hacer |
|---|---|---|
| `CERT_EXPIRADO` | El certificado está vencido. | Renovarlo y cargar el nuevo por la API o el portal. |
| `CERT_REVOCADO` | Lo revocó su titular o la entidad emisora. | Emitir uno nuevo. |
| `CERT_NO_VALIDO` | El RUT del certificado termina en «k» minúscula. | Revocarlo y generar otro, o usar otro certificado. |
| `CERT_AUTH_NOT_CONFIGURED`, `CERT_NO_CONFIGURADO_AUTH` | El certificado no está habilitado para autenticarse en el sitio del SII. | El titular lo habilita en el SII. |
| `CERT_SIN_PERMISO` | El titular no está autorizado por la empresa en el SII. | La empresa le da el permiso en el SII, o se usa el certificado de otra persona autorizada. |
| `NO_CERTIFICATE`, `CERT_REQUERIDO` | Su cuenta no tiene un certificado digital configurado en la plataforma de Enrolamiento. `ver_empresa` consulta al SII con ese certificado: el plugin nunca recibe uno. | Configure el certificado en el portal de Enrolamiento (no desde el plugin) y vuelva a consultar. Si ya está configurado y sigue, soporte. |

**De la empresa ante el SII** (lo resuelve la empresa con el SII):

| Código | Qué pasó |
|---|---|
| `SEC_EMP_NOT_AUTHORIZED` | La empresa factura en el sistema gratuito MiPyme del SII y no está autorizada para esta modalidad. |
| `SEC_USER_BOLSII` | La empresa usa el sistema de boletas del SII. |

**De su contrato con Enrolamiento:**

| Código | Qué hacer |
|---|---|
| `FUNCION_NO_CONTRATADA` | El respaldo MiPyme se contrata aparte: actívelo en Mi plan, https://app.enrolamiento.cl/MiPlan. |

**De la consulta** (corrija y vuelva a consultar):

| Código | Qué hacer |
|---|---|
| `RESPALDO_NO_EXISTE` | No hay un respaldo con ese identificador en su cuenta. Búsquelo con `ver_respaldos` por el RUT. |
| «No existe una certificación…» | No hay certificación para ese RUT en su cuenta. Revise el RUT, o búsquelo con `buscar_certificaciones`. |

**Del SII, sin solución por reintento:** `SII_RESPUESTA_INESPERADA`: el SII devolvió algo que no se pudo
interpretar. No reintente: escriba a soporte con el RUT.

## Folios y CAF

El plugin no consulta folios ni CAF: esas consultas al SII necesitan el certificado digital de la empresa en
cada pedido, y el plugin nunca recibe certificados. Si el usuario pregunta por sus folios, sus CAF o por un
error de folios (por ejemplo `CAF_NO_ENCONTRADO` o `PARAMETRO_FUERA_DE_RANGO`), dígale que se consultan por la
API de Enrolamiento o en el portal, sin llamar herramientas: ninguna los trae.

## Una certificación con `Estado` = `Error`

No es un error de la consulta: la certificación misma tiene un problema. `ClasificacionError` dice quién
lo resuelve (`Sistema`: Enrolamiento; `Admin`: un usuario de la plataforma; `Cliente`: usted), y
`Comentario` y `CodigoError` dicen qué pasó. Cuando la causa está resuelta, la certificación se retoma con
un reinicio por la API o el portal; el plugin no reinicia. La skill `seguir-certificacion` explica las
etapas.

## Cuándo escribir a soporte

Escriba a soporte@enrolamiento.cl cuando:

- un error reintentable sigue después de los reintentos indicados;
- el código es `SII_RESPUESTA_INESPERADA`, o un error de `Sistema` en una certificación no se resuelve;
- no reconoce el código.

Incluya el RUT de la empresa, qué consultó, la hora, el código y el mensaje completo. **Nunca**
envíe su clave de API, el certificado digital ni su contraseña.
