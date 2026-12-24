import { useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronsLeft,
  Layers3,
  LockKeyhole,
  Plus,
  Sparkles,
  Star,
  Trophy,
  X,
} from 'lucide-react'
import {
  allDays,
  flowOn,
  matchRow,
  planKeys,
  tableRows,
  tableWorld,
  tableName,
  type BoardKey,
  type Difficulty,
  isPlan,
  shortDays,
  weekdays,
  weeklyTarget,
  type Activity,
} from '../model.ts'
import { Choices, useDropdown } from './Dropdown'
import { GalleryBar, LibraryActions, LevelChoice } from './Library'
import { Dialog, LeaveButton, useLife } from './common'
import { Medal, WorldArt, worlds } from './PlanWorld'
import { feedback, prepareFeedback } from './feedback'
import { tint } from './achievementData'

export function PlanLink() {
  const { open } = useLife()
  return (
    <LeaveButton className="plan-link" onClick={() => open({ kind: 'plans' })}>
      <Layers3 size={19} />
      תבניות מעקב
      <ChevronLeft size={16} />
    </LeaveButton>
  )
}

export function PlanGallery() {
  const { user, today, open, plan, showPlan, previewPlan, savedBoards: saved } = useLife()
  const [difficulty, change] = useState<Difficulty>('classic')
  const keys: BoardKey[] = [...(Object.keys(user.books || {}) as BoardKey[]), ...planKeys]
  return (
    <Dialog title="תבניות מעקב" close={() => open(null)}>
      <div className="plan-gallery">
        <GalleryBar />
        {!!saved.length && (
          <div className="plan-library">
            <h3>הטבלאות שלי</h3>
            <div>
              <button aria-pressed={!plan} onClick={() => showPlan(null)}>
                כל הפעילויות
              </button>
              {saved.map((key) => (
                <button key={key} aria-pressed={plan === key} onClick={() => showPlan(key)}>
                  {tableName(user, key)}
                </button>
              ))}
            </div>
          </div>
        )}
        <LevelChoice value={difficulty} set={change} />
        <div className="plan-cards">
          {keys.map((key) => {
            const rows = tableRows(user, key, today, difficulty)
            const world = tableWorld(user, key)
            return (
              <div className="card-wrap" key={key}>
                <button
                  className="plan-card"
                  aria-label={'בניית טבלה · ' + tableName(user, key)}
                  onClick={() =>
                    difficulty === 'own' ? open({ kind: 'book', source: key }) : previewPlan(key, difficulty)
                  }
                >
                  <span className="card-illustration">
                    <WorldArt name={world} />
                    <Medal name={world} book={user.books?.[key]} />
                    <span>{rows.length} פעילויות</span>
                  </span>
                  <strong>
                    {tableName(user, key)}
                    <ChevronLeft size={16} />
                  </strong>
                  <small>
                    {rows
                      .slice(0, 3)
                      .map((a) => a.name)
                      .join(' · ')}
                  </small>
                  {!user.prefs?.plainChoices && !user.prefs?.classicView && (
                    <span className="plan-sketch" aria-hidden="true">
                      {flowOn(user.prefs) && (
                        <span className="flow-days">
                          <b>השבוע שלי</b>
                          {shortDays.map((label) => (
                            <em key={label}>{label[0]}</em>
                          ))}
                        </span>
                      )}
                      {rows.slice(0, 3).map((row, i) => (
                        <span key={i}>
                          <b>{row.name}</b>
                          {shortDays.map((_, j) => (
                            <i
                              key={j}
                              data-on={row.days.includes(j) || undefined}
                              style={{ '--dot': tint(row) } as CSSProperties}
                            />
                          ))}
                        </span>
                      ))}
                    </span>
                  )}
                </button>
                <LibraryActions source={key} />
              </div>
            )
          })}
        </div>
      </div>
    </Dialog>
  )
}
export function BoardPicker({ classic = false }: { classic?: boolean }) {
  const { user, plan, savedBoards, showPlan, open } = useLife()
  const menu = useDropdown()
  const gallery = () => open({ kind: 'plans' })
  const pick = (key: BoardKey | null) => {
    menu.close()
    if (plan !== key) showPlan(key)
  }
  const title = plan ? tableName(user, plan) : 'שגרה יומית'
  return (
    <>
      <button
        aria-label={savedBoards.length ? 'החלפת טבלה · ' + title : 'תבניות מעקב'}
        {...(savedBoards.length ? menu.trigger : { onClick: gallery })}
      >
        {classic && plan && <Medal name={tableWorld(user, plan)} book={user.books?.[plan]} />}
        <span className={classic ? 'board-title' : undefined}>{title}</span>
        <ChevronDown size={classic ? 15 : 16} />
      </button>
      {menu.shown &&
        menu.panel(
          'הטבלאות שלי',
          <>
            <Choices
              searchLabel="חיפוש טבלה"
              items={[
                {
                  id: 'all',
                  name: 'כל הפעילויות',
                  icon: <Layers3 size={19} />,
                  selected: !plan,
                  pick: () => pick(null),
                },
                ...savedBoards.map((key) => ({
                  id: key,
                  name: tableName(user, key),
                  icon: <Medal name={tableWorld(user, key)} book={user.books?.[key]} />,
                  selected: plan === key,
                  pick: () => pick(key),
                })),
              ]}
            />
            <button
              className="picker-footer"
              onClick={() => {
                menu.close()
                gallery()
              }}
            >
              <Plus size={18} />
              תבניות מעקב
            </button>
          </>,
          'board-popup',
        )}
    </>
  )
}

export function BoardLabel() {
  const { showPlan } = useLife()
  return (
    <div className="board-label">
      <BoardPicker classic />
      <button onClick={() => showPlan(null)}>
        כל הפעילויות
        <X size={15} />
      </button>
    </div>
  )
}
function trackingLabel(a: Activity) {
  if (a.tracking === 'count') return (a.goal || 1) + ' ' + (a.unit || 'פעמים')
  return a.tracking === 'check' ? 'סימון ביצוע' : 'סטופר'
}
function SparkBurst() {
  return (
    <span aria-hidden="true" className="spark-burst">
      {Array.from({ length: 14 }, (_, i) => (
        <i
          key={i}
          style={{ '--ray': (i * 360) / 14 + 'deg', '--distance': (i % 2 ? 57 : 44) + 'px' } as CSSProperties}
        />
      ))}
    </span>
  )
}
type Props = { template: BoardKey; difficulty?: Difficulty; registered?: boolean; cancel: () => void }
export function PlanWorkshop({ template, registered, cancel, difficulty }: Props) {
  const { user, today, busy, act, open, showPlan } = useLife()
  const entries = tableRows(user, template, today, difficulty)
  const saved = user.boards?.[template]
  const [schedule, setSchedule] = useState(() =>
    entries.map((row) => ({
      on: !saved || (isPlan(template) && !!difficulty && difficulty !== 'classic') || !!saved[row.id],
      days: row.days,
    })),
  )
  const reduced =
    user.prefs?.skipBuild ||
    user.prefs?.motion === 'reduce' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const total = entries.length
  const [step, move] = useState(reduced ? total : 0)
  const [skipped, skip] = useState(false)
  const stage = useRef<HTMLElement>(null)
  const finished = step >= total
  const rows = entries.map((row, i) => {
    const existing = matchRow(user, template, row)
    const { on, days } = schedule[i]
    const item = existing || row
    return { row, existing, item, on, days: existing ? existing.days : days }
  })
  const selected = rows.filter((r) => r.on)
  const kept = selected.filter((r) => r.existing).length
  const adding = selected.length - kept
  const hasExisting = rows.some((r) => r.existing)
  const counts = [
    adding === 1 ? 'פעילות חדשה אחת' : adding > 1 ? adding + ' פעילויות חדשות' : '',
    kept === 1 ? 'פעילות אחת קיימת' : kept > 1 ? kept + ' פעילויות קיימות' : '',
  ]
    .filter(Boolean)
    .join(' · ')
  const title = tableName(user, template)
  const world = tableWorld(user, template)
  const theme = worlds[world]
  useEffect(() => {
    stage.current?.focus({ preventScroll: true })
    if (user.prefs?.tones) prepareFeedback()
  }, [])
  useEffect(() => {
    if (finished) return
    if (reduced) {
      move(total)
      return
    }
    const id = setTimeout(() => move((n) => Math.min(n + 1, total)), step === 0 ? 280 : 550)
    return () => clearTimeout(id)
  }, [step, finished, total, reduced])
  const sounded = useRef(false)
  useEffect(() => {
    if (finished && !sounded.current) {
      sounded.current = true
      if (!skipped && !reduced) feedback(user.prefs)
    }
  }, [finished, skipped, reduced, user.prefs])
  function toggleRow(index: number) {
    setSchedule((prev) => prev.map((v, i) => (index === i ? { ...v, on: !v.on } : v)))
  }
  function toggleDay(index: number, day: number) {
    setSchedule((prev) =>
      prev.map((v, i) => {
        if (i !== index) return v
        if (!v.on) return { ...v, on: true, days: [day] }
        const days = v.days.includes(day) ? v.days.filter((d) => day !== d) : [...v.days, day]
        return days.length ? { on: true, days } : { ...v, on: false }
      }),
    )
  }
  async function save() {
    if (busy || !selected.length) return
    const items = selected.map((r) => ({ icon: r.row.id, days: r.days, existing: r.existing?.id }))
    if (registered || (await act({ op: 'buildPlan', key: template, items, difficulty }, 'הטבלה נשמרה')))
      showPlan(template)
  }
  const status = !step
    ? 'מכינים את השבוע…'
    : finished
      ? registered
        ? 'הטבלה שלך מוכנה'
        : 'התוכנית מוכנה'
      : rows[step - 1].item.name
  return (
    <section
      ref={stage}
      tabIndex={-1}
      aria-label={'בניית תוכנית · ' + title}
      className={
        'panel board plan-workshop' +
        (finished ? ' built' : '') +
        (skipped || reduced ? ' instant-build' : '')
      }
      style={{ '--realm': theme.sky[5], '--glow': theme.sky[2] } as CSSProperties}
    >
      <header className="quest">
        <div className="quest-scene">
          <WorldArt name={world} />
        </div>
        <div className="quest-badge">
          <Medal name={world} book={user.books?.[template]} />
          {finished && <SparkBurst />}
        </div>
        <div className="quest-info">
          <div className="quest-caption">
            <span>{registered ? 'הטבלה הראשונה שלך' : 'בניית תוכנית'}</span>
            {!finished ? (
              <button
                onClick={() => {
                  skip(true)
                  move(total)
                }}
              >
                דילוג
                <ChevronsLeft size={15} />
              </button>
            ) : (
              <span className="quest-reward">
                <Star fill="currentColor" />
                <Star fill="currentColor" />
                <Star fill="currentColor" />
              </span>
            )}
          </div>
          <h2>{title}</h2>
          <div
            className="quest-progress"
            role="progressbar"
            aria-label="בניית הטבלה"
            aria-valuenow={step}
            aria-valuemax={total}
          >
            {entries.map((r, i) => (
              <i className={step > i ? 'charged' : ''} key={r.id} />
            ))}
          </div>
          <div className="quest-count" aria-live="polite">
            <bdi dir="ltr">
              {step} / {total}
            </bdi>
            {finished ? <Trophy size={15} /> : <Sparkles size={15} />}
            <span>{status}</span>
          </div>
        </div>
      </header>
      <div className="build-grid">
        <div className="build-row build-head" aria-hidden="true">
          <strong>פעילות</strong>
          {shortDays.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
        {rows.map(({ row, item, on, existing, days }, i) => {
          const shared = existing && weeklyTarget(user, item, today)
          const fixed = !!existing || !!registered
          return i >= step ? (
            <button
              key={'slot' + i}
              className="build-row empty-slot"
              aria-label={'חשיפת פעילות · ' + item.name}
              onClick={() => move(i + 1)}
            >
              <span>
                <Plus size={15} />
                <i />
              </span>
              {allDays.map((d) => (
                <i key={d} />
              ))}
            </button>
          ) : (
            <div
              key={row.id}
              className={'build-row plan-member' + (on ? '' : ' left-out') + (fixed ? ' linked' : '')}
              style={{ '--tint': 'var(--' + item.color + ',var(--brand))' } as CSSProperties}
            >
              <button
                className="build-name"
                aria-label={item.name}
                aria-pressed={on}
                disabled={busy || registered}
                onClick={() => toggleRow(i)}
              >
                <i>{on ? <Check size={15} strokeWidth={3} /> : <Plus size={15} />}</i>
                <span>
                  <strong>{item.name}</strong>
                  <small>
                    {trackingLabel(item)}
                    {existing && !registered ? ' · קיים' : ''}
                  </small>
                </span>
              </button>
              {item.monthly || shared ? (
                <span className="build-fixed">
                  <LockKeyhole size={12} />
                  {item.monthly ? item.monthly + ' בכל חודש' : shared + ' בשבוע'}
                </span>
              ) : (
                allDays.map((d) => {
                  const active = on && days.includes(d)
                  const style = { '--beat': d * 37 + 'ms' } as CSSProperties
                  return fixed ? (
                    <span
                      className={'plan-day' + (active ? ' scheduled' : '')}
                      key={d}
                      style={style}
                      aria-label={weekdays[d] + (active ? ' מתוכנן' : ' פנוי')}
                    >
                      <i />
                    </span>
                  ) : (
                    <button
                      key={d}
                      className={'plan-day' + (active ? ' scheduled' : '')}
                      aria-pressed={active}
                      aria-label={item.name + ' · יום ' + weekdays[d]}
                      disabled={busy}
                      onClick={() => toggleDay(i, d)}
                      style={style}
                    >
                      <i />
                    </button>
                  )
                })
              )}
            </div>
          )
        })}
      </div>
      <div className="plan-tail">
        {!registered && (
          <p>
            {hasExisting && rows.every((r) => r.existing)
              ? 'בחירת פעילויות לפי השם. הימים והנתונים הקיימים נשמרים.'
              : 'לחיצה על השם לבחירה, על משבצת לשינוי יום.'}
            {hasExisting && !rows.every((r) => r.existing) && ' ימים של פעילויות קיימות נשמרים.'}
          </p>
        )}
        <div className="plan-actions">
          {!finished ? (
            <button className="primary" onClick={() => move((n) => Math.min(total, n + 1))}>
              <Sparkles size={17} />
              חשיפת הפעילות הבאה
            </button>
          ) : (
            <button className="primary" disabled={busy || !selected.length} onClick={save}>
              {registered ? 'מתחילים' : busy ? 'שמירה…' : 'שמירת הטבלה'}
              {!registered && <span aria-hidden="true">{selected.length}</span>}
              <ArrowLeft size={17} />
            </button>
          )}
          {!registered && (
            <button
              className="secondary"
              disabled={busy}
              onClick={() => {
                cancel()
                open({ kind: 'plans' })
              }}
            >
              החלפה
            </button>
          )}
        </div>
        {!registered ? (
          <div className="plan-foot">
            <span>{!selected.length ? 'יש לבחור פעילות אחת לפחות' : counts}</span>
            <button onClick={cancel} disabled={busy}>
              ביטול
            </button>
          </div>
        ) : (
          <button
            className="text-btn center"
            onClick={() => {
              showPlan(template)
              open({ kind: 'welcome' })
            }}
          >
            בחירת סגנון תצוגה
          </button>
        )}
      </div>
    </section>
  )
}
