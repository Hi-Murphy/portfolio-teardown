import type { AnchorHTMLAttributes, ReactNode } from 'react';

/** Screen-reader hint appended to every link that opens a new tab (S21 Item A). */
export const NEW_TAB_HINT = '(opens in a new tab)';
export const NEW_TAB_REL = 'noopener noreferrer';

const EXTERNAL_HREF = /^https?:\/\//i;

/** The site links to itself only with rooted paths, so any absolute http(s) URL is another origin. */
export function isExternalHref(href: string): boolean {
  return EXTERNAL_HREF.test(href);
}

export interface ExternalLinkProps extends Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  'href' | 'target' | 'rel' | 'aria-label'
> {
  readonly href: string;
  readonly children: ReactNode;
}

/**
 * The one anchor for data-driven URLs. Cross-origin http(s) links open in a new tab with
 * `rel="noopener noreferrer"` and a visually hidden hint; anything else (mailto:) stays a plain link.
 */
export function ExternalLink({ href, children, ...rest }: ExternalLinkProps) {
  if (!isExternalHref(href)) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  }

  return (
    <a href={href} target="_blank" rel={NEW_TAB_REL} {...rest}>
      {children}
      <span className="sr-only">{` ${NEW_TAB_HINT}`}</span>
    </a>
  );
}
