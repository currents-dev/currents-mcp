import { beforeEach, describe, expect, it, vi } from 'vitest';
import { requestContext } from '../../lib/context';
import * as request from '../../lib/request';
import {
  createSlackDestinationTool,
  deleteSlackDestinationTool,
  replaceSlackDestinationTool,
} from './slack-destinations';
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

  it("gets a project's Slack settings including etag and destination ids", async () => {
    vi.mocked(request.fetchApi).mockResolvedValue({
      ok: true,
      data: {
        status: 'OK',
        data: {
          etag: '"v1"',
          enabled: true,
          installationId: 'inst-1',
          destinations: [{ id: 'd1', channelId: 'C1' }],
        },
      },
    });

    const result = await getSlackSettingsTool.handler({ projectId: 'proj/1' });

    expect(requestedPath()).toBe('/projects/proj%2F1/slack/settings');
    expect(JSON.parse(result.content[0].text)).toMatchObject({
      data: {
        etag: '"v1"',
        destinations: [{ id: 'd1', channelId: 'C1' }],
      },
    });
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
  const etag = '"v1"';
  beforeEach(() => {
    vi.spyOn(request, 'putApi').mockResolvedValue({
      ok: true,
      data: { status: 'OK', data: {} },
    });
    vi.spyOn(request, 'postApi').mockResolvedValue({
      ok: true,
      data: { status: 'OK', data: { ok: true } },
    });
    vi.spyOn(request, 'deleteApi').mockResolvedValue({
      ok: true,
      data: { status: 'OK', data: {} },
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
    await saveSlackSettingsTool.handler({
      projectId: 'proj/1',
      etag,
      destinations,
    });
    await saveSlackSettingsTool.handler({
      etag,
      projectId: 'p',
      enabled: false,
      destinations: [],
    });

    expect(vi.mocked(request.putApi).mock.calls).toEqual([
      [
        '/projects/proj%2F1/slack/settings',
        { destinations },
        { ifMatch: etag },
      ],
      [
        '/projects/p/slack/settings',
        { enabled: false, destinations: [] },
        { ifMatch: etag },
      ],
    ]);
  });

  it('rejects saving settings without an etag', () => {
    expect(() =>
      saveSlackSettingsTool.schema.parse({
        projectId: 'p',
        destinations: [],
      })
    ).toThrow();
  });

  it('sends If-Match and asks for a fresh read after a conflict', async () => {
    vi.mocked(request.putApi).mockRestore();
    const dispatch = vi
      .fn()
      .mockResolvedValue(
        Response.json({ code: 'slack_settings_changed' }, { status: 409 })
      );
    const result = await requestContext.run({ dispatch }, () =>
      saveSlackSettingsTool.handler({ projectId: 'p', etag, destinations: [] })
    );
    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(dispatch.mock.calls[0][0].headers['If-Match']).toBe(etag);
    expect(result).toMatchObject({ isError: true });
    expect(result.content[0].text).toContain('Do not retry');
    expect(result.content[0].text).toContain('currents-get-slack-settings');
  });

  it('leads with the install instructions when Slack is disconnected', async () => {
    const error =
      'Slack is not installed. Install it at https://example.com/slack';
    vi.mocked(request.putApi).mockResolvedValue({
      ok: false,
      method: 'PUT',
      path: '/projects/p/slack/settings',
      status: 409,
      body: { code: 'slack_not_installed', error },
    });

    const result = await saveSlackSettingsTool.handler({
      projectId: 'p',
      etag,
      destinations: [],
    });
    expect(result.content[0].text.startsWith(error)).toBe(true);
    expect(result.content[0].text).not.toContain('currents-get-slack-settings');
  });

  it('keeps destination fields the tool does not describe', () => {
    const parsed = saveSlackSettingsTool.schema.parse({
      etag,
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
      etag,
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
      { destinations: input.destinations },
      { ifMatch: etag }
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

  it('tags write tools with integrations:write', () => {
    for (const tool of [
      saveSlackSettingsTool,
      createSlackDestinationTool,
      replaceSlackDestinationTool,
      deleteSlackDestinationTool,
      sendSlackTestMessageTool,
    ]) {
      expect(tool.scope).toBe('integrations:write');
    }
  });

  it('replaces one destination with PUT, If-Match and the full destination body', async () => {
    const mentionRule = {
      id: 'm1',
      mentions: { users: ['U1'], groups: [] },
      conditions: {
        combinator: 'and',
        conditions: [
          {
            left: { sourceType: 'git_branch', valueType: 'string' },
            operator: 'eq',
            right: { type: 'string', value: 'main' },
          },
        ],
      },
    };
    const destination = {
      id: 'dest/1',
      channelId: 'C2',
      enabled: true,
      testResults: {
        enabled: true,
        filters: { combinator: 'and', conditions: [] },
        mentionRules: [mentionRule],
      },
    };
    const input = replaceSlackDestinationTool.schema.parse({
      projectId: 'proj/1',
      etag: '"v1"',
      destination,
    });

    await replaceSlackDestinationTool.handler(input);

    expect(vi.mocked(request.putApi).mock.calls).toEqual([
      [
        '/projects/proj%2F1/slack/destinations/dest%2F1',
        destination,
        { ifMatch: '"v1"' },
      ],
    ]);
  });

  it('creates one destination with POST, body and If-Match through dispatch', async () => {
    vi.mocked(request.postApi).mockRestore();
    const dispatch = vi
      .fn()
      .mockResolvedValue(Response.json({ status: 'OK', data: {} }));
    const destination = { id: 'd2', channelId: 'C2' };

    await requestContext.run({ dispatch }, () =>
      createSlackDestinationTool.handler({
        projectId: 'proj/1',
        etag: '"v1"',
        destination,
      })
    );

    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(dispatch.mock.calls[0][0]).toMatchObject({
      method: 'POST',
      path: '/projects/proj%2F1/slack/destinations',
      body: destination,
      headers: expect.objectContaining({ 'If-Match': '"v1"' }),
    });
  });

  it('deletes one destination with DELETE and If-Match', async () => {
    await deleteSlackDestinationTool.handler({
      projectId: 'proj/1',
      destinationId: 'dest/1',
      etag: '"v2"',
    });

    expect(vi.mocked(request.deleteApi).mock.calls).toEqual([
      ['/projects/proj%2F1/slack/destinations/dest%2F1', { ifMatch: '"v2"' }],
    ]);
  });

  it('surfaces 400 field error paths from destination writes', async () => {
    const apiError =
      'destinations.0.testResults.filters.conditions.0.operator: invalid operator "eq" for field "tags"';
    vi.mocked(request.putApi).mockResolvedValue({
      ok: false,
      method: 'PUT',
      path: '/projects/p/slack/destinations/d1',
      status: 400,
      body: { status: 'FAILED', error: apiError },
    } as never);

    const result = await replaceSlackDestinationTool.handler({
      projectId: 'p',
      etag: '"v1"',
      destination: { id: 'd1', channelId: 'C1' },
    });

    expect(result).toMatchObject({ isError: true });
    expect(result.content[0].text).toContain('HTTP 400');
    expect(result.content[0].text).toContain(
      'destinations.0.testResults.filters.conditions.0.operator'
    );
  });

  it('returns re-read guidance on 409 without making a second request', async () => {
    vi.mocked(request.putApi).mockResolvedValue({
      ok: false,
      method: 'PUT',
      path: '/projects/p/slack/destinations/d1',
      status: 409,
      body: {
        status: 'FAILED',
        error: 'Slack settings changed. Read the settings again.',
        code: 'slack_settings_changed',
      },
    } as never);

    const result = await replaceSlackDestinationTool.handler({
      projectId: 'p',
      etag: '"stale"',
      destination: { id: 'd1', channelId: 'C1' },
    });

    expect(vi.mocked(request.putApi)).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ isError: true });
    expect(result.content[0].text).toContain('currents-get-slack-settings');
    expect(result.content[0].text).toContain('Do not retry automatically');
  });

  it('leads with the API error on non-stale 409 conflicts and advises re-reading', async () => {
    vi.mocked(request.postApi).mockResolvedValue({
      ok: false,
      method: 'POST',
      path: '/projects/p/slack/destinations',
      status: 409,
      body: {
        status: 'FAILED',
        error: 'Slack destination id already exists',
      },
    } as never);

    const result = await createSlackDestinationTool.handler({
      projectId: 'p',
      etag: '"v1"',
      destination: { id: 'd1', channelId: 'C1' },
    });

    expect(vi.mocked(request.postApi)).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ isError: true });
    expect(
      result.content[0].text.startsWith('Slack destination id already exists')
    ).toBe(true);
    expect(result.content[0].text).not.toContain('changed since you read them');
    expect(result.content[0].text).toContain('currents-get-slack-settings');
    expect(result.content[0].text).toContain('do not retry automatically');
  });

  it('keeps the Slack not-installed 409 message intact', async () => {
    vi.mocked(request.postApi).mockResolvedValue({
      ok: false,
      method: 'POST',
      path: '/projects/p/slack/destinations',
      status: 409,
      body: {
        status: 'FAILED',
        error: 'Slack is not installed for this organization.',
        code: 'slack_not_installed',
      },
    } as never);

    const result = await createSlackDestinationTool.handler({
      projectId: 'p',
      etag: '"uninstalled"',
      destination: { id: 'd1', channelId: 'C1' },
    });

    expect(result).toMatchObject({ isError: true });
    expect(result.content[0].text).toContain('Slack is not installed');
    expect(result.content[0].text).not.toContain('changed since you read them');
  });
});
