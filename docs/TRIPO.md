# Tripo 3D: models for the ShifaCare landing page

Drop the exported files into `public/models/` with **exactly** these names. The landing page picks them up
automatically; if a file is missing it falls back to the built-in procedural model.

| File | Used in | Priority |
|---|---|---|
| `public/models/stethoscope.glb` | Hero (right column, pointer tilt, idle float) | Must |
| `public/models/heart.glb` | Pinned scroll showcase (stethoscope morphs into heart) | Must |

## Generation settings (same for both)

| Setting | Value |
|---|---|
| Mode | Text to 3D |
| Model version | Latest (v2.5 / v3 or newest available) |
| Style | None / Realistic (not cartoon, not voxel) |
| Texture | ON, **PBR** ON, texture quality **Standard** (1K is enough) |
| Quad / topology | Triangle mesh is fine; enable **Smart low-poly / Reduce** if available |
| Face count | **15k–25k faces** (target ~20k). Never above 50k |
| Pivot / orientation | Centered, upright, no ground plane / base |
| Export format | **GLB** (binary glTF), embed textures |
| File size target | Under ~8 MB raw (it is compressed to ~1–2 MB afterwards) |

Negative prompt (if the field exists): `base, pedestal, ground, floor, text, logo, watermark, person, hands, extra parts, noisy texture, low quality`

## Prompts

### 1. stethoscope.glb
```
premium stylized medical stethoscope, glossy ocean-blue rubber tubing (#1D6FB8), polished chrome metal chest piece with a white diaphragm, chrome ear tubes with soft mint ear tips (#2FB89B), smooth clean product-render look, elegant curved Y-shape, centered, isolated, no base
```

### 2. heart.glb
```
soft glossy stylized human heart symbol with smooth rounded volume, coral colour (#FF7A59) with subtle pearl sheen, small clean white medical cross embossed on the front, smooth toy-like premium product render, centered, isolated, no base
```

### Optional 3. clinic.glb (only if time allows)
```
small modern family clinic building, white walls, ocean-blue glass windows, mint green accents, small red cross sign above the door, clean isometric toy-like architectural model, soft rounded edges, no ground, no people
```

## After export
1. Save or unzip the `.glb` into `C:\Users\umerf\Desktop\infinityhack\public\models\` with the names above.
2. Tell the lead; the files are compressed with:
   `pnpm dlx @gltf-transform/cli optimize in.glb out.glb --compress meshopt --texture-compress webp --texture-size 1024`
3. Check `/` locally: the hero should show the stethoscope, and scrolling to the showcase should morph it into the heart.
