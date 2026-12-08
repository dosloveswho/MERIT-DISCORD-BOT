"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LEADERBOARD_NAV_PREFIX = void 0;
exports.buildLeaderboardView = buildLeaderboardView;
exports.handleLeaderboardNavButton = handleLeaderboardNavButton;
const discord_js_1 = require("discord.js");
const databaseService_1 = require("../services/databaseService");
const logger_1 = require("../utils/logger");
exports.LEADERBOARD_NAV_PREFIX = "leaderboard_nav_";
const RANK_MEDALS = {
    1: "🥇",
    2: "🥈",
    3: "🥉",
};
/**
 * Builds the embed + button row for one page of the leaderboard.
 * `page` is 0-indexed.
 */
async function buildLeaderboardView(pageSize, page, requesterId) {
    const { users, totalCount } = await databaseService_1.databaseService.getLeaderboardPage(pageSize, page * pageSize);
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    // Clamp in case the leaderboard shrank since the last click.
    const safePage = Math.min(page, totalPages - 1);
    const offset = safePage * pageSize;
    const { users: safeUsers } = safePage === page ? { users } : await databaseService_1.databaseService.getLeaderboardPage(pageSize, offset);
    const embed = new discord_js_1.EmbedBuilder()
        .setTitle("🏆 Merit Leaderboard")
        .setColor(0xf1c40f)
        .setFooter({ text: `Page ${safePage + 1} of ${totalPages}` });
    if (safeUsers.length === 0) {
        embed.setDescription("No merit records found yet.");
    }
    else {
        const lines = safeUsers.map((user, index) => {
            const rank = offset + index + 1;
            const medal = RANK_MEDALS[rank] ?? `**${rank}.**`;
            return `${medal} <@${user.discord_user_id}> — **${user.total_merits}** merits`;
        });
        embed.setDescription(lines.join("\n"));
    }
    const components = [buildNavRow(pageSize, safePage, totalPages, requesterId)];
    return { embed, components };
}
function buildNavRow(pageSize, page, totalPages, requesterId) {
    const isFirst = page <= 0;
    const isLast = page >= totalPages - 1;
    const makeButton = (action, label, disabled) => new discord_js_1.ButtonBuilder()
        .setCustomId(`${exports.LEADERBOARD_NAV_PREFIX}${action}-${pageSize}-${page}-${requesterId}`)
        .setLabel(label)
        .setStyle(discord_js_1.ButtonStyle.Secondary)
        .setDisabled(disabled);
    return new discord_js_1.ActionRowBuilder().addComponents(makeButton("first", "«", isFirst), makeButton("prev", "‹", isFirst), makeButton("next", "›", isLast), makeButton("last", "»", isLast));
}
async function handleLeaderboardNavButton(interaction) {
    if (!interaction.customId.startsWith(exports.LEADERBOARD_NAV_PREFIX))
        return;
    const payload = interaction.customId.slice(exports.LEADERBOARD_NAV_PREFIX.length);
    const [action, pageSizeRaw, currentPageRaw, requesterId] = payload.split("-");
    if (interaction.user.id !== requesterId) {
        await interaction.reply({
            content: "❌ Only the person who ran `/leaderboards` can use these buttons.",
            ephemeral: true,
        });
        return;
    }
    const pageSize = parseInt(pageSizeRaw, 10);
    const currentPage = parseInt(currentPageRaw, 10);
    await interaction.deferUpdate();
    try {
        const { totalCount } = await databaseService_1.databaseService.getLeaderboardPage(pageSize, 0);
        const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
        let targetPage = currentPage;
        switch (action) {
            case "first":
                targetPage = 0;
                break;
            case "prev":
                targetPage = Math.max(0, currentPage - 1);
                break;
            case "next":
                targetPage = Math.min(totalPages - 1, currentPage + 1);
                break;
            case "last":
                targetPage = totalPages - 1;
                break;
        }
        const { embed, components } = await buildLeaderboardView(pageSize, targetPage, requesterId);
        await interaction.editReply({ embeds: [embed], components });
    }
    catch (error) {
        logger_1.logger.error("Leaderboard navigation button failed", error, { action, pageSize, currentPage });
        await interaction.followUp({
            content: "❌ Unable to update the leaderboard right now.\n\nPlease try again later.",
            ephemeral: true,
        });
    }
}
