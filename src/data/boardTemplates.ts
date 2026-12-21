import { BoardData, Lane, ProblemItem, StatusOption } from '../types/dashboard';
import { createSeedBoard } from './seedBoard';

export type BoardTemplateId =
  | 'empty'
  | 'relationship-topics'
  | 'household-chores'
  | 'shared-finances'
  | 'date-nights-trips'
  | 'home-projects';

export interface BoardTemplate {
  id: BoardTemplateId;
  name: string;
  tagline: string;
  defaultTitle: string;
  suggestedFileName: string;
  lanes: Lane[];
  statuses: StatusOption[];
  sampleCount: number;
  build: (options: { title?: string; includeSamples: boolean }) => BoardData;
}

function withFreshTimestamps(
  title: string,
  lanes: Lane[],
  statuses: StatusOption[],
  problems: ProblemItem[],
  includeSamples: boolean
): BoardData {
  return {
    title,
    updatedAt: new Date().toISOString(),
    lanes: lanes.map((l) => ({ ...l })),
    statuses: statuses.map((s) => ({ ...s })),
    authors: ['Partner A', 'Partner B'],
    problems: includeSamples
      ? problems.map((p) => ({
          ...p,
          tags: [...p.tags],
          entries: p.entries.map((e) => ({ ...e })),
        }))
      : [],
  };
}

const EMPTY_LANES: Lane[] = [
  { id: 'lane-todo', name: 'To Discuss' },
  { id: 'lane-active', name: 'In Progress' },
  { id: 'lane-done', name: 'Done' },
];

const EMPTY_STATUSES: StatusOption[] = [
  { id: 'status-open', name: 'Open', tone: 'amber' },
  { id: 'status-active', name: 'In Progress', tone: 'indigo' },
  { id: 'status-done', name: 'Done', tone: 'emerald' },
  { id: 'status-paused', name: 'Paused', tone: 'slate' },
];

const CHORES_LANES: Lane[] = [
  { id: 'lane-weekly', name: 'Weekly Routine' },
  { id: 'lane-weekend', name: 'This Weekend' },
  { id: 'lane-seasonal', name: 'Seasonal & Upkeep' },
  { id: 'lane-completed', name: 'Completed' },
];

const CHORES_STATUSES: StatusOption[] = [
  { id: 'status-unassigned', name: 'Unassigned', tone: 'amber' },
  { id: 'status-in-progress', name: 'In Progress', tone: 'indigo' },
  { id: 'status-supplies', name: 'Needs Supplies', tone: 'crimson' },
  { id: 'status-recurring', name: 'Recurring', tone: 'spruce' },
  { id: 'status-done', name: 'Done', tone: 'emerald' },
];

const CHORES_PROBLEMS: ProblemItem[] = [
  {
    id: 'chore-kitchen',
    laneId: 'lane-weekly',
    title: 'Evening kitchen reset & dishwasher cycle',
    statement:
      'Waking up to clear counters sets a calmer tone for mornings.\n\n- [ ] Wipe counters and stovetop\n- [ ] Run dishwasher before 22:00\n- [ ] Empty clean rack while coffee brews',
    statusId: 'status-recurring',
    priority: 'high',
    tags: ['kitchen', 'daily', 'routine'],
    createdAt: '2026-12-14T18:30:00.000Z',
    entries: [
      {
        id: 'chore-e1',
        parentId: null,
        kind: 'idea',
        content:
          'Whoever cooks skips cleanup — the other person resets the kitchen with a podcast on.',
        createdAt: '2026-12-15T19:10:00.000Z',
      },
    ],
  },
  {
    id: 'chore-laundry',
    laneId: 'lane-weekly',
    title: 'Laundry, towels, and Sunday bedding swap',
    statement:
      'Keep baskets from piling up into a full-Sunday marathon by splitting loads across the week.\n\n- [ ] Midweek darks & workout clothes\n- [ ] Sunday sheets and bath towels\n- [ ] Fold together while catching up on a show',
    statusId: 'status-in-progress',
    priority: 'medium',
    tags: ['laundry', 'weekly', 'bedroom'],
    createdAt: '2026-12-12T10:15:00.000Z',
    entries: [],
  },
  {
    id: 'chore-groceries',
    laneId: 'lane-weekend',
    title: 'Meal plan, fridge cleanout & grocery run',
    statement:
      'Check what needs to be used up in the crisper before ordering groceries so we cut down food waste.\n\n- [ ] Clear expired sauces and leftovers\n- [ ] Pick 4 weeknight dinners\n- [ ] Restock olive oil, oats, and dish soap',
    statusId: 'status-supplies',
    priority: 'high',
    tags: ['groceries', 'kitchen', 'planning'],
    createdAt: '2026-12-18T17:45:00.000Z',
    entries: [
      {
        id: 'chore-e2',
        parentId: null,
        kind: 'comment',
        content:
          'We are completely out of dishwasher pods and parchment paper — added both to the weekend run.',
        createdAt: '2026-12-19T08:20:00.000Z',
      },
    ],
  },
  {
    id: 'chore-bathrooms',
    laneId: 'lane-weekend',
    title: 'Bathroom deep clean & vacuum floors',
    statement:
      'Quick 40-minute tag-team reset on Saturday morning before heading out.\n\n- [ ] Scrub shower glass and sinks\n- [ ] Vacuum bedrooms and hallway\n- [ ] Mop kitchen and entryway tile',
    statusId: 'status-unassigned',
    priority: 'medium',
    tags: ['cleaning', 'bathroom', 'floors'],
    createdAt: '2026-12-17T09:00:00.000Z',
    entries: [],
  },
  {
    id: 'chore-seasonal',
    laneId: 'lane-seasonal',
    title: 'Quarterly filter check & smoke detector test',
    statement:
      'Easy maintenance tasks that we always forget until something beeps at 02:00.\n\n- [ ] Replace air purifier & HVAC filters\n- [ ] Test smoke & carbon monoxide alarms\n- [ ] Descale kettle and coffee machine',
    statusId: 'status-unassigned',
    priority: 'low',
    tags: ['maintenance', 'safety', 'seasonal'],
    createdAt: '2026-12-01T11:30:00.000Z',
    entries: [],
  },
];

const FINANCES_LANES: Lane[] = [
  { id: 'lane-bills', name: 'Upcoming & Admin' },
  { id: 'lane-saving', name: 'Saving & Planning' },
  { id: 'lane-purchases', name: 'Big Purchases' },
  { id: 'lane-settled', name: 'Settled' },
];

const FINANCES_STATUSES: StatusOption[] = [
  { id: 'status-review', name: 'Reviewing', tone: 'amber' },
  { id: 'status-budgeted', name: 'Budgeted', tone: 'spruce' },
  { id: 'status-hold', name: 'On Hold', tone: 'slate' },
  { id: 'status-approved', name: 'Approved', tone: 'emerald' },
  { id: 'status-urgent', name: 'Action Needed', tone: 'crimson' },
];

const FINANCES_PROBLEMS: ProblemItem[] = [
  {
    id: 'fin-subscriptions',
    laneId: 'lane-bills',
    title: 'Annual subscription & recurring bills audit',
    statement:
      'Review every streaming service, cloud plan, and membership renewing in Q1 and cancel anything unused.\n\n- [ ] Export last 3 months of shared card statements\n- [ ] Flag overlapping media subscriptions\n- [ ] Check internet & home insurance renewal rates',
    statusId: 'status-review',
    priority: 'high',
    tags: ['subscriptions', 'bills', 'audit'],
    createdAt: '2026-12-15T19:00:00.000Z',
    entries: [
      {
        id: 'fin-e1',
        parentId: null,
        kind: 'idea',
        content:
          'Rotate streaming platforms one at a time instead of keeping four active every month.',
        createdAt: '2026-12-16T20:15:00.000Z',
      },
    ],
  },
  {
    id: 'fin-emergency',
    laneId: 'lane-saving',
    title: '6-month joint emergency reserve milestone',
    statement:
      'Track progress toward our shared high-yield savings target and decide whether to bump our monthly transfer after January.',
    statusId: 'status-budgeted',
    priority: 'high',
    tags: ['savings', 'safety-net', 'goals'],
    createdAt: '2026-12-05T14:20:00.000Z',
    entries: [],
  },
  {
    id: 'fin-trip',
    laneId: 'lane-saving',
    title: 'Summer trip budget & early flight tracking',
    statement:
      'Set an all-in cap for flights, stays, and food so the trip feels effortless without post-vacation bill stress.\n\n- [ ] Estimate flights + lodging\n- [ ] Set automatic bi-weekly transfer into Travel bucket',
    statusId: 'status-review',
    priority: 'medium',
    tags: ['travel', 'budget', 'planning'],
    createdAt: '2026-12-10T16:40:00.000Z',
    entries: [],
  },
  {
    id: 'fin-mattress',
    laneId: 'lane-purchases',
    title: 'Compare replacement dining table & chairs',
    statement:
      'Our current table wobbles and barely seats four when family visits. Looking for solid wood that fits our dining nook.',
    statusId: 'status-hold',
    priority: 'low',
    tags: ['furniture', 'home', 'comparison'],
    createdAt: '2026-11-29T12:10:00.000Z',
    entries: [],
  },
];

const DATES_LANES: Lane[] = [
  { id: 'lane-ideas', name: 'Bucket List Ideas' },
  { id: 'lane-next', name: 'Planning Next' },
  { id: 'lane-booked', name: 'Booked & Ready' },
  { id: 'lane-memories', name: 'Favorite Memories' },
];

const DATES_STATUSES: StatusOption[] = [
  { id: 'status-dreaming', name: 'Dreaming', tone: 'indigo' },
  { id: 'status-shortlist', name: 'Shortlisted', tone: 'amber' },
  { id: 'status-booked', name: 'Booked', tone: 'emerald' },
  { id: 'status-seasonal', name: 'Seasonal', tone: 'spruce' },
  { id: 'status-repeat', name: 'Worth Repeating', tone: 'slate' },
];

const DATES_PROBLEMS: ProblemItem[] = [
  {
    id: 'date-cooking',
    laneId: 'lane-next',
    title: 'Friday homemade ramen & vinyl night',
    statement:
      'Phones in another room, pick two albums we have not listened to in full, and cook something new from scratch.\n\n- [ ] Pick up fresh noodles & tare ingredients\n- [ ] Choose two vinyl records or a playlist',
    statusId: 'status-shortlist',
    priority: 'medium',
    tags: ['at-home', 'food', 'rituals'],
    createdAt: '2026-12-16T20:00:00.000Z',
    entries: [
      {
        id: 'date-e1',
        parentId: null,
        kind: 'idea',
        content:
          'We could also try homemade gyoza together as an appetizer — folding them is half the fun.',
        createdAt: '2026-12-17T12:30:00.000Z',
      },
    ],
  },
  {
    id: 'date-cabin',
    laneId: 'lane-ideas',
    title: 'Off-grid spring cabin weekend with hiking',
    statement:
      'Two nights somewhere quiet within a 2.5-hour drive — fireplace, morning trails, and zero alarms.',
    statusId: 'status-seasonal',
    priority: 'medium',
    tags: ['weekend', 'nature', 'travel'],
    createdAt: '2026-12-08T19:45:00.000Z',
    entries: [],
  },
  {
    id: 'date-walk',
    laneId: 'lane-ideas',
    title: 'Neighborhood bakery & bookstore crawl',
    statement:
      'Pick a neighborhood we rarely visit on a Saturday morning, split a pastry at two cafes, and pick out a book for each other.',
    statusId: 'status-dreaming',
    priority: 'low',
    tags: ['weekend', 'local', 'low-cost'],
    createdAt: '2026-12-11T09:50:00.000Z',
    entries: [],
  },
  {
    id: 'date-retreat',
    laneId: 'lane-booked',
    title: 'New Year reflection coffee & walk',
    statement:
      'Two quiet hours at our favorite cafe with notebooks to look back on highlights from this year and pick three shared intentions for next year.',
    statusId: 'status-booked',
    priority: 'high',
    tags: ['tradition', 'reflection', 'rituals'],
    createdAt: '2026-12-14T15:15:00.000Z',
    entries: [],
  },
];

const PROJECTS_LANES: Lane[] = [
  { id: 'lane-wishlist', name: 'Wish List' },
  { id: 'lane-supplies', name: 'Quotes & Supplies' },
  { id: 'lane-diy', name: 'In Progress' },
  { id: 'lane-finished', name: 'Finished' },
];

const PROJECTS_STATUSES: StatusOption[] = [
  { id: 'status-scoping', name: 'Scoping', tone: 'amber' },
  { id: 'status-parts', name: 'Waiting on Parts', tone: 'crimson' },
  { id: 'status-diy', name: 'DIY Weekend', tone: 'spruce' },
  { id: 'status-pro', name: 'Hiring Help', tone: 'indigo' },
  { id: 'status-done', name: 'Done', tone: 'emerald' },
];

const PROJECTS_PROBLEMS: ProblemItem[] = [
  {
    id: 'proj-entryway',
    laneId: 'lane-diy',
    title: 'Entryway coat hooks & shoe drop zone',
    statement:
      'Shoes and keys pile up right behind the front door. Installing a slim bench and wall rail will keep the hallway clear.\n\n- [x] Measure wall width and stud spacing\n- [ ] Buy oak peg rail and wall anchors\n- [ ] Mount rail at 165 cm height',
    statusId: 'status-diy',
    priority: 'high',
    tags: ['entryway', 'organization', 'diy'],
    createdAt: '2026-12-11T16:20:00.000Z',
    entries: [
      {
        id: 'proj-e1',
        parentId: null,
        kind: 'comment',
        content:
          'Stud finder confirmed two solid mounting points 60 cm apart — no toggle bolts needed.',
        createdAt: '2026-12-13T14:05:00.000Z',
      },
    ],
  },
  {
    id: 'proj-cables',
    laneId: 'lane-supplies',
    title: 'Desk cable management & warm task lighting',
    statement:
      'Hide power strips under the shared desk with a steel tray and add a dimmable desk lamp for winter evenings.',
    statusId: 'status-parts',
    priority: 'medium',
    tags: ['office', 'lighting', 'cables'],
    createdAt: '2026-12-09T11:40:00.000Z',
    entries: [],
  },
  {
    id: 'proj-balcony',
    laneId: 'lane-wishlist',
    title: 'Balcony herb planters & warm string lights',
    statement:
      'Turn the balcony into a cozy spot for summer dinners with rosemary, basil, mint, and weatherproof warm bulbs.',
    statusId: 'status-scoping',
    priority: 'low',
    tags: ['balcony', 'plants', 'spring'],
    createdAt: '2026-12-03T18:10:00.000Z',
    entries: [],
  },
];

export const BOARD_TEMPLATES: BoardTemplate[] = [
  {
    id: 'empty',
    name: 'Empty Board',
    tagline: 'Start from a clean slate with simple starter lanes and zero topics.',
    defaultTitle: 'My Board',
    suggestedFileName: 'my-board.md',
    lanes: EMPTY_LANES,
    statuses: EMPTY_STATUSES,
    sampleCount: 0,
    build: ({ title }) =>
      withFreshTimestamps(
        title?.trim() || 'My Board',
        EMPTY_LANES,
        EMPTY_STATUSES,
        [],
        false
      ),
  },
  {
    id: 'relationship-topics',
    name: 'Relationship Topics & Repair',
    tagline: 'Work through recurring friction, habits, and communication agreements together.',
    defaultTitle: 'Relationship Dashboard',
    suggestedFileName: 'relationship-dashboard.md',
    lanes: createSeedBoard().lanes,
    statuses: createSeedBoard().statuses,
    sampleCount: createSeedBoard().problems.length,
    build: ({ title, includeSamples }) => {
      const seed = createSeedBoard();
      return withFreshTimestamps(
        title?.trim() || seed.title,
        seed.lanes,
        seed.statuses,
        seed.problems,
        includeSamples
      );
    },
  },
  {
    id: 'household-chores',
    name: 'Household Chores & Home Care',
    tagline: 'Keep weekly routines, weekend resets, supplies, and seasonal upkeep visible.',
    defaultTitle: 'Household Chores',
    suggestedFileName: 'household-chores.md',
    lanes: CHORES_LANES,
    statuses: CHORES_STATUSES,
    sampleCount: CHORES_PROBLEMS.length,
    build: ({ title, includeSamples }) =>
      withFreshTimestamps(
        title?.trim() || 'Household Chores',
        CHORES_LANES,
        CHORES_STATUSES,
        CHORES_PROBLEMS,
        includeSamples
      ),
  },
  {
    id: 'shared-finances',
    name: 'Shared Finances & Big Goals',
    tagline: 'Track recurring bills, joint savings milestones, and upcoming big purchases.',
    defaultTitle: 'Shared Finances & Goals',
    suggestedFileName: 'shared-finances.md',
    lanes: FINANCES_LANES,
    statuses: FINANCES_STATUSES,
    sampleCount: FINANCES_PROBLEMS.length,
    build: ({ title, includeSamples }) =>
      withFreshTimestamps(
        title?.trim() || 'Shared Finances & Goals',
        FINANCES_LANES,
        FINANCES_STATUSES,
        FINANCES_PROBLEMS,
        includeSamples
      ),
  },
  {
    id: 'date-nights-trips',
    name: 'Date Nights, Rituals & Trips',
    tagline: 'Collect date ideas, plan upcoming outings, and build shared traditions.',
    defaultTitle: 'Date Nights & Trips',
    suggestedFileName: 'date-nights-and-trips.md',
    lanes: DATES_LANES,
    statuses: DATES_STATUSES,
    sampleCount: DATES_PROBLEMS.length,
    build: ({ title, includeSamples }) =>
      withFreshTimestamps(
        title?.trim() || 'Date Nights & Trips',
        DATES_LANES,
        DATES_STATUSES,
        DATES_PROBLEMS,
        includeSamples
      ),
  },
  {
    id: 'home-projects',
    name: 'Home Projects & Repairs',
    tagline: 'Organize DIY upgrades, quotes, shopping checklists, and small fixes around home.',
    defaultTitle: 'Home Projects & Repairs',
    suggestedFileName: 'home-projects.md',
    lanes: PROJECTS_LANES,
    statuses: PROJECTS_STATUSES,
    sampleCount: PROJECTS_PROBLEMS.length,
    build: ({ title, includeSamples }) =>
      withFreshTimestamps(
        title?.trim() || 'Home Projects & Repairs',
        PROJECTS_LANES,
        PROJECTS_STATUSES,
        PROJECTS_PROBLEMS,
        includeSamples
      ),
  },
];
