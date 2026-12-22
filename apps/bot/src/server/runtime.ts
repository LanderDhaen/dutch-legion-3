import { ServerService, type Server } from "@workspace/server"
import { Effect, ManagedRuntime } from "effect"

const runtime = ManagedRuntime.make(ServerService.layer)

export const run = <A, E>(request: (server: Server) => Effect.Effect<A, E>) =>
  runtime.runPromise(
    ServerService.use((server) => request(server).pipe(Effect.result))
  )
