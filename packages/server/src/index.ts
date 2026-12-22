import { Context, Effect, Layer } from "effect"
import { DatabaseService } from "#data/database"
import { MemberService } from "#services/member"

export class ServerService extends Context.Service<ServerService>()(
  "ServerService",
  {
    make: Effect.gen(function* () {
      const member = yield* MemberService

      return {
        member: {
          create: member.createMember,
        },
      }
    }),
  }
) {
  static readonly layer = Layer.effect(this, this.make).pipe(
    Layer.provide(MemberService.layer),
    Layer.provide(DatabaseService.layer)
  )
}

export type Server = Context.Service.Shape<typeof ServerService>
