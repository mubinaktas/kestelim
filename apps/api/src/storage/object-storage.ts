import { HttpStatus } from '@nestjs/common';
import { ApiError } from '../common/api-error';

/**
 * S3-API object storage (docs/KARARLAR.md K-019). Objects are private; clients get short-lived
 * signed URLs. Keys never contain personal data.
 */
export abstract class ObjectStorage {
  abstract put(key: string, body: Buffer, contentType: string): Promise<void>;
  /** Reads an object back (background jobs: virus scan, thumbnails). */
  abstract get(key: string): Promise<Buffer>;
  abstract delete(key: string): Promise<void>;
  /** Whether the object is there (restore checks, docs/YEDEK-TATBIKAT.md). Errors other than "not found" throw. */
  abstract exists(key: string): Promise<boolean>;
  /** Every key under a prefix (small, bounded prefixes only, e.g. the KVKK deletion journal, K-114). */
  abstract list(prefix: string): Promise<string[]>;
  /** Time-limited GET URL for a private object. */
  abstract signedUrl(key: string, ttlSeconds: number): Promise<string>;
}

/** STORAGE_DRIVER=disabled: uploads fail politely (503) and nothing else breaks. */
export class DisabledObjectStorage extends ObjectStorage {
  put(): Promise<void> {
    return Promise.reject(new ApiError('MEDIA_UNAVAILABLE', HttpStatus.SERVICE_UNAVAILABLE));
  }
  get(): Promise<Buffer> {
    return Promise.reject(new ApiError('MEDIA_UNAVAILABLE', HttpStatus.SERVICE_UNAVAILABLE));
  }
  delete(): Promise<void> {
    return Promise.resolve();
  }
  exists(): Promise<boolean> {
    return Promise.reject(new ApiError('MEDIA_UNAVAILABLE', HttpStatus.SERVICE_UNAVAILABLE));
  }
  list(): Promise<string[]> {
    return Promise.reject(new ApiError('MEDIA_UNAVAILABLE', HttpStatus.SERVICE_UNAVAILABLE));
  }
  signedUrl(): Promise<string> {
    return Promise.reject(new ApiError('MEDIA_UNAVAILABLE', HttpStatus.SERVICE_UNAVAILABLE));
  }
}

/** Test double. */
export class InMemoryObjectStorage extends ObjectStorage {
  readonly objects = new Map<string, { body: Buffer; contentType: string }>();
  failPuts = false;

  put(key: string, body: Buffer, contentType: string): Promise<void> {
    if (this.failPuts) return Promise.reject(new Error('storage down'));
    this.objects.set(key, { body: Buffer.from(body), contentType });
    return Promise.resolve();
  }
  get(key: string): Promise<Buffer> {
    const o = this.objects.get(key);
    return o ? Promise.resolve(Buffer.from(o.body)) : Promise.reject(new Error(`no such object ${key}`));
  }
  delete(key: string): Promise<void> {
    this.objects.delete(key);
    return Promise.resolve();
  }
  exists(key: string): Promise<boolean> {
    return Promise.resolve(this.objects.has(key));
  }
  list(prefix: string): Promise<string[]> {
    return Promise.resolve([...this.objects.keys()].filter((k) => k.startsWith(prefix)).sort());
  }
  signedUrl(key: string, ttlSeconds: number): Promise<string> {
    return Promise.resolve(`memory://${key}?ttl=${ttlSeconds}`);
  }
}
