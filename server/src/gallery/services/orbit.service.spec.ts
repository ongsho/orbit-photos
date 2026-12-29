import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { OrbitService } from 'src/gallery/services/orbit.service.js';
import { AuthService } from 'src/services/auth.service.js';
import { AuthFactory } from 'test/factories/auth.factory.js';
import { newTestService } from 'test/utils.js';

describe('Orbit cloud and identity boundaries', () => {
  const signup = { purpose: 'register', accepted: true, name: 'Example', email: 'person@example.com' };
  it.each([{ isAdmin: true }, { quotaSizeInBytes: 900 }, { plan: 'pro' }, { accepted: false }])(
    'rejects untrusted fields or consent %j',
    async (extra) => {
      const { sut, mocks } = newTestService(OrbitService);
      await expect(sut.request({ ...signup, ...extra }, 'test')).rejects.toThrow(BadRequestException);
      expect(mocks.orbit.challenge).not.toHaveBeenCalled();
    },
  );
  it('keeps registration closed before setup', async () => {
    const { sut, mocks } = newTestService(OrbitService);
    mocks.user.getAdmin.mockResolvedValue(undefined);
    await expect(sut.request(signup, 'test')).rejects.toThrow(ForbiddenException);
    expect(mocks.orbit.challenge).not.toHaveBeenCalled();
  });
  it.each([
    [false, false, 0, 'POST', false],
    [false, false, 0, 'PATCH', false],
    [true, true, 0, 'POST', false],
    [true, false, 0, 'POST', true],
    [true, false, 10, 'POST', false],
    [true, false, 0, 'PATCH', true],
  ] as const)('paid=%s shared=%s used=%d method=%s allowed=%s', async (upload, shared, used, method, allowed) => {
    const { sut, mocks } = newTestService(AuthService);
    const auth = shared ? AuthFactory.from().sharedLink({ allowUpload: true }).build() : AuthFactory.create();
    mocks.orbit.access.mockResolvedValue({
      upload,
      used,
      reserved: 0,
      capacity: 10,
      code: 'test',
      name: 'test',
      expires: null,
    });
    const check = sut.requireCloudUpload(auth, method);
    if (allowed) await expect(check).resolves.toBeUndefined();
    else await expect(check).rejects.toThrow(ForbiddenException);
    expect(mocks.orbit.access).toHaveBeenCalledWith(auth.user.id);
  });
});
