import { z } from 'zod';
import { fetchApi, type ApiFailure } from '../../lib/request';
import { isoDateString } from '../../lib/schema';
import type { McpTool } from '../../lib/tool';
import { apiFailureResult } from '../../lib/toolResult';

const schema = z
  .object({
    events: z
      .array(z.string())
      .optional()
      .describe('Event names, such as action.created or grant.revoked.'),
    groups: z
      .array(z.string())
      .optional()
      .describe(
        'Operation groups, such as Actions or Members & access. Other includes uncatalogued operations.'
      ),
    search: z
      .string()
      .max(256)
      .optional()
      .describe(
        'Match actor or target names, ignoring case. Without date_start, searches the 30 days ending at date_end or today.'
      ),
    actor_user_id: z.string().optional().describe('User ID of the actor.'),
    project_id: z.string().optional().describe('Project ID of the target.'),
    target_id: z.string().optional().describe('ID of the affected resource.'),
    date_start: isoDateString()
      .optional()
      .describe(
        'Inclusive ISO 8601 start in UTC unless an offset is supplied. A date starts at midnight.'
      ),
    date_end: isoDateString()
      .optional()
      .describe(
        'Inclusive ISO 8601 end in UTC unless an offset is supplied. A date includes the entire day.'
      ),
    limit: z
      .number()
      .int()
      .min(1)
      .max(100)
      .optional()
      .describe('Maximum entries per page, from 1 to 100. Defaults to 50.'),
    starting_after: z
      .string()
      .optional()
      .describe(
        'Last entry cursor from the current page to fetch older entries.'
      ),
    ending_before: z
      .string()
      .optional()
      .describe(
        'First entry cursor from the current page to fetch newer entries.'
      ),
  })
  .refine(
    ({ starting_after, ending_before }) =>
      starting_after === undefined || ending_before === undefined,
    'Use only one pagination cursor.'
  );

function failureSummary({ status, body }: ApiFailure) {
  if (status === 403 && typeof body === 'object' && body && 'code' in body) {
    switch (body.code) {
      case 'insufficient_role':
        return 'Ask an organization admin to read the audit log';
      case 'insufficient_scope':
        return 'Use an OAuth or personal access token with the audit:read scope';
      case 'user_credential_required':
        return 'API keys cannot read the audit log. Use an organization admin’s OAuth or personal access token with audit:read';
    }
  }
  return 'Failed to retrieve the audit log';
}

const handler = async (filters: z.infer<typeof schema>) => {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(filters)) {
    if (Array.isArray(value)) {
      for (const item of value) query.append(`${name}[]`, item);
    } else if (value !== undefined) {
      query.set(name, String(value));
    }
  }
  const result = await fetchApi(
    query.size ? `/audit-log?${query}` : '/audit-log'
  );
  if (!result.ok) return apiFailureResult(failureSummary(result), result);
  return {
    content: [
      { type: 'text' as const, text: JSON.stringify(result.data, null, 2) },
    ],
  };
};

export const listAuditLogTool = {
  scope: 'audit:read',
  apiKeyScope: 'none',
  schema,
  handler,
} satisfies McpTool<typeof schema>;
