/**
 * Root Application Component: providers and the router.
 */

import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router-dom'
import { Provider } from '@/shared/components/ui/provider'
import { DemoBanner } from '@/shared/components/demo-banner'
import { queryClient } from '@/api/query-client'
import { router } from '@/router'

// Initialize API client
import '@/api/client'

export function App() {
  return (
    <Provider>
      <QueryClientProvider client={queryClient}>
        <DemoBanner />
        <RouterProvider router={router} />
      </QueryClientProvider>
    </Provider>
  )
}
