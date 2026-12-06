import {
  ExecutionContext,
  INestApplication,
  ModuleMetadata,
  Type,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { JwtAuthGuard } from '../modules/auth/guards/jwt-auth.guard';
import { PremiumGuard } from '../modules/subscriptions/guards/premium.guard';

export interface ControllerAppOptions {
  /** The service the controller injects, replaced by `mock`. */
  service: { provide: Type<unknown>; mock: object };
  /** The signed-in user that JwtAuthGuard puts on the request. */
  user?: object;
  /** Modules the controller's own guards need (e.g. ThrottlerModule). */
  imports?: ModuleMetadata['imports'];
  /** Other guards to let every request through (e.g. WebhookAuthGuard). */
  openGuards?: Type<unknown>[];
}

/**
 * Starts one controller over HTTP, for specs that check what reaches the
 * service through the route: body validation pipes run only this way, not
 * when a spec calls the controller method directly.
 *
 * JwtAuthGuard lets every request in as `user`; PremiumGuard and the
 * `openGuards` let every request through: guards have their own specs.
 * Close the app in afterAll.
 */
export async function createControllerApp(
  controller: Type<unknown>,
  {
    service,
    user = { id: 'user-1' },
    imports = [],
    openGuards = [],
  }: ControllerAppOptions,
): Promise<INestApplication> {
  const builder = Test.createTestingModule({
    imports,
    controllers: [controller],
    providers: [{ provide: service.provide, useValue: service.mock }],
  })
    .overrideGuard(JwtAuthGuard)
    .useValue({
      canActivate: (context: ExecutionContext) => {
        context.switchToHttp().getRequest<{ user: object }>().user = user;
        return true;
      },
    })
    .overrideGuard(PremiumGuard)
    .useValue({ canActivate: () => true });
  for (const guard of openGuards) {
    builder.overrideGuard(guard).useValue({ canActivate: () => true });
  }
  const module = await builder.compile();

  const app = module.createNestApplication({ logger: false });
  await app.init();
  return app;
}
