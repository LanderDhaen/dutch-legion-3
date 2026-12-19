import { Database } from "@/types/database"
import { CamelCasePlugin, Kysely } from "kysely"
import { Context, Effect, Layer } from "effect"
import { dialect } from "@/database/dialect";

export class KyselyService extends Context.Service<KyselyService>() ("KyselyService", {
    make: Effect.gen(function* () {      
  return new Kysely<Database>({
        dialect,
        plugins: [new CamelCasePlugin()],
      })
    })
}
) {
  static readonly layer = Layer.effect(this, this.make)
}

