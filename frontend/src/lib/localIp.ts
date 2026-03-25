export async function detectLocalIp() {
  const RTCPeerConnectionCtor =
    (window as any).RTCPeerConnection ||
    (window as any).webkitRTCPeerConnection ||
    (window as any).mozRTCPeerConnection;

  if (!RTCPeerConnectionCtor) return '';

  const pc = new RTCPeerConnectionCtor({ iceServers: [] });
  try {
    pc.createDataChannel('');
    const offer = await pc.createOffer({ offerToReceiveAudio: false, offerToReceiveVideo: false });
    await pc.setLocalDescription(offer);

    const ip = await new Promise<string>((resolve) => {
      const timer = window.setTimeout(() => resolve(''), 1500);
      pc.onicecandidate = (event: any) => {
        const candidate = event?.candidate?.candidate;
        if (!candidate) {
          window.clearTimeout(timer);
          resolve('');
          return;
        }
        const match = candidate.match(/\b(\d{1,3}(?:\.\d{1,3}){3})\b/);
        if (match?.[1]) {
          window.clearTimeout(timer);
          resolve(match[1]);
        }
      };
    });

    return ip;
  } finally {
    try {
      pc.close();
    } catch {
      // ignore
    }
  }
}

