import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { format } from 'date-fns'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Trophy } from 'lucide-react'
import { calcE1RM, calcSetVolume, db, getExerciseHistory, getSettings } from '../db/db'
import { Card, CrosshairDivider, Input, SectionLabel, TelemetryHeader } from '../components/ui'

export default function ProgressPage() {
  const settings = useLiveQuery(() => getSettings(), [])
  const unit = settings?.unit ?? 'kg'

  const exercises = useLiveQuery(() => db.exercises.orderBy('name').toArray(), []) ?? []
  const workouts = useLiveQuery(() => db.workouts.where('status').equals('completed').toArray(), []) ?? []
  const setsQuery = useLiveQuery(() => db.sets.toArray(), [])
  const sets = useMemo(() => setsQuery ?? [], [setsQuery])

  const completedSets = useMemo(() => sets.filter((s) => s.completed), [sets])
  const totalVol = useMemo(
    () => completedSets.reduce((acc, s) => acc + calcSetVolume(s), 0),
    [completedSets],
  )

  const [selectedExId, setSelectedExId] = useState<number | ''>('')
  const [chartPoints, setChartPoints] = useState<
    Array<{ label: string; volume: number; bestE1RM: number }>
  >([])

  useEffect(() => {
    if (!selectedExId) return
    getExerciseHistory(Number(selectedExId), 20).then((hist) => {
      const pts = [...hist].reverse().map(({ workout, sets: wSets }) => {
        const vol = wSets.reduce((acc, s) => acc + calcSetVolume(s), 0)
        const bestE1RM = wSets.reduce(
          (best, s) => Math.max(best, calcE1RM(s.weight ?? 0, s.reps ?? 0)),
          0,
        )
        return {
          label: format(workout.startedAt, 'MMM d'),
          volume: Math.round(vol),
          bestE1RM,
        }
      })
      setChartPoints(pts)
    })
  }, [selectedExId])

  return (
    <div className="min-h-dvh pb-28">
      <TelemetryHeader
        eyebrow="ATLASLYFT / ANALYTICS"
        rightTag={`UNIT // ${unit.toUpperCase()}`}
        title="Progress"
      />

      <div className="px-4 pt-4 max-w-2xl mx-auto">
        <div className="grid grid-cols-3 gap-2">
          <StatCard label="Workouts" value={workouts.length} />
          <StatCard label="Sets Done" value={completedSets.length} />
          <StatCard label={`Vol (${unit})`} value={`${(totalVol / 1000).toFixed(1)}k`} />
        </div>

        <SectionLabel>Exercise Trend</SectionLabel>
        <Card>
          <select
            value={selectedExId}
            onChange={(e) => setSelectedExId(e.target.value ? Number(e.target.value) : '')}
            className="w-full bg-(--surface2) border border-(--border) rounded-xs px-3 py-2 text-sm text-(--text) focus:outline-none focus:border-(--accent)"
          >
            <option value="">Select an exercise...</option>
            {exercises.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name}
              </option>
            ))}
          </select>

          {selectedExId && chartPoints.length > 0 ? (
            <div className="h-52 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartPoints}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="label" stroke="#7e8287" fontSize={11} />
                  <YAxis stroke="#7e8287" fontSize={11} width={40} />
                  <Tooltip
                    contentStyle={{
                      background: '#1b1c1e',
                      border: '1px solid #2c2e32',
                      borderRadius: 2,
                      fontSize: 12,
                      fontFamily: 'var(--font-mono)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="bestE1RM"
                    name={`Est. 1RM (${unit})`}
                    stroke="#f15a29"
                    fill="#f15a29"
                    fillOpacity={0.18}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-xs text-(--muted) text-center py-6">
              {selectedExId
                ? 'No completed sets logged for this exercise yet.'
                : 'Choose an exercise to view your Estimated 1RM trend.'}
            </p>
          )}
        </Card>

        <CrosshairDivider className="mt-5" />
        <SectionLabel>1RM Calculator</SectionLabel>
        <OneRMCalculator unit={unit} />
      </div>
    </div>
  )
}

function StatCard({ label, value }: { label: string; value: number | string }) {
  return (
    <Card className="p-3">
      <p
        className="text-3xl font-black text-(--accent) leading-none tabular-nums"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        {value}
      </p>
      <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-(--muted) mt-1">
        {label}
      </p>
    </Card>
  )
}

function OneRMCalculator({ unit }: { unit: string }) {
  const [weight, setWeight] = useState('100')
  const [reps, setReps] = useState('5')

  const e1rm = calcE1RM(parseFloat(weight) || 0, parseInt(reps, 10) || 0)

  return (
    <Card>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-[11px] uppercase tracking-wider text-(--muted) font-semibold">
            Weight ({unit})
          </label>
          <Input type="number" value={weight} onChange={(e) => setWeight(e.target.value)} className="mt-1" />
        </div>
        <div>
          <label className="text-[11px] uppercase tracking-wider text-(--muted) font-semibold">
            Reps
          </label>
          <Input type="number" value={reps} onChange={(e) => setReps(e.target.value)} className="mt-1" />
        </div>
      </div>
      <div className="mt-3 pt-3 border-t border-(--border) flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs text-(--muted) font-semibold uppercase tracking-wider">
          <Trophy size={14} className="text-(--accent)" /> Estimated 1RM
        </span>
        <span className="text-xl font-bold font-mono text-(--accent)">
          {e1rm} {unit}
        </span>
      </div>
    </Card>
  )
}
