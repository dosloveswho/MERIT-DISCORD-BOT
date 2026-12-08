"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.data = void 0;
exports.execute = execute;
const discord_js_1 = require("discord.js");
const databaseService_1 = require("../services/databaseService");
const permissions_1 = require("../utils/permissions");
const config_1 = require("../config/config");
const logger_1 = require("../utils/logger");
const CONFIRM_VALUE = "CONFIRM";
exports.data = new discord_js_1.SlashCommandBuilder()
    .setName("reset")
    .setDescription("⚠️ Permanently erase ALL merit data: every user, total, transaction, and submission.")
    .addStringOption((option) => option
    .setName("confirm")
    .setDescription('Select "CONFIRM" to permanently erase all merit data. This cannot be undone.')
    .setRequired(true)
    .addChoices({ name: "CONFIRM — permanently erase all merit data", value: CONFIRM_VALUE }));
async function execute(interaction) {
    const member = (await interaction.guild?.members.fetch(interaction.user.id).catch(() => null)) ?? null;
    if (!(0, permissions_1.hasMeritManagerRole)(member)) {
        await interaction.reply({
            content: "❌ You do not have permission to use this command.",
            ephemeral: true,
        });
        return;
    }
    const confirmation = interaction.options.getString("confirm", true);
    if (confirmation !== CONFIRM_VALUE) {
        await interaction.reply({
            content: `❌ You must select "${CONFIRM_VALUE}" to proceed. No data was changed.`,
            ephemeral: true,
        });
        return;
    }
    await interaction.deferReply({ ephemeral: true });
    try {
        const result = await databaseService_1.databaseService.resetAllMerits();
        await interaction.editReply({
            content: `✅ All merit data has been erased.\n` +
                `Removed **${result.usersDeleted}** users, **${result.transactionsDeleted}** merit transactions, ` +
                `and **${result.submissionsDeleted}** submissions.`,
        });
        const logChannel = await interaction.client.channels.fetch(config_1.config.meritLogChannelId).catch(() => null);
        if (logChannel && logChannel instanceof discord_js_1.TextChannel) {
            const embed = new discord_js_1.EmbedBuilder()
                .setTitle("🗑️ MERIT DATABASE RESET")
                .setColor(0xe74c3c)
                .setDescription("All merit totals, transactions, submissions, and user records were permanently erased.")
                .addFields({ name: "Performed By", value: `<@${interaction.user.id}>`, inline: true }, { name: "Users Removed", value: String(result.usersDeleted), inline: true }, { name: "Transactions Removed", value: String(result.transactionsDeleted), inline: true }, { name: "Submissions Removed", value: String(result.submissionsDeleted), inline: true })
                .setTimestamp(new Date());
            await logChannel.send({ embeds: [embed] });
        }
    }
    catch (error) {
        logger_1.logger.error("/reset command failed", error);
        await interaction.editReply({
            content: "❌ Failed to reset the merit database. Please check the logs and try again.",
        });
    }
}
