import { getCloudflareContext } from '@opennextjs/cloudflare';

export type R2Like = {
  put(key: string, value: ArrayBuffer | ReadableStream | Blob, opts?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
  get(key: string): Promise<{ body: ReadableStream; httpMetadata?: { contentType?: string }; size?: number } | null>;
  delete(key: string): Promise<void>;
};

export function r2(): R2Like | null {
  try {
    const ctx = getCloudflareContext();
    const env = (ctx as unknown as { env?: { R2?: R2Like } }).env;
    return env?.R2 ?? null;
  } catch {
    return null;
  }
}
