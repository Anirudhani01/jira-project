import { Check } from '../../components/icons';

import { AuthBoardPreview } from './AuthBoardPreview';

const FACTS = ['Kanban and Scrum', 'Sprints, backlog and versions', 'Roles and audit log'];

/** The product story beside the sign-in card: what it does, then the product moving. */
export function AuthMarketingPanel({ className = '' }: { className?: string }) {
  return (
    <aside aria-hidden="true" className={`auth-marketing-panel min-w-0 ${className}`}>
      <h2 className="max-w-[15ch] text-balance text-[clamp(2rem,3.4vw,3rem)] font-semibold leading-[1.05] tracking-[-0.035em] text-white">
        Plan the sprint. <span className="text-[#93c5fd]">Move the work.</span> Ship together.
      </h2>
      <p className="mt-4 max-w-[46ch] text-base leading-relaxed text-white/80">
        Run each project on a Kanban board or in Scrum sprints, with workflows you edit and roles
        that decide who can change what.
      </p>
      <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/80">
        {FACTS.map((fact) => (
          <li key={fact} className="flex items-center gap-2">
            <Check className="size-4 shrink-0 text-[#93c5fd]" strokeWidth={2.4} />
            {fact}
          </li>
        ))}
      </ul>
      <div className="mt-9 hidden sm:block">
        <AuthBoardPreview />
      </div>
    </aside>
  );
}
