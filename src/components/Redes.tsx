import { LOCAL } from "@/lib/local";

export const Instagram = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4.2" />
    <circle cx="17.3" cy="6.7" r="0.6" fill="currentColor" />
  </svg>
);

export const Redes = () => (
  <div className="redes">
    <a href={LOCAL.instagram} target="_blank" rel="noopener" aria-label="Instagram">
      <Instagram />
    </a>
    <a href={LOCAL.facebook} target="_blank" rel="noopener" aria-label="Facebook">
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M13.6 21v-7.8h2.7l.5-3.2h-3.2V8c0-.9.4-1.7 1.8-1.7h1.5V3.5S15.600 3.200 14.300 3.200c-2.700 0-4.300 1.600-4.300 4.500V10H7v3.200h3V21z" />
      </svg>
    </a>
  </div>
);
