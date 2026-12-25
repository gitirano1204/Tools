/* 우리집 퀴즈쇼 - WSS 중계 (MQTT 3.1.1 over WebSocket) 공용 모듈
 *  - WebRTC/PeerJS 없이 공개 MQTT 브로커(wss://)의 pub/sub으로 TV(호스트)와 폰(버저)을 잇는다.
 *  - 구형 스마트 TV 브라우저 호환을 위해 ES5 문법만 사용한다(화살표 함수·템플릿 리터럴·class 없음).
 *  - 브라우저 내장 WebSocket만 쓰므로 외부 CDN 라이브러리가 필요 없다.
 */
(function () {
  'use strict';
  var QS = window.QS;
  if (!QS) return;

  // 공개 MQTT over WSS 브로커 — 443 포트만 사용(방화벽·NAT 환경에서도 통과), 이 환경에서 실제 연결·pub/sub 왕복을 확인한 순서.
  // 1) Shiftr public  2) TBMQ demo  3) Coreflux public
  QS.BROKERS = [
    { id: 'shiftr', label: 'Shiftr', url: 'wss://public.cloud.shiftr.io/mqtt', user: 'public', pass: 'public' },
    { id: 'tbmq', label: 'TBMQ', url: 'wss://demo.tbmq.io:443/mqtt', user: 'demo' },
    { id: 'coreflux', label: 'Coreflux', url: 'wss://iot.coreflux.cloud/mqtt' }
  ];

  QS.TOPIC_ROOT = 'pickle-qs-v1';
  QS.topics = function (code) {
    var base = QS.TOPIC_ROOT + '/' + code;
    return {
      toHost: base + '/to-host',                                   // 폰 → TV
      toPlayers: base + '/to-players',                             // TV → 접속한 모든 폰(브로드캐스트)
      toPlayer: function (pid) { return base + '/to-player/' + pid; } // TV → 특정 폰
    };
  };

  // JSON 페이로드 방어: 너무 큰 메시지는 거르고, 깨진 JSON은 null로 돌려준다.
  QS.PACK_LIMIT = 48000; // 문자 수
  QS.pack = function (msg) {
    var s;
    try { s = JSON.stringify(msg); } catch (e) { return null; }
    if (typeof s !== 'string') return null;
    if (s.length > QS.PACK_LIMIT) {
      try { console.warn('[quizshow] 메시지가 너무 커서 보내지 않았어요 (' + s.length + '자)'); } catch (e2) {}
      return null;
    }
    return s;
  };
  QS.unpack = function (str) {
    if (typeof str !== 'string' || !str || str.length > 200000) return null;
    try {
      var m = JSON.parse(str);
      return (m && typeof m === 'object') ? m : null;
    } catch (e) { return null; }
  };

  QS.randId = function (n) {
    var chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    var s = '';
    for (var i = 0; i < (n || 4); i++) s += chars.charAt(Math.floor(Math.random() * chars.length));
    return s;
  };

  // ---------------- UTF-8 (TextEncoder 없는 구형 브라우저용) ----------------
  function utf8Encode(str) {
    var out = [], i, c, c2, cp;
    str = String(str == null ? '' : str);
    for (i = 0; i < str.length; i++) {
      c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xC0 | (c >> 6), 0x80 | (c & 63));
      else if (c >= 0xD800 && c <= 0xDBFF && i + 1 < str.length) {
        c2 = str.charCodeAt(i + 1);
        if (c2 >= 0xDC00 && c2 <= 0xDFFF) {
          cp = 0x10000 + ((c - 0xD800) << 10) + (c2 - 0xDC00);
          out.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
          i++;
        } else {
          out.push(0xEF, 0xBF, 0xBD);
        }
      } else if (c >= 0xD800 && c <= 0xDFFF) out.push(0xEF, 0xBF, 0xBD);
      else out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return new Uint8Array(out);
  }

  function utf8Decode(bytes, start, end) {
    var s = '', i = start || 0, e = (end == null ? bytes.length : end), b, b2, cp;
    while (i < e) {
      b = bytes[i++];
      if (b < 0x80) s += String.fromCharCode(b);
      else if (b >= 0xC0 && b < 0xE0) s += String.fromCharCode(((b & 31) << 6) | (bytes[i++] & 63));
      else if (b >= 0xE0 && b < 0xF0) s += String.fromCharCode(((b & 15) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63));
      else if (b >= 0xF0) {
        cp = ((b & 7) << 18) | ((bytes[i++] & 63) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63);
        cp -= 0x10000;
        if (cp >= 0) s += String.fromCharCode(0xD800 + (cp >> 10), 0xDC00 + (cp & 1023));
      } else s += ''; // 잘못된 바이트 무시
    }
    return s;
  }

  // ---------------- MQTT 3.1.1 패킷 인코더 ----------------
  function varLen(n) {
    var b = [], d;
    do { d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; b.push(d); } while (n > 0);
    return b;
  }
  // first: 첫 바이트(패킷 타입+플래그), body: Uint8Array
  function packet(first, body) {
    var head = [first].concat(varLen(body.length));
    var out = new Uint8Array(head.length + body.length);
    out.set(head, 0);
    out.set(body, head.length);
    return out;
  }
  function joinBytes(parts) {
    var len = 0, i, off = 0;
    for (i = 0; i < parts.length; i++) len += parts[i].length;
    var out = new Uint8Array(len);
    for (i = 0; i < parts.length; i++) { out.set(parts[i], off); off += parts[i].length; }
    return out;
  }
  function u16(n) { return new Uint8Array([(n >> 8) & 255, n & 255]); }
  function lenPrefixed(bytes) { return joinBytes([u16(bytes.length), bytes]); }

  // ---------------- 최소 MQTT 3.1.1 over WebSocket 클라이언트 ----------------
  // opts: { url, user, pass, clientId, keepalive, connectTimeout,
  //         onConnect(), onMessage(topic, text), onClose(reason) }
  //  - QoS 0 송신, 수신은 QoS 0/1 모두 처리(QoS1 수신 시 PUBACK 회신).
  //  - 브로커가 여러 패킷을 한 WebSocket 프레임에 붙여 보내거나(Shiftr·Coreflux) 한 패킷을 여러 프레임에
  //    나눠 보내는 경우를 모두 처리하도록 바이트 스트림 버퍼로 파싱한다.
  //  - 자동 재연결은 하지 않는다(앱이 브로커 목록을 돌며 다시 연결).
  function Mqtt(opts) {
    opts = opts || {};
    this.url = opts.url;
    this.user = opts.user || '';
    this.pass = opts.pass || '';
    this.clientId = opts.clientId || ('qs-' + QS.randId(10));
    this.keepalive = opts.keepalive || 30;
    this.connectTimeout = opts.connectTimeout || 6000;
    this.onConnect = opts.onConnect || function () {};
    this.onMessage = opts.onMessage || function () {};
    this.onClose = opts.onClose || function () {};

    this.ws = null;
    this.state = 'idle';        // idle | connecting | open | closed
    this.rx = new Uint8Array(0);
    this.packetId = 1;
    this.connectTimer = 0;
    this.pingTimer = 0;
    this.closedByUser = false;
    this.lastRxAt = 0;
    this.lastError = '';
  }

  Mqtt.prototype.connect = function () {
    var self = this;
    this.closedByUser = false;
    this.state = 'connecting';
    this.rx = new Uint8Array(0);
    this.lastRxAt = Date.now();
    var ws;
    try {
      ws = new WebSocket(this.url, 'mqtt');
    } catch (e) {
      this.lastError = 'ws-ctor';
      this.state = 'closed';
      var selfErr = this;
      setTimeout(function () { selfErr.onClose('ws-ctor'); }, 0);
      return;
    }
    this.ws = ws;
    try { ws.binaryType = 'arraybuffer'; } catch (e2) {}

    clearTimeout(this.connectTimer);
    this.connectTimer = setTimeout(function () {
      if (self.state === 'connecting') { self.lastError = 'connect-timeout'; self.close('connect-timeout'); }
    }, this.connectTimeout);

    ws.onopen = function () {
      if (self.ws !== ws) return;
      try { ws.send(self.buildConnect()); }
      catch (e) { self.lastError = 'connect-send'; self.close('connect-send'); }
    };
    ws.onmessage = function (ev) {
      if (self.ws !== ws) return;
      var data = ev.data;
      if (!data) return;
      if (typeof data === 'string') return;
      var bytes;
      if (data instanceof ArrayBuffer) bytes = new Uint8Array(data);
      else if (data.byteLength != null && data.buffer) bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
      else return;
      self.onBytes(bytes);
    };
    ws.onerror = function () { /* 뒤이어 onclose가 불린다 */ };
    ws.onclose = function () {
      if (self.ws !== ws) return;
      if (!self.lastError) self.lastError = 'ws-close';
      self.close(self.lastError);
    };
  };

  Mqtt.prototype.buildConnect = function () {
    var flags = 0x02; // clean session
    var parts = [lenPrefixed(utf8Encode(this.clientId))];
    if (this.user) { flags |= 0x80; parts.push(lenPrefixed(utf8Encode(this.user))); }
    if (this.pass) { flags |= 0x40; parts.push(lenPrefixed(utf8Encode(this.pass))); }
    var vh = joinBytes([
      lenPrefixed(utf8Encode('MQTT')),
      new Uint8Array([0x04, flags]),
      u16(this.keepalive)
    ]);
    return packet(0x10, joinBytes([vh].concat(parts)));
  };

  // 수신 바이트 스트림 파서: 여러 패킷/쪼개진 패킷 모두 처리
  Mqtt.prototype.onBytes = function (chunk) {
    this.lastRxAt = Date.now();
    var merged = new Uint8Array(this.rx.length + chunk.length);
    merged.set(this.rx, 0);
    merged.set(chunk, this.rx.length);
    this.rx = merged;

    while (this.state !== 'closed') {
      if (this.rx.length < 2) return;
      var mult = 1, len = 0, pos = 1, byte, complete = false, i;
      for (i = 0; i < 4; i++) {
        if (pos >= this.rx.length) return; // 남은 길이 바이트가 아직 안 옴
        byte = this.rx[pos++];
        len += (byte & 127) * mult;
        mult *= 128;
        if ((byte & 128) === 0) { complete = true; break; }
      }
      if (!complete) { this.lastError = 'bad-remaining-length'; this.close('bad-remaining-length'); return; }
      if (this.rx.length < pos + len) return; // 패킷 본문이 아직 덜 옴

      var first = this.rx[0];
      var body = this.rx.subarray(pos, pos + len);
      var next = new Uint8Array(this.rx.length - pos - len);
      next.set(this.rx.subarray(pos + len), 0);
      this.rx = next; // body는 기존 버퍼를 계속 가리킨다
      this.handlePacket(first, body);
    }
  };

  Mqtt.prototype.handlePacket = function (first, body) {
    var type = first >> 4;
    if (type === 2) { // CONNACK
      var rc = body.length > 1 ? body[1] : 1;
      if (rc !== 0) { this.lastError = 'connack-' + rc; this.close('connack-' + rc); return; }
      this.state = 'open';
      clearTimeout(this.connectTimer); this.connectTimer = 0;
      this.startPing();
      try { this.onConnect(); } catch (e) {}
      return;
    }
    if (type === 3) { // PUBLISH
      var qos = (first >> 1) & 3;
      if (body.length < 2) return;
      var tlen = (body[0] << 8) | body[1];
      var p = 2 + tlen;
      if (p > body.length) return;
      var topic = utf8Decode(body, 2, p);
      if (qos > 0) {
        if (p + 2 > body.length) return;
        var pid = (body[p] << 8) | body[p + 1];
        p += 2;
        if (qos === 1) this.sendRaw(new Uint8Array([0x40, 0x02, (pid >> 8) & 255, pid & 255])); // PUBACK
        else if (qos === 2) this.sendRaw(new Uint8Array([0x50, 0x02, (pid >> 8) & 255, pid & 255])); // PUBREC
      }
      var text = utf8Decode(body, p, body.length);
      try { this.onMessage(topic, text); } catch (e2) {}
      return;
    }
    if (type === 6) { // PUBREL (QoS2 흐름) → PUBCOMP
      if (body.length >= 2) this.sendRaw(new Uint8Array([0x70, 0x02, body[0], body[1]]));
      return;
    }
    if (type === 14) { // 브로커가 보낸 DISCONNECT
      this.lastError = 'broker-disconnect';
      this.close('broker-disconnect');
      return;
    }
    // 4(PUBACK) · 9(SUBACK) · 13(PINGRESP) 등은 상태 갱신만 하고 무시
  };

  Mqtt.prototype.startPing = function () {
    var self = this;
    clearInterval(this.pingTimer);
    var period = Math.max(2000, Math.round(this.keepalive * 600)); // keepalive의 60% 간격
    this.pingTimer = setInterval(function () {
      if (self.state !== 'open') return;
      if (Date.now() - self.lastRxAt > period * 3) { // PINGRESP·메시지가 너무 오래 없다 → 끊김으로 판단
        self.lastError = 'ping-timeout';
        self.close('ping-timeout');
        return;
      }
      self.sendRaw(new Uint8Array([0xC0, 0x00])); // PINGREQ
    }, period);
  };

  Mqtt.prototype.sendRaw = function (bytes) {
    if (this.state !== 'open' || !this.ws) return false;
    try { this.ws.send(bytes); return true; } catch (e) { return false; }
  };

  Mqtt.prototype.publish = function (topic, text) {
    if (this.state !== 'open') return false;
    var t = utf8Encode(topic);
    var p = utf8Encode(text == null ? '' : String(text));
    var body = new Uint8Array(2 + t.length + p.length);
    body[0] = (t.length >> 8) & 255; body[1] = t.length & 255;
    body.set(t, 2); body.set(p, 2 + t.length);
    var pkt = packet(0x30, body);
    if (pkt.length > 120000) { try { console.warn('[quizshow] 패킷이 너무 커서 보내지 않았어요'); } catch (e) {} return false; }
    return this.sendRaw(pkt);
  };

  Mqtt.prototype.subscribe = function (topic) {
    if (this.state !== 'open') return false;
    var t = utf8Encode(topic);
    var id = this.packetId++;
    if (this.packetId > 65535) this.packetId = 1;
    var body = new Uint8Array(2 + 2 + t.length + 1);
    body[0] = (id >> 8) & 255; body[1] = id & 255;
    body[2] = (t.length >> 8) & 255; body[3] = t.length & 255;
    body.set(t, 4);
    body[4 + t.length] = 0; // QoS 0 구독
    return this.sendRaw(packet(0x82, body));
  };

  // close(reason): 상태 정리. 사용자가 end()로 닫은 경우가 아니면 onClose(reason) 호출.
  Mqtt.prototype.close = function (reason) {
    if (this.state === 'closed') return;
    this.state = 'closed';
    clearTimeout(this.connectTimer); this.connectTimer = 0;
    clearInterval(this.pingTimer); this.pingTimer = 0;
    var ws = this.ws;
    this.ws = null;
    if (ws) {
      ws.onopen = null; ws.onmessage = null; ws.onerror = null; ws.onclose = null;
      try { ws.close(); } catch (e) {}
    }
    if (!this.closedByUser) {
      var self = this;
      try { self.onClose(reason || 'closed'); } catch (e2) {}
    }
  };

  // 정상 종료: MQTT DISCONNECT 패킷을 보내고 닫는다(재연결 콜백 없음).
  Mqtt.prototype.end = function () {
    this.closedByUser = true;
    if (this.state === 'open') { try { this.ws.send(new Uint8Array([0xE0, 0x00])); } catch (e) {} }
    this.close('user-end');
  };

  QS.Mqtt = Mqtt;
  QS._utf8Encode = utf8Encode;
  QS._utf8Decode = utf8Decode;
})();
