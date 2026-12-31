import request from 'supertest';
import { Permission } from 'src/enum.js';
import { OrbitController } from 'src/gallery/controllers/orbit.controller.js';
import { OrbitService } from 'src/gallery/services/orbit.service.js';
import { AuthFactory } from 'test/factories/auth.factory.js';
import { ControllerContext, controllerSetup, mockBaseService } from 'test/utils.js';

describe(OrbitController.name, () => {
  let ctx: ControllerContext;
  const service = mockBaseService(OrbitService);

  beforeAll(async () => {
    ctx = await controllerSetup(OrbitController, [{ provide: OrbitService, useValue: service }]);
    return () => ctx.close();
  });

  beforeEach(() => {
    service.resetAllMocks();
    ctx.reset();
    ctx.authenticate.mockResolvedValue(AuthFactory.from().session().build());
  });

  it('requires admin rights for issue and prevents caching the response', async () => {
    service.issueCodes.mockResolvedValue({ codes: ['example'], code: 'lite', months: 1 });
    const response = await request(ctx.getHttpServer())
      .post('/orbit/codes')
      .send({ code: 'lite', months: 1, count: 1 });
    expect(ctx.authenticate).toHaveBeenCalledWith(
      expect.objectContaining({
        metadata: expect.objectContaining({ adminRoute: true, permission: Permission.AdminUserUpdate }),
      }),
    );
    expect(response.status).toBe(201);
    expect(response.headers['cache-control']).toContain('no-store');
  });

  it('passes the authenticated account to the code exchange', async () => {
    service.redeem.mockResolvedValue({ activated: true });
    const response = await request(ctx.getHttpServer()).post('/orbit/redeem').send({ token: 'example' });
    expect(ctx.authenticate).toHaveBeenCalled();
    expect(service.redeem).toHaveBeenCalledWith(expect.objectContaining({ user: expect.anything() }), {
      token: 'example',
    });
    expect(response.body).toEqual({ activated: true });
  });
});
