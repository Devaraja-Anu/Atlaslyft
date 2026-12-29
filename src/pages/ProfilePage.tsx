import { useRef } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Database, Download, Trash2, Upload } from 'lucide-react'
import { db, getSettings, updateSettings } from '../db/db'
import { clearWorkoutHistory, seedSampleHistory } from '../db/seedHistory'
import { exportCSV, exportJSON, importJSON } from '../lib/export'
import { useToast } from '../hooks/useToast'
import { Btn, Card, CrosshairDivider, SectionLabel, TelemetryHeader } from '../components/ui'
import type { WeightUnit } from '../types'

export default function ProfilePage() {
  const toast = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const settings = useLiveQuery(() => getSettings(), [])
  const exerciseCount = useLiveQuery(() => db.exercises.count(), []) ?? 0

  const unit = settings?.unit ?? 'kg'
  const rest = settings?.defaultRestSeconds ?? 90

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
        eyebrow="ATLASLYFT / CONFIGURATION"
        rightTag="CFG // LOCAL"
        title="Profile"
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
        <SectionLabel>Backup & Data</SectionLabel>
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
              <Trash2 size={14} /> Clear History
            </Btn>
          </div>
        </Card>
      </div>
    </div>
  )
}
