/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { spawn } from 'node:child_process';
import * as os from 'node:os';
import { debugLogger } from '@google/gemini-cli-core';

export class SystemNotification {
  static show(title: string, message: string) {
    debugLogger.log(`[SystemNotification] Showing notification: ${title} - ${message}`);
    const platform = os.platform();
    
    if (platform === 'darwin') {
      // Escape quotes for AppleScript
      const escapedTitle = title.replace(/"/g, '\\"');
      const escapedMessage = message.replace(/"/g, '\\"');
      
      const script = `display notification "${escapedMessage}" with title "${escapedTitle}"`;
      
      try {
        const child = spawn('osascript', ['-e', script], {
          stdio: 'ignore',
          detached: true,
        });
        child.unref();
      } catch (error) {
        debugLogger.error('Failed to show macOS notification', error);
      }
    }
    // TODO: Add implementations for Linux (notify-send) and Windows (PowerShell/Toast)
  }
}

