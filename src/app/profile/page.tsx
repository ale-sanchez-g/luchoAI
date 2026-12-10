'use client';

import { useStoredState } from '@/lib/use-stored-state';
import { getProviderConfig, getTeamProfile } from '@/lib/storage';
import type { TeamProfile, AIProviderConfig } from '@/types';
import TeamProfileForm from '@/components/TeamProfile';
import ApiKeySetup from '@/components/ApiKeySetup';
import Header from '@/components/Header';

export default function ProfilePage() {
  const [providerConfig, setProviderConfig, ready] = useStoredState<AIProviderConfig | null>(
    getProviderConfig,
    null,
  );
  const [teamProfile, setTeamProfile] = useStoredState<TeamProfile | null>(
    getTeamProfile,
    null,
  );

  if (!ready) return <div className="min-h-screen bg-gray-50" />;

  if (!providerConfig) {
    return <ApiKeySetup onKeySet={() => setProviderConfig(getProviderConfig())} />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="max-w-2xl mx-auto px-4 py-6 sm:py-8">
        {/* The form picks set-up or edit when it mounts, so it must not remount on save. */}
        <TeamProfileForm initialProfile={teamProfile} onSave={setTeamProfile} />
      </main>
    </div>
  );
}
