import { z } from 'zod';
import { fetchApi } from '../../lib/request';
import { apiFailureResult } from '../../lib/toolResult';
import { logger } from '../../lib/logger';
import type { McpTool } from '../../lib/tool';

const zodSchema = z.object({
  installationId: z
    .string()
    .min(1)
    .describe('Slack installation ID, from currents-list-slack-installations.'),
  search: z
    .string()
    .min(1)
    .optional()
    .describe('Return channels whose name contains this text, ignoring case.'),
  limit: z
    .number()
    .int()
    .min(1)
    .max(1000)
    .optional()
    .describe('Maximum channels to return (default: 100, max: 1000).'),
});

const handler = async ({
  installationId,
  search,
  limit,
}: z.infer<typeof zodSchema>) => {
  const queryParams = new URLSearchParams();
  if (search) {
    queryParams.append('search', search);
  }
  if (limit !== undefined) {
    queryParams.append('limit', limit.toString());
  }
  const qs = queryParams.toString();
  const path = `/integrations/slack/installations/${encodeURIComponent(installationId)}/channels${qs ? `?${qs}` : ''}`;
  logger.info(`Listing Slack channels: ${path}`);

  const result = await fetchApi(path);
  if (!result.ok) {
    return apiFailureResult('Failed to list Slack channels', result);
  }

  return {
    content: [
      { type: 'text' as const, text: JSON.stringify(result.data, null, 2) },
    ],
  };
};

export const listSlackChannelsTool = {
  scope: 'integrations:read',
  schema: zodSchema,
  handler,
} satisfies McpTool<typeof zodSchema>;
