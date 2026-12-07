import { ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";
import { logger } from "../utils/logger";
import { buildLeaderboardView } from "../interactions/leaderboardPanel";

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 25;

export const data = new SlashCommandBuilder()
  .setName("leaderboards")
  .setDescription("View the members with the most merits.")
  .addIntegerOption((option) =>
    option
      .setName("top")
      .setDescription(`How many members to show per page (default ${DEFAULT_LIMIT}, max ${MAX_LIMIT})`)
      .setRequired(false)
      .setMinValue(1)
      .setMaxValue(MAX_LIMIT)
  );

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  await interaction.deferReply();

  const pageSize = interaction.options.getInteger("top") ?? DEFAULT_LIMIT;

  try {
    const { embed, components } = await buildLeaderboardView(pageSize, 0, interaction.user.id);
    await interaction.editReply({ embeds: [embed], components });
  } catch (error) {
    logger.error("/leaderboards command failed", error, { pageSize });
    await interaction.editReply({
      content: "❌ Unable to fetch the leaderboard right now.\n\nPlease try again later.",
    });
  }
}
