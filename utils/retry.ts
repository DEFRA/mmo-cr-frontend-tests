/**
 * Retry helper for transient DNS resolution failures in the test environment.
 *
 * @author Randhir Patel
 * @since 2026-12-10
 */

const dnsFailureMarkers = ['ERR_NAME_NOT_RESOLVED', 'ENOTFOUND', 'EAI_AGAIN'] as const;

const isDnsFailure = (error: unknown): boolean => {
  const message = error instanceof Error ? error.message : String(error);
  return dnsFailureMarkers.some((marker) => message.includes(marker));
};

export const retryOnDnsFailure = async <T>(
  operation: () => Promise<T>,
  maxAttempts = 4,
  baseDelayMs = 3_000
): Promise<T> => {
  for (let attempt = 1; ; attempt++) {
    try {
      return await operation();
    } catch (error) {
      if (!isDnsFailure(error) || attempt === maxAttempts) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, attempt * baseDelayMs));
    }
  }
};
