/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { spawn } from 'node:child_process';
import * as os from 'node:os';
import * as fs from 'node:fs';
import { debugLogger } from '@google/gemini-cli-core';

export class SoundPlayer {
  private static instance: SoundPlayer;

  private constructor() {}

  static getInstance(): SoundPlayer {
    if (!SoundPlayer.instance) {
      SoundPlayer.instance = new SoundPlayer();
    }
    return SoundPlayer.instance;
  }

  async play(sound: string): Promise<void> {
    debugLogger.log(`[SoundPlayer] Requesting to play sound: ${sound}`);
    const platform = os.platform();

    // Resolve presets to system sounds where possible
    let soundPath = sound;
    if (platform === 'darwin') {
      if (sound === 'glass') soundPath = '/System/Library/Sounds/Glass.aiff';
      else if (sound === 'ping') soundPath = '/System/Library/Sounds/Ping.aiff';
      else if (sound === 'basso')
        soundPath = '/System/Library/Sounds/Basso.aiff';
      // If it's not a preset and not a valid file, don't try to play it as a command
      if (!fs.existsSync(soundPath)) {
        debugLogger.warn(`Sound file not found: ${soundPath}`);
        return;
      }
    } else {
      // For other platforms, we strictly require a file path for now if it's not a known preset we can't handle
      // For now, we just support custom paths on Linux/Windows or ignore presets.
      // TODO: Bundle sound assets for cross-platform consistency.
      if (!fs.existsSync(soundPath)) {
        // On Linux/Windows, maybe we can use a system beep or similar if 'glass' is requested?
        // For now, let's log and return to be safe.
        debugLogger.warn(`Sound file not found: ${soundPath}`);
        return;
      }
    }

    try {
      if (platform === 'darwin') {
        const child = spawn('afplay', [soundPath], {
          stdio: 'ignore',
          detached: true,
        });
        child.unref();
      } else if (platform === 'linux') {
        // Try paplay (PulseAudio) first, then aplay (ALSA)
        // We verify which one exists or just try spawning.
        // To be safe and non-blocking, we spawn and catch error.
        const player = 'paplay'; // Default to PulseAudio
        const child = spawn(player, [soundPath], {
          stdio: 'ignore',
          detached: true,
        });
        child.on('error', () => {
          // Fallback to aplay
          const aplayChild = spawn('aplay', [soundPath], {
            stdio: 'ignore',
            detached: true,
          });
          aplayChild.unref();
        });
        child.unref();
      } else if (platform === 'win32') {
        // Use PowerShell to play sound
        const psCommand = `(New-Object Media.SoundPlayer '${soundPath}').PlaySync()`;
        const child = spawn('powershell', ['-c', psCommand], {
          stdio: 'ignore',
          detached: true,
        });
        child.unref();
      }
    } catch (error) {
      debugLogger.error('Failed to play notification sound', error);
    }
  }
}
