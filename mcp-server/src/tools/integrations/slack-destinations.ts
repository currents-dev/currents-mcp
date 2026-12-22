import { z } from 'zod';
import { logger } from '../../lib/logger';
import {
  deleteApi,
  postApi,
  putApi,
  type ApiFailure,
  type ApiResult,
} from '../../lib/request';
import type { McpTool } from '../../lib/tool';
import { apiFailureResult } from '../../lib/toolResult';

// The API validates each destination against the dashboard's schema and
// answers 400 naming the first invalid field, so only the shape an agent needs
// to be told about is described here. Loose objects keep fields such as
// `filters` and `mentionRules` that `currents-get-slack-settings` returned.
const filtersSchema = z
  .looseObject({})
  .describe(
    'Conditions on the run or test, as returned by currents-get-slack-settings. Send back unchanged.'
  );

export const slackEtagSchema = z
  .string()
  .trim()
  .min(1)
  .describe(
    'Quoted etag from currents-get-slack-settings or the previous Slack write.'
  );

export const slackDestinationSchema = z.looseObject({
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

function slackWriteFailureSummary(
  defaultSummary: string,
  { status, body }: ApiFailure
) {
  if (status === 409 && body && typeof body === 'object') {
    const code =
      'code' in body && typeof body.code === 'string' ? body.code : undefined;
    if (code === 'slack_settings_changed') {
      return 'Slack settings changed since you read them. Do not retry automatically. Read currents-get-slack-settings again and review the changes first.';
    }
    const error =
      'error' in body && typeof body.error === 'string'
        ? body.error
        : undefined;
    if (code === 'slack_not_installed') {
      return error ?? defaultSummary;
    }
    if (error) {
      return `${error}. Read currents-get-slack-settings before acting and do not retry automatically.`;
    }
  }
  return defaultSummary;
}

export function slackWriteToolResult(
  defaultSummary: string,
  result: ApiResult<unknown>
) {
  if (!result.ok) {
    return apiFailureResult(
      slackWriteFailureSummary(defaultSummary, result),
      result
    );
  }
  return {
    content: [
      { type: 'text' as const, text: JSON.stringify(result.data, null, 2) },
    ],
  };
}

const createSchema = z.object({
  projectId: z.string().min(1).describe('The project ID.'),
  etag: slackEtagSchema,
  destination: slackDestinationSchema.describe(
    'The new destination to add. Omitted fields get dashboard defaults.'
  ),
});

export const createSlackDestinationTool = {
  scope: 'integrations:write',
  schema: createSchema,
  handler: async ({ projectId, etag, destination }) => {
    logger.info(
      `Creating Slack destination ${destination.id} for project ${projectId}`
    );
    const result = await postApi(
      `/projects/${encodeURIComponent(projectId)}/slack/destinations`,
      destination,
      { ifMatch: etag }
    );
    return slackWriteToolResult('Failed to create Slack destination', result);
  },
} satisfies McpTool<typeof createSchema>;

const replaceSchema = z.object({
  projectId: z.string().min(1).describe('The project ID.'),
  etag: slackEtagSchema,
  destination: slackDestinationSchema.describe(
    'The full destination to store, including its existing id. Omitted fields reset to defaults, so send the full destination read from currents-get-slack-settings with only your changes applied.'
  ),
});

export const replaceSlackDestinationTool = {
  scope: 'integrations:write',
  schema: replaceSchema,
  handler: async ({ projectId, etag, destination }) => {
    logger.info(
      `Replacing Slack destination ${destination.id} for project ${projectId}`
    );
    const result = await putApi(
      `/projects/${encodeURIComponent(projectId)}/slack/destinations/${encodeURIComponent(destination.id)}`,
      destination,
      { ifMatch: etag }
    );
    return slackWriteToolResult('Failed to replace Slack destination', result);
  },
} satisfies McpTool<typeof replaceSchema>;

const deleteSchema = z.object({
  projectId: z.string().min(1).describe('The project ID.'),
  destinationId: z
    .string()
    .min(1)
    .describe(
      'The destination id to remove, from currents-get-slack-settings.'
    ),
  etag: slackEtagSchema,
});

export const deleteSlackDestinationTool = {
  scope: 'integrations:write',
  schema: deleteSchema,
  handler: async ({ projectId, destinationId, etag }) => {
    logger.info(
      `Deleting Slack destination ${destinationId} for project ${projectId}`
    );
    const result = await deleteApi(
      `/projects/${encodeURIComponent(projectId)}/slack/destinations/${encodeURIComponent(destinationId)}`,
      { ifMatch: etag }
    );
    return slackWriteToolResult('Failed to delete Slack destination', result);
  },
} satisfies McpTool<typeof deleteSchema>;
