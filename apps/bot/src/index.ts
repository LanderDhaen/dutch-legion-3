import { NodeRuntime } from "@effect/platform-node"
import { Effect, Redacted, Result } from "effect"
import { ConfigService } from "#config"
import { bot, commands } from "#bot"
import { EmbedBuilder, Events, inlineCode, MessageFlags } from "discord.js"
import { formatDateTime, getCommandName } from "#lib/util"
import { createMember } from "#server/member"

const program = Effect.gen(function* () {
  const { discordToken } = yield* ConfigService

  bot.on(Events.ClientReady, (client) => {
    console.log(`Logged in as ${client.user.tag}!`)
  })

  bot.on(Events.GuildMemberAdd, async (member) => {
    if (member.user.bot) return

    const result = await createMember(
      member.user.id,
      member.user.username,
      member.user.globalName
    )

    const joinChannel = bot.channels.cache.get("1551885631641096293")

    if (!joinChannel || joinChannel.isDMBased() || !joinChannel.isSendable())
      return

    const embed = new EmbedBuilder()
      .setTitle("Nieuw potentieel gespot!")
      .setDescription(`${member.user} is zojuist lid geworden.`)

    if (Result.isFailure(result)) {
      embed.setColor("Orange").setFooter({
        text: "Er is iets misgegaan bij het registreren van de gegevens.",
      })
    }

    if (Result.isSuccess(result)) {
      embed.setColor("Green").setFields(
        {
          name: "Eerste keer",
          value: formatDateTime(result.success.firstJoinedAt),
        },
        {
          name: "Laatste keer",
          value: result.success.lastLeftAt
            ? formatDateTime(result.success.lastLeftAt)
            : "*Niet beschikbaar*",
        },
        {
          name: "Aantal keer",
          value: `${result.success.rejoins > 0 ? result.success.rejoins + 1 : "*Dit is de eerste keer*"}`,
        }
      )
    }

    await joinChannel.send({
      embeds: [embed],
    })
  })

  bot.on(Events.InteractionCreate, async (interaction) => {
    if (interaction.isChatInputCommand()) {
      if (!interaction.inCachedGuild()) {
        const embed = new EmbedBuilder()
          .setColor("Red")
          .setTitle("What happened here?")
          .setDescription(
            `${interaction.client.user.username} can only be used inside a Discord server.`
          )

        return await interaction.reply({
          embeds: [embed],
          flags: MessageFlags.Ephemeral,
        })
      }

      const command = commands.get(interaction.commandName)

      if (!command) {
        const embed = new EmbedBuilder()
          .setColor("Red")
          .setTitle("What happened here?")
          .setDescription(
            `${interaction.client.user.username} does not have a command named ${inlineCode(getCommandName(interaction))}.`
          )
        return await interaction.reply({
          embeds: [embed],
          flags: MessageFlags.Ephemeral,
        })
      }

      try {
        await command.execute(interaction)
      } catch (error) {
        console.error(error)

        const embed = new EmbedBuilder()
          .setColor("Red")
          .setTitle("What happened here?")
          .setDescription(
            `${interaction.client.user.username} encountered an error while executing ${inlineCode(getCommandName(interaction))}.`
          )

        if (interaction.replied || interaction.deferred) {
          await interaction.followUp({
            embeds: [embed],
            flags: MessageFlags.Ephemeral,
          })
        } else {
          await interaction.reply({
            embeds: [embed],
            flags: MessageFlags.Ephemeral,
          })
        }
      }
    }
  })

  yield* Effect.tryPromise(() => bot.login(Redacted.value(discordToken))).pipe(
    Effect.tapError(Effect.logError),
    Effect.orDie
  )
})

program.pipe(Effect.provide(ConfigService.layer), NodeRuntime.runMain)
