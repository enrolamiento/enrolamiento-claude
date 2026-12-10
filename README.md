# Enrolamiento para Claude

El plugin oficial de [Enrolamiento](https://www.enrolamiento.cl) para Claude. Permite que Claude consulte, **en solo
lectura**, sus certificaciones de empresas ante el SII de Chile, los datos de cada empresa según el SII y sus
respaldos MiPyme, con su cuenta de la API de Enrolamiento.

Usted pregunta en lenguaje natural («¿cómo va la certificación de 11111111-1?») y Claude consulta su cuenta y le
responde.

> **En piloto.** Su cuenta tiene que tener el conector habilitado: escriba a soporte@enrolamiento.cl con el usuario
> de su cuenta de la API.

## Qué trae

- **Un conector** al servidor MCP de Enrolamiento, `https://mcp.enrolamiento.cl/mcp`. El plugin no trae código ni
  ejecuta nada en su máquina: solo declara esa dirección.
- **Dos skills**, que le enseñan a Claude a usar el conector:
  - `seguir-certificacion`: leer el estado de una certificación y decir qué falta y a quién le toca.
  - `diagnosticar`: explicar un error de una consulta y qué hacer.

| Herramienta | Qué responde |
|---|---|
| `ver_certificacion` | El estado de la certificación de una empresa: etapa, paso en el SII, errores y avance |
| `buscar_certificaciones` | El listado de sus certificaciones, con filtros por RUT, fechas, estado y etapa |
| `estadisticas` | Cuántas certificaciones tiene en total, en proceso, completadas o con error |
| `ver_empresa` | Los datos de una empresa según el SII; consulta al SII en vivo |
| `ver_respaldos` | Los respaldos MiPyme de una empresa y el estado de cada uno |

## Qué no hace

- **No escribe nada.** No crea, inicia ni modifica certificaciones, no pide ni anula folios y no declara
  cumplimiento. Eso se hace en el portal o por la API.
- **No consulta folios ni CAF**, y **no descarga respaldos**: muestra su estado.
- **No ve su llave.** Claude nunca recibe su `APIKey`, sus certificados ni sus contraseñas.

## Instalar

En Claude Code:

```sh
claude plugin marketplace add enrolamiento/enrolamiento-claude
claude plugin install enrolamiento@enrolamiento
```

Para actualizar: `claude plugin update enrolamiento@enrolamiento`.

Si solo quiere el conector, sin las skills, agréguelo a mano en claude.ai, en **Customize › Connectors › Add custom
connector**, con la dirección `https://mcp.enrolamiento.cl/mcp`.

## Primer uso

1. La primera vez, Claude lo manda a iniciar sesión en el conector. Cree su cuenta con su correo y una contraseña.
2. Claude le da el enlace a la página de vínculo, `https://mcp.enrolamiento.cl/vincular`. Ahí escribe el usuario de
   su cuenta de la API y su `APIKey`.
3. Vuelva a la conversación y repita la pregunta.

Escriba su llave **solo en esa página**, nunca en una conversación. Para desvincular, abra la misma página y
presione **Desvincular**: la llave guardada se borra.

## Qué datos salen y hacia dónde

Este plugin se comunica con **un solo destino**: `mcp.enrolamiento.cl`, el servidor de Enrolamiento. No instala
programas, no lee archivos de su máquina y no manda nada a terceros por su cuenta.

- **Hacia Enrolamiento** van las consultas que Claude hace por usted: el RUT de una empresa, filtros de búsqueda y
  su identidad en el conector. Enrolamiento guarda su `APIKey` cifrada, asociada solo a su usuario, y un registro de
  cada consulta (qué herramienta, sobre qué RUT, con qué resultado) por 30 días.
- **Hacia Anthropic** va lo que Claude le muestra, porque Claude lo procesa: RUT y razón social de las empresas de
  su cuenta, el estado y los errores de sus certificaciones, los datos de una empresa según el SII y, solo si usted
  lo pide, el nombre y el RUT de sus representantes legales. Queda sujeto a las condiciones de Anthropic.
- **Nunca salen** su `APIKey`, sus certificados digitales ni sus contraseñas, ni los archivos de los respaldos.

El detalle está en la [política de privacidad del conector](https://www.enrolamiento.cl/privacidad/conector/). El
plugin no está pensado para menores de 18 años.

## Documentación y soporte

- Guía completa, con ejemplos y límites: [developers.enrolamiento.cl/docs/conector-mcp](https://developers.enrolamiento.cl/docs/conector-mcp/).
- Soporte: soporte@enrolamiento.cl, en horario hábil de Chile. Nunca nos mande su `APIKey`.
- Para reportar una vulnerabilidad, siga la [política de seguridad](https://github.com/enrolamiento/.github/blob/main/SECURITY.md).

## Licencia

[MIT](LICENSE).
