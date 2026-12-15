import { z } from 'zod';
import { fetchApi } from '../../lib/request';
import { apiFailureResult } from '../../lib/toolResult';
import { logger } from '../../lib/logger';
import type { McpTool } from '../../lib/tool';

const zodSchema = z.object({
  project_id: z
    .string()
    .min(1)
    .optional()
    .describe(
      'Project whose Slack settings page installUrl should point to. Without it, installUrl is the dashboard home.'
    ),
});

const handler = async ({ project_id }: z.infer<typeof zodSchema>) => {
  const queryParams = new URLSearchParams();
  if (project_id) {
    queryParams.append('project_id', project_id);
  }
  const qs = queryParams.toString();
  const path = `/integrations/slack/installations${qs ? `?${qs}` : ''}`;
  logger.info(`Listing Slack installations: ${path}`);

  const result = await fetchApi(path);
  if (!result.ok) {
    return apiFailureResult('Failed to list Slack installations', result);
  }

  return {
    content: [
      { type: 'text' as const, text: JSON.stringify(result.data, null, 2) },
    ],
  };
};

export const listSlackInstallationsTool = {
  scope: 'integrations:read',
  schema: zodSchema,
  handler,
} satisfies McpTool<typeof zodSchema>;
