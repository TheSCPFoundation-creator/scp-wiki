/* ------------------------------------------------------------------
   SCP: Site Management wiki content.
   Everything on the site is generated from this file.
   Edit the text, add entries, delete entries. No other file needs to change.
   All entries below are SAMPLE content: replace them with your game's real info.
   ------------------------------------------------------------------ */
window.SITE = {
  name: "SCP: Site Management",
  updated: "19 Nov 2026",
  /* The code that unlocks edit mode. Change it to your own. */
  modCode: "scpmod",

  scps: [
    { id: "SCP-173", name: "The Sculpture", cls: "Euclid", zone: "Light Containment",
      summary: "A concrete statue that moves only when nobody is watching it.",
      details: "Never lose line of sight. When several staff are in the room, blink one at a time so the chamber is never unwatched. Keep it sealed in its chamber between tests.",
      tips: ["Assign a dedicated watcher during tests", "Do not enter alone"] },
    { id: "SCP-049", name: "The Plague Doctor", cls: "Euclid", zone: "Heavy Containment",
      summary: "A humanoid that believes it can cure a disease only it can sense.",
      details: "Calm and polite until it decides someone is infected. Keep conversation short and keep medical staff behind security.",
      tips: ["Escort with at least two guards", "Avoid prolonged contact"] },
    { id: "SCP-096", name: "The Shy Guy", cls: "Euclid", zone: "Heavy Containment",
      summary: "Becomes enraged when its face is seen, and hunts the viewer.",
      details: "Never view its face, including on camera feeds. If it is triggered, evacuate the surrounding sector and seal the doors.",
      tips: ["Cameras stay off during cell maintenance", "Evacuate on trigger"] },
    { id: "SCP-106", name: "The Old Man", cls: "Keter", zone: "Heavy Containment",
      summary: "Passes through solid matter and drags victims into a pocket dimension.",
      details: "Contained by a dedicated recontainment procedure. Stay away from walls and floors when the alarm sounds.",
      tips: ["Follow the alarm instructions", "Do not fight it alone"] },
    { id: "SCP-682", name: "Hard-to-Destroy Reptile", cls: "Keter", zone: "Heavy Containment",
      summary: "An extremely hostile creature that adapts to whatever harms it.",
      details: "Breach response is a site-wide priority. Armed teams only. Civilians shelter in place.",
      tips: ["Lockdown first, then respond", "Heavy weapons recommended"] },
    { id: "SCP-999", name: "The Tickle Monster", cls: "Safe", zone: "Light Containment",
      summary: "A friendly, gelatinous creature that cheers up anyone nearby.",
      details: "Safe to approach. Standing close restores health over time while you are hurt. Staff can interact with it for a wave.",
      tips: ["Heals players below 75% health", "Visit after a breach"] },
    { id: "SCP-914", name: "The Clockwork", cls: "Safe", zone: "Light Containment",
      summary: "A machine that refines items placed inside it, depending on the setting.",
      details: "Choose a setting, insert an item, and collect the result. Results can be better, worse, or unusable.",
      tips: ["Start on a low setting", "Keep spare keycards out of the chamber"] },
    { id: "SCP-500", name: "Panacea", cls: "Safe", zone: "Medical Wing",
      summary: "A small bottle of pills said to cure disease.",
      details: "Restricted to senior medical staff. Logged on every use.",
      tips: ["Requires Level 4 clearance"] }
  ],

  teams: [
    { name: "Site Administration", role: "Runs the facility", color: "#3fd8e0",
      blurb: "Sets objectives, approves tests and decides when to lock the site down." },
    { name: "Security", role: "Keeps order", color: "#2ee06b",
      blurb: "Guards checkpoints and escorts staff. First responders to any alarm." },
    { name: "Scientific Department", role: "Runs experiments", color: "#e8efec",
      blurb: "Requests tests, records results and reports anomalies." },
    { name: "Medical", role: "Heals and revives", color: "#7ee0a0",
      blurb: "Treats injured staff and handles contamination cases." },
    { name: "Engineering", role: "Repairs the site", color: "#e0a526",
      blurb: "Restores power, reopens sealed doors and fixes damaged systems." },
    { name: "Class-D Personnel", role: "Test subjects", color: "#ff8a3d",
      blurb: "Expendable staff used in tests. Try to survive, or escape." },
    { name: "Chaos Insurgency", role: "Hostile faction", color: "#e5372e",
      blurb: "Raids the site to free anomalies and steal documents." }
  ],

  armory: [
    { name: "Security Pistol", type: "Weapon", access: "Level 2", note: "Standard sidearm for guards." },
    { name: "Submachine Gun", type: "Weapon", access: "Level 3", note: "Fast fire rate, short range." },
    { name: "Assault Rifle", type: "Weapon", access: "Level 4", note: "Reliable at all ranges." },
    { name: "Taser", type: "Gadget", access: "Level 2", note: "Stuns for a few seconds." },
    { name: "Flashlight", type: "Gadget", access: "Level 1", note: "Essential in blackouts." },
    { name: "Medkit", type: "Medical", access: "Level 2", note: "Restores a large amount of health." },
    { name: "Radio", type: "Gadget", access: "Level 1", note: "Talk to your team across the site." },
    { name: "Keycard", type: "Access", access: "Level 1 to 5", note: "Opens doors up to its level." }
  ],

  guides: [
    { title: "Getting started", body: "Pick a team, check your objective in the menu, and learn the checkpoints near your spawn. Stay with your team until you know the map." },
    { title: "How containment works", body: "Every anomaly has a chamber and a procedure. Follow the procedure during tests. If something goes wrong, the site alarm sounds and security responds." },
    { title: "What to do in a breach", body: "Move away from the breach, use the radio, and wait for security to clear the sector. Scientists and medical staff should shelter in place." },
    { title: "Keycards and access levels", body: "Doors check the highest keycard in your inventory. Higher levels reach more rooms and the heavy containment wing." }
  ],

  news: [
    { date: "19 Nov 2026", title: "Wiki launched", body: "The first version of the SCP: Site Management wiki is live." },
    { date: "12 Nov 2026", title: "Sample patch notes", body: "Replace this with your latest update. Add a new line to the news list in data.js." },
    { date: "05 Nov 2026", title: "Sample event", body: "Describe a limited-time event here." }
  ]
};
