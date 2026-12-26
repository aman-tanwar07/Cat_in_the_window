/** Everyone who can appear. Their looks are in rendering/CharacterArt.js. */
export const PEOPLE = Object.freeze(['aman', 'kenta', 'kota']);

/**
 * Life on the street. Purely decorative and independent of the game rules.
 *
 * weight     Relative chance. '<name>Alone' is a walk by that person. The
 *            defaults add up to 100, so they read as percent.
 * delayMs    Quiet time between two events.
 */
export const STREET = Object.freeze({
  events: Object.freeze([
    { id: 'kentaAlone', weight: 10 },
    { id: 'amanAlone', weight: 10 },
    { id: 'kotaAlone', weight: 10 },
    { id: 'together', weight: 25 },
    { id: 'busPassing', weight: 25 },
    { id: 'crossing', weight: 10 },
    { id: 'catchBus', weight: 10 },
  ]),
  firstDelayMs: [2500, 7000],
  delayMs: [10000, 25000],
  /** Now and then the street stays empty for longer. */
  quietChance: 0.15,
  quietFactor: 1.8,
  /** Share of shared events with everyone; the others have a random two. */
  everyoneChance: 0.5,
  /** Share of walks together where one is early and waits for the rest. */
  waitForFriendChance: 0.3,
  /** Share of bus catches where they are late and have to run. */
  runForBusChance: 0.35,
  /** Speeds in scene pixels per second. */
  walkSpeed: [24, 34],
  runSpeed: [78, 92],
  busSpeed: [115, 145],
});

/**
 * What the people on the street do when water hits them. Only for fun: it never changes
 * the score, the lives or the combo.
 *
 * weight   Relative chance. The same reaction never comes twice in a row.
 * stops    They stand still meanwhile; otherwise they keep walking.
 * walking  Only chosen while they are on the move.
 * friend   What the others do if close by.
 */
export const REACTIONS = Object.freeze([
  { id: 'startled', weight: 20, durationMs: 900, stops: true, friend: 'laugh' },
  { id: 'shake', weight: 20, durationMs: 1300, stops: true, friend: 'laugh' },
  { id: 'angry', weight: 20, durationMs: 1500, stops: true, friend: 'laugh' },
  { id: 'laugh', weight: 15, durationMs: 1300, stops: true, friend: 'laugh' },
  { id: 'slip', weight: 15, durationMs: 1700, stops: true, friend: 'laugh' },
  { id: 'flee', weight: 15, durationMs: 1500, stops: false, walking: true, friend: 'flee' },
  { id: 'umbrella', weight: 15, durationMs: 6000, stops: false },
]);
/** How close the others must be to join in, in scene pixels. */
export const FRIEND_DISTANCE = 60;

/** Where the bus stop stands, in scene pixels right of the screen's centre. */
export const BUS_STOP_X = 96;
export const BUS_NUMBER = '88';
