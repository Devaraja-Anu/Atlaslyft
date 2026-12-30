import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Route, Routes, useNavigate } from 'react-router-dom'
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
import {
  ArrowLeft,
  ChevronRight,
  Database,
  Download,
  Sliders,
  TrendingUp,
  Trophy,
  Upload,
  User,
  X,
} from 'lucide-react'
import {
  calcE1RM,
  calcSetVolume,
  db,
  getExerciseHistory,
  getSettings,
  updateSettings,
} from '../db/db'
import { clearWorkoutHistory, seedSampleHistory } from '../db/seedHistory'
import { exportCSV, exportJSON, importJSON } from '../lib/export'
import { useToast } from '../hooks/useToast'
import { Btn, Card, CrosshairDivider, Input, SectionLabel, TelemetryHeader } from '../components/ui'
import type { WeightUnit } from '../types'

export default function ProfilePage() {
  return (
    <Routes>
      <Route index element={<ProfileHub />} />
      <Route path="stats" element={<StatsView />} />
      <Route path="preferences" element={<PreferencesView />} />
      <Route path="data" element={<DataView />} />
    </Routes>
  )
}

function ProfileHub() {
  const navigate = useNavigate()
  const settings = useLiveQuery(() => getSettings(), [])
  const unit = settings?.unit ?? 'kg'

  const workouts =
    useLiveQuery(() => db.workouts.where('status').equals('completed').toArray(), []) ?? []
  const setsQuery = useLiveQuery(() => db.sets.toArray(), [])
  const completedSets = useMemo(
    () => (setsQuery ?? []).filter((s) => s.completed),
    [setsQuery],
  )
  const totalVol = useMemo(
    () => completedSets.reduce((acc, s) => acc + calcSetVolume(s), 0),
    [completedSets],
  )

  return (
    <div className="min-h-dvh pb-28">
      <TelemetryHeader
        eyebrow="ATLASLYFT / OPERATOR"
        rightTag="SYS // LOCAL"
        title="Profile"
        subtitle={`UNIT ${unit.toUpperCase()} · REST ${settings?.defaultRestSeconds ?? 90}S`}
      />

      <div className="px-4 pt-4 max-w-2xl mx-auto">
        <div className="grid grid-cols-3 gap-2">
          <StatCard label="Workouts" value={workouts.length} />
          <StatCard label="Sets Done" value={completedSets.length} />
          <StatCard label={`Vol (${unit})`} value={`${(totalVol / 1000).toFixed(1)}k`} />
        </div>

        <CrosshairDivider className="mt-5" />
        <SectionLabel>Modules</SectionLabel>

        <div className="flex flex-col gap-2.5">
          <HubButton
            icon={<TrendingUp size={18} />}
            title="Stats & Progress"
            subtitle="1RM trends, exercise charts & calculator"
            onClick={() => navigate('/profile/stats')}
          />
          <HubButton
            icon={<User size={18} />}
            title="Personal Info & Preferences"
            subtitle={`Weight unit (${unit.toUpperCase()}), default rest timer & local profile`}
            onClick={() => navigate('/profile/preferences')}
          />
          <HubButton
            icon={<Database size={18} />}
            title="Data & Backup"
            subtitle="JSON/CSV export, restore & sample data"
            onClick={() => navigate('/profile/data')}
          />
        </div>
      </div>
    </div>
  )
}

function HubButton({
  icon,
  title,
  subtitle,
  onClick,
}: {
  icon: ReactNode
  title: string
  subtitle: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left cursor-pointer group"
    >
      <Card className="flex items-center justify-between gap-3 transition-colors group-hover:border-(--accent)/60">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2.5 bg-(--surface2) border border-(--border) text-(--accent) shrink-0">
            {icon}
          </div>
          <div className="min-w-0">
            <p className="font-bold text-sm uppercase tracking-wide text-(--text) truncate">
              {title}
            </p>
            <p className="font-mono text-[11px] text-(--muted) truncate mt-0.5">
              {subtitle}
            </p>
          </div>
        </div>
        <ChevronRight
          size={18}
          className="text-(--muted) group-hover:text-(--accent) shrink-0 transition-colors"
        />
      </Card>
    </button>
  )
}

function BackButton() {
  const navigate = useNavigate()
  return (
    <Btn variant="ghost" size="sm" onClick={() => navigate('/profile')}>
      <ArrowLeft size={14} /> Profile
    </Btn>
  )
}

function StatsView() {
  const settings = useLiveQuery(() => getSettings(), [])
  const unit = settings?.unit ?? 'kg'

  const exercises = useLiveQuery(() => db.exercises.orderBy('name').toArray(), []) ?? []
  const workouts =
    useLiveQuery(() => db.workouts.where('status').equals('completed').toArray(), []) ?? []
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
        title="Stats"
        rightSlot={<BackButton />}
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

function PreferencesView() {
  const settings = useLiveQuery(() => getSettings(), [])
  const exerciseCount = useLiveQuery(() => db.exercises.count(), []) ?? 0
  const routineCount = useLiveQuery(() => db.routines.count(), []) ?? 0

  const unit = settings?.unit ?? 'kg'
  const rest = settings?.defaultRestSeconds ?? 90

  return (
    <div className="min-h-dvh pb-28">
      <TelemetryHeader
        eyebrow="ATLASLYFT / CONFIGURATION"
        rightTag="CFG // LOCAL"
        title="Preferences"
        rightSlot={<BackButton />}
      />

      <div className="px-4 pt-2 max-w-2xl mx-auto">
        <SectionLabel>Training Preferences</SectionLabel>
        <Card className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">Weight Unit</p>
              <p className="text-xs text-(--muted)">Used across workouts, history & charts</p>
            </div>
            <div className="flex gap-1 bg-(--surface2) border border-(--border) p-1 rounded-xs">
              {(['kg', 'lbs'] as WeightUnit[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => void updateSettings({ unit: u })}
                  className={`px-3 py-1 rounded-xs font-mono text-xs font-bold uppercase cursor-pointer ${
                    unit === u ? 'bg-(--accent) text-[#131415]' : 'text-(--muted)'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">Default Rest Timer</p>
              <p className="text-xs text-(--muted)">Can be overridden per exercise</p>
            </div>
            <select
              value={rest}
              onChange={(e) => void updateSettings({ defaultRestSeconds: Number(e.target.value) })}
              className="bg-(--surface2) border border-(--border) rounded-xs px-3 py-1.5 text-sm font-mono tabular-nums"
            >
              {[45, 60, 90, 120, 150, 180].map((sec) => (
                <option key={sec} value={sec}>
                  {sec}s
                </option>
              ))}
            </select>
          </div>
        </Card>

        <CrosshairDivider className="mt-5" />
        <SectionLabel>Local Profile</SectionLabel>
        <Card className="flex items-center gap-3">
          <div className="p-2.5 bg-(--surface2) border border-(--border) text-(--accent) shrink-0">
            <Sliders size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold uppercase tracking-wide text-(--text)">
              Offline Device Storage
            </p>
            <p className="font-mono text-[11px] text-(--muted) mt-0.5">
              {exerciseCount} EXERCISES · {routineCount} ROUTINES · INDEXEDDB
            </p>
          </div>
        </Card>
      </div>
    </div>
  )
}

function DataView() {
  const toast = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const exerciseCount = useLiveQuery(() => db.exercises.count(), []) ?? 0

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const res = await importJSON(file)
      toast(`Restored ${res.workouts} workouts (${res.sets} sets)`)
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to restore JSON')
    }
  }

  return (
    <div className="min-h-dvh pb-28">
      <TelemetryHeader
        eyebrow="ATLASLYFT / STORAGE"
        rightTag="DB // LOCAL"
        title="Data & Backup"
        rightSlot={<BackButton />}
      />

      <div className="px-4 pt-2 max-w-2xl mx-auto">
        <SectionLabel>Backup & Restore</SectionLabel>
        <Card className="flex flex-col gap-3">
          <p className="text-xs text-(--muted)">
            All data is stored locally in IndexedDB ({exerciseCount} exercises loaded).
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Btn variant="primary" onClick={() => void exportJSON().then(() => toast('JSON saved'))}>
              <Download size={15} /> Export JSON
            </Btn>
            <Btn variant="secondary" onClick={() => fileRef.current?.click()}>
              <Upload size={15} /> Restore JSON
            </Btn>
          </div>
          <Btn variant="ghost" onClick={() => void exportCSV().then(() => toast('CSV exported'))}>
            <Download size={15} /> Export Sets CSV
          </Btn>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleRestore}
          />
        </Card>

        <CrosshairDivider className="mt-5" />
        <SectionLabel>Sample Data</SectionLabel>
        <Card className="flex flex-col gap-3">
          <p className="text-xs text-(--muted)">
            Populate 9 completed workouts over 3 weeks to preview History, Previous sets, and Progress charts.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Btn
              variant="secondary"
              onClick={() =>
                void seedSampleHistory().then((res) =>
                  toast(`Seeded ${res.workouts} workouts (${res.sets} sets)`),
                )
              }
            >
              <Database size={14} /> Load Sample Data
            </Btn>
            <Btn
              variant="danger"
              onClick={() => void clearWorkoutHistory().then(() => toast('Workout history cleared'))}
            >
              <X size={14} /> Clear History
            </Btn>
          </div>
        </Card>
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
