SCP: Site Management wiki (with full mod edit mode)

1. Open index.html to preview. Click Log in (top bar) and enter the mod code (default: scpmod, change modCode in data.js).
2. Edit mode works like PowerPoint: Home, Insert, Design (themes, corners, top bar, fonts), Wires tabs.
   Click the logo, top bar, footer, announcement bar, status dots, cards or pictures to edit them.
3. UPDATE SITE (no file replacing): File > Update settings and options.
   - GitHub: enter owner, repository and a token (Contents: Read and write, only that repo).
     After that, pressing Update site commits edits.js and your host redeploys by itself.
   - Or download edits.js and upload it by hand.
4. Discord login: File > Site settings. Create an app at discord.com/developers, add the redirect address
   shown there, paste the Client ID, and list the Discord usernames of your mods (one per line). Listed people get an Edit site button.
   (This only controls who sees the Edit button. Changes still need Update site to reach visitors.)
5. data.js is only the starting content. After your first update, edits.js is the source of truth.

FULL GITHUB GUIDE: open SETUP-GUIDE.html (double-click it)

EXTRA TOOLS (in edit mode)
- Full screen (top bar): hides every panel so you see the whole wiki. Esc brings them back.
- Drag the edge of the Pages / Properties panels to resize; click the small arrow to hide them; "Hide ribbon" shrinks the toolbar.
- Commands (Ctrl+K): type to jump to any page or section, add a section, change theme, undo, etc.
- AI helper: rewrite selected text or write a new section. Works in the Claude preview; elsewhere it copies a prompt for you to paste into Claude.
- Check site: finds empty buttons, missing pictures and leftover placeholder text.
- Restore points: save a named copy of the site and go back to it later.
