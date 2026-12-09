import { socialLinks } from "@/lib/store";

// Tabler Icons, MIT: https://github.com/tabler/tabler-icons/tree/main/icons/outline
const brandIcons = {
  Facebook: {
    name: "facebook",
    path: "M7 10v4h3v7h4v-7h3l1 -4h-4v-2a1 1 0 0 1 1 -1h3v-4h-3a5 5 0 0 0 -5 5v2h-3",
  },
  TikTok: {
    name: "tiktok",
    path: "M21 7.917v4.034a9.948 9.948 0 0 1 -5 -1.951v4.5a6.5 6.5 0 1 1 -8 -6.326v4.326a2.5 2.5 0 1 0 4 2v-11.5h4.083a6.005 6.005 0 0 0 4.917 4.917",
  },
} as const;

export function SocialLinks({ variant = "inline" }: { variant?: "inline" | "contact" }) {
  const contact = variant === "contact";
  return (
    <ul className="social-links">
      {socialLinks.map(({ label, href }) => {
        const icon = (
          <svg data-icon={brandIcons[label].name} width={18} height={18} viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
            <path d={brandIcons[label].path} />
          </svg>
        );
        return (
          <li key={href}>
            <a className={contact ? "contact-method" : "inline-link"} href={href} target="_blank" rel="noopener noreferrer">
              {contact ? <span className="service-icon">{icon}</span> : icon}
              <span>{label}</span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
