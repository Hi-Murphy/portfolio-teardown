export type TourModelStatus = 'idle' | 'playing' | 'paused' | 'ended';

export interface TourModelProject {
  readonly flows?: readonly {
    readonly id: string;
    readonly label?: string;
    readonly description?: string;
    readonly path: readonly string[];
  }[];
  readonly layers: readonly {
    readonly id: string;
    readonly name?: string;
    readonly description?: string;
    readonly components: readonly {
      readonly id: string;
      readonly name?: string;
      readonly summary?: string;
      readonly links?: readonly { readonly label: string; readonly url: string }[];
    }[];
  }[];
}

export interface LayerModel {
  readonly id: string;
  readonly name: string;
  readonly partCount: number;
  readonly description: string;
  readonly parts: readonly {
    readonly id: string;
    readonly name: string;
    readonly summary: string;
    readonly links: readonly { readonly label: string; readonly url: string }[];
  }[];
}

export interface TourStep {
  readonly index: number;
  readonly id: string;
  readonly name: string;
  readonly summary: string;
}

export interface TourFlow {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly steps: readonly TourStep[];
}

export type TourJumpAction = 'stop' | 'step' | 'play';

export function buildLayerModels(project: TourModelProject): readonly LayerModel[] {
  return project.layers.map((layer) => ({
    id: layer.id,
    name: layer.name ?? layer.id,
    partCount: layer.components.length,
    description: layer.description ?? '',
    parts: layer.components.map((component) => ({
      id: component.id,
      name: component.name ?? component.id,
      summary: component.summary ?? '',
      links: component.links ?? [],
    })),
  }));
}

export function buildTourFlows(project: TourModelProject): readonly TourFlow[] {
  const components = new Map(
    project.layers.flatMap((layer) =>
      layer.components.map((component) => [component.id, component] as const),
    ),
  );

  return (project.flows ?? []).map((flow) => {
    const steps = flow.path.map((id, index) => {
      const component = components.get(id);

      return {
        index,
        id,
        name: component?.name ?? id,
        summary: component?.summary ?? '',
      };
    });
    const first = steps[0];
    const last = steps[steps.length - 1];

    return {
      id: flow.id,
      title: first === undefined || last === undefined ? '' : `${first.name} → ${last.name}`,
      description: flow.description ?? '',
      steps,
    };
  });
}

export function findTourFlow(
  flows: readonly TourFlow[],
  flowId: string | null,
): TourFlow | undefined {
  return flowId === null ? undefined : flows.find((flow) => flow.id === flowId);
}

export function tourStepAt(flow: TourFlow | undefined, stepIndex: number): TourStep | undefined {
  return flow?.steps[stepIndex];
}

export function jumpSequence(stepIndex: number, resume: boolean): readonly TourJumpAction[] {
  const steps = Array.from({ length: stepIndex + 1 }, () => 'step' as const);

  return ['stop', ...steps, ...(resume ? (['play'] as const) : [])];
}

export type ExploreMode = 'layers' | 'flows';

export interface RailPositionInput {
  readonly mode: ExploreMode;
  readonly layers: readonly LayerModel[];
  readonly focusedLayerId: string | null;
  /** The drawer's context when no layer is isolated: a clicked part or a hovered layer label. */
  readonly context?: DrawerContext;
  readonly flow: TourFlow | undefined;
  readonly status: TourModelStatus;
  readonly step: number;
}

/** The rail's "where am I" slot: `step / total` (or `layer / total`) plus `layer › component`. */
export interface RailPosition {
  readonly count: string | null;
  readonly label: string;
}

export interface DrawerContext {
  readonly layerId: string | null;
  readonly partId: string | null;
}

export const EMPTY_CONTEXT: DrawerContext = { layerId: null, partId: null };

export function layerOfComponent(
  layers: readonly LayerModel[],
  componentId: string,
): LayerModel | undefined {
  return layers.find((layer) => layer.parts.some((part) => part.id === componentId));
}

export function railPosition({
  mode,
  layers,
  focusedLayerId,
  context = EMPTY_CONTEXT,
  flow,
  status,
  step,
}: RailPositionInput): RailPosition {
  if (mode === 'layers') {
    const shownId = focusedLayerId ?? context.layerId;
    const index = layers.findIndex((layer) => layer.id === shownId);
    const shown = layers[index];
    const part =
      focusedLayerId === null
        ? shown?.parts.find((candidate) => candidate.id === context.partId)
        : undefined;

    if (shown === undefined) return { count: null, label: `${layers.length} layers` };

    return {
      count: `${index + 1}/${layers.length}`,
      label: part === undefined ? shown.name : `${shown.name} › ${part.name}`,
    };
  }

  const total = flow?.steps.length ?? 0;
  const current = status === 'idle' ? undefined : tourStepAt(flow, step);

  if (flow === undefined || current === undefined) {
    return {
      count: null,
      label: flow === undefined ? `${total} steps` : `${total} steps · ${flow.title}`,
    };
  }

  const layer = layerOfComponent(layers, current.id);

  return {
    count: `${current.index + 1}/${total}`,
    label: layer === undefined ? current.name : `${layer.name} › ${current.name}`,
  };
}
