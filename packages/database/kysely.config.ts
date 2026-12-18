import { defineConfig } from "kysely-ctl"
import { dialect } from "./src/dialect"
import { CamelCasePlugin } from "kysely"

export default defineConfig({
  dialect: dialect,
  plugins: [new CamelCasePlugin()],
  migrations: {
    migrationFolder: "src/migrations",
  },
  seeds: {
    seedFolder: "src/seeds",
  },
})
