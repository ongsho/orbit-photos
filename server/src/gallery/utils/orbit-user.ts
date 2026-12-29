import type { UserAdmin } from 'src/database.js';
import { mapUserAdmin } from 'src/dtos/user.dto.js';
import type { OrbitRepository } from 'src/gallery/repositories/orbit.repository.js';

// Only decorate private profile and admin responses. Never mutate persisted upstream quotas.
export async function orbitUsers(repo: OrbitRepository, users: UserAdmin[]) {
  const quotas = await repo.quotaMap(users.map((user) => user.id));
  return users.map((user) => ({
    ...mapUserAdmin(user),
    quotaSizeInBytes: 0,
    quotaUsageInBytes: 0,
    ...quotas.get(user.id),
  }));
}

export async function orbitUser(repo: OrbitRepository, user: UserAdmin) {
  const [profile] = await orbitUsers(repo, [user]);
  return profile;
}
