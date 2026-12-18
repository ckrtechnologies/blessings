import usePreset from '@shared/hooks/usePreset';
import { childBundle } from '../data/content';
export default function useChild() { const { childId = 'c01' } = usePreset(); return childBundle(childId); }
