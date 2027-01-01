import { format } from 'date-fns'
import type { WorkoutSummaryData } from '../types'

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}

function drawChamferRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  chamfer = 24,
) {
  ctx.beginPath()
  ctx.moveTo(x + chamfer, y)
  ctx.lineTo(x + w, y)
  ctx.lineTo(x + w, y + h)
  ctx.lineTo(x, y + h)
  ctx.lineTo(x, y + chamfer)
  ctx.closePath()
}

export async function renderWorkoutShareCard(summary: WorkoutSummaryData): Promise<Blob> {
  const width = 1080
  const height = 1350
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context unavailable')

  // Background
  ctx.fillStyle = '#131415'
  ctx.fillRect(0, 0, width, height)

  // Subtle industrial grid
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)'
  ctx.lineWidth = 1
  for (let gx = 0; gx < width; gx += 60) {
    ctx.beginPath()
    ctx.moveTo(gx, 0)
    ctx.lineTo(gx, height)
    ctx.stroke()
  }
  for (let gy = 0; gy < height; gy += 60) {
    ctx.beginPath()
    ctx.moveTo(0, gy)
    ctx.lineTo(width, gy)
    ctx.stroke()
  }

  // Outer chamfered card
  const pad = 64
  const cardW = width - pad * 2
  const cardH = height - pad * 2
  drawChamferRect(ctx, pad, pad, cardW, cardH, 36)
  ctx.fillStyle = '#1b1c1e'
  ctx.fill()
  ctx.strokeStyle = '#2d3035'
  ctx.lineWidth = 2
  ctx.stroke()

  // Top Safety Orange accent bar
  ctx.fillStyle = '#f15a29'
  ctx.fillRect(pad + 36, pad, cardW - 36, 6)

  // Eyebrow
  ctx.fillStyle = '#f15a29'
  ctx.font = '700 22px "JetBrains Mono", monospace'
  ctx.fillText(
    `ATLASLYFT // SESSION #${String(summary.totalWorkoutsCompleted).padStart(3, '0')}`,
    pad + 48,
    pad + 68,
  )

  // Date on top right
  ctx.fillStyle = '#8b9098'
  ctx.textAlign = 'right'
  ctx.font = '600 20px "JetBrains Mono", monospace'
  ctx.fillText(format(summary.finishedAt, 'EEE, MMM d · yyyy').toUpperCase(), width - pad - 48, pad + 68)
  ctx.textAlign = 'left'

  // Workout Title
  ctx.fillStyle = '#f3f4f6'
  ctx.font = '900 58px "Oxanium", "Chakra Petch", sans-serif'
  const title = summary.workoutName.toUpperCase().slice(0, 26)
  ctx.fillText(title, pad + 48, pad + 144)

  // Streak badge line
  ctx.fillStyle = '#9ca3af'
  ctx.font = '600 22px "JetBrains Mono", monospace'
  const streakText =
    summary.weeklyStreak > 0
      ? `${summary.weeklyStreak}W STREAK  ·  ${summary.workoutsThisWeek} THIS WEEK`
      : `${summary.workoutsThisWeek} WORKOUT${summary.workoutsThisWeek === 1 ? '' : 'S'} THIS WEEK`
  ctx.fillText(streakText, pad + 48, pad + 190)

  // 2x2 Stat Boxes
  const boxGap = 24
  const boxW = (cardW - 96 - boxGap) / 2
  const boxH = 160
  const gridY = pad + 240

  const volStr = `${Math.round(summary.totalVolume).toLocaleString()} ${summary.unit}`
  const stats = [
    { label: 'VOLUME MOVED', value: volStr },
    { label: 'DURATION', value: formatDuration(summary.durationMinutes) },
    { label: 'SETS // REPS', value: `${summary.completedSets} SETS · ${summary.totalReps} REPS` },
    {
      label: 'PERSONAL RECORDS',
      value: summary.prs.length > 0 ? `${summary.prs.length} NEW PR${summary.prs.length > 1 ? 'S' : ''}` : '0 PRs',
      accent: summary.prs.length > 0,
    },
  ]

  stats.forEach((st, idx) => {
    const col = idx % 2
    const row = Math.floor(idx / 2)
    const bx = pad + 48 + col * (boxW + boxGap)
    const by = gridY + row * (boxH + boxGap)

    ctx.fillStyle = '#222426'
    ctx.fillRect(bx, by, boxW, boxH)
    ctx.strokeStyle = st.accent ? '#f15a29' : '#2f3237'
    ctx.lineWidth = 2
    ctx.strokeRect(bx, by, boxW, boxH)

    ctx.fillStyle = st.accent ? '#f15a29' : '#8b9098'
    ctx.font = '700 20px "JetBrains Mono", monospace'
    ctx.fillText(st.label, bx + 28, by + 48)

    ctx.fillStyle = st.accent ? '#f15a29' : '#f3f4f6'
    ctx.font = '800 38px "JetBrains Mono", monospace'
    ctx.fillText(st.value, bx + 28, by + 112)
  })

  // Top Set / PR Highlights
  let cursorY = gridY + boxH * 2 + boxGap + 56

  if (summary.topSet) {
    ctx.fillStyle = '#8b9098'
    ctx.font = '700 20px "JetBrains Mono", monospace'
    ctx.fillText('TOP SET', pad + 48, cursorY)

    cursorY += 18
    ctx.fillStyle = '#222426'
    ctx.fillRect(pad + 48, cursorY, cardW - 96, 86)
    ctx.strokeStyle = '#2f3237'
    ctx.strokeRect(pad + 48, cursorY, cardW - 96, 86)

    ctx.fillStyle = '#f3f4f6'
    ctx.font = '700 26px "Chakra Petch", sans-serif'
    ctx.fillText(summary.topSet.exerciseName, pad + 72, cursorY + 52)

    ctx.fillStyle = '#f15a29'
    ctx.textAlign = 'right'
    ctx.font = '700 26px "JetBrains Mono", monospace'
    const topStr = summary.topSet.isBodyweight
      ? `${summary.topSet.reps} REPS`
      : `${summary.topSet.weight} ${summary.unit} × ${summary.topSet.reps}`
    ctx.fillText(topStr, width - pad - 72, cursorY + 52)
    ctx.textAlign = 'left'

    cursorY += 130
  }

  // Muscle Focus Bars (top 4)
  if (summary.musclesFocused.length > 0) {
    ctx.fillStyle = '#8b9098'
    ctx.font = '700 20px "JetBrains Mono", monospace'
    ctx.fillText('MUSCLE FOCUS', pad + 48, cursorY)
    cursorY += 28

    const topMuscles = summary.musclesFocused.slice(0, 4)
    for (const m of topMuscles) {
      ctx.fillStyle = '#f3f4f6'
      ctx.font = '600 24px "Chakra Petch", sans-serif'
      ctx.fillText(m.label.toUpperCase(), pad + 48, cursorY + 24)

      ctx.fillStyle = '#9ca3af'
      ctx.textAlign = 'right'
      ctx.font = '600 22px "JetBrains Mono", monospace'
      ctx.fillText(`${m.sets} SETS (${m.percentage}%)`, width - pad - 48, cursorY + 24)
      ctx.textAlign = 'left'

      const barY = cursorY + 38
      const barW = cardW - 96
      ctx.fillStyle = '#131415'
      ctx.fillRect(pad + 48, barY, barW, 12)
      ctx.fillStyle = '#f15a29'
      ctx.fillRect(pad + 48, barY, Math.max(24, (barW * m.percentage) / 100), 12)

      cursorY += 74
    }
  }

  // Footer watermark
  ctx.fillStyle = '#6b7280'
  ctx.font = '600 20px "JetBrains Mono", monospace'
  ctx.fillText('OFFLINE-FIRST STRENGTH TELEMETRY', pad + 48, height - pad - 42)
  ctx.textAlign = 'right'
  ctx.fillStyle = '#f15a29'
  ctx.fillText('ATLASLYFT', width - pad - 48, height - pad - 42)

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('Failed to render share card'))
    }, 'image/png')
  })
}

export async function shareOrDownloadWorkoutCard(
  summary: WorkoutSummaryData,
): Promise<'shared' | 'downloaded'> {
  const blob = await renderWorkoutShareCard(summary)
  const filename = `atlaslyft-${format(summary.finishedAt, 'yyyy-MM-dd')}.png`
  const file = new File([blob], filename, { type: 'image/png' })

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    await navigator.share({
      title: `${summary.workoutName} — Atlaslyft`,
      files: [file],
    })
    return 'shared'
  }

  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
  return 'downloaded'
}
