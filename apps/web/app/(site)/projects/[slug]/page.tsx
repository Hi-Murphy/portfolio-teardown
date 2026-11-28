import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { Connections } from '../../../../components/connections';
import { ExternalLink } from '../../../../components/external-link';
import { JsonLd } from '../../../../components/json-ld';
import { Workbench } from '../../../../components/workbench/workbench';
import { PROJECT_SLUGS, getProject } from '../../../../content/projects';
import { connectionsFor } from '../../../../content/projects/connections';
import { projectLd } from '../../../../seo/json-ld';
import { routeMetadata } from '../../../../seo/metadata';
import { routeForSlug } from '../../../../seo/routes';

interface ProjectPageProps {
  readonly params: Promise<{ readonly slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return PROJECT_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const route = routeForSlug(slug);

  if (route === undefined) return {};

  return routeMetadata(route);
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const project = getProject(slug);

  if (project === undefined) notFound();

  return (
    <div>
      <JsonLd data={projectLd(project)} />
      <div
        data-site-project-bar=""
        className="mx-auto flex h-11 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6"
      >
        <Link
          href="/projects"
          className="inline-flex min-h-11 w-fit shrink-0 items-center text-sm font-medium text-muted underline decoration-line underline-offset-4 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          ← All projects
        </Link>
        {project.meta.links.length === 0 ? null : (
          <ul aria-label="Project links" className="flex min-w-0 flex-wrap justify-end gap-x-4">
            {project.meta.links.map((link) => (
              <li key={`${link.label}-${link.url}`}>
                <ExternalLink
                  href={link.url}
                  className="inline-flex min-h-11 items-center text-sm font-medium text-fg underline decoration-line underline-offset-4 hover:decoration-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {link.label}
                </ExternalLink>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Workbench project={project} />
      <div className="mx-auto w-full max-w-6xl px-5 pb-10 sm:px-8 sm:pb-14">
        <Connections connections={connectionsFor(slug)} />
      </div>
    </div>
  );
}
