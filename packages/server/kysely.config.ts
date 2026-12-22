import { defineConfig } from "kysely-ctl"
import { dialect } from "#data/dialect"
import { CamelCasePlugin } from "kysely"

export default defineConfig({
  dialect: dialect,
  plugins: [new CamelCasePlugin()],
  migrations: {
    migrationFolder: "src/data/migrations",
  },
  seeds: {
    seedFolder: "src/data/seeds",
  },
})
