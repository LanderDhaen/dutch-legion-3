import {
  ChatInputCommandInteraction,
  Collection,
  Client,
  SlashCommandBuilder,
  GatewayIntentBits,
} from "discord.js"

import { ping } from "@/commands/ping"

export interface Command {
  data: SlashCommandBuilder
  execute: (interaction: ChatInputCommandInteraction<"cached">) => Promise<void>
}

export const bot = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
})

export const commands = new Collection<string, Command>([
  [ping.data.name, ping],
])
