// ============================================================================
// src/data/seo-content.js — Editorial SEO/AEO content for Gimboot.
//
// All English-language landing copy, structured local-game details,
// category pages, and syndicated-game overrides live here so the Worker and
// the HTMLRewriter game renderer share one source of truth. Content is written
// for humans first: accurate controls, clear answers, and no thin auto-spam.
// ============================================================================

export const SITE_DESCRIPTION =
  'Gimboot is a free online games portal with HTML5 and hand-picked local games you can play right in your browser with no install and no account.';

// Official social profiles were not found in the repository or site pages.
// Per the SEO guardrail, Organization JSON-LD omits sameAs entirely unless a
// verified official URL is added here.
export const SITE_SOCIAL_URLS = [];

// Stable publication date for third-party feed games (the site catalog launch
// baseline) so JSON-LD datePublished never changes between requests.
export const DEFAULT_FEED_DATE_PUBLISHED = '2026-08-28';

// ----------------------------------------------------------------------------
// Categories — five to eight routes backed by real catalog content.
// ----------------------------------------------------------------------------

export const CATEGORIES = [
  {
    slug: 'game-indonesia',
    name: 'Indonesian Games',
    title: 'Free Online Indonesian Games in Your Browser — Gimboot',
    metaDescription:
      'A collection of free Indonesian local games on Gimboot: Kicau Mania, Ayo ke Kopdes, Mobil MBG, Kejar Koruptor, Solitaire, Moba DOTA, and Pawzle Maze. Play instantly with no install.',
    h1: 'Free Indonesian Games With No Install on Gimboot',
    answerFirst:
      'The Indonesian Games category gathers seven local games made by Gimboot that you can play for free in your browser with no install. Pick a casual arcade game, a maze puzzle, a classic card game, or a 3D MOBA, then start playing right away on phone or desktop. Free, no third-party ads, and no account required.',
    editorial: [
      'Gimboot presents a collection of Indonesian games developed and maintained directly as part of the portal. Unlike third-party catalogs that depend on external feeds, these seven local titles are built around everyday themes close to Indonesian players: songbirds, shopping at the village co-op, food delivery, chasing corruptors, solitaire, fantasy MOBA, and a cat finding its way through a maze. All of them can be played without downloading an app, creating an account, or paying a fee.',
      'Each local game has a different style, so this one category suits a wide range of moods. Kicau Mania and Ayo ke Kopdes are great for quick sessions built on rhythm and reflexes. Mobil MBG and Kejar Koruptor offer fast-reaction challenges with simple controls. Solitaire provides a calmer card game, while Pawzle Maze tests careful exploration of a single-path maze. Moba DOTA offers a deeper three-dimensional experience with hero choices and team fights against waves of enemies.',
      'Because every local game runs in the browser, you can move from one game to another simply by returning to the category page or the Gimboot homepage. Each game page includes a how-to-play summary, an accurate controls list, quick tips, and common questions so new players quickly understand the goal. Links to similar games also help you find variations with a similar genre or pace.',
      'We write every local game description based on the mechanics that actually exist in the game, rather than just copying keywords. That way, the Indonesian Games category is not only a showcase but also a short guide for choosing a game that fits your free time. Use the category navigation below or the game links to start exploring.',
      'Every local game page includes a short answer summary, a complete controls explanation, tips you can apply right away, and common questions that address beginner hurdles. If this is your first visit, start with Kicau Mania or Ayo ke Kopdes for one-button play, move on to Pawzle Maze for a calmer puzzle, or choose Moba DOTA if you want a three-dimensional battle challenge.',
    ],
    localIds: [
      'local-kicau-mania',
      'local-ayo-kopdes',
      'local-mobil-mbg',
      'local-kejar-koruptor',
      'local-solitaire',
      'local-moba',
      'local-pawzle-maze',
    ],
    matchPatterns: [],
  },
  {
    slug: 'arcade',
    name: 'Arcade',
    title: 'Free Online Arcade Games in Your Browser — Gimboot',
    metaDescription:
      'Play free online arcade games on Gimboot: chase scores, dodge obstacles, and enjoy local and curated arcade games with no install in your browser.',
    h1: 'Free Online Arcade Games With No Install',
    answerFirst:
      'The Arcade category features fast action games you can play right in your browser. Master the rhythm, dodge obstacles, collect points, then try again to beat your personal best. Great for short sessions on phone or desktop with no app install. Most games need only one button or a tap.',
    editorial: [
      'Arcade games are all about short runs that are easy to start but hard to master. On Gimboot, the Arcade category collects titles built on reflexes, timing, and pattern recognition. Most can be played with just one button, arrow keys, or a screen tap, so the barrier to entry is low while the room to improve your score stays wide open.',
      'Several local arcade games in this category bring a distinctly Indonesian theme. Kicau Mania has you flap a songbird through bamboo obstacles, while Ayo ke Kopdes turns a trip to the village minimarket into an obstacle-course run. There is also Mobil MBG, which challenges you to drive and collect food boxes across three lanes, and Kejar Koruptor, which combines lane switching with jumping to escape a police chase. Every game page includes a controls explanation and tips so new players do not feel lost at the start.',
      'Beyond the local titles, the Arcade page also shows games from the curated HTML5 catalog whose names fit the arcade, action, or casual category. Gameplay varies from dodging repeating hazards to shooting targets and surviving as long as possible. Because every game loads inside a secure iframe and needs no installation, you can try several titles in one visit and come back to your favorite anytime.',
      'To enjoy this category, start with one game whose pace feels comfortable. Watch the obstacle rhythm, avoid mashing the button too quickly, and take a moment to learn the pattern before chasing a high score. If you want a different challenge, use the other category links at the bottom of the page or head back to the main Gimboot catalog.',
      'The Arcade category page updates with the availability of the HTML5 game catalog, while the four local arcade games are always playable as long as the site is running. You do not need an account to save records because local best scores are stored on your device. Just pick a game card, press the play button, and enjoy the game in your browser without extra app interruptions. All game links use the same canonical address so they are easy to share with friends.',
    ],
    localIds: [
      'local-kicau-mania',
      'local-ayo-kopdes',
      'local-mobil-mbg',
      'local-kejar-koruptor',
    ],
    matchPatterns: [
      /arcade/i,
      /action/i,
      /casual/i,
      /hyper.?casual/i,
      /shooter/i,
      /shooting/i,
      /endless/i,
      /runner/i,
      /platform/i,
      /jump/i,
    ],
  },
  {
    slug: 'puzzle',
    name: 'Puzzle',
    title: 'Free Online Puzzle Games in Your Browser — Gimboot',
    metaDescription:
      'Play free online puzzle games on Gimboot. Train your logic, spot patterns, and solve puzzles and mazes right in your browser with no install.',
    h1: 'Free Online Puzzle Games to Train Your Logic',
    answerFirst:
      'The Puzzle category offers free puzzle and maze games you can play right in your browser. Spot patterns, test your logic, and find the right moves to solve each level, from relaxed puzzles to challenging mazes. With no strict time pressure, you can think calmly and enjoy every challenge.',
    editorial: [
      'Puzzle games offer a break from high-speed action. In this category, players are invited to study the board, read patterns, and make decisions step by step. Many titles have no strict time pressure, so you can think calmly while still feeling the satisfaction of finally cracking a puzzle.',
      'One local standout in this category is Pawzle Maze. It places Miko the cat in a maze with exactly one correct path to the fish. There are five difficulty levels, from Easy at 7 × 7 up to Nightmare at 34 × 34, so players can raise the challenge gradually. Controls support arrow keys, WASD, touch, and on-screen dragging, while your best times are saved on your device.',
      'Besides Pawzle Maze, the Puzzle page also includes puzzle games from the HTML5 catalog covering matching, logic, and other brain teasers. Every game has rules explained on its own page, including a how-to-play summary and quick tips. You can try several variations without installing an app or creating an account, then pick the one that best fits your thinking style.',
      'Puzzle tips for Gimboot: take a few seconds to look over the whole board before making your first move, prioritize moves that open new space or reveal clues, and do not hesitate to replay a level to improve your time or move count. If you want a faster pace, visit the Arcade or Racing category through the category navigation links.',
      'Pawzle Maze, for example, teaches the value of retracing dead ends without panicking, while matching puzzles train pattern recognition and small decisions with big effects. Because all puzzle games here run in the browser, you can switch devices or continue a session anytime with no installation process. Pick a difficulty that suits you, enjoy the process, and make this category your daily logic practice. Each game has its own controls explanation, so take a moment to read it before starting. You can also try a lower difficulty first to learn the maze patterns and movement rhythm.',
    ],
    localIds: ['local-pawzle-maze'],
    matchPatterns: [
      /puzzle/i,
      /match/i,
      /logic/i,
      /maze/i,
      /labirin/i,
      /brain/i,
      /trivia/i,
      /word/i,
      /board/i,
    ],
  },
  {
    slug: 'kartu',
    name: 'Card Games',
    title: 'Free Online Card Games in Your Browser — Gimboot',
    metaDescription:
      'Play free online card games on Gimboot, including Klondike Solitaire with hints, undo, and Draw 1 or Draw 3 options. No install needed.',
    h1: 'Free Online Card Games in Your Browser',
    answerFirst:
      'The Card Games category contains free card games you can play right in your browser. Arrange cards with strategy, read the odds, and enjoy classics like Solitaire with no app download or account signup. Great for a relaxing session that still exercises your logic.',
    editorial: [
      'Card games have a different appeal from action games because they emphasize planning and patience. On Gimboot, the Card Games category is made for players looking for a relaxed session that still offers strategic challenge. You can open a game page, start playing right away, and come back anytime without losing easy access, since everything runs in the browser.',
      'The main game in this category is local Klondike Solitaire. It uses the standard Klondike layout with Draw 1 or Draw 3 options, an undo button, move hints, auto-finish when the position is safe, and sound effects. Score, move count, and time are shown on screen, while your best record is saved on your device through localStorage. Controls support clicking, tapping, and dragging cards, making it comfortable on both desktop and phone.',
      'Besides Solitaire, the Card Games category can also show card titles from the HTML5 catalog when available in the feed. Every game page explains a summary, basic controls, and relevant tips so new players quickly understand the flow. There are no invented complicated rules: descriptions are written based on the mechanics that actually exist in the game.',
      'To make card games more enjoyable, get into the habit of flipping face-down cards in the tableau columns first, keep backup moves in reserve, and use the undo button when a line feels stuck. For a more relaxed variation or a logic challenge, explore other categories through the navigation links at the bottom of this page.',
      'The Card Games category is ideal for players who want to unwind without losing the element of challenge. Klondike Solitaire gives you the freedom to make decisions at your own pace, while the Draw 3 option adds difficulty for those already used to Draw 1. All features like hints, undo, auto-finish, and score tracking are designed so new players can learn the rules comfortably without reading a long guide outside the page. If you enjoy thinking games, continue to the Puzzle category or head back to the homepage to see other games. Card games in the browser are also comfortable to play while relaxing at home with no app to install.',
    ],
    localIds: ['local-solitaire'],
    matchPatterns: [/card/i, /kartu/i, /solitaire/i, /poker/i, /klondike/i],
  },
  {
    slug: 'balap',
    name: 'Racing',
    title: 'Free Online Racing Games in Your Browser — Gimboot',
    metaDescription:
      'Play free online racing and driving games on Gimboot. Drive cars, dodge obstacles, and chase your best score right in your browser with no install.',
    h1: 'Free Online Racing Games With No Install',
    answerFirst:
      'The Racing category brings free driving and racing games you can play right in your browser. Control a vehicle, take corners cleanly, dodge track obstacles, and chase your best score or time with no app install. Keyboard and touch-screen controls are available for comfortable play.',
    editorial: [
      'Racing games on Gimboot are built for quick sessions that combine speed, precise control, and awareness of obstacles. You do not need a special steering wheel or extra apps: just open the game page in your browser, learn the controls shown, and start driving. Some games use keyboard controls, while others support touch screens for switching lanes.',
      'One local game you can find here is Mobil MBG, a driving game themed around food delivery. You drive a van on a three-lane road, collect food boxes, and avoid other cars and oil spills. Mobil MBG has three lives and a difficulty that rises with your score, making lane control the core skill. The game page explains arrow-key, A/D, or touch controls, plus tips so you do not lose lives too quickly.',
      'The Racing category also gathers racing and driving titles from the HTML5 catalog. The variety is broad, from track racing and traffic dodging to casual driving games. Every page has a summary and quick guide so you can judge whether the game pace suits you before you start. All links point to stable canonical game pages that are easy to share.',
      'Tips for racing players: start at a comfortable speed, memorize the obstacle pattern, and avoid excessive movement when changing lanes. Once the rhythm feels stable, increase your speed or chase a higher score. If you want to try another genre, use the Arcade, Puzzle, or Card Games category links in the category navigation.',
      'Mobil MBG shows that driving games do not always have to be races against opponents; sometimes the challenge comes from deciding when to take a small risk for a bonus. With three lives, players get a chance to learn from collisions without getting frustrated right away. In addition, racing games from the HTML5 feed add variety in controls and goals, keeping this category interesting to visit again and again. Always check the controls hint on the game page because each title may use slightly different buttons. Once you understand one game, you will enjoy the other racing titles in this category faster.',
    ],
    localIds: ['local-mobil-mbg'],
    matchPatterns: [/racing/i, /driving/i, /race/i, /moto/i, /car/i, /truck/i, /bike/i, /balap/i],
  },
  {
    slug: 'multiplayer',
    name: 'Multiplayer',
    title: 'Free Online Multiplayer Games in Your Browser — Gimboot',
    metaDescription:
      'Find free multiplayer, battle, and MOBA games on Gimboot. Pick a hero, enter the arena, and play right in your browser with no install or account.',
    h1: 'Free Online Multiplayer and Battle Games',
    answerFirst:
      'The Multiplayer category gathers fighting, battle, MOBA, and competitive sports games you can play for free in your browser. Pick a character or team, master the battlefield, and face opponents or waves of enemies with no app install. From a local 3D MOBA to lightweight battle games that load instantly.',
    editorial: [
      'Multiplayer and competitive games demand more than reflexes: players need to read the situation, choose positions, and understand their abilities. On Gimboot, the Multiplayer category is the gateway to titles with fighting, battle, MOBA, or sports competition elements. All are accessible right from the browser, so you can try different playstyles without downloading a big client.',
      'The featured local title in this category is Moba DOTA, a three-dimensional MOBA that puts you in control of a hero on the battlefield. Several characters with different abilities are available, from Arcane Knight to Storm Warrior, and players use WASD to move and the mouse to target attacks. Matches include capturing towers, defending the core, fighting bosses, and managing gold. The game page explains the controls and tips for choosing a hero for new players.',
      'Besides Moba DOTA, the Multiplayer category can also show battle, tanks, sports, and arena games from the HTML5 catalog. Some games emphasize fast combat, while others test teamwork or aiming accuracy. Because the catalog updates from game providers, the selection of titles may change over time, but the links shown always point to active game pages.',
      'To enjoy browser multiplayer games quickly, start by understanding one main ability, keep your position safe, and avoid advancing alone without preparation. For a more relaxed session, you can switch to the Arcade or Puzzle category through the category navigation on this page.',
      'Moba DOTA shows that a three-dimensional MOBA experience can now be reached without a heavy installation. Players can try several heroes to find the style that fits best, then learn the rhythm of enemy waves and gold management before facing a boss. This category is also open to those looking for short matches, with battle and sports titles that are easy to start anytime in the browser. Pick the hero or team that feels most comfortable, learn one ability first, then improve your strategy as you gain experience. Enjoy every match as a chance to learn positioning, timing, and teamwork without rushing.',
    ],
    localIds: ['local-moba'],
    matchPatterns: [
      /multiplayer/i,
      /multi.?player/i,
      /2.?player/i,
      /moba/i,
      /battle/i,
      /pvp/i,
      /fighting/i,
      /arena/i,
      /sports/i,
      /soccer/i,
      /football/i,
      /basket/i,
      /billiard/i,
      /tanks/i,
    ],
  },
];

export const CATEGORY_BY_SLUG = Object.fromEntries(
  CATEGORIES.map((category) => [category.slug, category])
);

export const CATEGORY_SLUGS = CATEGORIES.map((category) => category.slug);

// ----------------------------------------------------------------------------
// First-party games — accurate controls, mechanics, tips, and visible FAQ.
// ----------------------------------------------------------------------------

export const LOCAL_GAME_CONTENT = {
  'local-kicau-mania': {
    title: 'Kicau Mania',
    categorySlug: 'arcade',
    datePublished: '2026-08-03',
    answerFirst:
      'Kicau Mania is a casual arcade game about flying a songbird through bamboo obstacles. Tap the screen or press Space to flap, hold your height, and pass through as many bamboo gaps as possible to score high in your browser. Great for short sessions on phone or desktop.',
    description:
      'Kicau Mania adapts classic flying mechanics into a light game themed around Indonesian songbirds. The bird moves constantly to the right while you control height with taps or the Space key. Each obstacle is a bamboo stalk with a narrow gap you must pass through; touching bamboo or the ground ends the game. Every gap you clear adds one point, and the game speed feels more challenging as your score grows. Alongside flap and score sound effects, there is a mute button that saves its preference in localStorage, plus score reporting to the portal page so your personal best can update. The vertical layout makes it comfortable on phones while still fun on desktop. Because all assets and logic run locally in the browser, no downloads, accounts, or installations are required.',
    controls:
      'Tap the screen or click the game area, or press the Space key to flap your wings. Use the in-game sound button to mute audio effects.',
    tips: [
      'Give short, rhythmic taps; do not hold the button too long.',
      'Focus on the next bamboo gap, not just the bird position.',
      'Keep the bird slightly above the middle of the screen so it is easier to adjust when a gap drops.',
    ],
    faq: [
      {
        question: 'How do I control the bird in Kicau Mania?',
        answer:
          'Tap or click the screen, or press the Space key. Each tap gives an upward boost, then gravity pulls the bird back down.',
      },
      {
        question: 'Can Kicau Mania be played without internet?',
        answer:
          'Once the game page has loaded, the whole game runs in your browser. However, opening the page from Gimboot still requires an internet connection.',
      },
      {
        question: 'Is my Kicau Mania score saved?',
        answer:
          'Your best record is saved on your device and the score is also sent to the portal so records on the catalog page can update.',
      },
      {
        question: 'Are there ads inside Kicau Mania?',
        answer:
          'No. Kicau Mania is a local Gimboot game that does not load third-party ad scripts.',
      },
    ],
  },
  'local-ayo-kopdes': {
    title: 'Ayo ke Kopdes',
    categorySlug: 'arcade',
    datePublished: '2026-08-25',
    answerFirst:
      'Ayo ke Kopdes is an endless runner themed around a trip to the village minimarket. Jump over rocks and ditches, watch for crows that fly faster after a score of 60, then collect as many points as possible with keyboard or touch controls. This local game is easy to learn and suitable for all ages.',
    description:
      'Ayo ke Kopdes brings endless running spirit to a village road heading toward the village cooperative. You control a shopper carrying a basket who keeps running past obstacles coming from the right. There are three obstacle types: large rocks to jump over, ditches that swallow you if you land too deep, and crows that fly faster toward the player. Crows start appearing after the score reaches 60, so the challenge rises gradually. Game speed also increases slowly with distance, demanding increasingly precise jump timing. Controls are simple via Space, Arrow Up, or screen tap, with the same button to restart. The score is shown on screen and your best record is saved on the device, then forwarded to the portal. Everything runs in the browser with no install, great for quick games in between free time.',
    controls:
      'Press Space or the Up arrow to jump; on a touch screen, tap the game to jump. Press or tap again to restart after game over.',
    tips: [
      'Jump earlier for ditches because landing too deep ends the game immediately.',
      'After the score passes 60, watch for crows flying faster between rocks and ditches.',
      'Keep a calm jump rhythm; consecutive jumps with no pause make your landing position hard to control.',
    ],
    faq: [
      {
        question: 'What controls jump in Ayo ke Kopdes?',
        answer:
          'Use the Space key, Up arrow, or tap the screen when playing on a phone. Press the same control to start or replay.',
      },
      {
        question: 'When do crows appear in Ayo ke Kopdes?',
        answer:
          'Crows start appearing as obstacles after the score reaches 60. They fly faster than ground obstacles, so they need extra attention.',
      },
      {
        question: 'How do I score high in Ayo ke Kopdes?',
        answer:
          'Jump ditches a little earlier, stay calm as speed increases, and focus on the nearest obstacle before looking at the next one.',
      },
      {
        question: 'Is Ayo ke Kopdes free and ad-free?',
        answer:
          'Yes, this local game is free to play in the Gimboot browser and does not load third-party ad scripts.',
      },
    ],
  },
  'local-mobil-mbg': {
    title: 'Mobil MBG',
    categorySlug: 'balap',
    datePublished: '2026-08-26',
    answerFirst:
      'Mobil MBG is a casual driving game themed around food delivery. Drive a van across three lanes, collect food boxes, avoid cars and oil spills, and keep your three lives for as long as possible with keyboard or touch controls. Controls are simple and feel natural on phone or desktop.',
    description:
      'Mobil MBG invites you to drive an MBG delivery van on a three-lane highway. Your main task is to switch lanes to pick up food boxes that appear on the road while avoiding traffic and oil spills. Each collision removes one of three lives; once lives run out, the game ends and the final score can be shared. Aggressive cars start appearing after a certain score threshold, so obstacle density increases noticeably. Score rises from distance traveled and food box bonuses, while vehicle speed gradually climbs. Controls work with Left and Right arrows, A and D keys, or tapping the screen edges; Space or a screen tap starts the game. Chiptune sound effects and a short vibration on impact add feedback, and your best record is stored on the device. The game runs smoothly on phone or desktop with no installation.',
    controls:
      'Use the Left and Right arrow keys or A/D to change lanes. On a phone, tap the left or right side of the screen. Press Space or tap the screen to start and replay.',
    tips: [
      'Look two lanes ahead before choosing a position so food boxes do not tempt you into hitting a car.',
      'Oil spills have a looser collision area, but it is still best to avoid them at high speed.',
      'When aggressive cars appear, prioritize an empty lane over chasing a small bonus.',
    ],
    faq: [
      {
        question: 'How do I change lanes in Mobil MBG?',
        answer:
          'Press the Left or Right arrow, use the A and D keys, or tap the left and right sides of the screen on a touch device.',
      },
      {
        question: 'How many lives does the player have in Mobil MBG?',
        answer:
          'The player has three lives. Each collision with a car or oil spill removes one life, and the game ends when lives run out.',
      },
      {
        question: 'What increases the score in Mobil MBG?',
        answer:
          'The score rises from distance traveled and bonuses for successfully collecting food boxes.',
      },
      {
        question: 'Can Mobil MBG be played on a phone?',
        answer:
          'Yes. Keep the device in portrait orientation and tap the screen edges to drive; the game adjusts the canvas size to your screen.',
      },
    ],
  },
  'local-kejar-koruptor': {
    title: 'Kejar Koruptor',
    categorySlug: 'arcade',
    datePublished: '2026-08-27',
    answerFirst:
      'Kejar Koruptor is a pseudo-3D endless runner themed around a corruptor fleeing a KPK chase. Switch lanes, jump over police and evidence documents, collect money bags, and chase the highest score with keyboard or touch controls. The pace is fast, but the controls stay easy for new players to understand.',
    description:
      'Kejar Koruptor presents a pseudo-three-dimensional road view that makes obstacles feel like they are approaching from a distance. You play as a corruptor fleeing a KPK chase on a three-lane highway. There are two main actions: switching lanes to avoid police, police lines, and stacks of evidence documents, and jumping to clear low obstacles. Money bags floating on the road can be picked up to add score, while every collision ends the game instantly. Police cars can drift slowly between lanes, so you need to read their movement. Running speed increases with distance, demanding fast but controlled decisions. Keyboard controls include Left and Right arrows or A/D to switch lanes plus Space, Up arrow, or W to jump. Touch devices have screen-side taps, swipe up, and an on-screen jump button. The score is sent to the portal and your personal best is saved on the device.',
    controls:
      'Press Left/Right arrow or A/D to change lanes, and Space, Up arrow, or W to jump. On a touch screen, tap the left/right side to change lanes, swipe up, or press the jump button to jump.',
    tips: [
      'Do not jump over every obstacle; police and police lines are easier to avoid by switching lanes.',
      'When going for a money bag, make sure the destination lane is not being approached by a police car.',
      'Use jumps only when an obstacle is close and hard to avoid by changing lanes.',
    ],
    faq: [
      {
        question: 'How do I play Kejar Koruptor?',
        answer:
          'Avoid police, police lines, and evidence documents by switching lanes or jumping. Grab money bags to add score and avoid collisions.',
      },
      {
        question: 'What are the controls for Kejar Koruptor?',
        answer:
          'On keyboard use the arrow keys/A-D and Space/W to jump. On a touch screen, tap the left or right side, swipe up, or press the jump button.',
      },
      {
        question: 'Does Kejar Koruptor have an ending?',
        answer:
          'The game runs endlessly until you hit an obstacle. After that the final score is shown and you can replay right away.',
      },
      {
        question: 'Does Kejar Koruptor contain ads?',
        answer:
          'No. As a local Gimboot game, Kejar Koruptor does not install third-party ad scripts.',
      },
    ],
  },
  'local-solitaire': {
    title: 'Solitaire',
    categorySlug: 'kartu',
    datePublished: '2026-10-14',
    answerFirst:
      'Solitaire on Gimboot is a classic Klondike card game you can play right in your browser. Choose Draw 1 or Draw 3, drag cards between piles, use hints or undo, and finish the game with your best score and time. No account or install needed; just open the page and start arranging cards.',
    description:
      'Solitaire delivers standard Klondike rules with a stock pile, waste pile, four foundations, and seven tableau columns. You can choose Draw 1 or Draw 3 mode before or during play; Draw 3 challenges your planning because three cards turn over at once. Cards can be moved by click, tap, or drag to a legal destination, and face-down cards flip automatically when the card above them moves. The score increases when moving cards to a foundation or revealing a new card, while moving cards from a foundation back to the tableau decreases the score. There is an undo button to cancel a move, a hint button to highlight a possible move, auto-finish when the remaining cards are safe, and adjustable sound effects. The board shows score, move count, and play time; the best record is stored in the device\'s localStorage. Because all card logic runs in the browser, the game stays lightweight with no install and is comfortable on desktop or phone.',
    controls:
      'Click, tap, or drag cards to move them. Use the Draw 1/Draw 3 button to choose a mode, the Undo button or Ctrl+Z to cancel a move, the Hint button or H for a hint, and Auto to finish the remaining cards.',
    tips: [
      'Flip face-down tableau cards as early as possible because every revealed card adds options.',
      'Prioritize moving Aces and low cards to the foundation so the tableau piles have more room.',
      'Keep backup moves in reserve; use Hint when unsure and Undo to try an alternate sequence.',
    ],
    faq: [
      {
        question: 'Does Solitaire on Gimboot support Draw 1 and Draw 3?',
        answer:
          'Yes. You can choose Draw 1 or Draw 3 mode through the settings buttons available at the top of the game.',
      },
      {
        question: 'How do I undo a move in Solitaire?',
        answer:
          'Press the Undo button on screen or use the Ctrl+Z shortcut. Each undone move restores the previous score and card position.',
      },
      {
        question: 'Is my Solitaire record saved?',
        answer:
          'Your best score is saved in the device\'s localStorage so it stays available when you reopen the game page in the same browser.',
      },
      {
        question: 'Can Solitaire be played on a phone?',
        answer:
          'Yes. Cards can be moved with taps or drags on a touch screen, and the board adjusts to the display size.',
      },
    ],
  },
  'local-moba': {
    title: 'Moba DOTA',
    categorySlug: 'multiplayer',
    datePublished: '2026-10-17',
    answerFirst:
      'Moba DOTA is a 3D MOBA game played right in your browser. Pick a hero, move with WASD and the mouse, use unique abilities, destroy towers, protect the core, and collect gold to win battles. Three-dimensional graphics and wave combat make it feel different from ordinary arcade games.',
    description:
      'Moba DOTA delivers three-dimensional MOBA combat accessible with no download. Players choose one of several heroes with different ability styles: Arcane Knight with attacks and shields, Shadow Huntress relying on agility, Ember Mage with area attacks, Nature Guardian for defense, and Storm Warrior for fast pressure. Heroes can move using a combination of WASD keys and the mouse, while abilities such as Arcane Strike, Shield Wall, Ground Slam, Meteor Prison, Dash, Poison Arrow, and Flame Wave have different effects in combat. The main goal is to master the battlefield, destroy enemy towers, protect the core, fight waves of enemies up to a boss, and collect gold to strengthen your hero. The level and respawn system means every mistake still gives you a chance to rise again. Because the 3D graphics and the whole game run in the browser, there are no apps or installation files to download; just open this page and start playing on desktop.',
    controls:
      'Use the WASD keys to move, the mouse to aim or target, and the on-screen ability buttons to activate hero skills. Click the Play Now button to load the game.',
    tips: [
      'Learn one hero first and understand the range of its abilities before diving into a big fight.',
      'Do not push too deep alone; use towers and safe positions while waiting for abilities to come off cooldown.',
      'Collect gold from enemies and nearby targets, then level up before facing a boss or inferno.',
    ],
    faq: [
      {
        question: 'Which heroes are available in Moba DOTA?',
        answer:
          'There are several choices such as Arcane Knight, Shadow Huntress, Ember Mage, Nature Guardian, and Storm Warrior with different abilities.',
      },
      {
        question: 'How do I control the hero in Moba DOTA?',
        answer:
          'Use the WASD keys to move, the mouse to aim attacks or targets, and the ability buttons in the interface to activate skills.',
      },
      {
        question: 'Can Moba DOTA be played on a phone?',
        answer:
          'Moba DOTA is designed for keyboard and mouse controls, so the best experience is on a desktop.',
      },
      {
        question: 'Is Moba DOTA a local game without ads?',
        answer:
          'Yes. Moba DOTA is one of seven local Gimboot games that do not load third-party ad scripts.',
      },
    ],
  },
  'local-pawzle-maze': {
    title: 'Pawzle Maze',
    categorySlug: 'puzzle',
    datePublished: '2026-11-16',
    answerFirst:
      'Pawzle Maze is a casual maze game where Miko the cat searches for fish along a single path. Play five difficulty levels from 7 × 7 up to 34 × 34 with arrow keys, WASD, touch, or screen dragging, then save your best time. Each level creates a new maze layout that challenges your carefulness.',
    description:
      'Pawzle Maze places Miko the cat inside a perfect maze designed to have exactly one path from the start to the fish. There are no shortcuts or loops: every dead end must be retraced until you find the right branch. The game offers five difficulty levels: Easy (7 × 7), Medium (14 × 14), Hard (18 × 18), Very Hard (24 × 24), and Nightmare (34 × 34). Each level uses a new randomly generated maze layout, and the difficulty can be changed through the menu. Time and move count are recorded, with the best time per level saved in localStorage. Controls are flexible: use arrow keys, WASD, on-screen direction buttons, touch and drag Miko along the corridors, or tap a destination on a path you already know. Background music can be turned on or off and the preference is also saved on the device. The game runs entirely in the browser with no install, is lightweight, and is comfortable on phone or desktop.',
    controls:
      'Use the arrow keys or WASD to move Miko. On a touch screen, touch and drag Miko along the corridors or use the direction buttons. Use the menu to change difficulty, create a new maze, and adjust music.',
    tips: [
      'Explore corridors calmly and note branches you have already tried so you do not loop through the same dead end.',
      'On harder levels, zoom out to view the whole maze and see the general direction before moving fast.',
      'Get used to using the direction buttons or short drags when turning in narrow cells so Miko does not miss a gap.',
    ],
    faq: [
      {
        question: 'How many difficulty levels are in Pawzle Maze?',
        answer:
          'There are five difficulty levels: Easy 7 × 7, Medium 14 × 14, Hard 18 × 18, Very Hard 24 × 24, and Nightmare 34 × 34. Each level creates a new maze layout.',
      },
      {
        question: 'How do I move Miko in Pawzle Maze?',
        answer:
          'Use the arrow keys, WASD, on-screen direction buttons, or touch and drag Miko on a touch screen. You can also follow the corridor you have explored.',
      },
      {
        question: 'Are Pawzle Maze best times saved?',
        answer:
          'Yes. The best time for each difficulty level is saved in the device localStorage under the key pawzle-best-times.',
      },
      {
        question: 'Can Pawzle Maze music be turned off?',
        answer:
          'Yes. Use the music button inside the game or the menu; the preference is saved on the device through localStorage.',
      },
    ],
  },
};

// ----------------------------------------------------------------------------
// Syndicated-game overrides — original English summaries for priority titles
// discovered from the live GamePix/GameMonetize feeds. Every summary is
// 50–100 words and written specifically for that title, never keyword-stuffed.
// ----------------------------------------------------------------------------

export const SYNDICATED_GAME_OVERRIDES = {
  'gp-737HCH': {
    title: 'Prism Match 3D',
    summary:
      'Prism Match 3D invites players to explore a colorful three-dimensional world of cubes. Rotate each side to find matching prism pairs, then complete layered arrangements at a calm rhythm. The levels are designed to train logic while offering a relaxing atmosphere, making the game great for short browser sessions. Because many levels have no pressing time limit, you can study patterns, try new strategies, and enjoy each stage without rushing.',
  },
  'gp-401685': {
    title: 'Drop Planets',
    summary:
      'Drop Planets is a casual puzzle about dropping and arranging planets in the right positions. Players need to read the empty space, estimate the fall direction, and choose the order of moves so the arrangement stays stable. The mechanics are easy to grasp in seconds, but each level offers a different combination of shapes and goals, keeping it fun to replay. Great for filling a short break in the browser with no app install.',
  },
  'gp-AON121': {
    title: 'Ancient Armies vs Modern Weapons',
    summary:
      'Ancient Armies vs Modern Weapons pits ancient-era armies against modern weaponry in tactical combat. Players arrange formations, choose units, and decide when to attack or defend. The contrast between old and new technology makes every match feel unique and demands strategic adjustments. This battle game can be played right in the browser and is great for players who enjoy decision-driven combat.',
  },
  'gp-7DO9L8': {
    title: 'Combat Landing',
    summary:
      'Combat Landing is a combat aviation game that challenges precise control while landing and maneuvering. Players adjust altitude, speed, and aircraft position to pass obstacles and reach the landing point safely. Each attempt pushes you to improve timing and control balance. The visuals are light and it runs right in the browser, making it great for short sessions that test reflexes and concentration.',
  },
  'gp-6312AO': {
    title: 'Trap the Convoy',
    summary:
      'Trap the Convoy challenges players to stop a convoy of vehicles with careful strategy. You need to place units or obstacles at the right time and on the right path so the convoy cannot slip through. Every decision affects your chance of success, so the game demands brief but sharp planning. With simple controls and compact sessions, this tanks game is practical to play in the browser anytime to fill spare moments.',
  },
  'gp-O1H119': {
    title: 'Nova Hop',
    summary:
      'Nova Hop is a hyper-casual game about jumping from one point to the next with the right rhythm. Players estimate distance, hold or release the control at the right moment, and try to reach the farthest target. One-button mechanics make it easy to learn, but speed and obstacle variety keep high scores challenging. Great for a quick play on phone or desktop with no download.',
  },
  'gp-A97NE0': {
    title: 'Billiards on Ice',
    summary:
      'Billiards on Ice combines billiards with a slippery ice surface. Players aim the ball, adjust shot strength, and use rebounds to sink balls into pockets. Low friction makes balls travel farther and harder to stop, so angle accuracy becomes key. This light sports game can be played right in the browser and is great for sharpening calculation and patience.',
  },
  'gp-EE5DCF': {
    title: 'Defend the Castle',
    summary:
      'Defend the Castle puts you as a kingdom guardian who must hold back waves of enemies. Gather gold and wood, build and upgrade defenses, then place cannons and archers in strategic positions. Each wave demands tactical adjustments so the fortress stays strong and protects the king. This strategy game is easy to understand but gives room for experimentation for players who enjoy managing defenses right in the browser with no install.',
  },
  'gp-J8L81M': {
    title: 'Jump Rally',
    summary:
      'Jump Rally is a casual racing game that highlights jumps and vehicle control on challenging tracks. Players manage speed, stay balanced in the air, and land accurately so they do not lose momentum. Each obstacle requires different timing, making retries fun. With simple controls and short sessions, this racing game is great to play right in the browser while chasing your best score.',
  },
  'gp-T223SW': {
    title: 'Switch Tracks',
    summary:
      'Switch Tracks is a driving game that tests your agility at switching tracks. Control the vehicle, change lanes at the right moment, and avoid collisions so the journey stays smooth. Quick decisions are needed because each track has its own rhythm and obstacles. The game is light, loads right in the browser, and is great for short sessions with friends or solo while chasing the farthest distance.',
  },
};

// ----------------------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------------------

export function getLocalGameContent(gameOrId) {
  const id =
    gameOrId && typeof gameOrId === 'object' ? gameOrId.id : gameOrId;
  return LOCAL_GAME_CONTENT[String(id ?? '')] || null;
}

export function getSyndicatedOverride(gameOrId) {
  const id =
    gameOrId && typeof gameOrId === 'object' ? gameOrId.id : gameOrId;
  return SYNDICATED_GAME_OVERRIDES[String(id ?? '')] || null;
}

/**
 * Returns category slugs this game belongs to, ordered with the primary
 * category first. Local games use explicit mappings; syndicated games are
 * matched by their feed category (and title as a light fallback).
 */
export function categorySlugsForGame(game) {
  const id = String(game?.id ?? '');
  const hasLocal = CATEGORIES.some((category) =>
    (category.localIds || []).includes(id)
  );
  if (hasLocal) {
    return CATEGORIES.filter((category) =>
      (category.localIds || []).includes(id)
    ).map((category) => category.slug);
  }

  const categoryText = `${game?.category ?? ''} ${game?.title ?? ''}`;
  const matches = CATEGORIES.filter((category) => {
    if (category.slug === 'game-indonesia') return false;
    return (category.matchPatterns || []).some((pattern) =>
      pattern.test(categoryText)
    );
  }).map((category) => category.slug);

  return matches.length > 0 ? matches : ['arcade'];
}

export function primaryCategorySlugForGame(game) {
  return categorySlugsForGame(game)[0] || 'arcade';
}

/** All games belonging to a category (local first, then feed matches). */
export function gamesForCategory(slug, games = []) {
  const category = CATEGORY_BY_SLUG[slug];
  if (!category) return [];
  const localIdSet = new Set(category.localIds || []);
  const result = [];
  const seen = new Set();

  for (const game of games) {
    const id = String(game?.id ?? '');
    if (!id || seen.has(id)) continue;
    let include = localIdSet.has(id);
    if (!include && slug !== 'game-indonesia') {
      const text = `${game?.category ?? ''} ${game?.title ?? ''}`;
      include = (category.matchPatterns || []).some((pattern) =>
        pattern.test(text)
      );
    }
    if (include) {
      seen.add(id);
      result.push(game);
    }
  }
  return result;
}

/**
 * Structured SEO copy for any game page. First-party games use the exact
 * reviewed content above; priority syndicated games use their original summary;
 * everything else gets a clean English fallback assembled by the renderer
 * from the feed description and category profile.
 */
export function getGameSeoContent(game) {
  const local = getLocalGameContent(game);
  if (local) {
    return {
      source: 'local',
      answerFirst: local.answerFirst,
      description: local.description,
      controls: local.controls,
      tips: local.tips,
      faq: local.faq,
      datePublished: local.datePublished,
      categorySlug: local.categorySlug,
    };
  }

  const override = getSyndicatedOverride(game);
  if (override) {
    return {
      source: 'override',
      answerFirst: override.summary,
      description: override.summary,
      controls: '',
      tips: [],
      faq: [],
      datePublished: DEFAULT_FEED_DATE_PUBLISHED,
      categorySlug: primaryCategorySlugForGame(game),
    };
  }

  return {
    source: 'fallback',
    answerFirst: '',
    description: '',
    controls: '',
    tips: [],
    faq: [],
    datePublished: DEFAULT_FEED_DATE_PUBLISHED,
    categorySlug: primaryCategorySlugForGame(game),
  };
}
