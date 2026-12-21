import { BoardData } from '../types/dashboard';

export function createSeedBoard(): BoardData {
  return {
    title: 'Relationship Dashboard',
    updatedAt: '2026-12-20T08:45:00.000Z',
    lanes: [
      { id: 'lane-discuss', name: 'Needs Discussion' },
      { id: 'lane-working', name: 'Working Through' },
      { id: 'lane-habits', name: 'Shared Habits' },
      { id: 'lane-resolved', name: 'Resolved' },
    ],
    statuses: [
      { id: 'status-open', name: 'Open', tone: 'amber' },
      { id: 'status-listening', name: 'Listening', tone: 'indigo' },
      { id: 'status-agreed', name: 'Agreed', tone: 'emerald' },
      { id: 'status-paused', name: 'Paused', tone: 'slate' },
      { id: 'status-needs-care', name: 'Needs Care', tone: 'crimson' },
    ],
    authors: ['Partner A', 'Partner B'],
    problems: [
      {
        id: 'prob-evenings',
        laneId: 'lane-discuss',
        title: 'Protecting uninterrupted weeknight time together',
        statement:
          'Most weeknights lately blur from work laptops straight into chores and phones.\n\nWe rarely sit down for an unhurried conversation before 21:30, when both of us are already drained.\n\n- Notice when work notifications creep past 18:30\n- Leave space for a short decompression window before talking logistics',
        statusId: 'status-open',
        priority: 'high',
        author: 'Partner A',
        tags: ['time', 'communication', 'rituals'],
        createdAt: '2026-12-12T19:15:00.000Z',
        entries: [
          {
            id: 'entry-e1',
            parentId: null,
            kind: 'idea',
            author: 'Partner B',
            content:
              'What if we set **Wednesday evenings** as a phone-free dinner and walk, no household admin allowed?',
            createdAt: '2026-12-13T09:20:00.000Z',
          },
          {
            id: 'entry-e2',
            parentId: 'entry-e1',
            kind: 'comment',
            author: 'Partner A',
            content:
              'I like Wednesday a lot. If we prep ingredients on Tuesday evening, cooking feels relaxing instead of another chore.',
            createdAt: '2026-12-13T18:42:00.000Z',
          },
          {
            id: 'entry-e3',
            parentId: null,
            kind: 'comment',
            content:
              'Let us also check how we feel after two weeks so it stays intentional rather than turning into another obligation.',
            createdAt: '2026-12-15T20:10:00.000Z',
          },
        ],
      },
      {
        id: 'prob-holidays',
        laneId: 'lane-discuss',
        title: 'Holiday travel pacing with both families',
        statement:
          'Splitting three days across two cities left us exhausted last winter and gave us zero quiet days at home before January started.\n\n> We want to show up warmly for family without spending half the break in transit.',
        statusId: 'status-needs-care',
        priority: 'high',
        author: 'Partner B',
        tags: ['family', 'boundaries', 'travel'],
        createdAt: '2026-12-16T11:05:00.000Z',
        entries: [
          {
            id: 'entry-h1',
            parentId: null,
            kind: 'idea',
            author: 'Partner B',
            content:
              'Alternate which family gets the main holiday eve each year, and reserve **at least two full days** back home before work resumes.',
            createdAt: '2026-12-16T21:14:00.000Z',
          },
          {
            id: 'entry-h2',
            parentId: null,
            kind: 'question',
            questionState: 'open',
            author: 'Partner A',
            content:
              'Would you prefer driving up on Dec 23 evening or leaving early morning on Dec 24?',
            createdAt: '2026-12-17T09:40:00.000Z',
          },
        ],
      },
      {
        id: 'prob-chores',
        laneId: 'lane-working',
        title: 'Making invisible household planning visible',
        statement:
          'Physical chores feel fairly split, but remembering appointments, gifts, and pantry refills tends to sit silently on one person.\n\n- [x] List recurring monthly admin tasks together\n- [ ] Assign clear ownership so reminders do not feel like nagging\n- [ ] Review once a month on Sunday morning',
        statusId: 'status-listening',
        priority: 'medium',
        author: 'Partner A',
        tags: ['home', 'fairness', 'planning'],
        createdAt: '2026-12-04T10:30:00.000Z',
        entries: [
          {
            id: 'entry-c1',
            parentId: null,
            kind: 'comment',
            content:
              'Writing out the mental load list already made me realize how many small recurring renewals I was never seeing.',
            createdAt: '2026-12-06T17:05:00.000Z',
          },
          {
            id: 'entry-c2',
            parentId: 'entry-c1',
            kind: 'idea',
            content:
              'Let us split ownership by **domain** (e.g., car + utilities vs. medical + travel bookings) rather than passing single reminders back and forth.',
            createdAt: '2026-12-07T08:50:00.000Z',
          },
        ],
      },
      {
        id: 'prob-conflict',
        laneId: 'lane-working',
        title: 'Taking a pause during heated disagreements',
        statement:
          'When a conversation escalates late at night, one of us wants to solve it immediately while the other shuts down and needs space.\n\nWe need a shared way to pause that feels reassuring instead of feeling like abandonment.',
        statusId: 'status-listening',
        priority: 'high',
        tags: ['communication', 'repair', 'boundaries'],
        createdAt: '2026-11-28T21:40:00.000Z',
        entries: [
          {
            id: 'entry-r1',
            parentId: null,
            kind: 'idea',
            content:
              'Whenever someone asks for a pause, pair it with a concrete return time: *"I care about this and need 30 minutes to cool down — let us come back at 8:30."* ',
            createdAt: '2026-11-30T19:00:00.000Z',
          },
          {
            id: 'entry-r2',
            parentId: 'entry-r1',
            kind: 'comment',
            content:
              'Having the exact return time removes 90% of the anxiety for me. Tested this last Thursday and it de-escalated immediately.',
            createdAt: '2026-12-10T20:22:00.000Z',
          },
        ],
      },
      {
        id: 'prob-checkin',
        laneId: 'lane-habits',
        title: 'Sunday morning 20-minute relationship check-in',
        statement:
          'A calm weekly touchpoint over coffee to look at the week ahead and clear small friction before it compounds.\n\n1. One appreciation from the past week\n2. Any upcoming stress points on the calendar\n3. One small adjustment that would make next week smoother',
        statusId: 'status-agreed',
        priority: 'medium',
        tags: ['rituals', 'communication', 'appreciation'],
        createdAt: '2026-11-10T09:15:00.000Z',
        entries: [
          {
            id: 'entry-s1',
            parentId: null,
            kind: 'comment',
            content:
              'Keeping it to 20 minutes with coffee makes it feel light and genuinely enjoyable.',
            createdAt: '2026-11-24T10:02:00.000Z',
          },
        ],
      },
      {
        id: 'prob-finances',
        laneId: 'lane-resolved',
        title: 'Shared savings buckets & no-questions personal allowance',
        statement:
          'We used to hesitate over small personal treats because everything came out of one shared checking account.\n\nWe agreed on automated transfers into three buckets: **Shared Bills**, **Joint Goals**, and equal **Personal Autonomy** accounts.',
        statusId: 'status-agreed',
        priority: 'low',
        tags: ['finances', 'trust', 'planning'],
        createdAt: '2026-10-18T14:20:00.000Z',
        entries: [
          {
            id: 'entry-f1',
            parentId: null,
            kind: 'comment',
            content:
              'Automated the transfers on the 1st of each month — completely removed friction around everyday spending.',
            createdAt: '2026-11-03T18:30:00.000Z',
          },
        ],
      },
    ],
  };
}
