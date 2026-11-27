import Link from "next/link";

export function SectionHeading({
  id,
  eyebrow,
  title,
  href,
  cta,
}: {
  id: string;
  eyebrow: string;
  title: string;
  href?: string;
  cta?: string;
}) {
  return (
    <div className="mb-8 flex items-end justify-between gap-6 lg:mb-10">
      <div className="flex flex-col gap-3">
        <p className="eyebrow text-muted">{eyebrow}</p>
        <h2 id={id} className="text-heading-1">
          {title}
        </h2>
      </div>
      {href && cta && (
        <Link href={href} className="eyebrow link-reveal shrink-0">
          {cta}
        </Link>
      )}
    </div>
  );
}
