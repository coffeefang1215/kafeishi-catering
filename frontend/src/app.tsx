import { PropsWithChildren, useEffect } from 'react';
import { useCateringStore } from '@/store/useCateringStore';
import './app.scss';

function App({ children }: PropsWithChildren) {
  useEffect(() => {
    const store = useCateringStore.getState();
    store.syncFromServer();
    store.wxLogin();
  }, []);

  return children;
}

export default App;
