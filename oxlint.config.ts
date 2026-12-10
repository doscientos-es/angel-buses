import { createFeatureLayersConfig } from '@doscientos/configs/architecture'
import { reactViteDoscientosUiConfig } from '@doscientos/configs/oxlint/react-vite-doscientos-ui'

export default {
  extends:[reactViteDoscientosUiConfig,createFeatureLayersConfig()],
  ignorePatterns:['src/routeTree.gen.ts','dist-offline','.output','demo'],
  rules:{'react/only-export-components':'off'},
}
