import type { RunEventOut, RunOut } from '@/api/generated'
import recordingJson from '../recording.json'
import { createDemoFetch, eventTimes, REPLAY_MS, replayRun, type Recording } from '../demo-fetch'

const recording = recordingJson as unknown as Recording
const event = (stage: string, at: string): RunEventOut => ({ stage, message: stage, at })
const run: RunOut = {
  id: 'r1', dataset_id: 'd1', scenario_id: 'S1', status: 'release', summary: { scores: { utility: 0.9 } }, has_release: true,
  events: [event('start', '2026-01-01T00:00:00Z'), event('detect', '2026-01-01T00:00:10Z'), event('verify', '2026-01-01T00:03:00Z'), event('done', '2026-01-01T00:04:00Z')],
}
const call = (fetcher: ReturnType<typeof createDemoFetch>, path: string, body?: unknown) =>
  fetcher(new Request(`http://pages.test/pets-transformer${path}`, body === undefined ? undefined : { method: 'POST', body: JSON.stringify(body) }))

describe('eventTimes', () => {
  it('starts at zero, ends at the full replay and never goes back', () => {
    const times = eventTimes(run.events)
    expect(times[0]).toBe(0)
    expect(times.at(-1)).toBe(REPLAY_MS)
    expect(times).toEqual([...times].sort((a, b) => a - b))
  })
})

describe('replayRun', () => {
  it('leaves a run nobody started as recorded', () => {
    expect(replayRun(run, undefined, 0)).toBe(run)
  })

  it('shows only the events reached so far, as a run still working', () => {
    const halfway = replayRun(run, 0, REPLAY_MS / 2)
    expect(halfway.status).toBe('running')
    expect(halfway.has_release).toBe(false)
    expect(halfway.events.length).toBeGreaterThan(0)
    expect(halfway.events.length).toBeLessThan(run.events.length)
  })

  it('lands on the recorded decision once the replay ends', () => {
    expect(replayRun(run, 0, REPLAY_MS)).toBe(run)
  })
})

describe('createDemoFetch', () => {
  beforeEach(() => sessionStorage.clear())

  it('walks the wizard: sample, scenarios, columns, then a run that replays and decides', async () => {
    let now = 1_000
    const fetcher = createDemoFetch(recording, () => now)
    const dataset = await (await call(fetcher, '/api/datasets/sample/', { name: 'health' })).json()
    expect(dataset.name).toBe('health')
    const scenarios = await (await call(fetcher, '/api/scenarios/?dataset=health')).json()
    expect(scenarios.map((scenario: { id: string }) => scenario.id)).toEqual(['HEALTH-S1'])
    const columns = await (await call(fetcher, `/api/datasets/${dataset.id}/columns/`)).json()
    expect(columns.length).toBeGreaterThan(0)

    const started = await call(fetcher, '/api/runs/', { dataset_id: dataset.id, scenario_id: 'HEALTH-S1' })
    expect(started.status).toBe(201)
    const { id, status } = await started.json()
    expect(status).toBe('running')
    expect((await call(fetcher, `/api/runs/${id}/evidence/`)).status).toBe(404)

    now += REPLAY_MS
    expect((await (await call(fetcher, `/api/runs/${id}/`)).json()).status).toBe('release')
    expect((await call(fetcher, `/api/runs/${id}/evidence/`)).status).toBe(200)
  })

  it('refuses what needs the engine, with a pointer to the full app', async () => {
    const fetcher = createDemoFetch(recording)
    const upload = await fetcher(new Request('http://pages.test/api/datasets/', { method: 'POST', body: 'files' }))
    const written = await call(fetcher, '/api/runs/', { dataset_id: 'x', scenario_id: null, custom: {} })
    const rows = await call(fetcher, `/api/runs/${recording.runs[0]!.run.id}/records/ed_visits/`)
    for (const response of [upload, written, rows]) {
      expect(response.ok).toBe(false)
      expect((await response.json()).detail).toMatch(/locally/)
    }
  })
})
