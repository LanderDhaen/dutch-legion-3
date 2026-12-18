import { Database } from "@/types/database"
import { Executable, Kysely } from "kysely"
import { Array, Context, Effect, Layer, Option, Schema } from "effect"
import { DatabaseClientService } from "./client";

const Info = Schema.Struct({
  code: Schema.String,
  constraint: Schema.Option(Schema.String),
})

export class DatabaseError extends Schema.TaggedError<
  DatabaseError,
  { readonly brand: unique symbol }
>()("DatabaseError", {
  info: Schema.Option(Info),
  cause: Schema.Unknown,
}) {}

export class DatabaseService extends Context.Service<DatabaseService>()(
  "DatabaseService",
  {
    make: Effect.gen(function* () {
      const db = yield* DatabaseClientService

      const execute = <A>(executable: () => Promise<A>) =>
        Effect.tryPromise({
          try: executable,
          catch: (error) =>
            new DatabaseError({
              info: Schema.decodeUnknownOption(Info)(error),
              cause: error,
            }),
        })

      return {
        maybeOne: <A>(query: (db: Kysely<Database>) => Executable<A>) =>
          execute(() => query(db).executeTakeFirst()).pipe(
            Effect.map(Option.fromNullishOr)
          ),

        requireOne: <A>(query: (db: Kysely<Database>) => Executable<A>) =>
          execute(() => query(db).executeTakeFirst()).pipe(
            Effect.map(Option.fromNullishOr),
            Effect.flatMap(Effect.fromOption)
          ),

        maybeSome: <A>(query: (db: Kysely<Database>) => Executable<A>) =>
          execute(() => query(db).execute()).pipe(
            Effect.map(Option.liftPredicate(Array.isArrayNonEmpty))
          ),

        requireSome: <A>(query: (db: Kysely<Database>) => Executable<A>) =>
          execute(() => query(db).execute()).pipe(
            Effect.map(Option.liftPredicate(Array.isArrayNonEmpty)),
            Effect.flatMap(Effect.fromOption)
          ),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(this, this.make).pipe(
    Layer.provide(DatabaseClientService.Live)
  )
}
