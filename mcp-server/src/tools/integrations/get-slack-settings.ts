import { z } from 'zod';
import { fetchApi } from '../../lib/request';
import { apiFailureResult } from '../../lib/toolResult';
import { logger } from '../../lib/logger';
import type { McpTool } from '../../lib/tool';

const zodSchema = z.object({
  projectId: z.string().min(1).describe('The project ID.'),
});

const handler = async ({ projectId }: z.infer<typeof zodSchema>) => {
  logger.info(`Fetching Slack settings for project ${projectId}`);

  const result = await fetchApi(
    `/projects/${encodeURIComponent(projectId)}/slack/settings`
  );
  if (!result.ok) {
    return apiFailureResult('Failed to retrieve Slack settings', result);
  }

  return {
    content: [
      { type: 'text' as const, text: JSON.stringify(result.data, null, 2) },
    ],
  };
};

export const getSlackSettingsTool = {
  scope: 'integrations:read',
  schema: zodSchema,
  handler,
} satisfies McpTool<typeof zodSchema>;
