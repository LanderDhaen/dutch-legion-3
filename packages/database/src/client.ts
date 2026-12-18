import { Database } from "@/types/database"
import { Pool, types } from "pg"
import { CamelCasePlugin, Kysely, PostgresDialect } from "kysely"
import { Context, Effect, Layer } from "effect"


types.setTypeParser(types.builtins.DATE, (val) => val)

export const dialect = new PostgresDialect({
  pool: new Pool({
    connectionString: process.env.DATABASE_URL,
  }),
})

export class DatabaseClientService extends Context.Service<DatabaseClientService>() ("DatabaseClientService", {
    make: Effect.gen(function* () {
      const client = new Kysely<Database>({
        dialect,
        plugins: [new CamelCasePlugin()],
      })

        return client
    })
}
) {
  static readonly Live = Layer.effect(this, this.make)
}

