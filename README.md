# Calc Service MCP (TypeScript)

[![ci][ci_badge]][ci_link]
[![TypeScript][typescript_badge]][typescript_link]
[![Checked with Biome][biome_badge]][biome_link]
[![License: MIT][license_badge]][license_link]

Servidor [Model Context Protocol (MCP)][mcp_link] local, escrito en TypeScript con el [SDK oficial][sdk_link], que ofrece una calculadora muy sencilla (sumar, restar, multiplicar y dividir), unas constantes matemáticas y el cambio de divisas a clientes MCP (Claude Code, Claude Desktop, MCP Inspector…) a través de **stdio**.

> [!NOTE]
> Proyecto de pruebas y aprendizaje: cuatro herramientas que operan con dos números, dos que consultan tasas de cambio en una API externa y recursos con constantes matemáticas y divisas. Sirve como base mínima para experimentar con MCP en TypeScript.

## Índice

- [Características](#características-)
- [Requisitos](#requisitos-)
- [Instalación](#instalación-)
- [Herramientas](#herramientas-)
- [Divisas](#divisas-)
- [Recursos](#recursos-)
- [Uso](#uso-)
- [Desarrollo](#desarrollo-)
- [Integración continua](#integración-continua-)
- [Contribuir](#contribuir-)
- [Licencia](#licencia-)

## Características ✨

- Transporte **stdio**: sin servidor web ni puertos abiertos.
- SDK oficial **v2** (`@modelcontextprotocol/server`), especificación MCP 2026-07-28, esquemas con [Zod][zod_link] v4.
- TypeScript estricto y solo ESM, lint y formato con [Biome][biome_link], tests con [Vitest][vitest_link] y un 100 % de cobertura.
- Tests de extremo a extremo: un cliente MCP real en el mismo proceso y otro que lanza el binario por stdio. Los tests no usan la red: las tasas de cambio salen de un fixture.

## Requisitos 📋

- [Node.js][node_link] `>= 22` (recomendado 24, ver `.nvmrc`) y npm.

## Instalación 💻

```sh
git clone https://github.com/jovazcode/calc-service-mcp-typescript.git
cd calc-service-mcp-typescript
npm ci
npm run build
```

El servidor compilado queda en `dist/index.js`.

## Herramientas 🧰

Las de cálculo reciben dos números, `a` y `b`, y devuelven `{ result }`. Las de divisas están en la sección [Divisas](#divisas-).

| Herramienta | Qué hace                                                                  |
| ----------- | ------------------------------------------------------------------------- |
| `add`       | Suma: `a + b`.                                                            |
| `subtract`  | Resta: `a - b`.                                                           |
| `multiply`  | Multiplicación: `a × b`.                                                  |
| `divide`    | División: `a / b`. Si `b` es 0, responde con el error `DIVISION_BY_ZERO`. |

Las cuatro son de solo lectura y siempre dan el mismo resultado para la misma entrada (`readOnlyHint`, `idempotentHint`) y devuelven el resultado estructurado (`structuredContent`) validado contra su `outputSchema`. Los errores llegan como resultado con `isError: true` y un texto que empieza por su código, para que el modelo pueda leerlos y corregirse: `DIVISION_BY_ZERO` y `NON_FINITE_RESULT` (el resultado se desborda a infinito).

## Divisas 💱

Dos herramientas consultan las tasas de cambio actuales en la API pública de [moneyconvert.net][moneyconvert_link], así que necesitan conexión a internet:

| Herramienta         | Entrada                              | Qué hace                                                        |
| ------------------- | ------------------------------------ | --------------------------------------------------------------- |
| `get_exchange_rate` | `currency`, `base` (por defecto EUR) | Valor actual de una divisa: cuánto vale 1 `currency` en `base`. |
| `convert_currency`  | `amount`, `from`, `to`               | Convierte un importe de la divisa `from` a la divisa `to`.      |

Las divisas se indican con su código ISO 4217 (`EUR`, `USD`, `MXN`, `JPY`…), sin distinguir mayúsculas. Si preguntas por un país, el modelo elige el código de su divisa. La API incluye además criptomonedas (`BTC`, `ETH`), metales (`XAU`) y algunos mercados paralelos (`DOLARBLUE`). El recurso `calc://currencies` devuelve en JSON la lista completa, unas 190, con el código y el nombre en español de cada una.

Las respuestas incluyen el nombre de la divisa, la tasa aplicada (`rate`), la fecha de las tasas (`updatedAt`) y el origen de los datos (`source`):

```json
{
  "amount": 100,
  "from": "EUR",
  "to": "MXN",
  "result": 2130.4854580635283,
  "rate": 21.304854580635283,
  "updatedAt": "2026-12-16T11:43:00.810164Z",
  "source": "moneyconvert.net"
}
```

- Las tasas se guardan en memoria 5 minutos, lo mismo que las cachea la propia API. Si una actualización falla, el servidor sigue respondiendo con las últimas tasas que tenga, y `updatedAt` indica de cuándo son.
- Errores: `UNKNOWN_CURRENCY` (el código no existe) y `RATES_UNAVAILABLE` (no se han podido obtener las tasas).
- Son tasas de referencia, sin garantía: no las uses para operaciones reales. El uso de la API está sujeto a los [términos de moneyconvert.net][moneyconvert_terms_link].

Ejemplo en Claude Code: «¿cuánto vale hoy un dólar?» o «convierte 250 libras a yenes».

## Recursos 📚

Además de `calc://currencies` (ver [Divisas](#divisas-)), el template `calc://constants/{name}` publica constantes matemáticas como recursos de solo lectura en JSON (`application/json`):

| URI                      | Constante               |
| ------------------------ | ----------------------- |
| `calc://constants/pi`    | Número pi (π)           |
| `calc://constants/e`     | Número e                |
| `calc://constants/phi`   | Número áureo (φ)        |
| `calc://constants/sqrt2` | Raíz cuadrada de 2 (√2) |
| `calc://constants/ln2`   | Logaritmo natural de 2  |
| `calc://constants/ln10`  | Logaritmo natural de 10 |

Cada recurso devuelve `{ name, title, value, description }`. El cliente puede listar todas las constantes y autocompletar `{name}`. Si la constante no existe, la lectura falla con un error de recurso no encontrado que enumera las disponibles.

Ejemplo en Claude Code: adjunta `@calc-service-mcp:calc://constants/pi` y pide el área de un círculo de radio 3. El modelo usará el valor de pi con `multiply`.

## Uso 🚀

> [!TIP]
> Lanza siempre el JavaScript compilado (`node dist/index.js`). Con `tsx` el arranque es más lento y la salida por stdout podría corromper el canal JSON-RPC. Recompila con `npm run build` después de cada cambio.

### Claude Code

El servidor se registra con el nombre `calc-service-mcp`. El sufijo `-typescript` solo aparece en la carpeta, el paquete y el repositorio, porque indica la tecnología con la que está hecho, y no hace falta para usarlo.

El proyecto incluye un `.mcp.json` con el servidor `calc-service-mcp`, que Claude Code detecta al abrir la carpeta. Para registrarlo a mano:

```sh
claude mcp add calc-service-mcp -- node /ruta/absoluta/calc-service-mcp-typescript/dist/index.js
```

### Otros clientes (configuración JSON)

```json
{
  "mcpServers": {
    "calc-service-mcp": {
      "command": "node",
      "args": ["/ruta/absoluta/calc-service-mcp-typescript/dist/index.js"]
    }
  }
}
```

### MCP Inspector

```sh
npm run inspector
```

Abre el inspector en el navegador y conecta con el servidor por stdio.

## Desarrollo 🛠️

| Comando                 | Qué hace                                             |
| ----------------------- | ---------------------------------------------------- |
| `npm run lint`          | Formato y lint con Biome                             |
| `npm run format`        | Aplica formato y arreglos seguros                    |
| `npm run typecheck`     | Comprobación de tipos (`tsc --noEmit`)               |
| `npm run build`         | Compila `src/` a `dist/`                             |
| `npm test`              | Compila y ejecuta los tests                          |
| `npm run test:coverage` | Tests con umbral de cobertura del 100 % (como en CI) |
| `npm run dev`           | Ejecuta `src/index.ts` con recarga (`tsx watch`)     |
| `npm run inspector`     | Abre MCP Inspector sobre `dist/index.js`             |

Estructura:

```text
src/
  index.ts       # punto de entrada stdio (sin lógica)
  server.ts      # factory createServer(): registra las herramientas y los recursos
  domain/        # operaciones, errores, constantes y divisas (sin dependencias del SDK)
  services/      # cliente de la API de tasas de cambio (con caché)
  mcp/tools/     # un módulo por herramienta MCP
  mcp/resources/ # un módulo por recurso MCP
test/            # refleja src/; helpers/harness.ts conecta un cliente MCP en el mismo proceso
  stdio.e2e.test.ts  # lanza dist/index.js por stdio
```

El proyecto incluye agent skills para Claude Code en `.claude/skills/` (`mcp-builder` y `mcp-typescript-sdk-skills`) y activa los plugins `mcp-server-dev` y `mcp-apps`.

## Integración continua ⚙️

GitHub Actions (`.github/workflows/`) ejecuta en cada push y pull request a `main`:

- `build`: lint (Biome), comprobación de tipos, compilación y tests con cobertura en Node 22 y 24.
- `spell-check`: ortografía de los Markdown en inglés y español ([CSpell][cspell_link]).
- `semantic-pull-request`: el título del PR debe seguir [Conventional Commits][conventional_commits_link].
- `dependency-review`: bloquea dependencias con vulnerabilidades o licencias no permitidas.

Dependabot mantiene al día las dependencias de npm y las actions.

## Contribuir 🤝

1. Crea una rama desde `main`.
2. Haz commits con [Conventional Commits][conventional_commits_link].
3. Abre un pull request; se integra con _squash_ cuando los checks están en verde.

## Licencia 📄

[MIT](LICENSE) © jovazcode

[ci_badge]: https://github.com/jovazcode/calc-service-mcp-typescript/actions/workflows/ci.yaml/badge.svg
[ci_link]: https://github.com/jovazcode/calc-service-mcp-typescript/actions/workflows/ci.yaml
[typescript_badge]: https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white
[typescript_link]: https://www.typescriptlang.org/
[biome_badge]: https://img.shields.io/badge/Checked_with-Biome-60a5fa?logo=biome
[biome_link]: https://biomejs.dev
[license_badge]: https://img.shields.io/badge/license-MIT-blue.svg
[license_link]: https://opensource.org/licenses/MIT
[mcp_link]: https://modelcontextprotocol.io
[sdk_link]: https://github.com/modelcontextprotocol/typescript-sdk
[zod_link]: https://zod.dev
[vitest_link]: https://vitest.dev
[node_link]: https://nodejs.org
[cspell_link]: https://cspell.org
[moneyconvert_link]: https://moneyconvert.net
[moneyconvert_terms_link]: https://moneyconvert.net/company/terms/
[conventional_commits_link]: https://www.conventionalcommits.org/es/v1.0.0/
