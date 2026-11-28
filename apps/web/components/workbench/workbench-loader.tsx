'use client';

import { startTransition, useEffect, useRef, useState } from 'react';
import { motion } from 'xploder/motion';

import { waitForFirstInteraction, waitForIdle } from '../interaction-gate';
import type { WorkbenchClientComponent } from './workbench-boot';
import type { WorkbenchPortalTargets } from './workbench-client';

interface LoadedWorkbench {
  readonly Client: WorkbenchClientComponent;
  readonly targets: WorkbenchPortalTargets;
}

export function WorkbenchLoader({ slug }: { readonly slug: string }) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const startedRef = useRef(false);
  const [workbench, setWorkbench] = useState<LoadedWorkbench | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    const root = rootRef.current?.closest<HTMLElement>('[data-site-workbench]') ?? null;
    const stage = root?.querySelector<HTMLElement>('[data-site-stage]') ?? null;
    const rail = root?.querySelector<HTMLElement>('[data-site-rail]') ?? null;
    const drawer = root?.querySelector<HTMLElement>('[data-site-drawer-slot]') ?? null;
    const control = root?.querySelector<HTMLButtonElement>('[data-site-control="explore-3d"]');
    const label = control?.querySelector<HTMLElement>('[data-site-control-label]');
    const originalLabel = label?.textContent ?? '';

    const start = () => {
      if (signal.aborted || startedRef.current) return;

      startedRef.current = true;
      void (async () => {
        try {
          const { bootWorkbench } = await import('./workbench-boot');
          if (signal.aborted) return;

          const LoadedWorkbenchClient = await bootWorkbench(signal);
          if (LoadedWorkbenchClient === null || signal.aborted) return;

          startTransition(() =>
            setWorkbench(() => ({
              Client: LoadedWorkbenchClient,
              targets: { stage, rail, drawer },
            })),
          );
        } catch {
          if (!signal.aborted) {
            startedRef.current = false;
            control?.removeAttribute('aria-busy');
            if (label !== null && label !== undefined) label.textContent = originalLabel;
          }
        }
      })();
    };
    const onClick = () => {
      if (signal.aborted || startedRef.current) return;

      control?.setAttribute('aria-busy', 'true');
      if (label !== null && label !== undefined) label.textContent = 'Loading 3D…';
      start();
    };

    control?.addEventListener('click', onClick);

    void (async () => {
      if (__XP_EAGER_3D__) {
        const media = window.matchMedia(motion.reducedMotion.query);
        const connection = (navigator as Navigator & { connection?: { saveData?: boolean } })
          .connection;

        if (media.matches || connection?.saveData === true) return;

        const onMotionChange = () => {
          if (media.matches) controller.abort();
        };
        const removeMotionListener = () => media.removeEventListener('change', onMotionChange);

        media.addEventListener('change', onMotionChange);
        signal.addEventListener('abort', removeMotionListener, { once: true });

        const loaded = await new Promise<boolean>((resolve) => {
          if (signal.aborted) {
            resolve(false);
            return;
          }

          const finish = (result: boolean) => {
            window.removeEventListener('load', onLoad);
            signal.removeEventListener('abort', abort);
            resolve(result);
          };
          const onLoad = () => finish(true);
          const abort = () => finish(false);

          window.addEventListener('load', onLoad, { once: true });
          signal.addEventListener('abort', abort, { once: true });

          if (document.readyState === 'complete') finish(true);
        });
        if (!loaded || signal.aborted || startedRef.current) return;
      } else {
        const interacted = await waitForFirstInteraction(
          signal,
          (event) => event.target instanceof Node && control?.contains(event.target) === true,
        );
        if (!interacted || signal.aborted || startedRef.current) return;
      }

      const idle = await waitForIdle(signal);
      if (!idle || signal.aborted || startedRef.current) return;

      start();
    })();

    return () => {
      controller.abort();
      control?.removeEventListener('click', onClick);
    };
  }, []);

  return (
    <>
      <span ref={rootRef} hidden />
      {workbench === null ? null : <workbench.Client slug={slug} targets={workbench.targets} />}
    </>
  );
}
