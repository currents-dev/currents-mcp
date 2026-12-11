import { expect, it, vi } from 'vitest';
import { fetchApi } from '../../lib/request';
import { listAuditLogTool } from './list-audit-log';

vi.mock('../../lib/request', () => ({ fetchApi: vi.fn() }));

const page = {
  status: 'OK',
  has_more: false,
  data: [
    {
      id: '000000000000000000000001',
      cursor: '100.000000000000000000000001',
      timestamp: '1970-01-01T00:00:00.100Z',
      event: 'grant.revoked',
      group: 'Members & access',
      label: 'Revoke grant',
      outcome: 'succeeded',
      actor: { type: 'recorded', userId: null, display: null },
      credential: null,
      credentialType: null,
      subject: { userId: 'masked', email: 'masked@example.test' },
      target: null,
      changes: null,
    },
  ],
};

it('returns one page and preserves the API defaults', async () => {
  vi.mocked(fetchApi).mockResolvedValue({ ok: true, data: page });
  const result = await listAuditLogTool.handler({});
  expect(fetchApi).toHaveBeenLastCalledWith('/audit-log');
  expect(JSON.parse(result.content[0].text)).toEqual(page);
});

it.each(['starting_after', 'ending_before'])(
  'maps filters and %s to the API query',
  async (cursor) => {
    vi.mocked(fetchApi).mockResolvedValue({ ok: true, data: page });
    const filters = {
      events: ['grant.revoked', 'action.created'],
      groups: ['Actions', 'Members & access'],
      search: 'A&B + C',
      actor_user_id: 'admin',
      project_id: 'project',
      target_id: 'target',
      date_start: '2026-01-01T09:00:00+03:00',
      date_end: '2026-01-01',
      limit: 1,
      [cursor]: page.data[0].cursor,
    };
    await listAuditLogTool.handler(listAuditLogTool.schema.parse(filters));
    const url = new URL(
      vi.mocked(fetchApi).mock.lastCall![0],
      'http://localhost'
    );
    expect(url.pathname).toBe('/audit-log');
    expect([...url.searchParams.entries()].sort()).toEqual(
      [
        ['events[]', 'grant.revoked'],
        ['events[]', 'action.created'],
        ['groups[]', 'Actions'],
        ['groups[]', 'Members & access'],
        ['search', 'A&B + C'],
        ['actor_user_id', 'admin'],
        ['project_id', 'project'],
        ['target_id', 'target'],
        ['date_start', '2026-01-01T09:00:00+03:00'],
        ['date_end', '2026-01-01'],
        ['limit', '1'],
        [cursor, page.data[0].cursor],
      ].sort()
    );
  }
);

it('rejects two cursors', () => {
  expect(
    listAuditLogTool.schema.safeParse({
      starting_after: 'a',
      ending_before: 'b',
    }).success
  ).toBe(false);
});

it.each([
  ['insufficient_role', 'organization admin'],
  ['insufficient_scope', 'token with the audit:read scope'],
  [
    'user_credential_required',
    'API keys cannot read the audit log. Use an organization admin’s OAuth or personal access token',
  ],
])('explains how to resolve %s', async (code, advice) => {
  vi.mocked(fetchApi).mockResolvedValue({
    ok: false,
    method: 'GET',
    path: '/audit-log',
    status: 403,
    body: { code },
  });
  const result = await listAuditLogTool.handler({});
  expect(result).toMatchObject({ isError: true });
  expect(result.content[0].text).toContain(advice);
});
