import { Body, Controller, Get, Header, Headers, Param, Post, Put, Query, Redirect } from '@nestjs/common';
import { Endpoint, FormBody, HistoryBuilder } from 'src/decorators.js';
import type { AuthDto } from 'src/dtos/auth.dto.js';
import { Permission } from 'src/enum.js';
import { OrbitService } from 'src/gallery/services/orbit.service.js';
import { Auth, Authenticated, GetLoginDetails } from 'src/middleware/auth.guard.js';
import type { LoginDetails } from 'src/services/auth.service.js';

const describe = (summary: string) =>
  Endpoint({ summary, description: summary, history: new HistoryBuilder().added('v2').beta('v2') });

@Controller('orbit')
export class OrbitController {
  constructor(private service: OrbitService) {}
  @Get('plans')
  @Authenticated({ public: true })
  @describe('List Orbit plans and public settings')
  catalog() {
    return this.service.catalog();
  }

  @Get('entitlements')
  @Authenticated()
  @describe('Read current account storage rights')
  entitlements(@Auth() auth: AuthDto) {
    return this.service.entitlements(auth.user.id);
  }

  @Post('checkout')
  @Authenticated()
  @describe('Start a hosted web payment')
  checkout(
    @Auth() auth: AuthDto,
    @Body() body: unknown,
    @GetLoginDetails() details: LoginDetails,
    @Headers('origin') origin: string,
  ) {
    return this.service.checkout(auth, body, details.clientIp, origin);
  }

  @Get('return/:id')
  @Authenticated({ public: true })
  @Redirect()
  @describe('Verify a hosted checkout return')
  returned(@Param('id') id: string, @Query() query: Record<string, unknown>) {
    return this.service.callback(id, query);
  }

  @Post('return/:id')
  @Authenticated({ public: true })
  @FormBody()
  @Redirect()
  @describe('Verify a hosted checkout notification')
  notified(@Param('id') id: string, @Body() body: Record<string, unknown>) {
    return this.service.callback(id, body);
  }

  @Get('receipts')
  @Authenticated()
  @describe('List your verified payments')
  receipts(@Auth() auth: AuthDto) {
    return this.service.receipts(auth.user.id);
  }

  @Post('codes')
  @Header('Cache-Control', 'no-store')
  @Authenticated({ admin: true, permission: Permission.AdminUserUpdate })
  @describe('Issue single-use Orbit plan codes')
  issueCodes(@Auth() auth: AuthDto, @Body() body: unknown) {
    return this.service.issueCodes(auth, body);
  }

  @Post('redeem')
  @Authenticated()
  @describe('Activate an Orbit plan with a payment code')
  redeem(@Auth() auth: AuthDto, @Body() body: unknown) {
    return this.service.redeem(auth, body);
  }

  @Post('settle')
  @Authenticated({ admin: true, permission: Permission.AdminUserUpdate })
  @describe('Record a manually verified payment and activate storage')
  settle(@Auth() auth: AuthDto, @Body() body: unknown) {
    return this.service.settle(auth.user.id, body);
  }

  @Put('plans')
  @Authenticated({ admin: true, permission: Permission.SystemConfigUpdate })
  @describe('Update an Orbit plan and cycle prices')
  updatePlan(@Body() body: unknown) {
    return this.service.updatePlan(body);
  }

  @Post('email')
  @Authenticated({ public: true })
  @describe('Send a registration or recovery email')
  request(@Body() body: unknown, @GetLoginDetails() details: LoginDetails) {
    return this.service.request(body, details.clientIp);
  }

  @Post('verify')
  @Authenticated({ public: true })
  @describe('Redeem a single-use email token')
  finish(@Body() body: unknown) {
    return this.service.finish(body);
  }
}
