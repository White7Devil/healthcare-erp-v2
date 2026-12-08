import type { Patient } from "../types/patient";

export interface PatientStats {
  totalRecords: number;
  averageAge: number;
  minorsCount: number;
  adultsCount: number;
}

export function calculatePatientStats(patients: Patient[]): PatientStats {
  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth() + 1;
  const currentDay = today.getDate();
  let totalAge = 0;
  let validAgeCount = 0;
  let minorsCount = 0;

  patients.forEach(({ dateOfBirth }) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateOfBirth);
    if (!match) return;

    const birthYear = Number(match[1]);
    const birthMonth = Number(match[2]);
    const birthDay = Number(match[3]);
    const birthDate = new Date(Date.UTC(birthYear, birthMonth - 1, birthDay));
    if (
      birthDate.getUTCFullYear() !== birthYear ||
      birthDate.getUTCMonth() + 1 !== birthMonth ||
      birthDate.getUTCDate() !== birthDay
    ) {
      return;
    }

    let age = currentYear - birthYear;
    if (
      currentMonth < birthMonth ||
      (currentMonth === birthMonth && currentDay < birthDay)
    ) {
      age--;
    }
    if (age < 0) return;

    totalAge += age;
    validAgeCount++;
    if (age < 18) minorsCount++;
  });

  return {
    totalRecords: patients.length,
    averageAge: validAgeCount > 0 ? Math.round(totalAge / validAgeCount) : 0,
    minorsCount,
    adultsCount: validAgeCount - minorsCount,
  };
}
