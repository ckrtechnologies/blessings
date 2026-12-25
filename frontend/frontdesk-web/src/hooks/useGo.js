import { useNavigate } from 'react-router-dom';

export default function useGo() {
  const nav = useNavigate();
  return (path) => {
    const clean = String(path || '').replace(/^\/+/, '');
    nav(`/${clean}`);
  };
}
