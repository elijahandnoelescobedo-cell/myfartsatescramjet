// functions/wisp/[[path]].js
// EdgeOne Pages Edge Function — handles the Wisp WebSocket tunnel for Scramjet.
// Because EdgeOne edge functions run in a V8 isolate (not full Node.js),
// this function upgrades the connection and pipes TCP via Wisp protocol.

export async function onRequest(context) {
  const { request } = context;
  const upgradeHeader = request.headers.get("Upgrade");

  if (!upgradeHeader || upgradeHeader.toLowerCase() !== "websocket") {
    return new Response("Expected WebSocket upgrade", { status: 426 });
  }

  // Use the WebSocket pair API available in EdgeOne / Cloudflare-style edge runtimes
  const [client, server] = new WebSocketPair();

  handleWisp(server);

  return new Response(null, {
    status: 101,
    webSocket: client,
  });
}

// ─── Minimal Wisp server implementation ────────────────────────────────────
// Wisp protocol: https://github.com/MercuryWorkshop/wisp-protocol

const WISP_PACKET_CONNECT = 0x01;
const WISP_PACKET_DATA    = 0x02;
const WISP_PACKET_CONTINUE = 0x03;
const WISP_PACKET_CLOSE   = 0x04;

function handleWisp(ws) {
  ws.accept();

  // Map of stream_id -> TCP socket (as WritableStreamDefaultWriter)
  const streams = new Map();

  // Send initial CONTINUE so the client knows the buffer size
  sendContinue(ws, 0, 128);

  ws.addEventListener("message", async (event) => {
    try {
      const buf = event.data instanceof ArrayBuffer
        ? new Uint8Array(event.data)
        : new Uint8Array(await event.data.arrayBuffer());

      await processPacket(ws, streams, buf);
    } catch (err) {
      console.error("Wisp error:", err);
    }
  });

  ws.addEventListener("close", () => {
    for (const [, socket] of streams) {
      try { socket.close(); } catch {}
    }
    streams.clear();
  });
}

async function processPacket(ws, streams, buf) {
  if (buf.byteLength < 5) return;

  const view = new DataView(buf.buffer, buf.byteOffset);
  const type      = view.getUint8(0);
  const stream_id = view.getUint32(1, true);
  const payload   = buf.slice(5);

  if (type === WISP_PACKET_CONNECT) {
    // Payload: 1 byte type (1=TCP/2=UDP) + 2 byte port (LE) + hostname
    const connType = payload[0];
    const port     = new DataView(payload.buffer, payload.byteOffset + 1).getUint16(0, true);
    const hostname = new TextDecoder().decode(payload.slice(3));

    if (connType !== 1) {
      // Only TCP supported in this minimal implementation
      sendClose(ws, stream_id, 0x41);
      return;
    }

    try {
      const socket = connect({ hostname, port });
      streams.set(stream_id, socket);

      // Pipe incoming TCP data back to the WebSocket
      const reader = socket.readable.getReader();
      (async () => {
        try {
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            sendData(ws, stream_id, value);
          }
        } catch {}
        sendClose(ws, stream_id, 0x02);
        streams.delete(stream_id);
      })();

      sendContinue(ws, stream_id, 128);
    } catch {
      sendClose(ws, stream_id, 0x03);
    }
  } else if (type === WISP_PACKET_DATA) {
    const socket = streams.get(stream_id);
    if (!socket) return;
    const writer = socket.writable.getWriter();
    try {
      await writer.write(payload);
    } finally {
      writer.releaseLock();
    }
  } else if (type === WISP_PACKET_CLOSE) {
    const socket = streams.get(stream_id);
    if (socket) {
      try { socket.close(); } catch {}
      streams.delete(stream_id);
    }
  }
}

// ─── Packet helpers ──────────────────────────────────────────────────────────

function makePacket(type, stream_id, payload) {
  const buf = new Uint8Array(5 + (payload ? payload.byteLength : 0));
  const view = new DataView(buf.buffer);
  view.setUint8(0, type);
  view.setUint32(1, stream_id, true);
  if (payload) buf.set(payload, 5);
  return buf.buffer;
}

function sendContinue(ws, stream_id, buffer_remaining) {
  const payload = new Uint8Array(4);
  new DataView(payload.buffer).setUint32(0, buffer_remaining, true);
  ws.send(makePacket(WISP_PACKET_CONTINUE, stream_id, payload));
}

function sendData(ws, stream_id, data) {
  ws.send(makePacket(WISP_PACKET_DATA, stream_id, data));
}

function sendClose(ws, stream_id, reason) {
  const payload = new Uint8Array(1);
  payload[0] = reason;
  ws.send(makePacket(WISP_PACKET_CLOSE, stream_id, payload));
}
