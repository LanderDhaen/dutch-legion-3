import { Schema } from "effect"
import { SnowflakeSchema } from "#schemas/discord"

export const CreateMemberInputSchema = Schema.Struct({
  snowflake: SnowflakeSchema,
  username: Schema.String,
  globalName: Schema.NullOr(Schema.String),
})

export type CreateMemberInput = typeof CreateMemberInputSchema.Type
