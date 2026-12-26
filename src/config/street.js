/**
 * Life on the street. Purely decorative and independent of the game rules.
 *
 * weight     Relative chance. The defaults add up to 100, so they read as percent.
 * delayMs    Quiet time between two events.
 */
export const STREET = Object.freeze({
  events: Object.freeze([
    { id: 'kentaAlone', weight: 15 },
    { id: 'amanAlone', weight: 15 },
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
  /** Share of walks together where one is early and waits for the other. */
  waitForFriendChance: 0.3,
  /** Share of bus catches where they are late and have to run. */
  runForBusChance: 0.35,
  /** Speeds in scene pixels per second. */
  walkSpeed: [24, 34],
  runSpeed: [78, 92],
  busSpeed: [115, 145],
});

/** Where the bus stop stands, in scene pixels right of the screen's centre. */
export const BUS_STOP_X = 96;
export const BUS_NUMBER = '88';
