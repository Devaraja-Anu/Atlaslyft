import { useRef } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Download, Upload } from 'lucide-react'
import { db, getSettings, updateSettings } from '../db/db'
import { exportCSV, exportJSON, importJSON } from '../lib/export'
import { useToast } from '../hooks/useToast'
import { Btn, Card, SectionLabel } from '../components/ui'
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
      <div className="sticky top-0 z-20 bg-[--bg]/90 backdrop-blur-xl border-b border-[--border] px-4 pt-4 pb-3">
        <h1
          className="text-4xl font-black uppercase tracking-widest leading-none"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Profile
        </h1>
      </div>

      <div className="px-4 pt-2 max-w-2xl mx-auto">
        <SectionLabel>Training Preferences</SectionLabel>
        <Card className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">Weight Unit</p>
              <p className="text-xs text-[--muted]">Used across workouts, history & charts</p>
            </div>
            <div className="flex gap-1 bg-[--surface2] p-1 rounded-xl">
              {(['kg', 'lbs'] as WeightUnit[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => void updateSettings({ unit: u })}
                  className={`px-3 py-1 rounded-lg text-xs font-bold uppercase cursor-pointer ${
                    unit === u ? 'bg-[--accent] text-[#080810]' : 'text-[--muted]'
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
              <p className="text-xs text-[--muted]">Can be overridden per exercise</p>
            </div>
            <select
              value={rest}
              onChange={(e) => void updateSettings({ defaultRestSeconds: Number(e.target.value) })}
              className="bg-[--surface2] border border-[--border] rounded-xl px-3 py-1.5 text-sm font-mono"
            >
              {[45, 60, 90, 120, 150, 180].map((sec) => (
                <option key={sec} value={sec}>
                  {sec}s
                </option>
              ))}
            </select>
          </div>
        </Card>

        <SectionLabel>Backup & Data</SectionLabel>
        <Card className="flex flex-col gap-3">
          <p className="text-xs text-[--muted]">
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
      </div>
    </div>
  )
}
