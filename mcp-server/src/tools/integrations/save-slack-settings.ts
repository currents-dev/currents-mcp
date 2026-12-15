import { z } from 'zod';
import { putApi } from '../../lib/request';
import { apiFailureResult } from '../../lib/toolResult';
import { logger } from '../../lib/logger';
import type { McpTool } from '../../lib/tool';

// The API validates each destination against the dashboard's schema and
// answers 400 naming the first invalid field, so only the shape an agent needs
// to be told about is described here. Loose objects keep fields such as
// `filters` and `mentionRules` that `currents-get-slack-settings` returned.
const filtersSchema = z
  .looseObject({})
  .describe(
    'Conditions on the run or test, as returned by currents-get-slack-settings. Send back unchanged.'
  );

const destinationSchema = z.looseObject({
  id: z
    .string()
    .min(1)
    .describe(
      'Destination ID. Keep the ID of an existing destination. For a new one, use a string no other destination of the project has, without "." or "$", and not __proto__, constructor or prototype.'
    ),
  channelId: z
    .string()
    .optional()
    .describe('Slack channel ID from currents-list-slack-channels.'),
  channelName: z.string().nullable().optional(),
  enabled: z.boolean().optional(),
  useThreads: z
    .boolean()
    .optional()
    .describe('Post test results in a thread under the run message.'),
  runOutcome: z
    .looseObject({
      enabled: z.boolean().optional(),
      mode: z
        .enum(['always', 'failures_only', 'failures_or_flaky', 'passed_only'])
        .optional()
        .describe('Which finished runs post a message.'),
      events: z
        .array(
          z.enum(['RUN_START', 'RUN_FINISH', 'RUN_TIMEOUT', 'RUN_CANCELED'])
        )
        .optional(),
      notifyOnRecovery: z.boolean().nullable().optional(),
      filters: filtersSchema.optional(),
    })
    .optional()
    .describe('Run messages.'),
  testResults: z
    .looseObject({
      enabled: z.boolean().optional(),
      annotationEnabled: z.boolean().optional(),
      outcome: z
        .array(z.string())
        .optional()
        .describe('Test outcomes that post a message, such as failed, flaky.'),
      filters: filtersSchema.optional(),
      mentionRules: z
        .array(z.looseObject({}))
        .optional()
        .describe(
          'Who to mention for which tests, as returned by currents-get-slack-settings.'
        ),
    })
    .optional()
    .describe('Test result messages.'),
});

const zodSchema = z.object({
  projectId: z.string().min(1).describe('The project ID.'),
  enabled: z
    .boolean()
    .optional()
    .describe(
      "Turn the project's Slack notifications on or off. Leave out to keep the stored value."
    ),
  destinations: z
    .array(destinationSchema)
    .describe(
      'The full list of destinations. It replaces the stored list: a destination left out is removed.'
    ),
});

const handler = async ({
  projectId,
  enabled,
  destinations,
}: z.infer<typeof zodSchema>) => {
  logger.info(`Saving Slack settings for project ${projectId}`);

  const result = await putApi(
    `/projects/${encodeURIComponent(projectId)}/slack/settings`,
    { ...(enabled !== undefined ? { enabled } : {}), destinations }
  );
  if (!result.ok) {
    return apiFailureResult('Failed to save Slack settings', result);
  }

  return {
    content: [
      { type: 'text' as const, text: JSON.stringify(result.data, null, 2) },
    ],
  };
};

export const saveSlackSettingsTool = {
  scope: 'integrations:write',
  schema: zodSchema,
  handler,
} satisfies McpTool<typeof zodSchema>;
