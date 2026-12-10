'use client';

import { useEffect } from 'react';
import { removeLegacyData } from '@/lib/storage';

// The single-player version saved a child's profile and wellbeing check-ins. This version never
// reads them, so remove them the first time it loads rather than leave them on the device.
export default function LegacyDataCleanup() {
  useEffect(() => {
    removeLegacyData();
  }, []);
  return null;
}
