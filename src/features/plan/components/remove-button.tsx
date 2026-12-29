import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { ConfirmSheet } from '@/shared/components/confirm-sheet'
import { addMonths, today, toMonth } from '@/shared/lib/dates'
import { usePlanMutation } from '../hooks/use-plan'
import { isRecent, nameMonth } from '../lib/schedule'
import { deletePlanItem, endAnnualGoal, setLastMonth, type PlanItemKind, type Schedule } from '../services/plan.service'

interface RemoveButtonProps {
  kind: PlanItemKind
  id: string
  schedule: Schedule
  /** `presupuesto`, `meta`. */
  noun: string
  /** Of what, when there are several. */
  name?: string
  doneTo: string
}

/**
 * Deletes what hasn't counted in a past month and ends the rest. A goal still asks for this month's
 * contribution; the others stop counting this very month.
 */
export function RemoveButton({ kind, id, schedule, noun, name, doneTo }: RemoveButtonProps) {
  const navigate = useNavigate()
  const [isOpen, setIsOpen] = useState(false)
  const deletes = isRecent(schedule)
  const now = toMonth(today())
  const { mutate, isPending, error, reset } = usePlanMutation(
    () => {
      if (deletes) return deletePlanItem(kind, id)
      return kind === 'annualgoals' ? endAnnualGoal(id) : setLastMonth(kind, id, addMonths(now, -1))
    },
    () => navigate(doneTo, { replace: true }),
  )
  const verb = deletes ? 'Eliminar' : 'Terminar'
  const stopsIn = nameMonth(kind === 'annualgoals' ? addMonths(now, 1) : now).toLowerCase()

  return (
    <>
      <Button size="lg" className="w-full text-base" onClick={() => setIsOpen(true)}>
        {verb} {noun}
      </Button>
      <ConfirmSheet
        title={`¿${verb} ${noun}${name ? ` de ${name}` : ''}?`}
        description={
          deletes
            ? 'Desaparece de tu plan. Lo que ya gastaste o apartaste no cambia.'
            : `Deja de contar en tu plan desde ${stopsIn}. Los meses anteriores no cambian.`
        }
        confirmLabel={verb}
        open={isOpen}
        onClose={() => {
          setIsOpen(false)
          reset()
        }}
        onConfirm={() => mutate()}
        isPending={isPending}
        error={error}
      />
    </>
  )
}
