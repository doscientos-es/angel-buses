import { createFileRoute } from '@tanstack/react-router'

import { ResourcesPage } from '@/features/operations'

export const Route = createFileRoute('/recursos')({ component: ResourcesPage })
