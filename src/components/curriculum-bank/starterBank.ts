import type { CurriculumItem } from '../../types/pai';

export function buildStarterBank(subjects: string[]): Omit<CurriculumItem, 'id' | 'ownerId'>[] {
  const subjMain = subjects[0] || "Pendidikan Al-Qur'an dan Budi Pekerti";
  const subjQuran = subjects[1] || subjects[0] || "Pendidikan Al-Qur'an";

  return [
    {
      subject: subjMain,
      gradeLevel: '7',
      semester: 'Ganjil',
      elementPai: "Al-Qur'an dan Hadis",
      kdCode: '3.1 / 4.1',
      topicTitle: 'Al-Qur’an dan Sunnah sebagai Pedoman Hidup (Q.S. an-Nisa/4:59 & an-Nahl/16:64)',
      competencyBasic:
        'Memahami makna Q.S. an-Nisa/4:59 dan Q.S. an-Nahl/16:64 tentang kedudukan Al-Qur’an dan Hadis sebagai pedoman hidup serta hukum bacaan Alif Lam Syamsiyah dan Qamariyah.',
      indicators:
        '3.1.1 Membaca Q.S. an-Nisa/4:59 dan Q.S. an-Nahl/16:64 dengan tartil.\n3.1.2 Mengidentifikasi hukum bacaan Alif Lam Syamsiyah dan Alif Lam Qamariyah.\n3.1.3 Menjelaskan isi kandungan ayat tentang ketaatan kepada Allah, Rasul, dan ulil amri.\n4.1.1 Mendemonstrasikan hafalan Q.S. an-Nisa/4:59 dengan makhraj yang tepat.',
      subMaterials:
        '• Bacaan tartil Q.S. an-Nisa/4:59 & Q.S. an-Nahl/16:64\n• Hukum tajwid Alif Lam Syamsiyah dan Qamariyah\n• Perilaku berpedoman pada Al-Qur’an dan Hadis di lingkungan SMP',
      allocationJp: 9,
    },
    {
      subject: subjQuran,
      gradeLevel: '7',
      semester: 'Ganjil',
      elementPai: 'Umum',
      kdCode: '1.1 / 2.1',
      topicTitle: 'Makharijul Huruf & Hukum Bacaan Nun Sukun / Tanwin',
      competencyBasic:
        'Menerapkan pelafalan makharijul huruf hijaiyah secara tepat serta menguasai kaidah hukum bacaan nun sukun dan tanwin (Izhar Halqi, Idgham Bighunnah, Idgham Bilaghunnah, Iqlab, Ikhfa Haqiqi).',
      indicators:
        '1.1.1 Menunjukkan 5 tempat keluarnya huruf (Al-Jauf, Al-Halq, Al-Lisan, Asy-Syafatan, Al-Khaisyum).\n1.1.2 Membedakan contoh bacaan Izhar, Idgham, Iqlab, dan Ikhfa pada surah Juz 30.\n2.1.1 Mempraktikkan bacaan ghunnah dan ikhfa secara fasih saat talaqqi.',
      subMaterials:
        '• Pembagian Makharijul Huruf\n• Klasifikasi 4 hukum Nun Sukun dan Tanwin\n• Praktik talaqqi pada Q.S. an-Naba’ s.d. an-Nazi’at',
      allocationJp: 8,
    },
    {
      subject: subjMain,
      gradeLevel: '7',
      semester: 'Ganjil',
      elementPai: 'Akidah',
      kdCode: '3.2 / 4.2',
      topicTitle: 'Meneladani Al-Asma’ al-Husna (al-Alim, al-Khabir, as-Sami’, al-Basir)',
      competencyBasic:
        'Memahami makna empat Al-Asma’ al-Husna (al-Alim, al-Khabir, as-Sami’, al-Basir) dan menampilkan perilaku teliti, jujur, serta gemar menuntut ilmu.',
      indicators:
        '3.2.1 Menjelaskan arti al-Alim, al-Khabir, as-Sami’, dan al-Basir beserta dalil naqlinya.\n3.2.2 Menganalisis contoh perilaku nyata yang mencerminkan keyakinan terhadap sifat Allah tersebut.\n4.2.1 Menyajikan karya/poster keteladanan empat Asmaul Husna di kelas.',
      subMaterials:
        '• Pengertian Al-Asma’ al-Husna dan dalil Q.S. al-A’raf/7:180\n• Hikmah meneladani sifat Maha Mengetahui, Teliti, Mendengar, dan Melihat',
      allocationJp: 6,
    },
    {
      subject: subjQuran,
      gradeLevel: '8',
      semester: 'Ganjil',
      elementPai: 'Umum',
      kdCode: '1.2 / 2.2',
      topicTitle: 'Hukum Bacaan Mad Thabi’i dan Mad Far’i (Wajib Muttasil & Jaiz Munfasil)',
      competencyBasic:
        'Memahami ketentuan panjang harakat mad thabi’i dan mad far’i serta menerapkannya dengan konsisten pada bacaan Al-Qur’an.',
      indicators:
        '1.2.1 Mengidentifikasi huruf mad (alif, wau, ya) dan perbedaan mad wajib muttasil dengan mad jaiz munfasil.\n2.2.1 Membaca ayat-ayat pilihan Juz 1–2 dengan panjang mad 2, 4–5 harakat secara konsisten.',
      subMaterials:
        '• Kadar panjang mad thabi’i (2 harakat)\n• Mad Wajib Muttasil dan Mad Jaiz Munfasil\n• Evaluasi kelancaran tartil individu',
      allocationJp: 6,
    },
    {
      subject: subjMain,
      gradeLevel: '8',
      semester: 'Genap',
      elementPai: 'Akhlak',
      kdCode: '3.5 / 4.5',
      topicTitle: 'Menjadi Pribadi Berintegritas dengan Sifat Amanah dan Jujur',
      competencyBasic:
        'Menganalisis hakikat sifat amanah dan jujur serta membiasakannya dalam interaksi sosial dan tugas sekolah.',
      indicators:
        '3.5.1 Menguraikan pengertian dan pembagian amanah menurut ajaran Islam.\n3.5.2 Memberikan contoh penerapan kejujuran di kelas, rumah, dan media sosial.\n4.5.1 Menunjukkan sikap tanggung jawab dalam pelaksanaan tugas kelompok.',
      subMaterials:
        '• Dalil tentang amanah dan jujur\n• Dampak positif sikap jujur dalam pergaulan remaja SMP',
      allocationJp: 6,
    },
    {
      subject: subjMain,
      gradeLevel: '9',
      semester: 'Ganjil',
      elementPai: 'Fikih',
      kdCode: '3.4 / 4.4',
      topicTitle: 'Ketentuan Penyembelihan Hewan, Akikah, dan Kurban',
      competencyBasic:
        'Memahami ketentuan syari penyembelihan hewan serta tata cara dan hikmah ibadah akikah dan kurban.',
      indicators:
        '3.4.1 Menjelaskan syarat penyembelih, hewan sembelihan, dan alat penyembelihan secara syari.\n3.4.2 Membedakan ketentuan jumlah kambing, waktu, dan pembagian daging akikah serta kurban.\n4.4.1 Mempraktikkan tata cara penyembelihan hewan sesuai tuntunan fikih.',
      subMaterials:
        '• Rukun dan sunnah penyembelihan\n• Ketentuan akikah dan kurban\n• Hikmah kepedulian sosial dari ibadah kurban',
      allocationJp: 9,
    },
  ];
}
