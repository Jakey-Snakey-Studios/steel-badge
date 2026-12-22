# Steel Badge, Harbor Run: the sky dome from Poly Haven's "Kloofendal 48d Partly Cloudy" (CC0). Upper half only, turned so the sun sits
# where the game's sunlight comes from, stored as sRGB of linear / 2.5 (harbor.js multiplies it back). python tools/harbor_sky.py in.hdr
import sys, os, numpy as np
os.environ['OPENCV_IO_ENABLE_OPENEXR'] = '1'
import cv2
from PIL import Image
a = cv2.imread(sys.argv[1], cv2.IMREAD_UNCHANGED)[..., ::-1].astype(np.float32); H, W = a.shape[:2]; a = a[:H // 2]
l = cv2.GaussianBlur(a.sum(-1), (0, 0), 12); sy, sx = np.unravel_index(l.argmax(), l.shape); print('sun elev', 90 - sy / (H / 2) * 90)
a = np.roll(a, int(W * 0.107) - sx, 1); K = 2.5
hz = a[int(H * 0.46):int(H * 0.495), int(W * 0.55):int(W * 0.95)].reshape(-1, 3); print('horizon median linear', np.median(hz, 0), 'zenith', np.median(a[:200].reshape(-1, 3), 0), 'mean', a.clip(0, 10).mean((0, 1)))
a = cv2.resize(a, (4096, 1024), interpolation=cv2.INTER_AREA) / K; a = np.clip(a, 0, 1); s = np.where(a < 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055)
s += (np.random.RandomState(1).rand(*s.shape) - 0.5) / 255
o = os.path.join(os.path.dirname(__file__), '..', 'assets', 'harbor', 'tex', 'sky2.webp'); Image.fromarray((np.clip(s, 0, 1) * 255 + 0.5).astype(np.uint8)).save(o, quality=95, method=6); print(os.path.getsize(o))
