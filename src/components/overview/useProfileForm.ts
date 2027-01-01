import { useState } from 'react';
import type * as React from 'react';
import { saveTeacherProfile, seedSampleWorkspace } from '../../lib/firestoreService';
import { DEFAULT_SUBJECTS } from '../../types/pai';
import type { TeacherProfile } from '../../types/pai';

interface UseProfileFormParams {
  uid: string;
  userDisplayName: string;
  profile: TeacherProfile | null;
  onRefreshAll: () => Promise<void>;
}

export function useProfileForm({
  uid,
  userDisplayName,
  profile,
  onRefreshAll,
}: UseProfileFormParams) {
  const [editingProfile, setEditingProfile] = useState(false);
  const [name, setName] = useState(profile?.name || userDisplayName || '');
  const [nip, setNip] = useState(profile?.nip || '');
  const [schoolName, setSchoolName] = useState(profile?.schoolName || '');
  const [academicYear, setAcademicYear] = useState(profile?.academicYear || '2026/2027');
  const [semester, setSemester] = useState<'Ganjil' | 'Genap'>(profile?.semester || 'Ganjil');
  const [kktp, setKktp] = useState(String(profile?.kktp ?? 75));
  const [subjectsDraft, setSubjectsDraft] = useState<string[]>(
    profile?.subjects && profile.subjects.length > 0 ? profile.subjects : DEFAULT_SUBJECTS
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const openProfileEditor = () => {
    setName(profile?.name || userDisplayName || '');
    setNip(profile?.nip || '');
    setSchoolName(profile?.schoolName || '');
    setAcademicYear(profile?.academicYear || '2026/2027');
    setSemester(profile?.semester || 'Ganjil');
    setKktp(String(profile?.kktp ?? 75));
    setSubjectsDraft(
      profile?.subjects && profile.subjects.length > 0 ? [...profile.subjects] : [...DEFAULT_SUBJECTS]
    );
    setEditingProfile(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !schoolName.trim()) return;
    const cleanSubjects = subjectsDraft.map((s) => s.trim()).filter(Boolean);
    const finalSubjects = cleanSubjects.length > 0 ? cleanSubjects : [...DEFAULT_SUBJECTS];
    setSavingProfile(true);
    setFeedback(null);
    try {
      await saveTeacherProfile(
        uid,
        {
          name: name.trim(),
          nip: nip.trim(),
          schoolName: schoolName.trim(),
          academicYear: academicYear.trim() || '2026/2027',
          semester,
          kktp: Number(kktp) || 75,
          subjects: finalSubjects,
        },
        Boolean(profile)
      );
      await onRefreshAll();
      setEditingProfile(false);
      setFeedback('Profil guru, daftar mata pelajaran, dan pengaturan KKTP berhasil disimpan.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSeedSample = async () => {
    setSeeding(true);
    setFeedback(null);
    try {
      await seedSampleWorkspace(uid, userDisplayName, Boolean(profile));
      await onRefreshAll();
      setFeedback('Contoh data Kelas VII-A dan VIII-A berhasil dimuat. Silakan jelajahi setiap menu.');
    } finally {
      setSeeding(false);
    }
  };

  return {
    editingProfile,
    setEditingProfile,
    name,
    setName,
    nip,
    setNip,
    schoolName,
    setSchoolName,
    academicYear,
    setAcademicYear,
    semester,
    setSemester,
    kktp,
    setKktp,
    subjectsDraft,
    setSubjectsDraft,
    savingProfile,
    setSavingProfile,
    seeding,
    setSeeding,
    feedback,
    setFeedback,
    openProfileEditor,
    handleSaveProfile,
    handleSeedSample,
  };
}
