/**
 * Base class for API clients, wrapping the Playwright request context.
 *
 * @author Randhir Patel
 * @since 2026-08-27
 */
import { test, type APIRequestContext, type APIResponse } from '@playwright/test';

export abstract class BaseApi {
  constructor(protected readonly request: APIRequestContext) {}

  private isInsideTest(): boolean {
    try {
      test.info();
      return true;
    } catch {
      return false;
    }
  }

  private async executeWithDnsRetry(execute: () => Promise<APIResponse>): Promise<APIResponse> {
    const maxAttempts = 4;
    for (let attempt = 1; ; attempt++) {
      try {
        return await execute();
      } catch (error) {
        // The test environment's DNS intermittently fails to resolve; retry with a growing back-off
        const message = error instanceof Error ? error.message : String(error);
        const isDnsFailure = message.includes('ENOTFOUND') || message.includes('EAI_AGAIN');
        if (!isDnsFailure || attempt === maxAttempts) {
          throw error;
        }
        await new Promise((resolve) => setTimeout(resolve, attempt * 3_000));
      }
    }
  }

  private async send(method: string, url: string, execute: () => Promise<APIResponse>): Promise<APIResponse> {
    if (!this.isInsideTest()) {
      return this.executeWithDnsRetry(execute);
    }

    return test.step(`${method} ${url}`, async () => {
      const response = await this.executeWithDnsRetry(execute);
      await test.step(`Response: ${response.status()} ${response.statusText()}`, () => {});
      return response;
    });
  }

  protected get(url: string, options?: Parameters<APIRequestContext['get']>[1]): Promise<APIResponse> {
    return this.send('GET', url, () => this.request.get(url, options));
  }

  protected post(url: string, options?: Parameters<APIRequestContext['post']>[1]): Promise<APIResponse> {
    return this.send('POST', url, () => this.request.post(url, options));
  }

  protected put(url: string, options?: Parameters<APIRequestContext['put']>[1]): Promise<APIResponse> {
    return this.send('PUT', url, () => this.request.put(url, options));
  }

  protected delete(url: string, options?: Parameters<APIRequestContext['delete']>[1]): Promise<APIResponse> {
    return this.send('DELETE', url, () => this.request.delete(url, options));
  }
}
