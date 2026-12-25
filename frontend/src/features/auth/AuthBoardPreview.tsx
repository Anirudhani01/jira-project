import { LayoutGroup, motion, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import { Avatar } from '../../components/ui/Avatar';
import { labelChipStyle } from '../../components/ui/labelStyles';

type Column = 0 | 1 | 2;
type Ticket = {
  key: string;
  title: string;
  label: string;
  hue: string;
  assignee: string;
  column: Column;
};

const COLUMNS: { name: string; dot: string }[] = [
  { name: 'To do', dot: 'bg-[var(--status-todo)]' },
  { name: 'In progress', dot: 'bg-[var(--status-in-progress)]' },
  { name: 'Done', dot: 'bg-[var(--success)]' },
];

const INITIAL: Ticket[] = [
  {
    key: 'WR-12',
    title: 'Design homepage hero',
    label: 'design',
    hue: '#7c5cd6',
    assignee: 'Sam Lee',
    column: 0,
  },
  {
    key: 'WR-14',
    title: 'API spec for checkout',
    label: 'backend',
    hue: '#2f8f83',
    assignee: 'Alex Kim',
    column: 0,
  },
  {
    key: 'WR-15',
    title: 'Cart badge count on mobile',
    label: 'bug',
    hue: '#c4342b',
    assignee: 'Jordan Ames',
    column: 0,
  },
  {
    key: 'WR-9',
    title: 'Set up CI pipeline',
    label: 'devops',
    hue: '#b6610f',
    assignee: 'Jordan Ames',
    column: 1,
  },
  {
    key: 'WR-11',
    title: 'Product image lazy-load',
    label: 'frontend',
    hue: '#0e7490',
    assignee: 'Sam Lee',
    column: 1,
  },
  {
    key: 'WR-1',
    title: 'Project kickoff',
    label: 'design',
    hue: '#7c5cd6',
    assignee: 'Sam Lee',
    column: 2,
  },
];

/** The order in which cards move on; each step moves one card to the next column. */
const ORDER = ['WR-9', 'WR-12', 'WR-11', 'WR-14', 'WR-15'];
const STEP_MS = 2600;

function moveOn(tickets: Ticket[], key: string): Ticket[] {
  const ticket = tickets.find((t) => t.key === key);
  if (!ticket) return tickets;
  const moved = { ...ticket, column: ((ticket.column + 1) % 3) as Column };
  return [...tickets.filter((t) => t.key !== key), moved];
}

/** A decorative preview of this product's board where a card glides to the next column every
 * few seconds. It pauses off screen and in a hidden tab, and holds still under reduced motion. */
export function AuthBoardPreview() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const reduce = useReducedMotion();
  const [tickets, setTickets] = useState(INITIAL);
  const [moving, setMoving] = useState<string | null>(null);

  useEffect(() => {
    if (!inView || reduce) return;
    let step = 0;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      const key = ORDER[step % ORDER.length] ?? 'WR-9';
      step += 1;
      setMoving(key);
      setTickets((current) => moveOn(current, key));
    }, STEP_MS);
    return () => {
      window.clearInterval(id);
    };
  }, [inView, reduce]);

  return (
    <div
      ref={ref}
      className="w-full max-w-[640px] overflow-hidden rounded-xl bg-surface text-fg shadow-[0_40px_90px_-30px_rgb(0_0_0/0.7)]"
    >
      <div className="flex items-center gap-5 border-b border-line px-4 py-3 text-xs text-fg-muted">
        <span className="text-sm font-semibold text-fg">Website redesign</span>
        <span>Board</span>
        <span>Backlog</span>
        <span>Issues</span>
        <span className="ml-auto flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-[var(--success)]" />
          Live
        </span>
      </div>
      <LayoutGroup>
        <div className="grid grid-cols-3 gap-2.5 bg-bg p-3">
          {COLUMNS.map((column, index) => {
            const cards = tickets.filter((t) => t.column === index);
            return (
              <div key={column.name} className="min-h-[200px] min-w-0 rounded-lg bg-surface-2 p-2">
                <p className="mb-2 flex items-center gap-2 px-1 text-xs font-semibold text-fg-muted">
                  <span className={`size-2 shrink-0 rounded-full ${column.dot}`} />
                  <span className="truncate">{column.name}</span>
                  <span className="font-medium tabular-nums text-fg-subtle">{cards.length}</span>
                </p>
                <div className="grid gap-2">
                  {cards.map((card) => (
                    <motion.article
                      key={card.key}
                      layoutId={card.key}
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      onLayoutAnimationComplete={() => {
                        if (moving === card.key) setMoving(null);
                      }}
                      className={`relative grid gap-1.5 rounded-md border bg-surface px-2.5 py-2 ${
                        moving === card.key ? 'z-10 border-accent shadow-lg' : 'border-line'
                      }`}
                    >
                      <span className="text-xs font-medium leading-snug">{card.title}</span>
                      <span className="flex items-center gap-1.5 text-[11px] text-fg-muted">
                        <span className="font-mono">{card.key}</span>
                        <span
                          className="rounded px-1.5 text-[10.5px] font-medium leading-4"
                          style={labelChipStyle(card.hue)}
                        >
                          {card.label}
                        </span>
                        <span className="ml-auto">
                          <Avatar name={card.assignee} size="xs" />
                        </span>
                      </span>
                    </motion.article>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </LayoutGroup>
    </div>
  );
}
