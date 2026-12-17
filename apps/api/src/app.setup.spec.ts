import { Body, Controller, Get, Header, INestApplication, Module, Param, Post, Query } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { IsString, MaxLength } from 'class-validator';
import request from 'supertest';
import type { App } from 'supertest/types';
import { configureApp } from './app.setup';
import { PUBLIC_CACHE } from './common/cache';
import { RequestIdMiddleware } from './common/request-id.middleware';
import type { MiddlewareConsumer, NestModule } from '@nestjs/common';

class EchoDto {
  @IsString() @MaxLength(200_000) text!: string;
}

@Controller('t')
class TestController {
  @Get('private')
  private() {
    return { ok: true };
  }

  @Get('public')
  @Header('Cache-Control', PUBLIC_CACHE)
  public() {
    return { ok: true };
  }

  @Post('echo')
  echo(@Body() dto: EchoDto) {
    return { length: dto.text.length };
  }

  @Get('search')
  search(@Query('q') q?: string) {
    return { q: q ?? null };
  }

  @Get('item/:name')
  item(@Param('name') name: string) {
    return { name };
  }
}

@Module({ controllers: [TestController] })
class TestModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestIdMiddleware).forRoutes('*path');
  }
}

const PANEL = 'https://panel.example.test';

/** K-101: security headers, CORS allow-list, body ceilings, default no-store. */
describe('HTTP hardening (configureApp)', () => {
  let app: INestApplication<App>;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [TestModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app, { corsOrigins: [PANEL] });
    await app.init();
  });

  afterAll(() => app.close());

  it('sends strict security headers on every response', async () => {
    const res = await http().get('/api/v1/t/private').expect(200);
    expect(res.headers['content-security-policy']).toBe("default-src 'none';frame-ancestors 'none';base-uri 'none'");
    expect(res.headers['strict-transport-security']).toBe('max-age=31536000; includeSubDomains');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(res.headers['referrer-policy']).toBe('no-referrer');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('is no-store unless a route opts into public caching', async () => {
    expect((await http().get('/api/v1/t/private').expect(200)).headers['cache-control']).toBe('no-store');
    expect((await http().get('/api/v1/t/public').expect(200)).headers['cache-control']).toBe(PUBLIC_CACHE);
    // Errors too.
    expect((await http().get('/api/v1/t/nope').expect(404)).headers['cache-control']).toBe('no-store');
  });

  it('CORS: the allowed panel origin gets headers, any other origin gets none', async () => {
    const ok = await http().get('/api/v1/t/private').set('Origin', PANEL).expect(200);
    expect(ok.headers['access-control-allow-origin']).toBe(PANEL);
    expect(ok.headers['access-control-allow-credentials']).toBe('true');
    expect(ok.headers['access-control-expose-headers']).toBe('X-Request-Id');

    for (const evil of ['https://evil.example.test', `${PANEL}.evil.test`, 'null']) {
      const res = await http().get('/api/v1/t/private').set('Origin', evil).expect(200);
      expect(res.headers['access-control-allow-origin']).toBeUndefined();
    }
  });

  it('CORS preflight lists only the methods and headers the API uses', async () => {
    const res = await http()
      .options('/api/v1/t/echo')
      .set('Origin', PANEL)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'authorization,content-type,idempotency-key');
    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-methods']).toBe('GET,POST,PUT,PATCH,DELETE');
    expect(res.headers['access-control-allow-headers']).toBe('Authorization,Content-Type,Idempotency-Key,X-Request-Id');
    expect(res.headers['access-control-max-age']).toBe('600');

    const denied = await http().options('/api/v1/t/echo').set('Origin', 'https://evil.example.test').set('Access-Control-Request-Method', 'POST');
    expect(denied.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('accepts normal JSON bodies and refuses ones over 100 kB with the standard error shape', async () => {
    await http().post('/api/v1/t/echo').send({ text: 'a'.repeat(90_000) }).expect(201);
    const res = await http().post('/api/v1/t/echo').set('X-Request-Id', 'req-big-body-1').send({ text: 'a'.repeat(110_000) }).expect(413);
    const body = res.body as { code: string; message: string; requestId: string };
    expect(Object.keys(body).sort()).toEqual(['code', 'message', 'requestId']);
    expect(body).toMatchObject({ code: 'PAYLOAD_TOO_LARGE', requestId: 'req-big-body-1' });
    expect(body.message).toContain('çok büyük');
    expect(res.headers['content-type']).toMatch(/application\/json/);
  });

  it('malformed JSON and tiny form limits answer in the same shape (no Express HTML page)', async () => {
    const bad = await http().post('/api/v1/t/echo').set('Content-Type', 'application/json').send('{"text": ').expect(400);
    expect((bad.body as { code: string }).code).toBe('VALIDATION_FAILED');
    expect((bad.body as { requestId: string }).requestId).toMatch(/^[A-Za-z0-9-]{8,}$/);
    expect(bad.text).not.toContain('<');

    const form = await http().post('/api/v1/t/echo').type('form').send(`text=${'a'.repeat(20_000)}`).expect(413);
    expect(form.body).toMatchObject({ code: 'PAYLOAD_TOO_LARGE' });
  });

  it('refuses NUL bytes in body (raw and JSON-escaped), query and path with 400, not a database 500 (K-123)', async () => {
    const nul = String.fromCharCode(0);
    for (const res of [
      await http().post('/api/v1/t/echo').send({ text: `a${nul}b` }),
      await http().post('/api/v1/t/echo').set('Content-Type', 'application/json').send('{"text":"a\\u0000b"}'), // JSON escape
      await http().get('/api/v1/t/search?q=a%00b'),
      await http().get('/api/v1/t/item/a%00b'),
    ]) {
      expect(res.status).toBe(400);
      expect((res.body as { code: string }).code).toBe('VALIDATION_FAILED');
    }
    await http().post('/api/v1/t/echo').send({ text: 'Kestel’de çarşı — 😀' }).expect(201);
    await http().get('/api/v1/t/search?q=%C3%A7ar%C5%9F%C4%B1').expect(200);
  });
});
