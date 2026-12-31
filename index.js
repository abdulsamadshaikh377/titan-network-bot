require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  PermissionFlagsBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} = require("discord.js");

const token = process.env.DISCORD_TOKEN;
const clientId = process.env.CLIENT_ID;
const guildId = process.env.GUILD_ID;

if (!token || !clientId || !guildId) {
  console.error("Missing DISCORD_TOKEN, CLIENT_ID, or GUILD_ID environment variable.");
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

const command = new SlashCommandBuilder()
  .setName("confirm")
  .setDescription("Offer a role to a member for confirmation")
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
  .addUserOption(option =>
    option.setName("member").setDescription("Member receiving the offer").setRequired(true)
  )
  .addRoleOption(option =>
    option.setName("role").setDescription("Role being offered").setRequired(true)
  )
  .addStringOption(option =>
    option.setName("message").setDescription("Optional note included in the DM").setRequired(false)
  );

async function registerCommands() {
  const rest = new REST({ version: "10" }).setToken(token);
  await rest.put(
    Routes.applicationGuildCommands(clientId, guildId),
    { body: [command.toJSON()] }
  );
  console.log("Slash command /confirm registered for the configured server.");
}

client.once("ready", () => {
  console.log(`Logged in as ${client.user.tag}`);
});

client.on("interactionCreate", async interaction => {
  if (interaction.isChatInputCommand() && interaction.commandName === "confirm") {
    if (!interaction.inGuild()) {
      return interaction.reply({ content: "Use this command inside your server.", ephemeral: true });
    }

    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageRoles)) {
      return interaction.reply({ content: "You need Manage Roles permission to offer roles.", ephemeral: true });
    }

    const memberUser = interaction.options.getUser("member", true);
    const role = interaction.options.getRole("role", true);
    const note = interaction.options.getString("message") || "";

    if (memberUser.bot) {
      return interaction.reply({ content: "You can't send role offers to bots.", ephemeral: true });
    }

    const guild = interaction.guild;
    const botMember = await guild.members.fetchMe();
    if (!botMember.permissions.has(PermissionFlagsBits.ManageRoles)) {
      return interaction.reply({ content: "I need the Manage Roles permission.", ephemeral: true });
    }

    if (role.managed || role.id === guild.id || role.position >= botMember.roles.highest.position) {
      return interaction.reply({
        content: "I can't assign that role. Move my bot role above the offered role, and choose a normal assignable role.",
        ephemeral: true
      });
    }

    const offerId = `${interaction.id}`;
    const yes = new ButtonBuilder()
      .setCustomId(`roleoffer:yes:${offerId}:${memberUser.id}:${role.id}`)
      .setLabel("YES")
      .setStyle(ButtonStyle.Success);
    const no = new ButtonBuilder()
      .setCustomId(`roleoffer:no:${offerId}:${memberUser.id}:${role.id}`)
      .setLabel("NO")
      .setStyle(ButtonStyle.Danger);

    const embed = new EmbedBuilder()
      .setColor(0x16b9d4)
      .setTitle("Role Confirmation")
      .setDescription(`You've been offered the **${role.name}** role in **${guild.name}**.\n\nDo you accept this role?${note ? `\n\n**Message:** ${note}` : ""}`)
      .setFooter({ text: "Only the selected member can respond." });

    try {
      const dm = await memberUser.send({
        embeds: [embed],
        components: [new ActionRowBuilder().addComponents(yes, no)]
      });
      await interaction.reply({
        content: `Role offer sent to ${memberUser}.`,
        ephemeral: true
      });
    } catch {
      await interaction.reply({
        content: "I couldn't DM that member. They may have DMs disabled or blocked the bot.",
        ephemeral: true
      });
    }
    return;
  }

  if (interaction.isButton() && interaction.customId.startsWith("roleoffer:")) {
    const parts = interaction.customId.split(":");
    const choice = parts[1];
    const offeredUserId = parts[3];
    const roleId = parts[4];

    if (interaction.user.id !== offeredUserId) {
      return interaction.reply({ content: "This role offer was sent to someone else.", ephemeral: true });
    }

    if (choice === "no") {
      return interaction.update({
        content: "You declined the role offer. No role was assigned.",
        embeds: [],
        components: []
      });
    }

    const guild = await client.guilds.fetch(guildId);
    const role = await guild.roles.fetch(roleId);
    if (!role) {
      return interaction.update({
        content: "This role no longer exists. Please contact a server administrator.",
        embeds: [],
        components: []
      });
    }

    try {
      const member = await guild.members.fetch(offeredUserId);
      const botMember = await guild.members.fetchMe();

      if (role.managed || role.position >= botMember.roles.highest.position ||
          !botMember.permissions.has(PermissionFlagsBits.ManageRoles)) {
        return interaction.update({
          content: "I can't assign this role right now. Please contact a server administrator.",
          embeds: [],
          components: []
        });
      }

      await member.roles.add(role, "Member accepted a role offer.");
      return interaction.update({
        content: `You accepted **${role.name}**. The role has been assigned!`,
        embeds: [],
        components: []
      });
    } catch (error) {
      console.error("Role assignment failed:", error);
      return interaction.update({
        content: "I couldn't assign the role. Please contact a server administrator.",
        embeds: [],
        components: []
      });
    }
  }
});

(async () => {
  try {
    await registerCommands();
    await client.login(token);
  } catch (error) {
    console.error("Startup failed:", error);
    process.exit(1);
  }
})();
