import { PropsWithChildren, useEffect } from 'react';
import { useCateringStore } from '@/store/useCateringStore';
import './app.scss';

function App({ children }: PropsWithChildren) {
  useEffect(() => {
    useCateringStore.getState().syncFromServer();
  }, []);

  return children;
}

export default App;
