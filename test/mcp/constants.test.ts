import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MATH_CONSTANTS } from '../../src/domain/constants.js';
import { CONSTANTS_TEMPLATE, constantUri } from '../../src/mcp/resources/constants.js';
import { type Harness, startHarness } from '../helpers/harness.js';

describe('constants resource template', () => {
  let harness: Harness;

  beforeEach(async () => {
    harness = await startHarness();
  });

  afterEach(async () => {
    await harness.close();
  });

  it('is listed as a JSON resource template', async () => {
    const { resourceTemplates } = await harness.client.listResourceTemplates();
    expect(resourceTemplates).toEqual([
      expect.objectContaining({
        uriTemplate: CONSTANTS_TEMPLATE,
        name: 'constant',
        title: 'Constante matemática',
        mimeType: 'application/json',
      }),
    ]);
  });

  it('lists one resource per constant', async () => {
    const { resources } = await harness.client.listResources();
    const constants = resources.filter(({ uri }) => uri.startsWith('calc://constants/'));
    expect(constants).toEqual(
      MATH_CONSTANTS.map(({ name, title, description }) =>
        expect.objectContaining({
          uri: `calc://constants/${name}`,
          name,
          title,
          description,
          mimeType: 'application/json',
        }),
      ),
    );
  });

  it.each(MATH_CONSTANTS)('calc://constants/$name returns its value as JSON', async (constant) => {
    const uri = constantUri(constant.name);
    const { contents } = await harness.client.readResource({ uri });
    expect(contents).toHaveLength(1);
    expect(contents[0]).toMatchObject({ uri, mimeType: 'application/json' });
    const text = (contents[0] as { text: string }).text;
    expect(JSON.parse(text)).toEqual({
      name: constant.name,
      title: constant.title,
      value: constant.value,
      description: constant.description,
    });
  });

  it('rejects an unknown constant as resource not found', async () => {
    await expect(harness.client.readResource({ uri: 'calc://constants/tau' })).rejects.toThrow(
      /No existe la constante calc:\/\/constants\/tau\. Constantes disponibles: pi, e, phi/,
    );
  });

  it('completes the name variable', async () => {
    const { completion } = await harness.client.complete({
      ref: { type: 'ref/resource', uri: CONSTANTS_TEMPLATE },
      argument: { name: 'name', value: 'l' },
    });
    expect(completion.values).toEqual(['ln2', 'ln10']);
  });
});
