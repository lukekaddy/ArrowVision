import { PrototypeProvider } from '@/hooks/use-prototype'
import { Harness } from '@/components/harness'

export default function Home() {
  return (
    <PrototypeProvider>
      <Harness />
    </PrototypeProvider>
  )
}
