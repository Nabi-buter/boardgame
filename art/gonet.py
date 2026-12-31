"""KataGo의 6블록 신경망(MIT 라이선스)을 8비트로 줄여 client/assets/net/go.bin으로 옮긴다.
사용: python3 art/gonet.py g170-b6c96-s175395328-d26788732.bin.gz"""
import gzip, struct, sys
import numpy as np
d = gzip.open(sys.argv[1]).read(); at = 0; out = []
def word():
    global at
    while d[at] in b' \n': at += 1
    e = at
    while d[e] not in b' \n': e += 1
    w = d[at:e].decode(); at = e; return w
def floats(n):
    global at
    k = d.index(b'@BIN@', at) + 5; assert k - at < 9; at = k + 4 * n
    return np.frombuffer(d[k:at], '<f4').astype(np.float64)
def small(a, n_out):  # 출력 채널마다 배율 하나를 둔 8비트 정수
    a = a.reshape(-1, n_out); s = np.abs(a).max(0) / 127; s[s == 0] = 1
    out.append(s.astype('<f4').tobytes()); out.append(np.round(a / s).astype('i1').tobytes()); pad()
def pad():
    n = sum(map(len, out)) % 4
    if n: out.append(b'\0' * (4 - n))
def conv(): word(); y, x, i, o, _, _ = [int(word()) for _ in range(6)]; small(floats(y * x * i * o), o)
def mat(): word(); i, o = int(word()), int(word()); small(floats(i * o), o)
def bias(): word(); out.append(floats(int(word())).astype('<f4').tobytes())
def norm():
    word(); n, eps, hs, hb = int(word()), float(word()), word() == '1', word() == '1'
    mean, var = floats(n), floats(n); sc = floats(n) if hs else np.ones(n); bi = floats(n) if hb else np.zeros(n)
    k = sc / np.sqrt(var + eps); out.append(k.astype('<f4').tobytes()); out.append((bi - k * mean).astype('<f4').tobytes())
head = [word() for _ in range(4)]; assert head[1:] == ['8', '22', '19'], head
assert [word() for _ in range(7)] == 'trunk 6 96 96 64 32 32'.split()
conv(); mat()
for _ in range(6):
    kind = word(); word(); norm(); word()
    if kind == 'ordinary_block': conv(); norm(); word(); conv()
    else: conv(); conv(); norm(); word(); mat(); norm(); word(); conv()
norm(); word(); word(); conv(); conv(); norm(); word(); mat(); norm(); word(); conv(); mat()
word(); conv(); norm(); word(); mat(); bias(); word(); mat(); bias(); mat(); bias(); conv()
b = b''.join(out); open('client/assets/net/go.bin', 'wb').write(b); print(len(b), 'bytes, 남은', len(d) - at)
