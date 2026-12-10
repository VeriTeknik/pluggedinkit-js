import axios from 'axios';
import { PluggedInClient } from '../src';

describe('PluggedInClient request timeout', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    ['omitted', {}, 30000],
    ['disabled', { timeout: 0 }, 0],
    ['custom', { timeout: 1500 }, 1500],
  ])('passes the %s timeout to Axios', (_label, config, expected) => {
    const create = jest.spyOn(axios, 'create');

    const client = new PluggedInClient({ apiKey: 'test-api-key', ...config });

    expect(client.getConfig().timeout).toBe(expected);
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ timeout: expected }));
  });
});
