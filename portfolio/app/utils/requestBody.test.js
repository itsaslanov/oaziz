import { describe, expect, it } from 'vitest';
import { readJsonObject } from './requestBody';

const requestWithJson = (json) => ({ json });

describe('readJsonObject', () => {
  it('returns the parsed JSON object', async () => {
    const result = await readJsonObject(requestWithJson(async () => ({ id: 'a' })));
    expect(result).toEqual({ body: { id: 'a' } });
  });

  it('rejects malformed JSON', async () => {
    const result = await readJsonObject(
      requestWithJson(async () => {
        throw new SyntaxError('Unexpected token');
      })
    );
    expect(result).toEqual({ error: 'Invalid JSON body.' });
  });

  it('rejects null, arrays, and primitives', async () => {
    for (const value of [null, [], 'text', 42]) {
      const result = await readJsonObject(requestWithJson(async () => value));
      expect(result).toEqual({ error: 'Invalid request body.' });
    }
  });
});
