export interface User { id: number; fullName: string; email: string; phone: string | null }
export interface Doctor { id: number; fullName: string; specialty: string; room: string; fee: number; bio: string }
export interface Appointment {
  id: number; doctorId: number; doctorName: string; specialty: string; room: string;
  date: string; time: string; reason: string | null; status: 'BOOKED' | 'CANCELLED' | 'COMPLETED';
}
export interface AvailabilityResult { doctorName: string; date: string; slots: string[] }
export interface DoctorInfoResult { id: string; fullName: string; specialty: string; room: string; fee: string }
