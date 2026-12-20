import { NodeRuntime, NodeServices } from "@effect/platform-node"
import { Effect, Redacted } from "effect"
import { Command, Flag } from "effect/cli"
import { ConfigService } from "./config"
import { REST, Routes } from "discord.js"
import { commands } from "./bot"

const sync = Command.make(
  "sync",
  {
    isGlobal: Flag.Boolean("global").pipe(
      Flag.withAlias("g"),
      Flag.withDefault(false)
    ),
  },
  ({ isGlobal }) =>
    Effect.gen(function* () {
      const { discordToken, clientId, guildId } = yield* ConfigService
      const data = commands.map((command) => command.data.toJSON())

      const rest = new REST().setToken(Redacted.value(discordToken))

      yield* Effect.log(
        `Refreshing ${data.length} application commands ${isGlobal ? "globally" : "in this guild"}...`
      )

      yield* Effect.tryPromise(() =>
        isGlobal
          ? rest.put(Routes.applicationCommands(clientId), { body: data })
          : rest.put(Routes.applicationGuildCommands(clientId, guildId), {
              body: data,
            })
      ).pipe(Effect.tapError(Effect.logError), Effect.orDie)

      yield* Effect.log(
        `Successfully reloaded ${data.length} application commands ${isGlobal ? "globally" : "in this guild"}.`
      )
    })
)

const program = Command.run(sync, {
  version: "1.0.0",
})

program.pipe(
  Effect.provide(ConfigService.layer),
  Effect.provide(NodeServices.layer),
  NodeRuntime.runMain
)
