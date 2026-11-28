import Link from 'next/link';

import { ThemeToggle } from '../app/theme-toggle';
import { SITE } from '../content/site';
import { ExternalLink } from './external-link';
import { GitHubIcon, LinkedInIcon, LogoGlyph } from './icons';
import { NavProjectsLink } from './nav-projects-link';

const NAV_LINK_CLASS =
  'inline-flex h-11 min-w-9 shrink-0 items-center justify-center px-1 text-sm font-medium text-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent sm:px-2';
const SOCIAL_LINK_CLASS =
  'inline-flex h-11 w-11 shrink-0 items-center justify-center text-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent';

function siteLink(label: 'GitHub' | 'LinkedIn') {
  return SITE.identity.links.find((link) => link.label === label);
}

export function SiteNav() {
  const githubLink = siteLink('GitHub');
  const linkedInLink = siteLink('LinkedIn');

  return (
    <header className="border-b border-line/30 bg-bg">
      <div className="mx-auto w-full max-w-6xl px-1.5 sm:px-6">
        <nav aria-label="Primary" className="flex h-11 min-w-0 items-center">
          <Link
            href="/"
            className="inline-flex h-11 min-w-11 shrink-0 items-center justify-center text-sm font-semibold tracking-tight text-fg focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent sm:gap-2"
          >
            <LogoGlyph />
            <span className="sr-only sm:not-sr-only sm:inline sm:whitespace-nowrap">
              {SITE.meta.siteName}
            </span>
          </Link>
          <div className="flex h-11 min-w-0 flex-1 items-center justify-end sm:gap-1">
            <NavProjectsLink className={NAV_LINK_CLASS} label={SITE.projects.title} />
            <Link href="/#about" className={NAV_LINK_CLASS}>
              {SITE.about.title}
            </Link>
            <Link href="/#contact" className={NAV_LINK_CLASS}>
              {SITE.contact.title}
            </Link>
            <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-line/30" />
            {githubLink?.url ? (
              <ExternalLink href={githubLink.url} className={SOCIAL_LINK_CLASS}>
                <GitHubIcon />
                <span className="sr-only">{githubLink.label}</span>
              </ExternalLink>
            ) : null}
            {linkedInLink?.url ? (
              <ExternalLink href={linkedInLink.url} className={SOCIAL_LINK_CLASS}>
                <LinkedInIcon />
                <span className="sr-only">{linkedInLink.label}</span>
              </ExternalLink>
            ) : null}
          </div>
          <span className="sm:ml-1">
            <ThemeToggle />
          </span>
        </nav>
      </div>
    </header>
  );
}
