import { Context, Effect, Layer, Schema } from "effect"
import { DatabaseService } from "#data/database"
import { CreateMemberInput, CreateMemberInputSchema } from "#schemas/member"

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
            .requireOne((kysely) =>
              kysely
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
        createMember: Effect.fn("MemberService.createMember")(function* (
          input: CreateMemberInput
        ) {
          const { snowflake, username, globalName } =
            yield* Schema.decodeUnknownEffect(CreateMemberInputSchema)(input)

          return yield* database
            .requireOne((kysely) =>
              kysely
                .insertInto("member")
                .values({
                  id: snowflake,
                  username: username,
                  globalName: globalName,
                })
                .onConflict((oc) =>
                  oc.column("id").doUpdateSet((eb) => ({
                    username: username,
                    globalName: globalName,
                    lastJoinedAt: new Date(),
                    rejoins: eb("member.rejoins", "+", 1),
                  }))
                )
                .returning([
                  "member.id",
                  "member.username",
                  "member.globalName",
                  "member.firstJoinedAt",
                  "member.lastJoinedAt",
                  "member.lastLeftAt",
                  "member.rejoins",
                ])
            )
            .pipe(
              Effect.catchTags({
                DatabaseError: Effect.die,
                NoSuchElementError: Effect.die,
              })
            )
        }),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(this, this.make)
}
