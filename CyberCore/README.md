# CyberCore

This folder hosts the integration entrypoint between the standalone **CyberCore** autonomous agent system and the **Aethroxis** shell.

## Files

- `index.ts` — Mode switcher definitions (`Aethroxis` and `CyberCore`), persistence key (`dsh.active.system.mode`), `connectCyberCore()` adapter hook, and `pushCyberCoreNotification()` helper.

## Connecting the Standalone CyberCore Project

When the separate CyberCore runtime is mounted inside this workspace, call:

```ts
import { connectCyberCore, pushCyberCoreNotification } from './CyberCore/index.ts'

const disconnect = connectCyberCore({
  onActivate() {
    // Show or activate CyberCore autonomous agent view
  },
  onDeactivate() {
    // Return control to Aethroxis coding agent
  },
})

pushCyberCoreNotification({
  id: 'task-1',
  title: 'CyberCore',
  message: 'Background task completed.',
  timestamp: Date.now(),
})
```
