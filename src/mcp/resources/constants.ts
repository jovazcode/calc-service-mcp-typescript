import {
  type McpServer,
  ResourceNotFoundError,
  ResourceTemplate,
} from '@modelcontextprotocol/server';
import {
  constantNamesStartingWith,
  findConstant,
  MATH_CONSTANTS,
  type MathConstant,
} from '../../domain/constants.js';

/** URI template of the constants, as clients see it. */
export const CONSTANTS_TEMPLATE = 'calc://constants/{name}';

const MIME_TYPE = 'application/json';

/** URI of the constant called `name`. */
export const constantUri = (name: string): string => `calc://constants/${name}`;

/** JSON body of a constant resource. */
const body = ({ name, title, description, value }: MathConstant): string =>
  JSON.stringify({ name, title, value, description });

/**
 * Registers `calc://constants/{name}`: one read-only JSON resource per entry
 * of {@link MATH_CONSTANTS}, listed by `resources/list` and with
 * completion for `{name}`. An unknown name is a `ResourceNotFoundError`
 * (resources have no `isError` result like tools).
 */
export function registerConstants(server: McpServer): void {
  server.registerResource(
    'constant',
    new ResourceTemplate(CONSTANTS_TEMPLATE, {
      list: () => ({
        resources: MATH_CONSTANTS.map(({ name, title, description }) => ({
          uri: constantUri(name),
          name,
          title,
          description,
          mimeType: MIME_TYPE,
        })),
      }),
      complete: { name: (value) => constantNamesStartingWith(value) },
    }),
    {
      title: 'Constante matemática',
      description:
        'Valor y descripción de una constante matemática (pi, e, phi, sqrt2, ln2, ln10) en JSON.',
      mimeType: MIME_TYPE,
    },
    (uri, { name }) => {
      // `{name}` is a simple variable, so it is always a single string.
      const constant = findConstant(String(name));
      if (!constant) {
        throw new ResourceNotFoundError(
          uri.href,
          `No existe la constante ${uri.href}. Constantes disponibles: ${MATH_CONSTANTS.map((c) => c.name).join(', ')}.`,
        );
      }
      return { contents: [{ uri: uri.href, mimeType: MIME_TYPE, text: body(constant) }] };
    },
  );
}
