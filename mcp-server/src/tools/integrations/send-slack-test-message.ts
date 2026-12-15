import { z } from 'zod';
import { postApi } from '../../lib/request';
import { apiFailureResult } from '../../lib/toolResult';
import { logger } from '../../lib/logger';
import type { McpTool } from '../../lib/tool';

const zodSchema = z.object({
  projectId: z.string().min(1).describe('The project ID.'),
  channelId: z
    .string()
    .min(1)
    .describe('Slack channel ID from currents-list-slack-channels.'),
});

const handler = async ({ projectId, channelId }: z.infer<typeof zodSchema>) => {
  logger.info(`Sending a Slack test message for project ${projectId}`);

  const result = await postApi(
    `/projects/${encodeURIComponent(projectId)}/slack/test-message`,
    { channelId }
  );
  if (!result.ok) {
    return apiFailureResult('Failed to send the Slack test message', result);
  }

  return {
    content: [
      { type: 'text' as const, text: JSON.stringify(result.data, null, 2) },
    ],
  };
};

export const sendSlackTestMessageTool = {
  scope: 'integrations:write',
  schema: zodSchema,
  handler,
} satisfies McpTool<typeof zodSchema>;
