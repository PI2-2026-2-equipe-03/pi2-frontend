import { Loader2, LogOut } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useSignOut } from '@/lib/auth/session'

// lives outside the /me branch of the page on purpose: a failed /me must never
// leave someone stuck in the session. no confirmation dialog, ending a session
// destroys nothing
export function SignOutCard() {
  const signOut = useSignOut()
  const [isSigningOut, setIsSigningOut] = useState(false)

  async function handleClick() {
    setIsSigningOut(true)
    try {
      await signOut()
    } finally {
      // on success the page unmounts; on failure the button must come back
      setIsSigningOut(false)
    }
  }

  return (
    <Card className="gap-3 p-5 md:p-6">
      <h2 className="text-muted-foreground text-sm font-medium">Sessão</h2>
      <Button
        type="button"
        variant="destructive"
        disabled={isSigningOut}
        aria-busy={isSigningOut}
        onClick={() => void handleClick()}
        className="w-full sm:w-fit"
      >
        {isSigningOut ? <Loader2 className="animate-spin" /> : <LogOut />}
        Sair
      </Button>
    </Card>
  )
}
