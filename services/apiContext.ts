/**
 * Shared settings for API request contexts: the bearer token header used by the `api` project config.
 *
 * @author Randhir Patel
 * @since 2026-11-25
 */
export const apiAuthHeaders = (): Record<string, string> => {
  const apiToken = process.env.CATCH_RECORDING_API_TOKEN;
  return apiToken ? { Authorization: `Bearer ${apiToken}` } : {};
};
