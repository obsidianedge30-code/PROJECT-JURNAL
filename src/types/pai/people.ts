export interface TeacherProfile {
  id: string;
  ownerId: string;
  name: string;
  nip?: string;
  schoolName: string;
  academicYear: string;
  semester: 'Ganjil' | 'Genap';
  kktp: number;
  subjects?: string[];
}

export interface ClassRoom {
  id: string;
  ownerId: string;
  name: string;
  gradeLevel: '7' | '8' | '9';
  academicYear: string;
  homeroomTeacher?: string;
  studentCount: number;
}

export interface Student {
  id: string;
  ownerId: string;
  classId: string;
  nis?: string;
  name: string;
  gender: 'L' | 'P';
  orderIndex: number;
}
