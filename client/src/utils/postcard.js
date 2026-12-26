/**
 * A postcard is picked, never typed: its link only says which piece, picture and message were chosen.
 * Links are out in the world for good, so never reuse or renumber a message id. Add new ones at the end.
 */
export const SCENES = [
   { id: 'como', place: 'Lake Como', line: 'by the afternoon boat' },
   { id: 'hills', place: 'The Hill Country', line: 'by the morning train' },
   { id: 'galle', place: 'Galle', line: 'after the last light' },
   { id: 'riviera', place: 'The Riviera', line: 'the long way home' }
];

export const MESSAGES = [
   { id: 1, text: 'I saw this and thought of you. It already looks like yours.' },
   { id: 2, text: 'The view is good. You, wearing this, would be better.' },
   { id: 3, text: 'Some things are made for one person. I think I found yours.' },
   { id: 4, text: 'No occasion. Just good taste, and you have it.' },
   { id: 5, text: 'I found the outfit. Now we only need the invitation.' },
   { id: 6, text: 'Wear this and let them wonder where you have been.' },
   { id: 7, text: 'You said you had nothing to wear. I took it personally.' },
   { id: 8, text: 'If anyone asks what I would like this year, you never saw this card.' },
   { id: 9, text: 'A long lunch, no phones, and you in this. Name the day.' },
   { id: 10, text: 'This has been waiting for someone. I told it about you.' },
   { id: 11, text: 'I am not saying you need it. I am saying it needs you.' },
   { id: 12, text: 'Proof that I do listen. This is exactly your taste.' },
   { id: 13, text: 'Keep this one for the evening everyone talks about later.' },
   { id: 14, text: 'The world is loud. This is not. You will like it.' },
   { id: 15, text: 'Happy holidays. May the table be full, and you the best dressed one at it.', holiday: true },
   { id: 16, text: 'A new year deserves a good entrance. Start with this.', holiday: true }
];

export const messageText = (id) => MESSAGES.find((m) => m.id === id).text;

const isHoliday = (now) => (now.getMonth() === 11 && now.getDate() >= 10) || (now.getMonth() === 0 && now.getDate() <= 10);

export const sceneIds = () => SCENES.map((s) => s.id);
export const messageIds = () => MESSAGES.filter((m) => !m.holiday || isHoliday(new Date())).map((m) => m.id);
export const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** Deals from a shuffled deck, so nothing repeats until everything has been seen */
export function deal(deck, ids, current) {
   if (deck.length === 0) {
      deck.push(...ids.filter((id) => id !== current).map((id) => [Math.random(), id]).sort((a, b) => a[0] - b[0]).map(([, id]) => id));
   }
   return deck.pop();
}

export const encodeCard = ({ piece, scene, message, date }) => [piece, scene, message, date.replace(/-/g, '')].join('.');

/** The postcard, or null when the link is cut short or altered */
export function decodeCard(hash) {
   const match = /^#([\w-]{6,40})\.([a-z]+)\.(\d{1,3})\.(\d{4})(\d{2})(\d{2})$/.exec(hash);
   if (!match) return null;
   const [, piece, scene, id, year, month, day] = match;
   const message = MESSAGES.find((m) => m.id === Number(id));
   if (!message || !SCENES.some((s) => s.id === scene)) return null;
   return { piece, scene, message: message.id, date: `${year}-${month}-${day}` };
}

export const today = () => {
   const now = new Date();
   return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
};
