import { ChevronDown, ListFilter, List, NotebookPen, Plus } from 'lucide-react'
import { Choices, useDropdown } from './Dropdown'
import { boardRows, counted, timed, type Activity } from '../model.ts'
import { Badge, pictures, useLife } from './common'

type Props = { item?: Activity; counter?: boolean; slim?: boolean }

export function ActivityPicker({ item, counter = false, slim = false }: Props) {
  const { user, plan, act, play, open, busy } = useLife()
  const menu = useDropdown()
  const Icon = item ? pictures[item.icon] : Plus
  const label = counter ? 'בחירת פעילות למונה' : 'בחירת פעילות לסטופר'
  const add = () => open({ kind: 'activity', tracking: counter ? 'count' : 'timer' })

  const scoped = menu.shown && !counter && plan && !user.timer ? boardRows(user, plan) : []
  const list = scoped.some((a) => !a.archived && timed(a)) ? scoped : user.activities
  const items = menu.shown ? list.filter((a) => !a.archived && (counter ? counted(a) : timed(a))) : []
  const choose = (activity: Activity) => {
    menu.close()
    if (item?.id === activity.id) return
    if (!counter && user.timer) return play(activity.id)
    act({ op: counter ? 'counter' : 'select', id: activity.id })
  }
  const directAdd = counter && !item
  return (
    <>
      <button
        type="button"
        className={slim ? 'mini-pick' : 'choose'}
        aria-label={counter ? label : label + ', ' + (item?.name || '')}
        {...(directAdd ? { onClick: add } : menu.trigger)}
      >
        <Icon size={counter ? 16 : 17} />
        <span>
          {!counter && user.timer?.rest ? 'הפסקה' : item?.name || (counter ? 'הוספת פעילות' : 'בחירת פעילות')}
        </span>
        {!counter && !!user.others?.length && <bdi>+{user.others.length}</bdi>}
        <ChevronDown size={slim ? 14 : 16} />
      </button>
      {menu.panel(
        label,
        <>
          <Choices
            searchLabel="חיפוש פעילות"
            disabled={busy}
            empty="לא נמצאה פעילות"
            items={items.map((a) => ({
              id: a.id,
              name: a.name,
              selected: a.id === item?.id,
              icon: <Badge item={a} />,
              meta: !counter && user.others?.some((t) => t.id === a.id) && 'במדידה',
              pick: () => choose(a),
            }))}
          />
          <button
            type="button"
            className="picker-footer"
            onClick={() => {
              menu.close()
              add()
            }}
          >
            <Plus size={18} />
            {counter ? 'הוספת מונה' : 'הוספת פעילות'}
          </button>
        </>,
        'activity-popup',
      )}
    </>
  )
}

export function ActivityFilter({
  value,
  change,
  journal = false,
}: {
  value: string
  change: (id: string) => void
  journal?: boolean
}) {
  const { user } = useLife()
  const menu = useDropdown()
  const label = journal ? 'סינון לפי פעילות' : 'סינון פעילות'
  const all = 'כל הפעילויות'
  const general = 'הערות כלליות'
  const selected = value === 'general' ? general : user.activities.find((a) => a.id === value)?.name || all
  return (
    <>
      <button
        type="button"
        className={'activity-filter' + (journal ? ' journal-filter' : '')}
        aria-label={label}
        aria-description={selected}
        title={selected}
        {...menu.trigger}
      >
        <ListFilter size={19} />
        <span>{selected}</span>
        <ChevronDown size={16} />
      </button>
      {menu.shown &&
        menu.panel(
          label,
          <Choices
            searchLabel="חיפוש פעילות"
            items={[
              { id: '', name: all, icon: <List size={18} /> },
              ...(journal && user.notes?.length
                ? [{ id: 'general', name: general, icon: <NotebookPen size={18} /> }]
                : []),
              ...user.activities.map((a) => ({
                id: a.id,
                name: a.name,
                icon: <Badge item={a} />,
                meta: a.archived && 'ארכיון',
              })),
            ].map((a) => ({
              ...a,
              selected: value === a.id,
              pick: () => {
                menu.close()
                change(a.id)
              },
            }))}
          />,
          'filter-popup',
        )}
    </>
  )
}
