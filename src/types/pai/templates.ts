import type { ElementPai } from './base';

export interface PaiTopicTemplate {
  gradeLevel: '7' | '8' | '9';
  subjectGroup: string;
  elementPai: ElementPai;
  topic: string;
  learningObjective: string;
  activities: string;
}

export const PAI_CURRICULUM_TEMPLATES: PaiTopicTemplate[] = [
  {
    gradeLevel: '7',
    subjectGroup: "Pendidikan Al-Qur'an dan Budi Pekerti",
    elementPai: "Al-Qur'an dan Hadis",
    topic: 'Al-Qur’an dan Sunnah sebagai Pedoman Hidup (Q.S. an-Nisa/4:59 & an-Nahl/16:64)',
    learningObjective: 'Peserta didik mampu membaca dengan tartil, mengidentifikasi hukum bacaan alif lam syamsiyah dan qamariyah, serta menjelaskan kedudukan Al-Qur’an dan Hadis.',
    activities: '1. Pembukaan & tadarus bersama.\n2. Latihan membaca Q.S. an-Nisa/4:59 per kelompok.\n3. Diskusi penerapan pedoman Al-Qur’an di sekolah.\n4. Umpan balik & doa penutup.',
  },
  {
    gradeLevel: '7',
    subjectGroup: "Pendidikan Al-Qur'an",
    elementPai: 'Umum',
    topic: 'Makharijul Huruf & Hukum Bacaan Nun Sukun / Tanwin (Izhar, Idgham, Iqlab, Ikhfa)',
    learningObjective: 'Peserta didik mampu melafalkan huruf hijaiyah sesuai makhraj serta membedakan dan mempraktikkan hukum bacaan nun sukun/tanwin pada Juz 30.',
    activities: '1. Talaqqi & latihan pelafalan makharijul huruf.\n2. Identifikasi hukum nun sukun pada Q.S. an-Naba.\n3. Simak bacaan berpasangan & koreksi tajwid.',
  },
  {
    gradeLevel: '7',
    subjectGroup: "Pendidikan Al-Qur'an",
    elementPai: 'Umum',
    topic: 'Setoran Hafalan Juz 30 (Q.S. an-Naba’ s.d. al-Mutaffifin)',
    learningObjective: 'Peserta didik mampu menghafal surat pendek pilihan Juz 30 dengan kelancaran, makhraj, dan waqaf yang tepat.',
    activities: '1. Murajaah klasikal 10 menit.\n2. Setoran hafalan individu ke guru.\n3. Pencatatan capaian ayat dan perbaikan tajwid.',
  },
  {
    gradeLevel: '7',
    subjectGroup: "Pendidikan Al-Qur'an dan Budi Pekerti",
    elementPai: 'Akidah',
    topic: 'Meneladani Nama dan Sifat Allah (Al-Asma’ al-Husna: al-Alim, al-Khabir, as-Sami’, al-Basir)',
    learningObjective: 'Peserta didik mampu memahami makna empat Asmaul Husna dan menampilkannya dalam perilaku teliti, jujur, dan gemar mencari ilmu.',
    activities: '1. Apersepsi kisah keteladanan.\n2. Eksplorasi dalil naqli & diskusi studi kasus sehari-hari.\n3. Penugasan jurnal refleksi perilaku.\n4. Kesimpulan.',
  },
  {
    gradeLevel: '7',
    subjectGroup: "Pendidikan Al-Qur'an dan Budi Pekerti",
    elementPai: 'Fikih',
    topic: 'Sujud Syukur, Sujud Sahwi, dan Sujud Tilawah',
    learningObjective: 'Peserta didik mampu menjelaskan ketentuan serta mempraktikkan tata cara sujud syukur, sahwi, dan tilawah dengan tertib.',
    activities: '1. Demonstrasi bacaan dan gerakan sujud.\n2. Praktik berpasangan di musala sekolah.\n3. Penilaian praktik ibadah & tanya jawab.',
  },
  {
    gradeLevel: '8',
    subjectGroup: "Pendidikan Al-Qur'an",
    elementPai: 'Umum',
    topic: 'Hukum Bacaan Mad Thabi’i dan Mad Far’i (Mad Wajib Muttasil & Mad Jaiz Munfasil)',
    learningObjective: 'Peserta didik mampu menerapkan panjang harakat mad thabi’i dan mad far’i secara konsisten saat membaca Al-Qur’an.',
    activities: '1. Penjelasan kadar panjang harakat mad.\n2. Praktik tartil surat pilihan di Juz 1–2.\n3. Penilaian kelancaran & ketepatan panjang bacaan.',
  },
  {
    gradeLevel: '8',
    subjectGroup: "Pendidikan Al-Qur'an dan Budi Pekerti",
    elementPai: 'Akhlak',
    topic: 'Menjadi Pribadi Berintegritas dengan Sifat Amanah dan Jujur',
    learningObjective: 'Peserta didik mampu menganalisis manfaat sikap amanah dan jujur dalam pergaulan remaja serta membiasakannya dalam kehidupan sekolah.',
    activities: '1. Menyimak simulasi dilema kejujuran di sekolah.\n2. Diskusi kelompok nilai budi pekerti.\n3. Penyusunan komitmen karakter kelas.',
  },
  {
    gradeLevel: '9',
    subjectGroup: "Pendidikan Al-Qur'an",
    elementPai: 'Umum',
    topic: 'Tanda Waqaf, Gharib, dan Kelancaran Tilawah Al-Qur’an',
    learningObjective: 'Peserta didik mampu mengenali tanda waqaf dan bacaan gharib (saktah, imalah, isymam) serta membaca Al-Qur’an dengan tartil.',
    activities: '1. Pengenalan tanda waqaf dan ayat gharib.\n2. Praktik membaca ayat-ayat pilihan.\n3. Evaluasi tartil individu.',
  },
  {
    gradeLevel: '9',
    subjectGroup: "Pendidikan Al-Qur'an dan Budi Pekerti",
    elementPai: 'Fikih',
    topic: 'Ketentuan Penyembelihan Hewan, Akikah, dan Kurban',
    learningObjective: 'Peserta didik mampu memahami syarat sah penyembelihan hewan secara syari serta hikmah ibadah akikah dan kurban sebagai kepedulian sosial.',
    activities: '1. Penjelasan materi & studi kasus tata cara penyembelihan.\n2. Simulasi pembagian daging kurban yang adil.\n3. Evaluasi pemahaman.',
  },
];
