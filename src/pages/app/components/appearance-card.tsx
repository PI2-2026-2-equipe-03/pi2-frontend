import { type LucideIcon, Monitor, Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

const OPTIONS: readonly { value: string; label: string; icon: LucideIcon }[] = [
  { value: 'light', label: 'Claro', icon: Sun },
  { value: 'dark', label: 'Escuro', icon: Moon },
  { value: 'system', label: 'Sistema', icon: Monitor },
]

// second path to the theme (RNF-01): the header toggle only flips light/dark,
// this one also offers "follow the device". it does not depend on /me, so it
// never needs a skeleton
export function AppearanceCard() {
  const { theme, setTheme } = useTheme()

  return (
    <Card className="gap-3 p-5 md:p-6">
      <h2
        id="perfil-aparencia"
        className="text-muted-foreground text-sm font-medium"
      >
        Aparência
      </h2>
      <div
        role="group"
        aria-labelledby="perfil-aparencia"
        className="grid grid-cols-3 gap-2"
      >
        {OPTIONS.map(({ value, label, icon: Icon }) => (
          <Button
            key={value}
            type="button"
            variant={theme === value ? 'default' : 'outline'}
            aria-pressed={theme === value}
            onClick={() => setTheme(value)}
            className="px-2"
          >
            <Icon aria-hidden />
            {label}
          </Button>
        ))}
      </div>
    </Card>
  )
}
