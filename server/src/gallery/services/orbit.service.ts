import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { z } from 'zod';
import { SALT_ROUNDS } from 'src/constants.js';
import type { AuthDto } from 'src/dtos/auth.dto.js';
import { initiate, mode, providers, verify, type Order } from 'src/gallery/repositories/orbit-gateways.js';
import { BaseService } from 'src/services/base.service.js';

const digest = (value: string) => createHash('sha256').update(value).digest('hex');
const config = {
  name: process.env.APP_NAME || 'Orbit Photos',
  shortName: process.env.APP_SHORT_NAME || 'Orbit',
  company: process.env.COMPANY_NAME || 'DEVXBD',
  domain: process.env.APP_DOMAIN || 'photos.example.com',
  url: process.env.APP_URL || 'https://photos.example.com',
  support: process.env.SUPPORT_EMAIL || 'support@example.com',
  currency: process.env.DEFAULT_CURRENCY || 'BDT',
  timezone: process.env.DEFAULT_TIMEZONE || 'Asia/Dhaka',
  source: process.env.ORBIT_SOURCE_URL || 'https://github.com/ongsho/orbit-photos/tree/orbit',
  apk: process.env.ORBIT_APK_URL || '',
};
const email = z.string().trim().toLowerCase().email().max(254);
const registration = z
  .object({ purpose: z.literal('register'), email, name: z.string().trim().min(1).max(100), accepted: z.literal(true) })
  .strict();
const reset = z.object({ purpose: z.literal('reset'), email }).strict();
const complete = z
  .object({
    token: z.string().regex(/^[a-f0-9]{64}$/),
    password: z
      .string()
      .min(12)
      .max(72)
      .refine((v) => Buffer.byteLength(v) <= 72),
    confirm: z.string(),
  })
  .strict();
const plan = z
  .object({
    code: z.enum(['lite', 'standard', 'pro']),
    capacity: z.number().int().positive().safe(),
    enabled: z.boolean(),
    monthly: z.number().int().positive().max(750599937895082),
  })
  .strict();

@Injectable()
export class OrbitService extends BaseService {
  async catalog() {
    return {
      config,
      gateways: providers.filter((p) => mode(p) !== 'off').map((provider) => ({ provider, mode: mode(provider) })),
      registrationOpen: !!(await this.userRepository.getAdmin()),
      plans: await this.galleryRepositories.orbitRepository.plans(config.currency),
    };
  }

  async entitlements(owner: string) {
    const row = await this.galleryRepositories.orbitRepository.access(owner);
    const limitBytes = Number(row.capacity),
      usedBytes = Number(row.used),
      reservedBytes = Number(row.reserved);
    const availableBytes = Math.max(0, limitBytes - usedBytes - reservedBytes);
    const allowed = row.upload && availableBytes > 0;
    return {
      plan: { code: row.code, name: row.name },
      subscription: { status: row.upload ? 'active' : row.expires ? 'inactive' : 'free', expiresAt: row.expires },
      storage: { limitBytes, usedBytes, reservedBytes, availableBytes },
      features: {
        localGallery: true,
        cloudUpload: allowed,
        automaticBackup: allowed,
        cloudDownload: true,
        cloudSync: row.upload,
      },
    };
  }

  async checkout(auth: AuthDto, body: unknown, ip: string, origin: string) {
    if (
      !auth.session ||
      origin !== new URL(config.url).origin ||
      !config.url.startsWith('https://') ||
      config.currency !== 'BDT'
    )
      throw new ForbiddenException();
    const parsed = z
      .object({
        provider: z.enum(providers),
        code: z.string(),
        months: z.number().int(),
        phone: z.string().regex(/^01[3-9][0-9]{8}$/),
        address: z.string().trim().max(160),
        city: z.string().trim().max(80),
        postcode: z.string().max(10),
      })
      .strict()
      .safeParse(body);
    if (!parsed.success) throw new BadRequestException();
    const v = parsed.data;
    if (v.provider !== 'bkash' && (!v.address || !v.city || !v.postcode)) throw new BadRequestException();
    const repo = this.galleryRepositories.orbitRepository;
    const selected = (await repo.plans('BDT')).find((p) => p.code === v.code && p.months === v.months && p.upload);
    if (!selected || mode(v.provider) === 'off') throw new BadRequestException();
    if (!(await repo.throttle('pay:' + auth.user.id, 10))) throw new HttpException('Try again later', 429);
    const order: Order = {
      id: randomBytes(15).toString('hex'),
      owner: auth.user.id,
      provider: v.provider,
      mode: mode(v.provider),
      code: v.code,
      months: v.months,
      amount: String(selected.amount),
      external: null,
    };
    await repo.begin(order);
    try {
      const { url, external } = await initiate(
        order,
        { ...v, name: auth.user.name, email: auth.user.email, ip },
        config.url,
      );
      await repo.attach(order.id, external);
      return { url };
    } catch {
      throw new ServiceUnavailableException('Payment service unavailable');
    }
  }

  async callback(id: string, params: Record<string, unknown>) {
    const repo = this.galleryRepositories.orbitRepository;
    const order = await repo.order(id);
    if (order) {
      try {
        if (!(await repo.throttle('return:' + id, 12))) throw new HttpException('Try again later', 429);
        const transaction = await verify(order, params);
        if (transaction)
          await repo.settle(
            order.owner,
            null,
            order.provider + ':' + transaction,
            order.code,
            order.months,
            Number(order.amount),
            'BDT',
            order,
          );
      } catch {
        throw new ServiceUnavailableException('Unable to verify payment');
      }
    }
    return { url: new URL('/account/billing', config.url).href, statusCode: 303 };
  }

  receipts(owner: string) {
    return this.galleryRepositories.orbitRepository.receipts(owner);
  }

  async issueCodes(auth: AuthDto, body: unknown) {
    if (!auth.session || !auth.user.isAdmin) throw new ForbiddenException();
    const input = z
      .object({
        code: z.enum(['lite', 'standard', 'pro']),
        months: z.union([z.literal(1), z.literal(3), z.literal(12)]),
        count: z.number().int().min(1).max(50),
      })
      .strict()
      .safeParse(body);
    if (!input.success) throw new BadRequestException();
    const repo = this.galleryRepositories.orbitRepository;
    if (!(await repo.throttle('issue:' + auth.user.id, 20))) throw new HttpException('Try again later', 429);
    const { code, months, count } = input.data;
    const raw = Array.from({ length: count }, () => randomBytes(12).toString('hex').toUpperCase());
    if (!(await repo.issueCodes(auth.user.id, code, months, raw.map(digest)))) throw new BadRequestException();
    return { codes: raw.map((value) => value.match(/.{4}/g)!.join('-')), code, months };
  }

  async redeem(auth: AuthDto, body: unknown) {
    if (!auth.session) throw new ForbiddenException();
    const input = z
      .object({ token: z.string().max(64) })
      .strict()
      .safeParse(body);
    if (!input.success) throw new BadRequestException();
    const repo = this.galleryRepositories.orbitRepository;
    if (!(await repo.throttle('redeem:' + auth.user.id, 15))) throw new HttpException('Try again later', 429);
    const token = input.data.token.replace(/[-\s]/g, '').toUpperCase();
    if (!/^[0-9A-F]{24}$/.test(token) || !(await repo.redeemCode(auth.user.id, digest(token))))
      throw new BadRequestException('Unable to redeem this code');
    return { activated: true };
  }

  async settle(reviewer: string, body: unknown) {
    const parsed = z
      .object({
        email,
        code: z.enum(['lite', 'standard', 'pro']),
        months: z.union([z.literal(1), z.literal(3), z.literal(12)]),
        reference: z.string().trim().min(6).max(128),
        amount: z.number().int().positive().safe(),
        currency: z.string().length(3),
      })
      .strict()
      .safeParse(body);
    if (!parsed.success) throw new BadRequestException();
    const v = parsed.data;
    const user = await this.userRepository.getByEmail(v.email);
    if (
      !user ||
      v.currency !== config.currency ||
      !(await this.galleryRepositories.orbitRepository.settle(
        user.id,
        reviewer,
        'manual:' + v.reference,
        v.code,
        v.months,
        v.amount,
        v.currency,
      ))
    )
      throw new BadRequestException('Check account, payment reference and price');
    return { activated: true };
  }

  async updatePlan(body: unknown) {
    const parsed = plan.safeParse(body);
    if (!parsed.success) throw new BadRequestException();
    const { code, capacity, enabled, monthly } = parsed.data;
    return {
      updated: await this.galleryRepositories.orbitRepository.changePlan(
        code,
        capacity,
        enabled,
        monthly,
        config.currency,
      ),
    };
  }

  async request(body: unknown, ip: string) {
    const parsed = z.union([registration, reset]).safeParse(body);
    if (!parsed.success) throw new BadRequestException();
    if (!(await this.userRepository.getAdmin())) throw new ForbiddenException();
    const { email, purpose } = parsed.data;
    const repo = this.galleryRepositories.orbitRepository;
    const limit = Number(process.env.ORBIT_EMAIL_RATE_LIMIT || 5);
    if (
      !(await repo.throttle('ip:' + digest(ip), limit * 4)) ||
      !(await repo.throttle('email:' + digest(email), limit))
    )
      throw new HttpException('Try again later', 429);
    const {
      notifications: { smtp },
    } = await this.getConfig({ withCache: true });
    if (!smtp.enabled) throw new ServiceUnavailableException('Email unavailable');
    const existing = await this.userRepository.getByEmail(email, { withPassword: true });
    if (purpose === 'register' ? !!existing : !existing?.password) return { accepted: true };
    const token = randomBytes(32).toString('hex');
    await repo.challenge(email, parsed.data.purpose === 'register' ? parsed.data.name : '', purpose, digest(token));
    const link = new URL(purpose === 'register' ? '/verify-email' : '/reset-password', config.url);
    link.hash = token;
    const subject = purpose === 'register' ? 'Verify your email' : 'Reset your password';
    await this.emailRepository.sendEmail({
      to: email,
      subject: config.name + ' — ' + subject,
      from: smtp.from,
      replyTo: smtp.replyTo || smtp.from,
      smtp: smtp.transport,
      text: subject + ' within 30 minutes: ' + link.href,
      html: '<a href="' + link.href + '">' + subject + '</a> (30 minutes)',
    });
    return { accepted: true };
  }

  async finish(body: unknown) {
    const parsed = complete.safeParse(body);
    if (!parsed.success || parsed.data.password !== parsed.data.confirm) throw new BadRequestException();
    const { token, password } = parsed.data;
    const repo = this.galleryRepositories.orbitRepository;
    const row = await repo.consume(digest(token));
    if (!row) throw new BadRequestException('Invalid or expired link');
    if (row.purpose === 'register') {
      await this.createUser({
        email: row.email,
        name: row.name,
        password,
        isAdmin: false,
        shouldChangePassword: false,
        quotaSizeInBytes: null,
      });
    } else {
      const user = await this.userRepository.getByEmail(row.email, { withPassword: true });
      if (!user?.password) throw new BadRequestException();
      await repo.reset(user.id, await this.cryptoRepository.hashBcrypt(password, SALT_ROUNDS));
    }
    return { completed: true };
  }
}
