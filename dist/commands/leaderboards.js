"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.data = void 0;
exports.execute = execute;
const discord_js_1 = require("discord.js");
const logger_1 = require("../utils/logger");
const leaderboardPanel_1 = require("../interactions/leaderboardPanel");
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 25;
exports.data = new discord_js_1.SlashCommandBuilder()
    .setName("leaderboards")
    .setDescription("View the members with the most merits.")
    .addIntegerOption((option) => option
    .setName("top")
    .setDescription(`How many members to show per page (default ${DEFAULT_LIMIT}, max ${MAX_LIMIT})`)
    .setRequired(false)
    .setMinValue(1)
    .setMaxValue(MAX_LIMIT));
async function execute(interaction) {
    await interaction.deferReply();
    const pageSize = interaction.options.getInteger("top") ?? DEFAULT_LIMIT;
    try {
        const { embed, components } = await (0, leaderboardPanel_1.buildLeaderboardView)(pageSize, 0, interaction.user.id);
        await interaction.editReply({ embeds: [embed], components });
    }
    catch (error) {
        logger_1.logger.error("/leaderboards command failed", error, { pageSize });
        await interaction.editReply({
            content: "❌ Unable to fetch the leaderboard right now.\n\nPlease try again later.",
        });
    }
}
