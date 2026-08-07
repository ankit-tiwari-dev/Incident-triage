import { expect, test, type Page } from '@playwright/test';

type Incident = {
  id: string;
  title: string;
  service: string;
  severity: 'P0' | 'P1' | 'P2' | 'P3';
  status: 'open' | 'investigating' | 'resolved';
  version: number;
  createdAt: string;
  updatedAt: string;
};

const initialIncidents: Incident[] = [
  {
    id: 'incident-newest',
    title: 'Payment API Down',
    service: 'payment-service',
    severity: 'P0',
    status: 'open',
    version: 1,
    createdAt: '2026-08-07T10:00:00.000Z',
    updatedAt: '2026-08-07T10:00:00.000Z',
  },
  {
    id: 'incident-older',
    title: 'Cache Miss Spike',
    service: 'cache-service',
    severity: 'P2',
    status: 'resolved',
    version: 2,
    createdAt: '2026-08-07T09:00:00.000Z',
    updatedAt: '2026-08-07T09:30:00.000Z',
  },
];

function summary(incidents: Incident[]) {
  return {
    total: incidents.length,
    open: incidents.filter((incident) => incident.status === 'open').length,
    investigating: incidents.filter((incident) => incident.status === 'investigating').length,
    resolved: incidents.filter((incident) => incident.status === 'resolved').length,
    combinedP0P1: incidents.filter((incident) => incident.severity === 'P0' || incident.severity === 'P1').length,
  };
}

async function mockIncidentApi(page: Page) {
  let incidents = [...initialIncidents];

  await page.route('**/api/incidents**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());

    if (url.pathname === '/api/incidents/summary') {
      await route.fulfill({ json: summary(incidents) });
      return;
    }

    if (request.method() === 'GET') {
      const search = url.searchParams.get('search')?.toLowerCase() ?? '';
      const status = url.searchParams.get('status');
      const severity = url.searchParams.get('severity');
      const filtered = incidents.filter((incident) =>
        incident.title.toLowerCase().includes(search) &&
        (!status || incident.status === status) &&
        (!severity || incident.severity === severity)
      );
      await route.fulfill({ json: filtered });
      return;
    }

    if (request.method() === 'POST') {
      const body = request.postDataJSON() as Pick<Incident, 'title' | 'service' | 'severity'>;
      const normalizedTitle = body.title.trim().toLowerCase();
      const normalizedService = body.service.trim().toLowerCase();
      const duplicate = incidents.some((incident) =>
        incident.status !== 'resolved' &&
        incident.title.trim().toLowerCase() === normalizedTitle &&
        incident.service.trim().toLowerCase() === normalizedService
      );

      if (duplicate) {
        await route.fulfill({
          status: 409,
          json: {
            code: 'DUPLICATE_INCIDENT',
            message: 'An unresolved incident already exists for this service with the same title.',
          },
        });
        return;
      }

      const created: Incident = {
        id: `incident-${incidents.length + 1}`,
        ...body,
        title: body.title.trim(),
        service: body.service.trim(),
        status: 'open',
        version: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      incidents = [created, ...incidents];
      await route.fulfill({ status: 201, json: created });
      return;
    }

    await route.fulfill({ status: 405, json: { code: 'METHOD_NOT_ALLOWED', message: 'Unsupported request.' } });
  });
}

test.beforeEach(async ({ page }) => {
  await mockIncidentApi(page);
});

test('renders backend summary, newest-first incidents, and backend-filtered results', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByText('Total Incidents')).toBeVisible();
  await expect(page.getByText('Payment API Down')).toBeVisible();
  await expect(page.getByText('Cache Miss Spike')).toBeVisible();

  const rows = page.locator('tbody tr');
  await expect(rows.first()).toContainText('Payment API Down');

  await page.getByPlaceholder('Search by incident title...').fill('Cache');
  await expect(page.getByText('Cache Miss Spike')).toBeVisible();
  await expect(page.getByText('Payment API Down')).not.toBeVisible();
});

test('shows duplicate errors without losing the current filter or incident list', async ({ page }) => {
  await page.goto('/');
  const search = page.getByPlaceholder('Search by incident title...');
  await search.fill('Payment');
  await expect(page.getByText('Payment API Down')).toBeVisible();

  await page.getByRole('button', { name: /report incident/i }).click();
  await page.getByPlaceholder('e.g. Payment Gateway Timeout').fill(' payment api down ');
  await page.getByPlaceholder('e.g. payment-service').fill(' PAYMENT-SERVICE ');
  await page.getByRole('button', { name: 'Create Incident' }).click();

  await expect(page.getByText('Duplicate Incident')).toBeVisible();
  await expect(page.getByText('409 CONFLICT')).toBeVisible();
  await expect(search).toHaveValue('Payment');
  await expect(page.getByText('Payment API Down')).toBeVisible();
});

test('shows a success toast after creation and dismisses it automatically', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('button', { name: /report incident/i }).click();
  await page.getByPlaceholder('e.g. Payment Gateway Timeout').fill('Checkout Timeout');
  await page.getByPlaceholder('e.g. payment-service').fill('checkout-service');
  await page.getByRole('button', { name: 'Create Incident' }).click();

  const successTitle = page.getByText('Success', { exact: true });
  await expect(successTitle).toBeVisible();
  await expect(page.getByText("Incident 'Checkout Timeout' created successfully!")).toBeVisible();
  await expect(page.getByText('Checkout Timeout', { exact: true })).toBeVisible();
  await expect(successTitle).toBeHidden({ timeout: 6_000 });
});
