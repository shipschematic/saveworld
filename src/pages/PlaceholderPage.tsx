import { EmptyState } from "../components/states/States";

export default function PlaceholderPage({
  title,
  description,
  emptyTitle = "Nothing here yet",
  emptyDescription = "This section is part of the SAVE THE WORLD foundation shell and is not yet populated. No crisis information is shown here yet.",
}: {
  title: string;
  description: string;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  return (
    <div>
      <h1 className="text-4xl font-extrabold tracking-tight text-slate-950">
        {title}
      </h1>
      <p className="mt-4 max-w-prose text-lg text-slate-700">{description}</p>
      <EmptyState title={emptyTitle} description={emptyDescription} />
    </div>
  );
}
