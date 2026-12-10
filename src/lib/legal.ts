/**
 * Terms of use and privacy policy, in plain English. Every statement here should
 * match what the app really does: if the data handling changes, change this too
 * (and bump UPDATED).
 */

export const LEGAL_UPDATED = "2026-12-10";

/** Where people can reach the operator. Set NEXT_PUBLIC_CONTACT_EMAIL to show it. */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || null;

export type LegalSection = { title: string; body?: string[]; list?: string[] };

export const TERMS: { intro: string; sections: LegalSection[] } = {
  intro:
    "Partyroom is a free website for running Secret Santa and party games on everyone's phone. By creating or joining a room you agree to these terms. If you don't agree, please don't use Partyroom.",
  sections: [
    {
      title: "Using Partyroom",
      body: [
        "You don't need an account. Whoever creates a room is its host; everyone who joins with the room code, QR code or a link is a player.",
        "Partyroom is meant for friends, families, classrooms and teams. If you're under 13, use it with a parent, guardian or teacher.",
      ],
    },
    {
      title: "Your links are your keys",
      body: [
        "Each host and player gets a private link. Anyone who has a link can use it: the host link runs the room, and a player link shows that player's match and wishlist. Keep them private and only share a player's link with that player.",
        "We can't recover a lost link, and we can't tell who opened one.",
      ],
    },
    {
      title: "What you put in a room",
      body: ["You're responsible for the names, event names, notes, wishlists and links you add. Don't add anything that is:"],
      list: [
        "illegal, hateful, harassing or sexually explicit",
        "someone else's private information, such as their address or phone number, without their permission",
        "spam, malware or links meant to trick people",
        "a password you use anywhere else (room passwords are visible to the host)",
      ],
    },
    {
      title: "Hosts",
      body: [
        "As a host you can see everyone's name and look, how many wishes each player has added, and the room's settings and rules. You can remove players before the draw.",
        "The host screen never shows who drew whom. You do hold each player's private link so you can send it to them: opening someone else's link would show their match, so please don't.",
        "Please only add people who are happy to take part.",
      ],
    },
    {
      title: "Rooms don't last forever",
      body: [
        "Every room, with everything in it, is deleted 30 days after it's created. After that it can't be restored, so save anything you want to keep, like a wishlist link.",
      ],
    },
    {
      title: "Links to other websites",
      body: [
        "Wishlists can link to shops and other websites. We don't control them and aren't responsible for them, or for anything you buy there.",
      ],
    },
    {
      title: "Fair use",
      body: [
        "Don't try to break, overload, scrape or get around the limits of Partyroom, or to get into rooms you weren't invited to. We may limit, block or delete rooms that break these terms.",
      ],
    },
    {
      title: "No guarantees",
      body: [
        "Partyroom is free and provided as it is. We do our best to keep it working, but it may sometimes be down, slow or wrong, and we may change or stop it at any time.",
        "As far as the law allows, we aren't liable for any loss that comes from using it, including a missed gift exchange, a lost link or a mismatched draw.",
      ],
    },
    {
      title: "Changes",
      body: ["We may update these terms. The date at the top shows when they last changed; using Partyroom after that means you accept the new version."],
    },
  ],
};

export const PRIVACY: { intro: string; sections: LegalSection[] } = {
  intro:
    "Partyroom is built to need as little about you as possible: no accounts, no emails, no ads and no tracking. Here's exactly what we keep, why, and for how long.",
  sections: [
    {
      title: "What we store",
      body: ["Only what a room needs to work:"],
      list: [
        "The room: its event name, game, settings (budget, dates, the host's note), rules and, if set, its join password.",
        "Players: the name and look (avatar) each person picks.",
        "Wishlists: the titles, links and notes players add.",
        "The draw: who gives to whom, so each player can see their own match.",
        "Private links: stored only as one-way hashes, so even we can't read them back.",
      ],
    },
    {
      title: "What we don't collect",
      list: [
        "No accounts, emails, phone numbers or payment details.",
        "No advertising and no analytics or tracking scripts.",
        "No cookies. Emoji reactions travel between phones live and are never saved.",
      ],
    },
    {
      title: "Who can see what",
      list: [
        "Everyone in a room sees the event name, the other players' names and looks, and the host's details.",
        "Your Secret Santa (the person who drew you) sees your wishlist. The host only sees how many wishes you've added.",
        "Your match shows only on your own private link. The host holds that link so they can send it to you, but the host screen never shows the pairings.",
        "The host can see the room's join password.",
      ],
    },
    {
      title: "Keeping Partyroom safe",
      body: [
        "To stop abuse, like guessing room passwords or creating rooms in bulk, we briefly keep a count of requests per IP address. These counts are deleted after about a day and aren't used for anything else.",
      ],
    },
    {
      title: "On your device",
      body: [
        "Partyroom uses your browser's local storage, not cookies, to remember the rooms you're in, whether you've already opened your gift, and your sound and theme choices. It stays on your device; clear your browser's site data to remove it.",
      ],
    },
    {
      title: "How long we keep it",
      body: [
        "Every room is deleted automatically 30 days after it's created, along with its players, wishlists, rules and draw. Rate-limit counts are deleted after about a day.",
      ],
    },
    {
      title: "Where it lives",
      body: [
        "Partyroom runs on Vercel (website hosting) and Supabase (database and live updates). They process this data only to run the service for us. Data may be handled in countries other than yours.",
      ],
    },
    {
      title: "Your choices",
      body: [
        "You can change your name, look and wishlist at any time, and leave a room before the draw. A host can remove players before the draw. Everything else goes when the room does, 30 days after it's made.",
      ],
    },
    {
      title: "Children",
      body: ["Partyroom isn't aimed at children under 13 on their own. If a child uses it, a parent, guardian or teacher should set up the room."],
    },
    {
      title: "Changes",
      body: ["If we change what we collect or how we use it, we'll update this page and the date at the top."],
    },
  ],
};
