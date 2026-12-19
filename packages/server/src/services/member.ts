import { Context, Effect, Layer, Schema } from "effect"
import { DatabaseService } from "@/database"

export class MemberNotFoundError extends Schema.TaggedError<
  MemberNotFoundError,
  { readonly brand: unique symbol }
>()("MemberNotFoundError", {
  message: Schema.String,
}) {}

export class MemberService extends Context.Service<MemberService>()(
  "MemberService",
  {
    make: Effect.gen(function* () {
      const database = yield* DatabaseService

      return {
        getMember: Effect.fn("MemberService.getMember")(function* (id: string) {
          return yield* database
            .requireOne((db) =>
              db
                .selectFrom("member")
                .select(["member.id", "member.username", "member.globalName"])
                .where("member.id", "=", id)
            )
            .pipe(
              Effect.catchTags({
                DatabaseError: Effect.die,
                NoSuchElementError: () =>
                  Effect.fail(
                    new MemberNotFoundError({
                      message: `Member with id ${id} could not be found`,
                    })
                  ),
              })
            )
        }),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(this, this.make)
}
