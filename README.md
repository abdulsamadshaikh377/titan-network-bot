# TITAN Role Confirmation Bot

A Discord.js v14 bot that lets an authorized server member offer any assignable role to a selected member.

## Command

`/confirm member:@member role:@role message:optional note`

The selected member receives a DM with **YES** and **NO** buttons. Only that member can use the buttons. YES assigns the offered role; NO declines without assigning it.

## Setup

1. Create a Discord application and add its bot.
2. Enable the `applications.commands` and `bot` scopes in the invite URL.
3. Give the bot **Manage Roles** permission. Do not give Administrator.
4. In Discord Server Settings → Roles, move the bot's role above every role it needs to assign.
5. Copy `.env.example` to `.env` and fill in:
   - `DISCORD_TOKEN`: bot token from Developer Portal → Bot
   - `CLIENT_ID`: Application ID from Developer Portal → General Information
   - `GUILD_ID`: your Discord server ID (enable Developer Mode, then copy server ID)
6. Install dependencies with `npm install`.
7. Start with `npm start`.

## Security

- Never upload `.env` or share your bot token.
- Keep `.env` private. `.gitignore` excludes it.
- The command requires the caller to have Manage Roles.
- The bot can only assign roles below its own highest role.
- This starter registers the command to one server using `GUILD_ID`.

## Hosting

GitHub stores the code; it does not keep the bot online. Deploy this project to a Node.js host that supports an always-on worker. Add the three environment variables in the host's secret/environment settings. Free plans may sleep or have usage limits.
