import { z } from 'zod';
import { fetchApi } from '../../lib/request';
import { apiFailureResult } from '../../lib/toolResult';
import { logger } from '../../lib/logger';
import type { McpTool } from '../../lib/tool';

const DEFAULT_LIMIT = 100;

const zodSchema = z
  .object({
    projectId: z
      .string()
      .min(1)
      .describe('The project ID to fetch actions from.'),
    status: z
      .array(z.enum(['active', 'disabled', 'archived', 'expired']))
      .optional()
      .describe('Filter actions by status (can be specified multiple times).'),
    search: z.string().max(100).optional().describe('Search actions by name.'),
    limit: z
      .number()
      .int()
      .min(1)
      .max(100)
      .optional()
      .describe('Maximum actions per page (default: 100, max: 100).'),
    starting_after: z
      .string()
      .optional()
      .describe(
        'Cursor of the last action on the current page, to fetch older actions.'
      ),
    ending_before: z
      .string()
      .optional()
      .describe(
        'Cursor of the first action on the current page, to fetch newer actions.'
      ),
  })
  .refine(
    ({ starting_after, ending_before }) =>
      starting_after === undefined || ending_before === undefined,
    'Use only one pagination cursor.'
  );

const handler = async ({
  projectId,
  status,
  search,
  limit = DEFAULT_LIMIT,
  starting_after,
  ending_before,
}: z.infer<typeof zodSchema>) => {
  const queryParams = new URLSearchParams();
  queryParams.append('projectId', projectId);
  // The API returns every action in one response unless a pagination parameter
  // is sent.
  queryParams.append('limit', limit.toString());

  if (starting_after) {
    queryParams.append('starting_after', starting_after);
  }

  if (ending_before) {
    queryParams.append('ending_before', ending_before);
  }

  if (status && status.length > 0) {
    status.forEach((s) => queryParams.append('status', s));
  }

  if (search) {
    queryParams.append('search', search);
  }

  logger.info(
    `Fetching actions for project ${projectId} with query params: ${queryParams.toString()}`
  );

  const result = await fetchApi(`/actions?${queryParams.toString()}`);

  if (!result.ok) {
    return apiFailureResult('Failed to retrieve actions', result);
  }

  return {
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify(result.data, null, 2),
      },
    ],
  };
};

export const listActionsTool = {
  scope: 'actions:read',
  schema: zodSchema,
  handler,
} satisfies McpTool<typeof zodSchema>;
