/**
 * The story of the drop, and a chapter for each piece in it, keyed by the piece's id. The drop follows one man through one day.
 * The scenes are imagined; everything said about a garment itself must be true of the real one. A piece without a chapter shows none.
 */
export const DROP = {
   name: 'The Inheritance',
   path: '/the-inheritance',
   line: 'Some men are handed a name. Others make one worth handing on.',
   short: 'One man, one day, from first light to the last goodbye. Each piece is an hour of it.',
   opening: [
      'Every family that is remembered began with one man who decided how he would live. How he entered a room. How he kept his word. How he dressed on a day when nobody was coming.',
      'The Inheritance follows that man through a single day, from first light to the last goodbye. Each piece is an hour of it.',
      'You know him already. He is the one you have been working towards.'
   ],
   closing: {
      title: 'The next page is yours',
      text: 'What a man leaves behind starts with what he chooses today.'
   }
};

const CHAPTERS = [
   {
      id: '6b1bd557ed187e87dccf2af4',
      hour: 'First light',
      title: 'Before Anyone Is Awake',
      man: 'For the man who has already won the morning.',
      story: [
         'The house is quiet. He opens the doors himself, and the day comes in. This hour belongs to him, and he has never once wasted it on hurrying.',
         'White asks something of a man. It asks him to move well, to sit well, to be at ease. He put these on, and found that he already was.'
      ],
      notice: ['A clean ivory white', 'A slim drawstring in the same tone', 'Gathered at the sides, so it sits without a belt']
   },
   {
      id: '6b1be150b5bb34c3772c12c9',
      hour: 'Eight o’clock',
      title: 'Nothing to Explain',
      man: 'For the man who no longer introduces himself twice.',
      story: [
         'There was a time he dressed to be noticed. Now he dresses, and is noticed. The difference took him years.',
         'One mark at the centre of the chest, and calm everywhere else. He lets it speak first, then lets the room catch up.'
      ],
      notice: ['A single charcoal monogram on off-white', 'Dropped shoulders and a generous sleeve', 'A ribbed neckline']
   },
   {
      id: '6b1678aa50ff30a6122832ee',
      hour: 'Ten o’clock',
      title: 'The Unhurried Man',
      man: 'For the man whose time is his own.',
      story: [
         'He takes the call outside, walking slowly under the trees. The other man is rushing. He is not. By the end, they have agreed to his terms.',
         'The colour is the shade he is standing in. From across the garden it looks like one quiet green. Come closer, and there is a whole pattern moving through it.'
      ],
      notice: ['A marbled finish you only see up close', 'A pale collar that lifts the face', 'Tonal stripes from shoulder to sleeve']
   },
   {
      id: '6b21291f30cd4cf2802ed994',
      hour: 'Noon',
      title: 'The Long Way',
      man: 'For the man who could arrive sooner, and chooses not to.',
      story: [
         'There is a faster road. He knows it well. He takes the one beside the water, with the windows down, because he has built a life that allows for it.',
         'Linen creases as you live in it. He likes that. By evening it carries the whole day, and it looks better for it.'
      ],
      notice: ['Linen, in a warm sunlit sand', 'A long rope drawstring with tasselled ends', 'One buttoned pocket at the back']
   },
   {
      id: '6b194d76d268cd746c7f9c63',
      hour: 'One o’clock',
      title: 'The Table by the Water',
      man: 'For the man they keep the good table for.',
      story: [
         'They were four at lunch, then six, then nine. Nobody remembers who suggested it. Everybody remembers who was sitting at the end of the table, listening.',
         'He wore it buttoned when he arrived and open by the time the coffee came. Years from now somebody will find the photograph, and ask who he was.'
      ],
      notice: ['Fine burgundy stripes on warm ivory', 'A deep burgundy collar, edged in ivory', 'Buttons from collar to hem, to wear closed or open']
   },
   {
      id: '6b1a899d028054f2b8b21c0d',
      hour: 'Three o’clock',
      title: 'The Work Nobody Sees',
      man: 'For the man who is still building.',
      story: [
         'This is the hour that is never photographed. The door is closed, the sleeves are loose, and he is doing for the hundredth time what others will one day call talent.',
         'Two words sit beneath the print: Embrace Challenges. He does not wear them for anyone else to read.'
      ],
      notice: ['A charcoal print on soft beige', 'Two words, set small beneath it', 'Cut wide, with room to move']
   },
   {
      id: '6b212cea30cd4cf2802ed9e0',
      hour: 'Five o’clock',
      title: 'The Walk Home',
      man: 'For the man who is the same in every room.',
      story: [
         'The light turns gold and he walks the last part alone. He stops to talk to the man at the gate exactly as he spoke to the chairman at noon. That is the thing people say about him when he has gone.',
         'Taupe is the colour of old wood and good earth. It has nothing to prove. He understood it at once.'
      ],
      notice: ['Linen, in a deep earthy taupe', 'A two-tone rope drawstring', 'Slanted pockets, for a man in no hurry']
   },
   {
      id: '6b19500bd268cd746c7f9c72',
      hour: 'Seven o’clock',
      title: 'The Engine Cools',
      man: 'For the man who says less, and is asked more.',
      story: [
         'The sun has gone and the car is ticking in the drive. Inside, they have heard him arrive. The conversation changes a little, the way it does.',
         'Dark, with a clean ivory collar and two ivory lines along the shoulder. It is how a man looks when he has edited himself down to what matters.'
      ],
      notice: ['Deep graphite, softly marbled', 'An ivory collar to frame the face', 'Twin ivory stripes to the edge of each sleeve']
   },
   {
      id: '6b1703e17b7a97526e1ad319',
      hour: 'Nine o’clock',
      title: 'After the Music Starts',
      man: 'For the man the evening waits for.',
      story: [
         'He was never the loudest one there. He was the one who asked her a question and then truly heard the answer. They danced badly, and it did not matter at all.',
         'Midnight blue does something black cannot. It keeps a little of the light. So does he.'
      ],
      notice: ['Fine ivory stripes on midnight blue', 'An ivory collar, edged in midnight', 'Ribbed cuffs and hem that hold their line']
   },
   {
      id: '6b2e52fe0cb5a522977f1413',
      hour: 'Midnight',
      title: 'The Last to Leave',
      man: 'For the man whose name they will still say.',
      story: [
         'The lamps are low. One by one they thank him at the door, and each of them leaves standing a little taller than they came. That was always his gift.',
         'One day his son will open the wardrobe and reach for this one first. He will not be able to say why. He will just remember the colour, and his father laughing.'
      ],
      notice: ['Burgundy, ribbed from shoulder to hem', 'A clean white collar, open at the neck', 'White cuffs to match']
   }
];

const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

export const chapters = CHAPTERS.map((chapter, i) => ({ ...chapter, numeral: NUMERALS[i] }));
export const chapterOf = (id) => chapters.find((c) => c.id === id) || null;
/** The chapter that follows; after the last, the day begins again */
export const nextChapter = (chapter) => chapters[(chapters.indexOf(chapter) + 1) % chapters.length];
