import { UserAdminService } from 'src/services/user-admin.service.js';
import { UserService } from 'src/services/user.service.js';
import { authStub } from 'test/fixtures/auth.stub.js';
import { userStub } from 'test/fixtures/user.stub.js';
import { newTestService } from 'test/utils.js';

describe('Orbit account quota projection', () => {
  const admin = userStub.admin;
  const member = userStub.user1;
  const free = { quotaSizeInBytes: 0, quotaUsageInBytes: 0, orbitPlan: 'Free', orbitReservedBytes: 0 };
  const paid = {
    quotaSizeInBytes: 20_000_000_000,
    quotaUsageInBytes: 3_200_000_000,
    orbitPlan: 'Standard',
    orbitReservedBytes: 800_000_000,
  };

  it('overrides stale user quota on the signed-in profile', async () => {
    const { sut, mocks } = newTestService(UserService);
    mocks.user.get.mockResolvedValue({ ...admin, quotaSizeInBytes: 1_800_000_000_000 });
    mocks.orbit.quotaMap.mockResolvedValue(new Map([[admin.id, free]]));
    expect(await sut.getMe(authStub.admin)).toMatchObject(free);
    expect(mocks.orbit.quotaMap).toHaveBeenCalledWith([admin.id]);
  });

  it('matches the owner instead of the caller or result order in a single batch', async () => {
    const { sut, mocks } = newTestService(UserAdminService);
    mocks.user.getList.mockResolvedValue([admin, member]);
    mocks.orbit.quotaMap.mockResolvedValue(
      new Map([
        [member.id, paid],
        [admin.id, free],
      ]),
    );
    expect(await sut.search(authStub.admin, {})).toMatchObject([free, paid]);
    expect(mocks.orbit.quotaMap).toHaveBeenCalledTimes(1);
    expect(mocks.orbit.quotaMap).toHaveBeenCalledWith([admin.id, member.id]);
  });
});
