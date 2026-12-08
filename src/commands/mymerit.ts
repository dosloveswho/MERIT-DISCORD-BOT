import {
  ChatInputCommandInteraction,
  EmbedBuilder,
  SlashCommandBuilder,
} from "discord.js";
import { databaseService } from "../services/databaseService";
import { logger } from "../utils/logger";

export const data = new SlashCommandBuilder()
  .setName("mymerit")
  .setDescription("View your own merit total and recent transactions.");

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  await interaction.deferReply({ ephemeral: true });

  try {
    const userRecord = await databaseService.getUser(interaction.user.id);
    const transactions = await databaseService.getRecentTransactions(interaction.user.id, 10);

    const totalMerits = userRecord?.total_merits ?? 0;

    const embed = new EmbedBuilder()
      .setTitle("🏅 My Merits")
      .setColor(0x2ecc71)
      .setThumbnail(interaction.user.displayAvatarURL())
      .addFields(
        { name: "Member", value: `<@${interaction.user.id}>`, inline: true },
        { name: "Total Merits", value: String(totalMerits), inline: true }
      )
      .setTimestamp();

    if (transactions.length === 0) {
      embed.addFields({ name: "Recent Transactions", value: "No merit transactions yet." });
    } else {
      const lines = transactions.map((tx) => {
        const sign = tx.amount >= 0 ? "+" : "";
        const date = new Date(tx.created_at).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        });
        return `**${sign}${tx.amount}** — ${tx.reason} · ${date}`;
      });
      embed.addFields({ name: "Recent Transactions", value: lines.join("\n") });
    }

    await interaction.editReply({ embeds: [embed] });
  } catch (error) {
    logger.error("/mymerit command failed", error, { userId: interaction.user.id });
    await interaction.editReply({
      content: "❌ Unable to fetch your merits right now. Please try again later.",
    });
  }
}
