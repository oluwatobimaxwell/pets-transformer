/**
 * The demo's stand-in for the backend. It answers the app's API calls in the browser from runs recorded on a real
 * machine (scripts/record_demo.py). A run the visitor starts replays its recorded events on a short clock, so the gate
 * moves through its stages as it does in the full app, then lands on the recorded decision and evidence.
 * What needs the engine is refused with a pointer to the full app: uploads, written scenarios, downloads and data rows.
 */
import type { ColumnOut, DatasetOut, EvidenceOut, RunEventOut, RunOut, SampleOut, ScenarioOut, TechniqueRulesOut } from '@/api/generated'
import { LOCAL_ONLY } from '@/shared/utils/demo'

export interface Recording {
  recorded_at: string
  techniques: TechniqueRulesOut
  /** Each sample with the recorded dataset that choosing it registers. */
  samples: (SampleOut & { dataset: string })[]
  datasets: DatasetOut[]
  columns: Record<string, ColumnOut[]>
  scenarios: ScenarioOut[]
  runs: { run: RunOut; evidence: EvidenceOut }[]
}

/** How long a started run takes to replay. The real health run took about four minutes. */
export const REPLAY_MS = 20_000
const STARTS_KEY = 'pets-demo-starts'

/**
 * When each event appears, in ms after the start: half evenly spaced, half in proportion to the real run's timing, so
 * long stages still feel long without any stage flashing past. The last event lands at the end.
 */
export function eventTimes(events: RunEventOut[], total = REPLAY_MS): number[] {
  const n = events.length
  if (n < 2) return events.map(() => total)
  const at = events.map((event) => Date.parse(event.at))
  const first = at[0] ?? 0
  const span = (at[n - 1] ?? first) - first || 1
  return at.map((time, index) => Math.round(total * (0.5 * (index / (n - 1)) + 0.5 * ((time - first) / span))))
}

/** A run as it stands `now`: still working through its recorded events if it was started less than REPLAY_MS ago. */
export function replayRun(run: RunOut, startedAt: number | undefined, now: number): RunOut {
  if (startedAt === undefined || now - startedAt >= REPLAY_MS) return run
  const times = eventTimes(run.events)
  const events = run.events.filter((_, index) => (times[index] ?? 0) <= now - startedAt)
  return { ...run, status: 'running', events, summary: {}, has_release: false }
}

function loadStarts(): Record<string, number> {
  try {
    return JSON.parse(sessionStorage.getItem(STARTS_KEY) ?? '{}') as Record<string, number>
  } catch {
    return {}
  }
}

function saveStarts(starts: Record<string, number>) {
  try {
    sessionStorage.setItem(STARTS_KEY, JSON.stringify(starts))
  } catch {
    // Without storage the replay still runs; it just restarts on a reload.
  }
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const refuse = (status: number, detail: string) => json({ detail }, status)

/** A fetch for the generated API client that answers from the recording. */
export function createDemoFetch(recording: Recording, now: () => number = Date.now) {
  const starts = loadStarts()
  const current = (entry: Recording['runs'][number]) => replayRun(entry.run, starts[entry.run.id], now())

  return async function demoFetch(request: Request): Promise<Response> {
    const url = new URL(request.url, 'http://demo.invalid')
    const [resource, id, part] = url.pathname.slice(url.pathname.indexOf('/api/') + 5).split('/').filter(Boolean)
    const method = request.method.toUpperCase()

    if (method === 'GET') {
      if (resource === 'samples') return json(recording.samples)
      if (resource === 'scenarios') {
        const dataset = url.searchParams.get('dataset')
        return json(recording.scenarios.filter((scenario) => !dataset || scenario.dataset === dataset))
      }
      if (resource === 'policy') return json(recording.techniques)
      if (resource === 'datasets' && id) {
        const dataset = recording.datasets.find((item) => item.id === id)
        if (!dataset) return refuse(404, 'This dataset is not in the demo.')
        return json(part === 'columns' ? (recording.columns[id] ?? []) : dataset)
      }
      if (resource === 'runs' && !id) return json(recording.runs.map(current))
      if (resource === 'runs' && id) {
        const entry = recording.runs.find((item) => item.run.id === id)
        if (!entry) return refuse(404, 'This run is not in the demo.')
        const run = current(entry)
        if (!part) return json(run)
        if (part === 'evidence') return run.status === 'running' ? refuse(404, 'The gate has not decided yet.') : json(entry.evidence)
        return refuse(404, LOCAL_ONLY)
      }
    }

    if (method === 'POST' && resource === 'datasets') {
      if (id !== 'sample') return refuse(403, LOCAL_ONLY)
      const { name } = (await request.json()) as { name?: string }
      const sample = recording.samples.find((item) => item.name === name)
      const dataset = sample && recording.datasets.find((item) => item.id === sample.dataset)
      return dataset ? json(dataset) : refuse(404, 'This sample is not in the demo.')
    }

    if (method === 'POST' && resource === 'runs' && !id) {
      const { scenario_id: scenarioId } = (await request.json()) as { scenario_id?: string | null }
      const entry = recording.runs.find((item) => item.run.scenario_id === scenarioId)
      if (!entry) return refuse(403, LOCAL_ONLY)
      starts[entry.run.id] = now()
      saveStarts(starts)
      return json(current(entry), 201)
    }

    return refuse(403, LOCAL_ONLY)
  }
}
