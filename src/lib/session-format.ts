type SessionWithRelations = {
  id: string;
  title: string;
  description?: string | null;
  hostId: string;
  recitationType: string;
  reciterNationality: string;
  favoriteReciter: string;
  surah: string;
  capacity: number;
  status: string;
  genderRestriction: string;
  passwordProtected: boolean;
  jitsiRoom?: string | null;
  startedAt: Date;
  createdAt: Date;
  host: {
    fullName: string;
    avatarColor: string;
    avatarUrl?: string | null;
    gender?: string | null;
    province?: string | null;
    city?: string | null;
  };
  participants?: unknown[];
};

export function formatSession(session: SessionWithRelations) {
  return {
    id: session.id,
    title: session.title,
    description: session.description ?? undefined,
    hostId: session.hostId,
    hostName: session.host.fullName,
    hostAvatarColor: session.host.avatarColor,
    hostAvatarUrl: session.host.avatarUrl ?? null,
    hostGender: session.host.gender ?? null,
    province: session.host.province ?? null,
    city: session.host.city ?? null,
    recitationType: session.recitationType,
    reciterNationality: session.reciterNationality,
    favoriteReciter: session.favoriteReciter,
    surah: session.surah,
    capacity: session.capacity,
    attendees: session.participants?.length ?? 0,
    status: session.status,
    passwordProtected: session.passwordProtected,
    genderRestriction: session.genderRestriction,
    startedAt: session.startedAt.getTime(),
    createdAt: session.createdAt.getTime(),
    jitsiRoom: session.jitsiRoom ?? "",
  };
}
