import usePreset from '@shared/hooks/usePreset';
import { myStudents, therapistById, sessionLog } from '../data/content';
export default function useTherapist() {
  const { therapistId = 'th1' } = usePreset();
  return { me: therapistById(therapistId), students: myStudents(therapistId), log: sessionLog(therapistId) };
}
