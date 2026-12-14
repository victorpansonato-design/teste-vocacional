import { copyFile } from 'node:fs/promises'
// Lia.html is the separate 3D study from the previous build.
await copyFile('dist/index.html', 'Altitude.html')
