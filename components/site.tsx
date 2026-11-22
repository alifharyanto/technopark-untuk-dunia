export { Header, MobileNav, SiteHeader } from "@/components/site-header";
export { Footer, SiteFooter } from "@/components/site-footer";

export function SectionHeader({
  eyebrow,
  title,
  description,
  action,
  id,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  id?: string;
}) {
  return (
    <div className="site-section-heading">
      <div>
        {eyebrow && <span className="site-eyebrow">{eyebrow}</span>}
        <h2 id={id}>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action && <div className="site-section-action">{action}</div>}
    </div>
  );
}

export function SectionEyebrow({ children }: { children: React.ReactNode }) {
  return <span className="site-eyebrow">{children}</span>;
}
