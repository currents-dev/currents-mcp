import { beforeEach, expect, it, vi } from 'vitest';
import { fetchApi } from '../../lib/request';
import { listActionsTool } from './list-actions';

vi.mock('../../lib/request', () => ({ fetchApi: vi.fn() }));

const page = {
  status: 'OK',
  has_more: true,
  data: [{ actionId: 'a2', name: 'action 2', cursor: 'a2' }],
};

const requestedUrl = () =>
  new URL(vi.mocked(fetchApi).mock.lastCall![0], 'http://localhost');

beforeEach(() => {
  vi.mocked(fetchApi).mockReset().mockResolvedValue({ ok: true, data: page });
});

it('requests one page when no pagination parameter is given', async () => {
  const result = await listActionsTool.handler({ projectId: 'project' });

  expect(requestedUrl().pathname).toBe('/actions');
  expect([...requestedUrl().searchParams.entries()]).toEqual([
    ['projectId', 'project'],
    ['limit', '100'],
  ]);
  expect(JSON.parse(result.content[0].text)).toEqual(page);
});

it.each(['starting_after', 'ending_before'])(
  'sends the filters and %s',
  async (cursor) => {
    await listActionsTool.handler(
      listActionsTool.schema.parse({
        projectId: 'project',
        status: ['active', 'disabled'],
        search: 'A&B + C',
        limit: 2,
        [cursor]: 'a2',
      })
    );

    expect([...requestedUrl().searchParams.entries()].sort()).toEqual(
      [
        ['projectId', 'project'],
        ['status', 'active'],
        ['status', 'disabled'],
        ['search', 'A&B + C'],
        ['limit', '2'],
        [cursor, 'a2'],
      ].sort()
    );
  }
);

it.each([
  { limit: 0 },
  { limit: 101 },
  { starting_after: 'a', ending_before: 'b' },
])('rejects %o', (params) => {
  expect(
    listActionsTool.schema.safeParse({ projectId: 'project', ...params })
      .success
  ).toBe(false);
});
