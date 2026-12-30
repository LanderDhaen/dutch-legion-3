import { NodeRuntime } from "@effect/platform-node"
import { Effect, Redacted, Result } from "effect"
import { ConfigService } from "#config"
import { bot, commands } from "#bot"
import {
  CollapsibleBuilder,
  CollapsibleItemBuilder,
  Colors,
  ContainerBuilder,
  EmbedBuilder,
  Events,
  inlineCode,
  MessageFlags,
  SeparatorBuilder,
  TextDisplayBuilder,
} from "discord.js"
import { formatDateTime, getCommandName } from "#lib/util"
import { createMember } from "#server/member"

const program = Effect.gen(function* () {
  const { discordToken } = yield* ConfigService

  bot.on(Events.ClientReady, (client) => {
    console.log(`Logged in as ${client.user.tag}!`)
  })

  bot.on(Events.GuildMemberAdd, async (member) => {
    if (member.user.bot) {
      return console.log(
        "[GuildMemberAdd] DL Manager ignored a bot joining the server."
      )
    }

    const result = await createMember(
      member.user.id,
      member.user.username,
      member.user.globalName
    )

    // TODO: Store and retrieve the system channel ID from the database instead of hardcoding it.

    const systemChannel = bot.channels.cache.get("1551885631641096293")

    if (!systemChannel) {
      return console.log(
        "[GuildMemberAdd] DL Manager could not find the system channel."
      )
    }

    if (systemChannel.isDMBased() || !systemChannel.isSendable()) {
      return console.log(
        "[GuildMemberAdd] DL Manager can't send messages to this channel."
      )
    }

    const container = new ContainerBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent("### Versterking gearriveerd!"),
        new TextDisplayBuilder().setContent(
          `${member.user} is zojuist lid geworden`
        )
      )
      .addSeparatorComponents(new SeparatorBuilder())

    const collapsible = new CollapsibleBuilder().addItems(
      new CollapsibleItemBuilder()
        .setLabel("Gebruikersinformatie")
        .setDescription("Bekijk de informatie van Discord.")
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `**Gebruikersnaam:** \n ${member.user.username}`
          ),
          new TextDisplayBuilder().setContent(
            `**Globale naam:** \n ${member.user.globalName ?? "*Niet beschikbaar*"}`
          ),
          new TextDisplayBuilder().setContent(
            `**Aangemaakt:** \n ${formatDateTime(member.user.createdAt)}`
          )
        )
    )

    container.addCollapsibleComponents(collapsible)

    if (Result.isSuccess(result)) {
      container.setAccentColor(Colors.Green)

      collapsible.addItems(
        new CollapsibleItemBuilder()
          .setLabel("Systeeminformatie")
          .setDescription("Bekijk de informatie van ons systeem.")
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
              `**Eerste keer:** \n ${formatDateTime(result.success.firstJoinedAt)}`
            ),
            new TextDisplayBuilder().setContent(
              `**Laatste keer:** \n ${formatDateTime(result.success.lastJoinedAt) ?? formatDateTime(result.success.firstJoinedAt)}`
            ),
            new TextDisplayBuilder().setContent(
              `**Aantal keer:** \n ${result.success.rejoins + 1}`
            )
          )
      )
    } else {
      container.setAccentColor(Colors.Orange)
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          "-# De registratie van deze gebruiker kon niet worden voltooid."
        )
      )
    }

    await systemChannel.send({
      components: [container],
      flags: MessageFlags.IsComponentsV2,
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
