# agentruf-mcp

**German phone numbers for AI agents.** An MCP server that lets your AI client create a
German-speaking phone agent, get a German phone number for it and read the calls afterwards,
with summary and transcript.

`agentruf-mcp` is a small local bridge (one file, no dependencies) to the hosted
[agentruf](https://agentruf.de) server at `https://api.agentruf.de/mcp`. Use it with MCP clients
that start servers over stdio, such as Claude Desktop, Cursor, Windsurf, VS Code, Cline or Zed.
It signs you in once in the browser and then forwards every MCP message.

*Deutsch: siehe [unten](#auf-deutsch).*

## Quick start

You need Node.js 18 or newer and git.

1. Get the code and sign in once (opens the browser: email address, then a 6-digit code; a new
   address gets an account):

   ```bash
   git clone https://github.com/Lucaasdasd/agentruf.git ~/agentruf
   node ~/agentruf/mcp/index.js login
   ```

2. Add the server to your MCP client. Use the full path, because some clients don't expand `~`
   (Windows: `C:\Users\you\agentruf\mcp\index.js`):

   ```json
   {
     "mcpServers": {
       "agentruf": {
         "command": "node",
         "args": ["/Users/you/agentruf/mcp/index.js"]
       }
     }
   }
   ```

3. Ask your agent, for example: *"Set up a phone assistant for my hair salon in Ingolstadt that takes
   appointment requests."*

Signing in first is optional: without it, the server opens the sign-in page on first use. Some
clients give up waiting before you are done, so signing in first is the safer way. To update, run
`git -C ~/agentruf pull`.

**Your client can connect to remote servers?** Then you don't need this package. Add the URL directly,
for example in Claude Code:

```bash
claude mcp add --transport http agentruf https://api.agentruf.de/mcp
```

## Tools

| Tool | What it does |
| --- | --- |
| `account_info` | Balance, prices, numbers and limits of the account |
| `create_agent` | Create a German-speaking phone agent: name, greeting, instructions, voice, webhooks |
| `list_agents`, `update_agent`, `delete_agent` | Manage agents |
| `list_voices` | German voices with audio previews |
| `list_available_numbers` | How to get a number (in test mode: a test number right away) |
| `buy_number` | Request a German number for an agent, registered in the user's name |
| `get_number_request` | Status of a number request |
| `list_numbers`, `assign_number`, `release_number` | Manage numbers |
| `make_call` | Let the agent call a German number for a task the other side expects (off by default) |
| `list_calls`, `get_call` | Calls with duration, summary and transcript |
| `add_credit` | Link to top up the prepaid balance |

Every agent tells callers that it is an AI and that the call is transcribed.
Outbound calls are enabled per account on request. No advertising or cold calls; emergency,
premium-rate and service numbers are never called.

## Good to know

- **Numbers in your name.** German law requires every phone number to be registered to a name and
  address (§ 172 TKG), and local numbers need a residence or business address in that area code. So
  `buy_number` returns a link: you upload an ID and a proof of address and sign on screen (about
  3 minutes). The carrier usually reviews it within a few hours, then you get an email.
- **Prices.** Prepaid, no base fee, no minimum term: €3 per local number per 30 days and 12 cents per
  call minute including speech recognition and voice. New accounts get €10 starter credit. Details on
  [agentruf.de](https://agentruf.de).
- **Language.** The phone agents speak German.
- **Privacy.** See the [privacy policy](https://agentruf.de/datenschutz) and
  [terms](https://agentruf.de/nutzungsbedingungen).

## Commands and settings

```text
node index.js          run the MCP server (your MCP client starts this)
node index.js login    sign in once in the browser and store the credentials
node index.js logout   delete the stored credentials
```

| Variable | Meaning |
| --- | --- |
| `AGENTRUF_API_KEY` | Use an API key (`ar_live_…`) instead of the browser sign-in |
| `AGENTRUF_URL` | Server URL, default `https://api.agentruf.de/mcp` |
| `AGENTRUF_CONFIG_DIR` | Where credentials are stored, default `~/.config/agentruf` (Windows: `%APPDATA%\agentruf`) |
| `AGENTRUF_NO_BROWSER` | Print the sign-in link instead of opening the browser |

The sign-in uses OAuth 2.1 with PKCE and a callback on `127.0.0.1`. The credentials file is only
readable by your user (mode 600).

## Development

```bash
npm test
```

The tests run the bridge against a small fake server; they need no account and no network.

## Auf Deutsch

`agentruf-mcp` verbindet KI-Clients, die MCP-Server lokal starten (Claude Desktop, Cursor, Windsurf,
VS Code, Cline …), mit agentruf: deutsche Telefonnummern für KI-Agenten. Repo klonen, einmal anmelden
mit `node ~/agentruf/mcp/index.js login` (E-Mail-Adresse, dann 6-stelliger Code; neue Adressen bekommen
ein Konto mit 10 € Startguthaben), dann den Eintrag oben mit dem vollen Pfad in die Client-Einstellungen
kopieren. Danach kann dein
Agent Telefon-Agenten anlegen, eine Nummer auf deinen Namen beantragen und Anrufe mit Zusammenfassung
lesen. Anleitung: [agentruf.de/anleitung/claude-code-telefon-mcp](https://agentruf.de/anleitung/claude-code-telefon-mcp).

## License

MIT, see [LICENSE](LICENSE). Contact: luca@agentruf.de
