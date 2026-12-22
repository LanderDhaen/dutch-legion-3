import { run } from "#server/runtime"

export const createMember = (
  snowflake: string,
  username: string,
  globalName: string | null
) =>
  run((server) =>
    server.member.create({
      snowflake,
      username,
      globalName,
    })
  )
