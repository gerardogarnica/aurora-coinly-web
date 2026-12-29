import { OptionList } from '@/components/ui/option-list'
import { NamedIcon } from '@/shared/components/named-icon'
import { getDefaultAppearance } from '../constants/appearance'
import { PURPOSE_LABEL } from '../constants/labels'
import type { SavingsPurpose } from '../services/wallets.service'

const HINT: Record<SavingsPurpose, string> = {
  EmergencyFund: 'Para un imprevisto, como quedarte sin trabajo',
  OccasionalExpenses: 'Matrícula, seguros y otras metas del año',
  SpecificGoal: 'Algo con nombre, como un viaje',
  LongTerm: 'Jubilación o inversiones',
  General: 'Sin un destino todavía',
}

interface PurposeFieldProps {
  value: SavingsPurpose | null
  onChange: (value: SavingsPurpose) => void
  error?: string
}

export function PurposeField({ value, onChange, error }: PurposeFieldProps) {
  return (
    <OptionList
      label="¿Para qué ahorras?"
      value={value}
      onChange={onChange}
      error={error}
      options={(Object.keys(HINT) as SavingsPurpose[]).map((purpose) => ({
        value: purpose,
        title: PURPOSE_LABEL[purpose],
        description: HINT[purpose],
        leading: (
          <span className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-borde bg-papel">
            <NamedIcon name={getDefaultAppearance(true, purpose).icon} size={19} />
          </span>
        ),
      }))}
    />
  )
}
