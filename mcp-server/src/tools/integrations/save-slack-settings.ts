import { z } from 'zod';
import { logger } from '../../lib/logger';
import { putApi } from '../../lib/request';
import type { McpTool } from '../../lib/tool';
import {
  slackDestinationSchema,
  slackEtagSchema,
  slackWriteToolResult,
} from './slack-destinations';

const zodSchema = z.object({
  etag: slackEtagSchema,
  projectId: z.string().min(1).describe('The project ID.'),
  enabled: z
    .boolean()
    .optional()
    .describe(
      "Turn the project's Slack notifications on or off. Leave out to keep the stored value."
    ),
  destinations: z
    .array(slackDestinationSchema)
    .describe(
      'The full list of valid destinations. It replaces the stored valid destinations: a valid destination left out is removed. Unreadable stored entries (reported in invalidDestinations) are kept by the server and are not part of the list you send.'
    ),
});

const handler = async ({
  projectId,
  etag,
  enabled,
  destinations,
}: z.infer<typeof zodSchema>) => {
  logger.info(`Saving Slack settings for project ${projectId}`);

  const result = await putApi(
    `/projects/${encodeURIComponent(projectId)}/slack/settings`,
    { ...(enabled !== undefined ? { enabled } : {}), destinations },
    { ifMatch: etag }
  );
  return slackWriteToolResult('Failed to save Slack settings', result);
};

export const saveSlackSettingsTool = {
  scope: 'integrations:write',
  schema: zodSchema,
  handler,
} satisfies McpTool<typeof zodSchema>;
