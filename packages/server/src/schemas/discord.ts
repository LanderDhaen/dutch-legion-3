import { Schema } from "effect"

export const SnowflakeSchema = Schema.String.check(
  Schema.isPattern(/^\d{17,20}$/)
)
