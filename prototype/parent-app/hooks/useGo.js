import { useNavigate } from 'react-router-dom';
export default function useGo() { const nav = useNavigate(); return (path) => nav(`/parent-app/${path}`); }
