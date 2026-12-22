import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as request from '../../lib/request';
import { getSlackSettingsTool } from './get-slack-settings';
import { listSlackChannelsTool } from './list-slack-channels';
import { listSlackInstallationsTool } from './list-slack-installations';
import { saveSlackSettingsTool } from './save-slack-settings';
import { sendSlackTestMessageTool } from './send-slack-test-message';

const requestedPath = () => vi.mocked(request.fetchApi).mock.calls[0][0];

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(request, 'fetchApi').mockResolvedValue({
    ok: true,
    data: { status: 'OK', data: {} },
  });
});

describe('Slack read tools', () => {
  it('lists installations, with project_id when given', async () => {
    await listSlackInstallationsTool.handler({});
    await listSlackInstallationsTool.handler({ project_id: 'proj 1' });

    const paths = vi.mocked(request.fetchApi).mock.calls.map(([path]) => path);
    expect(paths).toEqual([
      '/integrations/slack/installations',
      '/integrations/slack/installations?project_id=proj+1',
    ]);
  });

  it('lists channels with search and limit', async () => {
    await listSlackChannelsTool.handler({
      installationId: '../x',
      search: 'alerts',
      limit: 5,
    });

    expect(requestedPath()).toBe(
      '/integrations/slack/installations/..%2Fx/channels?search=alerts&limit=5'
    );
  });

  it("gets a project's Slack settings", async () => {
    await getSlackSettingsTool.handler({ projectId: 'proj/1' });

    expect(requestedPath()).toBe('/projects/proj%2F1/slack/settings');
  });

  it('returns a failure result when the API refuses', async () => {
    vi.mocked(request.fetchApi).mockResolvedValue({
      ok: false,
      status: 404,
      error: 'Slack installation not found for this organization',
    } as never);

    const result = await listSlackChannelsTool.handler({ installationId: 'x' });

    expect(result).toMatchObject({ isError: true });
  });

  it('tags every tool with integrations:read', () => {
    for (const tool of [
      listSlackInstallationsTool,
      listSlackChannelsTool,
      getSlackSettingsTool,
    ]) {
      expect(tool.scope).toBe('integrations:read');
    }
  });
});

describe('Slack write tools', () => {
  beforeEach(() => {
    vi.spyOn(request, 'putApi').mockResolvedValue({
      ok: true,
      data: { status: 'OK', data: {} },
    });
    vi.spyOn(request, 'postApi').mockResolvedValue({
      ok: true,
      data: { status: 'OK', data: { ok: true } },
    });
  });

  it('saves settings, leaving enabled out when not given', async () => {
    const destinations = [
      {
        id: 'd1',
        channelId: 'C1',
        testResults: { mentionRules: [{ id: 'm' }] },
      },
    ];
    await saveSlackSettingsTool.handler({ projectId: 'proj/1', destinations });
    await saveSlackSettingsTool.handler({
      projectId: 'p',
      enabled: false,
      destinations: [],
    });

    expect(vi.mocked(request.putApi).mock.calls).toEqual([
      ['/projects/proj%2F1/slack/settings', { destinations }],
      ['/projects/p/slack/settings', { enabled: false, destinations: [] }],
    ]);
  });

  it('keeps destination fields the tool does not describe', () => {
    const parsed = saveSlackSettingsTool.schema.parse({
      projectId: 'p',
      destinations: [
        {
          id: 'd1',
          runOutcome: { filters: { combinator: 'and', conditions: [] } },
          extra: 1,
        },
      ],
    });

    expect(parsed.destinations[0]).toMatchObject({
      extra: 1,
      runOutcome: { filters: { combinator: 'and', conditions: [] } },
    });
  });

  it('passes legacy filters to the server and surfaces API 400 validation errors', async () => {
    const input = saveSlackSettingsTool.schema.parse({
      projectId: 'p',
      destinations: [
        {
          id: 'd1',
          testResults: {
            filters: {
              combinator: 'and',
              conditions: [
                {
                  left: { sourceType: 'tags', valueType: 'array' },
                  operator: 'eq',
                  right: { type: 'string', value: 'life' },
                },
              ],
            },
          },
        },
      ],
    });
    const apiError =
      'destinations.0.testResults.filters.conditions.0.operator: invalid operator "eq" for field "tags"';
    vi.mocked(request.putApi).mockResolvedValue({
      ok: false,
      method: 'PUT',
      path: '/projects/p/slack/settings',
      status: 400,
      body: { error: apiError },
    } as never);

    const result = await saveSlackSettingsTool.handler(input);
    expect(vi.mocked(request.putApi)).toHaveBeenCalledWith(
      '/projects/p/slack/settings',
      { destinations: input.destinations }
    );
    expect(result).toMatchObject({ isError: true });
    expect(result.content[0].text).toContain('HTTP 400');
    expect(result.content[0].text).toContain(JSON.stringify(apiError));
  });

  it('sends a test message to a channel', async () => {
    await sendSlackTestMessageTool.handler({
      projectId: 'proj/1',
      channelId: 'C1',
    });

    expect(vi.mocked(request.postApi).mock.calls).toEqual([
      ['/projects/proj%2F1/slack/test-message', { channelId: 'C1' }],
    ]);
  });

  it('returns a failure result when Slack is not connected', async () => {
    vi.mocked(request.postApi).mockResolvedValue({
      ok: false,
      status: 409,
      error: 'Slack is not installed for this organization',
    } as never);

    const result = await sendSlackTestMessageTool.handler({
      projectId: 'p',
      channelId: 'C1',
    });

    expect(result).toMatchObject({ isError: true });
  });

  it('tags both tools with integrations:write', () => {
    expect(saveSlackSettingsTool.scope).toBe('integrations:write');
    expect(sendSlackTestMessageTool.scope).toBe('integrations:write');
  });
});
