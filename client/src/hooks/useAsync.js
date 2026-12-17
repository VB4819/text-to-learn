import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from '../utils/api';

/**
 * Runs an async loader whenever `deps` change.
 * Ignores stale responses (e.g. user navigates to another lesson mid-request).
 */
export function useAsync(loader, deps) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const callId = useRef(0);

  const run = useCallback(async () => {
    const id = ++callId.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await loader();
      if (id === callId.current) setState({ data, error: null, loading: false });
    } catch (err) {
      const message = await errorMessage(err);
      if (id === callId.current) setState({ data: null, error: message, loading: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    run();
  }, [run]);

  return { ...state, reload: run, setData: (data) => setState((s) => ({ ...s, data })) };
}
