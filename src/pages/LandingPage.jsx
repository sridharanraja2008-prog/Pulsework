import { Link } from 'react-router-dom';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const FEATURES = [
  {
    index: '01',
    title: 'Live System Status',
    description: 'Monitor runtime status, environment, and database health in one quiet strip.',
  },
  {
    index: '02',
    title: 'Task Operations',
    description: 'Create, assign, and update team tasks with structured form validation.',
  },
  {
    index: '03',
    title: 'Account Access',
    description: 'Simple sign-in, registration, and profile management without clutter.',
  },
];

export default function LandingPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-8 sm:py-20">
      <section className="border-b border-[#e4ddd3] pb-12">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#9a3412]">
          Workspace
        </p>
        <h1 className="mt-3 max-w-2xl text-3xl font-bold tracking-tight text-[#1c1917] sm:text-5xl">
          Simple task operations for focused teams.
        </h1>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-[#57534e]">
          Track system health, create validated tasks, and coordinate team work in one
          plain, distraction-free hub.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            to="/dashboard"
            className={cn(
              buttonVariants({ size: 'lg' }),
              'h-10 rounded-md bg-[#9a3412] px-5 text-sm font-semibold text-[#faf8f5] hover:bg-[#7c2d12]'
            )}
          >
            Open Dashboard
          </Link>
          <Link
            to="/tasks"
            className={cn(
              buttonVariants({ variant: 'outline', size: 'lg' }),
              'h-10 rounded-md border-[#d6cec2] bg-white px-5 text-sm font-semibold text-[#1c1917] hover:bg-[#f3efe9]'
            )}
          >
            Create Task
          </Link>
        </div>
      </section>

      <section id="features" className="pt-10" aria-label="Key capabilities">
        <div className="divide-y divide-[#e4ddd3] border-b border-[#e4ddd3]">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="grid gap-2 py-5 sm:grid-cols-12 sm:items-baseline sm:gap-6"
            >
              <span className="font-mono text-xs font-semibold text-[#9a3412] sm:col-span-2">
                {feature.index}
              </span>
              <h2 className="text-sm font-semibold text-[#1c1917] sm:col-span-4">
                {feature.title}
              </h2>
              <p className="text-sm text-[#57534e] sm:col-span-6">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
