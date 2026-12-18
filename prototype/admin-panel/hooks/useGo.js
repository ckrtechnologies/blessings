import { useNavigate } from 'react-router-dom';
export default function useGo() { const nav = useNavigate(); return (path) => nav(`/admin-panel/${path}`); }
