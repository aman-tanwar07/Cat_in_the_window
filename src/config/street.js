/** Everyone who can appear. Their looks are in rendering/CharacterArt.js. */
export const PEOPLE = Object.freeze(['aman', 'kenta', 'kota', 'kimono', 'sailor']);

/**
 * Life on the street. Purely decorative and independent of the game rules.
 *
 * weight     Relative chance. The defaults add up to 100, so they read as percent.
 * delayMs    Quiet time between two events.
 */
export const STREET = Object.freeze({
  events: Object.freeze([
    { id: 'alone', weight: 20 },
    { id: 'together', weight: 20 },
    { id: 'meetUp', weight: 22 },
    { id: 'dogWalk', weight: 10 },
    { id: 'crossing', weight: 8 },
    { id: 'catchBus', weight: 10 },
    { id: 'busPassing', weight: 10 },
  ]),
  firstDelayMs: [2500, 7000],
  delayMs: [8000, 20000],
  /** Now and then the street stays empty for longer. */
  quietChance: 0.15,
  quietFactor: 1.8,
  /** How many take part in a shared event. */
  groupSizes: Object.freeze([
    { size: 2, weight: 45 },
    { size: 3, weight: 30 },
    { size: 5, weight: 25 },
  ]),
  /** Share of walks together where one is early and waits for the rest. */
  waitForFriendChance: 0.3,
  /** Share of walks together where they stop to do something. */
  stopChance: 0.65,
  /** Share of walks alone with a stop for the person's own habit. */
  habitChance: 0.8,
  /** Share of bus catches where they are late and have to run. */
  runForBusChance: 0.35,
  /** They cheer or groan about the player's shots this often, and then not for a while. */
  commentChance: 0.5,
  commentPauseMs: 5000,
  /** Speeds in scene pixels per second. */
  walkSpeed: [24, 34],
  runSpeed: [78, 92],
  busSpeed: [115, 145],
});

/**
 * What people do together when they meet. Their looks are in rendering/SceneArt.js.
 *
 * people     Smallest and largest group that can do it.
 * atBusStop  Also possible while waiting for the bus.
 */
export const ACTIVITIES = Object.freeze([
  { id: 'chat', weight: 20, durationMs: 6600, people: [2, 5], atBusStop: true },
  { id: 'selfie', weight: 16, durationMs: 4200, people: [2, 5], atBusStop: true },
  { id: 'snack', weight: 14, durationMs: 5000, people: [2, 5], atBusStop: true },
  { id: 'toss', weight: 14, durationMs: 7000, people: [2, 5] },
  { id: 'dance', weight: 14, durationMs: 6000, people: [2, 5] },
  { id: 'sparklers', weight: 14, durationMs: 6000, people: [2, 5] },
  { id: 'highFive', weight: 12, durationMs: 1900, people: [2, 2] },
  { id: 'handGame', weight: 14, durationMs: 4200, people: [2, 2], atBusStop: true },
]);

/** What each person does when walking alone. */
export const HABITS = Object.freeze({
  aman: { id: 'photo', durationMs: 3600 },
  kenta: { id: 'coffee', durationMs: 4200 },
  kota: { id: 'juggle', durationMs: 5000 },
  kimono: { id: 'fan', durationMs: 4600 },
  sailor: { id: 'twirl', durationMs: 3200 },
});

/**
 * What the people on the street do when water hits them. Only for fun: it never changes
 * the score, the lives or the combo.
 *
 * weight   Relative chance. The same reaction never comes twice in a row.
 * stops    They stand still meanwhile; otherwise they keep walking.
 * walking  Only chosen while they are on the move.
 * friend   What the others do if close by. One of them, picked at random.
 * duel     Only chosen with a friend close by, who becomes the target.
 * notFor   People who never do this.
 */
export const REACTIONS = Object.freeze([
  { id: 'startled', weight: 20, durationMs: 1300, stops: true, friend: ['laugh', 'point'] },
  { id: 'shake', weight: 20, durationMs: 1300, stops: true, friend: ['laugh', 'startled'] },
  { id: 'angry', weight: 20, durationMs: 1500, stops: true, friend: ['laugh', 'point'] },
  { id: 'laugh', weight: 15, durationMs: 1300, stops: true, friend: ['laugh'] },
  { id: 'slip', weight: 15, durationMs: 1700, stops: true, friend: ['laugh', 'point'], notFor: ['kimono', 'sailor'] },
  { id: 'flee', weight: 15, durationMs: 1500, stops: false, walking: true, friend: ['flee'] },
  { id: 'umbrella', weight: 15, durationMs: 6000, stops: false },
  { id: 'payback', weight: 25, durationMs: 2000, stops: true, duel: true },
]);
/** How close the others must be to join in, in scene pixels. */
export const FRIEND_DISTANCE = 60;

/** Where the bus stop stands, in scene pixels right of the screen's centre. */
export const BUS_STOP_X = 96;
export const BUS_NUMBER = '88';
