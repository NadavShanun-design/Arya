import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';

type PingResult = {
  url: string;
  ok: boolean;
  status?: number;
  ms?: number;
  error?: string;
};

async function ping(url: string, timeoutMs = 4000): Promise<PingResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const startedAt = Date.now();
  try {
    const res = await fetch(url, { method: 'GET', signal: controller.signal });
    const ms = Date.now() - startedAt;
    clearTimeout(timeout);
    return { url, ok: res.ok, status: res.status, ms };
  } catch (e: any) {
    clearTimeout(timeout);
    return { url, ok: false, error: String(e?.message || e) };
  }
}

export function ConnectivityOverlay() {
  const [networkType, setNetworkType] = useState<string>('unknown');
  const [isInternetReachable, setInternetReachable] = useState<boolean | null>(null);
  const [pings, setPings] = useState<PingResult[]>([]);
  const [visible, setVisible] = useState(true);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const targets = useMemo(
    () => [
      'https://clients3.google.com/generate_204',
      'https://expo.dev/_health',
    ],
    [],
  );

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      try {
        // Lazy-load to avoid hard dependency during bundling
        let state: { type?: string; isInternetReachable?: boolean | null } = {};
        try {
          const Network = await import('expo-network');
          state = await Network.getNetworkStateAsync();
        } catch (e) {
          // module missing or unsupported; continue with defaults
          // eslint-disable-next-line no-console
          console.log('[diag][net] expo-network not available, continuing without it');
        }
        if (!mounted) return;
        setNetworkType(state.type ?? 'unknown');
        setInternetReachable(state.isInternetReachable ?? null);
        const results: PingResult[] = [];
        for (const url of targets) {
          // eslint-disable-next-line no-await-in-loop
          const r = await ping(url, 4000);
          results.push(r);
        }
        if (mounted) setPings(results);
        // eslint-disable-next-line no-console
        console.log('[diag][net]', { state, results });
      } catch (e) {
        // eslint-disable-next-line no-console
        console.log('[diag][net][error]', e);
      }
    };
    run();
    timerRef.current = setInterval(run, 7000);
    return () => {
      mounted = false;
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [targets]);

  if (!__DEV__ || !visible) return null;

  const okCount = pings.filter((p) => p.ok).length;

  return (
    <View
      style={{
        position: 'absolute',
        bottom: 10,
        left: 10,
        right: 10,
        borderRadius: 10,
        padding: 10,
        backgroundColor: 'rgba(0,0,0,0.65)',
      }}
      pointerEvents="box-none"
    >
      <TouchableOpacity onPress={() => setVisible(false)} style={{ position: 'absolute', right: 8, top: 8 }}>
        <Text style={{ color: '#fff', opacity: 0.6 }}>×</Text>
      </TouchableOpacity>
      <Text style={{ color: '#fff', fontWeight: '600', marginBottom: 6 }}>Network diagnostics</Text>
      <Text style={{ color: '#fff' }}>Type: {networkType} • Reachable: {String(isInternetReachable)}</Text>
      <Text style={{ color: okCount === pings.length ? '#B6F0C1' : '#FFD3B6' }}>
        Pings OK: {okCount}/{pings.length}
      </Text>
      {pings.map((p) => (
        <Text key={p.url} style={{ color: '#fff', fontSize: 12 }}>
          {p.ok ? '✓' : '✗'} {p.url} {p.status ? `(${p.status})` : ''} {p.ms ? `— ${p.ms}ms` : ''}
          {p.error ? ` — ${p.error}` : ''}
        </Text>
      ))}
      <Text style={{ color: '#fff', opacity: 0.7, fontSize: 12, marginTop: 6 }}>
        This bar is dev‑only. Close with ×. Logs emit to console.
      </Text>
    </View>
  );
}


