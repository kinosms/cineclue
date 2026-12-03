from PIL import Image
import numpy as np
import cv2

# 설정
SIZE = 400
FPS = 12
SECONDS = 6
AMPLITUDE = 5

img = Image.open("comedy_original.webp").convert("RGB")
img = img.resize((SIZE, SIZE), Image.Resampling.LANCZOS)
src = np.array(img)

h, w = src.shape[:2]
y, x = np.mgrid[0:h, 0:w].astype(np.float32)

# 움직일 배경 영역 지정
mask = np.zeros((h, w), dtype=np.float32)

# 상단 물결 영역
mask[10:55, 85:310] = 1

# 우측 물결 영역
mask[105:185, 335:390] = 1

# 좌측 물결 영역
mask[100:175, 5:50] = 1

# 영역 경계를 부드럽게 처리
mask = cv2.GaussianBlur(mask, (31, 31), 0)

frames = []
total_frames = FPS * SECONDS

for i in range(total_frames):
    t = 2 * np.pi * i / total_frames

    dx = AMPLITUDE * np.sin(y / 28 + t) * mask
    dy = AMPLITUDE * np.cos(x / 35 + t) * mask

    frame = cv2.remap(
        src,
        x + dx,
        y + dy,
        interpolation=cv2.INTER_LINEAR,
        borderMode=cv2.BORDER_REFLECT
    )

    frames.append(Image.fromarray(frame))

frames[0].save(
    "comedy_animated.webp",
    save_all=True,
    append_images=frames[1:],
    duration=round(1000 / FPS),
    loop=0,
    quality=80,
    method=4
)

print("Animated WebP 생성 완료")