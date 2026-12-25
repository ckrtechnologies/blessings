import { useProto } from '../mocks/ProtoContext';
export default function usePreset() { return useProto().preset?.data || {}; }
