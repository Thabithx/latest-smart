/**
 * The story of the drop, and of each piece in it, keyed by the piece's id. Every piece has an identity (the man it is for),
 * a creed, the story behind its design, and what each detail does for the wearer.
 * Facts must stay true: the 1923 season is documented (Hôtel du Cap, Antibes), and details must match the real garment.
 * Never claim who made a piece, where, or by hand unless the store knows it. A piece without a story shows none.
 */
export const DROP = {
   name: 'The Riviera Drop',
   path: '/the-riviera-drop',
   line: 'You never know what a summer can be until you dress for it.',
   short: 'The Riviera used to close for summer. A few people stayed, and the world followed them. These are clothes for the man who goes first.',
   opening: [
      'There was a time when the Riviera closed for the summer. As the heat arrived, the hotels locked their doors and the fashionable world went home.',
      'In 1923 Gerald and Sara Murphy asked one hotel at Antibes to stay open for them. Their friends came, painters and writers among them. They swam, they dined outside, they dressed lightly and beautifully. Soon everybody wanted to be where they were.',
      'They never followed the season. They began it. Every piece in this drop was chosen for a man like that.'
   ],
   rule: 'The Riviera Drop is open for a limited time. When it closes, its pieces leave the shop.',
   closing: {
      title: 'Somebody has to go first',
      text: 'The best table, the longest evening, the summer they talk about for years. It always starts with one man deciding to dress for it.'
   }
};

export const stories = [
   {
      id: '6b194d76d268cd746c7f9c63',
      identity: 'The Host',
      creed: 'Every table has one man it turns to.',
      story: [
         'The knitted polo belongs to the hour after swimming, when lunch was served outside and a jacket was too much and a T-shirt was too little. It had to be easy enough for the terrace and good enough for whoever joined you there.',
         'This one answers with a collar in deep burgundy. A collar sits closest to the face, so it is the first thing people see and the last they forget. The stripes take the same colour down through the ivory, and the whole piece reads as one thought.'
      ],
      craft: [
         ['Buttons from collar to hem', 'Closed, it is a shirt for dinner. Open over a white tee, it is a jacket for the afternoon.'],
         ['Ribbed cuffs and hem', 'They hold gently to the arm and waist, so the shape stays clean when you sit, reach or lean back.'],
         ['A burgundy collar edged in ivory', 'It frames the face and does the work of a tie, without the tie.'],
         ['A cotton blend with stretch', 'Soft against the skin, and it moves when you do.']
      ]
   },
   {
      id: '6b1703e17b7a97526e1ad319',
      identity: 'The Romantic',
      creed: 'The night remembers a man in midnight blue.',
      story: [
         'Tailors have long had a secret about evening clothes. Under lamplight, black can turn flat and dusty. Midnight blue stays deep, and looks blacker than black.',
         'So this polo begins with midnight, then lets in a little light. Fine ivory stripes fall from shoulder to hem, and an ivory collar opens at the throat. Across a dim room, it is the part of you she sees first.'
      ],
      craft: [
         ['Midnight blue ground', 'Rich under evening light, and kinder to most skin than black.'],
         ['Ivory collar edged in midnight', 'It brings light up to the face, exactly where you want it.'],
         ['Buttons from collar to hem', 'Closed for dinner. Two undone when the music starts.'],
         ['Ribbed cuffs and hem', 'The line you arrive with is the line you leave with.']
      ]
   },
   {
      id: '6b2e52fe0cb5a522977f1413',
      identity: 'The Head of the Table',
      creed: 'Some colours are worn. Burgundy is carried.',
      story: [
         'Burgundy is an old colour of ceremony. It has been worn by judges, scholars and men of the church, and it still does the same thing to a room. People sit up a little.',
         'Here it is given to the most relaxed shirt a man can own. The collar has no buttons at all. It simply falls open, the way it does on somebody who has nothing left to fasten up or prove.'
      ],
      craft: [
         ['Ribbed from shoulder to hem', 'Rib gives and returns, so it follows the body without gripping it. The fine lines give the colour its depth.'],
         ['An open collar without buttons', 'Always at the right point. There is nothing to adjust.'],
         ['White collar and cuffs', 'A clean edge against the burgundy, so the whole piece looks sharp from any side.']
      ]
   },
   {
      id: '6b19500bd268cd746c7f9c72',
      identity: 'The Driver',
      creed: 'He never raises his voice. He has never needed to.',
      story: [
         'The polo shirt was born from impatience. In the 1920s a French champion was tired of playing tennis in long starched sleeves, so he walked on court in a short-sleeved knit with a soft collar, and won in it. Comfort had beaten convention.',
         'The Monaco keeps that spirit and takes it out on the coast road after dark. The graphite is marbled, so it shifts as you move, the way paint does under street lamps. Two ivory lines run along each shoulder like the trim on a fast car.'
      ],
      craft: [
         ['A marbled finish', 'From a distance, one calm dark tone. Up close, no part of it looks quite like the next.'],
         ['Twin ivory stripes, shoulder to sleeve', 'They draw the eye along the shoulder, where a man wants it.'],
         ['An ivory collar', 'It lifts a dark shirt and keeps the face bright.'],
         ['A cotton blend with stretch', 'It gives when you reach, then settles back into shape.']
      ]
   },
   {
      id: '6b1678aa50ff30a6122832ee',
      identity: 'The Unhurried Man',
      creed: 'The man with time is the richest man in the room.',
      story: [
         'Loud green asks for attention. Sage has never asked for anything. It is the colour of olive leaves, old shutters and garden walls that have stood in the sun for a hundred years.',
         'At first glance it is one quiet shade. Then someone stands beside you and sees a whole pattern moving through the cloth. That is the pleasure of this piece. It saves its best for the people you let come close.'
      ],
      craft: [
         ['A marbled sage finish', 'Quiet across the room, and full of detail at arm’s length.'],
         ['A pale collar', 'It separates the shirt from the skin, so the soft colour never washes you out.'],
         ['Tonal stripes, shoulder to sleeve', 'Shape at the shoulder, without raising the volume.'],
         ['A cotton blend with stretch', 'As easy at the end of a long day as it was at the start.']
      ]
   },
   {
      id: '6b1bd557ed187e87dccf2af4',
      identity: 'The Captain',
      creed: 'Only a man at ease wears white.',
      story: [
         'White trousers come from the deck and the tennis lawn, from places where a man had the time to keep them clean. That is what made them a signal. They said, without a word, that the day was his own.',
         'They still say it. We chose a pair that is light, softly gathered at the waist, and finished with one slim cord in the same tone. Nothing interrupts the line from waist to shoe.'
      ],
      craft: [
         ['A clean ivory white', 'It makes every colour you wear above it look richer.'],
         ['Gathered at the sides', 'The waist moves with you through a long lunch, and the front stays flat and smart.'],
         ['A slim drawstring in the same tone', 'Your fit, without a belt to break the line.'],
         ['Lightweight cloth', 'Made for warm days, and the evenings that follow them.']
      ]
   },
   {
      id: '6b21291f30cd4cf2802ed994',
      identity: 'The Traveller',
      creed: 'You never know how far you can go until you travel light.',
      story: [
         'Linen is one of the oldest cloths a man can wear. It comes from flax, and people in hot countries have trusted it for thousands of years for one simple reason. It lets the air in.',
         'It also creases, and those who know linen would never want it otherwise. Each fold is a drive taken, a chair pulled closer, a day properly used. It softens as you wash it. The pair you own next year will be better than the pair you buy today.'
      ],
      craft: [
         ['Linen', 'It breathes and dries quickly, so you stay cool when the day does not.'],
         ['A long rope cord with tasselled ends', 'A detail borrowed from boats. It sets the fit, and finishes the look on its own.'],
         ['Gathered sides with a button front', 'The comfort of a drawstring. The face of a proper trouser.'],
         ['A buttoned back pocket', 'Your wallet stays where you put it.']
      ]
   },
   {
      id: '6b212cea30cd4cf2802ed9e0',
      identity: 'The Gentleman',
      creed: 'Ask anyone who has met him twice.',
      story: [
         'Sand is for the shore. Taupe is for the town behind it, for old wood, warm stone and good leather. It is the most useful colour in a summer wardrobe, because it agrees with everything and never repeats itself.',
         'It is cut in linen, with a waist that forgives a good dinner and a front that would never tell. The cord is twisted from two tones, one dark and one light. Most people will miss it. You will not.'
      ],
      craft: [
         ['Linen', 'Cool in the heat, and softer with every wash.'],
         ['A deep earthy taupe', 'Smart enough for the evening, and forgiving through the day.'],
         ['A two-tone rope cord', 'The one flourish on a quiet piece.'],
         ['Slanted side pockets', 'Your hands fall into them naturally, and the hip stays smooth.']
      ]
   },
   {
      id: '6b1be150b5bb34c3772c12c9',
      identity: 'The Name',
      creed: 'He is introduced once.',
      story: [
         'The T-shirt began life hidden, as something a man wore underneath. It took a few confident men to walk out in nothing else, and from that day it has been the hardest piece to wear well. There is nowhere for a poor one to hide.',
         'So the cut has to do the talking. The shoulder drops, the sleeve is generous, and the cloth falls straight from the chest. One charcoal monogram sits at the centre. Everything around it has been left alone.'
      ],
      craft: [
         ['Dropped shoulders and a wide sleeve', 'A strong, relaxed outline that looks deliberate, never borrowed.'],
         ['One monogram, centred', 'A single point of focus. You need no chain, no layer, no second idea.'],
         ['A ribbed neckline', 'It sits close and helps the neck keep its shape.'],
         ['Soft off-white', 'Warmer than pure white, and easier beside the skin.']
      ]
   },
   {
      id: '6b1a899d028054f2b8b21c0d',
      identity: 'The Builder',
      creed: 'Before they admired him, they doubted him.',
      story: [
         'Every success you have ever envied has a part nobody photographed. The early start. The second attempt. The year when only one man believed in it.',
         'This piece is for that man. Two words are printed small beneath the design: Embrace Challenges. They are too small to be a slogan for the street. They are there for the one who catches them in the mirror before the day begins.'
      ],
      craft: [
         ['Cut wide through the body and sleeve', 'Room to work, and room to think.'],
         ['Soft beige', 'It wears easily with dark denim or black, so you decide once and get on with it.'],
         ['A charcoal print', 'Strong on the chest, without shouting in colour.'],
         ['A cotton blend with stretch', 'It keeps up on the long days.']
      ]
   }
];

export const storyOf = (id) => stories.find((s) => s.id === id) || null;
/** The piece that follows; after the last, the first again */
export const nextStory = (story) => stories[(stories.indexOf(story) + 1) % stories.length];
