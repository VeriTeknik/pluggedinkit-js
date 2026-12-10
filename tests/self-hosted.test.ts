import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { PluggedInClient } from '../src';

describe('Self-hosted SDK connection', () => {
  it('uses the configured base URL and sends the current API key', async () => {
    const requests: { url?: string; authorization?: string }[] = [];
    const documentList = { documents: [], total: 0, limit: 1, offset: 0 };
    const server = createServer((request, response) => {
      requests.push({ url: request.url, authorization: request.headers.authorization });
      response.writeHead(200, { 'Content-Type': 'application/json', Connection: 'close' });
      response.end(JSON.stringify(documentList));
    });

    jest.replaceProperty(process, 'env', {
      ...process.env,
      no_proxy: '127.0.0.1',
    });

    try {
      await new Promise<void>((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
      });
      const { port } = server.address() as AddressInfo;
      const client = new PluggedInClient({
        apiKey: 'test-key',
        baseUrl: 'http://127.0.0.1:' + port + '/pluggedin/',
        timeout: 2000,
      });

      await expect(client.documents.list({ limit: 1 })).resolves.toEqual(documentList);
      client.setApiKey('rotated-test-key');
      await expect(client.documents.list({ limit: 1 })).resolves.toEqual(documentList);

      expect(requests).toEqual([
        { url: '/pluggedin/api/documents?limit=1', authorization: 'Bearer test-key' },
        { url: '/pluggedin/api/documents?limit=1', authorization: 'Bearer rotated-test-key' },
      ]);
    } finally {
      jest.restoreAllMocks();
      if (server.listening) {
        await new Promise<void>((resolve, reject) => {
          server.close(error => error ? reject(error) : resolve());
        });
      }
    }
  });
});
