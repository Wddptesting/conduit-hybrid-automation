/**
 * Local mock of the Billing API
 *
 * BillingClient calls fetch() from Node.js, which page.route() cannot intercept,
 * so the tests talk to this HTTP server instead. It listens only on 127.0.0.1 and
 * keeps data in memory. Start a new server for each test to get clean sample data.
 *
 * It checks only that the customer of a new invoice exists. It does not calculate
 * or validate amounts, and it is not a model of a real billing system.
 */

import { createServer, IncomingMessage, ServerResponse } from 'http';
import { AddressInfo } from 'net';
import { SAMPLE_CUSTOMERS, SAMPLE_INVOICES } from '../fixtures/billing-fixtures';

type StoredRecord = Record<string, any> & { id: string };

export interface BillingMockServer {
  url: string;
  close(): Promise<void>;
}

// Dates become ISO strings, as in a real JSON API, and the shared fixtures stay unchanged.
function copyAsJson(records: object[]): StoredRecord[] {
  return JSON.parse(JSON.stringify(records));
}

function sendJson(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify(body));
}

async function readJson(request: IncomingMessage): Promise<Record<string, any>> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    chunks.push(chunk as Buffer);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export async function startBillingMockServer(): Promise<BillingMockServer> {
  const invoices = copyAsJson(SAMPLE_INVOICES);
  const customers = copyAsJson(SAMPLE_CUSTOMERS);
  let lastNumber = 0;

  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const url = new URL(request.url || '/', 'http://127.0.0.1');
    const [, resource, id, ...rest] = url.pathname.split('/');
    const records = resource === 'invoices' ? invoices : resource === 'customers' ? customers : undefined;
    const route = `${request.method} ${id === undefined ? 'list' : 'item'}`;

    // 501 keeps a wrong address or method distinct from a missing record (404).
    if (!records || rest.length > 0) {
      return sendJson(response, 501, { error: `Not mocked: ${request.method} ${url.pathname}` });
    }

    if (route === 'GET list') {
      const filters = ['status', 'customerId'].filter(name => url.searchParams.has(name));
      return sendJson(response, 200, records.filter(
        record => filters.every(name => record[name] === url.searchParams.get(name))
      ));
    }

    if (route === 'POST list') {
      const body = await readJson(request);
      if (records === invoices && !customers.some(customer => customer.id === body.customerId)) {
        return sendJson(response, 400, { error: 'Unknown customer' });
      }

      lastNumber += 1;
      const now = new Date().toISOString();
      const record: StoredRecord = {
        ...body,
        id: `${records === invoices ? 'inv' : 'cust'}_mock_${lastNumber}`,
        createdAt: now,
        updatedAt: now
      };
      records.push(record);
      return sendJson(response, 201, record);
    }

    const record = records.find(item => item.id === id);

    if (route === 'GET item') {
      return record
        ? sendJson(response, 200, record)
        : sendJson(response, 404, { error: 'Record not found' });
    }

    if (route === 'PUT item' && records === invoices) {
      if (!record) {
        return sendJson(response, 404, { error: 'Record not found' });
      }
      Object.assign(record, await readJson(request), { id: record.id, updatedAt: new Date().toISOString() });
      return sendJson(response, 200, record);
    }

    return sendJson(response, 501, { error: `Not mocked: ${request.method} ${url.pathname}` });
  }

  const server = createServer((request, response) => {
    handle(request, response).catch(error => sendJson(response, 400, { error: String(error) }));
  });

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    close: () => new Promise<void>((resolve, reject) => {
      server.close(error => (error ? reject(error) : resolve()));
      server.closeAllConnections();
    })
  };
}
